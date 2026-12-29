# Changelog

## v1.6.0

Check for updates in the panel. Review release notes and install verified packages with a backup.


## v1.5.0

- Simplified the Premiere panel with compact controls, clearer action hierarchy and offline Hugeicons. Persian interface labels use Vazirmatn independently of the caption font.

## v1.4.2

- Updated Persian sample text and added animated guides for fonts, presets and vertical placement.

## v1.4.1

- New headphone mascot for Ava, with a looping GitHub icon, updated screenshots and refreshed English and Persian walkthroughs.

## v1.4.0

- Responsive bilingual panel, new Ava logo and animated help on hover, focus or click.
- Bring your own fonts from local files or installed font names.
- Portrait-only layout options for Reels and Shorts. Preview guides can be hidden without changing the export.
- Refreshed GitHub walkthrough and screenshots. Both native SRT and styled overlays remain available.

## v1.3.0

- Choose editable SRT captions or a styled overlay for transcription and saved timing imports.
- SRT mode skips video rendering and uses Premiere’s native caption tools.
- Added Noto Sans Arabic, Vazirmatn, Lalezar and Jomhuria with their licenses for offline use.
- Added English and Persian output controls and a confirmation before disabling a visible Ava overlay.

## v1.2.0

- Replaced repeated caption imports with one transparent video clip. Style changes relink that clip and preserve its center anchor.
- Added Classic, Pop, Mint and Neon presets, custom colors, outline, background opacity, font size, bold and shadow.
- Added English and right-to-left Persian controls with a saved language preference.
- Added reuse of Words.json and preserved timings outside a new transcription range.
- The styled clip uses QuickTime Animation with alpha. An editable SRT remains available separately.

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
