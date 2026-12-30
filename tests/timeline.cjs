// SPDX-License-Identifier: GPL-3.0-or-later
// node tests/timeline.cjs [15-second speech WAV] [optional installed panel folder]
const fs=require('fs'),vm=require('vm'),path=require('path'),url=require('url'),assert=require('assert/strict');
const root=process.argv[3] || path.resolve(__dirname,'../local.ava.persian');
const fmt=require(path.join(root,'captions.js'));
const clip=(a,b)=>({start:{seconds:a},end:{seconds:b}});
let selected=[],marks=[-400000,-400000],imports=[],exportsMade=0;
const seq={sequenceID:1,end:String(15*254016000000),timebase:254016000000/25,
 getSelection:()=>selected,getInPoint:()=>marks[0],getOutPoint:()=>marks[1],
 getExportFileExtension:()=> 'wav',
 exportAsMediaDirect(w,preset,mode){assert.equal(mode,0);exportsMade++;fs.copyFileSync(process.argv[2],w);return true},
 getSettings(){return {videoFrameWidth:360,videoFrameHeight:640}}
};
let relinks=0;
const video={clips:{numItems:0},isMuted:()=>false,overwriteClip(item,at){
 const list=this.clips;
 const time=ticks=>({ticks,seconds:Number(ticks)/254016000000});
 list[list.numItems++]={projectItem:item,start:time(at),inPoint:time(item.a),end:time(item.b),disabled:false,
 remove(){const i=--list.numItems;assert.equal(list[i],this);delete list[i]}};
}};
seq.videoTracks={numTracks:1,0:video};
const app={path:'C:/Program Files/Adobe/Adobe Premiere Pro 2027',project:{documentID:'fake',rootItem:{children:{numItems:0}},activeSequence:seq,
 sequences:{numSequences:1,0:seq},
 importFiles([file],_,bin){imports.push(file);bin.children[bin.children.numItems++]={nodeId:String(imports.length),
 setInPoint(a){this.a=a},setOutPoint(b){this.b=b},clearInPoint(){delete this.a},clearOutPoint(){delete this.b},name:path.basename(file),getMediaPath:()=>file,
 canChangeMediaPath:()=>true,changeMediaPath(f){file=f;relinks++;}};return true}}};
