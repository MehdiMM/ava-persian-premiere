// SPDX-License-Identifier: GPL-3.0-or-later
//! Streaming polyphase windowed-sinc resampler (Kaiser window), e.g. 48 kHz -> 16 kHz.

use std::f64::consts::PI;

pub struct Resampler {
    up: u64,
    down: u64,
    half: usize,
    table: Vec<f32>, // `up` phases of 2 * half taps
    buf: Vec<f32>,   // input from index `base` on
    base: i64,
    seen: u64, // input samples received
    next: u64, // next output sample
}

fn gcd(a: u64, b: u64) -> u64 {
    if b == 0 { a } else { gcd(b, a % b) }
}

/// Modified Bessel function of the first kind, order 0.
fn i0(x: f64) -> f64 {
    let (mut sum, mut term) = (1.0, 1.0);
    for k in 1..40 {
        term *= (x / (2.0 * f64::from(k))).powi(2);
        sum += term;
    }
    sum
}

impl Resampler {
    pub fn new(from: u32, to: u32) -> Result<Resampler, String> {
        if !(4_000..=768_000).contains(&from) {
            return Err(format!("Cannot mix this audio: unsupported sample rate {from} Hz."));
        }
        let g = gcd(u64::from(from), u64::from(to));
        let (up, down) = (u64::from(to) / g, u64::from(from) / g);
        if up > 2_000 {
            return Err(format!("Cannot mix this audio: unsupported sample rate {from} Hz."));
        }
        let (mut half, mut table) = (0, Vec::new());
        if up != down {
            let cutoff = (up as f64 / down as f64).min(1.0) * 0.94;
            half = (24.0 / cutoff).ceil() as usize;
            for phase in 0..up {
                let row: Vec<f64> = (0..2 * half)
                    .map(|k| {
                        let x = k as f64 - (half - 1) as f64 - phase as f64 / up as f64;
                        let a = PI * cutoff * x;
                        let sinc = if a.abs() < 1e-12 { 1.0 } else { a.sin() / a };
                        let w = (1.0 - (x / half as f64).powi(2)).max(0.0).sqrt();
                        sinc * i0(8.0 * w) / i0(8.0)
                    })
                    .collect();
                let sum: f64 = row.iter().sum();
                table.extend(row.iter().map(|v| (v / sum) as f32));
            }
        }
        let lead = half.saturating_sub(1);
        Ok(Resampler { up, down, half, table, buf: vec![0.0; lead], base: -(lead as i64), seen: 0, next: 0 })
    }

    pub fn process(&mut self, input: &[f32], out: &mut Vec<f32>) {
        if self.up == self.down {
            out.extend_from_slice(input);
            return;
        }
        self.buf.extend_from_slice(input);
        self.seen += input.len() as u64;
        self.emit(out);
    }

    /// Flush the tail at the end of the audio.
    pub fn finish(&mut self, out: &mut Vec<f32>) {
        if self.up == self.down {
            return;
        }
        self.buf.resize(self.buf.len() + self.half + 1, 0.0);
        self.emit(out);
    }

    fn emit(&mut self, out: &mut Vec<f32>) {
        let taps = 2 * self.half;
        loop {
            let pos = self.next * self.down;
            let (whole, phase) = (pos / self.up, (pos % self.up) as usize);
            if whole >= self.seen {
                break;
            }
            let first = (whole as i64 - (self.half as i64 - 1) - self.base) as usize;
            let Some(x) = self.buf.get(first..first + taps) else { break };
            let h = &self.table[phase * taps..(phase + 1) * taps];
            out.push(x.iter().zip(h).map(|(a, b)| a * b).sum());
            self.next += 1;
        }
        // Drop input that no later output needs.
        let need = (self.next * self.down / self.up) as i64 - (self.half as i64 - 1);
        let drop = (need - self.base).clamp(0, self.buf.len() as i64) as usize;
        self.buf.drain(..drop);
        self.base += drop as i64;
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn run(from: u32, hz: f64, block: usize) -> Vec<f32> {
        let x: Vec<f32> = (0..from).map(|n| (2.0 * PI * hz * f64::from(n) / f64::from(from)).sin() as f32).collect();
        let mut r = Resampler::new(from, 16_000).unwrap();
        let mut y = Vec::new();
        x.chunks(block).for_each(|c| r.process(c, &mut y));
        r.finish(&mut y);
        y
    }

    fn rms(y: &[f32]) -> f32 {
        let m = &y[500..y.len() - 500];
        (m.iter().map(|v| v * v).sum::<f32>() / m.len() as f32).sqrt()
    }

    #[test]
    fn length_passband_stopband_and_blocking() {
        for from in [44_100, 48_000, 96_000] {
            let y = run(from, 1_000.0, 4_096);
            assert_eq!(y.len(), 16_000);
            assert!((rms(&y) - 0.7071).abs() < 0.005);
            assert_eq!(y, run(from, 1_000.0, 137));
            assert!(rms(&run(from, 11_000.0, 4_096)) < 0.002);
        }
    }
}
