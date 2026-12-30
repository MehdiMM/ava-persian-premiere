// SPDX-License-Identifier: GPL-3.0-or-later
(function () {
    'use strict';
    const node = window.cep_node ? window.cep_node.require : require;
    const fs = node('fs'), os = node('os'), path = node('path'), cp = node('child_process');
    const root = path.dirname(node('url').fileURLToPath(location.href));
    const process = (window.cep_node && window.cep_node.process) || node('process');
    const isWin = process.platform === 'win32';
    // CEP's own __dirname is unreliable in a panel script, so bind it to the extension folder.
    const __dirname = root;
    const engine = isWin ? path.join(__dirname, 'engine', 'recognize.exe') : path.join(__dirname, 'engine', 'recognize');
    const el = id => document.getElementById(id);
    let task, folder, cancel = false;
    const messages={
        "SRT saved. Import Persian.srt manually.":"فایل ذخیره شد. Persian.srt رو خودت توی پریمیر وارد کن.",
        "Disable the Ava overlay before adding captions.":"قبل از ساخت زیرنویس، کلیپ ویدیویی آوا رو غیرفعال کن.",
        "Relink the existing Ava MOV first.":"اول فایل ویدیوی قبلی آوا رو دوباره به پریمیر وصل کن.",
        "Caption too long for portrait layout. Use shorter groups.":"متن برای این کادر طولانیه. گروه‌های کوتاه‌تر انتخاب کن.",
        "Open a sequence in Premiere first.":"اول یه سکانس توی پریمیر باز کن.",
        "The sequence changed. Use the saved SRT to add captions manually.":"سکانس عوض شده. دوباره امتحان کن.",
        "Multiple Ava overlays. Keep only one.":"چند تا کلیپ آوا پیدا شد. فقط یکی رو نگه دار.",
        "Unlock the Ava video track.":"قفل ترک ویدیویی آوا رو باز کن.",
        "Add an empty, unlocked video track above your footage.":"بالای ویدیو یه ترک ویدیویی خالی و بدون قفل اضافه کن.",
        "This Ava clip is shared by multiple timelines. Make it independent first.":"این کلیپ آوا توی چند تایم‌لاین مشترکه. اول اون‌ها رو مستقل کن.",
        "Open a sequence with audio.":"یه سکانس صدا‌دار باز کن.",
        "Could not read the timeline selection.":"خوندن انتخاب تایم‌لاین ممکن نشد.",
        "Select a video or audio clip.":"یه کلیپ صوتی یا ویدیویی انتخاب کن.",
        "Check the sequence In and Out marks.":"نقطه‌های ورود و خروج رو بررسی کن.",
        "Check timeline marks.":"نقطه‌های ورود و خروج رو بررسی کن.",
        "The selected range changed. Click Transcribe again.":"بازه تغییر کرد. دوباره ساخت زیرنویس رو بزن.",
        "Premiere could not export audio. Check the sequence and WAV preset.":"خروجی صدا گرفته نشد. سکانس و تنظیمات WAV رو چک کن.",
        "Timeline changed. Try again.":"تایم‌لاین تغییر کرد. دوباره امتحان کن.",
        "Premiere cannot relink this clip.":"پریمیر نمی‌تونه فایل این کلیپ رو عوض کنه.",
        "Premiere could not update the clip.":"پریمیر نتونست کلیپ رو به‌روز کنه.",
        "Premiere could not import the MOV.":"پریمیر نتونست فایل MOV رو وارد کنه.",
        "Premiere could not place the clip. Check the video track.":"کلیپ روی تایم‌لاین قرار نگرفت. ترک ویدیو رو چک کن.",
        "Reading timeline…":"دارم تایم‌لاین رو می‌خونم…",
        "Mixing timeline audio…":"دارم صداها رو ترکیب می‌کنم…",
        "Loading TinyASR…":"در حال بارگذاری TinyASR…",
        "Cancelled.":"لغو شد.",
        "No speech detected in the selected audio.":"توی صدای انتخاب‌شده گفتاری پیدا نشد.",
        "Choose a Waveform Audio .epr preset below, then retry.":"پایین پنل یه فایل تنظیمات Waveform Audio با پسوند epr انتخاب کن.",
        "Choose an Adobe Waveform Audio .epr preset.":"فایل تنظیمات Waveform Audio رو انتخاب کن.",
        "Premiere did not respond. Reopen the panel.":"پریمیر جواب نداد. پنل رو دوباره باز کن.",
        "Invalid video dimensions.":"ابعاد ویدیو معتبر نیست.",
        "Overlay exceeds 4 GB.":"حجم ویدیوی زیرنویس بیشتر از ۴ گیگابایته.",
        "Sequence duration exceeds MOV time scale.":"مدت سکانس برای ساخت MOV زیادی طولانیه."
    };
    const translate=text=>tr(text,messages[text]||text);
    function status(text, fail) {
        el('status').textContent = translate(text);
        el('status').className = fail ? 'error' : '';
    }
    function host(fn, ...args) {
        // Only fixed function names and escaped string arguments cross into ExtendScript.
        const encoded = JSON.stringify(args).replace(/[\u2028\u2029]/g, c => c === '\u2028' ? '\\u2028' : '\\u2029');
        const code = '(function(){try{return "OK"+AvaPersianHost.' + fn + '.apply(null,' + encoded +
            ');}catch(e){return "ERR"+e.message;}})()';
        return new Promise((resolve,reject) => window.__adobe_cep__.evalScript(code, reply => {
            if (reply && reply.slice(0,2) === 'OK') resolve(reply.slice(2));
            else reject(Error(reply && reply.slice(0,3) === 'ERR' ? reply.slice(3) : 'Premiere did not respond. Reopen the panel.'));
        }));
    }
    function list(dir) {
        try { return fs.readdirSync(dir,{withFileTypes:true}); } catch (_) { return []; }
    }
    function presets(appPath) {
        const saved = localStorage.getItem('avaWav');
        const found = [];
        function scan(dir, depth) {
            if (depth < 0) return;
            for (const f of list(dir)) {
                const file = path.join(dir,f.name);
                if (f.isDirectory()) scan(file,depth-1);
                else if (f.isFile() && /\.epr$/i.test(f.name)) found.push(file);
            }
        }
        const bundle = appPath.match(/^.*?\.app(?=\/|$)/i);
        const apps = [bundle ? bundle[0] : appPath];
        const installs = isWin ? path.join(process.env.ProgramW6432 || process.env.ProgramFiles || 'C:\\Program Files','Adobe') : '/Applications';
        for (const dir of list(installs)) {
            if (!/^Adobe (Premiere|Media Encoder)/i.test(dir.name)) continue;
            const full = path.join(installs,dir.name);
            if (isWin || /\.app$/i.test(full)) apps.push(full);
            else for (const f of list(full)) if (/\.app$/i.test(f.name)) apps.push(path.join(full,f.name));
        }
        for (const app of new Set(apps)) {
            for (const suffix of ['Contents/MediaIO/systempresets','Contents/Resources/MediaIO/systempresets','Contents/Settings/EncoderPresets','MediaIO/systempresets','Contents/MediaIO/Presets']) {
                scan(path.join(app,suffix),6);
            }
        }
        const rank = s => (/waveform|\bwav\b|waveform.?audio|waveaudio|wavexport/i.test(s) ? 100 : 0) +
            (/48.?k|48000/i.test(s)?5:0) + (/stereo/i.test(s)?4:0) + (/16.?bit/i.test(s)?2:0);
        const sorted = [...new Set(found)].sort((a,b)=>rank(b)-rank(a));
        if (saved && fs.existsSync(saved)) sorted.unshift(saved);
        return [...new Set(sorted)];
    }
    function showPreset() {
        const saved = localStorage.getItem('avaWav');
        el('preset').textContent = saved ? path.basename(saved) : tr('WAV preset · Auto','تنظیمات خودکار WAV');
        el('preset').title = saved || tr('Use the built-in Premiere Waveform Audio preset','تنظیمات صدای پیش‌فرض پریمیر');
    }
    // Full spawn failure text for the panel: code (ENOENT, EACCES…), message and the resolved path.
    function spawnError(e) {
        return Error(tr('Could not start the speech engine.','موتور تشخیص گفتار اجرا نشد.')+'\n' + (e.code ? e.code + ': ' : '') + e.message +
            '\nPath: ' + engine + (fs.existsSync(engine) ? '' : '\n(No file exists at this path.)'));
    }
    function recognize(wav,out,start,end,index,total) {
        return new Promise((resolve,reject) => {
            let proc;
            try { proc = cp.spawn(engine,[wav,out,String(start),String(end)],{windowsHide:true}); }
            catch (e) { reject(spawnError(e)); return; }
            task = proc;
            let rest = '', error = '';
            proc.stderr.on('data',data=>{error += data.toString();});
            proc.stdout.on('data',data=>{
                const parts = (rest+data.toString()).split('\n');
                rest = parts.pop();
                for (const n of parts) if (/^\d+\r?$/.test(n)) {
                    el('progress').value = (100*index+Number(n))/total;
                    status(tr('Transcribing Persian · ','ساخت زیرنویس فارسی · ')+Math.round(el('progress').value)+'%');
                }
            });
            proc.once('error',e => reject(spawnError(e)));
            proc.once('close',(code,signal) => code === 0 && !cancel ? resolve() :
                reject(Error(cancel ? 'Cancelled.' : error.trim() ||
                    tr('The speech engine stopped early (','موتور تشخیص گفتار متوقف شد (') + (signal || 'exit code ' + code) + ').\nPath: ' + engine)));
        });
    }
    const fmt = node(path.join(root,'captions.js'));
    let busy=false, polling=false, shown;
    const ui=window.AvaUI, tr=ui.tr;
    function parse(reply) {
        const [id,app,raw,geometry="0,0,0"]=reply.replace(/\r/g,'').split('\n');
        const [mode,frame,spans]=raw.split('|');
        const ranges=spans.split(';').map(s=>s.split(',').map(Number));
        if(!Number(frame) || !ranges.every(([a,b])=>a>=0 && b>a)) throw Error('Check timeline marks.');
        return {id,app,raw,mode,frame:Number(frame),ranges,geometry,duration:Number(geometry.split(",")[2])};
    }
    function display(info) {
        shown=info;
        if(ui.dimensions)ui.dimensions(...info.geometry.split(',').map(Number));
        if(ui.wave)ui.wave(info);
        el('scope').textContent='✓ '+({selection:tr('Selection','انتخاب'),marks:tr('In / Out','ورود و خروج'),full:tr('Full sequence','کل سکانس')})[info.mode];
        el('times').textContent=info.ranges.map(pair=>pair.map(fmt.stamp).join(' → ')).join('\n');
    }
    async function poll() {
        if(polling||busy||document.hidden)return;
        polling=true;
        try {
            const info=parse(await host('info'));
            if(!busy && (!shown||shown.geometry!==info.geometry||shown.raw!==info.raw||shown.id!==info.id)){
                const switched=!shown || shown.id!==info.id;
                display(info);
                if(switched && !ui.isSrt()){
                    el('show').hidden=true;
                    try{
                        const previous=(await host('overlay',info.id)).replace(/\r/g,'').split('\n')[4];
                        if(!busy && !ui.isSrt() && shown===info && previous && fs.existsSync(previous+'.json')){
                            const saved=JSON.parse(fs.readFileSync(previous+'.json','utf8'));
                            if(saved.ava===120 && saved.style && !el('speech').hidden){
                                ui.load(saved.style);
                                el('mode').value=saved.limit?'build':'sentence';
                                if(saved.limit)el('count').value=String(saved.limit);
                                el('mode').oninput();
                                folder=path.dirname(previous);
                                el('show').hidden=false;
                            }
                        }
                    }catch(_){ /* A new sequence may not have an empty overlay track yet. */ }
                }
            }
        } catch(e) {
            if(!busy){if(ui.dimensions)ui.dimensions(0,0);if(ui.wave)ui.wave({duration:1,ranges:[]});shown=null;el('scope').textContent='—';el('times').textContent=translate(e.message);}
        } finally {polling=false;}
    }
    ui.onLanguage=()=>{showPreset();if(shown)display(shown);else poll();if(!busy)status('');};
    ui.onOutput=()=>{shown=null;el('show').hidden=true;poll();};
    poll();
    setInterval(poll,700);
    const movie=node(path.join(root,'movie.js'));
    function lock(value) {
        busy=value;
        for(const key of ['srt','styled','go','browse','mode','count','reuse','apply','look0','look1','look2','look3','addFont','fontFile','placement','reference','useLocal','localName',...ui.keys])el(key).disabled=value;
        el('progress').hidden=!value;
        el('stop').hidden=true;
        if(value)el('progress').removeAttribute('value');
    }
    function captionKey(id){return 'ava-srt-'+id.split(/%7C/i).slice(0,-1).join('|');}
    async function outputJob(id) {
        if(!ui.isSrt())return state(id);
        const [duration,frame,overlay]=(await host('srtInfo',id)).replace(/\r/g,'').split('\n');
        if(overlay && !window.confirm(tr('Disable the visible Ava overlay and add an editable caption track?',
            'کلیپ استایل‌دار آوا غیرفعال بشه و یه ترک زیرنویس قابل ویرایش بسازم؟')))throw Error('Cancelled.');
        if(localStorage.getItem(captionKey(id)) && !window.confirm(tr(
            'This creates a new native caption track. Hide or remove earlier captions to avoid duplicates. Continue?',
            'یه ترک زیرنویس جدید ساخته می‌شه. برای جلوگیری از تکرار، زیرنویس قبلی رو مخفی کن یا بردار. ادامه بدم؟')))throw Error('Cancelled.');
        return {id,native:true,overlay,geo:{duration:+duration,frame:+frame},parts:[]};
    }
    async function state(id){
        const [width,height,duration,frame,previous,visibility]=(await host('overlay',id)).replace(/\r/g,'').split('\n');
        const geo={width:+width,height:+height,duration:+duration,frame:+frame};
        let parts=[];
        if(previous){
            const json=previous+'.json';
            if(!fs.existsSync(json))throw Error(tr('Restore the Ava MOV.json timing file first.','اول فایل زمان‌بندی MOV.json آوا رو برگردون.'));
            const saved=JSON.parse(fs.readFileSync(json,'utf8'));
            if(saved.ava!==120 || !Array.isArray(saved.parts))throw Error(tr('Invalid Ava timing data.','فایل زمان‌بندی آوا معتبر نیست.'));
            if(Object.keys(geo).some(k=>Math.abs(geo[k]-saved.geo[k])>(k==="duration"?geo.frame*.51:0.00001)))
                throw Error(tr('Sequence settings or duration changed. Remove the Ava overlay before rebuilding.','ابعاد یا طول سکانس تغییر کرده. اول کلیپ آوا رو بردار و دوباره زیرنویس بساز.'));
            parts=saved.parts;
        }
        return {id,previous,geo,parts,activate:visibility==='off'};
    }
    async function render(job) {
        const {id,previous,geo,parts}=job;
        if(!job.native && (job.activate || localStorage.getItem(captionKey(id))) &&
            !window.confirm(tr('Hide or remove the native captions first to avoid duplicates. Show the styled overlay now?',
                'برای جلوگیری از تکرار، اول ترک زیرنویس رو مخفی کن یا بردار. ویدیوی استایل‌دار نمایش داده بشه؟')))throw Error('Cancelled.');
        const limit=el('mode').value==='build'?Number(el('count').value):0;
        const cues=fmt.captions(parts,geo.frame,limit);
        if(!cues.length)throw Error(tr('No speech detected in this range.','توی این بازه گفتاری پیدا نشد.'));

        const parent=path.join(os.homedir(),isWin?'Videos':'Movies','Ava Persian');
        const dest=path.join(parent,'Premiere '+new Date().toISOString().replace(/[:.]/g,'-'));
        fs.mkdirSync(dest,{recursive:true});
        const file=path.join(dest,'AvaOverlay-'+Date.now()+'-'+Math.floor(Math.random()*1e8)+'.mov');
        fs.writeFileSync(path.join(dest,'Words.json'),JSON.stringify(parts.flatMap(p=>p.words)));
        fs.writeFileSync(path.join(dest,'Transcript.txt'),fmt.captions(parts,geo.frame,0).map(c=>c.text).join('\n'));
        fs.writeFileSync(path.join(dest,'Persian.srt'),fmt.srt(cues),'utf8');
        folder=dest;
        el('show').hidden=false;
        if(job.native){
            status(tr('Importing SRT…','در حال وارد کردن زیرنویس…'));
            await host('captions',id,path.join(dest,'Persian.srt'),job.overlay);
            localStorage.setItem(captionKey(id),'1');
            status(tr('Editable SRT captions added.','زیرنویس قابل ویرایش به تایم‌لاین اضافه شد.'));
            return;
        }
        const style=ui.values(), canvas=document.createElement('canvas');
        try {await ui.ready(style);}catch(_){throw Error(tr('Choose this font again or restore its file: ','فایل این فونت رو دوباره انتخاب کن: ')+(style.fontName||style.font));}
        fs.writeFileSync(file+'.json',JSON.stringify({ava:120,geo,parts,style,limit}));
        el('stop').hidden=false;
        const drawing=tr('Rendering subtitles…','دارم زیرنویس رو می‌سازم…');
        status(drawing);
        await movie.write(file,geo,cues,text=>window.AvaLooks.draw(canvas,geo.width,geo.height,text,style),async ratio=>{
            el('progress').value=ratio*100;
            await new Promise(resolve=>setTimeout(resolve,1));
            if(cancel)throw Error('Cancelled.');
        });
        if(cancel)throw Error('Cancelled.');
        el('stop').hidden=true;
        await host('place',id,previous,file,!!job.activate,
            cues.map(c=>[Math.round(c.start/geo.frame),Math.round(c.end/geo.frame)]));
        localStorage.setItem(captionKey(id),'');
        status(previous?tr('Updated subtitle clips.','کلیپ‌های زیرنویس به‌روز شدن.'):tr('Centered subtitles added.','زیرنویس وسط‌چین اضافه شد.'));
    }
    ui.onApply=el('apply').onclick=async()=>{
        if(busy||ui.isSrt())return;
        cancel=false;lock(true);
        try {
            const info=parse(await host('info'));
            const job=await state(info.id);
            if(!job.previous){
                status(tr('Style saved for the next transcription.','استایل برای زیرنویس بعدی ذخیره شد.'));
                return;
            }
            await render(job);
        } catch(e){status(e.message,true);}finally{lock(false);}
    };
    el('reuse').onclick=async()=>{
        if(busy)return;
        cancel=false;lock(true);
        try{
            const info=parse(await host('info'));
            const job=await outputJob(info.id);
            if(job.previous)throw Error(tr('Use Style to update the existing Ava clip.','برای تغییر کلیپ فعلی آوا از تب استایل استفاده کن.'));
            const pick=window.cep.fs.showOpenDialog(false,false,tr('Select Ava Words.json','فایل Words.json آوا رو انتخاب کن'),
                path.join(os.homedir(),'Videos','Ava Persian'),['json']);
            if(pick.err||!pick.data||!pick.data[0])return;
            const words=JSON.parse(fs.readFileSync(pick.data[0],'utf8'));
            if(!Array.isArray(words)||!words.length||!words.every((w,i)=>w&&typeof w.text==='string'&&
                Number.isFinite(w.start)&&Number.isFinite(w.end)&&w.start>=0&&w.end>=w.start&&w.end<=job.geo.duration+job.geo.frame&&
                (!i||w.start>=words[i-1].start)))
                throw Error(tr('Check the Words.json file and sequence length.','فایل Words.json و طول سکانس رو بررسی کن.'));
            const confirmed=job.native||window.confirm(tr('Remove old native Ava captions first. Add one overlay using these sequence timings?',
                'اول زیرنویس‌های قدیمی آوا رو بردار. با این زمان‌بندی یه کلیپ زیرنویس بسازم؟'));
            if(!confirmed)return;
            job.parts=[{start:0,end:job.geo.duration,words}];
            await render(job);
        }catch(e){status(e.message,true);}finally{lock(false);}
    };
    el('go').onclick = async function () {
        if(busy)return;
        lock(true);
        cancel=false;
        status('Reading timeline…');
        let temp;
        try {
            const info=parse(await host('info'));
            display(info);
            const {id,app,ranges,raw}=info;
            const job=await outputJob(id);
            for (const required of [engine,path.join(root,'engine','fa.tzf'),path.join(root,'engine','vad.onnx')])
                if(!fs.existsSync(required))throw Error(tr('Missing file: ','فایل پیدا نشد: ')+required);
            const candidates=presets(app);
            temp=fs.mkdtempSync(path.join(os.tmpdir(),'ava-'));
            const wav=path.join(temp,'mix.wav');
            let chosen;
            status('Mixing timeline audio…');
            for(let i=0;i<candidates.length;i+=75){
                try {chosen=await host('mix',id,candidates.slice(i,i+75),wav,raw);break;}
                catch(e){if(!/^No WAV preset/.test(e.message))throw e;}
            }
            if(!chosen)throw Error('Choose a Waveform Audio .epr preset below, then retry.');
            localStorage.setItem('avaWav',chosen);
            showPreset();
            const parts=[];
            el('stop').hidden=false;
            for(let i=0;i<ranges.length;i++){
                const [start,end]=ranges[i],out=path.join(temp,'part');
                if(cancel)throw Error('Cancelled.');
                status('Loading TinyASR…');
                try {
                    await recognize(wav,out,start,end,i,ranges.length);
                    const words=JSON.parse(fs.readFileSync(path.join(out,'Words.json'),'utf8'));
                    parts.push({start,end,words:words.map(w=>({...w,start:start+w.start,end:Math.min(end,start+w.end)}))});
                }catch(e){if(!/^No speech detected/.test(e.message))throw e;}
                finally {task=null;}
            }
            el('stop').hidden=true;
            if(!parts.length)throw Error('No speech detected in the selected audio.');
            job.parts=fmt.merge(job.parts,ranges,parts);
            await render(job);
        } catch(e){status(e.message,true);}
        finally {
            task=null;
            if(temp){
                for(const name of ['mix.wav','part/Words.json','part/Transcript.txt','part/Persian.srt'])
                    try{fs.unlinkSync(path.join(temp,name));}catch(_){}
                try{fs.rmdirSync(path.join(temp,'part'));}catch(_){}
                try{fs.rmdirSync(temp);}catch(_){}
            }
            lock(false);
        }
    };

    el('stop').onclick = () => { cancel=true; if(task)task.kill(); };
    el('show').onclick = () => {
        const opener = isWin ? path.join(process.env.SystemRoot || 'C:\\Windows','explorer.exe') : '/usr/bin/open';
        cp.spawn(opener,[folder]).once('error',e => status(tr('Could not open the folder. ','پوشه باز نشد. ') + e.message + '\nPath: ' + opener,true));
    };
    el('browse').onclick = () => {
        if (window.cep && window.cep.fs && window.cep.fs.showOpenDialog) {
            const picked = window.cep.fs.showOpenDialog(false,false,tr('Choose Waveform Audio preset','انتخاب تنظیمات صدای WAV'),'',['epr']);
            if (!picked.err && picked.data && picked.data[0]) {
                localStorage.setItem('avaWav',picked.data[0]);
                showPreset();
            }
        } else el('pick').click();
    };
    el('pick').onchange = function () {
        const file = this.files[0];
        if (file && file.path && /\.epr$/i.test(file.path)) {
            localStorage.setItem('avaWav',file.path); showPreset();
        } else status('Choose an Adobe Waveform Audio .epr preset.',true);
    };
    showPreset();
})();
