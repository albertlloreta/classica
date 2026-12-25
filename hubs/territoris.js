/* Hub de territoris (#/territoris i #/territoris/<id>): territori de naixement del compositor (c.t, índex de D.territoris),
   el mateix criteri que la Cronologia (mapa.js) i el filtre «tr» de l'Explorador (arxiu.js). Tot surt de D.compositors i D.obres. */
(()=>{
  const slug=n=>net(n).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  /* «Ràdio de …»: preposició i article de cada nom */
  const DE={0:'dels Països Catalans',6:'dels Països Baixos i Bèlgica',7:'de les Illes Britàniques',8:'dels països nòrdics i bàltics',10:"del centre i sud-est d'Europa"};
  const de=k=>DE[k]||(/^[aeiouàèéíòóúAEIOUÀÈÉÍÒÓÚ]/.test(D.territoris[k])?"d'":'de ')+D.territoris[k];
  const play='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg>';
  /* Mateixa gamma que el hub d'èpoques: de clar (Edat mitjana) a fosc (segles XX i XXI) */
  const to=i=>`color-mix(in oklab,var(--tinta) ${Math.round(22+i*78/(ETAPES.length-1))}%,var(--fons2))`;
  const pc=(n,T)=>{const p=n/T*100;return (p&&p<1?'<1':Math.round(p))+t(' %')};
  let X=null;
  const dades=()=>X??=D.territoris.map((nom,k)=>{
    const C=D.compositors.filter(c=>c.t===k), ids=new Set(C.map(c=>c.id)), O=D.obres.filter(o=>ids.has(o.c)), S=O.filter(o=>o.grav.length);
    const nO={},nS={};for(const o of O)nO[o.c]=(nO[o.c]||0)+1;for(const o of S)nS[o.c]=(nS[o.c]||0)+1;
    const ep=ETAPES.map(e=>O.filter(o=>epO(o)===e.id).length);
    const cs=C.map(c=>({c,n:nO[c.id]||0,s:nS[c.id]||0}));
    const top=cs.slice().sort((a,b)=>b.s-a.s||b.n-a.n||a.c.neix-b.c.neix).slice(0,4).map(x=>x.c);
    return {k,nom,id:slug(nom),C,O,S,cs,ep,top};
  });
  const barraEp=(x,cls)=>{const T=x.O.length;if(!T)return '';const seg=ETAPES.map((e,i)=>[e,i,x.ep[i]]).filter(s=>s[2]);
    return `<div class="${cls}" role="img" aria-label="${t('Obres per època')}: ${seg.map(([e,,n])=>`${t(e.nom)}, ${milP(n)} (${pc(n,T)})`).join('; ')}">${seg.map(([e,i,n])=>`<i style="flex-grow:${n};background:${to(i)}" title="${t(e.nom)}: ${milP(n)} ${t('obres')} (${pc(n,T)})"></i>`).join('')}</div>`};
  const llegenda=()=>`<ol class="ht-lleg" aria-hidden="true">${ETAPES.map((e,i)=>`<li><i style="background:${to(i)}"></i>${t(e.nom)}</li>`).join('')}</ol>`;
  const llegeix=(k,def,ok)=>{try{const v=localStorage[k];return ok.includes(v)?v:def}catch{return def}};
  const desa=(k,v)=>{try{localStorage[k]=v}catch{}};

  function hub(){
    const L=dades().filter(x=>x.C.length), tot=f=>L.reduce((t,x)=>t+f(x),0);
    const ord=llegeix('trOrd','n',['n','az']);
    const targeta=x=>`<li><h2><a href="#/territoris/${x.id}">${esc(t(x.nom))}</a></h2>
      <dl class="ht-n"><div><dt>${t('Compositors/es')}</dt><dd>${milP(x.C.length)}</dd></div><div><dt>${t('Obres')}</dt><dd>${milP(x.O.length)}</dd></div><div><dt>${t('Escoltables')}</dt><dd>${milP(x.S.length)}</dd></div></dl>
      ${barraEp(x,'ht-ep')}
      ${x.top.length?`<p class="ht-comp">${x.top.map(c=>`<a href="#/compositor/${c.id}">${esc(c.curt)}</a>`).join(', ')}</p>`:''}</li>`;
    const llista=o=>L.slice().sort(o==='az'?(a,b)=>t(a.nom).localeCompare(t(b.nom),LOC):(a,b)=>b.C.length-a.C.length||b.O.length-a.O.length).map(targeta).join('');
    main.innerHTML=`<div class="ht"><h1>${t('Territoris')} <span>${L.length}</span></h1>
    <p class="dades">${milP(tot(x=>x.C.length))} ${t('compositors/es')} · ${milP(tot(x=>x.O.length))} ${t('obres')} · ${milP(tot(x=>x.S.length))} ${t('escoltables')}</p>
    <p class="ht-nota">${t("Territori de naixement, amb les fronteres d'avui.")}</p>
    <div class="ht-eines"><p class="ep-ord" role="group" aria-label="${t('Ordre')}">${t('Ordena per')} <button data-ord="n" aria-pressed="${ord==='n'}">${t('nombre de compositors/es')}</button><button data-ord="az" aria-pressed="${ord==='az'}">${t('nom')}</button></p>${llegenda()}</div>
    <ol class="ht-llista">${llista(ord)}</ol></div>`;
    main.querySelector('.ep-ord').onclick=ev=>{const b=ev.target.closest('[data-ord]');if(!b)return;desa('trOrd',b.dataset.ord);main.querySelectorAll('[data-ord]').forEach(z=>z.setAttribute('aria-pressed',z===b));main.querySelector('.ht-llista').innerHTML=llista(b.dataset.ord)};
    return t('Territoris');
  }

  function pagina(id){
    const T=dades(), x=T.find(t=>t.id===id||String(t.k)===id); if(!x||!x.C.length) return noHiEs();
    const V=T.filter(t=>t.C.length), i=V.indexOf(x), k=x.k;
    const ord=llegeix('trCOrd','esc',['esc','any']);
    const llista=o=>x.cs.slice().sort(o==='any'?(a,b)=>a.c.neix-b.c.neix:(a,b)=>b.s-a.s||b.n-a.n||a.c.neix-b.c.neix).map(({c,n,s})=>`<li><a href="#/compositor/${c.id}"><b>${esc(c.curt)}</b><small>${vida(c)}${c.lloc?', '+esc(c.lloc):''}</small></a><span class="ep-n" title="${t('{0} obres escoltables de {1}',milP(s),milP(n))}">${milP(s)} <small>${t('de {0}',milP(n))}</small></span>${radioC(c)}</li>`).join('');
    const top=x.S.slice().sort((a,b)=>b.grav.length-a.grav.length||(a.any||9999)-(b.any||9999)).slice(0,20);
    const per=(l,f)=>{const m=new Map;for(const o of l){const v=f(o);if(v!=null&&v!=='')m.set(v,(m.get(v)||0)+1)}return [...m].sort((a,b)=>b[1]-a[1])};
    const barres=(l,href,nom,col,mx=l.reduce((m,v)=>Math.max(m,v[1]),0)||1)=>`<ul class="ep-bar">${l.map(([v,n])=>`<li><a href="${href(v)}"><span>${esc(nom(v))}</span><i><i style="width:${n?Math.max(1,n/mx*100):0}%${col?';background:'+col(v):''}"></i></i><b>${milP(n)}</b></a></li>`).join('')}</ul>`;
    const ep=ETAPES.map((e,j)=>[e.id,x.ep[j]]).filter(v=>v[1]), tip=per(x.O,o=>o.genere), MT=12;
    /* Ràdio: la pàgina de la ràdio a mida accepta una llista de compositors (c=) o els Països Catalans (pc=1) */
    const ambEsc=x.cs.filter(v=>v.s).map(v=>v.c.id), radio=!ambEsc.length?'':k===0?'radio/#mida=1&pc=1':'radio/#mida=1&c='+ambEsc.join(',');
    main.innerHTML=`<div class="ep ht-p"><p class="ep-sup"><a href="#/territoris">${t('Territoris')}</a></p><h1>${esc(t(x.nom))}</h1>
    <p class="dades">${milP(x.C.length)} ${t('compositors/es')} · ${milP(x.O.length)} ${t('obres')} · ${milP(x.S.length)} ${t('escoltables')}</p>
    ${barraEp(x,'ht-ep ht-ep-g')}${llegenda()}
    <div class="ep-acc">${radio?`<a class="ht-radio" href="${radio}" data-rt="${k}" data-rn="${esc(t(x.nom))}">${play}<span>${LANG==='en'?t('Ràdio de {0}',t(x.nom)):'Ràdio '+de(k)}</span></a>`:''}<a href="#/explorador/tr=${k}">${t("Obre'l a l'Explorador")}</a><a href="#/cronologia/compositors/tr-${k}">${t("Situa'l a la Cronologia")}</a></div>
    <section><h2>${t('Compositors i compositores')} <span>${x.cs.length}</span></h2><p class="ep-ord" role="group" aria-label="${t('Ordre')}">${t('Ordena per')} <button data-ord="esc" aria-pressed="${ord==='esc'}">${t('obres escoltables')}</button><button data-ord="any" aria-pressed="${ord==='any'}">${t('any de naixement')}</button><span class="ep-lleg">${t("Xifres: obres escoltables, de totes les de l'arxiu")}</span></p><ol class="ep-comp">${llista(ord)}</ol></section>
    ${top.length?`<section><h2>${t('Les més enregistrades')}</h2><ol class="ep-top">${top.map(o=>`<li><a href="#/obra/${o.id}">${esc(o.titol)}</a><small>${[comp(o.c)?.curt,o.cat,anyO(o)].filter(Boolean).map(esc).join(' · ')}</small><span>${versions(o.grav.length)}</span></li>`).join('')}</ol></section>`:''}
    <div class="ep-dos"><section><h2>${t('Per època')}</h2>${barres(ep,e=>`#/explorador/e=${e}&tr=${k}`,e=>t(ETAPES.find(z=>z.id===e).nom),e=>to(ETAPES.findIndex(z=>z.id===e)))}</section>
    <section><h2>${t('Per tipus')}</h2>${barres(tip.slice(0,MT),v=>`#/explorador/tr=${k}&t=${encodeURIComponent(v)}`,v=>t(v))}${tip.length>MT?`<p class="ep-mes"><a href="#/explorador/tr=${k}">${t("{0} tipus més a l'Explorador",tip.length-MT)}</a></p>`:''}</section></div>
    <nav class="veines">${i>0?`<a href="#/territoris/${V[i-1].id}">${t('Abans:')} ${esc(t(V[i-1].nom))}</a>`:'<span></span>'}${V[i+1]?`<a href="#/territoris/${V[i+1].id}">${t('Després:')} ${esc(t(V[i+1].nom))}</a>`:''}</nav></div>`;
    main.querySelector('.ep-ord').onclick=ev=>{const b=ev.target.closest('[data-ord]');if(!b)return;desa('trCOrd',b.dataset.ord);main.querySelectorAll('[data-ord]').forEach(z=>z.setAttribute('aria-pressed',z===b));main.querySelector('.ep-comp').innerHTML=llista(b.dataset.ord)};
    return t(x.nom);
  }

  HUBS.territoris=id=>id?pagina(decodeURIComponent(id)):hub();
})();
