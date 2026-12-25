/* Hubs de gèneres i d'instruments, amb el mateix codi: #/generes, #/generes/<gènere>, #/instruments, #/instruments/<instrument>.
   L'adreça vella #/generes/i-<instrument> passa a #/instruments/<instrument> (replaceState).
   Vocabulari = el de l'Explorador: tipus = o.genere (filtre t=<nom>), instrument = índex a D.instruments (filtre i=<n>).
   Època d'una obra = la del compositor (ETAPA_DE o c.e). La ràdio a mida no té l'òpera (scripts/radio-graella.py). */
(()=>{
  const slug=s=>net(s).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  /* epO (app.js): època pròpia de l'obra (Anònim) o la del compositor */
  const per=(l,f)=>{const m=new Map;for(const o of l){const k=f(o);if(k!=null&&k!=='')m.set(k,(m.get(k)||0)+1)}return [...m].sort((a,b)=>b[1]-a[1])};
  const obres=n=>n===1?t('1 obra'):milP(n)+' '+t('obres');
  const SENSE_RADIO=new Set(['Òpera']);
  /* Elements: {id, nom, tipus:'g'|'i', O (obres), ex (filtre de l'Explorador), md (filtre de la ràdio a mida)} */
  let EL=null;
  const elements=()=>EL??=[
    ...[...new Set(D.obres.map(o=>o.genere).filter(Boolean))].map(g=>({id:slug(g),nom:g,tipus:'g',O:D.obres.filter(o=>o.genere===g),ex:'t='+encodeURIComponent(g),md:SENSE_RADIO.has(g)?'':'gen='+encodeURIComponent(g)})),
    ...D.instruments.map((n,i)=>({id:'i-'+slug(n),nom:n,tipus:'i',O:D.obres.filter(o=>o.ins?.includes(i)),ex:'i='+i,md:'ins='+encodeURIComponent(n)}))
  ].filter(x=>x.O.length).map(x=>Object.assign(x,{esc:x.O.filter(o=>o.grav.length).length}));
  /* Barra apilada per època, en l'ordre cronològic */
  const barraEp=(O,gran)=>{const m=new Map(per(O,epO)),tn=O.length||1;
    return `<span class="gn-ep${gran?' gran':''}" role="img" aria-label="${ETAPES.filter(e=>m.get(e.id)).map(e=>`${t(e.nom)}: ${milP(m.get(e.id))}`).join(', ')}">${ETAPES.filter(e=>m.get(e.id)).map(e=>`<i class="e-${e.id}" style="flex:${m.get(e.id)}" title="${t(e.nom)}: ${obres(m.get(e.id))} (${Math.round(m.get(e.id)/tn*100)}${t(' %')})"></i>`).join('')}</span>`};
  const llegenda=()=>`<p class="gn-lleg" aria-hidden="true">${ETAPES.map(e=>`<span><i class="e-${e.id}"></i>${t(e.nom)}</span>`).join('')}</p>`;
  const barres=(l,href,nom,cl=()=>'')=>{const mx=Math.max(1,...l.map(x=>x[1]));return `<ul class="ep-bar">${l.map(([k,n])=>`<li class="${cl(k)}"><a href="${href(k)}"><span>${esc(nom(k))}</span><i><i style="width:${Math.max(1,n/mx*100)}%"></i></i><b>${milP(n)}</b></a></li>`).join('')}</ul>`};

  /* Adreça d'un element: gèneres a #/generes/<id>, instruments a #/instruments/<id sense «i-»> */
  const href=x=>x.tipus==='i'?'#/instruments/'+x.id.slice(2):'#/generes/'+x.id;
  const TIT={g:'Gèneres',i:'Instruments'};
  function hub(tp){
    const L=elements().filter(x=>x.tipus===tp).sort((a,b)=>b.O.length-a.O.length);
    const fitxa=x=>{const top=per(x.O,o=>o.c).slice(0,3).map(([c])=>comp(c)?.curt).filter(Boolean);
      return `<li><a href="${href(x)}"><h3>${esc(t(x.nom))}</h3><span class="gn-n"><b>${milP(x.O.length)}</b> ${t('obres')} · ${milP(x.esc)} ${t('escoltables')}</span>${barraEp(x.O)}<span class="gn-top">${top.map(esc).join(', ')}</span></a></li>`};
    const nO=new Set(L.flatMap(x=>x.O)).size;
    main.innerHTML=`<div class="gn"><h1>${t(TIT[tp])}</h1><p class="dades">${L.length} ${tp==='g'?t("tipus d'obra"):t('instruments')} · ${milP(nO)} ${t('obres')}</p>${llegenda()}
    <ul class="gn-graella">${L.map(fitxa).join('')}</ul></div>`;
    return t(TIT[tp]);
  }

  function pagina(id){
    const L=elements(), x=L.find(x=>x.id===id); if(!x) return noHiEs();
    const O=x.O, E=O.filter(o=>o.grav.length), g=x.tipus==='g';
    const nE=new Map(per(E,o=>o.c)), cs=per(O,o=>o.c).map(([c,n])=>({c:comp(c),n,s:nE.get(c)||0})).filter(y=>y.c).sort((a,b)=>b.s-a.s||b.n-a.n);
    const top=E.slice().sort((a,b)=>b.grav.length-a.grav.length||(a.any||9999)-(b.any||9999)).slice(0,20);
    const ep=new Map(per(O,epO)), lep=ETAPES.filter(e=>ep.get(e.id)).map(e=>[e.id,ep.get(e.id)]);
    /* L'altra dimensió: instruments d'un gènere, tipus d'un instrument */
    const alt=g?per(O.flatMap(o=>o.ins||[]).map(i=>({i})),y=>y.i):per(O,o=>o.genere);
    const MC=24, germans=L.filter(y=>y.tipus===x.tipus).sort((a,b)=>b.O.length-a.O.length);
    main.innerHTML=`<div class="ep gn-p"><p class="ep-sup"><a href="${g?'#/generes':'#/instruments'}">${t(g?'Gèneres':'Instruments')}</a></p><h1>${esc(t(x.nom))}</h1>
    <p class="dades">${obres(O.length)} · ${milP(E.length)} ${t('escoltables')} · ${milP(cs.filter(y=>!y.c.anonim).length)} ${t('compositors/es')}</p>
    <div class="ep-acc">${x.md&&E.length?`<a class="gn-mida" href="radio/#mida=1&${x.md}" data-mida ${x.tipus==='i'?'data-mida-ins':'data-mida-gen'}="${esc(x.nom)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg>${t('Ràdio a mida amb això')}</a>`:''}<a href="#/explorador/${x.ex}">${t("Obre-ho a l'Explorador")}</a></div>
    <div class="ep-dos"><section><h2>${t('Per època')}</h2>${barres(lep,k=>`#/explorador/${x.ex}&e=${k}`,k=>t(ETAPES.find(e=>e.id===k)?.nom||k),k=>'e-'+k)}</section>
    <section><h2>${t(g?'Per instrument':'Per tipus')}</h2>${alt.length?barres(alt.slice(0,12),k=>g?`#/explorador/${x.ex}&i=${k}`:`#/explorador/${x.ex}&t=${encodeURIComponent(k)}`,k=>t(g?D.instruments[k]:k)):'<p class="dades">'+t('Sense dades')+'</p>'}</section></div>
    <section><h2>${t('Compositors i compositores')} <span>${cs.filter(y=>!y.c.anonim).length}</span></h2><p class="ep-ord"><span class="ep-lleg">${t("Xifres: obres escoltables, de totes les de l'arxiu")}</span></p><ol class="ep-comp">${cs.slice(0,MC).map(({c,n,s})=>`<li><a href="#/compositor/${c.id}"><b>${esc(c.curt)}</b><small>${vida(c)}</small></a><span class="ep-n" title="${t('{0} obres escoltables de {1}',milP(s),milP(n))}">${milP(s)} <small>${t('de {0}',milP(n))}</small></span>${radioC(c)}</li>`).join('')}</ol>${cs.length>MC?`<p class="ep-mes"><a href="#/explorador/${x.ex}">${t("{0} compositors i compositores més a l'Explorador",cs.length-MC)}</a></p>`:''}</section>
    ${top.length?`<section><h2>${t('Les més enregistrades')}</h2><ol class="ep-top">${top.map(o=>`<li><a href="#/obra/${o.id}">${esc(o.titol)}</a><small>${[comp(o.c)?.curt,o.cat,anyO(o)].filter(Boolean).join(' · ')}</small><span>${versions(o.grav.length)}</span></li>`).join('')}</ol></section>`:''}
    <nav class="gn-germans" aria-label="${t(g?"Altres tipus d'obra":'Altres instruments')}"><h2>${t(g?"Altres tipus d'obra":'Altres instruments')}</h2><p>${germans.map(y=>y===x?`<b aria-current="page">${esc(t(y.nom))}</b>`:`<a href="${href(y)}">${esc(t(y.nom))}</a>`).join('')}</p></nav></div>`;
    return t(x.nom);
  }

  const H=(window.HUBS??={});
  H.generes=id=>{id=id&&decodeURIComponent(id);if(id&&id.startsWith('i-')){history.replaceState(null,'','#/instruments/'+id.slice(2));setTimeout(ruta);return t('Instruments')}return id?pagina(id):hub('g')};
  H.instruments=id=>id?pagina('i-'+decodeURIComponent(id)):hub('i');
})();
