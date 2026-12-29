// SPDX-License-Identifier: GPL-3.0-or-later
// Keep ExtendScript ES3 compatible. Return only strings through CEP.
var AvaPersianHost = (function () {
    function current() {
        var seq = app.project.activeSequence;
        if (!seq) throw Error("Open a sequence in Premiere first.");
        return seq;
    }
    function key(seq) {
        return encodeURIComponent(String(app.project.documentID || app.project.path) + "|" + String(seq.sequenceID) + "|" + String(seq.end));
    }
    function check(id) {
        var seq = current();
        if (key(seq) !== id) throw Error("The sequence changed. Use the saved SRT to add captions manually.");
        return seq;
    }
    function itemFor(bin, path, before) {
        var items = bin.children, i, item, media;
        for (i = items.numItems - 1; i >= 0; --i) {
            item = items[i];
            if (item.type === ProjectItemType.BIN) continue;
            // Some Premiere versions expose an empty media path for imported caption assets.
            if (i >= before && item.name === new File(path).name) return item;
            try {
                media = item.getMediaPath();
                if (media && new File(media).fsName === new File(path).fsName) return item;
            } catch (_) {}
        }
        return null;
    }
    return {
        info: function () {
            return key(current()) + "\n" + String(app.path);
        },
        mix: function (id, presets, wav) {
            var seq = check(id), i, ext, epr, ok;
            for (i = 0; i < presets.length; ++i) {
                try { ext = String(seq.getExportFileExtension(presets[i])).replace(/^\./, "").toLowerCase(); }
                catch (_) { continue; }
                if (ext === "wav") { epr = presets[i]; break; }
            }
            if (!epr) throw Error("No WAV preset found. Choose a Waveform Audio .epr in the panel, then retry.");
            ok = seq.exportAsMediaDirect(wav, epr, 0);
            if (ok === false || !(new File(wav)).exists) throw Error("Premiere could not export audio. Check the sequence and WAV preset.");
            return epr;
        },
        attach: function (id, path) {
            var seq = check(id), bin = app.project.rootItem, item, i, before = bin.children.numItems;
            if (!app.project.importFiles([path], true, bin, false)) throw Error("Import the saved Persian.srt manually. Premiere declined the import.");
            for (i = 0; i < 15 && !item; ++i) {
                item = itemFor(bin, path, before);
                if (!item) $.sleep(100);
            }
            if (!item || !check(id).createCaptionTrack(item, 0)) throw Error("SRT imported. Drag it to the sequence start to create the caption track.");
            return "Persian caption track added";
        }
    };
}());
