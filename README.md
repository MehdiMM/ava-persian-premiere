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

بالای پنل انتخاب کن چه خروجی‌ای می‌خوای.

- **زیرنویس SRT** یه ترک زیرنویس می‌سازه که متن، زمان‌بندی و فونتش رو توی خود پریمیر تغییر می‌دی. ترک ویدیویی خالی لازم نداری.
- **ویدیوی استایل‌دار** برای ریلز و تنظیم ظاهر زیرنویس توی آواست. برای اولین اجرا بالای ویدیوت یه ترک ویدیویی خالی و بدون قفل بذار.

توی حالت استایل‌دار، فونت‌های Noto Sans Arabic، وزیرمتن، لاله‌زار و جمهوری همراه آوا هستن و نصب جدا نمی‌خوان. اگه زمان‌بندی رو از قبل داری، گزینه‌ی «استفاده از زمان‌بندی قبلی» رو بزن و فایل Words.json همون سکانس رو انتخاب کن. قبل از ساخت خروجی جدید، ترک زیرنویس قبلی رو مخفی کن تا دو تا زیرنویس روی هم نیفته.

پریمیر رو دوباره باز کن، از منوی **Window → Extensions → Ava Persian** برو توی آوا و سکانست رو باز کن. **Transcribe** رو بزن و پوف! زیرنویس فارسی روی تایم‌لاینته. ✨

بالای دکمه‌ی Transcribe یه تیک می‌بینی که نشون می‌ده آوا کدوم قسمت رو زیرنویس می‌کنه.

- **✓ Selection** اگه کلیپی رو انتخاب کنی، فقط همون بازه زیرنویس می‌شه، حتی اگه بیرون In و Out باشه. چند تا کلیپ جدا انتخاب کنی، فاصله‌ی بینشون رو رد می‌کنه.
- **✓ In / Out** اگه چیزی انتخاب نکرده باشی، آوا خودش می‌ره سراغ محدوده‌ای که علامت زدی.
- **✓ Full sequence** اگه نه کلیپی انتخاب کردی نه محدوده‌ای مشخص کردی، کل سکانس زیرنویس می‌شه.

صدای همه‌ی ترک‌های روشن توی اون بازه شنیده می‌شه. اگه صدای یه ترک رو نمی‌خوای، قبلش میوتش کن.

برای زیرنویس ریلز، **Build word by word** رو انتخاب کن. با اسلایدر مشخص کن چند کلمه کنار هم بمونن. مثلاً اگه بذاری روی ۵، هر کلمه که گفته می‌شه به قبلی‌ها اضافه می‌شه و بعد از پنج کلمه گروه بعدی شروع می‌شه. اگه می‌خوای جمله یه‌جا بیاد، **Full sentence** رو بزن.

با دکمه‌ی **FA** بالای پنل، منوها فارسی می‌شن. توی حالت ویدیوی استایل‌دار، از تب **استایل** روی کلاسیک، پاپ، نعنایی یا نئون بزن تا همه‌ی زیرنویس‌ها یک‌جا عوض بشن. برای تغییر بیشتر، فونت، اندازه، رنگ متن، دورخط، پس‌زمینه و سایه رو تنظیم کن و «اعمال روی همه‌ی زیرنویس‌ها» رو بزن. جای متن وسط تصویر، نزدیک پایین کادر، ثابت می‌مونه.

توی حالت استایل‌دار، فایل MOV و فایل زمان‌بندی کنارش رو نگه دار. توی هر دو حالت یه نسخه‌ی SRT هم ذخیره می‌شه.

اگه آوا توی منو نبود، ممکنه لازم باشه حالت توسعه‌ی CEP رو فعال کنی. [راهنمای نصب](INSTALL.md)

توی تست یه کلیپ ۱۵ ثانیه‌ای، مصرف رم موتور تشخیص گفتار آوا حدود ۱۱۰ مگابایت بود. رم خود پریمیر جداست.

## From timeline to subtitles

Choose one output at the top of the panel. Ava remembers your choice.

