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
// A new recognition replaces only its selected time spans. Preserve other captions.
function merge(previous,ranges,parts){
    let keep=previous;
    for(const [a,b] of ranges){
        keep=keep.flatMap(p=>{
            if(p.end<=a || p.start>=b)return [p];
            return [[p.start,a],[b,p.end]].filter(([x,y])=>x<y).map(([start,end])=>({
                start,end,words:p.words.filter(w=>w.start>=start && w.start<end)
                    .map(w=>({...w,end:Math.min(end,w.end)}))
            })).filter(p=>p.words.length);
        });
    }
    return keep.concat(parts).sort((a,b)=>a.start-b.start);
}
module.exports={captions,stamp,srt,merge};
