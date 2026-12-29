// SPDX-License-Identifier: GPL-3.0-or-later
// QuickTime Animation, 32-bit straight alpha. Each caption change is a seekable
// frame. Unchanged frames repeat the previous image without copying its pixels.
'use strict';
const fs=require('fs');
const zero=Buffer.alloc, cat=(...chunks)=>Buffer.concat(chunks);
const str=s=>Buffer.from(s,'ascii');
function u32(...n){const b=zero(n.length*4);n.forEach((v,i)=>b.writeUInt32BE(v,i*4));return b;}
function u16(...n){const b=zero(n.length*2);n.forEach((v,i)=>b.writeUInt16BE(v,i*2));return b;}
function atom(name,...data){
    return cat(u32(8+data.reduce((n,x)=>n+x.length,0)),str(name),...data);
}
function ratio(frame) {
    for(const scale of [24000,30000,60000,120000,1000,1000000]){
        const n=Math.round(frame*scale);
        if(n>0 && Math.abs(n/scale-frame)<1e-10)return [scale,n];
    }
    return [1000000,Math.round(frame*1000000)];
}
function index(width,height,frame,sizes,keys,offset){
    const [scale,step]=ratio(frame), count=sizes.length, duration=step*count;
    if(duration>=4294967296)throw Error('Sequence duration exceeds MOV time scale.');
    const matrix=u32(65536,0,0,0,65536,0,0,0,1073741824);
    const mvhd=atom('mvhd',u32(0,0,0,scale,duration,65536),u16(256),zero(10),matrix,zero(24),u32(2));
    const tkhd=atom('tkhd',u32(7,0,0,1,0,duration),zero(16),matrix,u32(width*65536,height*65536));
    const mdhd=atom('mdhd',u32(0,0,0,scale,duration),u16(0,0));
    const hdlr=atom('hdlr',u32(0),str('mhlrvide'),zero(12),Buffer.from([3]),str('Ava'));
    const vmhd=atom('vmhd',u32(1),u16(0,0,0,0));
    const dinf=atom('dinf',atom('dref',u32(0,1),atom('url ',u32(1))));
    const sample=atom('rle ',zero(6),u16(1,0,0),str('appl'),u32(0,1024),u16(width,height),
        u32(72*65536,72*65536,0),u16(1),Buffer.from([9]),str('Animation'),zero(22),u16(32,65535));
    function array(values){const b=zero(values.length*4);values.forEach((v,i)=>b.writeUInt32BE(v,i*4));return b;}
    const stbl=atom('stbl',atom('stsd',u32(0,1),sample),atom('stts',u32(0,1,count,step)),
        atom('stss',u32(0,keys.length),array(keys)),atom('stsc',u32(0,1,1,count,1)),
        atom('stsz',u32(0,0,count),array(sizes)),atom('stco',u32(0,1,offset)));
    return atom('moov',mvhd,atom('trak',tkhd,atom('mdia',mdhd,hdlr,atom('minf',vmhd,dinf,stbl))));
}
function encode(width,height,image) {
    const data=image && image.data;
    const px=data && new Uint32Array(data.buffer,data.byteOffset,data.byteLength/4);
    const b=Buffer.allocUnsafe(12+height*(3+width*5));
    let p=6;
    b.writeUInt16BE(0,4);
    function pixel(i){
        b[p++]=data[i*4+3]; b[p++]=data[i*4]; b[p++]=data[i*4+1]; b[p++]=data[i*4+2];
    }
    const blank=zero(2+5*Math.ceil(width/127));
    blank[0]=1;blank[blank.length-1]=255;
    for(let x=0;x<width;x+=127)blank[1+(x/127)*5]=256-Math.min(127,width-x);
    // A one-pixel tail must use a literal packet (-1 is end of row).
    if(width%127===1)blank[blank.length-6]=1;
    for(let y=0;y<height;y++){
        if(!image || y<image.top || y>=image.top+data.length/4/width){
            blank.copy(b,p);p+=blank.length;continue;
        }
        b[p++]=1;
        let i=(y-image.top)*width, end=i+width;
        while(i<end) {
            let j=i+1;
            while(j<end && j-i<127 && px[j]===px[i])j++;
            if(j-i>=2){ b[p++]=256-(j-i);pixel(i);i=j; }
            else {
                const from=i++;
                while(i<end && i-from<127 && (i+1===end || px[i]!==px[i+1]))i++;
                b[p++]=i-from;
                for(let k=from;k<i;k++)pixel(k);
            }
        }
        b[p++]=255;
    }
    b[p++]=0;b.writeUInt32BE(p,0);
    return b.subarray(0,p);
}
async function write(file,geo,cues,draw,progress) {
    const {width,height,frame,duration}=geo;
    if(!(width>0&&height>0&&width<=8192&&height<=8192&&frame>0&&duration>0))throw Error('Invalid video dimensions.');
    const total=Math.round(duration/frame), events=new Map([[0,'']]);
    for(const cue of cues){
        const a=Math.max(0,Math.round(cue.start/frame)),b=Math.min(total,Math.round(cue.end/frame));
        if(b>a){events.set(a,cue.text);events.set(b,'');}
    }
    const starts=Array.from(events.keys()).filter(n=>n<total).sort((a,b)=>a-b);
    const sizes=[],keys=[],ftyp=atom('ftyp',str('qt  '),u32(512),str('qt  '));
    const fd=fs.openSync(file,'wx');
    let bytes=8;
    const repeat=Buffer.from([0,0,0,7,0,0,0]);
    function put(b){let p=0;while(p<b.length)p+=fs.writeSync(fd,b,p,b.length-p);}
    try {
        put(ftyp);put(atom('mdat'));
        for(let i=0;i<starts.length;i++){
            const start=starts[i],text=events.get(start);
            const buf=encode(width,height,text?draw(text):null);
            keys.push(start+1);sizes.push(buf.length);put(buf);bytes+=buf.length;
            const hold=(starts[i+1]||total)-start-1;
            if(hold>0){
                put(Buffer.alloc(hold*7,repeat));bytes+=hold*7;
                for(let j=0;j<hold;j++)sizes.push(7);
            }
            if(bytes>=4294967296)throw Error('Overlay exceeds 4 GB.');
            if(i%4===0)await progress((i+1)/starts.length);
        }
        put(index(width,height,frame,sizes,keys,ftyp.length+8));
        fs.writeSync(fd,u32(bytes),0,4,ftyp.length);
    } finally {fs.closeSync(fd);}
}
module.exports={write};
