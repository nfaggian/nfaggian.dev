// Blog pages: theme toggle, Rule 110 footer strip and header field (as on the home page),
// reading progress and the "On this page" list on posts.
(()=>{
  const root=document.documentElement,mq=matchMedia('(prefers-color-scheme: light)');
  const css=n=>getComputedStyle(root).getPropertyValue(n).trim();
  const dots=(cv,Q,alpha,seed)=>{const cx=cv&&cv.getContext('2d');if(!cx)return;
    const r=cv.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);if(!r.width||!r.height)return;
    cv.width=r.width*d;cv.height=r.height*d;const w=Math.ceil(r.width/Q),h=Math.ceil(r.height/Q);
    let row=new Uint8Array(w);
    if(seed){let s=seed;for(let i=0;i<w;i++){s=(s*1103515245+12345)>>>0;row[i]=(s>>>16)&1;}}else row[w-1]=1;
    cx.fillStyle=`rgba(${css('--cell')},${alpha})`;
    for(let y=0;y<h;y++){for(let i=0;i<w;i++)if(row[i]){cx.beginPath();cx.arc((i*Q+Q/2)*d,(y*Q+Q/2)*d,Q*.2*d+.5*d,0,6.283);cx.fill();}
      const nx=new Uint8Array(w);for(let i=0;i<w;i++){const v=(row[(i-1+w)%w]<<2)|(row[i]<<1)|row[(i+1)%w];nx[i]=(110>>v)&1;}row=nx;}};
  // a stable pattern per page, so each post's header has its own texture
  let seed=7;for(const c of location.pathname)seed=(seed*31+c.charCodeAt(0))>>>0;
  const strip=()=>dots(document.getElementById('strip'),4,.7,0);
  const field=()=>dots(document.getElementById('field'),9,.38,seed||1);
  const draw=()=>{strip();field();};
  // phones fire resize when the address bar hides on scroll; only redraw when the width changes
  let lastW=innerWidth;draw();addEventListener('resize',()=>{if(innerWidth!==lastW){lastW=innerWidth;draw();}});
  // theme
  const current=()=>root.dataset.theme||(mq.matches?'light':'dark');
  const meta=document.querySelector('meta[name=theme-color]');
  const tb=document.getElementById('theme');
  const sync=()=>{tb.setAttribute('aria-pressed',String(current()==='dark'));if(meta)meta.content=current()==='dark'?'#0b0d0e':'#f7f8f7';};sync();
  tb.addEventListener('click',()=>{const t=current()==='dark'?'light':'dark';root.dataset.theme=t;
    try{localStorage.setItem('theme',t)}catch(e){}draw();sync();});
  mq.addEventListener('change',()=>{if(!root.dataset.theme){draw();sync();}});
  const y=document.getElementById('y');if(y)y.textContent=new Date().getFullYear();
  // posts: progress bar and "On this page"
  const prose=document.querySelector('.prose'),bar=document.getElementById('progress');
  if(prose&&bar){const upd=()=>{const r=prose.getBoundingClientRect(),t=r.height-innerHeight*.6;
      bar.style.transform=`scaleX(${Math.max(0,Math.min(1,t>0?-r.top/t:1))})`;};
    addEventListener('scroll',upd,{passive:true});addEventListener('resize',upd);upd();}
  const toc=document.getElementById('toc'),hs=prose?[...prose.querySelectorAll('h2[id]')]:[];
  if(toc&&hs.length>1){const ol=toc.querySelector('ol');
    for(const h of hs){const li=document.createElement('li'),a=document.createElement('a');a.href='#'+h.id;a.textContent=h.textContent;li.append(a);ol.append(li);}
    toc.hidden=false;const links=[...ol.querySelectorAll('a')];
    if('IntersectionObserver' in window){const io=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){
        links.forEach(l=>l.classList.toggle('on',l.getAttribute('href')==='#'+e.target.id));}},{rootMargin:'-80px 0px -70% 0px'});
      hs.forEach(h=>io.observe(h));}}
})();
