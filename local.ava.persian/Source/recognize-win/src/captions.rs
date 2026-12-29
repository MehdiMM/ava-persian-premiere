// SPDX-License-Identifier: GPL-3.0-or-later
//! Line-for-line port of the caption grouping in Source/Recognize.swift.

use unicode_segmentation::UnicodeSegmentation;

pub struct Word {
    pub text: String,
    pub start: f64,
    pub end: f64,
    pub join: bool,
}

pub struct Cue {
    pub start: f64,
    pub end: f64,
    pub line: String,
}

/// Swift's `String.count`.
fn count(s: &str) -> usize {
    s.graphemes(true).count()
}

pub fn timestamp(sec: f64) -> String {
    let ms = (sec * 1000.0).round() as u64;
    format!("{:02}:{:02}:{:02},{:03}", ms / 3_600_000, ms / 60_000 % 60, ms / 1000 % 60, ms % 1000)
}

fn phrase(list: &[&Word]) -> String {
    let mut s = String::new();
    for w in list {
        if !s.is_empty() && !w.join && !"،.!?؛؟:…".contains(w.text.as_str()) {
            s.push(' ');
        }
        s.push_str(&w.text);
    }
    s
}

/// Break a long line in two at the space that balances the halves best.
fn wrap(line: String) -> String {
    let parts: Vec<&str> = line.split(' ').filter(|p| !p.is_empty()).collect();
    if count(&line) <= 39 || parts.len() <= 1 {
        return line;
    }
    let (mut wrapped, mut cost) = (line.clone(), usize::MAX);
    for i in 1..parts.len() {
        let (left, right) = (parts[..i].join(" "), parts[i..].join(" "));
        let diff = count(&left).abs_diff(count(&right));
        if diff < cost {
            wrapped = format!("{left}\n{right}");
            cost = diff;
        }
    }
    wrapped
}

fn flush(group: &mut Vec<&Word>, duration: f64, cues: &mut Vec<Cue>) {
    let (Some(a), Some(b)) = (group.first(), group.last()) else { return };
    let start = (a.start - 0.045).max(0.0);
    let end = duration.min((start + 1.0).max(b.end + 0.18));
    if end > start {
        cues.push(Cue { start, end, line: wrap(phrase(group)) });
    }
    group.clear();
}

pub fn captions(words: &[Word], duration: f64) -> Vec<Cue> {
    let mut cues = Vec::new();
    let mut group: Vec<&Word> = Vec::new();
    for w in words.iter().filter(|w| !w.text.is_empty()) {
        if let (Some(prev), Some(first), false) = (group.last(), group.first(), w.join) {
            let pause = w.start - prev.end;
            let stop = prev.text.graphemes(true).next_back().is_some_and(|c| [".", "!", "؟", "?", "…"].contains(&c));
            if pause >= 0.62
                || (stop && w.start - first.start >= 1.1)
                || w.end - first.start > 5.3
                || count(&phrase(&group)) + count(&w.text) > 71
                || (pause > 0.28 && w.start - first.start > 3.2)
            {
                flush(&mut group, duration, &mut cues);
            }
        }
        group.push(w);
    }
    flush(&mut group, duration, &mut cues);
    for i in 0..cues.len().saturating_sub(1) {
        cues[i].end = cues[i].end.min(cues[i + 1].start);
    }
    cues.retain(|c| c.end - c.start >= 0.001);
    cues
}

pub fn words_json(words: &[Word]) -> String {
    let items: Vec<String> = words
        .iter()
        .map(|w| {
            let mut text = String::new();
            for c in w.text.chars() {
                match c {
                    '"' => text.push_str("\\\""),
                    '\\' => text.push_str("\\\\"),
                    c if (c as u32) < 0x20 => text.push_str(&format!("\\u{:04x}", c as u32)),
                    c => text.push(c),
                }
            }
            let join = if w.join { ",\"join\":true" } else { "" };
            format!("{{\"text\":\"{text}\",\"start\":{},\"end\":{}{join}}}", w.start, w.end)
        })
        .collect();
    format!("[{}]", items.join(","))
}

#[cfg(test)]
mod tests {
    use super::*;

    fn word(text: &str, start: f64, end: f64) -> Word {
        Word { text: text.into(), start, end, join: false }
    }

    #[test]
    fn timestamps() {
        assert_eq!(timestamp(0.0), "00:00:00,000");
        assert_eq!(timestamp(3723.4567), "01:02:03,457");
    }

    #[test]
    fn zwnj_does_not_count() {
        assert_eq!(count("می\u{200c}روم"), 5);
    }

    #[test]
    fn a_long_pause_starts_a_new_cue() {
        let w = [word("سلام", 0.5, 0.9), word("دنیا", 2.0, 2.4)];
        let c = captions(&w, 10.0);
        assert_eq!(c.len(), 2);
        assert_eq!(c[0].line, "سلام");
        assert!((c[0].end - 1.455).abs() < 1e-9);
    }

    #[test]
    fn punctuation_attaches_and_long_lines_wrap() {
        let mut w: Vec<Word> = (0..9).map(|i| word("کلمه", i as f64 * 0.3, i as f64 * 0.3 + 0.2)).collect();
        w.push(word("؟", 2.7, 2.8));
        let c = captions(&w, 10.0);
        assert_eq!(c.len(), 1);
        assert!(c[0].line.contains('\n') && c[0].line.ends_with("کلمه؟"));
    }
}
