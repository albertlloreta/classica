/* Hub d'èpoques (#/epoques): entrada a les set èpoques d'ETAPES, amb dades de D.obres */
HUBS.epoques=()=>{
  const X=ETAPES.map((e,i)=>{
    const O=D.obres.filter(o=>epO(o)===e.id), S=O.filter(o=>o.grav.length);
    const nE={};for(const o of S)nE[o.c]=(nE[o.c]||0)+1;
    const cs=new Set(O.map(o=>o.c)), top=Object.entries(nE).sort((a,b)=>b[1]-a[1]).slice(0,4).map(([c])=>comp(c)).filter(Boolean);
    return {e,i,o:O.length,s:S.length,c:cs.size,top};
  });
  const T=X.reduce((t,x)=>t+x.o,0), TS=X.reduce((t,x)=>t+x.s,0);
  const pc=n=>{const p=n/T*100;return (p&&p<1?'<1':Math.round(p))+t(' %')};
  const to=i=>`color-mix(in oklab,var(--tinta) ${Math.round(22+i*78/(X.length-1))}%,var(--fons2))`;
  const nomTit=x=>`${t(x.e.nom)}: ${milP(x.o)} ${t('obres')} (${pc(x.o)})`;
  const play='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg>';
  main.innerHTML=`<div class="he"><h1>${t('Èpoques')} <span>${X.length}</span></h1>
  <p class="dades">${milP(T)} ${t('obres')} · ${milP(TS)} ${t('escoltables')}</p>
  <section class="he-prop" aria-labelledby="he-prop-t"><h2 id="he-prop-t">${t('Obres per època')}</h2>
  <div class="he-barra" role="img" aria-label="${X.map(nomTit).join('; ')}">${X.map(x=>`<a href="#/etapa/${x.e.id}" style="flex-grow:${x.o};background:${to(x.i)}" title="${nomTit(x)}" tabindex="-1" aria-hidden="true"></a>`).join('')}</div>
  <ol class="he-lleg">${X.map(x=>`<li><i style="background:${to(x.i)}"></i><a href="#/etapa/${x.e.id}">${t(x.e.nom)}</a><span>${pc(x.o)}</span></li>`).join('')}</ol></section>
  <ol class="he-llista">${X.map(({e,i,o,s,c,top})=>`<li class="e-${e.id}">
    <a class="he-img" href="#/etapa/${e.id}" tabindex="-1" aria-hidden="true"><img src="img/epoques/${e.id}.webp?v=2" alt="" width="1600" height="560" loading="lazy" decoding="async" style="object-position:${EP_POS[e.id]||'50% 50%'}" onerror="this.remove()"></a>
    <div class="he-cos"><h2><a href="#/etapa/${e.id}">${t(e.nom)}</a></h2><p class="he-anys">${t(e.anys)}</p>
    <p class="he-txt">${t(e.text)}</p>
    <dl class="he-n"><div><dt>${t('Obres')}</dt><dd>${milP(o)}</dd></div><div><dt>${t('Escoltables')}</dt><dd>${milP(s)}</dd></div><div><dt>${t('Compositors/es')}</dt><dd>${milP(c)}</dd></div></dl>
    ${top.length?`<p class="he-comp">${top.map(k=>`<a href="#/compositor/${k.id}">${esc(k.curt)}</a>`).join(', ')}</p>`:''}
    ${s?`<button class="he-radio" data-ep="${e.id}">${play}<span>${t("Ràdio de l'època")}</span></button>`:''}</div></li>`).join('')}</ol></div>`;
  main.querySelector('.he-llista').onclick=ev=>{const b=ev.target.closest('[data-ep]');if(!b)return;const e=ETAPES.find(x=>x.id===b.dataset.ep);if(window.Radio?.epoca)Radio.epoca(e.id,t(e.nom))};
  return t('Èpoques');
};
