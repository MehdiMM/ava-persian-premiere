# Changelog

## v1.1.0

- Automatic range selection with visible times. Selected clips override marks, then In / Out takes priority over the full sequence.
- Separate selections skip gaps and preserve timeline timing. Every audible track inside each span is included.
- Full sentences or cumulative captions with a 3–10 word slider, initially 5.
- Four local fonts and a new styled track from the last run. Premiere may override TTML fonts. Keep the original track hidden when reviewing the copy.
- Removed the transcript box. Text and timing files remain available through Show files.
- Update the entire extension folder, including the new Windows executable and captions.js.

## v1.0.1

- Rebuilt the Windows x64 recognizer to fix a crash on startup.
- Included the executable and both model files in the release ZIP.
- Added a check for missing files before timeline export and a version label in the panel.
- Added Windows installation instructions and Persian setup help.

## v1.0.0

Original source snapshot with offline Persian recognition, SRT export, word timing and caption import. The initial Windows engine could crash at startup. Install the latest release.
