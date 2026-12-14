// Theme toggle and Rule 110 footer strip, as on the home page.
(()=>{
  const root=document.documentElement,mq=matchMedia('(prefers-color-scheme: light)');
  const css=n=>getComputedStyle(root).getPropertyValue(n).trim();
  const s=document.getElementById('strip'),sx=s&&s.getContext('2d');
  function strip(){if(!sx)return;const r=s.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2),Q=4;
    s.width=r.width*d;s.height=r.height*d;const w=Math.ceil(r.width/Q),h=Math.ceil(r.height/Q);
    let row=new Uint8Array(w);row[w-1]=1;sx.fillStyle=`rgba(${css('--cell')},.7)`;
    for(let y=0;y<h;y++){for(let i=0;i<w;i++)if(row[i]){sx.beginPath();sx.arc((i*Q+Q/2)*d,(y*Q+Q/2)*d,1.1*d,0,6.283);sx.fill();}
      const nx=new Uint8Array(w);for(let i=0;i<w;i++){const v=(row[(i-1+w)%w]<<2)|(row[i]<<1)|row[(i+1)%w];nx[i]=(110>>v)&1;}row=nx;}}
  strip();addEventListener('resize',strip);
  const current=()=>root.dataset.theme||(mq.matches?'light':'dark');
  const meta=document.querySelector('meta[name=theme-color]');
  const tb=document.getElementById('theme'),sync=()=>{tb.setAttribute('aria-pressed',String(current()==='dark'));if(meta)meta.content=current()==='dark'?'#0b0d0e':'#f7f8f7';};sync();
  tb.addEventListener('click',()=>{const t=current()==='dark'?'light':'dark';root.dataset.theme=t;
    try{localStorage.setItem('theme',t)}catch(e){}strip();sync();});
  mq.addEventListener('change',()=>{if(!root.dataset.theme){strip();sync();}});
  const y=document.getElementById('y');if(y)y.textContent=new Date().getFullYear();
})();