- **SRT captions** adds a native Premiere caption track. Edit text, timing and typography in Premiere. No empty video track is required.
- **Styled overlay** renders one transparent video clip with Ava’s fonts and Reel presets. Leave an empty, unlocked video track above your footage on the first run.

Use **Use saved timings** with the sequence’s Words.json to skip recognition. When switching to SRT, Ava asks before disabling its visible overlay. Hide any previous native caption track before creating another output. Premiere controls native tracks and Ava cannot remove them automatically.

1. Download the **Ava-Persian-Windows** ZIP from [Releases](https://github.com/MehdiMM/ava-persian-premiere/releases/latest). GitHub’s source archives omit the executable.
2. [Install the unsigned CEP panel](INSTALL.md) and open **Window → Extensions → Ava Persian**.
3. Check the automatic range indicator. **Selection** overrides **In / Out**, including clips outside the marks. Linked or overlapping clips count once. Gaps between separate selections stay empty. Clear the selection to use In / Out, or clear both to use the full sequence.
4. Choose **Full sentence** or **Build word by word**. In build mode each word appears as spoken and stays until the next group. The slider sets a maximum of 3–10 words, initially 5. Sentence endings and pauses can start a new group sooner.
5. Mute unwanted tracks and click **Transcribe**. Premiere exports a temporary full mix without changing marks. The recognizer reads only the displayed time ranges. All audible tracks within those times are included. Keep the sequence unchanged until the subtitles appear.
6. Switch languages with **EN / FA**. In overlay mode, use **Style** to adjust the entire subtitle clip, even after reopening the panel.

## Reel styles

![Four Persian subtitle styles, Classic and Pop above Mint and Neon](docs/presets.png)

In Styled overlay mode, Ava renders one transparent QuickTime clip aligned to the sequence. **Style** updates that clip in place, keeping the text horizontally centered at 78% of frame height. Click **Classic**, **Pop**, **Mint** or **Neon** to restyle all captions. Customize font, size, text and outline colors, stroke width, box color and opacity, bold and shadow, then click **Apply to all captions**. A preset chosen before transcription becomes the starting style.

Keep the MOV and its matching MOV.json together. Each update writes a new media file and relinks the same timeline clip. Do not delete media referenced by saved projects.

Styled overlays include **Noto Sans Arabic**, **Vazirmatn**, **Lalezar** and **Jomhuria** offline. Each [font folder](local.ava.persian/fonts) contains its own SIL Open Font License. These files are loaded inside Ava. If you also want the fonts in Premiere’s native SRT controls, install the TTF files in Windows and restart Premiere.

IRANSans, IRANYekan, B Yekan and Tahoma remain available as local fonts. In overlay mode, new transcriptions replace timings in the selected ranges and preserve the rest. If the sequence dimensions or duration change, rebuild the overlay. Keep it untrimmed at the sequence start.

Each run creates a dated folder under `%USERPROFILE%\Videos\Ava Persian`.

| File | Contents |
| --- | --- |
| Persian.srt | Timed subtitles. Keep this file with your project. |
| AvaOverlay-*.mov | Transparent subtitle clip |
| AvaOverlay-*.mov.json | Timing and style data used for updates |
| Transcript.txt | Plain Persian text |
| Words.json | Recognized words and timestamps in seconds from sequence start |

<details>
<summary>Panel screenshots</summary>

<p align="center">
<img src="docs/ready.png" width="48%" align="top" alt="Ava ready to transcribe the active sequence">
<img src="docs/captions.png" width="48%" align="top" alt="Persian Style tab with Mint selected">
</p>

*Panel screenshots rendered outside Premiere with example settings.*

</details>

## Compatibility

Windows x64 and a CEP-enabled Premiere Pro installation are required. The panel targets Premiere Pro 22 and later. The Windows engine was tested on Persian audio and the panel workflow was tested with a simulated host. Live caption creation, MOV import and relinking still need confirmation in Premiere. If import fails, use **Persian.srt** at the sequence start.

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
