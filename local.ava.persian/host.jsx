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
    function mediaPath(item) {
        try { return String(item.getMediaPath()); } catch (_) { return ""; }
    }
    function isAva(file) { return /[\\\/]AvaOverlay-[0-9]+-[0-9]+\.mov$/i.test(file); }
    function locked(track) {
        try { return typeof track.isLocked === "function" ? track.isLocked() : track.isLocked === true; }
        catch (_) { return false; }
    }
    function locate(seq) {
        var tracks=seq.videoTracks, i,j,track,clip,file,found=null,top=-1,empty=-1;
        for (i=tracks.numTracks-1;i>=0;i--) {
            track=tracks[i];
            if (track.clips.numItems && top<0) top=i;
            if (top<0 && !track.clips.numItems && !locked(track) && !track.isMuted()) empty=i;
            for (j=0;j<track.clips.numItems;j++) {
                clip=track.clips[j];
                file=mediaPath(clip.projectItem);
                if (!isAva(file)) {
                    if (clip.projectItem && isAva("/"+clip.projectItem.name)) throw Error("Relink the existing Ava MOV first.");
                    continue;
                }
                if (found) {
                    if (found.index!==i || found.item.nodeId!==clip.projectItem.nodeId ||
                        found.clips[found.clips.length-1].end.seconds>clip.start.seconds)
                        throw Error("Multiple Ava overlays. Keep only one.");
                    found.clips.push(clip);
                    continue;
                }
                if (locked(track)) throw Error("Unlock the Ava video track.");
                found={item:clip.projectItem,path:file,track:track,index:i,clip:clip,clips:[clip]};
            }
        }
        if(found) return found;
        if(empty<0) throw Error("Add an empty, unlocked video track above your footage.");
        return {track:tracks[empty],path:""};
    }
    function sameFile(a,b) { return String(a).replace(/\\/g,"/").toLowerCase()===String(b).replace(/\\/g,"/").toLowerCase(); }
    function ensurePrivate(item,count) {
        var list=app.project.sequences, refs=0, i,j,k,t,other;
        for(i=0;i<list.numSequences;i++) {
            for(j=0;j<list[i].videoTracks.numTracks;j++) {
                t=list[i].videoTracks[j];
                for(k=0;k<t.clips.numItems;k++) {
                    other=t.clips[k].projectItem;
                    if(other && other.nodeId===item.nodeId && ++refs>count)
                        throw Error("This Ava clip is shared by multiple timelines. Make it independent first.");
                }
            }
        }
    }
    function visibleOverlay(seq) {
        var i,j,t,c,found=null;
        for (i=0;i<seq.videoTracks.numTracks;i++) {
            t=seq.videoTracks[i];
            if (t.isMuted()) continue;
            for (j=0;j<t.clips.numItems;j++) {
                c=t.clips[j];
                if (!c.disabled && isAva(mediaPath(c.projectItem))) {
                    if(found && (found.index!==i || found.projectItem.nodeId!==c.projectItem.nodeId))
                        throw Error("Multiple Ava overlays. Keep only one.");
                    if(locked(t))throw Error("Unlock the Ava video track.");
                    if(!found)found={index:i,projectItem:c.projectItem,clips:[]};
                    found.clips.push(c);
                }
            }
        }
        return found;
    }
    // Each cue uses the same range in the rendered movie and on the timeline.
    function insertCuts(track,item,cuts,step) {
        var i,a,b,c;
        try {
            for(i=0;i<cuts.length;i++){
                a=String(cuts[i][0]*step);
                b=String(cuts[i][1]*step);
                item.setOutPoint(b,4);
                item.setInPoint(a,4);
                track.overwriteClip(item,a);
                c=track.clips[i];
                if(track.clips.numItems!==i+1 || !c || c.start.ticks!=a || c.end.ticks!=b || c.inPoint.ticks!=a)
                    throw Error("Premiere could not place the subtitle at its SRT timing.");
            }
        } finally {
            item.clearInPoint();
            item.clearOutPoint();
        }
    }
    function clearCuts(track,item) {
        for(var i=track.clips.numItems-1;i>=0;i--){
            var c=track.clips[i];
            if(c.projectItem.nodeId===item.nodeId)c.remove(false,false);
        }
        if(track.clips.numItems)throw Error("Use a dedicated Ava track to change subtitle timing.");
    }
    function scope(seq) {
        var items = seq.getSelection(), spans = [], i, clip, a, b;
        var end = Number(seq.end) / 254016000000;
        var frame = Number(seq.timebase) / 254016000000 || 1/30;
        if (!(end > 0)) throw Error("Open a sequence with audio.");
        if (!items || typeof items.length !== "number") throw Error("Could not read the timeline selection.");
        for (i = 0; i < items.length; ++i) {
            clip = items[i];
            if (isAva(mediaPath(clip.projectItem))) continue;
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
            var settings=seq.getSettings();
            return key(seq) + "\n" + String(app.path) + "\n" + scope(seq) + "\n" +
                settings.videoFrameWidth + "," + settings.videoFrameHeight + "," + (Number(seq.end)/254016000000);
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
        srtInfo: function(id) {
            var seq=check(id), clip=visibleOverlay(seq);
            return [Number(seq.end)/254016000000,Number(seq.timebase)/254016000000,
                clip ? mediaPath(clip.projectItem) : ""].join("\n");
        },
        captions: function(id,path,expected) {
            var seq=check(id), bin=app.project.rootItem, before=bin.children.numItems, i,item,clip;
            if(!app.project.importFiles([path],true,bin,false))throw Error("SRT saved. Import Persian.srt manually.");
            for(i=0;i<15 && !item;i++){
                item=itemFor(bin,path,before);
                if(!item)$.sleep(100);
            }
            if(!item)throw Error("SRT saved. Import Persian.srt manually.");
            seq=check(id);
            clip=visibleOverlay(seq);
            if(!sameFile(expected,clip?mediaPath(clip.projectItem):""))throw Error("Timeline changed. Try again.");
            try {
                for(i=0;clip && i<clip.clips.length;i++){
                    clip.clips[i].disabled=true;
                    if(!clip.clips[i].disabled)throw Error("Disable the Ava overlay before adding captions.");
                }
                if(!seq.createCaptionTrack(item,0))throw Error("SRT saved. Import Persian.srt manually.");
            } catch(e) {
                if(clip)for(i=0;i<clip.clips.length;i++)clip.clips[i].disabled=false;
                throw e;
            }
            return "added";
        },
        overlay: function(id) {
            var seq=check(id), state=locate(seq), settings=seq.getSettings();
            return [settings.videoFrameWidth,settings.videoFrameHeight,Number(seq.end)/254016000000,
                Number(seq.timebase)/254016000000,state.path,state.clip && state.clip.disabled ? "off":"on"].join("\n");
        },
        place: function(id,previous,file,activate,cuts) {
            var seq=check(id), state=locate(seq), bin=app.project.rootItem, item, i, before=bin.children.numItems;
            if (!sameFile(previous,state.path) || !isAva(file) || !(new File(file)).exists)
                throw Error("Timeline changed. Try again.");
            var step=Number(seq.timebase), old=[], changed=false, c, a, b;
            if(!cuts || !cuts.length)throw Error("Missing subtitle timings.");
            for(i=0;i<cuts.length;i++){
                if(cuts[i][0]<0 || cuts[i][1]<=cuts[i][0] || (i && cuts[i][0]<cuts[i-1][1]))
                    throw Error("Invalid subtitle timings.");
            }
            if (state.item) {
                item=state.item;
                ensurePrivate(item,state.clips.length);
                changed=cuts.length!==state.clips.length;
                for(i=0;i<state.clips.length;i++){
                    c=state.clips[i];
                    a=Math.round(Number(c.start.ticks)/step);
                    b=Math.round(Number(c.end.ticks)/step);
                    if(c.inPoint.ticks!=c.start.ticks || !!c.disabled!==!!state.clip.disabled)
                        throw Error("Restore the Ava clips before updating.");
                    old.push([a,b]);
                    if(!cuts[i] || cuts[i][0]!==a || cuts[i][1]!==b)changed=true;
                }
                if(changed && state.track.clips.numItems!==old.length)
                    throw Error("Use a dedicated Ava track to change subtitle timing.");
                if(state.clip.disabled && !activate)throw Error("Timeline changed. Try again.");
                if(!item.canChangeMediaPath()) throw Error("Premiere cannot relink this clip.");
                item.changeMediaPath(file);
                if(!sameFile(mediaPath(item),file)) throw Error("Premiere could not update the clip.");
                try { item.refreshMedia(); } catch (_) {}
                if(changed){
                    try {
                        clearCuts(state.track,item);
                        insertCuts(state.track,item,cuts,step);
                    } catch(e) {
                        item.changeMediaPath(previous);
                        clearCuts(state.track,item);
                        insertCuts(state.track,item,old,step);
                        if(activate)for(i=0;i<old.length;i++)state.track.clips[i].disabled=true;
                        throw e;
                    }
                } else if(activate)for(i=0;i<state.clips.length;i++)state.clips[i].disabled=false;
                return "updated";
            }
            if (!app.project.importFiles([file],true,bin,false)) throw Error("Premiere could not import the MOV.");
            for (i=0;i<15 && !item;i++) {
                item=itemFor(bin,file,before);
                if (!item) $.sleep(100);
            }
            if(!item || !sameFile(mediaPath(item),file)) throw Error("Premiere could not import the MOV.");
            state=locate(check(id));
            if(state.path || state.track.clips.numItems) throw Error("Timeline changed. Try again.");
            try { insertCuts(state.track,item,cuts,step); }
            catch(e) { clearCuts(state.track,item); throw e; }
            return "added";
        }
    };
}());
