# Install Ava Persian on Windows x64

Hover over **?** beside Ava to play the help GIF. Click to keep it open and press Esc to dismiss. **EN / FA** switches the instructions and the animation.

In **Styled overlay → Style → + Font**, choose a TTF, OTF, WOFF or WOFF2 file, or type the exact name of an installed font. Ava stores imported fonts locally in the panel profile. Reimport the font if you move a project to another machine. Choose a font with Persian characters.

Portrait sequences show **Text placement**. Choose **Instagram Reels** or **YouTube Shorts** before transcribing. To reposition an existing overlay, click **Apply to all captions** in Style. **Show guides** toggles the suggested safe area in Ava’s sample preview only. It never draws guides into exported media. In SRT mode, use the guide as a reference and set the position in Premiere.

Choose one output at the top of the panel. Ava remembers your choice.

- **SRT captions** adds a native Premiere caption track. Edit text, timing and typography in Premiere. No empty video track is required.
- **Styled overlay** renders one transparent video clip with Ava’s fonts and Reel presets. Leave an empty, unlocked video track above your footage on the first run.

Use **Use saved timings** with the sequence’s Words.json to skip recognition. When switching to SRT, Ava asks before disabling its visible overlay. Hide any previous native caption track before creating another output. Premiere controls native tracks and Ava cannot remove them automatically.

1. Download **Ava-Persian-Windows-1.4.0.zip** from [GitHub Releases](https://github.com/MehdiMM/ava-persian-premiere/releases/tag/v1.4.0). Extract it and close Premiere Pro.
2. Open File Explorer and paste `C:\Program Files (x86)\Common Files\Adobe\CEP\extensions` into the address bar. Windows may ask for administrator permission.
3. Copy the complete **local.ava.persian** folder there. If you prefer a per-user installation, use `%APPDATA%\Adobe\CEP\extensions` instead. Use only one location.

```text
C:\Program Files (x86)\Common Files\Adobe\CEP\extensions\local.ava.persian\
    CSXS\manifest.xml
    engine\recognize.exe
    engine\fa.tzf
    engine\vad.onnx
    index.html
    host.jsx
    captions.js
    panel.js
    extras.js
    help-en.gif
    help-fa.gif
    logo.svg
    looks.js
    fonts/
    movie.js
    ui.js
    style.css
```

4. Ava is an unsigned development panel. If unsigned panels are already enabled, skip this step. Otherwise review [Adobe’s CEP guide](https://github.com/Adobe-CEP/CEP-Resources/blob/master/CEP_12.x/Documentation/CEP%2012%20HTML%20Extension%20Cookbook.md) first. Development mode permits **other unsigned extensions** to run for your account too. Only use extensions you trust. If permitted, open Registry Editor and record the previous value. Under `HKEY_CURRENT_USER\Software\Adobe\CSXS.12` for CEP 12, create or set the **String Value** (REG_SZ) named **PlayerDebugMode** to **1**. For CEP 11 use **CSXS.11** instead. Use the CEP runtime version, not the Premiere year.
5. Restart Premiere and choose **Window → Extensions → Ava Persian**. Check for **On device · 1.4.0**. Select clips or mark In and Out, check the indicated range, then click **Transcribe**.

Styled overlays include **Noto Sans Arabic**, **Vazirmatn**, **Lalezar** and **Jomhuria** offline. Each [font folder](local.ava.persian/fonts) contains its own SIL Open Font License. These files are loaded inside Ava. If you also want the fonts in Premiere’s native SRT controls, install the TTF files in Windows and restart Premiere.

In Styled overlay mode, Ava renders one transparent QuickTime clip aligned to the sequence. **Style** updates that clip in place, keeping text horizontally centered. Standard placement uses 78% of frame height. Click **Classic**, **Pop**, **Mint** or **Neon** to restyle all captions. Customize font, size, text and outline colors, stroke width, box color and opacity, bold and shadow, then click **Apply to all captions**. A preset chosen before transcription becomes the starting style.

Keep the MOV and its matching MOV.json together. Each update writes a new media file and relinks the same timeline clip. Do not delete media referenced by saved projects.

## Troubleshooting

- **Old version or missing panel** — Check folder nesting and the CEP version. Check both the system folder and `%APPDATA%\Adobe\CEP\extensions` for duplicate copies. Back up any old Ava folder outside the extensions directories before replacing it.
- **Missing engine** — Use the release ZIP. Check the three engine files above. If Windows flags the executable, review the alert before proceeding.
- **Preset prompt** — Click **Choose** and select **Waveform Audio 48kHz 16-bit.epr** inside your Premiere installation under `MediaIO\systempresets\3F3F3F3F_57415645`. Allow about 700 MB of free space per hour for temporary WAV audio.
- **Missing captions** — Open **Show files**, import **Persian.srt** into Premiere and drag it to the beginning of the sequence. Check that the dialogue track is audible if no speech was detected.

To uninstall, close Premiere and remove only the Ava extension folder. Restore the previous PlayerDebugMode value if you changed it solely for Ava. Saved transcripts remain in `%USERPROFILE%\Videos\Ava Persian`.

## راهنمای نصب فارسی

[نسخه‌ی ویندوز رو از اینجا بگیر](https://github.com/MehdiMM/ava-persian-premiere/releases/latest). اسم فایل با **Ava-Persian-Windows** شروع می‌شه.

پریمیر رو ببند، فایل زیپ ویندوز رو از حالت فشرده دربیار و کل پوشه‌ی `local.ava.persian` رو کپی کن اینجا 👇

```text
C:\Program Files (x86)\Common Files\Adobe\CEP\extensions
```

برای دیدن راهنمای متحرک، موس رو روی **؟** کنار اسم آوا نگه دار. اگه روش کلیک کنی، راهنما باز می‌مونه. با Esc می‌تونی ببندیش.

توی تب **استایل**، «افزودن +» رو بزن و فایل فونتت رو انتخاب کن یا اسم فونتی رو که روی ویندوز نصب کردی بنویس. فایل فونت روی کامپیوتر خودت می‌مونه.

اگه سکانست عمودیه، برای ریلز یا شورتس جای متن رو انتخاب کن. «نمایش راهنما» محدوده‌ی پیشنهادی رو توی پیش‌نمایش پنل نشون می‌ده. خط‌ها توی خروجی نمیان. اگه قبلاً زیرنویس استایل‌دار ساختی، توی تب استایل «اعمال روی همه‌ی زیرنویس‌ها» رو بزن. برای SRT، جای متن رو توی خود پریمیر تنظیم کن.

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

اگه ویندوز اجازه‌ی کپی نداد، می‌تونی به‌جاش از مسیر زیر استفاده کنی. آوا رو فقط توی یکی از این دو مسیر نصب کن.

```text
%APPDATA%\Adobe\CEP\extensions
```

اگه آوا توی منو نبود، ممکنه لازم باشه حالت توسعه‌ی CEP رو فعال کنی. آوا امضای دیجیتال نداره. قبل از تغییر تنظیمات، مرحله‌ی ۴ بالا رو بخون. با فعال کردن این گزینه، بقیه‌ی افزونه‌های بدون امضا هم می‌تونن اجرا بشن.

اگه زیرنویس روی تایم‌لاین نیومد، روی **Show files** بزن و فایل `Persian.srt` رو بکش اول سکانس.
