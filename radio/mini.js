/* Ràdio dins de la web: la franja de dalt, el panell «A mida» i la barra de baix (#rep-r), fora de #main perquè la navegació no la toqui.
   Dos modes que s'exclouen: «r247» (nucli.js, mateix rellotge que /radio/) i «mida» (mida-nucli.js, sorteig al navegador).
   Fa servir l'API de YouTube que carrega app.js; quan sona, el reproductor de la web s'atura (i a l'inrevés, via cedeix). */
window.Radio=(()=>{
  const G=Graella(RADIO),M=MidaNucli(RADIO),q=s=>document.querySelector(s);
  const PLAY='M7 4.5v15l13-7.5z',STOP='M6 6h12v12H6z';
  const mmss=s=>{s=Math.max(0,Math.round(s));const h=Math.floor(s/3600),m=Math.floor(s/60)%60;return (h?h+':'+String(m).padStart(2,'0'):m)+':'+String(s%60).padStart(2,'0')};
  const MS=LANG==='en'?['January','February','March','April','May','June','July','August','September','October','November','December']:['gener','febrer','març','abril','maig','juny','juliol','agost','setembre','octubre','novembre','desembre'];
  const dorT=d=>!d?'':d[0]==='A'?`Diapason d'Or de l'Année ${d.slice(1)}`:`Diapason d'Or · ${MS[+d.slice(5,7)-1]||''} ${d.slice(0,4)}`;
  let FONT=null; // font de les obres en mode «mida»: null = la tria (M.propera); si no, una funció (ràdio d'un intèrpret)
  let etq='',mode='r247',e=null,k=0,on=false,ytr=null,llest=false,tEsp=0,rellotge=0;const falla=new Set;
  const MIDA=()=>mode==='mida';
  const avis=t=>{q('#rr-avis').textContent=t};
  const alcada=()=>typeof mida==='function'&&mida();
  M.recupera(); // la tria desada torna, però no sona sola

  function pinta(){
    const c=e.c,o=e.o,g=e.g;
    q('#rep-r').classList.toggle('rr-mida',MIDA());q('.rr-et').textContent=MIDA()?etq||t('Ràdio a mida'):t('Ràdio');
    q('#rr-obra').textContent=t(c.curt||c.nom)+': '+o.titol;q('#rr-obra').href='#/obra/'+o.id;
    q('#rr-int').textContent=[g.interp.map(p=>p[0]).join(', '),g.segell,g.any].filter(Boolean).join(' · ');
    q('#rr-dor').textContent=dorT(g.dor);
    if(on&&'mediaSession' in navigator)navigator.mediaSession.metadata=new MediaMetadata({title:o.titol,artist:t(c.nom),album:t('Ràdio de Cecília')});
    pintaMov();
  }
  function pintaMov(){
    const m=k>=0?G.nomMov(e,k):'',P=e.P,mv=m&&m!==e.o.titol?m:P.length>1&&k>=0?t('Part {0} de {1}',k+1,P.length):'';
    q('#rr-mov').textContent=mv;
    const tx=[t(e.c.curt||e.c.nom),e.o.titol,mv].filter(Boolean).join(' · ');q('#tr-txt').textContent=tx;q('#tr-txt').title=t('Ara sona: {0}',tx);
    q('#tira-r').classList.add('viu');
  }
  function boto(){
    q('#tr-i').setAttribute('d',on&&!MIDA()?STOP:PLAY);q('#rr-i').setAttribute('d',on?STOP:PLAY);
    q('#tr-play').setAttribute('aria-label',on&&!MIDA()?t('Atura la ràdio: emissió contínua, la mateixa per a tothom'):t('Escolta la ràdio: emissió contínua, la mateixa per a tothom'));
    q('#tira-r').classList.toggle('on',on&&!MIDA());q('#tira-r').classList.toggle('mida-on',on&&MIDA());
    q('#rr-play').setAttribute('aria-label',on?t('Atura la ràdio'):t('Escolta la ràdio'));
  }
  /* Temps: a la 24/7 el rellotge; a mida, el que porta sonant l'obra */
  function temps(){
    if(!e)return;let fet,tot;
    if(MIDA()){tot=e.tot;fet=e.P.slice(0,Math.max(0,k)).reduce((t,p)=>t+p[1],0)+(llest?ytr.getCurrentTime?.()||0:0);fet=Math.min(tot,fet)}
    else{tot=e.fi-e.inici;fet=Math.min(tot,Math.max(0,G.ara()-e.inici))}
    q('#rr-fet').style.width=(100*fet/tot).toFixed(2)+'%';q('#rr-fa').textContent=mmss(fet);q('#rr-q').textContent=t('queden {0}',mmss(tot-fet));
  }

  /* 24/7: el mateix criteri que /radio/ (el rellotge mana) */
  function sintonitza(){
    const x=G.emissio(G.ara());
    if(!x){G.assegura(G.ara()).then(sintonitza,()=>{avis(t("No s'ha pogut carregar la graella. Tornem a provar-ho."));tEsp=setTimeout(sintonitza,5000)});return}
    if(!e||x.i!==e.i||x.inici!==e.inici){e=x;pinta()}
    const p=G.pista(e,G.ara());toca(p.k,p.off);
  }
  function espera(){ytr?.stopVideo();clearTimeout(tEsp);tEsp=setTimeout(()=>on&&!MIDA()&&sintonitza(),Math.max(300,(e.fi-G.ara())*1000+300))}
  function toca(kk,off){
    clearTimeout(tEsp);if(!on)return;const P=e.P;
    if(kk<0){k=-1;pintaMov();return espera()}
    if(MIDA()&&P.some(p=>falla.has(p[0]))){avis(t('Aquesta obra no es pot reproduir sencera aquí. Passem a una altra.'));return novaObra()} // a mida, mai una obra a mitges
    while(kk<P.length&&falla.has(P[kk][0])){kk++;off=0}
    if(kk>=P.length){
      if(MIDA()){avis(t('Aquesta obra no es pot reproduir aquí. Passem a una altra.'));return novaObra()}
      avis(t('Aquesta obra no es pot reproduir aquí. La ràdio continua a les {0}.',new Date(e.fi*1000-G.desfase()).toLocaleTimeString(LOC,{hour:'2-digit',minute:'2-digit'})));k=P.length-1;return espera()}
    k=kk;pintaMov();if(llest)ytr.loadVideoById({videoId:P[k][0],startSeconds:off});
  }
  function seguent(){
    if(MIDA())return k+1<e.P.length?toca(k+1,0):novaObra();
    const t=G.ara();if(t>=e.fi-1)return sintonitza();
    const p=G.pista(e,t);
    if(p.k<0)return toca(-1,0);
    if(p.k>k)return toca(p.k,p.off);
    if(k+1<e.P.length)return toca(k+1,0);
    toca(-1,0);
  }
  async function creaYT(){
    if(ytr)return;carregaAPI();await API;if(ytr)return;
    ytr=new YT.Player('yt-r',{host:'https://www.youtube-nocookie.com',width:200,height:200,playerVars:{autoplay:0,controls:0,disablekb:1,playsinline:1,rel:0,origin:location.origin},
      events:{onReady(){llest=true;if(on&&e)MIDA()?toca(k,0):sintonitza()},
        onStateChange(ev){if(!on)return;if(ev.data===1)avis('');else if(ev.data===0)seguent()},
        onError(){if(!on||!e)return;falla.add(e.P[k][0]);avis(t('Aquesta part no es pot reproduir aquí. Passem a la següent.'));seguent()}}});
  }
  /* Cada segon, mentre la barra és oberta */
  function batec(){
    if(MIDA())return temps();
    G.precarrega();if(!e)return;
    if(!on&&G.ara()>=e.fi){const x=G.emissio(G.ara());if(x){e=x;k=G.pista(e,G.ara()).k;pinta()}}
    else if(!on){const kk=G.pista(e,G.ara()).k;if(kk!==k){k=kk;pintaMov()}}
    if(on&&llest&&ytr.getPlayerState?.()===1){const p=G.pista(e,G.ara());if(p.k===k&&Math.abs(ytr.getCurrentTime()-p.off)>15)ytr.seekTo(p.off,true)}
    temps();
  }

  /* Obre la barra i fa callar el reproductor de la web */
  function obreBarra(){
    on=true;boto();avis('');
    try{au.pause();if(ytLlest)yt.pauseVideo()}catch(_){}
    document.body.classList.add('r-on');q('#rep-r').hidden=false;alcada();
    if(!rellotge)rellotge=setInterval(batec,1000);
  }
  async function posa(){ // 24/7
    if(MIDA()){mode='r247';e=null;k=0;ytr?.stopVideo()}
    obreBarra();
    try{await G.carrega()}catch(err){console.error(err);avis(t("No s'ha pogut sintonitzar la ràdio. Torna-ho a provar d'aquí a una estona."));on=false;boto();return}
    if(!on||MIDA())return;
    if(!e){e=G.emissio(G.ara());if(e){k=G.pista(e,G.ara()).k;pinta();temps()}}
    alcada();
    if(llest)sintonitza();else creaYT();
  }
  /* A mida: sorteja una obra i la toca des del principi */
  async function novaObra(){
    clearTimeout(tEsp);const x=await (FONT?FONT():M.propera()).catch(err=>{console.error(err);return null});
    if(!MIDA())return;
    if(!x){para();avis(M.llest()&&!M.tria().length?t('Cap obra amb aquesta tria.'):t("No s'ha pogut carregar la propera obra."));return}
    e=x;k=0;pinta();temps();alcada();
    if(on){if(llest)toca(0,0);else creaYT()}
  }
  function posaMida(){mode='mida';ytr?.stopVideo();obreBarra();boto();q('#rr-obra').textContent=t('Triant la primera obra…');q('#rr-mov').textContent=q('#rr-int').textContent=q('#rr-dor').textContent='';q('.rr-et').textContent=etq||t('Ràdio a mida');q('#rep-r').classList.add('rr-mida');return novaObra()}
  /* Reprèn on era (a mida) */
  function repren(){if(!e)return posaMida();obreBarra();if(llest&&ytr.getPlayerState?.()===2)ytr.playVideo();else toca(k,0)}
  function para(){on=false;clearTimeout(tEsp);if(MIDA())ytr?.pauseVideo?.();else ytr?.stopVideo();boto()}
  /* Tanca la barra; si a la web hi havia una obra, el seu reproductor torna a veure's */
  function tanca(){para();clearInterval(rellotge);rellotge=0;q('#rep-r').hidden=true;document.body.classList.remove('r-on');alcada()}

  /* Panell «A mida»: capa a sobre de la pàgina; es tanca amb Esc, ×, o clicant fora */
  /* pre: panell obert des d'una pàgina d'època, amb l'època ja triada; la tria no es desa fins a «Escolta» (prov = la tria d'abans, per tornar-hi si es tanca) */
  let capa=null,torna=null,lligat=false,prov=null;
  async function obrePanell(pre){
    torna=document.activeElement;
    if(typeof pre==='string'&&pre)pre={ep:pre};
    if(pre&&typeof pre==='object'&&(pre.ep||pre.gen||pre.ins)){if(prov==null)prov=M.cadena();const F=M.F;for(const k of ['ep','c','ins','gen','tr'])F[k].clear();F.nomes=F.pc=F.dona=F.dor=false;for(const k of ['ep','gen','ins'])if(pre[k])F[k].add(pre[k])}
    if(!capa){
      capa=document.createElement('div');capa.id='md-capa';capa.hidden=true;
      capa.innerHTML=`<div class="md-caixa" role="dialog" aria-modal="true" aria-labelledby="md-tit"><div class="md-cap"><h2 id="md-tit">${t('Ràdio a mida')}</h2><button class="md-x" aria-label="${t('Tanca')}">×</button></div><p class="md-que">${t('Tria èpoques, compositors i compositores, instruments o gèneres. La ràdio sorteja obres senceres i no repeteix les dels últims 14 dies.')}</p><div class="mida" id="mida"></div></div>`;
      document.body.append(capa);
      capa.addEventListener('click',ev=>{if(ev.target===capa||ev.target.closest('.md-x'))tancaPanell()});
      capa.addEventListener('keydown',ev=>{if(ev.key==='Escape'){ev.stopPropagation();tancaPanell()}
        else if(ev.key==='Tab'){const f=[...capa.querySelectorAll('button:not(:disabled),input,select')],a=f[0],z=f.at(-1);if(ev.shiftKey&&document.activeElement===a){ev.preventDefault();z.focus()}else if(!ev.shiftKey&&document.activeElement===z){ev.preventDefault();a.focus()}}});
    }
    capa.hidden=false;document.body.classList.add('md-obert');capa.querySelector('.md-x').focus();
    const el=capa.querySelector('#mida');
    if(!M.llest()){el.innerHTML=`<p class="md-t">${t('Carregant el catàleg…')}</p>`;try{await M.carrega()}catch(err){console.error(err);el.innerHTML=`<p class="md-t">${t("No s'ha pogut carregar el catàleg.")}</p>`;return}}
    M.pinta(el);if(!lligat){lligat=true;M.lliga(el,{canvi(){if(prov==null)M.desa()},escolta(){if(prov!=null){prov=null;M.desa()}FONT=null;etq='';tancaPanell();posaMida()}})}
  }
  /* Ràdio d'un compositor: la ràdio a mida amb la tria c=<id> i prou (no es desa com a tria) */
  function deEpoca(id,nom){const F=M.F;for(const k of ['ep','c','ins','gen','tr'])F[k].clear();F.nomes=F.pc=F.dona=F.dor=false;F.ep.add(id);FONT=null;etq=t('Ràdio')+' · '+t(nom);posaMida()}
  /* Territori de naixement (k = índex de D.territoris; 0 = Països Catalans, amb el seu propi filtre) */
  function deTerritori(k,nom){const F=M.F;for(const x of ['ep','c','ins','gen','tr'])F[x].clear();F.nomes=F.pc=F.dona=F.dor=false;k=+k;if(k===0)F.pc=true;else if(typeof D!=='undefined'&&D.territoris?.[k])F.tr.add(D.territoris[k]);FONT=null;etq=t('Ràdio')+' · '+t(nom);posaMida()}
  function deCompositor(id,nom){const F=M.F;for(const k of ['ep','c','ins','gen','tr'])F[k].clear();F.nomes=F.pc=F.dona=F.dor=false;F.c.add(id);FONT=null;etq=t('Ràdio')+' · '+t(nom);posaMida()}
  /* Ràdio d'un intèrpret: versions seves a l'atzar (índex de la web, D/I), amb les pistes del detall del compositor (dades/c/).
     No repeteix versió a la sessió ni en 14 dies (mateix registre que la ràdio a mida, clau g:<id>); quan s'acaben, torna a començar. Només YouTube. */
  const vistG=new Set;let ultimO=null,seqI=0;
  const recentsG=()=>{try{const lim=Date.now()-14*864e5;return new Set(JSON.parse(localStorage.radioMida||'[]').filter(x=>x[1]>lim).map(x=>x[0]))}catch{return new Set}};
  const marcaG=k=>{try{const l=JSON.parse(localStorage.radioMida||'[]').filter(x=>x[0]!==k);l.push([k,Date.now()]);localStorage.radioMida=JSON.stringify(l.slice(-600))}catch{}};
  const fontGrav=llista=>async()=>{
    const p={grav:llista()||[]};if(!p.grav.length)return null;const yt=g=>g.font!=='ia',K=g=>'g:'+g.id;
    for(let i=0;i<30;i++){
      const r=recentsG();let c=p.grav.filter(g=>yt(g)&&!vistG.has(g)&&!r.has(K(g)));
      if(!c.length)c=p.grav.filter(g=>yt(g)&&!vistG.has(g));
      if(!c.length){for(const g of p.grav)vistG.delete(g);c=p.grav.filter(yt)}
      if(!c.length)return null;
      const c2=c.filter(g=>g.o!==ultimO);if(c2.length)c=c2;
      const g=c[Math.floor(Math.random()*c.length)];
      await detall(g.o.c);vistG.add(g);
      if(g.font!=='yt'||!g.pistes?.length)continue;
      marcaG(K(g));ultimO=g.o;const o=g.o,cc=comp(o.c);
      const P=g.pistes.map(x=>[x.v,x.s||0,!g.propi&&x.m>=0?x.m:null,g.propi?x.t||'':'']);
      return {i:'i:'+(seqI++),o:{id:o.id,titol:o.titol,movs:o.movs},g:{interp:g.interp.map(x=>[x.nom,x.rol]),segell:g.segell,any:g.any,dor:g.dor},c:{curt:cc.anonim?o.recull?.nom||cc.curt:cc.curt,nom:cc.nom},P,inici:0,fi:0,tot:P.reduce((t,x)=>t+x[1],0)}}
    return null};
  const fontInterp=pid=>fontGrav(()=>I[pid]?.grav);
  function deInterpret(id,nom){FONT=fontInterp(id);etq=t('Ràdio')+' · '+nom;posaMida()}
  /* Ràdio d'un recull (format nou, obres d'Anònim amb o.recull): mateixa mecànica que la de l'intèrpret */
  function deRecull(id,nom){FONT=fontGrav(()=>D.obres.filter(o=>o.recull?.id===id).flatMap(o=>o.grav));etq=t('Ràdio')+' · '+nom;posaMida()}
  function tancaPanell(){if(!capa||capa.hidden)return;if(prov!=null){M.llegeix(new URLSearchParams(prov));prov=null}capa.hidden=true;document.body.classList.remove('md-obert');torna?.focus?.()}

  q('#tr-play').onclick=()=>on&&!MIDA()?para():posa();
  q('#rr-play').onclick=()=>on?para():MIDA()?repren():posa();
  /* X: tanca-ho tot (ràdio i obra de la web, via tancaRep d'app.js) */
  {const x=q('#rr-tanca');x.setAttribute('aria-label',t('Tanca el reproductor'));if(typeof XS==='string')x.innerHTML=XS;
   x.onclick=()=>{tanca();window.tancaRep?.();q('#main')?.focus({preventScroll:true})}}
  q('#rr-seg').onclick=()=>{if(!MIDA())return;on||obreBarra();avis('');novaObra()};
  q('#rr-tria').onclick=obrePanell;
  /* Enllaços dins la web: «ràdio 24/7» engega aquí mateix; «ràdio a mida» obre el panell */
  document.addEventListener('click',ev=>{if(ev.metaKey||ev.ctrlKey||ev.shiftKey)return;
    const ri=ev.target.closest('[data-ri]');if(ri){ev.preventDefault();ev.stopPropagation();deInterpret(ri.dataset.ri,ri.dataset.rn||ri.dataset.ri);return}
    const re=ev.target.closest('[data-re]');if(re){ev.preventDefault();ev.stopPropagation();deEpoca(re.dataset.re,re.dataset.rn||re.dataset.re);return}
    const rr=ev.target.closest('[data-rr]');if(rr){ev.preventDefault();ev.stopPropagation();deRecull(rr.dataset.rr,rr.dataset.rn||rr.dataset.rr);return}
    const rt=ev.target.closest('[data-rt]');if(rt){ev.preventDefault();ev.stopPropagation();deTerritori(rt.dataset.rt,rt.dataset.rn||t('Territori'));return}
    const rc=ev.target.closest('[data-rc]');if(rc){ev.preventDefault();ev.stopPropagation();deCompositor(rc.dataset.rc,rc.dataset.rn||rc.dataset.rc);return}
    const a=ev.target.closest('[data-r247],[data-mida]');if(!a)return;ev.preventDefault();
    if(a.hasAttribute('data-mida'))obrePanell({ep:a.dataset.midaEp,gen:a.dataset.midaGen,ins:a.dataset.midaIns});else if(!on||MIDA())posa()});
  addEventListener('keydown',ev=>{if(ev.key==='Escape')tancaPanell()});
  addEventListener('resize',()=>{if(!q('#rep-r').hidden)alcada()});
  /* Radio.compositor(id[, nom]): ràdio a l'atzar d'un compositor (nom = etiqueta curta de la barra) */
  const compositor=(id,nom)=>deCompositor(id,nom||(typeof comp==='function'&&comp(id)?.curt)||id);
  /* Radio.epoca(id[, nom]): ràdio a l'atzar d'una època (ids d'ETAPES) */
  const epoca=(id,nom)=>deEpoca(id,nom||(typeof ETAPES!=='undefined'&&ETAPES.find(e=>e.id===id)?.nom)||id);
  /* Radio.interpret(id[, nom]): ràdio a l'atzar de les versions d'un intèrpret (ids d'I, app.js) */
  const interpret=(id,nom)=>deInterpret(id,nom||(typeof I!=='undefined'&&I[id]?.nom)||id);
  /* Radio.territori(k[, nom]): ràdio a l'atzar dels compositors nascuts en un territori (índex de D.territoris) */
  const territori=(k,nom)=>deTerritori(k,nom||(typeof D!=='undefined'&&D.territoris?.[k])||t('Territori'));
  return {cedeix(){if(!q('#rep-r').hidden)tanca()},sona:()=>on,mode:()=>mode,compositor,epoca,interpret,territori,recull:(id,nom)=>deRecull(id,nom||id)};
})();
