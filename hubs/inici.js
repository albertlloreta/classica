/* Portada (#/): directori de totes les entrades de la web. Cercador (mateix índex que la capçalera), ràdios,
   targetes dels hubs amb xifres de les dades i quatre entrades calculades (sense opinió). L'Explorador és a #/explorador. */
HUBS.inici=()=>{
  const play='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg>';
  const persones=D.compositors.filter(c=>!c.anonim), ara=new Date().getFullYear();
  const nTerr=new Set(persones.map(c=>c.t).filter(t=>t!=null)).size, nGen=new Set(D.obres.map(o=>o.genere).filter(Boolean)).size;
  const T=[
    ['#/compositors','Compositors',persones.length,"De l'edat mitjana fins avui, per època i territori"],
    ['#/epoques','Èpoques',ETAPES.length,"De l'edat mitjana als segles XX i XXI"],
    ['#/territoris','Territoris',nTerr,'On va néixer cada compositor'],
    ['#/generes','Gèneres i instruments',nGen,"Per tipus d'obra i per instrument"],
    ['#/interprets','Intèrprets',Object.keys(I).length,'Solistes, directors, conjunts i orquestres'],
    ['#/versions','Versions',GK.length,"Tots els enregistraments, amb els Diapason d'Or"],
    ...(D.reculls?.length?[['#/reculls','Reculls',D.reculls.length,"Cançoners i còdexs d'obres anònimes"]]:[]),
    ['#/cronologia/compositors','Cronologia',D.obres.filter(o=>o.any).length,'Compositors i obres en el temps'],
    ['#/explorador','Explorador',D.obres.length,'Època → compositor → obra → versió, en columnes']];
  /* Pots començar per aquí: dades, no opinió */
  const G2=GK.filter(g=>g.o&&!g.reed), maxP=(l,f)=>l.reduce((m,x)=>!m||f(x)>f(m)?x:m,null);
  const oMes=maxP(D.obres,o=>o.grav.length), gDor=maxP(G2.filter(g=>g.dor&&g.any),g=>g.any*100+(+(g.dor.slice(5,7))||0)), gNova=maxP(G2.filter(g=>g.any&&g.any<=ara),g=>g.any);
  const ambEsc=persones.filter(c=>D.obres.filter(o=>o.c===c.id&&o.grav.length).length>=3), cAt=ambEsc[Math.floor(Math.random()*ambEsc.length)];
  const tocaG=g=>g?`<button class="toca" data-g="#${g.k}" aria-label="Escolta ${esc(g.o.titol)}, ${esc(principal(g))}">${icona(PLAY)}</button>`:'';
  const ent=(et,cos,btn)=>`<li><div><p class="in-et">${et}</p>${cos}</div>${btn||''}</li>`;
  const obraL=(o,sub)=>`<a href="#/obra/${o.id}">${esc(o.titol)}</a><small>${esc(sub)}</small>`;
  const E=[
    oMes&&ent("L'obra amb més versions",obraL(oMes,[autorO(oMes),versions(oMes.grav.length)].join(' · ')),tocaG(oMes.grav.find(g=>!g.reed)||oMes.grav[0])),
    gDor&&ent("L'últim Diapason d'Or, per any del disc",obraL(gDor.o,[autorO(gDor.o),principal(gDor),gDor.any].join(' · ')),tocaG(gDor)),
    cAt&&ent('Un compositor a l\'atzar',`<a href="#/compositor/${cAt.id}">${esc(cAt.nom)}</a><small>${[vida(cAt),cAt.lloc].filter(Boolean).map(esc).join(' · ')}</small>`,radioC(cAt)),
    gNova&&ent('La versió més recent',obraL(gNova.o,[autorO(gNova.o),principal(gNova),gNova.any].join(' · ')),tocaG(gNova))].filter(Boolean);
  main.innerHTML=`<div class="in">
  <h1>Arxiu sonor de la música clàssica</h1>
  <div class="in-cerca" role="search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></svg><input id="in-q" type="search" placeholder="Cerca compositor, obra o intèrpret" aria-label="Cerca a l'arxiu" autocomplete="off"><div class="in-res" id="in-res" hidden></div></div>
  <section class="in-esc" aria-labelledby="in-esc-t"><h2 id="in-esc-t">Escolta</h2><div class="in-bot"><button class="in-radio" data-r247>${play}<span>Ràdio</span></button><a class="in-mida" href="radio/#mida=1" data-mida aria-haspopup="dialog">A mida</a></div></section>
  <section aria-labelledby="in-exp-t"><h2 id="in-exp-t">Explora</h2><ul class="in-targ">${T.map(([h,n,x,d])=>`<li><a href="${h}"><span class="in-n">${n}</span><b>${milP(x)}</b><span class="in-d">${d}</span></a></li>`).join('')}</ul></section>
  ${E.length?`<section aria-labelledby="in-com-t"><h2 id="in-com-t">Pots començar per aquí</h2><ul class="in-ent">${E.join('')}</ul></section>`:''}
  </div>`;
  /* Cercador: el mateix índex i el mateix criteri que el de la capçalera */
  const q=main.querySelector('#in-q'),r=main.querySelector('#in-res');
  q.oninput=()=>{const w=net(q.value).split(/\s+/).filter(Boolean);if(!w.length){r.hidden=true;return}
    const l=index.filter(x=>w.every(z=>x.t.includes(z))).slice(0,12);
    r.innerHTML=l.map(x=>`<a href="${x.h}">${x.n}<small>${x.s}</small></a>`).join('')||'<p>No hi ha cap resultat. Prova amb un cognom o el número de catàleg.</p>';r.hidden=false};
  q.onkeydown=e=>{const a=r.querySelector('a');if(e.key==='Enter'&&a)location.hash=a.getAttribute('href');if(e.key==='Escape'){q.value='';r.hidden=true}if(e.key==='ArrowDown'&&a&&!r.hidden){e.preventDefault();a.focus()}};
  r.onkeydown=e=>{const a=document.activeElement;if(e.key==='ArrowDown'){e.preventDefault();a.nextElementSibling?.focus()}if(e.key==='ArrowUp'){e.preventDefault();(a.previousElementSibling||q).focus()}if(e.key==='Escape'){r.hidden=true;q.focus()}};
  main.querySelector('.in').addEventListener('pointerdown',e=>{if(!e.target.closest('.in-cerca'))r.hidden=true});
  return 'Cecília · Arxiu sonor de la música clàssica';
};
