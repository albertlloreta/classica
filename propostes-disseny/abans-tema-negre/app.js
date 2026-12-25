const $=s=>document.querySelector(s), main=$('#main'), au=$('#au');
const PLAY='M7 4v16l13-8z', PAUSA='M6 4h4v16H6zM14 4h4v16h-4z';
let D, G={}, I={}, ara=null, yt=null, ytLlest=false, sona=false, arrossega=false, salts=0;
const net=s=>s.normalize('NFD').replace(/[\u0300-\u036f·]/g,'').toLowerCase();
const mmss=s=>{s=Math.max(0,Math.round(s||0));const h=Math.floor(s/3600),m=Math.floor(s/60)%60;return (h?h+':'+String(m).padStart(2,'0'):m)+':'+String(s%60).padStart(2,'0')};
const comp=id=>D.compositors.find(c=>c.id===id), obra=id=>D.obres.find(o=>o.id===id);
/* Any d'una obra tal com es mostra: «publ. 1612» si és el de la primera edició, «c. 1612» si és aproximat */
const anyO=o=>o.any?(o.af==='ed'?'publ. ':o.aprox?'c. ':'')+o.any:'';
/* Diapason d'Or d'una gravació: g.dor = "AAAA-MM" (mensual) o "A" + any, p. ex. "A2019" (de l'Année) */
const MESOS=['gener','febrer','març','abril','maig','juny','juliol','agost','setembre','octubre','novembre','desembre'];
const dorT=d=>!d?'':d[0]==='A'?`Diapason d'Or de l'Année ${d.slice(1)}`:`Diapason d'Or · ${MESOS[+d.slice(5,7)-1]||''} ${d.slice(0,4)}`;
const dorAvis=g=>g?.dor?`<p class="dor">${dorT(g.dor)}</p>`:'';
const dorMarca=g=>g?.dor?` <abbr class="dor-m" title="${dorT(g.dor)}">D'Or</abbr>`:'';
const versions=n=>n===1?'1 versió':n+' versions';
const icona=d=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const enll=p=>`<a href="#/interpret/${p.id}">${p.nom}</a>`+(p.rol?', '+p.rol:'');
const principal=g=>g.interp[0].nom;

/* ---------- Textos i enllaços (info/<compositor>.json, només quan cal) ---------- */
const INFO={}, informa=c=>INFO[c]??=fetch(`info/${c}.json`,{cache:'no-cache'}).then(r=>r.ok?r.json():{}).catch(()=>{delete INFO[c];return {}});
const esc=t=>String(t).replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[m]);
const fora=(u,t)=>`<a href="${esc(u)}" target="_blank" rel="noopener">${t}</a>`;
const LL={ca:'en català',es:'en castellà',en:'en anglès'};
const viqui=w=>!w?.u?'':!w.t?`<p class="font">${fora(w.u,'Article a la Viquipèdia')}${w.l==='ca'?'':', '+LL[w.l]}</p>`:`<div lang="${w.l}"><p>${esc(w.t)}</p>${w.mes?.length?`<details class="resta"><summary lang="ca">Llegeix-ne més</summary>${w.mes.map(p=>`<p>${esc(p)}</p>`).join('')}</details>`:''}</div><p class="font">Text de la ${fora(w.u,'Viquipèdia')}${w.l==='ca'?'':' '+LL[w.l]}, ${fora('https://creativecommons.org/licenses/by-sa/4.0/deed.ca','CC BY-SA')}</p>`;
/* Omple el que falta si la pàgina encara és la mateixa */
async function completa(c,f){const h=location.hash,d=await informa(c);if(location.hash===h)f(d)}
const plegats=(t,l)=>l?.length?`<details><summary>${t} <span>${l.length}</span></summary><ul>${l.join('')}</ul></details>`:'';
const enllacos=(t,l)=>l?.length?`<h2>${t}</h2><ul>${l.join('')}</ul>`:'';

