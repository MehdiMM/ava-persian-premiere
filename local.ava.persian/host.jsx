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
    function scope(seq) {
        var items = seq.getSelection(), spans = [], i, clip, a, b;
        var end = Number(seq.end) / 254016000000;
        var frame = Number(seq.timebase) / 254016000000 || 1/30;
        if (!(end > 0)) throw Error("Open a sequence with audio.");
        if (!items || typeof items.length !== "number") throw Error("Could not read the timeline selection.");
        for (i = 0; i < items.length; ++i) {
            clip = items[i];
            a = Number(clip.start.seconds);
            b = Number(clip.end.seconds);
            if (!(a >= 0 && b > a)) throw Error("Select a video or audio clip.");
            spans.push([a, b]);
        }
        var mode = "selection";
        if (!spans.length) {
            a = Number(seq.getInPoint());
            b = Number(seq.getOutPoint());
            if (!isFinite(a) || a < 0) a = 0;
            if (!isFinite(b) || b <= 0 || b > end) b = end;
            if (b <= a) throw Error("Check the sequence In and Out marks.");
            mode = a > 0 || b < end - 0.00001 ? "marks" : "full";
            spans.push([a,b]);
        }
        spans.sort(function(x,y){return x[0]-y[0];});
        var merged = [], last;
        for (i = 0; i < spans.length; ++i) {
            last = merged[merged.length-1];
            if (last && spans[i][0] <= last[1]+0.000001) last[1] = Math.max(last[1],spans[i][1]);
            else merged.push(spans[i]);
        }
        return mode + "|" + frame + "|" + merged.join(";");
    }
    return {
        info: function () {
            var seq = current();
            return key(seq) + "\n" + String(app.path) + "\n" + scope(seq);
        },
        mix: function (id, presets, wav, expected) {
            var seq = check(id), i, ext, epr, ok;
            if (scope(seq) !== expected) throw Error("The selected range changed. Click Transcribe again.");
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
            if (!app.project.importFiles([path], true, bin, false)) throw Error("Premiere declined the import. Use Show files to import the saved SRT.");
            for (i = 0; i < 15 && !item; ++i) {
                item = itemFor(bin, path, before);
                if (!item) $.sleep(100);
            }
            if (!item || !check(id).createCaptionTrack(item, 0)) throw Error("Caption file imported. Drag it to the sequence start to create the caption track.");
            return "Persian caption track added";
        }
    };
}());
