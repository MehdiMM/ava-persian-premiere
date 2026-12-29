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
    function status(text, fail) {
        el('status').textContent = text;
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
        el('preset').textContent = saved ? path.basename(saved) : 'WAV preset · Auto';
        el('preset').title = saved || 'Use the built-in Premiere Waveform Audio preset';
    }
    // Full spawn failure text for the panel: code (ENOENT, EACCES…), message and the resolved path.
    function spawnError(e) {
        return Error('Could not start the speech engine.\n' + (e.code ? e.code + ': ' : '') + e.message +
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
                    status('Transcribing Persian · '+Math.round(el('progress').value)+'%');
                }
            });
            proc.once('error',e => reject(spawnError(e)));
            proc.once('close',(code,signal) => code === 0 && !cancel ? resolve() :
                reject(Error(cancel ? 'Cancelled.' : error.trim() ||
                    'The speech engine stopped early (' + (signal || 'exit code ' + code) + ').\nPath: ' + engine)));
        });
    }
    const fmt = node(path.join(root,'captions.js'));
    let last, busy=false, polling=false, shown;
    const fonts = ['IRANSans','IRANYekan','B Yekan','Tahoma'];
    function tab(style) {
        el('speech').hidden=style;
        el('style').hidden=!style;
        el('styleTab').setAttribute('aria-pressed',String(style));
        el('speechTab').setAttribute('aria-pressed',String(!style));
    }
    el('styleTab').onclick=()=>tab(true);
    el('speechTab').onclick=()=>tab(false);
    function options() {
        el('slider').hidden=el('mode').value!=='build';
        el('value').textContent=el('count').value;
        const font=el('font').value;
        el('sample').style.fontFamily=font || 'sans-serif';
        el('hint').textContent=font
            ? 'Use this font on the next run or add a new track from the last run. Hide the old track. Premiere may override XML fonts.'
            : 'Use Premiere styling. Add a copy to change the display mode without transcribing again.';
        for(const key of ['mode','count','font']) localStorage.setItem('ava-'+key,el(key).value);
    }
    for(const key of ['mode','count','font']) {
        const val=localStorage.getItem('ava-'+key);
        if(val) el(key).value=val;
        el(key).oninput=el(key).onchange=options;
    }
    options();
    function parse(reply) {
        const [id,app,raw]=reply.replace(/\r/g,'').split('\n');
        const [mode,frame,spans]=raw.split('|');
        const ranges=spans.split(';').map(s=>s.split(',').map(Number));
        if(!Number(frame) || !ranges.every(([a,b])=>a>=0 && b>a)) throw Error('Check timeline marks.');
        return {id,app,raw,mode,frame:Number(frame),ranges};
    }
    function display(info) {
        shown=info;
        el('scope').textContent='✓ '+({selection:'Selection',marks:'In / Out',full:'Full sequence'})[info.mode];
        el('times').textContent=info.ranges.map(pair=>pair.map(fmt.stamp).join(' → ')).join('\n');
    }
    async function poll() {
        if(polling||busy||document.hidden)return;
        polling=true;
        try {
            const info=parse(await host('info'));
            if(!busy && (!shown||shown.raw!==info.raw||shown.id!==info.id)) display(info);
        } catch(e) {
            if(!busy){shown=null;el('scope').textContent='—';el('times').textContent=e.message;}
        } finally {polling=false;}
    }
    poll();
    setInterval(poll,700);
    function lock(value) {
        busy=value;
        for(const key of ['go','browse','font','mode','count'])el(key).disabled=value;
        el('apply').disabled=value||!last;
        el('progress').hidden=!value;
        el('stop').hidden=true;
        if(value)el('progress').removeAttribute('value');
    }
    async function create(copy) {
        const limit=el('mode').value==='build'?Number(el('count').value):0;
        const cues=fmt.captions(last.parts,last.frame,limit);
        if(!cues.length)throw Error('No speech detected in this range.');
        const font=el('font').value;
        const base=path.join(folder,copy?'Ava-'+Date.now():'Persian');
        fs.writeFileSync(base+'.srt',fmt.srt(cues),'utf8');
        let file=base+'.srt';
        if(fonts.includes(font)) {
            file=base+'.xml';
            fs.writeFileSync(file,fmt.ttml(cues,font),'utf8');
        }
        el('show').hidden=false;
        status('Creating captions…');
        try { await host('attach',last.id,file); }
        catch(e) {
            if(!font || !/Premiere declined|Caption file imported/.test(e.message))throw e;
            await host('attach',last.id,base+'.srt');
            status('Premiere could not use the styled XML. SRT track added. Select the captions and set '+font+' in Properties.');
            return;
        }
        status((copy?'New track added. Hide the previous track.':'Persian caption track added.')+
            (font?' If Premiere overrides '+font+', select the captions and set it in Properties.':''));
    }
    el('apply').onclick=async()=>{
        if(!last||busy)return;
        lock(true);
        try {await create(true);} catch(e){status(e.message,true);} finally {lock(false);}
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
            const {id,app,ranges,raw,frame}=info;
            for (const required of [engine,path.join(root,'engine','fa.tzf'),path.join(root,'engine','vad.onnx')])
                if(!fs.existsSync(required))throw Error('Missing file: '+required);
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
            const parent=path.join(os.homedir(),isWin?'Videos':'Movies','Ava Persian');
            const nextFolder=path.join(parent,'Premiere '+new Date().toISOString().replace(/[:.]/g,'-'));
            fs.mkdirSync(nextFolder,{recursive:true});
            fs.writeFileSync(path.join(nextFolder,'Words.json'),JSON.stringify(parts.flatMap(p=>p.words)));
            fs.writeFileSync(path.join(nextFolder,'Transcript.txt'),fmt.captions(parts,frame,0).map(c=>c.text).join('\n'));
            folder=nextFolder;
            last={id,frame,parts};
            await create(false);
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

    el('stop').onclick = () => { if(task) { cancel = true; task.kill(); } };
    el('show').onclick = () => {
        const opener = isWin ? path.join(process.env.SystemRoot || 'C:\\Windows','explorer.exe') : '/usr/bin/open';
        cp.spawn(opener,[folder]).once('error',e => status('Could not open the folder. ' + e.message + '\nPath: ' + opener,true));
    };
    el('browse').onclick = () => {
        if (window.cep && window.cep.fs && window.cep.fs.showOpenDialog) {
            const picked = window.cep.fs.showOpenDialog(false,false,'Choose Waveform Audio preset','',['epr']);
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