/* ---------- Pàgines ---------- */
const destaca=(p,q)=>(p.auto||0)-(q.auto||0)||(q.imp||0)-(p.imp||0)||!p.wd-!q.wd||q.grav.length-p.grav.length||(p.any||9e3)-(q.any||9e3);
function inici(){
  const anys=D.obres.filter(o=>o.grav.length).map(o=>o.any).filter(Boolean);
  const fitxa=c=>{const o=D.obres.filter(o=>o.c===c.id).sort(destaca),v=o.slice(0,5).sort((p,q)=>(p.any||9e3)-(q.any||9e3));
    return `<section><a class="cara" href="#/compositor/${c.id}" tabindex="-1" aria-hidden="true"><img src="img/${c.id}.jpg" onerror="this.remove()" alt="" loading="lazy"></a><div><h3><a href="#/compositor/${c.id}">${c.nom}</a></h3><p class="anys">${vida(c)}</p><ul>${v.map(o=>`<li><a href="#/obra/${o.id}">${o.titol}</a></li>`).join('')}</ul>${o.length>5?`<a class="mes" href="#/compositor/${c.id}">${o.length===6?'1 obra més':(o.length-5).toLocaleString('ca')+' obres més'}</a>`:''}</div></section>`};
  const cat=ETAPES.map(e=>`<section class="etapa e-${e.id}" id="etapa-${e.id}" tabindex="-1"><header><h2><a href="#/etapa/${e.id}">${e.nom}</a></h2><p><b>${e.anys}</b> ${e.text}</p></header><div class="cataleg">${D.compositors.filter(c=>ETAPA_DE[c.id]===e.id).sort((p,q)=>p.neix-q.neix).map(fitxa).join('')}</div></section>`).join('');
  main.innerHTML=`<div class="inici"><h1>${D.obres.filter(o=>o.grav.length).length.toLocaleString('ca')} obres per escoltar, del ${Math.min(...anys)} al ${Math.max(...anys)}</h1>${Portada.html()}${cat}</div>`;
  Portada.munta();
  return 'Cecília';
}
const GRUPS=[['Simfonies',['Simfonia']],['Concerts',['Concert']],['Orquestra',['Orquestra']],['Òpera i escena',['Òpera']],['Ballets',['Ballet']],['Cantates',['Cantata']],['Cor i orquestra',['Coral']],['Veu',['Veu','Veu i piano','Veu i orquestra']],['Cambra',['Cambra','Instrument sol']],['Teclat',['Teclat']],['Orgue',['Orgue']]];
const natural=new Intl.Collator('ca',{numeric:true}).compare;
const ordena=l=>l.filter(o=>o.any).length>l.length*.6?l.sort((p,q)=>(p.any||9e3)-(q.any||9e3)||natural(p.cat,q.cat)):l.sort((p,q)=>(!p.cat)-(!q.cat)||natural(p.cat,q.cat)||natural(p.titol,q.titol));
const anyG=g=>g.font==='ia'?String(g.any):(g.reed?'reedició del ':'disc del ')+g.any;
const VISTA={}; // filtres de cada compositor, per tornar-hi com estava
const vida=c=>c.recull?`c. ${c.neix}`:c.viu?`n. ${c.neix}`:`${c.neix}–${c.mor}`;
const fila=(o,qui)=>`<li><span>${anyO(o)}</span><a href="#/obra/${o.id}"><b>${o.titol}</b>${qui?` <small>${comp(o.c).curt}</small>`:''}${o.cat?` <small>${o.cat}</small>`:''}</a><span>${o.grav.length>1?versions(o.grav.length):o.grav.length?principal(o.grav[0]):'<i class="sv">sense versió</i>'}</span></li>`;
/* Catàleg amb filtres i cronologia: el d'un compositor o el d'una etapa */
function Cataleg(id,c,O){
  O.sort(destaca);const S=VISTA[id]??={c:new Set,t:new Set,i:new Set,q:'',ordre:'tipus',anys:null,rang:null}, qui=c.etapa?D.compositors.filter(x=>O.some(o=>o.c===x.id)):[];
  const tipus=GRUPS.map(([nom,gs])=>({nom,obres:O.filter(o=>gs.includes(o.genere))})).filter(g=>g.obres.length); tipus.forEach(g=>g.obres.forEach(o=>o.g=g.nom));
  const ins=D.instruments.map((n,i)=>[i,n]).filter(([i])=>O.some(o=>o.ins.includes(i))), amb=O.filter(o=>o.any).length, linia=amb>4;
  const boto=(k,v,n)=>`<button data-f="${k}" data-k="${v}" aria-pressed="false">${n} <small></small></button>`;
  const html=`<section class="cataleg-c"><div class="cc-cap"><h2>${c.etapa?'Tot el catàleg: ':''}${O.length===1?'1 obra':O.length.toLocaleString('ca')+' obres'}</h2>${linia?`<p id="estat-l" class="estat-l"></p><div class="zooms"><button id="l-mes" aria-label="Apropa la cronologia">+</button><button id="l-menys" aria-label="Allunya la cronologia">−</button><button id="l-tot">${c.etapa?'Tota l\'etapa':'Tota la vida'}</button></div>`:''}</div>
  ${linia?`<canvas id="linia" tabindex="0" role="img" aria-label="Obres de ${c.curt} per tipus i any. Fletxes per moure's, més i menys per fer zoom. La mateixa informació és a la llista de sota."></canvas>`:''}
  <div class="filtres"><label class="filtra"><span>Cerca</span><input id="filtra" type="search" autocomplete="off" placeholder="Títol, catàleg o intèrpret"></label>
  ${qui.length?`<div class="fg" role="group" aria-label="Compositor"><span>Compositor</span><div>${qui.map(x=>boto('c',x.id,x.curt)).join('')}</div></div>`:''}
  ${tipus.length>1?`<div class="fg" role="group" aria-label="Tipus d'obra"><span>Tipus</span><div>${tipus.map(g=>boto('t',g.nom,g.nom)).join('')}</div></div>`:''}
  ${ins.length>1?`<div class="fg" role="group" aria-label="Instruments"><span>Instruments</span><div>${ins.map(([i,n])=>boto('i',i,n)).join('')}</div></div>`:''}
  <div class="fg" role="group" aria-label="Ordre"><span>Endreça per</span><div class="ordre">${[['tipus','Tipus'],['etapa','Etapa'],['any','Any']].map(([k,n])=>`<button data-o="${k}">${n}</button>`).join('')}</div></div></div>
  <div class="resum"><p id="resum" role="status"></p><button id="neteja" hidden>Treu els filtres</button></div><div id="llista"></div></section>`;
  function munta(){
  const f=$('#filtra'); f.value=S.q;
  for(const o of O) o.net??=net([comp(o.c).nom,o.titol.replace(/[«»"]/g,''),o.cat,o.cat.replace(/[ .]/g,''),...o.grav.map(principal)].join(' '));
  const passa=(o,menys)=>(menys==='c'||!S.c.size||S.c.has(o.c))&&(menys==='t'||!S.t.size||S.t.has(o.g))&&[...S.i].every(i=>o.ins.includes(i))&&(menys==='a'||!S.anys||o.any>=S.anys[0]&&o.any<=S.anys[1])&&net(S.q).split(/\s+/).every(w=>o.net.includes(w));
  const L=linia&&Linia($('#linia'),{c,files:tipus,rang:S.rang,canvi(a,r){S.rang=a&&r;if(String(a)!==String(S.anys)){S.anys=a;refes(true)}},tria(g){S.t=new Set([g.nom]);refes()},estat(t){$('#estat-l').textContent=t||'Clica una etapa o un any per apropar-t\'hi'}});
  if(L)$('#estat-l').textContent='Clica una etapa o un any per apropar-t\'hi';
  function refes(nomesAnys){
    const v=O.filter(o=>passa(o)), filtrat=S.c.size||S.t.size||S.i.size||S.anys||S.q.trim();
    if(L&&!nomesAnys)L.filtra(o=>passa(o,'a'));
    main.querySelectorAll('[data-f]').forEach(b=>{const t=b.dataset.f!=='i',k=t?b.dataset.k:+b.dataset.k,on=S[b.dataset.f].has(k),n=t?O.filter(o=>(b.dataset.f==='t'?o.g:o.c)===k&&passa(o,b.dataset.f)).length:v.filter(o=>o.ins.includes(k)).length;b.setAttribute('aria-pressed',on);b.disabled=!n&&!on;b.querySelector('small').textContent=n});
    main.querySelectorAll('[data-o]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.o===S.ordre));
    const sd=S.anys?O.filter(o=>!o.any&&passa(o,'a')).length:0;
    $('#resum').textContent=(filtrat?(v.length?`${v.length===1?'1 obra':v.length.toLocaleString('ca')+' obres'}${S.anys?S.anys[0]===S.anys[1]?` del ${S.anys[0]}`:` del ${S.anys[0]} al ${S.anys[1]}`:''}`:'No hi ha cap obra amb aquests filtres')+(sd?`. ${sd===1?'N\'hi ha 1 més sense data':`N'hi ha ${sd} més sense data`}`:'')+'.':amb<O.length&&S.ordre!=='tipus'?`${amb.toLocaleString('ca')} de les ${O.length.toLocaleString('ca')} obres tenen data coneguda.`:'');
    $('#neteja').hidden=!filtrat;
    const G=new Map, posa=(k,e,o)=>{G.has(k)||G.set(k,{e,l:[]});G.get(k).l.push(o)};
    if(S.ordre==='tipus') for(const g of tipus) for(const o of ordena(g.obres.filter(o=>passa(o)))) posa(g.nom,'',o);
    else for(const o of v.sort((p,q)=>(p.any||9e3)-(q.any||9e3)||natural(p.cat,q.cat))){
      if(!o.any) posa('Sense data','',o);
      else if(S.ordre==='etapa'){const e=etapaAny(o.any);posa(e.nom,e.anys,o)}
      else{const d=Math.floor(o.any/10)*10;posa(`${d}–${d+9}`,c.etapa?'':`de ${Math.max(0,d-c.neix)} a ${Math.min(d+9,c.mor)-c.neix} anys`,o)}}
    $('#llista').innerHTML=[...G].map(([n,{e,l}])=>`<details class="grup" ${filtrat||S.ordre!=='tipus'&&n!=='Sense data'||l.length<=16||O.length<=40?'open':''}><summary><h3>${n}</h3><span>${l.length}${e?`, ${e}`:''}</span></summary><ul class="llista obres">${l.map(o=>fila(o,qui.length)).join('')}</ul></details>`).join('');
  }
  f.oninput=()=>{S.q=f.value;refes()};
  $('.filtres').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.o)S.ordre=b.dataset.o;else{const s=S[b.dataset.f],k=b.dataset.f!=='i'?b.dataset.k:+b.dataset.k;s.delete(k)||s.add(k)}refes()};
  $('#neteja').onclick=()=>{S.c.clear();S.t.clear();S.i.clear();S.q=f.value='';S.anys=S.rang=null;L&&L.tot();refes();f.focus({preventScroll:true})};
  if(L){$('#l-mes').onclick=()=>L.zoom(.6);$('#l-menys').onclick=()=>L.zoom(1.6);$('#l-tot').onclick=L.tot}
  refes();
  }
  return {html,munta};
}
function compositor(id){
  const c=comp(id); if(!c) return noHiEs();
  const con=D.compositors.filter(x=>x!==c&&x.neix<c.mor&&x.mor>c.neix).map(x=>`<a href="#/compositor/${x.id}">${x.curt}</a>`);
  const cat=Cataleg(id,c,D.obres.filter(o=>o.c===id));
  main.innerHTML=`<article class="fitxa"><img src="img/${c.id}.jpg" onerror="this.remove()" alt="Retrat de ${c.nom}"><div><h1>${c.nom}</h1><p class="dades">${vida(c)}, ${c.lloc}</p><p class="prosa">${c.text}</p><div class="wiki" id="wiki"></div>${con.length?`<p class="dades">Van coincidir en vida: ${con.join(', ')}</p>`:''}</div><aside class="mes-info" id="mes-info"></aside></article>
  ${cat.html}`;
  cat.munta();
  completa(id,d=>{$('#wiki').innerHTML=viqui(d.bio);
    $('#mes-info').innerHTML=plegats('Webs i arxius',d.webs?.map(w=>`<li>${fora(w.u,esc(w.n))}</li>`))+plegats('Llibres i pel·lícules',d.mes?.map(m=>`<li>${fora(m.u,esc(m.n))}<small>${[m.q,m.d].filter(Boolean).map(esc).join(', ')}</small></li>`))+plegats('Guies i crítiques',d.guies?.map(g=>`<li>${fora(g.u,esc(g.e))}<small>${esc(g.m)}</small></li>`))});
  return c.nom;
}
/* ---------- Guia: textos per nivells (guia.json) ---------- */
let Guia={etapes:{},obres:{}}, nivell=(()=>{try{return localStorage.nivell}catch{}})()||'basic';
const NIVELLS=[['basic','Bàsic'],['mitja','Mitjà'],['expert','Expert']];
const pnivell=(k,v)=>`<div data-n="${k}" ${k===nivell?'':'hidden'}>${[v].flat().map(t=>`<p>${t}</p>`).join('')}</div>`;
const perNivells=x=>NIVELLS.map(([k])=>pnivell(k,x[k])).join('');
const tria3=()=>`<div class="nivells" role="group" aria-label="Nivell dels textos">${NIVELLS.map(([k,n])=>`<button data-nivell="${k}" aria-pressed="${k===nivell}">${n}</button>`).join('')}</div>`;
const tocaP=(g,i,nom)=>`<button class="toca" data-g="${g}" data-p="${i}" aria-label="${nom}">${icona(PLAY)}</button>`;
const fonts=l=>`<p class="font">Fonts: ${l.map(([n,u])=>fora(u,n)).join('; ')}</p>`;
function etapa(id){
  const e=ETAPES.find(e=>e.id===id); if(!e) return noHiEs();
  const g=Guia.etapes[id], O=D.obres.filter(o=>ETAPA_DE[o.c]===id), i=ETAPES.indexOf(e), cat=Cataleg('etapa-'+id,{etapa:true,curt:e.nom,neix:e.a-60,mor:Math.max(...O.map(o=>o.any||0))},O);
  const peça=(x,n)=>{const o=obra(x.o),c=comp(o.c);return `<li><span class="any">${anyO(o)}</span><div><h3><a href="#/obra/${o.id}">${o.titol}</a></h3><p class="de">${c.nom}</p><p>${x.t}</p></div><div class="ara">${tocaP(x.g,x.i,(x.b||'Escolta')+': '+o.titol)}${x.b?`<span>${x.b}</span>`:''}</div></li>`};
  main.innerHTML=`<div class="et"><h1>${e.nom}</h1><p class="dades">${e.anys}</p>${g?`${tria3()}<div class="prosa">${perNivells(g)}</div>
  <section><h2>Com reconèixer-lo</h2><ul class="trets">${g.trets.map(x=>`<li>${tocaP(x.g,x.i,'Escolta '+x.e)}<div><h3>${x.n}</h3><p>${x.t}</p><p class="font">${x.e}</p></div></li>`).join('')}</ul></section>
  <section><h2>Les obres principals</h2><p class="ajuda">${g.principals.length} obres per ordre d'any. Si comences de zero, segueix-les de dalt a baix.</p><ol class="principals">${g.principals.map(peça).join('')}</ol></section>
  <section><h2>Fora del camí conegut</h2><ol class="principals">${g.altres.map(peça).join('')}</ol></section>
  <section><h2>Encara no els pots escoltar aquí</h2><p class="prosa">També són d'aquesta etapa: ${g.falten.map(([q,n])=>`<a class="sub" href="#/mapa/${q}">${n}</a>`).join(', ')}.</p></section>`:`<p class="prosa">${e.text}</p>`}
  ${cat.html}${g?fonts(g.fonts):''}<nav class="veines">${i?`<a href="#/etapa/${ETAPES[i-1].id}">Abans: ${ETAPES[i-1].nom}</a>`:''}${ETAPES[i+1]?`<a href="#/etapa/${ETAPES[i+1].id}">Després: ${ETAPES[i+1].nom}</a>`:''}</nav></div>`;
  cat.munta(); return e.nom;
}
/* Taula per comparar versions: una fila per moviment, una columna per versió, barres proporcionals a la durada */
function compara(o){
  const V=o.grav.filter(g=>!g.propi&&g.pistes.length>1); if(V.length<2||o.movs.length<2) return '';
  const s=(g,i)=>g.pistes.find(p=>p.m===i)?.s;
  return `<section class="compara"><h2>Compara-les</h2><p class="ajuda">Clica una durada per escoltar aquell moviment en aquella versió.</p><div class="corre-t"><table><thead><tr><th></th>${V.map(g=>`<th scope="col">${principal(g)}<small>${anyG(g)}</small></th>`).join('')}</tr></thead><tbody>${o.movs.map((n,i)=>{const M=Math.max(...V.map(g=>s(g,i)||0));return `<tr><th scope="row">${n}</th>${V.map(g=>{const t=s(g,i);return `<td>${t?`<button data-g="${g.id}" data-p="${g.pistes.findIndex(p=>p.m===i)}" aria-label="${n}, ${principal(g)}, ${mmss(t)}"><i style="width:${t/M*100}%"></i><span>${mmss(t)}</span></button>`:''}</td>`}).join('')}</tr>`}).join('')}</tbody></table></div></section>`;
}
function paginaObra(id){
  const o=obra(id); if(!o) return noHiEs();
  const G2=Guia.obres[id], c=comp(o.c), a=1905, b=2025, x=y=>(y-a)/(b-a)*100;
  main.innerHTML=`<div class="obra-cap"><a class="autor" href="#/compositor/${c.id}">${c.nom}</a><h1>${o.titol}</h1><p class="dades">${[o.cat,anyO(o)].filter(Boolean).join(', ')}${o.wd?` <a class="alcrono" href="#/mapa/${o.wd[0]}">Mira-la a la cronologia</a>`:''}</p>${o.text&&!G2?`<p class="prosa">${o.text}</p>`:''}${G2?`${tria3()}<div class="prosa">${perNivells(G2)}</div>`:''}${G2?'':'<div class="wiki" id="wiki"></div>'}</div>
  ${G2?`<section class="parts"><h2>Què has d'escoltar</h2><ol>${o.movs.map((n,i)=>`<li>${tocaP(G2.millor,i,'Escolta '+n)}<div><h3>${n}</h3>${perNivells(G2.parts[i])}</div></li>`).join('')}</ol></section>`:''}
  <div class="eix" aria-label="Versions per any">${[1925,1950,1975,2000].map(y=>`<span style="left:${x(y)}%">${y}</span>`).join('')}${o.grav.filter(g=>!g.reed).map(g=>`<button class="${g.font}" data-g="${g.id}" style="left:${x(g.any)}%" aria-label="Escolta ${principal(g)}, ${g.any}"><em>${principal(g)}, ${g.any}</em></button>`).join('')}</div>
  <div class="full"><div><h2>Versions</h2>${o.grav.map(g=>`<div class="ver" data-v="${g.id}"><button class="toca" data-g="${g.id}" aria-label="Escolta ${principal(g)}, ${g.any}">${icona(PLAY)}</button><div>${dorAvis(g)}<span class="any">${g.font==='ia'?g.any+', àudio lliure':[anyG(g),g.segell,'YouTube'].filter(Boolean).join(', ')}</span><span class="qui">${enll(g.interp[0])}</span><span class="amb">${g.interp.slice(1).map(enll).join('; ')}</span>${G2?.versions[g.id]?`<span class="nota">${G2.versions[g.id]}</span>`:g.nota?`<span class="nota">${g.nota}</span>`:''}</div></div>`).join('')}</div>
  <div><h2>Parts</h2><p class="ajuda" id="ajuda"></p><ol class="movs" id="movs"></ol></div></div>${compara(o)}${G2?`<p class="prosa prova"><b>Prova això.</b> ${G2.prova}</p><section class="despres"><h2>I després</h2><ul>${G2.despres.map(([k,t])=>`<li><a href="#/obra/${k}"><b>${obra(k).titol}</b></a>, ${comp(obra(k).c).curt}<br>${t}</li>`).join('')}</ul></section>`:''}<section class="critiques" id="critiques"></section>${G2?fonts(G2.fonts):''}`;
  if(!o.grav.length){main.querySelector('.eix')?.remove();main.querySelector('.full').outerHTML='<p class="sense-v">Encara no n\'hem trobat cap versió per escoltar.</p>'}
  completa(c.id,d=>{const x=d.obres?.[id];if(!x)return;if(!G2)$('#wiki').innerHTML=viqui(x);$('#critiques').innerHTML=enllacos('Crítiques i guies de discos',x.r?.map(g=>`<li>${fora(g.u,esc(g.m))}<small>${esc(g.e[0].toUpperCase()+g.e.slice(1))}</small></li>`))});
  return o.titol+', '+c.curt;
}
function interprets(){
  const l=Object.values(I).sort((p,q)=>cognom(p).localeCompare(cognom(q),'ca'));
  main.innerHTML=`<h1>Intèrprets</h1><div class="cols">${l.map(p=>`<a href="#/interpret/${p.id}">${p.nom} <small>${p.rols.join(', ')}</small></a>`).join('')}</div>`;
  return 'Intèrprets';
}
const cognom=p=>p.rols.length?p.nom.split(' ').slice(-1)[0]:p.nom;
function interpret(id){
  const p=I[id]; if(!p) return noHiEs();
  main.innerHTML=`<h1>${p.nom}</h1><p class="dades">${p.rols.join(', ')}</p><ul class="llista">${p.grav.sort((a,b)=>a.any-b.any).map(g=>`<li><span>${g.any}</span><div><a href="#/obra/${g.o.id}"><b>${g.o.titol}</b></a>, ${comp(g.o.c).curt}${dorMarca(g)}<br>${g.interp.filter(x=>x.id!==id).map(enll).join('; ')}</div><button class="toca" data-g="${g.id}" aria-label="Escolta ${g.o.titol}">${icona(PLAY)}</button></li>`).join('')}</ul>`;
  return p.nom;
}
/* ---------- Comparar compositors: clau cmp=id1,id2 a l'adreça; Núvol i Cronologia la llegeixen i la conserven ---------- */
const CMPMAX=6, FORMES=['cercle','quadrat','triangle','rombe','triangle avall','creu'];
let CMP=[];
const forma=(i,x,y,r)=>{const a=r*1.15;return ['',`M${x-r},${y-r}h${2*r}v${2*r}h${-2*r}z`,`M${x},${y-a}L${x+a},${y+a*.8}H${x-a}z`,`M${x},${y-a}L${x+a},${y}L${x},${y+a}L${x-a},${y}z`,`M${x},${y+a}L${x+a},${y-a*.8}H${x-a}z`,`M${x-r*.35},${y-a}h${r*.7}v${a-r*.35}h${a-r*.35}v${r*.7}h${r*.35-a}v${a-r*.35}h${-r*.7}v${r*.35-a}h${r*.35-a}v${-r*.7}h${a-r*.35}z`][i]};
const Compara={
  get ids(){return CMP}, actiu:()=>CMP.length>=2, te:id=>CMP.includes(id), index:id=>CMP.indexOf(id),
  amb:h=>h.split('?')[0]+(CMP.length?'?cmp='+CMP.join(','):''),
  llegeix(q){const v=new URLSearchParams(q||'').get('cmp');if(v!=null)CMP=[...new Set(v.split(','))].filter(id=>comp(id)&&!comp(id).recull).slice(0,CMPMAX);return v!=null},
  html(formes){const x=CMP.map((id,i)=>{const c=comp(id);return `<span class="cmp-x">${formes?`<svg viewBox="0 0 12 12" aria-hidden="true">${i?`<path d="${forma(i,6,6,4)}"/>`:'<circle cx="6" cy="6" r="4.4"/>'}</svg>`:''}${esc(c.curt||c.nom)}<button data-treu="${id}" aria-label="Treu ${esc(c.nom)}">×</button></span>`}).join('');
    return `<span class="cmp-t">Comparar</span><div class="cmp-xips">${x}</div>${CMP.length<CMPMAX?`<div class="cmp-q"><input type="search" placeholder="${CMP.length?'Afegeix-ne un altre':'Tria dos compositors o més'}" autocomplete="off" aria-label="Afegeix un compositor per comparar"><div class="cmp-res" role="listbox" hidden></div></div>`:''}${CMP.length?`<button class="cmp-buida">Buida</button>`:''}${CMP.length===1?'<span class="cmp-n">Cal un altre compositor per comparar</span>':''}`},
  munta(el,canvi,formes){
    const refa=()=>{el.innerHTML=this.html(formes);history.replaceState(null,'',this.amb(location.hash));navCmp();canvi()};
    el.innerHTML=this.html(formes);el.classList.add('cmp');el.setAttribute('role','group');el.setAttribute('aria-label','Comparar compositors');
    el.oninput=e=>{const q=e.target.closest('input');if(!q)return;const w=net(q.value).split(/\s+/).filter(Boolean),r=el.querySelector('.cmp-res');
      const l=w.length?D.compositors.filter(c=>!c.recull&&!CMP.includes(c.id)&&w.every(z=>net(c.nom).includes(z))).slice(0,8):[];
      r.innerHTML=l.map(c=>`<button role="option" data-posa="${c.id}">${esc(c.nom)} <small>${vida(c)}</small></button>`).join('')||(w.length?'<p>Cap compositor amb aquest nom</p>':'');r.hidden=!w.length};
    el.onkeydown=e=>{const r=el.querySelector('.cmp-res');if(!r)return;const l=[...r.querySelectorAll('button')],i=l.indexOf(document.activeElement);
      if(e.key==='Enter'&&e.target.matches('input')){e.preventDefault();l[0]?.click()}
      else if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();const j=i+(e.key==='ArrowDown'?1:-1);(j<0?el.querySelector('input'):l[Math.min(j,l.length-1)])?.focus()}
      else if(e.key==='Escape'){r.hidden=true;el.querySelector('input').focus()}};
    el.onclick=e=>{const b=e.target.closest('button');if(!b)return;
      if(b.dataset.posa){CMP.push(b.dataset.posa);refa();el.querySelector('input')?.focus()}
      else if(b.dataset.treu){CMP=CMP.filter(id=>id!==b.dataset.treu);refa()}
      else if(b.classList.contains('cmp-buida')){CMP=[];refa()}};
  }
};
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.cmp-q'))document.querySelectorAll('.cmp-res').forEach(r=>r.hidden=true)});
/* Els enllaços de la capçalera a Núvol i Cronologia porten la comparació */
function navCmp(){document.querySelectorAll('.cap nav a').forEach(a=>{const h=a.getAttribute('href').split('?')[0];if(h==='#/nuvol'||h==='#/mapa')a.setAttribute('href',Compara.amb(h))})}
function noHiEs(){main.innerHTML='<h1>Aquesta pàgina no hi és</h1><p class="dades"><a href="#/">Torna a l\'inici</a></p>';return 'No hi és'}
function ruta(){
  const [hh,qq]=location.hash.split('?'),[,t,id]=hh.split('/');
  if(!Compara.llegeix(qq)&&CMP.length&&(t==='nuvol'||t==='mapa'))history.replaceState(null,'',Compara.amb(location.hash));
  navCmp();
  const et=t==='etapa'?ETAPES.find(e=>e.id===id)?.id:ETAPA_DE[t==='compositor'?id:t==='obra'?obra(id)?.c:''];
  document.body.className=(t==='mapa'?'amb-mapa':t==='arxiu'||t==='nuvol'?'amb-arxiu':'')+(et?' e-'+et:'');
  const tit=!t?inici():t==='compositor'?compositor(id):t==='obra'?paginaObra(id):t==='mapa'?Mapa.pagina(id):t==='etapa'?etapa(id):t==='interprets'?interprets():t==='interpret'?interpret(id):t==='arxiu'?Arxiu.pagina(location.hash.slice(8)):t==='nuvol'?Nuvol.pagina():noHiEs();
  document.title=tit; tanca(); marca();
}
/* Marca què sona a la pàgina oberta */
function marca(){
  document.querySelectorAll('[data-g]').forEach(b=>{const p=b.dataset.p,s=ara?.g.id===b.dataset.g&&(!p||+p===ara.i);b.classList.toggle('sona',s);if(p)b.querySelector('path')?.setAttribute('d',s&&sona?PAUSA:PLAY)});
  document.querySelectorAll('[data-v]').forEach(v=>{const s=ara?.g.id===v.dataset.v;v.classList.toggle('sona',s);v.querySelector('path').setAttribute('d',s&&sona?PAUSA:PLAY)});
  const ol=$('#movs'); if(!ol) return;
  const o=obra(location.hash.split('/')[2]); if(!o?.grav.length) return; const g=ara?.g.o===o?ara.g:o.grav[0], m=ara?.g===g?g.pistes[ara.i].m:null, tot=g.pistes[0].m===-1;
  const focus=ol.contains(document.activeElement)?[...ol.querySelectorAll('button')].indexOf(document.activeElement):-1;
  $('#ajuda').textContent=g.propi?`Pistes de la versió ${/^[AEIOUÀÈÉÍÒÓÚ]/i.test(principal(g))?"d'":'de '}${principal(g)}.`:o.movs.length>1?'Si canvies de versió mentre escoltes, continua a la mateixa part.':'';
  ol.innerHTML=g.propi?g.pistes.map((p,i)=>`<li><button data-m="${i}" data-mg="${g.id}" class="${m===i?'sona':''}">${p.t}<span>${mmss(p.s)}</span></button></li>`).join(''):o.movs.map((n,i)=>{const p=g.pistes.find(p=>p.m===i);return `<li><button data-m="${i}" data-mg="${g.id}" ${p||tot?'':'disabled'} class="${m===i?'sona':''}">${n}<span>${p?mmss(p.s):''}</span></button></li>`}).join('');
  if(focus>=0) ol.querySelectorAll('button')[focus]?.focus();
}

/* ---------- Reproductor ---------- */
const API=new Promise(ok=>{window.onYouTubeIframeAPIReady=ok});
function carregaAPI(){if(window.YT||$('#ytapi'))return;const s=document.createElement('script');s.id='ytapi';s.src='https://www.youtube.com/iframe_api';document.head.append(s)}
function toca(g,i=0){
  ara={g,i}; sona=true; $('#avis').textContent='';
  const p=g.pistes[i], o=g.o;
  $('#rep').hidden=false; $('#rep').className=g.font;
  $('#r-obra').textContent=comp(o.c).curt+': '+o.titol; $('#r-obra').href='#/obra/'+o.id;
  const mov=p.m<0?(o.movs.length===1?'':'Obra sencera'):g.propi?p.t:o.movs.length>1?o.movs[p.m]:'';
  $('#r-mov').textContent=mov; $('#r-int').textContent=g.interp.map(x=>x.nom).join(', ');
  $('#versio').innerHTML=o.grav.map(x=>`<option value="${x.id}" ${x===g?'selected':''}>${principal(x)}, ${x.any}${x.dor?" · Diapason d'Or":''}</option>`).join('');
  $('#r-font').href=g.font==='ia'?g.enllac:'https://www.youtube.com/watch?v='+p.v;
  $('#r-font').textContent=g.font==='ia'?'Fitxa a Internet Archive':'Obre a YouTube';
  $('#b-ant').disabled=i===0; $('#b-seg').disabled=i===g.pistes.length-1;
  temps(0,p.s);
  if(g.font==='ia'){
    if(ytLlest) yt.pauseVideo();
    au.src=p.u; au.play().catch(e=>{if(e.name==='NotAllowedError')estat(false)});
  }else{
    au.pause(); au.removeAttribute('src');
    tocaYT(p.v);
  }
  if('mediaSession' in navigator&&g.font==='ia'){
    navigator.mediaSession.metadata=new MediaMetadata({title:mov||o.titol,artist:principal(g),album:comp(o.c).curt+': '+o.titol,artwork:[{src:new URL('img/'+o.c+'.jpg',location).href}]});
  }
  estat(true); mida();
}
async function tocaYT(v){
  if(ytLlest) return yt.loadVideoById(v);
  carregaAPI(); await API;
  if(yt) return; // encara es crea: onReady agafa el vídeo actual
  yt=new YT.Player('yt',{width:200,height:200,videoId:v,playerVars:{autoplay:1,controls:0,playsinline:1,rel:0,origin:location.origin},events:{
    onReady(){ytLlest=true;if(ara.g.font!=='yt')return;const p=ara.g.pistes[ara.i];p.v===v?yt.playVideo():yt.loadVideoById(p.v)},
    onStateChange(e){if(ara?.g.font!=='yt')return;if(e.data===1){salts=0;estat(true)}else if(e.data===2)estat(false);else if(e.data===0)seguent()},
    onError(){if(ara?.g.font==='yt')falla('YouTube no deixa reproduir aquest vídeo aquí.')}}});
}
function falla(t){
  const ult=ara.i>=ara.g.pistes.length-1;
  if(ult||++salts>2){salts=0;estat(false);$('#avis').textContent=t+' Prova una altra versió.';mida();return}
  toca(ara.g,ara.i+1); $('#avis').textContent=t+' Hem passat a la part següent.'; mida();
}
function estat(s){sona=s;$('#i-play').setAttribute('d',s?PAUSA:PLAY);$('#b-play').setAttribute('aria-label',s?'Pausa':'Reprodueix');marca()}
function commuta(){
  if(!ara)return;
  if(ara.g.font==='ia') au.paused?au.play():au.pause();
  else if(ytLlest) sona?yt.pauseVideo():yt.playVideo();
}
function seguent(){ara.i<ara.g.pistes.length-1?toca(ara.g,ara.i+1):estat(false)}
function canvia(g){
  if(ara?.g===g) return commuta();
  let i=0;
  if(ara?.g.o===g.o&&!g.propi&&!ara.g.propi){const m=ara.g.pistes[ara.i].m;i=Math.max(0,g.pistes.findIndex(p=>p.m===m))}
  toca(g,i);
}
function temps(t,d){if(!arrossega)$('#pos').value=d?t/d*1000:0;$('#t-ara').textContent=mmss(arrossega?$('#pos').value/1000*d:t);$('#t-tot').textContent=mmss(d)}
const durada=()=>(ara.g.font==='ia'?au.duration:ytLlest&&yt.getDuration())||ara.g.pistes[ara.i].s;
function mida(){document.documentElement.style.setProperty('--rep',$('#rep').hidden?'0px':$('#rep').offsetHeight+'px')}
setInterval(()=>{if(!ara)return;temps(ara.g.font==='ia'?au.currentTime:ytLlest?yt.getCurrentTime()||0:0,durada())},400);
au.onplay=()=>estat(true); au.onplaying=()=>{salts=0};
au.onpause=()=>{if(ara?.g.font==='ia'&&!au.ended)estat(false)};
au.onended=seguent;
au.onerror=()=>{if(ara?.g.font==='ia'&&au.getAttribute('src'))falla('Internet Archive no respon.')};
$('#b-play').onclick=commuta; $('#b-seg').onclick=seguent; $('#b-ant').onclick=()=>toca(ara.g,ara.i-1);
$('#pos').oninput=()=>{arrossega=true};
$('#pos').onchange=e=>{const t=e.target.value/1000*durada();arrossega=false;if(ara.g.font==='ia')au.currentTime=t;else if(ytLlest)yt.seekTo(t,true)};
$('#versio').onchange=e=>canvia(G[e.target.value]);
if('mediaSession' in navigator){const s=navigator.mediaSession;s.setActionHandler('nexttrack',()=>ara&&ara.i<ara.g.pistes.length-1&&seguent());s.setActionHandler('previoustrack',()=>ara&&ara.i&&toca(ara.g,ara.i-1))}
main.addEventListener('click',e=>{
  const b=e.target.closest('button'); if(!b) return;
  if(b.dataset.etapa){const s=$('#etapa-'+b.dataset.etapa);s.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});s.focus({preventScroll:true})}
  else if(b.dataset.nivell){nivell=b.dataset.nivell;try{localStorage.nivell=nivell}catch{}main.querySelectorAll('[data-n]').forEach(d=>d.hidden=d.dataset.n!==nivell);main.querySelectorAll('[data-nivell]').forEach(x=>x.setAttribute('aria-pressed',x===b))}
  else if(b.dataset.p){const g=G[b.dataset.g],i=+b.dataset.p;ara?.g===g&&ara.i===i?commuta():toca(g,i)}
  else if(b.dataset.g) canvia(G[b.dataset.g]);
  else if(b.dataset.m){const g=G[b.dataset.mg];toca(g,Math.max(0,g.pistes.findIndex(p=>p.m===+b.dataset.m)))}
});
addEventListener('resize',mida);

/* ---------- Cerca ---------- */
let index=[];
function tanca(){$('#res').hidden=true;$('#q').value=''}
$('#q').oninput=e=>{
  const q=net(e.target.value).split(/\s+/).filter(Boolean), r=$('#res');
  if(!q.length){r.hidden=true;return}
  const t=index.filter(x=>q.every(w=>x.t.includes(w))).slice(0,12);
  r.innerHTML=t.map(x=>`<a href="${x.h}">${x.n}<small>${x.s}</small></a>`).join('')||'<p>No hi ha cap resultat. Prova amb un cognom o el número de catàleg.</p>';
  r.hidden=false;
};
$('#q').onkeydown=e=>{const a=$('#res a');if(e.key==='Enter'&&a)location.hash=a.getAttribute('href');if(e.key==='Escape')tanca();if(e.key==='ArrowDown'&&a){e.preventDefault();a.focus()}};
$('#res').onkeydown=e=>{const a=document.activeElement;if(e.key==='ArrowDown'){e.preventDefault();a.nextElementSibling?.focus()}if(e.key==='ArrowUp'){e.preventDefault();(a.previousElementSibling||$('#q')).focus()}if(e.key==='Escape'){tanca();$('#q').focus()}};
$('#res').onclick=e=>{if(e.target.closest('a'))tanca()};
document.addEventListener('click',e=>{if(!e.target.closest('.cerca'))$('#res').hidden=true});

Promise.all([fetch('dades.json',{cache:'no-cache'}).then(r=>r.json()),Portada.llest,fetch('guia.json',{cache:'no-cache'}).then(r=>r.json())]).then(([d,,gu])=>{Guia=gu;
  D=d;for(const c of D.compositors){if(c.e)ETAPA_DE[c.id]=c.e;if(!c.mor){c.viu=1;c.mor=new Date().getFullYear()}}
  for(const o of D.obres){o.grav.sort((a,b)=>a.any-b.any);for(const g of o.grav){g.o=o;G[g.id]=g;for(const p of g.interp){const x=I[p.id]??={id:p.id,nom:p.nom,rols:[],grav:[]};if(p.rol&&!x.rols.includes(p.rol))x.rols.push(p.rol);x.grav.push(g)}}}
  index=[...D.compositors.map(c=>({n:c.nom,s:`Compositor, ${vida(c)}`,h:'#/compositor/'+c.id,t:net(c.nom)})),
    ...D.obres.map(o=>({n:o.titol,s:comp(o.c).nom+', '+o.cat,h:'#/obra/'+o.id,t:net([o.titol.replace(/[«»]/g,''),o.titol,o.cat,o.cat.replace(/[\s.]/g,''),comp(o.c).nom,o.genere,...(o.movs.length<15?o.movs:[])].join(' '))})),
    ...Object.values(I).map(p=>({n:p.nom,s:p.rols.join(', ')||'Intèrpret',h:'#/interpret/'+p.id,t:net(p.nom+' '+p.rols.join(' '))}))];
  addEventListener('hashchange',()=>{const era=$('#cv')||$('#arx');ruta();if(era?.isConnected)return;scrollTo(0,0);main.focus({preventScroll:true})}); ruta();
  (window.requestIdleCallback||setTimeout)(carregaAPI);
}).catch(()=>{main.innerHTML='<h1>No s\'han pogut carregar les dades</h1><p class="dades">Torna a carregar la pàgina.</p>'});
