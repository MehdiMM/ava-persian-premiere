// SPDX-License-Identifier: GPL-3.0-or-later
(function(){
    'use strict';
    const el=id=>document.getElementById(id);
    const {presets,draw}=window.AvaLooks;
    const keys=['color','edge','box','opacity','size','stroke','bold','shadow','font'];
    let fa=localStorage.getItem('ava-lang')==='fa';
    const tr=(en,ir)=>fa?ir:en;
    function values() {
        const s={};
        for(const k of keys){
            const field=el(k);
            s[k]=field.type==='checkbox'?field.checked:field.type==='range'?Number(field.value):field.value;
        }
        return s;
    }
    const bundled=['Noto Sans Arabic','Vazirmatn','Lalezar','Jomhuria'];
    async function ready(s){
        if(!bundled.includes(s.font))return;
        const faces=await document.fonts.load((s.bold?'700 ':'400 ')+'32px "'+s.font+'"','پژوهش');
        if(!faces.length)throw Error(s.font);
    }
    let generation=0;
    async function preview(){
        const s=values();
        localStorage.setItem('ava-look',JSON.stringify(s));
        for(const k of ['opacity','size','stroke'])el(k+'Out').textContent=s[k]+(k==='opacity'?'%':'');
        presets.forEach((v,i)=>el('look'+i).setAttribute('aria-pressed',String(keys.every(k=>v[k]===s[k]))));
        const request=++generation;
        try {await ready(s);} catch(_){
            if(request===generation)el('status').textContent=tr('Font unavailable. Restore the fonts folder.','پوشه‌ی فونت‌ها رو دوباره کپی کن.');
            return;
        }
        if(request!==generation)return;
        const canvas=el('sample'),c=canvas.getContext('2d');
        const temp=document.createElement('canvas');
        draw(temp,640,640,'هر کلمه در زمان خودش',s);
        c.clearRect(0,0,640,135);
        c.drawImage(temp,0,(135-temp.height)/2);
    }
    function load(s) {
        for(const k of keys){
            const field=el(k);
            if(field.type==='checkbox')field.checked=s[k];
            else field.value=s[k];
        }
        preview();
    }
    function language(value){
        fa=value;
        localStorage.setItem('ava-lang',fa?'fa':'en');
        document.documentElement.lang=fa?'fa':'en';
        document.documentElement.dir=fa?'rtl':'ltr';
        for(const field of document.querySelectorAll('[data-fa]')){
            if(!field.dataset.en)field.dataset.en=field.textContent;
            field.textContent=tr(field.dataset.en,field.dataset.fa);
        }
        el('fa').setAttribute('aria-pressed',String(fa));
        el('en').setAttribute('aria-pressed',String(!fa));
        presets.forEach((s,i)=>el('look'+i).textContent=tr(s.name,s.fa));
        if(window.AvaUI.onLanguage)window.AvaUI.onLanguage();
    }
    let output=localStorage.getItem('ava-output') || (localStorage.getItem('ava-look')?'styled':'srt');
    window.AvaUI={values,tr,keys,load,ready,isSrt:()=>output==='srt'};
    function choose(kind){
        output=kind;
        localStorage.setItem('ava-output',kind);
        const native=kind==='srt';
        el('srt').setAttribute('aria-pressed',String(native));
        el('styled').setAttribute('aria-pressed',String(!native));
        el('tabs').hidden=el('overlayNote').hidden=native;
        el('srtNote').hidden=!native;
        tab(false);
        el('status').textContent='';
        if(window.AvaUI.onOutput)window.AvaUI.onOutput();
    }
    el('srt').onclick=()=>choose('srt');
    el('styled').onclick=()=>choose('styled');
    choose(output);
    el('en').onclick=()=>language(false);
    el('fa').onclick=()=>language(true);
    function tab(style) {
        el('speech').hidden=style;
        el('style').hidden=!style;
        el('styleTab').setAttribute('aria-pressed',String(style));
        el('speechTab').setAttribute('aria-pressed',String(!style));
    }
    el('styleTab').onclick=()=>tab(true);
    el('speechTab').onclick=()=>tab(false);
    presets.forEach((s,i)=>el('look'+i).onclick=()=>{
        load(s);
        if(window.AvaUI.onApply)return window.AvaUI.onApply();
    });
    for(const k of keys)el(k).oninput=el(k).onchange=preview;
    el('box').oninput=()=>{if(+el('opacity').value===0)el('opacity').value=85;preview();};
    el('edge').oninput=()=>{if(+el('stroke').value===0)el('stroke').value=5;preview();};
    function options() {
        el('slider').hidden=el('mode').value!=='build';
        el('value').textContent=el('count').value;
        for(const key of ['mode','count'])localStorage.setItem('ava-'+key,el(key).value);
    }
    for(const key of ['mode','count']) {
        const val=localStorage.getItem('ava-'+key);
        if(val)el(key).value=val;
        el(key).oninput=el(key).onchange=options;
    }
    options();language(fa);
    let initial={...presets[0],font:localStorage.getItem('ava-font')||'Tahoma'};
    try {initial=JSON.parse(localStorage.getItem('ava-look'))||initial;}catch(_){}
    load(initial);
})();
