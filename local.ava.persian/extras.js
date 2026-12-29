// SPDX-License-Identifier: GPL-3.0-or-later
(function(){
    'use strict';
    const el=id=>document.getElementById(id);
    const tr=(...v)=>window.AvaUI.tr(...v);
    const help=el('help'),box=el('helpPanel');
    let pinned=false,closing;
    const topic=el('topic');
    function showTutorial(){
        topic.setAttribute('aria-label',tr('Tutorial','راهنما'));
        el('tutorial').alt=topic.options[topic.selectedIndex].text;
        el('tutorial').src=topic.value+tr('-en.gif','-fa.gif');
        box.querySelector('ol').hidden=topic.value!=='help';
    }
    topic.onchange=showTutorial;
    topic.onfocus=()=>{clearTimeout(closing);pinned=true;};
    function open(value){
        clearTimeout(closing);
        box.hidden=!value;
        help.setAttribute('aria-expanded',String(value));
        if(value)showTutorial();
        else pinned=false;
    }
    function later(){if(!pinned)closing=setTimeout(()=>open(false),230);}
    help.onmouseenter=()=>open(true);
    help.onmouseleave=later;
    help.onfocus=()=>open(true);
    help.onblur=later;
    box.onmouseenter=()=>clearTimeout(closing);
    box.onmouseleave=later;
    help.onclick=()=>{pinned=!pinned;open(pinned);};
    el('closeHelp').onclick=()=>open(false);
    document.addEventListener('keydown',e=>{if(e.key==='Escape')open(false);});
    document.addEventListener('pointerdown',e=>{if(!box.contains(e.target)&&!help.contains(e.target))open(false);});
    const font=el('font'),storeName='AvaFontFiles';
    let db;
    function database(){
        if(!db)db=new Promise((resolve,reject)=>{
            const r=indexedDB.open(storeName,1);
            r.onupgradeneeded=()=>r.result.createObjectStore('fonts',{keyPath:'id'});
            r.onerror=()=>reject(r.error);
            r.onsuccess=()=>resolve(r.result);
        });
        return db;
    }
    async function records(write){
        const base=await database();
        return new Promise((resolve,reject)=>{
            const tx=base.transaction('fonts',write?'readwrite':'readonly');
            const collection=tx.objectStore('fonts');
            const r=write?collection.put(write):collection.getAll();
            tx.oncomplete=()=>resolve(r.result);
            tx.onabort=()=>reject(tx.error);
        });
    }
    const loaded=new Map();
    function add(id,name){
        if(!Array.from(font.options).some(o=>o.value===id))font.add(new Option(name,id));
    }
    async function register(record){
        if(loaded.has(record.id))return loaded.get(record.id);
        const face=new FontFace(record.id,record.data || 'local("'+record.name+'")');
        await face.load();document.fonts.add(face);
        loaded.set(record.id,face);
        add(record.id,record.name);
    }
    const restored=records().then(async rows=>{
        for(const row of rows)try{await register(row);}catch(_){}
    }).catch(()=>{});
    function error(msg){el('status').className='error';el('status').textContent=msg;}
    async function use(record){
        try{
            await restored;
            const existing=Array.from(font.options).find(o=>custom(o.value)&&o.textContent===record.name&&loaded.has(o.value));
            if(existing&&!record.data){font.value=existing.value;await font.onchange();el('fontOptions').hidden=true;return;}
            await register(record);
            try{await records(record);}catch(_){error(tr('Font loaded for this session only.','فونت فقط برای این بار بارگذاری شد.'));}
            font.value=record.id;await font.onchange();
            el('fontOptions').hidden=true;
        }catch(_){error(tr('Could not load this font. Check its name or choose a font file.','فونت بارگذاری نشد. اسم رو بررسی کن یا فایل فونت رو انتخاب کن.'));}
    }
    el('addFont').onclick=()=>{el('fontOptions').hidden=!el('fontOptions').hidden;};
    el('fontFile').onchange=async function(){
        const file=this.files[0];this.value='';
        if(!file)return;
        if(!/\.(ttf|otf|woff2?)$/i.test(file.name))return error(tr('Choose TTF, OTF, WOFF or WOFF2.','فایل TTF، OTF، WOFF یا WOFF2 انتخاب کن.'));
        try {
            const data=await file.arrayBuffer();
            const id='AvaUser'+Date.now();
            await use({data,id,name:file.name.replace(/\.[^.]+$/,'')});
        }catch(_){error(tr('Cannot open this file.','فایل باز نشد.'));}
    };
    el('useLocal').onclick=()=>{
        const name=el('localName').value.trim();
        if(!name||/["\\\r\n]/.test(name))return error(tr('Enter an installed font name.','اسم فونت نصب‌شده رو بنویس.'));
        return use({name,id:'AvaUser'+Date.now()});
    };
    el('localName').onkeydown=e=>{if(e.key==='Enter')el('useLocal').click();};
    function custom(id){return /^AvaUser\d+$/.test(id);}
    let w=0,h=0;
    function vertical(){
        const native=window.AvaUI.isSrt();
        const active=h>w&&w>0;
        el('vertical').hidden=!active;
        document.querySelector('main').classList.toggle('hasPortrait',active);
        el('reference').hidden=!native;
        el('placement').hidden=native;
        el('portraitTitle').textContent=native?tr('Guide preview','پیش‌نمایش راهنما'):tr('Text placement','جای زیرنویس');
        el('guideNote').textContent=native?tr('Reference only. Position SRT in Premiere.','فقط پیش‌نمایشه. جای SRT رو توی پریمیر تنظیم کن.'):
            tr('Preview guides stay out of exports.','خطوط راهنما توی خروجی نمیان.');
        if(!active)return;
        if(!native && el('placement').value==='standard' && el('guides').checked)
            el('guideNote').textContent=tr('Reels guide only. Choose a platform to move text.', 'فقط راهنمای ریلز. برای جابه‌جایی متن، پلتفرم رو انتخاب کن.');
        const c=el('portrait'),g=c.getContext('2d');
        c.width=450;c.height=Math.round(450*h/w);
        const W=c.width,H=c.height;
        const grad=g.createLinearGradient(0,0,0,H);
        grad.addColorStop(0,'#2b3071');grad.addColorStop(.52,'#b376a7');grad.addColorStop(1,'#ffb283');
        g.fillStyle=grad;g.fillRect(0,0,W,H);
        g.fillStyle='#ffddb0';g.beginPath();g.arc(W*.37,H*.4,W*.14,0,Math.PI*2);g.fill();
        for(let i=0;i<4;i++){
            g.fillStyle=['#7b5889','#543e73','#342d57','#191c3b'][i];
            g.beginPath();g.moveTo(0,H);
            for(let x=0;x<=W;x+=2)g.lineTo(x,H*(.52+i*.1+.08*Math.sin(4*x/W+i*4)+.035*Math.sin(9*x/W+i)));
            g.lineTo(W,H);g.fill();
        }
        const style=window.AvaUI.values();
        if(native)style.placement=el('reference').value;
        const v=window.AvaLooks.zone(W,H,style.placement==='standard'?'reels':style.placement);
        if(el('guides').checked && v){
            const x=W*v.left,y=H*v.top,r=W*(v.right-v.left),b=H*(v.bottom-v.top);
            g.fillStyle='rgba(6,7,18,.54)';g.beginPath();g.rect(0,0,W,H);g.rect(x,y,r,b);g.fill('evenodd');
            g.lineWidth=4;g.strokeStyle='#7cffcf';g.setLineDash([12,7]);g.strokeRect(x,y,r,b);g.setLineDash([]);
            g.fillStyle='#ecebff99';
            for(let i=0;i<4;i++){g.beginPath();g.arc(.92*W,(.47+i*.088)*H,16,0,Math.PI*2);g.fill();}
            g.fillRect(.07*W,.81*H,.32*W,12);g.fillRect(.07*W,.85*H,.61*W,9);
            g.fillRect(.07*W,.88*H,.5*W,9);
        }
        const temp=document.createElement('canvas');
        if(native)Object.assign(style,{font:'Vazirmatn',color:'#ffffff',bold:true,stroke:4,edge:'#000000',size:6,opacity:0});
        const img=window.AvaLooks.draw(temp,W,H,'من مست و تو دیوانه',style);
        g.drawImage(temp,0,img.top);
    }
    function wave(info){
        const c=el('wave'),g=c.getContext('2d');
        const W=c.width,H=c.height;g.clearRect(0,0,W,H);
        const total=info.duration || Math.max(...info.ranges.map(r=>r[1]));
        g.fillStyle='#44474b';g.fillRect(0,16,W,34);
        for(const [a,b] of info.ranges){
            const x=Math.round(a/total*W),right=Math.round(b/total*W);
            const grad=g.createLinearGradient(x,0,right,0);
            grad.addColorStop(0,'#508aff');grad.addColorStop(1,'#56dacf');
            g.fillStyle=grad;g.fillRect(x,16,Math.max(3,right-x),34);
            g.fillRect(x,5,4,56);g.fillRect(right-4,5,4,56);
        }
        g.fillStyle='#12131988';
        for(let i=1;i<40;i++)g.fillRect(i*W/40,16,2,i%5===0?21:9);
    }
    function labels(){
        help.setAttribute('aria-label',tr('How to use Ava','راهنمای آوا'));
        el('localName').placeholder=tr('Installed font name','اسم فونت نصب‌شده');
        if(!box.hidden)open(true);
        vertical();
    }
    el('guides').checked=localStorage.getItem('ava-guides')!=='off';
    el('guides').onchange=()=>{localStorage.setItem('ava-guides',el('guides').checked?'on':'off');vertical();};
    el('reference').onchange=vertical;
    window.AvaExtras={wave,labels,vertical,custom,restored,add,loaded,dimensions:(a,b)=>{w=a;h=b;vertical();}};
})();
