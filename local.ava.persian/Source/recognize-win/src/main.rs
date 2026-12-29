// SPDX-License-Identifier: GPL-3.0-or-later
//! Windows port of Source/Recognize.swift.
//!
//! recognize MEDIA OUTPUT_DIRECTORY
//!   stdout: integer progress 0..99, one per line, then 100
//!   stderr: one message on failure
//!   exit:   0 success, 1 failure
//!   writes: Words.json, Transcript.txt, Persian.srt into OUTPUT_DIRECTORY
//! fa.tzf and vad.onnx are read from the folder that holds the executable.

mod captions;
mod resample;
mod wav;

use std::ffi::OsString;
use std::io::Write;
use std::path::{Path, PathBuf};
use std::process::ExitCode;

use captions::{Cue, Word, captions, timestamp};

const RATE: usize = 16_000;
/// Quiet lead-in for the speech detector, even on hard cuts at the start.
const LEAD: usize = 8_000;

fn main() -> ExitCode {
    let args: Vec<OsString> = std::env::args_os().skip(1).collect();
    // Windows gives the main thread only 1 MiB of stack (macOS: 8 MiB), so do the work on our own thread.
    let result = std::thread::Builder::new()
        .stack_size(8 << 20)
        .spawn(move || run(&args))
        .map_err(|e| format!("Cannot start the recognition thread: {e}"))
        .and_then(|t| t.join().unwrap_or_else(|_| Err("The speech engine crashed.".into())));
    match result {
        Ok(()) => ExitCode::SUCCESS,
        Err(message) => {
            let _ = writeln!(std::io::stderr(), "{message}");
            ExitCode::from(1)
        }
    }
}

fn run(args: &[OsString]) -> Result<(), String> {
    let (input, folder, range) = match args {
        [input, folder] => (input, folder, None),
        [input, folder, start, end] => {
            let seconds = |v: &OsString| v.to_string_lossy().parse::<f64>().map_err(|_| "Invalid time.");
            (input, folder, Some((seconds(start)?, seconds(end)?)))
        }
        _ => return Err("Usage: recognize MEDIA OUTPUT_DIRECTORY [START_SECONDS END_SECONDS]".into()),
    };
    recognize(Path::new(input), Path::new(folder), range)
}

fn report(value: i64) {
    let mut out = std::io::stdout().lock();
    let _ = writeln!(out, "{value}");
    let _ = out.flush();
}

/// Same 2-decimal rounding the C API applies to word times before Swift parses them.
fn centi(v: f32) -> f64 {
    ((f64::from(v) * 100.0 + 0.5) as u64) as f64 / 100.0
}

fn drain(job: &mut tinyasr::Transcription, words: &mut Vec<Word>) {
    for piece in job.by_ref() {
        words.extend(piece.into_iter().map(|w| Word {
            text: w.text,
            start: centi(w.start),
            end: centi(w.end),
            join: w.join,
        }));
    }
}

fn threads() -> usize {
    // Roughly the physical core count, capped at 6 as on macOS. Results do not depend on this number.
    let logical = std::thread::available_parallelism().map_or(2, |n| n.get());
    (logical / 2).clamp(1, 6)
}

fn recognize(input: &Path, folder: &Path, range: Option<(f64, f64)>) -> Result<(), String> {
    let exe = std::env::current_exe().map_err(|e| format!("Cannot locate recognize.exe: {e}"))?;
    let root: PathBuf = exe.parent().map(Path::to_path_buf).unwrap_or_default();
    let mut models = tinyasr::Models::load_file(root.join("fa.tzf"), root.join("vad.onnx"))
        .map_err(|e| format!("Could not load TinyASR. {e} (engine folder: {})", root.display()))?;
    models.set_threads(threads());
    let mut job = tinyasr::Transcription::new(&models, "fa", tinyasr::DEFAULT_BEAM)?;
    let mut words = Vec::new();

    let mut audio = wav::Reader::open(input)?;
    if let Some((start, end)) = range {
        audio.restrict(start, end)?;
    }
    let mut resampler = resample::Resampler::new(audio.rate, RATE as u32)?;
    let duration = audio.frames as f64 / f64::from(audio.rate);

    job.push(&vec![0.0; LEAD]);
    drain(&mut job, &mut words);

    let (mut fed, mut progress) = (0usize, -1i64);
    let (mut mono, mut pcm) = (Vec::new(), Vec::new());
    loop {
        let more = audio.read(&mut mono)?;
        pcm.clear();
        if more {
            resampler.process(&mono, &mut pcm);
        } else {
            resampler.finish(&mut pcm);
        }
        job.push(&pcm);
        fed += pcm.len();
        drain(&mut job, &mut words);
        if duration > 0.0 && !pcm.is_empty() {
            let value = ((fed as f64 * 100.0 / (duration * RATE as f64)) as i64).min(99);
            if value > progress {
                report(value);
                progress = value;
            }
        }
        if !more {
            break;
        }
    }

    let actual = fed as f64 / RATE as f64;
    job.push(&vec![0.0; RATE]);
    job.finish();
    drain(&mut job, &mut words);

    let offset = LEAD as f64 / RATE as f64;
    for w in &mut words {
        w.start = (w.start - offset).max(0.0).min(actual);
        w.end = (w.end - offset).max(0.0).min(actual);
    }

    let cues = captions(&words, actual);
    if cues.is_empty() {
        return Err("No speech detected. Check the audio and track mute settings.".into());
    }
    write_outputs(folder, &words, &cues)?;
    report(100);
    Ok(())
}

fn srt(cues: &[Cue]) -> String {
    cues.iter()
        .enumerate()
        .map(|(i, c)| format!("{}\n{} --> {}\n{}\n", i + 1, timestamp(c.start), timestamp(c.end), c.line))
        .collect::<Vec<_>>()
        .join("\n")
}

fn transcript(cues: &[Cue]) -> String {
    let lines: Vec<String> = cues.iter().map(|c| c.line.replace('\n', " ")).collect();
    lines.join("\n") + "\n"
}

fn write_outputs(folder: &Path, words: &[Word], cues: &[Cue]) -> Result<(), String> {
    std::fs::create_dir_all(folder).map_err(|e| format!("Cannot create {}: {e}", folder.display()))?;
    let save = |name: &str, text: String| -> Result<(), String> {
        let (tmp, file) = (folder.join(format!("{name}.tmp")), folder.join(name));
        std::fs::write(&tmp, text)
            .and_then(|()| std::fs::rename(&tmp, &file))
            .map_err(|e| format!("Cannot write {}: {e}", file.display()))
    };
    save("Words.json", captions::words_json(words))?;
    save("Transcript.txt", transcript(cues))?;
    save("Persian.srt", srt(cues))
}
