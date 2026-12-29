<p align="center"><img src="docs/logo.svg" width="88" alt="Ava waveform"></p>

<h1 align="center">Ava Persian · آوا</h1>
<p align="center">Offline Persian subtitles for Adobe Premiere Pro on Windows</p>
<p align="center" dir="rtl">با آوا توی خود پریمیر برای ویدیوت زیرنویس فارسی بساز. اینترنت نمی‌خواد و رم کمی هم مصرف می‌کنه.</p>

<p align="center"><a href="https://github.com/MehdiMM/ava-persian-premiere/releases/latest"><strong>Download for Windows x64</strong></a> · <a href="INSTALL.md">Installation / راهنمای نصب</a> · <a href="CHANGELOG.md">Changelog</a></p>

Ava uses [Telegram’s TinyASR](https://huggingface.co/TelegramMessenger/TinyASR) to transcribe Persian speech from your active sequence. The release includes the model and Windows engine. No account, API key or internet connection is required for transcription.

![Select a video clip in Premiere, click Transcribe in Ava and review the Persian caption track](docs/walkthrough.gif)

*Illustrated walkthrough with one clip. The check mark shows the range Ava will transcribe.*

## چطوری زیرنویس بسازم؟

[نسخه‌ی ویندوز رو دانلود کن](https://github.com/MehdiMM/ava-persian-premiere/releases/latest)

پریمیر رو ببند، فایل زیپ ویندوز رو از حالت فشرده دربیار و کل پوشه‌ی `local.ava.persian` رو کپی کن اینجا 👇

```text
C:\Program Files (x86)\Common Files\Adobe\CEP\extensions
```

پریمیر رو دوباره باز کن، از منوی **Window → Extensions → Ava Persian** برو توی آوا و سکانست رو باز کن. **Transcribe** رو بزن و پوف! زیرنویس فارسی روی تایم‌لاینته. ✨

بالای دکمه‌ی Transcribe یه تیک می‌بینی که نشون می‌ده آوا کدوم قسمت رو زیرنویس می‌کنه.

- **✓ Selection** اگه کلیپی رو انتخاب کنی، فقط همون بازه زیرنویس می‌شه، حتی اگه بیرون In و Out باشه. چند تا کلیپ جدا انتخاب کنی، فاصله‌ی بینشون رو رد می‌کنه.
- **✓ In / Out** اگه چیزی انتخاب نکرده باشی، آوا خودش می‌ره سراغ محدوده‌ای که علامت زدی.
- **✓ Full sequence** اگه نه کلیپی انتخاب کردی نه محدوده‌ای مشخص کردی، کل سکانس زیرنویس می‌شه.

صدای همه‌ی ترک‌های روشن توی اون بازه شنیده می‌شه. اگه صدای یه ترک رو نمی‌خوای، قبلش میوتش کن.

برای زیرنویس ریلز، **Build word by word** رو انتخاب کن. با اسلایدر مشخص کن چند کلمه کنار هم بمونن. مثلاً اگه بذاری روی ۵، هر کلمه که گفته می‌شه به قبلی‌ها اضافه می‌شه و بعد از پنج کلمه گروه بعدی شروع می‌شه. اگه می‌خوای جمله یه‌جا بیاد، **Full sentence** رو بزن.

برای عوض کردن فونت، بعد از زیرنویس توی تب **Style** فونت رو انتخاب کن و **Add styled copy** رو بزن. آوا از روی زمان‌بندی قبلی یه ترک جدید می‌سازه. ترک قبلی رو مخفی کن. اگه پریمیر فونت رو عوض نکرد، زیرنویس‌ها رو انتخاب کن و توی Properties فونت رو تنظیم کن.

اگه آوا توی منو نبود، ممکنه لازم باشه حالت توسعه‌ی CEP رو فعال کنی. [راهنمای نصب](INSTALL.md)

توی تست یه کلیپ ۱۵ ثانیه‌ای، مصرف رم موتور تشخیص گفتار آوا حدود ۱۱۰ مگابایت بود. رم خود پریمیر جداست.

## From timeline to subtitles

1. Download the **Ava-Persian-Windows** ZIP from [Releases](https://github.com/MehdiMM/ava-persian-premiere/releases/latest). GitHub’s source archives omit the executable.
2. [Install the unsigned CEP panel](INSTALL.md) and open **Window → Extensions → Ava Persian**.
3. Check the automatic range indicator. **Selection** overrides **In / Out**, including clips outside the marks. Linked or overlapping clips count once. Gaps between separate selections stay empty. Clear the selection to use In / Out, or clear both to use the full sequence.
4. Choose **Full sentence** or **Build word by word**. In build mode each word appears as spoken and stays until the next group. The slider sets a maximum of 3–10 words, initially 5. Sentence endings and pauses can start a new group sooner.
5. Mute unwanted tracks and click **Transcribe**. Premiere exports a temporary full mix without changing marks. The recognizer reads only the displayed time ranges. All audible tracks within those times are included. Keep the sequence unchanged until the track appears.
6. Use **Style → Add styled copy** after transcription for another track without running recognition again. Pick IRANSans, IRANYekan, B Yekan or Tahoma. Fonts must be installed locally. Hide the previous track. Copies use the original recognition results for the current panel session and do not include manual edits.

Premiere controls the appearance of imported [TTML captions](https://helpx.adobe.com/ie/premiere/desktop/add-text-images/insert-captions/supported-file-formats-for-captions.html). If it ignores the XML font, select the captions together and choose that font in Properties. Premiere default uses SRT. Review timing on the timeline and use **Show files** for the transcript.

Each run creates a dated folder under `%USERPROFILE%\Videos\Ava Persian`.

| File | Contents |
| --- | --- |
| Persian.srt | Timed subtitles. Keep this file with your project. |
| Persian.xml | Styled TTML when a font is selected. Keep the imported file in place. |
| Transcript.txt | Plain Persian text |
| Words.json | Recognized words and timestamps in seconds from sequence start |

<details>
<summary>Panel screenshots</summary>

<p align="center">
<img src="docs/ready.png" width="48%" align="top" alt="Ava ready to transcribe the active sequence">
<img src="docs/captions.png" width="48%" align="top" alt="Style tab with IRANYekan selected">
</p>

*Panel screenshots rendered outside Premiere with example settings.*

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
