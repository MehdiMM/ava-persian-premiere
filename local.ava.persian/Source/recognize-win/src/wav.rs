// SPDX-License-Identifier: GPL-3.0-or-later
//! Streaming WAV / RF64 reader that mixes to mono f32 (Premiere's audio export).

use std::fs::File;
use std::io::{BufReader, Read, Seek, SeekFrom};
use std::path::Path;

const UNREADABLE: &str = "No readable audio. Use a PCM or float WAV file.";
const BLOCK: u64 = 4096;

pub struct Reader {
    file: BufReader<File>,
    pub rate: u32,
    pub frames: u64,
    left: u64,
    channels: usize,
    width: usize,
    float: bool,
    surround: bool,
    raw: Vec<u8>,
}

fn le16(b: &[u8]) -> u16 {
    u16::from_le_bytes([b[0], b[1]])
}
fn le32(b: &[u8]) -> u32 {
    u32::from_le_bytes([b[0], b[1], b[2], b[3]])
}
fn le64(b: &[u8]) -> u64 {
    u64::from(le32(b)) | u64::from(le32(&b[4..])) << 32
}

fn take<const N: usize>(r: &mut impl Read) -> Result<[u8; N], String> {
    let mut b = [0; N];
    r.read_exact(&mut b).map_err(|_| UNREADABLE.to_string())?;
    Ok(b)
}

impl Reader {
    pub fn open(path: &Path) -> Result<Reader, String> {
        let file = File::open(path).map_err(|e| format!("Cannot open {}: {e}", path.display()))?;
        let length = file.metadata().map_err(|e| e.to_string())?.len();
        let mut file = BufReader::with_capacity(1 << 16, file);
        let head: [u8; 12] = take(&mut file)?;
        if !matches!(&head[..4], b"RIFF" | b"RF64" | b"BW64") || &head[8..] != b"WAVE" {
            return Err(UNREADABLE.into());
        }
        let mut fmt = None;
        let mut data64 = None;
        loop {
            let h: [u8; 8] = take(&mut file)?;
            let size = u64::from(le32(&h[4..]));
            match &h[..4] {
                b"ds64" if size >= 16 => {
                    let b: [u8; 16] = take(&mut file)?;
                    data64 = Some(le64(&b[8..]));
                    skip(&mut file, size - 16 + (size & 1))?;
                }
                b"fmt " if (16..=1024).contains(&size) => {
                    let mut b = vec![0; size as usize];
                    file.read_exact(&mut b).map_err(|_| UNREADABLE.to_string())?;
                    fmt = Some(b);
                    skip(&mut file, size & 1)?;
                }
                b"data" => {
                    let fmt = fmt.ok_or(UNREADABLE)?;
                    let size = match data64 {
                        Some(n) if size == u64::from(u32::MAX) => n,
                        _ => size,
                    };
                    let start = file.stream_position().map_err(|e| e.to_string())?;
                    if size > length.saturating_sub(start) {
                        return Err("Audio decoding stopped early. The WAV file is incomplete.".into());
                    }
                    return Reader::new(file, &fmt, size);
                }
                _ => skip(&mut file, size + (size & 1))?,
            }
        }
    }

    fn new(file: BufReader<File>, fmt: &[u8], size: u64) -> Result<Reader, String> {
        let mut tag = le16(fmt);
        let channels = usize::from(le16(&fmt[2..]));
        let rate = le32(&fmt[4..]);
        let align = usize::from(le16(&fmt[12..]));
        let mut mask = 0;
        if tag == 0xFFFE && fmt.len() >= 26 {
            mask = le32(&fmt[20..]);
            tag = le16(&fmt[24..]);
        }
        if channels == 0 || align == 0 || align % channels != 0 {
            return Err(UNREADABLE.into());
        }
        let width = align / channels;
        let float = match (tag, width) {
            (1, 1..=4) => false,
            (3, 4 | 8) => true,
            _ => return Err("Cannot mix this audio. Try a PCM WAV export.".into()),
        };
        let frames = size / align as u64;
        if frames == 0 {
            return Err(UNREADABLE.into());
        }
        let surround = channels == 6 && matches!(mask, 0x3F | 0x60F);
        Ok(Reader { file, rate, frames, left: frames, channels, width, float, surround, raw: Vec::new() })
    }

    /// Called once, with the reader positioned at the first audio frame.
    pub fn restrict(&mut self, start: f64, end: f64) -> Result<(), String> {
        if !start.is_finite() || !end.is_finite() || start < 0.0 || start >= end {
            return Err("Invalid sequence range.".into());
        }
        let frame = |seconds: f64| (seconds * f64::from(self.rate)).round() as u64;
        let first = frame(start);
        let last = frame(end).min(self.frames);
        if first >= last || end > self.frames as f64 / f64::from(self.rate) + 0.10 {
            return Err("The selected range is outside the exported WAV. Check sequence duration.".into());
        }
        skip(&mut self.file, first * (self.width * self.channels) as u64)?;
        self.frames = last - first;
        self.left = self.frames;
        Ok(())
    }

    fn sample(&self, b: &[u8]) -> f32 {
        let v = match (self.float, self.width) {
            (true, 4) => f32::from_le_bytes([b[0], b[1], b[2], b[3]]),
            (true, _) => f64::from_bits(le64(b)) as f32,
            (false, 1) => (f32::from(b[0]) - 128.0) / 128.0,
            (false, 2) => f32::from(le16(b) as i16) / 32768.0,
            (false, 3) => (i32::from_le_bytes([0, b[0], b[1], b[2]]) as f32) / 2_147_483_648.0,
            (false, _) => (le32(b) as i32) as f32 / 2_147_483_648.0,
        };
        if v.is_finite() { v } else { 0.0 }
    }

    /// Replaces `mono` with the next block; false at the end of the audio.
    pub fn read(&mut self, mono: &mut Vec<f32>) -> Result<bool, String> {
        mono.clear();
        let n = self.left.min(BLOCK) as usize;
        if n == 0 {
            return Ok(false);
        }
        let align = self.width * self.channels;
        let mut raw = std::mem::take(&mut self.raw);
        raw.resize(n * align, 0);
        self.file.read_exact(&mut raw).map_err(|e| format!("Failed to read audio samples: {e}"))?;
        for frame in raw.chunks_exact(align) {
            let s = |c: usize| self.sample(&frame[c * self.width..(c + 1) * self.width]);
            let v = if self.surround {
                // 5.1 (FL FR FC LFE Ls Rs): keep dialogue in the centre channel at a usable level.
                (s(0) + s(1)) * 0.5 + s(2) * 0.707 + (s(4) + s(5)) * 0.354
            } else {
                (0..self.channels).map(s).sum::<f32>() / self.channels as f32
            };
            mono.push(v.clamp(-1.0, 1.0));
        }
        self.raw = raw;
        self.left -= n as u64;
        Ok(true)
    }
}

fn skip(file: &mut BufReader<File>, n: u64) -> Result<(), String> {
    let n = i64::try_from(n).map_err(|_| UNREADABLE.to_string())?;
    file.seek(SeekFrom::Current(n)).map(|_| ()).map_err(|_| UNREADABLE.to_string())
}
