/* Portada (#/): directori de totes les entrades de la web. Cercador (mateix índex que la capçalera), ràdios,
   targetes dels hubs amb xifres de les dades i quatre entrades calculades (sense opinió). L'Explorador és a #/explorador. */
const CRED=`Imatges de Wikimedia Commons, retallades: Jordi Savall, foto de G.Garitan (<a href="https://commons.wikimedia.org/wiki/File:Jordi_savall_06188_agap%C3%A9.jpg" rel="noopener">CC BY-SA 4.0</a>) · Atles català, Cresques Abraham, 1375 · Llibre Vermell de Montserrat, segle XIV · fonautograma de Jamin i Bouty, <i>Cours de physique</i>, 1868 · retrats i pintures d'època, de domini públic.`;
HUBS.inici=()=>{
  const persones=D.compositors.filter(c=>!c.anonim), ara=new Date().getFullYear();
  const nTerr=new Set(persones.map(c=>c.t).filter(t=>t!=null)).size, nGen=new Set(D.obres.map(o=>o.genere).filter(Boolean)).size;
  /* Descripció de Gèneres i Instruments: els quatre més freqüents a les dades */
  const top4=(f)=>{const m=new Map;for(const o of D.obres)for(const k of f(o))m.set(k,(m.get(k)||0)+1);return [[...m].sort((a,b)=>b[1]-a[1]),m.size]};
  const [ti,nIns]=top4(o=>o.ins||[]);
  /* Gèneres: formes que existeixen a D.generes (els més freqüents són formacions, com «Teclat», i es confonen amb Instruments) */
  const topG=t('Simfonia, concert, òpera, cantata, cambra…'), topI=ti.slice(0,4).map(([k])=>t(D.instruments[k])).join(', ')+'…';
  /* Imatges de les targetes: només material de la web (retrats, imatges d'època) o dades; sense text a sobre */
  const pic=(f,pos,z=1,org='50% 50%')=>`<span class="dir-v dir-pic"><img src="img/epoques/m/${f}.webp?v=2" onerror="this.onerror=null;this.src='img/epoques/${f}.webp?v=2'" alt="" width="1600" height="560" loading="lazy" decoding="async" style="object-position:${pos};${z!==1?`transform:scale(${z});transform-origin:${org}`:''}"></span>`;
  const viu=[];for(const c of persones){if(!c.neix)continue;for(let y=Math.max(1000,c.neix);y<=Math.min(ara,c.mor||ara);y+=10)viu[Math.floor((y-1000)/10)]=(viu[Math.floor((y-1000)/10)]||0)+1}
  const area=v=>{v=Array.from(v,x=>x||0);const mx=Math.max(...v.map(x=>x||0),1),n=v.length,pts=v.map((x,i)=>`${(i/(n-1)*100).toFixed(2)},${(40-(x||0)/mx*36).toFixed(2)}`).join(' ');return `<span class="dir-v dir-dades"><svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true"><polygon points="0,40 ${pts} 100,40"/></svg></span>`};
  const colsEx=`<span class="dir-v dir-dades dir-ex"><svg viewBox="0 0 200 60" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${[0,1,2,3].map(c=>{const x=8+c*48;return `<rect class="cl" x="${x}" y="6" width="42" height="48" rx="2"/>`+[0,1,2,3,4].map(r=>`<rect class="${r===(c+1)%5?'sel':'ln'}" x="${x+4}" y="${11+r*8.6}" width="34" height="5" rx="1"/>`).join('')}).join('')}</svg></span>`;
  const port=(f,pos,tt)=>`<span class="dir-v dir-pic"><img src="img/portada/${f}.webp?v=2" alt="" title="${esc(t(tt))}" width="900" height="270" loading="lazy" decoding="async" style="object-position:${pos}"></span>`;
  const V={
    '#/compositors':`<span class="dir-v dir-pic"><img src="img/bach.jpg" alt="" width="400" height="400" loading="lazy" decoding="async" style="object-position:50% 22%"></span>`,
    '#/epoques':pic('barroc','50% 45%'),
    '#/territoris':port('atles-catala','50% 40%',"Atles català (Catalunya i Mallorca), Cresques Abraham, 1375"),
    '#/generes':pic('segle-xx','30% 50%',1.6,'30% 50%'),
    '#/instruments':pic('renaixement','50% 40%',2.1,'62% 42%'),
    '#/interprets':port('savall','50% 42%',"Jordi Savall. Foto: G.Garitan, CC BY-SA 4.0"),
    '#/versions':port('fonautograma','50% 50%',"Fonautograma, a Jamin i Bouty, Cours de physique, 1868"),
    '#/reculls':port('llibre-vermell','50% 45%',"Llibre Vermell de Montserrat, segle XIV"),
    '#/cronologia/compositors':area(viu),
    '#/explorador':colsEx};
  const T=[
    ['#/compositors','Compositors i compositores',persones.length,"De l'edat mitjana fins avui, per època i territori"],
    ['#/epoques','Èpoques',ETAPES.length,"De l'edat mitjana als segles XX i XXI"],
    ['#/territoris','Territoris',nTerr,"On van néixer, amb les fronteres d'avui"],
    ['#/generes','Gèneres',nGen,topG],
    ['#/instruments','Instruments',nIns,topI],
    ['#/interprets','Intèrprets',Object.keys(I).length,'Solistes, directors, conjunts i orquestres'],
    ['#/versions','Versions',GK.length,"Tots els enregistraments, amb els Diapason d'Or"],
    ...(D.reculls?.length?[['#/reculls','Reculls i tradicions',D.reculls.length,"Còdexs, cançoners i tradicions d'obres anònimes"]]:[]),
];
  const VI=[['#/cronologia/compositors','Cronologia',D.obres.filter(o=>o.any).length,'Vides i obres en el temps, per territori i per època'],
    ['#/explorador','Explorador',D.obres.length,'Època → compositor → obra → versió, en columnes']];
  /* Llistes curtes (dades): darreres versions afegides, qui té més obres escoltables, qui té més versions.
     «Afegides»: g.afegit (dies des del 2025-01-01, v[7] de l'índex), de més nou a més antic; empat: any del disc; sense data, al final. */
  const N=6, G2=GK.filter(g=>g.o&&!g.reed&&(!g.any||g.any<=ara));
  const nous=G2.slice().sort((a,b)=>(b.afegit||0)-(a.afegit||0)||(b.any||0)-(a.any||0)||b.k-a.k).slice(0,N);
  const nE={};for(const o of D.obres)if(o.grav.length)nE[o.c]=(nE[o.c]||0)+1;
  const cTop=persones.filter(c=>nE[c.id]).sort((a,b)=>nE[b.id]-nE[a.id]).slice(0,N);
  const iTop=Object.values(I).sort((a,b)=>b.grav.length-a.grav.length).slice(0,N);
  const tocaG=g=>`<button class="toca" data-g="#${g.k}" aria-label="${t('Escolta')} ${esc(g.o.titol)}, ${esc(principal(g))}">${icona(PLAY)}</button>`;
  const fila=(cos,sub,btn)=>`<li><div>${cos}<small>${sub}</small></div>${btn||''}</li>`;
  const L=[
    [t('Darreres versions afegides'),'#/versions/o=afegit',nous.map(g=>fila(`<a href="#/obra/${g.o.id}">${esc(g.o.titol)}</a>`,[autorO(g.o),principal(g),g.any].filter(Boolean).map(esc).join(' · '),tocaG(g)))],
    [t('Compositors i compositores amb més obres escoltables'),'#/compositors/o=esc',cTop.map(c=>fila(`<a href="#/compositor/${c.id}">${esc(c.nom)}</a>`,`${milP(nE[c.id])} ${t('obres escoltables')}`,radioC(c)))],
    [t('Intèrprets amb més versions'),'#/interprets/o=ver',iTop.map(p=>fila(`<a href="#/interpret/${p.id}">${esc(p.nom)}</a>`,versions(p.grav.length),radioI(p)))]];
  main.innerHTML=`<div class="dir">
  <h1>${t('Arxiu sonor de la música clàssica')}</h1>
  <p class="dir-que">${t("Un arxiu per escoltar, situar i comparar la música clàssica, de l'edat mitjana fins avui, a partir de discos publicats pels segells.")}</p>
  <div class="dir-cerca" role="search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></svg><input id="dir-q" type="search" placeholder="${t('Cerca compositor/a, obra o intèrpret')}" aria-label="${t("Cerca a l'arxiu")}" autocomplete="off"><div class="dir-res" id="dir-res" hidden></div></div>
  <section aria-labelledby="dir-exp-t"><h2 id="dir-exp-t">${t('Explora')}</h2><ul class="dir-targ">${T.map(([h,n,x,d])=>`<li><a href="${h}">${V[h]||''}<span class="dir-n">${t(n)}</span><b>${milP(x)}</b><span class="dir-d">${t(d)}</span></a></li>`).join('')}</ul></section>
  <section aria-labelledby="dir-vis-t"><h2 id="dir-vis-t">${t('Vistes')}</h2><ul class="dir-targ dir-vis">${VI.map(([h,n,x,d])=>`<li><a href="${h}">${V[h]||''}<span class="dir-n">${t(n)}</span><b>${milP(x)}</b><span class="dir-d">${t(d)}</span></a></li>`).join('')}</ul></section>
  <div class="dir-ll">${L.map(([tit,h,l],i)=>`<section aria-labelledby="dir-l${i}"><h2 id="dir-l${i}">${tit}</h2><ul class="dir-ent">${l.join('')}</ul><a class="dir-tots" href="${h}">${t('Tota la llista →')}</a></section>`).join('')}</div>
  <p class="dir-cred">${t(CRED)}</p>
  </div>`;
  /* Cercador: el mateix índex i el mateix criteri que el de la capçalera */
  const q=main.querySelector('#dir-q'),r=main.querySelector('#dir-res');
  q.oninput=()=>{const w=net(q.value).split(/\s+/).filter(Boolean);if(!w.length){r.hidden=true;return}
    const l=fesIndex().filter(x=>w.every(z=>x.t.includes(z))).slice(0,12);
    r.innerHTML=l.map(x=>`<a href="${x.h}">${x.n}<small>${x.s}</small></a>`).join('')||'<p>'+t('No hi ha cap resultat. Prova amb un cognom o el número de catàleg.')+'</p>';r.hidden=false};
  q.onkeydown=e=>{const a=r.querySelector('a');if(e.key==='Enter'&&a)location.hash=a.getAttribute('href');if(e.key==='Escape'){q.value='';r.hidden=true}if(e.key==='ArrowDown'&&a&&!r.hidden){e.preventDefault();a.focus()}};
  r.onkeydown=e=>{const a=document.activeElement;if(e.key==='ArrowDown'){e.preventDefault();a.nextElementSibling?.focus()}if(e.key==='ArrowUp'){e.preventDefault();(a.previousElementSibling||q).focus()}if(e.key==='Escape'){r.hidden=true;q.focus()}};
  main.querySelector('.dir').addEventListener('pointerdown',e=>{if(!e.target.closest('.dir-cerca'))r.hidden=true});
  return t('Cecília · Arxiu sonor de la música clàssica');
};
