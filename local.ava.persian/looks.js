// SPDX-License-Identifier: GPL-3.0-or-later
(function (root) {
    'use strict';
    const presets=[
        {name:'Classic',fa:'کلاسیک',font:'Tahoma',color:'#ffffff',edge:'#12131b',stroke:5,box:'#000000',opacity:0,size:5,bold:true,shadow:true},
        {name:'Pop',fa:'پاپ',font:'IRANYekan',color:'#ffe536',edge:'#171120',stroke:9,box:'#000000',opacity:0,size:6,bold:true,shadow:true},
        {name:'Mint',fa:'نعنایی',font:'IRANSans',color:'#102320',edge:'#102320',stroke:0,box:'#76edcf',opacity:98,size:5,bold:true,shadow:false},
        {name:'Neon',fa:'نئون',font:'B Yekan',color:'#ffffff',edge:'#ca267d',stroke:6,box:'#261534',opacity:88,size:6,bold:true,shadow:true}
    ];
    // Conservative portrait layout estimates. The guide and render share the same bounds.
    function zone(w,h,mode) {
        if(!(h>w && w>0))return null;
        if(mode==='reels')return {left:.18,right:.82,top:.14,bottom:.65,anchor:.56};
        if(mode==='shorts')return {left:.20,right:.80,top:.15,bottom:.70,anchor:.61};
        return null;
    }
    // The ink bounds, including Persian ascenders and descenders, share one
    // horizontal and vertical centre for every typeface and every preset.
    function draw(canvas,w,h,text,s) {
        const c=canvas.getContext('2d',{willReadFrequently:true});
        const bounds=zone(w,h,s.placement);
        const widthLimit=bounds ? (bounds.right-bounds.left)*w : w;
        // Match the visible letter height of the smaller display faces.
        const optical=s.font==='Jomhuria'?1.65:s.font==='Lalezar'?1.17:1;
        let px=Math.max(8,Math.round(Math.min(w,h)*s.size/100*optical)),lines,step;
        function configure(){
            c.direction='rtl';
            c.textAlign='center';
            c.textBaseline='alphabetic';
            c.font=(s.bold?'700 ':'400 ')+px+'px "'+s.font+'", Tahoma, sans-serif';
        }
        while(true){
            configure();lines=[];let line='';
            for(const word of text.split(/\s+/)){
                const next=line?line+' '+word:word;
                if(line && c.measureText(next).width>(bounds?widthLimit-px*1.35:w*.84)){lines.push(line);line=word;}
                else line=next;
            }
            lines.push(line);
            step=px*1.52/optical;
            const fits=lines.length*step<=h*.34 && lines.every(t=>{
                const m=c.measureText(t);
                return bounds ? Math.max(m.width,m.actualBoundingBoxLeft+m.actualBoundingBoxRight)+px*1.35<=widthLimit :
                    m.width<=w*.85;
            });
            if(fits || (!bounds && px<=8))break;
            if(px<=2)throw Error('Caption too long for portrait layout. Use shorter groups.');
            px=Math.max(2,Math.floor(px*.9));
        }
        canvas.width=w;canvas.height=Math.min(h,Math.ceil(step*lines.length+px*1.4));
        configure();
        const mid=canvas.height/2, metrics=lines.map(t=>c.measureText(t));
        const first=metrics[0],last=metrics[metrics.length-1];
        const rise=first.actualBoundingBoxAscent, fall=last.actualBoundingBoxDescent;
        const span=(lines.length-1)*step, y=mid+(rise-fall-span)/2;
        if(s.opacity>0){
            c.globalAlpha=s.opacity/100;c.fillStyle=s.box;
            const width=Math.min(w,Math.ceil(Math.max(...metrics.map(m=>m.width))+px*.98/optical));
            const height=Math.ceil(rise+fall+span+px*.68/optical);
            const left=(w-width)/2,top=mid-height/2;
            if(c.roundRect){c.beginPath();c.roundRect(left,top,width,height,px*.23);c.fill();}
            else c.fillRect(left,top,width,height);
            c.globalAlpha=1;
        }
        c.lineJoin='round';c.lineWidth=px*s.stroke/(50*optical);c.strokeStyle=s.edge;c.fillStyle=s.color;
        lines.forEach((t,i)=>{
            const m=metrics[i], x=(w+m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2;
            const base=y+step*i;
            if(s.shadow){c.shadowColor='#000000cc';c.shadowBlur=px*.15;c.shadowOffsetY=px*.08;}
            if(s.stroke){c.strokeText(t,x,base);c.shadowColor='transparent';}
            c.fillText(t,x,base);c.shadowColor='transparent';
        });
        let top=Math.max(0,Math.min(h-canvas.height,Math.round(h*.78-mid)));
        if(bounds){
            const minY=Math.ceil(h*bounds.top),maxY=Math.floor(h*bounds.bottom);
            top=Math.max(minY,Math.min(maxY-canvas.height,Math.round(h*bounds.anchor-mid)));
            const gutter=Math.ceil(bounds.left*w);
            c.clearRect(0,0,gutter,canvas.height);
            c.clearRect(w-gutter,0,gutter,canvas.height);
        }
        return {top,data:c.getImageData(0,0,w,canvas.height).data};
    }
    root.AvaLooks={presets,draw,zone};
})(window);
