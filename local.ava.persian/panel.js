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
    function recognize(wav) {
        return new Promise((resolve,reject) => {
            let proc;
            try { proc = cp.spawn(engine,[wav,folder],{windowsHide:true}); }
            catch (e) { reject(spawnError(e)); return; }
            task = proc;
            let rest = '', error = '';
            proc.stderr.on('data',data=>{error += data.toString();});
            proc.stdout.on('data',data=>{
                const parts = (rest+data.toString()).split('\n');
                rest = parts.pop();
                for (const n of parts) if (/^\d+\r?$/.test(n)) {
                    el('progress').value = Number(n);
                    status('Transcribing Persian · '+n+'%');
                }
            });
            proc.once('error',e => reject(spawnError(e)));
            proc.once('close',(code,signal) => code === 0 && !cancel ? resolve() :
                reject(Error(cancel ? 'Cancelled.' : error.trim() ||
                    'The speech engine stopped early (' + (signal || 'exit code ' + code) + ').\nPath: ' + engine)));
        });
    }
    el('go').onclick = async function () {
        if (this.disabled) return;
        this.disabled = el('browse').disabled = true;
        cancel = false;
        el('result').hidden = true;
        el('progress').removeAttribute('value');
        el('progress').hidden = false;
        status('Reading the active sequence…');
        let temp;
        try {
            const [id,app] = (await host('info')).split('\n');
            for (const required of [engine, path.join(root,'engine','fa.tzf'), path.join(root,'engine','vad.onnx')]) {
                if (!fs.existsSync(required)) throw Error('Ava installation incomplete. Restore the entire extension folder. Missing file: ' + required);
            }
            const candidates = presets(app);
            temp = fs.mkdtempSync(path.join(os.tmpdir(),'ava-'));
            const wav = path.join(temp,'mix.wav');
            let chosen;
            status('Mixing timeline audio…');
            for (let i=0;i<candidates.length;i+=75) {
                try { chosen = await host('mix',id,candidates.slice(i,i+75),wav); break; }
                catch(e) { if (!/^No WAV preset/.test(e.message)) throw e; }
            }
            if (!chosen) throw Error('Choose a Waveform Audio .epr preset below, then retry.');
            localStorage.setItem('avaWav',chosen);
            showPreset();
            const parent = path.join(os.homedir(),isWin ? 'Videos' : 'Movies','Ava Persian');
            fs.mkdirSync(parent,{recursive:true});
            const stamp = new Date().toISOString().replace(/[:.]/g,'-');
            folder = path.join(parent,'Premiere '+stamp);
            status('Loading TinyASR…');
            el('stop').hidden = false;
            await recognize(wav);
            task = null;
            el('stop').hidden = true;
            el('preview').textContent = fs.readFileSync(path.join(folder,'Transcript.txt'),'utf8');
            el('result').hidden = false;
            status('Creating captions…');
            status(await host('attach',id,path.join(folder,'Persian.srt')));
        } catch(e) { status(e.message,true); }
        finally {
            task = null;
            if (temp) {
                try { fs.unlinkSync(path.join(temp,'mix.wav')); } catch (_) {}
                try { fs.rmdirSync(temp); } catch (_) {}
            }
            this.disabled = el('browse').disabled = false;
            el('stop').hidden = el('progress').hidden = true;
        }
    };
    el('stop').onclick = () => { if(task) { cancel = true; task.kill(); } };
    el('show').onclick = () => {
        const opener = isWin ? path.join(process.env.SystemRoot || 'C:\\Windows','explorer.exe') : '/usr/bin/open';
        cp.spawn(opener,[folder]).once('error',e => status('Could not open the folder. ' + e.message + '\nPath: ' + opener,true));
    };
    el('copy').onclick = () => {
        const r = document.createRange(); r.selectNodeContents(el('preview'));
        const s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
        document.execCommand('copy'); s.removeAllRanges();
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
