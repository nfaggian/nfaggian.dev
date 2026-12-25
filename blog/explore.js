// Interactive explainers for blog posts. A post opts in with `interactive: true`
// and places <div class="ex" data-ex="name"></div> where each one should appear.
// Every number here comes from a small made-up model, chosen to show the idea.
// Each box asks a question, tells you what to try, gives the answer in one line
// (kept in view while you drag), then shows it. Colours mean the same thing everywhere:
// green caught or right, red missed, amber false alarm, grey left alone.
(()=>{
  const $=(r,s)=>r.querySelector(s);
  const pct=x=>Math.round(x*100)+'%';
  const fix=(x,d=1)=>(Math.round(x*10**d)/10**d).toFixed(d);
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  // seeded random, so layouts look natural but stay the same on every visit
  const rng=seed=>()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  const shuffle=(a,r)=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
  // inverse normal CDF (Acklam), used to place cases at even quantiles of a score curve
  const qnorm=p=>{const a=[-39.6968302866538,220.946098424521,-275.928510446969,138.357751867269,-30.6647980661472,2.50662827745924],
    b=[-54.4760987982241,161.585836858041,-155.698979859887,66.8013118877197,-13.2806815528857],c=[-.00778489400243029,-.322396458041136,-2.40075827716184,-2.54973253934373,4.37466414146497,2.93816398269878],
    d=[.00778469570904146,.32246712907004,2.445134137143,3.75440866190742],lo=.02425;let q,r;
    if(p<lo){q=Math.sqrt(-2*Math.log(p));return (((((c[0]*q+c[1])*q+c[2])*q+c[3])*q+c[4])*q+c[5])/((((d[0]*q+d[1])*q+d[2])*q+d[3])*q+1);}
    if(p>1-lo){q=Math.sqrt(-2*Math.log(1-p));return -(((((c[0]*q+c[1])*q+c[2])*q+c[3])*q+c[4])*q+c[5])/((((d[0]*q+d[1])*q+d[2])*q+d[3])*q+1);}
    q=p-.5;r=q*q;return (((((a[0]*r+a[1])*r+a[2])*r+a[3])*r+a[4])*r+a[5])*q/(((((b[0]*r+b[1])*r+b[2])*r+b[3])*r+b[4])*r+1);};
  const slider=(id,label,min,max,step,val)=>
    `<label class="ex-row" for="${id}"><span>${label}</span><output for="${id}" id="${id}-o"></output><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${val}"></label>`;
  const head=(q,hint)=>`<p class="ex-k">Try it</p><h4 class="ex-q">${q}</h4><p class="ex-hint">${hint}</p><p class="ex-verdict" aria-live="polite"></p>`;
  const svg=(w,h,inner,label)=>`<svg class="ex-svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">${inner}</svg>`;
  const T=(x,y,s,cls='',anchor='start')=>`<text x="${x}" y="${y}" class="${cls}" text-anchor="${anchor}">${s}</text>`;
  const width=el=>{const v=$(el,'.ex-viz');return Math.max(280,Math.min(720,(v&&v.clientWidth)||340));};
  const big=(label,val,cls='')=>`<div class="ex-big ${cls}"><small>${label}</small><b>${val}</b></div>`;
  const legend=items=>`<div class="ex-legend">${items.map(([c,t])=>`<span class="${c}">${t}</span>`).join('')}</div>`;
  const say=(el,v,s)=>{$(el,'.ex-verdict').innerHTML=v;$(el,'.ex-say').innerHTML=s;};
  const make={};

  // 1. One number to trust: what each step passes on, and what it loses
  make.funnel=el=>{
    const st=[['Find','f',92],['Read','r',88],['Judge','j',80],['Report','p',96]];
    el.innerHTML=head('How many of 100 real findings reach the person?','Each bar is a step in the pipeline. Drag a step\'s slider down and watch what it loses, and what reaches the end.')+
      `<div class="ex-funnel"><div class="ex-fbar"><span>Start</span><div class="ex-track"><i class="keep" style="width:100%"></i></div><b>100</b></div>`+
      st.map(([n,k,v])=>`<div class="ex-fbar" id="fb-${k}"></div>`+slider('fn-'+k,`${n} passes on`,40,100,1,v)).join('')+`</div>`+
      legend([['k-hit','Still in'],['k-ok','Lost at this step'],['k-miss','Lost at the worst step']])+`<p class="ex-say"></p>`;
    const draw=()=>{
      let alive=100;const rows=[];
      for(const [n,k] of st){const v=+$(el,'#fn-'+k).value/100;$(el,'#fn-'+k+'-o').textContent=pct(v);const next=Math.round(alive*v);rows.push([n,k,alive,next]);alive=next;}
      const worst=rows.reduce((a,b)=>(b[2]-b[3])>(a[2]-a[3])?b:a,rows[0]);
      for(const [n,k,before,after] of rows){const lost=before-after,bad=n===worst[0]&&lost>0;
        $(el,'#fb-'+k).innerHTML=`<span>${n}</span><div class="ex-track"><i class="keep" style="width:${after}%"></i><i class="${bad?'gone bad':'gone'}" style="width:${lost}%"></i></div><b>${after}</b><em class="${bad?'bad':''}">${lost?`−${lost}`:''}</em>`;}
      say(el,`<b>${alive}</b> of 100 reach the person relying on it.`,
        alive===100?'Nothing is lost anywhere. Real pipelines are never this kind.':
        `${st.every(([n,k])=>+$(el,'#fn-'+k).value>=75)?'Each step on its own looks fine, but the losses multiply.':'Losses multiply, and a weak step makes it worse.'} The step losing the most is <b>${worst[0]}</b>, in red, so that's where to dig first. The one number people can trust is the ${alive}, not any single step.`);};
    el.addEventListener('input',draw);return draw;
  };

  // 2. Accuracy flatters the common answer; kappa checks against chance
  make.kappa=el=>{
    el.innerHTML=head('Can a useless agent get a good score?','Each square is a case. Two agents, side by side: one never flags anything, one actually works. Slide how many cases are real issues.')+
      `<div class="ex-viz"></div>`+slider('kp-p','Real issues in 100 cases',1,50,1,10)+
      legend([['k-hit','Issue caught'],['k-miss','Issue missed'],['k-fa','False alarm'],['k-ok','Correctly left alone']])+`<p class="ex-say"></p>`;
    const draw=()=>{
      const n=+$(el,'#kp-p').value;$(el,'#kp-p-o').textContent=n;
      const r=rng(7),issue=new Set(shuffle([...Array(100).keys()],r).slice(0,n));
      const r2=rng(11),pos=[...issue],negs=[...Array(100).keys()].filter(i=>!issue.has(i));
      const caught=new Set(shuffle(pos,r2).slice(0,Math.round(n*.8))),fa=new Set(shuffle(negs,r2).slice(0,Math.round((100-n)*.1)));
      const agents=[['Never flags',i=>false],['Actually works',i=>caught.has(i)||fa.has(i)]];
      const w=width(el),gap=14,vw=(w-gap)/2,g2=2,cell=Math.min(22,(vw-9*g2)/10),gridW=cell*10+9*g2,h=cell*10+9*g2+24;
      const stats=agents.map(([,f])=>{let tp=0,fp=0,tn=0,fn=0;for(let i=0;i<100;i++){const s=f(i),t=issue.has(i);if(s&&t)tp++;else if(s)fp++;else if(t)fn++;else tn++;}
        const po=(tp+tn)/100,pe=((tp+fn)*(tp+fp)+(tn+fp)*(tn+fn))/1e4;return {acc:po,k:Math.max(0,pe>=1?0:(po-pe)/(1-pe))};});
      let out='';agents.forEach(([name,f],j)=>{const ox=(vw-gridW)/2;let g=T(ox,14,name,'ex-tl');
        for(let i=0;i<100;i++){const s=f(i),t=issue.has(i),c=s&&t?'k-hit':s?'k-fa':t?'k-miss':'k-ok';
          g+=`<rect class="${c}" x="${ox+(i%10)*(cell+g2)}" y="${22+Math.floor(i/10)*(cell+g2)}" width="${cell}" height="${cell}" rx="${cell/4}"/>`;}
        out+=`<div class="ex-agent">${svg(vw,h,g,`${name}: accuracy ${pct(stats[j].acc)}, skill ${Math.round(stats[j].k*100)} out of 100`)}<div class="ex-bigs ex-bigs-sm">${big('Accuracy',pct(stats[j].acc))}${big('Skill',Math.round(stats[j].k*100),'ex-acc')}</div></div>`;});
      $(el,'.ex-viz').innerHTML=`<div class="ex-pair">${out}</div>`;
      const [a,b]=stats,ra=Math.round(a.acc*100),rb=Math.round(b.acc*100);
      say(el,ra>=rb?`Yes. The useless agent scores <b>${ra}%</b> accuracy, ${ra>rb?'more than':'the same as'} the one that works.`:`Not at this mix. With ${n} issues in 100, accuracy can tell them apart.`,
        `Accuracy just counts right answers, so when issues are rare, saying "no" every time looks great. Skill, here Cohen's kappa scaled to 100, asks how much better than guessing each agent did: 0 is no better, 100 is perfect. ${ra>=rb?'It scores the useless agent at 0.':'Slide the issues down to 10 or fewer and watch accuracy stop working.'}`);};
    el.addEventListener('input',draw);return draw;
  };

  // 3. Which kind of evaluation answers which question (my rough placement)
  make.archetypes=el=>{
    const A={exam:['Exam',.08,.12],sandbox:['Sandbox',.3,.3],rubric:['Rubric judge',.22,.52],panel:['Expert panel',.72,.42],
      arena:['Arena',.5,.64],audit:['Trajectory audit',.46,.16],red:['Red team',.74,.74],field:['Field trial',.92,.94]};
    const qs=[['Broke anything?','Did my last change break anything?',['exam','sandbox'],'The exam and the sandbox','Fixed questions and tasks with checkable answers, run on every change like regression tests. Cheap, fast, and only as good as the questions.'],
      ['Is it any good?','Is this open-ended answer any good?',['rubric','panel'],'The rubric judge, checked by the expert panel','A model grades against a written rubric, and you check it against what experts say before you trust it at scale.'],
      ['Which is better?','Which of two versions is better?',['arena'],'The arena','Show people or judges two answers side by side and count which one wins.'],
      ['Why did it fail?','Why did it fail, and did it break a rule?',['audit'],'The trajectory audit','Read the steps and tool calls, not just the final answer.'],
      ['Can it be broken?','Can someone make it misbehave?',['red'],'The red team','People who try hard to break it before you ship. What they find becomes new exam questions.'],
      ['Does it help?','Does it actually help the people using it?',['field'],'The field trial','Real users and real work: compare versions, and watch how often people accept, edit or override what the agent does. It has the final word.']];
    el.innerHTML=head('Which kind of evaluation answers your question?','Tap a question, or tap a dot on the map. Cheap lab checks sit bottom left; costly real use sits top right.')+
      `<div class="ex-viz"></div><div class="ex-chips ex-chips-sm" role="group" aria-label="Questions">`+qs.map((q,i)=>`<button type="button" data-i="${i}" aria-pressed="false">${q[0]}</button>`).join('')+`</div><p class="ex-say"></p>`;
    let cur=0;
    const draw=()=>{const w=width(el),h=Math.round(Math.min(300,w*.78)),l=24,ph=h-36,pw=w-l-8,on=new Set(qs[cur][2]);
      let g=`<rect class="ex-zone" x="${l}" y="8" width="${pw}" height="${ph}" rx="10"/>`+
        T(l+8,h-10,'cheaper, faster →','ex-tn')+T(w-8,h-10,'slower, costlier','ex-tn','end')+
        `<text class="ex-tn" transform="translate(14 ${8+ph}) rotate(-90)">lab →</text><text class="ex-tn" text-anchor="end" transform="translate(14 8) rotate(-90)">real use</text>`;
      for(const [k,[name,x,y]] of Object.entries(A)){const cx=l+14+x*(pw-28),cy=22+(1-y)*(ph-28),hit=on.has(k),right=x<.6;
        g+=`<g class="ex-tap" data-k="${k}"><circle class="ex-hit" cx="${cx}" cy="${cy}" r="22"/><circle class="${hit?'ex-dot-on':'ex-dot'}" cx="${cx}" cy="${cy}" r="${hit?10:6}"/>`+T(right?cx+15:cx-15,cy+4,name,hit?'ex-tl ex-acc':'ex-tn',right?'start':'end')+`</g>`;}
      $(el,'.ex-viz').innerHTML=svg(w,h,g,'Eight kinds of evaluation, from cheap lab checks to costly real use');
      for(const btn of el.querySelectorAll('.ex-chips button'))btn.setAttribute('aria-pressed',String(+btn.dataset.i===cur));
      say(el,`"${qs[cur][1]}" <b>${qs[cur][3]}.</b>`,`${qs[cur][4]} <span class="ex-note">The map is my rough placement, not a measurement.</span>`);};
    el.addEventListener('click',e=>{const b=e.target.closest('button[data-i]');if(b){cur=+b.dataset.i;draw();return;}
      const t=e.target.closest('[data-k]');if(t){const i=qs.findIndex(q=>q[2].includes(t.dataset.k));if(i>=0){cur=i;draw();}}});
    return draw;
  };

  // 4. Is the gain real, or noise? The same comparison on 20 fresh samples of cases
  make.noise=el=>{
    el.innerHTML=head('Is the new version really better?','Each row is the same test on a fresh sample of cases. Start with no real improvement and run new tests a few times, then add some improvement.')+
      `<div class="ex-viz"></div><p class="ex-act"><button type="button" class="ex-btn">Run 20 new tests</button></p>`+slider('nz-d','Real improvement',0,8,1,0)+slider('nz-n','Cases in each test',50,2000,50,300)+`<p class="ex-say"></p>`;
    const binom=(n,p,r)=>{let k=0;for(let i=0;i<n;i++)if(r()<p)k++;return k;};
    let seed=1,runs=[];
    const sim=()=>{const n=+$(el,'#nz-n').value,d=+$(el,'#nz-d').value/100,r=rng(seed);
      runs=Array.from({length:20},()=>(binom(n,Math.min(.99,.75+d),r)-binom(n,.75,r))/n*100);};
    const draw=()=>{const n=+$(el,'#nz-n').value,d=+$(el,'#nz-d').value;$(el,'#nz-n-o').textContent=n;$(el,'#nz-d-o').textContent=d?`+${d} points`:'none';
      const half=1.96*Math.sqrt(2*.75*.25/n)*100,span=Math.max(8,Math.ceil(Math.max(half*1.7,d+half*1.3))),w=width(el),rowH=13,top=30,h=top+runs.length*rowH+30,l=8,pw=w-16,X=v=>l+(clamp(v,-span,span)+span)/(2*span)*pw;
      let g=`<rect class="ex-band" x="${X(-half)}" y="${top-6}" width="${X(half)-X(-half)}" height="${runs.length*rowH+6}" rx="4"/>`+
        T(X(0),12,'too close to call','ex-tn','middle')+T(X(-half),top-10,'−'+fix(half),'ex-tv','middle')+T(X(half),top-10,'+'+fix(half),'ex-tv','middle')+
        `<line class="ex-zero" x1="${X(0)}" y1="${top-6}" x2="${X(0)}" y2="${top+runs.length*rowH}"/>`;
      if(d>0)g+=`<line class="ex-true" x1="${X(d)}" y1="${top-6}" x2="${X(d)}" y2="${top+runs.length*rowH}"/>`;
      let wins=0,clear=0;
      runs.forEach((v,i)=>{const y=top+i*rowH+rowH/2-3,c=v>half?'ex-d-ok':v>0?'ex-d-fake':'ex-dot';if(v>0)wins++;if(v>half)clear++;
        g+=`<line class="ex-stem" x1="${X(0)}" y1="${y}" x2="${X(v)}" y2="${y}"/><circle class="${c}" cx="${X(v)}" cy="${y}" r="5"/>`;});
      g+=T(l,h-6,'← new version worse','ex-tn')+T(w-8,h-6,'new version better →','ex-tn','end');
      $(el,'.ex-viz').innerHTML=svg(w,h,g,`${wins} of 20 tests had the new version ahead, ${clear} by more than noise`)+legend([['k-hit','Better by more than noise'],['k-fa','Looked better, but too close to call'],['k-gr','Looked worse']]);
      say(el,d===0?`The new version looked better in <b>${wins} of 20</b> tests, and it isn't better at all.${clear?` ${clear===1?'The green one is':'The green ones are'} pure luck: about 1 test in 20 lands outside the band by chance, half of those on the better side.`:''}`:`The new version looked better in <b>${wins} of 20</b> tests, ${clear===0?'and none by more than noise.':clear===wins?'all of them by more than noise.':`and only <b>${clear}</b> by more than noise.`}`,
        `With ${n} cases, anything inside the shaded band, about ${fix(half)} points either side, is too close to call: with no real difference, results land there 19 times in 20. ${d>0?'The dashed line is the real improvement. ':''}Only gains outside the band are worth announcing. More cases, or comparing both versions on the same cases, narrows the band.`);};
    el.addEventListener('input',e=>{if(e.target.type==='range'){sim();draw();}});
    $(el,'.ex-btn').addEventListener('click',()=>{seed++;sim();draw();});
    return ()=>{if(!runs.length)sim();draw();};
  };

  // 5. What a mistake is worth: 100 cases on a score line, and a cut-off you choose
  make.cost=el=>{
    el.innerHTML=head('Where should the agent draw the line?','The agent scores every case from 0 to 100. Cases above your cut-off get flagged. Make misses more expensive and watch the cost curve, and its lowest point, move.')+
      `<div class="ex-viz"></div>`+slider('cs-r','One miss costs as much as',1,20,1,10)+slider('cs-t','Your cut-off score',5,95,1,50)+
      `<div class="ex-bigs" id="cs-b"></div><p class="ex-act"><button type="button" class="ex-btn">Move to the cheapest cut-off</button></p>`+
      legend([['k-hit','Issue caught'],['k-miss','Issue missed'],['k-fa','False alarm'],['k-gr','Correctly left alone']])+`<p class="ex-say"></p>`;
    // 10 real issues and 90 other cases, placed at even quantiles of two score curves
    const iss=Array.from({length:10},(_,i)=>clamp(70+15*qnorm((i+.5)/10),1,99)),oth=Array.from({length:90},(_,i)=>clamp(35+15*qnorm((i+.5)/90),1,99));
    const at=(t,r)=>{const miss=iss.filter(s=>s<=t).length,fa=oth.filter(s=>s>t).length;return {miss,fa,cost:fa+r*miss,acc:(100-miss-fa)/100};};
    const best=r=>{let b=[1e9,50];for(let t=5;t<=95;t++){const c=at(t,r).cost;if(c<b[0])b=[c,t];}return b[1];};
    const mostAcc=()=>{let a=[0,50];for(let x=5;x<=95;x++){const v=at(x,1).acc;if(v>a[0])a=[v,x];}return a[1];};
    const draw=()=>{const t=+$(el,'#cs-t').value,r=+$(el,'#cs-r').value;$(el,'#cs-t-o').textContent=t;$(el,'#cs-r-o').textContent=r===1?'1 false alarm':`${r} false alarms`;
      const b=best(r),ac=mostAcc(),w=width(el),l=12,pw=w-24,X=v=>l+v/100*pw,h=262;
      let g=`<rect class="ex-zone" x="${X(t)}" y="8" width="${X(100)-X(t)}" height="132" rx="6"/>`+T(X(100)-6,22,'flagged','ex-tn','end');
      g+=T(l,48,'Real issues','ex-tl');const r1=rng(3);
      iss.forEach(s=>{g+=`<circle class="${s>t?'ex-d-ok':'ex-d-worst'}" cx="${X(s)}" cy="${62+r1()*10}" r="6"/>`;});
      g+=T(l,96,'Everything else','ex-tl');const r2=rng(5);
      oth.forEach(s=>{g+=`<circle class="${s>t?'ex-d-fa':'ex-d-dim'}" cx="${X(s)}" cy="${108+r2()*24}" r="4.5"/>`;});
      // the total cost of every possible cut-off: its shape changes as misses get dearer
      const ts=Array.from({length:91},(_,i)=>i+5),cs=ts.map(x=>at(x,r).cost),cmax=Math.max(...cs),cy0=176,cy1=222,CY=c=>cy1-c/cmax*(cy1-cy0);
      g+=`<line class="ex-thr" x1="${X(t)}" y1="8" x2="${X(t)}" y2="${cy1}"/>`+T(l,160,'Total cost at each cut-off','ex-tl');
      g+=`<polyline class="ex-curve" points="${ts.map((x,i)=>`${X(x)},${CY(cs[i])}`).join(' ')}"/>`;
      const bx=clamp(X(b),l+34,w-46);
      g+=`<circle class="ex-dot-on" cx="${X(b)}" cy="${CY(at(b,r).cost)}" r="6"/>`+T(bx,CY(at(b,r).cost)-12,`cheapest ${b}`,'ex-tn ex-acc','middle')+
        `<circle class="ex-you" cx="${X(t)}" cy="${CY(at(t,r).cost)}" r="6"/>`;
      // the axis, with where the most accurate cut-off sits
      const ax=clamp(X(ac),l+50,w-60);
      g+=`<line class="ex-axis" x1="${l}" y1="232" x2="${w-12}" y2="232"/><polygon class="ex-mark-acc" points="${X(ac)-6},246 ${X(ac)+6},246 ${X(ac)},236"/>`+
        T(ax,258,`most accurate ${ac}`,'ex-tn','middle')+T(l,258,'0','ex-tn')+T(w-12,258,'100','ex-tn','end');
      $(el,'.ex-viz').innerHTML=svg(w,h,g,`Cut-off ${t}; cheapest cut-off ${b}`);
      const s=at(t,r),bs=at(b,r);
      $(el,'#cs-b').innerHTML=big('Missed',s.miss,'ex-bad')+big('False alarms',s.fa,'ex-warn')+big('Cost',`${s.cost}`,s.cost===bs.cost?'ex-acc':'');
      say(el,s.cost===bs.cost?`You're at a cheapest cut-off for this person: <b>${t}</b>.`:`The cheapest cut-off for this person is about <b>${b}</b>. You're at ${t}.`,
        `Cost counts each false alarm as 1 and each miss as ${r}. Accuracy alone would put the cut-off near ${ac}. ${b<ac?`Because a miss costs ${r} times more here, the cheapest cut-off sits lower: flag more, miss less. Same agent, a different right answer for each person relying on it.`:r>1?'At this ratio the cheapest and the most accurate cut-off still agree. Make misses dearer still and they split.':'With both mistakes costing the same, cheapest and most accurate agree. Now make misses dearer.'}`);};
    el.addEventListener('input',draw);
    $(el,'.ex-btn').addEventListener('click',()=>{$(el,'#cs-t').value=best(+$(el,'#cs-r').value);draw();});
    return draw;
  };

  // 6. Golden sets go stale: the old score holds while the real work moves
  make.stale=el=>{
    el.innerHTML=head('Is the launch score still telling the truth?','Grey is the score on your golden set; green is how the agent does on the work people actually bring it. Drag the months, then tick the box.')+
      `<div class="ex-viz"></div>`+slider('sl-m','Months since launch',0,12,1,6)+
      `<label class="ex-check"><input type="checkbox" id="sl-f"> From month 3, sample real work each month and fix what it shows</label><p class="ex-say"></p>`;
    const share=m=>Math.min(.45,.04*m),fixed=(m,f)=>f?.55+.27*clamp((m-3)/3,0,1):.55,live=(m,f)=>(1-share(m))*.89+share(m)*fixed(m,f);
    const draw=()=>{const m=+$(el,'#sl-m').value,f=$(el,'#sl-f').checked;$(el,'#sl-m-o').textContent=m;
      const w=width(el),h=210,l=44,pw=w-l-16,X=i=>l+i/12*pw,lo=.6,Y=v=>18+(1-(v-lo)/(.95-lo))*(h-76);
      let g='';for(const v of [.7,.8,.9])g+=`<line class="ex-grid" x1="${l}" y1="${Y(v)}" x2="${w-12}" y2="${Y(v)}"/>`+T(l-10,Y(v)+4,pct(v),'ex-tn','end');
      const line=(fn,cls,to=12)=>`<polyline class="${cls}" points="${Array.from({length:to+1},(_,i)=>`${X(i)},${Y(fn(i))}`).join(' ')}"/>`;
      const lv=live(m,f),gap=Math.round((.89-lv)*100),right=m>8;
      g+=(m>0?line(()=>.89,'ex-anchor',m):'')+(f&&m>0?line(i=>live(i,false),'ex-ghost',m):'')+(m>0?line(i=>live(i,f),'ex-curve',m):'');
      g+=`<line class="ex-gap" x1="${X(m)}" y1="${Y(.89)}" x2="${X(m)}" y2="${Y(lv)}"/><circle class="ex-dot" cx="${X(m)}" cy="${Y(.89)}" r="5"/><circle class="ex-you" cx="${X(m)}" cy="${Y(lv)}" r="6"/>`;
      g+=(m?T(right?X(m)-10:X(m)+10,Y(.89)-8,'golden set 89%','ex-tn',right?'end':'start'):'')+T(right?X(m)-10:X(m)+10,Y(lv)+(m?18:-14),`real work ${pct(lv)}`,'ex-tl ex-acc',right?'end':'start');
      if(gap>0)g+=T(right?X(m)+8:X(m)-8,(Y(.89)+Y(lv))/2+4,`−${gap}`,'ex-tn ex-badtxt',right?'start':'end');
      const s=share(m),by=h-34,bw=w-l-16;
      g+=`<rect class="ex-col" x="${l}" y="${by}" width="${bw*(1-s)}" height="12" rx="3"/><rect class="ex-new" x="${l+bw*(1-s)}" y="${by}" width="${Math.max(0,bw*s)}" height="12" rx="3"/>`+
        T(l,h-6,`What people ask in month ${m}`,'ex-tn')+T(w-12,h-6,s?`${pct(s)} is new`:'all familiar','ex-tn','end');
      $(el,'.ex-viz').innerHTML=svg(w,h,g,`Month ${m}: golden set 89%, real work ${pct(lv)}`);
      say(el,m===0?'On launch day, yes: both say <b>89%</b>.':`The golden set says <b>89%</b>. On real work it's <b>${pct(lv)}</b>${gap>0?`, a gap of ${gap} points`:''}.`,
        m===0?'Move the months along.':`By month ${m}, ${pct(s)} of what people ask is work the golden set never had, in amber. `+
        (f&&m>3?'Sampling real work shows you that work, so you can fix the agent for it and the gap narrows. The dashed red line is where you would have been.':f?'Monthly sampling starts in month 3. Keep going to see it pay off.':'The golden set isn\'t lying about the old work. It just isn\'t all of the work any more.'));};
    el.addEventListener('input',draw);return draw;
  };

  // 7. Check the grader: experts' criteria drift, so the judge needs re-checking
  make.judge=el=>{
    el.innerHTML=head('Does the model judge still agree with your experts?','Each square is an answer both the judge and your experts graded. Drag the weeks, then tick the box to re-check the judge every four weeks.')+
      `<div class="ex-viz"></div>`+slider('jg-w','Weeks since launch',0,16,1,8)+
      `<label class="ex-check"><input type="checkbox" id="jg-r"> Re-check the judge against the experts every 4 weeks</label><p class="ex-say"></p>`;
    const drift=.02,start=.9,floor=.55,agree=(w,re)=>Math.max(floor,start-drift*(re?w%4:w));
    const draw=()=>{const wk=+$(el,'#jg-w').value,re=$(el,'#jg-r').checked;$(el,'#jg-w-o').textContent=wk;
      const a=agree(wk,re),w=width(el),cols=25,cell=Math.min(18,(w-16-(cols-1)*3)/cols),gw=cols*cell+(cols-1)*3,ox=(w-gw)/2;
      // 50 recent answers: does the judge's grade match the experts'?
      const r=rng(21),order=shuffle([...Array(50).keys()],r),bad=new Set(order.slice(0,Math.round((1-a)*50)));
      let g=T(ox,14,`Last 50 answers, week ${wk}`,'ex-tl');
      for(let i=0;i<50;i++)g+=`<rect class="${bad.has(i)?'k-miss':'k-hit'}" x="${ox+(i%cols)*(cell+3)}" y="${24+Math.floor(i/cols)*(cell+3)}" width="${cell}" height="${cell}" rx="${cell/4}"/>`;
      const top=24+2*(cell+3)+24,ch=96,l=40,pw=w-l-16,X=i=>l+i/16*pw,Y=v=>top+(1-(v-.5)/.45)*ch;
      for(const v of [.6,.8])g+=`<line class="ex-grid" x1="${l}" y1="${Y(v)}" x2="${w-12}" y2="${Y(v)}"/>`+T(l-8,Y(v)+4,pct(v),'ex-tn','end');
      const pts=[];for(let i=0;i<=wk;i++){if(re&&i>0&&i%4===0)pts.push(`${X(i)},${Y(agree(i-1,re)-drift)}`);pts.push(`${X(i)},${Y(agree(i,re))}`);}
      if(re&&wk>0)g+=`<polyline class="ex-ghost" points="${Array.from({length:wk+1},(_,i)=>`${X(i)},${Y(agree(i,false))}`).join(' ')}"/>`;
      if(re)for(const i of [4,8,12,16])if(i<=wk)g+=`<line class="ex-recheck" x1="${X(i)}" y1="${top}" x2="${X(i)}" y2="${top+ch}"/>`;
      if(re&&wk>=4)g+=T(X(4),top-4,'re-check','ex-tn ex-acc','middle');
      if(wk>0)g+=`<polyline class="ex-curve" points="${pts.join(' ')}"/>`;
      const right=wk>11;
      g+=`<circle class="ex-you" cx="${X(wk)}" cy="${Y(a)}" r="6"/>`+T(right?X(wk)-10:X(wk)+10,Y(a)+(a>.8?16:-8),`agrees ${pct(a)}`,'ex-tl ex-acc',right?'end':'start')+
        T(l,top+ch+18,'week 0','ex-tn')+T(w-12,top+ch+18,'week 16','ex-tn','end');
      $(el,'.ex-viz').innerHTML=svg(w,top+ch+24,g,`Week ${wk}: the judge agrees with the experts on ${pct(a)} of answers`)+legend([['k-hit','Judge agrees with experts'],['k-miss','Judge disagrees']]);
      say(el,`Week ${wk}: the judge agrees with your experts on <b>${pct(a)}</b> of answers.`,
        wk===0?'On day one the judge was lined up with the experts. Move the weeks along.':
        re&&wk<4?'From week 4, every four weeks the experts grade a fresh sample and you update the judge\'s rubric. Move to week 4 or later to see the first re-check.':re?'Every four weeks the experts grade a fresh sample and you update the judge\'s rubric to match what they now mean by a good answer, so agreement jumps back up. The dashed red line is the judge nobody re-checked.':
        `In this made-up model the judge hasn't changed, but the experts have. As they read more answers, their idea of a good one shifts. Nothing on the judge's own dashboard would tell you.`);};
    el.addEventListener('input',draw);return draw;
  };

  // 8. Shadow mode at a glance: a static picture of the two lanes
  make.shadowflow=el=>{
    el.innerHTML=`<p class="ex-k">At a glance</p><h4 class="ex-q">Shadow mode</h4><div class="ex-viz"></div><p class="ex-say"></p>`;
    return ()=>{const w=width(el),m=6,gap=14,cw=(w-2*m-gap)/2,L=m,R=m+cw+gap,bh=46;
      const box=(x,y,bw,a,b,cls='ex-box')=>`<rect class="${cls}" x="${x}" y="${y}" width="${bw}" height="${bh}" rx="9"/>`+
        T(x+bw/2,y+(b?19:28),a,'ex-tl','middle')+(b?T(x+bw/2,y+36,b,'ex-tn','middle'):'');
      const arr=(x1,y1,x2,y2,cls='ex-arr')=>`<line class="${cls}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2-6}"/><polygon class="${cls}-h" points="${x2-5},${y2-7} ${x2+5},${y2-7} ${x2},${y2}"/>`;
      const y1=6,y2=y1+bh+44,y3=y2+bh+26,y4=y3+bh+26,cx=w/2,lc=L+cw/2,rc=R+cw/2;
      let g=box(L,y1,w-2*m,'A real case comes in','the same one goes to both');
      g+=T(lc,y2-10,'TODAY','ex-tn ex-cap','middle')+T(rc,y2-10,'IN THE SHADOWS','ex-tn ex-cap ex-acc','middle');
      g+=arr(lc,y1+bh,lc,y2-18)+arr(rc,y1+bh,rc,y2-18,'ex-arr-sh');
      g+=box(L,y2,cw,'A person does it','as they do now')+box(R,y2,cw,'The agent does it','at the same time','ex-box ex-box-sh');
      g+=arr(lc,y2+bh,lc,y3)+arr(rc,y2+bh,rc,y3,'ex-arr-sh');
      g+=box(L,y3,cw,'Their answer','is used','ex-box ex-box-used')+box(R,y3,cw,'Its answer','is logged, not used','ex-box ex-box-sh');
      g+=arr(lc,y3+bh,cx-20,y4)+arr(rc,y3+bh,cx+20,y4,'ex-arr-sh');
      g+=box(L,y4,w-2*m,'Compare them','where they disagree, ask why');
      $(el,'.ex-viz').innerHTML=svg(w,y4+bh+4,g,'Shadow mode: a real case goes to the person and the agent; the person\'s answer is used, the agent\'s is only logged, and the two are compared');
      $(el,'.ex-say').innerHTML='Nobody acts on the agent\'s answer, so when it\'s wrong nothing happens, except that you learn something.';};
  };

  // 9. One more reader: does the new outline disagree with the experts more than they disagree with each other?
  make.shadow=el=>{
    el.innerHTML=head('Is the agent just one more reader?','Two experts outlined the same structure, a caudate-like shape, and their lines differ at the edges. Drag where the agent draws its edge, or make it miss the tail.')+
      `<div class="ex-viz"></div>`+slider('sh-k','Where the agent draws its edge',-10,10,1,8)+
      `<label class="ex-check"><input type="checkbox" id="sh-t"> The agent stops short of the tail</label>`+
      `<div class="ex-bigs ex-bigs-sm" id="sh-b"></div>`+
      legend([['k-gr','Expert outlines'],['k-band','Where the experts differ'],['k-hit','The agent\'s outline']])+`<p class="ex-say"></p>`;
    const N=90;
    const draw=()=>{const k=+$(el,'#sh-k').value,tail=$(el,'#sh-t').checked;
      $(el,'#sh-k-o').textContent=k===0?'in the middle':k<0?`${-k} tighter`:`${k} looser`;
      const w=width(el),fh=Math.round(Math.min(230,w*.62)),R=Math.min(w*.36,fh*.62),cx=w/2,cy=fh*.78;
      // a comma: thick head on the left, curving over the top into a thin tail
      const C=s=>{const a=Math.PI*(1.05+1.05*s);return [cx+R*Math.cos(a),cy+R*.78*Math.sin(a)];};
      const base=s=>{let v=R*(.05+.5*Math.pow(1-s,2.6));if(s<.2)v*=Math.sqrt(1-Math.pow((.2-s)/.2,2));if(s>.94)v*=Math.sqrt(Math.max(0,1-Math.pow((s-.94)/.06,2)));return v;};
      const wA=s=>base(s)*(1.04+.16*Math.sin(5*Math.PI*s+.3)),wB=s=>base(s)*(.97-.14*Math.sin(4*Math.PI*s+1.1));
      const wG=s=>Math.max(0,base(s)+k*R*.006*Math.min(1,base(s)/(R*.08))+R*.006*Math.sin(7*Math.PI*s+2));
      const outline=(f,end=1)=>{const L=[],Rt=[];for(let i=0;i<=N;i++){const s=i/N*end,[x,y]=C(s),e=1e-3,[x2,y2]=C(Math.min(1,s+e)),[x1,y1]=C(Math.max(0,s-e));
        let tx=x2-x1,ty=y2-y1;const n=Math.hypot(tx,ty)||1;tx/=n;ty/=n;const nx=-ty,ny=tx,v=f(s);L.push([x+nx*v,y+ny*v]);Rt.push([x-nx*v,y-ny*v]);}
        if(end<1){/* round off the cut end */}
        return L.concat(Rt.reverse());};
      const pA=outline(wA),pB=outline(wB),pG=outline(wG,tail?.62:1),pMax=outline(s=>Math.max(wA(s),wB(s))),pMin=outline(s=>Math.min(wA(s),wB(s)));
      const d=pts=>'M'+pts.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join('L')+'Z';
      // overlap on a grid, to score each pair of outlines
      const inside=(pts,x,y)=>{let c=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const [xi,yi]=pts[i],[xj,yj]=pts[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c;}return c;};
      let a=0,b=0,gg=0,ab=0,ag=0,bg=0;const st=Math.max(1.5,w/220);
      for(let x=cx-R*1.4;x<=cx+R*1.4;x+=st)for(let y=cy-R*1.1;y<=cy+R*.4;y+=st){const ia=inside(pA,x,y),ib=inside(pB,x,y),ig=inside(pG,x,y);
        a+=ia;b+=ib;gg+=ig;ab+=ia&&ib;ag+=ia&&ig;bg+=ib&&ig;}
      const dis=(o,s1,s2)=>Math.round(100*(1-2*o/(s1+s2))),dAB=dis(ab,a,b),dGA=dis(ag,a,gg),dGB=dis(bg,b,gg),dG=Math.round((dGA+dGB)/2);
      const ok=dGA<=dAB+1&&dGB<=dAB+1,vol=v=>fix(4*v/((a+b)/2),2);
      let g=`<path class="ex-gapband" fill-rule="evenodd" d="${d(pMax)} ${d(pMin)}"/>`+
        `<path class="ex-rater" d="${d(pA)}"/><path class="ex-rater ex-rater-b" d="${d(pB)}"/>`+
        `<path class="ex-agent${ok?'':' ex-agent-bad'}" d="${d(pG)}"/>`+T(8,16,'Same scan, three outlines','ex-tl')+T(8,32,'shapes made up','ex-tn');
      // how much each pair disagrees, out of 100
      const by=fh+8,bw=w-140,mx=Math.max(dAB,dGA,dGB,12),rows=[['Expert A vs B',dAB,'ex-bar-x'],['Agent vs A',dGA,dGA<=dAB+1?'ex-bar-a':'ex-bar-bad'],['Agent vs B',dGB,dGB<=dAB+1?'ex-bar-a':'ex-bar-bad']];
      g+=T(8,by+6,'How much each pair disagrees, out of 100','ex-tn');
      rows.forEach(([lab,v,cls],i)=>{const y=by+16+i*24;g+=T(8,y+12,lab,'ex-tn')+`<rect class="${cls}" x="100" y="${y+1}" width="${Math.max(2,bw*v/mx)}" height="14" rx="4"/>`+T(104+Math.max(2,bw*v/mx),y+12,String(v),'ex-tv');});
      g+=`<line class="ex-bar-mark" x1="${100+bw*dAB/mx}" y1="${by+36}" x2="${100+bw*dAB/mx}" y2="${by+16+3*24}"/>`;
      $(el,'.ex-viz').innerHTML=svg(w,by+16+3*24+4,g,`Experts disagree by ${dAB}; the agent by ${dGA} and ${dGB}`);
      $(el,'#sh-b').innerHTML=big('Expert A',vol(a)+' mL')+big('Expert B',vol(b)+' mL')+big('Agent',vol(gg)+' mL',ok?'ex-acc':'ex-bad');
      say(el,ok?`Yes. The agent disagrees with each expert no more than they disagree with each other.`:`Not yet. The agent disagrees with at least one expert more than the experts disagree with each other.`,
        (tail?'Missing the tail is a real mistake, not a fuzzy edge: both experts drew it, so no amount of edge-tweaking hides it. ':ok?'Its line sits within the experts\' own spread, so treating either expert as the answer key would blame it for disagreements the experts have with each other. ':'Its line falls outside the band where the experts differ, so it isn\'t just a matter of taste at the edges. ')+
        'The grey band is the room the experts leave between them. The thin line on the bars marks how much they disagree, which is the bar the agent has to meet. Volumes are scaled so the experts average about 4 mL, roughly the size of one caudate.');};
    el.addEventListener('input',draw);return draw;
  };

  // 10. The handover: a cut-off on how sure the agent is. Below it a person gets the case, above it the
  // agent keeps it. On the path to production it comes down, then goes back up when the work shifts.
  make.handover=el=>{
    const N=100,DESK=20,calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
    // 100 cases, least sure first; 12 where the agent is wrong, two of them while it's very sure
    const conf=Array.from({length:N},(_,i)=>50+49.5*Math.pow(i/(N-1),.65));
    const early=new Set([1,3,5,8,11,15,20,27,37,52,88,95]),shifted=new Set([...early,41,46,50,57,61]);
    const wrong=()=>drift?shifted:early;
    const handed=t=>{let n=0;while(n<N&&conf[n]<t)n++;return n;};
    const slips=t=>{const h=handed(t);let n=0;for(const i of wrong())if(i>=h)n++;return n;};
    const cheapest=()=>{let b=[1e9,50];for(let t=50;t<=100;t++){const c=handed(t)+cost*slips(t);if(c<b[0])b=[c,t];}return b[1];};
    const crew=h=>Math.ceil(h/DESK),ppl=k=>k===0?'nobody':k===1?'1 person':`${k} people`,mist=s=>s===0?'no mistakes slip through':s===1?'1 mistake slips through':`${s} mistakes slip through`;
    let stage=0,cut=100,cost=10,drift=false,run=0,raf=0,playing=false,held=false,ui=null;
    const P=[['Test','on old cases'],['Shadow','real cases'],['First cases','cut-off high'],['Settled','set by cost'],['Work shifts','cut-off back up']];
    el.innerHTML=head('Who gets the case, the agent or a person?','Press play to see the cut-off move along the path to production. Then drag it yourself, or make a mistake cost more, and see who ends up with the work.')+
      `<div class="hv-top"><p class="hv-cap">The path to production</p><button type="button" class="ex-btn hv-play"></button></div>`+
      `<div class="hv-path" role="group" aria-label="The path to production">`+P.map(([a,b],i)=>`<button type="button" data-s="${i}" aria-pressed="false"><b>${a}</b><small>${b}</small></button>`).join('')+`</div>`+
      `<div class="ex-viz"></div>`+slider('hv-t','Hand over anything below',50,100,1,100)+slider('hv-c','One missed mistake costs',1,30,1,10)+
      `<div class="ex-legend hv-leg"><span class="k-gr">Handed over, agent would have been right</span><span class="k-hit">Agent got it right</span><span class="k-hit k-dia">Agent was wrong, a person caught it</span><span class="k-miss k-dia">Agent was wrong, nobody caught it</span></div><p class="ex-say"></p>`;
    const V=$(el,'.ex-verdict'),S=$(el,'.ex-say'),btn=$(el,'.hv-play'),tIn=$(el,'#hv-t'),cIn=$(el,'#hv-c');
    // words for each stop
    const verdict=()=>{const h=handed(cut),k=crew(h),s=slips(cut);
      if(stage===0)return `People do all <b>100</b> cases. The agent is still being tested on old ones.`;
      if(stage===1)return `People still do all <b>100</b>. The agent answers too, and nobody uses its answers.`;
      if(held)return `Same cut-off, but the work has changed. Now <b>${s}</b> mistakes slip through.`;
      if(h===0)return `Nothing goes to a person. The agent keeps all <b>100</b>, and ${mist(s)}.`;
      if(h===N)return `All <b>100</b> go to a person, enough work for <b>${ppl(k)}</b>. The agent keeps nothing.`;
      return `<b>${h}</b> of 100 go to a person, enough work for <b>${ppl(k)}</b>. The agent keeps ${N-h}, and ${mist(s)}.`;};
    const words=(st,h)=>{
      const sure=slips(cut)<2?'':'The two red ones at the far right are the hard ones, where the agent is wrong and very sure. You\'d have to hand over nearly everything to catch them, so check a sample of what the agent keeps.';
      if(st===0)return 'A good score on a <a href="/blog/golden-sets-go-stale/">golden set</a> says the agent is worth trying. It doesn\'t tell you which real cases it should give back, so there\'s no cut-off yet.';
      if(st===1)return '<a href="/blog/one-more-reader/">Shadow mode</a> shows you where the agent is wrong on real cases, and how sure it was each time. You need both to set the cut-off.';
      if(st===2&&h<50)return 'That\'s a low cut-off for a first day. The agent keeps most of the work before you\'ve seen much of it, and more of its mistakes slip through.';
      if(st===2)return `Start with the cut-off high. The agent keeps only what it's surest of, and most of the work still goes to people. ${sure}`;
      if(h>=90)return `With the cut-off here, nearly everything goes to a person, so the agent isn't saving much work.`;
      if(st===3)return `How far the cut-off comes down depends on <a href="/blog/what-is-a-mistake-worth/">what a mistake costs</a>. Make a mistake cost more and the cut-off goes up, so you need more people. ${sure}`;
      if(!held&&cut<cheapest())return 'The work has changed, and the cut-off is still too low for it. Handing over more would cost less than the mistakes it catches, so move it up to the marker.';
      const now=cheapest(),d=drift;drift=false;const was=cheapest();drift=d;
      if(!held&&d&&now<=was)return 'New kinds of cases turn up, and the agent is wrong more often while sounding just as sure. When a mistake costs this little, the cheapest cut-off doesn\'t move, so more mistakes just slip through.';
      return 'New kinds of cases turn up, and the agent is wrong more often while sounding just as sure. The cut-off has to go back up, and you need the people back. You only find out if someone keeps checking.';};
    const talk=()=>{V.innerHTML=verdict();const s=words(stage,handed(cut))+' <span class="ex-note">A made-up day of 100 cases. Each person gets through 20, and always gets them right, which real people don\'t.</span>';if(S.dataset.t!==s){S.dataset.t=s;S.innerHTML=s;}};
    // the drawing: a strip of cases by how sure the agent is, then the desks they land on
    const build=()=>{
      const w=width(el),l=10,pw=w-2*l,X=c=>l+(c-50)/50*pw,sp=clamp(w/34,8,13),nb=Math.floor(pw/sp),r=sp*.38,sy=96;
      const gap=w<460?10:22,half=(w-gap)/2,inn=half-32,cols=inn/20>=10?20:10,rows=DESK/cols,p=Math.min(17,inn/cols),dh=Math.max(30,rows*p+9),dg=6,by=sy+66,bh=5*dh+4*dg,pa=Math.min((half-14)/cols,(bh-12)*cols/N);
      const mark=(R,cls)=>`<circle class="c" r="${R}"/><path class="d" d="M0 ${-R*1.45}L${R*1.45} 0L0 ${R*1.45}L${-R*1.45} 0Z"/>`;
      const fill={},sx=[];
      conf.forEach((c,i)=>{const b=Math.min(nb-1,Math.floor((c-50)/50*nb)),n=fill[b]=(fill[b]||0)+1;sx.push([l+(b+.5)*pw/nb,sy-r-2-(n-1)*sp]);});
      const slotP=i=>{const d=Math.floor(i/DESK),k=i%DESK;return [27+(k%cols+.5)*p,by+d*(dh+dg)+(dh-rows*p)/2+(Math.floor(k/cols)+.5)*p];};
      const ax=half+gap+(half-cols*pa)/2,ay=by+(bh-N/cols*pa)/2,slotA=i=>{const k=N-1-i;return [ax+(k%cols+.5)*pa,ay+(Math.floor(k/cols)+.5)*pa];};
      const dR=Math.min(p,pa)*.34,at=([x,y])=>`transform:translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
      let g=`<rect class="hv-zp" y="24" x="${l}" height="${sy-24}" rx="5"/><rect class="hv-za" y="24" height="${sy-24}" rx="5"/>`+
        T(l,14,'to a person','ex-tn hv-lp')+T(w-l,14,'agent keeps','ex-tn ex-acc hv-la','end')+
        `<g class="hv-strip">${sx.map(q=>`<g class="hc" style="${at(q)}">${mark(r)}</g>`).join('')}</g>`+
        `<line class="ex-axis" x1="${l}" y1="${sy}" x2="${w-l}" y2="${sy}"/>`+T(l,sy+15,'unsure','ex-tn')+T(w-l,sy+15,'very sure','ex-tn','end')+
        `<g class="hv-best"><polygon class="ex-mark-acc" points="-5,${sy+9} 5,${sy+9} 0,${sy+1}"/>`+T(0,sy+22,'cheapest','ex-tn','middle')+`</g>`+
        `<g class="hv-line"><line class="ex-thr" x1="0" y1="20" x2="0" y2="${sy}"/><circle class="ex-you" cx="0" cy="24" r="7"/></g>`+
        T(0,by-24,'People','ex-tl')+T(0,by-8,'','ex-tn hv-np')+T(half+gap,by-24,'The agent','ex-tl')+T(half+gap,by-8,'','ex-tn hv-na');
      for(let d=0;d<5;d++){const y=by+d*(dh+dg),c=y+dh/2;g+=`<g class="hv-desk"><rect x="0" y="${y}" width="${half}" height="${dh}" rx="8"/><circle cx="14" cy="${c-5}" r="4.2"/><path d="M6 ${c+9}a8 7.5 0 0 1 16 0z"/></g>`;}
      g+=`<rect class="hv-agent" x="${half+gap}" y="${by}" width="${half}" height="${bh}" rx="8"/>`+
        `<g class="hv-ghost">${conf.map((c,i)=>`<g class="hc" style="${at(slotA(i))}">${mark(dR)}</g>`).join('')}</g>`+
        `<text class="ex-tn hv-idle" x="${half+gap+half/2}" y="${by+bh/2}" text-anchor="middle">not in the work yet</text>`+
        `<g class="hv-cases">${conf.map((c,i)=>`<g class="hc" style="${at(slotP(i))}">${mark(dR)}</g>`).join('')}</g>`+
        `<rect class="hv-grab" x="0" y="0" width="${w}" height="${sy+8}"/>`;
      $(el,'.ex-viz').innerHTML=svg(w,by+bh+4,g,'');
      const q=s=>$(el,'.ex-viz '+s),all=s=>[...el.querySelectorAll('.ex-viz '+s)];
      ui={w,l,pw,X,slotP,slotA,at,side:Array(N).fill(null),svg:q('svg'),strip:all('.hv-strip .hc'),ghost:all('.hv-ghost .hc'),cases:all('.hv-cases .hc'),desks:all('.hv-desk'),zp:q('.hv-zp'),za:q('.hv-za'),line:q('.hv-line'),best:q('.hv-best'),bt:q('.hv-best text'),np:q('.hv-np'),na:q('.hv-na')};
      // dragging the line itself
      const grab=q('.hv-grab');let down=false;
      const move=e=>{const b=ui.svg.getBoundingClientRect();mine();if(stage<2)go2(2);cut=clamp(Math.round(50+((e.clientX-b.left)*ui.w/b.width-l)/pw*50),50,100);paint();talk();};
      grab.addEventListener('pointerdown',e=>{down=true;grab.setPointerCapture(e.pointerId);move(e);});
      grab.addEventListener('pointermove',e=>{if(down)move(e);});
      for(const n of ['pointerup','pointercancel'])grab.addEventListener(n,()=>{down=false;});
    };
    const paint=()=>{const h=handed(cut),W=wrong(),k=crew(h),s=slips(cut),x=ui.X(cut),b=cheapest(),live=stage>1;
      for(let i=0;i<N;i++){const p=i<h,cls=`hc${p?' h':''}${W.has(i)?' w':''}`;
        if(ui.cases[i].getAttribute('class')!==cls){ui.cases[i].setAttribute('class',cls);ui.strip[i].setAttribute('class',cls);ui.ghost[i].setAttribute('class','hc'+(W.has(i)?' w':''));}
        if(ui.side[i]!==p){ui.side[i]=p;ui.cases[i].setAttribute('style',ui.at(p?ui.slotP(i):ui.slotA(i)));}}
      ui.svg.setAttribute('class',`ex-svg hv hv-s${stage}`);
      ui.zp.setAttribute('width',Math.max(0,x-ui.l));ui.za.setAttribute('x',x);ui.za.setAttribute('width',Math.max(0,ui.w-ui.l-x));
      ui.line.setAttribute('transform',`translate(${x} 0)`);
      const bx=ui.X(b);ui.best.setAttribute('transform',`translate(${bx} 0)`);ui.bt.setAttribute('x',clamp(bx,74,ui.w-100)-bx);
      ui.desks.forEach((d,i)=>d.setAttribute('class','hv-desk'+(i<k?' on':'')));
      ui.np.textContent=`${h} case${h===1?'':'s'}, ${k===0?'nobody':k===1?'1 person':k+' people'}`;
      ui.na.textContent=stage===0?'being tested':stage===1?'answers logged only':`${N-h} case${N-h===1?'':'s'}, ${s} wrong`;
      ui.svg.setAttribute('aria-label',live?`Cut-off at ${cut} out of 100: ${h} cases go to ${ppl(k)}, the agent keeps ${N-h} and gets ${s} of them wrong`:'All 100 cases go to 5 people');
      tIn.value=cut;$(el,'#hv-t-o').textContent=live?cut:stage?'at the top':'no cut-off';$(el,'#hv-c-o').textContent=cost===1?'1 handover':`${cost} handovers`;
      el.querySelectorAll('.hv-path button').forEach((q,i)=>{q.setAttribute('aria-pressed',String(i===stage));q.classList.toggle('done',i<stage);});};
    const label=()=>{btn.textContent=playing?'❚❚ Pause':stage===4&&!held?'▶ Play it again':'▶ Play the path';V.setAttribute('aria-live',playing?'off':'polite');};
    const stop=()=>{run++;playing=false;cancelAnimationFrame(raf);held=false;label();};
    const mine=()=>{const d=drift&&stage===4;stop();drift=d;};
    const go2=s=>{stage=s;drift=s===4;};
    // slide the line to a new place; resolves false when something else took over
    const slide=(to,ms,id)=>new Promise(ok=>{const from=cut,t0=performance.now();if(calm||from===to){cut=to;paint();return ok(id===run);}
      const f=t=>{if(id!==run)return ok(false);const u=clamp((t-t0)/ms,0,1),e=u<.5?2*u*u:1-2*(1-u)*(1-u);cut=u===1?to:Math.round((from+(to-from)*e)*4)/4;paint();if(stage>1)V.innerHTML=verdict();if(u<1)raf=requestAnimationFrame(f);else ok(true);};raf=requestAnimationFrame(f);});
    const wait=(ms,id)=>new Promise(ok=>setTimeout(()=>ok(id===run),ms));
    // move to one stop on the path, playing whatever happens there
    const visit=async(s,id)=>{
      if(s===4){stage=4;drift=false;const c=cheapest();if(cut!==c&&!await slide(c,600,id))return false;
        drift=true;held=true;paint();talk();if(!await wait(calm?0:2600,id))return false;
        held=false;S.dataset.t='';const ok=await slide(cheapest(),1800,id);if(ok){talk();}return ok;}
      stage=s;drift=false;held=false;talk();paint();
      const ok=await slide(s<2?100:s===2?92:cheapest(),1800,id);if(ok)talk();return ok;};
    const play=async()=>{stop();const id=run;playing=true;const from=stage===4?0:stage;label();
      for(let s=from;s<5;s++){if(!await visit(s,id))return;label();if(s<4&&!await wait(calm?2500:s<2?3200:4200,id))return;}
      playing=false;label();};
    btn.addEventListener('click',()=>{if(playing){stop();paint();talk();}else play();});
    el.addEventListener('click',e=>{const b=e.target.closest('button[data-s]');if(!b)return;stop();const id=run;visit(+b.dataset.s,id).then(ok=>{if(ok)label();});});
    tIn.addEventListener('input',()=>{const v=+tIn.value;mine();if(stage<2)go2(2);cut=v;paint();talk();label();});
    cIn.addEventListener('input',()=>{cost=+cIn.value;mine();if(stage<3)go2(3);const id=run;paint();slide(cheapest(),450,id).then(ok=>{if(ok){talk();label();}});});
    // play once by itself when it comes into view, unless the reader has asked for less motion
    if(!calm&&'IntersectionObserver' in window){const io=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){io.disconnect();if(run===0)play();}},{threshold:.6});setTimeout(()=>io.observe($(el,'.ex-viz')),400);}
    label();
    return ()=>{build();paint();talk();
      // hold the text boxes at their tallest, so the page doesn't jump while it plays
      const keep=[stage,cut,drift,held,V.innerHTML,S.innerHTML];let a=0,c=0;V.style.minHeight=S.style.minHeight='';
      for(const [s,t] of [[0,100],[1,100],[2,92],[3,71],[4,83]]){stage=s;cut=t;drift=s===4;S.dataset.t='';talk();a=Math.max(a,V.offsetHeight);c=Math.max(c,S.offsetHeight);}
      [stage,cut,drift,held]=keep;V.style.minHeight=a+'px';S.style.minHeight=c+'px';S.dataset.t='';talk();paint();};
  };

  const boxes=[];
  for(const el of document.querySelectorAll('.ex[data-ex]')){const f=make[el.dataset.ex];if(!f)continue;
    try{const draw=f(el);draw();boxes.push([el,draw]);}catch(e){el.textContent='';}}
  // redraw at the new width when the box changes size (phone rotation, window resize)
  if('ResizeObserver' in window){const seen=new WeakMap();
    const ro=new ResizeObserver(es=>{for(const e of es){const w=Math.round(e.contentRect.width),b=boxes.find(x=>x[0]===e.target);
      if(b&&seen.get(e.target)!==w){seen.set(e.target,w);try{b[1]();}catch(_){}}}});
    boxes.forEach(([el])=>ro.observe(el));}
})();
