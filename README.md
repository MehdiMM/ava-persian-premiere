<p align="center"><img src="docs/logo.svg" width="88" alt="Ava waveform"></p>

<h1 align="center">Ava Persian · آوا</h1>
<p align="center">Offline Persian subtitles for Adobe Premiere Pro on Windows</p>
<p align="center" dir="rtl">با آوا توی خود پریمیر برای ویدیوت زیرنویس فارسی بساز. اینترنت نمی‌خواد و رم کمی هم مصرف می‌کنه.</p>

<p align="center"><a href="https://github.com/MehdiMM/ava-persian-premiere/releases/latest"><strong>Download for Windows x64</strong></a> · <a href="INSTALL.md">Installation / راهنمای نصب</a> · <a href="CHANGELOG.md">Changelog</a></p>

Ava uses [Telegram’s TinyASR](https://huggingface.co/TelegramMessenger/TinyASR) to transcribe Persian speech from your active sequence. The release includes the model and Windows engine. No account, API key or internet connection is required for transcription.

![Select a video clip in Premiere, click Transcribe in Ava and review the Persian caption track](docs/walkthrough.gif)

*Illustrated walkthrough with one clip. Ava transcribes the full active sequence, including all audible tracks.*

## چطوری زیرنویس بسازم؟

[نسخه‌ی ویندوز رو دانلود کن](https://github.com/MehdiMM/ava-persian-premiere/releases/latest)

پریمیر رو ببند، فایل زیپ ویندوز رو از حالت فشرده دربیار و کل پوشه‌ی `local.ava.persian` رو کپی کن اینجا 👇

```text
C:\Program Files (x86)\Common Files\Adobe\CEP\extensions
```

پریمیر رو دوباره باز کن، از منوی **Window → Extensions → Ava Persian** برو توی آوا و سکانست رو باز کن. **Transcribe** رو بزن و پوف! زیرنویس فارسی روی تایم‌لاینته. ✨

آوا صدای کل سکانس رو می‌گیره. اگه صدای یه ترک رو نمی‌خوای، قبلش میوتش کن.

اگه آوا توی منو نبود، ممکنه لازم باشه حالت توسعه‌ی CEP رو فعال کنی. [راهنمای نصب](INSTALL.md)

توی تست یه کلیپ ۱۵ ثانیه‌ای، مصرف رم موتور تشخیص گفتار آوا حدود ۱۱۰ مگابایت بود. رم خود پریمیر جداست.

## From timeline to subtitles

1. Download the **Ava-Persian-Windows** ZIP from [Releases](https://github.com/MehdiMM/ava-persian-premiere/releases/latest). GitHub’s source archives omit the executable.
2. [Install the unsigned CEP panel](INSTALL.md) and open **Window → Extensions → Ava Persian**.
3. Open a sequence, mute unwanted tracks and click **Transcribe**. Ava mixes the full timeline. Leave it unchanged until transcription finishes.
4. Review the caption track and correct names and timing. Use **Copy text** for the transcript or **Show files** for the saved files.

Each run creates a dated folder under `%USERPROFILE%\Videos\Ava Persian`.

| File | Contents |
| --- | --- |
| Persian.srt | Timed subtitles. Keep this file with your project. |
| Transcript.txt | Plain Persian text |
| Words.json | Recognized words and timestamps in seconds |

<details>
<summary>Panel screenshots</summary>

<p align="center">
<img src="docs/ready.png" width="48%" align="top" alt="Ava ready to transcribe the active sequence">
<img src="docs/captions.png" width="48%" align="top" alt="Example right-to-left Persian transcript with copy and file controls">
</p>

*Panel screenshots rendered outside Premiere with a sample transcript.*

</details>

## Compatibility

Windows x64 and a CEP-enabled Premiere Pro installation are required. The panel targets Premiere Pro 22 and later. The Windows engine was tested on Persian audio and the panel workflow was tested with a simulated host. Automatic track creation still needs confirmation in Premiere. If it fails, import **Persian.srt** and drag it to the sequence start.

## Speech recognition and credits

Ava uses the Persian model from [Telegram Messenger’s TinyASR model collection](https://huggingface.co/TelegramMessenger/TinyASR), the [TinyASR Rust library](https://github.com/dkaraush/tinyasr) by dkaraush and contributors, and [Silero VAD](https://github.com/snakers4/silero-vad) for speech detection. [Try the upstream speech-to-text demo](https://dkaraush.github.io/tinyasr/web/).

Ava is an independent integration. Adobe and Telegram do not maintain this panel.

## Build from source

With Rust 1.92.0 for x86_64-pc-windows-gnu, run these commands from the repository root in PowerShell. Cargo downloads the locked Unicode dependency on first use.

```powershell
Set-Location local.ava.persian\Source\recognize-win
cargo test --locked
cargo build --release --locked
Copy-Item target\release\recognize.exe ..\..\engine\recognize.exe
```

For MSVC, use [build.ps1](local.ava.persian/Source/build.ps1) with Visual Studio C++ Build Tools. The [manifest](local.ava.persian/CSXS/manifest.xml) carries the panel version.

Released under [GPL-3.0-or-later](LICENSE). See [credits and model provenance](local.ava.persian/NOTICE.txt) and [TinyASR’s additional permission](local.ava.persian/Source/tinyasr/LICENSE-EXCEPTION.md).
