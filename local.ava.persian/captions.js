// SPDX-License-Identifier: GPL-3.0-or-later
'use strict';
function captions(parts, frame, limit) {
    const cues = [];
    for (const {start,end,words} of parts) {
        const tokens = [];
        for (const w of words) {
            const text = w.text.trim(), prev = tokens[tokens.length-1];
            if (!text || w.start >= end) continue;
            if (prev && (w.join || /^[،.!?؛؟:…]+$/.test(text))) {
                prev.text += text;
                prev.end = Math.max(prev.end,w.end);
            } else tokens.push({...w,text});
        }
        let sentence = [];
        function emit(list,stop) {
            const first = list[0], last = list[list.length-1];
            const until = Math.min(end,stop,Math.max(first.start+1,last.end+0.38,last.start+0.32));
            const anchor = Math.max(start, first.start);
            let line = '', pending;
            for (const token of list) {
                line += (line ? ' ' : '') + token.text;
                const at = limit ? Math.max(start,Math.round(token.start/frame)*frame) : anchor;
                if (pending && at-pending.start > frame*0.9 && until-at >= frame*0.9) {
                    pending.end = at;
                    cues.push(pending);
                    pending = null;
                }
                if (!pending) pending = {start:at,end:until};
                pending.text = line;
            }
            if (pending && pending.end-pending.start >= frame*0.9) cues.push(pending);
        }
        function flush(stop) {
            // Keep a final word with its neighbours instead of flashing it alone.
            for (let i=0;i<sentence.length;) {
                const remaining = sentence.length-i;
                let n = limit ? Math.min(limit,remaining) : remaining;
                if (limit && remaining-n===1 && n>2) n--;
                const next = sentence[i+n];
                emit(sentence.slice(i,i+n),next ? Math.round(next.start/frame)*frame : stop);
                i+=n;
            }
            sentence=[];
        }
        for (const w of tokens) {
            const prev = sentence[sentence.length-1];
            if (prev && (/[.!?؟…]["»’)]*$/.test(prev.text) || w.start-prev.end>=0.75))
                flush(limit ? Math.round(w.start/frame)*frame : w.start);
            sentence.push(w);
        }
        flush(end);
    }
    return cues;
}
function stamp(t) {
    const ms = Math.round(t*1000);
    return [Math.floor(ms/3600000),Math.floor(ms/60000)%60,Math.floor(ms/1000)%60]
        .map(n=>String(n).padStart(2,'0')).join(':')+'.'+String(ms%1000).padStart(3,'0');
}
function srt(cues) {
    return cues.map((c,i)=> (i+1)+'\n'+stamp(c.start).replace('.',',')+' --> '+
        stamp(c.end).replace('.',',')+'\n'+c.text+'\n').join('\n');
}
function ttml(cues,font) {
    const escape = s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
    return '<?xml version="1.0" encoding="UTF-8"?>\n'+
        '<tt xmlns="http://www.w3.org/ns/ttml" xmlns:tts="http://www.w3.org/ns/ttml#styling" xml:lang="fa">\n'+
        '<head><styling><style xml:id="ava" tts:fontFamily="'+escape(font)+'" tts:color="white" tts:textAlign="center" tts:direction="rtl" tts:unicodeBidi="embed"/></styling>'+
        '<layout><region xml:id="lower" tts:origin="5% 60%" tts:extent="90% 32%" tts:displayAlign="after"/></layout></head>\n'+
        '<body region="lower"><div>\n'+cues.map(c=>'<p style="ava" begin="'+stamp(c.start)+'" end="'+stamp(c.end)+'">'+escape(c.text)+'</p>').join('\n')+
        '\n</div></body></tt>\n';
}
module.exports={captions,stamp,srt,ttml};
