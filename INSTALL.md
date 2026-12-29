# Install Ava Persian on Windows x64

1. Download **Ava-Persian-Windows-1.0.1.zip** from [GitHub Releases](https://github.com/MehdiMM/ava-persian-premiere/releases/tag/v1.0.1). Extract it and close Premiere Pro.
2. Press **Win + R**, paste `%APPDATA%\Adobe` and press Enter. Create the folders **CEP** and **extensions** inside it if needed.
3. Copy the complete **local.ava.persian** folder into **CEP\extensions**. Check these paths. There should be only one level named local.ava.persian.

```text
%APPDATA%\Adobe\CEP\extensions\local.ava.persian\
    CSXS\manifest.xml
    engine\recognize.exe
    engine\fa.tzf
    engine\vad.onnx
    index.html
    host.jsx
    panel.js
    style.css
```

4. Ava is an unsigned development panel. If unsigned panels are already enabled, skip this step. Otherwise review [Adobe’s CEP guide](https://github.com/Adobe-CEP/CEP-Resources/blob/master/CEP_12.x/Documentation/CEP%2012%20HTML%20Extension%20Cookbook.md) first. Development mode permits **other unsigned extensions** to run for your account too. Only use extensions you trust. If permitted, open Registry Editor and record the previous value. Under `HKEY_CURRENT_USER\Software\Adobe\CSXS.12` for CEP 12, create or set the **String Value** (REG_SZ) named **PlayerDebugMode** to **1**. For CEP 11 use **CSXS.11** instead. Use the CEP runtime version, not the Premiere year.
5. Restart Premiere and choose **Window → Extensions → Ava Persian**. Check for **On device · 1.0.1**. Open a sequence and click **Transcribe**.

## Troubleshooting

- **Old version or missing panel** — Check folder nesting and the CEP version. Look for an older copy in `C:\Program Files (x86)\Common Files\Adobe\CEP\extensions`. Back up any old Ava folder outside the extensions directories before replacing it.
- **Missing engine** — Use the release ZIP. Check the three engine files above. If Windows flags the executable, review the alert before proceeding.
- **Preset prompt** — Click **Choose** and select **Waveform Audio 48kHz 16-bit.epr** inside your Premiere installation under `MediaIO\systempresets\3F3F3F3F_57415645`. Allow about 700 MB of free space per hour for temporary WAV audio.
- **Missing captions** — Open **Show files**, import **Persian.srt** into Premiere and drag it to the beginning of the sequence. Check that the dialogue track is audible if no speech was detected.

To uninstall, close Premiere and remove only the Ava extension folder. Restore the previous PlayerDebugMode value if you changed it solely for Ava. Saved transcripts remain in `%USERPROFILE%\Videos\Ava Persian`.

## راهنمای نصب فارسی

۱. فایل زیپ ویندوز را از بخش Releases دانلود و استخراج کنید و پریمیر را ببندید.

۲. کلیدهای Win + R را بزنید و مسیر زیر را باز کنید. اگر پوشه‌ها وجود ندارند، آن‌ها را بسازید.

```text
%APPDATA%\Adobe\CEP\extensions
```

۳. پوشهٔ local.ava.persian را کامل در این مسیر کپی کنید. فایل recognize.exe باید داخل پوشهٔ engine باشد.

۴. این افزونه امضای دیجیتال ندارد. اگر حالت توسعه فعال نیست، مرحلهٔ ۴ بالا را برای نسخهٔ CEP خود بخوانید. فعال‌کردن این گزینه به افزونه‌های بدون امضای دیگر هم اجازهٔ اجرا می‌دهد.

۵. پریمیر را باز کنید و از منوی Window و سپس Extensions گزینهٔ Ava Persian را انتخاب کنید. سکانس را باز کنید و روی Transcribe بزنید. اگر زیرنویس به تایم‌لاین اضافه نشد، از طریق Show files فایل Persian.srt را پیدا کنید و به ابتدای سکانس بکشید.
