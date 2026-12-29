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
 createCaptionTrack(item,at){assert.equal(at,0);imports.push(item.getMediaPath());return true}
};
const app={path:'C:/Program Files/Adobe/Adobe Premiere Pro 2027',project:{documentID:'fake',rootItem:{children:{numItems:0}},activeSequence:seq,
 importFiles([file],_,bin){bin.children[bin.children.numItems++]={name:path.basename(file),getMediaPath:()=>file};return true}}};
const host=vm.createContext({app,File:function(f){this.fsName=f;this.exists=fs.existsSync(f);this.name=path.basename(f)},ProjectItemType:{BIN:2}});
function run(file,ctx){vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),ctx)}
run('host.jsx',host);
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
for(const f of ['IRANSans','IRANYekan','B Yekan','Tahoma'])assert(fmt.ttml(cues,f).includes('fontFamily="'+f+'"'));
console.log('Scope, timing, sentence boundaries, all group sizes and font metadata passed.');
async function integration(){
 const els={},storage={avaWav:process.argv[2]},tmp=fs.mkdtempSync(path.join(require('os').tmpdir(),'ava-test-'));
 const ctx=vm.createContext({setInterval(){},window:{cep_node:{process,require:m=>m==='os'?{homedir:()=>tmp,tmpdir:()=>tmp}:require(m)},__adobe_cep__:{evalScript:(s,cb)=>cb(vm.runInContext(s,host))}},location:{href:url.pathToFileURL(path.join(root,'index.html')).href},document:{getElementById:id=>els[id]??={value:({mode:'sentence',font:'',count:'5'})[id],style:{},removeAttribute(){},setAttribute(){}}},localStorage:{getItem:k=>storage[k],setItem:(k,v)=>storage[k]=v}});
 run('panel.js',ctx);
 await els.go.onclick();
 assert.equal(imports.length,1,els.status.textContent);
 const dir=path.dirname(imports[0]);
 const actual=JSON.parse(fs.readFileSync(path.join(dir,'Words.json')));
 assert(actual.some(w=>w.start<4)&&actual.some(w=>w.start>=10));
 assert(actual.every(w=>(w.start>=1&&w.end<=4)||(w.start>=10&&w.end<=14)));
 assert.deepEqual(marks,[3,8]);
 els.mode.value='build';els.font.value='IRANYekan';await els.apply.onclick();
 assert.equal(imports.length,2,els.status.textContent);assert.equal(exportsMade,1);
 assert(fs.readFileSync(imports[1],'utf8').includes('tts:fontFamily="IRANYekan"'));
 assert(!els.preview);
 console.log('Real engine + simulated host passed:',dir);
}
if(process.argv[2])integration().catch(e=>{console.error(e);process.exitCode=1});