const host=vm.createContext({app,File:function(f){this.fsName=f;this.exists=fs.existsSync(f);this.name=path.basename(f)},ProjectItemType:{BIN:2}});
function run(file,ctx){vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),ctx)}
run('host.jsx',host);
const shape=()=>host.AvaPersianHost.info().split('\n')[3];
assert.equal(shape(),'360,640,15');
const looks=vm.createContext({window:{}});
run('looks.js',looks);
const {zone}=looks.window.AvaLooks;
for(const platform of ['shorts','reels']){
    assert.equal(zone(1920,1080,platform),null);
    assert.equal(zone(1080,1080,platform),null);
    const z=zone(1080,1920,platform);
    assert.equal(z.left+z.right,1);
    assert(z.anchor>z.top&&z.anchor<z.bottom&&z.bottom<=.70);
}
assert.equal(zone(1080,1920,'standard'),null);
console.log('Sequence geometry and portrait placement rules passed.');
const scope=()=>host.AvaPersianHost.info().split('\n')[2];
assert.equal(scope(),'full|0.04|0,15');
marks=[3,8];assert.equal(scope(),'marks|0.04|3,8');
selected=[clip(4,5)];assert.equal(scope(),'selection|0.04|4,5');
selected=[clip(11,14)];assert.equal(scope(),'selection|0.04|11,14');
selected=[clip(0,5),clip(0,5),clip(4,7)];assert.equal(scope(),'selection|0.04|0,7');
selected=[clip(10,14),clip(1,4),clip(1,4)];
assert.equal(scope(),'selection|0.04|1,4;10,14');
const words='یک دو سه چهار پنج شش هفت هشت نه ده'.split(' ').map((text,i)=>({text,start:1+i*.4,end:1+i*.4+.3}));
const input=[{start:1,end:5,words}];
let cues=fmt.captions(input,.04,5);
assert.equal(cues.length,10);
assert.equal(cues[4].text,'یک دو سه چهار پنج');assert.equal(cues[5].text,'شش');
assert.equal(fmt.captions(input,.04,0).length,1);
for(let limit=3;limit<=10;limit++){
    cues=fmt.captions(input,.04,limit);
    assert(cues.every((c,i)=>c.start>=1&&c.end<=5&&c.end>c.start&&(!i||c.start>=cues[i-1].end)&&c.text.split(' ').length<=limit));
}
words[2].text+='؟';
assert.equal(fmt.captions(input,.04,0).length,2);
assert.equal(fmt.captions(input,.04,5)[3].text,'چهار');
assert.deepEqual(fmt.merge(input,[[2,4]],[]).map(p=>[p.start,p.end]),[[1,2],[4,5]]);
console.log('Scope, timing, sentence boundaries, all group sizes and range merging passed.');
function testCuts(){
 const api=host.AvaPersianHost,id=api.info().split('\n')[0];
 const file=n=>'/tmp/AvaOverlay-123-'+n+'.mov';
 const File=host.File;
 host.File=function(f){this.exists=true;this.name=path.basename(f)};
 const cuts=[[5,10],[10,18],[50,60]];
 api.place(id,'',file(1),false,[[0,375]]);
 api.place(id,file(1),file(2),false,cuts);
 assert.equal(video.clips.numItems,3);
 cuts.forEach(([a,b],i)=>{
    const c=video.clips[i];
    assert.equal(c.start.ticks,String(a*seq.timebase));
    assert.equal(c.inPoint.ticks,c.start.ticks);
    assert.equal(c.end.ticks,String(b*seq.timebase));
 });
 const first=video.clips[0];
 api.place(id,file(2),file(3),false,cuts);
 assert.equal(video.clips[0],first);
 seq.createCaptionTrack=()=>false;
 assert.throws(()=>api.captions(id,'test.srt',file(3)),/SRT saved/);
 for(let i=0;i<3;i++)assert.equal(video.clips[i].disabled,false);
 seq.createCaptionTrack=()=>true;
 api.captions(id,'test.srt',file(3));
 for(let i=0;i<3;i++)assert(video.clips[i].disabled);
 api.place(id,file(3),file(4),true,cuts);
 for(let i=0;i<3;i++)assert.equal(video.clips[i].disabled,false);
 video.clips={numItems:0};imports=[];relinks=0;host.File=File;
 app.project.rootItem.children={numItems:0};
 console.log('Legacy conversion, adjacent cuts, gaps, restyling and SRT switching passed.');
}
testCuts();
async function integration(){
 const els={},storage={avaWav:process.argv[2]},tmp=fs.mkdtempSync(path.join(require('os').tmpdir(),'ava-test-'));
 const ctx=vm.createContext({setInterval(){},setTimeout,window:{
 AvaUI:{isSrt:()=>false,ready:async()=>{},keys:[],tr:(en)=>en,values:()=>({font:'Tahoma'})},
 AvaLooks:{draw:()=>({data:Buffer.alloc(360*30*4,255),top:480})},
 cep_node:{process,require:m=>m==='os'?{homedir:()=>tmp,tmpdir:()=>tmp}:require(m)},__adobe_cep__:{evalScript:(s,cb)=>cb(vm.runInContext(s,host))}},location:{href:url.pathToFileURL(path.join(root,'index.html')).href},document:{createElement:()=>({}),getElementById:id=>els[id]??={value:({mode:'sentence',font:'',count:'5'})[id],style:{},removeAttribute(){},setAttribute(){}}},localStorage:{getItem:k=>storage[k],setItem:(k,v)=>storage[k]=v}});
 run('panel.js',ctx);
 ctx.document.getElementById('mode');
 await els.go.onclick();
 assert.equal(imports.length,1,els.status.textContent);
 const dir=path.dirname(imports[0]);
 const actual=JSON.parse(fs.readFileSync(path.join(dir,'Words.json')));
 assert(actual.some(w=>w.start<4)&&actual.some(w=>w.start>=10));
 assert(actual.every(w=>(w.start>=1&&w.end<=4)||(w.start>=10&&w.end<=14)));
 assert.deepEqual(marks,[3,8]);
 const first=video.clips[0];
 els.mode.value='build';
 await els.apply.onclick();
 assert.equal(relinks,1,els.status.textContent);
 const original=video.clips[0];
 const replacement=first.projectItem.getMediaPath();
 assert.notEqual(replacement,imports[0]);assert(fs.existsSync(replacement+'.json'));
 run('panel.js',ctx);
 await ctx.window.AvaUI.onApply();
 assert.equal(relinks,2,els.status.textContent);assert.equal(imports.length,1);assert.equal(exportsMade,1);
 assert.equal(video.clips[0],original);assert(video.clips.numItems>=2);
 selected=[original];assert.equal(scope(),'marks|0.04|3,8');
 video.clips[1]=original;video.clips.numItems=2;
 await ctx.window.AvaUI.onApply();assert.match(els.status.textContent,/Multiple Ava/);
 video.clips.numItems=1;video.clips[0]={projectItem:{getMediaPath:()=> 'other.mov'}};
 await ctx.window.AvaUI.onApply();assert.match(els.status.textContent,/empty/);
 assert.equal(imports.length,1);assert.equal(relinks,2);
 video.clips.numItems=0;
 ctx.window.cep={fs:{showOpenDialog:()=>({err:0,data:[path.join(dir,'Words.json')]})}};
 ctx.window.confirm=()=>true;
 await els.reuse.onclick();
 assert.equal(imports.length,2,els.status.textContent);assert(video.clips.numItems>=2);
 assert.equal(exportsMade,1);
 await els.reuse.onclick();assert.equal(imports.length,2);
 const current=video.clips[0].projectItem;
 app.project.sequences.numSequences=2;app.project.sequences[1]=seq;
 await els.apply.onclick();assert.match(els.status.textContent,/shared/);
 assert.equal(current,video.clips[0].projectItem);
 assert.equal(relinks,2);
 app.project.sequences.numSequences=1;
 ctx.window.AvaUI.isSrt=()=>true;
 let native=0;
 seq.createCaptionTrack=()=>false;
 await els.reuse.onclick();
 assert.equal(video.clips[0].disabled,false,'overlay restored on failure');
 assert.match(els.status.textContent,/SRT saved/);
 seq.createCaptionTrack=(item,time)=>{
    assert.equal(time,0);
    const file=item.getMediaPath();
    assert.match(file,/Persian[.]srt$/);
    assert.match(fs.readFileSync(file,'utf8'),/ --> /);
    assert(!fs.readdirSync(path.dirname(file)).some(f=>f.endsWith('.mov')));
    native++;
    return true;
 };
 await els.reuse.onclick();
 assert.equal(native,1,els.status.textContent);assert.equal(video.clips[0].disabled,true);
 await els.apply.onclick();assert.equal(relinks,2);
 ctx.window.AvaUI.isSrt=()=>false;
 await els.apply.onclick();
 assert.equal(video.clips[0].disabled,false);assert.equal(relinks,3);
 ctx.window.AvaUI.isSrt=()=>true;
 video.clips[0]={projectItem:{getMediaPath:()=> 'other.mov'}};
 selected=[clip(1,4),clip(10,14)];
 await els.go.onclick();
 assert.equal(native,2,els.status.textContent);assert.equal(exportsMade,2);
 assert.equal(video.clips[0].projectItem.getMediaPath(),'other.mov');
 ctx.window.confirm=()=>false;
 await els.reuse.onclick();assert.equal(native,2);
 console.log('SRT only, overlay rollback, mode switching, cancellation and occupied track passed.');
 assert(!els.preview);
 console.log('Real engine + simulated host passed:',dir);
}
if(process.argv[2])integration().catch(e=>{console.error(e);process.exitCode=1});
