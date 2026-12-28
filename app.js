const $=s=>document.querySelector(s), main=$('#main'), au=$('#au');
const PLAY='M7 4v16l13-8z', PAUSA='M6 4h4v16H6zM14 4h4v16h-4z';
let D, G={}, GK=[], I={}, ara=null, yt=null, ytLlest=false, sona=false, arrossega=false, salts=0;
const net=s=>s.normalize('NFD').replace(/[\u0300-\u036f·]/g,'').toLowerCase();
const mmss=s=>{s=Math.max(0,Math.round(s||0));const h=Math.floor(s/3600),m=Math.floor(s/60)%60;return (h?h+':'+String(m).padStart(2,'0'):m)+':'+String(s%60).padStart(2,'0')};
const perId=(()=>{const M=new WeakMap;return (l,id)=>{let m=M.get(l);if(!m||m.n!==l.length){m=new Map(l.map(x=>[x.id,x]));m.n=l.length;M.set(l,m)}return m.get(id)}})(), // cerca per id en temps constant; es refà si la llista creix
  comp=id=>perId(D.compositors,id), obra=id=>perId(D.obres,id)||(D.alias?.[id]?perId(D.obres,D.alias[id]):undefined);
/* Carpeta de dades (format nou des del 27/12: una sola entrada Anònim i els reculls a D.reculls) */
const DADES='dades/';
const RADIO='radio/';
/* Època d'una obra: la pròpia (obres d'Anònim) o la del compositor */
const epO=o=>o?.e||ETAPA_DE[o?.c]||comp(o?.c)?.e||'';
/* Reculls (format nou): D.reculls [{id,nom,anys,segle,t,e,obres,wd}] */
const recull=id=>D.reculls?.find(r=>r.id===id);
/* Autor d'una obra: «Anònim (atribuïda a X) · Recull» per a les anònimes; si no, el compositor */
const autorO=o=>{const c=comp(o.c);return c?.anonim?[t('Anònim')+(o.atr?' '+t('(atribuïda a {0})',o.atr):''),o.recull?.nom].filter(Boolean).join(' · '):c?.nom||''};
const autorH=o=>{const c=comp(o.c);return c?.anonim?`<p class="autor"><a href="#/compositor/${c.id}">${t('Anònim')}</a>${o.atr?' '+t('(atribuïda a {0})',esc(o.atr)):''}${o.recull?` · <a href="#/recull/${o.recull.id}">${esc(o.recull.nom)}</a>`:''}</p>`:`<a class="autor" href="#/compositor/${c.id}">${c.nom}</a>`};
const romà=n=>[[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']].reduce((s,[v,l])=>{while(n>=v){s+=l;n-=v}return s},'');
const anysR=r=>r.anys?.[0]?(r.anys[0]===r.anys[1]?'c. '+r.anys[0]:r.anys.join('–')):r.segle?t('segle {0}',romà(r.segle)):'';
/* Any d'una obra tal com es mostra: «publ. 1612» si és el de la primera edició, «c. 1612» si és aproximat */
const anyO=o=>o.any?(o.af==='ed'?'publ. ':o.aprox?'c. ':'')+o.any:'';
/* Diapason d'Or d'una gravació: g.dor = "AAAA-MM" (mensual) o "A" + any, p. ex. "A2019" (de l'Année) */
const MESOS=LANG==='en'?['January','February','March','April','May','June','July','August','September','October','November','December']:['gener','febrer','març','abril','maig','juny','juliol','agost','setembre','octubre','novembre','desembre'];
const dorT=d=>!d?'':d[0]==='A'?`Diapason d'Or de l'Année ${d.slice(1)}`:`Diapason d'Or · ${MESOS[+d.slice(5,7)-1]||''} ${d.slice(0,4)}`;
const dorAvis=g=>g?.dor?`<p class="dor">${dorT(g.dor)}</p>`:'';
const dorMarca=g=>g?.dor?` <abbr class="dor-m" title="${dorT(g.dor)}">D'Or</abbr>`:'';
const versions=n=>n===1?t('1 versió'):t('{0} versions',n);
const icona=d=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const enll=p=>`<a href="#/interpret/${p.id}">${p.nom}</a>`+(p.rol?', '+t(p.rol):'');
const principal=g=>g.interp[0].nom;

/* ---------- Textos i enllaços (info/<compositor>.json; a /en/, info-en/<compositor>.json, només quan cal) ---------- */
const INFO={}, informa=c=>INFO[c]??=comp(c)?.anonim?Promise.resolve({}):fetch(`${LANG==='en'?'info-en':'info'}/${c}.json`,{cache:'no-cache'}).then(r=>r.ok?r.json():{}).catch(()=>{delete INFO[c];return {}});
const esc=t=>String(t).replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[m]);
/* Capítols de pòdcasts d'història (historia.allr.cat, o history.allr.cat en anglès) lligats a un compositor (c), recull (r) o època (e) */
let HIST;const hist=()=>HIST??=fetch(`hist/${LANG==='en'?'en':'ca'}.json?v=1`).then(r=>r.ok?r.json():{}).catch(()=>({}));
function histS(tipus,id,on,pos='beforeend'){hist().then(H=>{const l=H[tipus]?.[id];if(!l?.length||!on?.isConnected)return;const w=LANG==='en'?'https://history.allr.cat/':'https://historia.allr.cat/';
  if(tipus==='c'){on.insertAdjacentHTML(pos,`<details><summary>${t("Pòdcasts d'història")} <span>${l.length}</span></summary><ul>${l.map(([k,ti,f])=>`<li>${fora(w+'#cap='+encodeURIComponent(k),esc(ti))}<small>${esc(f)}</small></li>`).join('')}</ul><p class="font">${t("Capítols d'{0}",fora(w,w.slice(8,-1)))}</p></details>`);return}
  on.insertAdjacentHTML(pos,`<section class="hist"><h2>${t("Pòdcasts d'història")} <span>${l.length}</span></h2><ul>${l.map(([k,ti,f])=>`<li>${fora(w+'#cap='+encodeURIComponent(k),esc(ti))}<small>${esc(f)}</small></li>`).join('')}</ul><p class="font">${t("Capítols d'{0}",fora(w,w.slice(8,-1)))}</p></section>`)})}
const fora=(u,t)=>`<a href="${esc(u)}" target="_blank" rel="noopener">${t}</a>`;
const LL={ca:'en català',es:'en castellà',en:'en anglès'};
/* Entrada de fitxa: la primera frase de la Viquipèdia, sense els parèntesis (dates, llocs, grafies). Retorna [frase, w sense la frase] */
const treuPar=s=>{let o='',d=0;for(const ch of s){if(ch==='('){d++;continue}if(ch===')'&&d){d--;continue}if(!d)o+=ch}return o.replace(/\s+([,.;:])/g,'$1').replace(/([,;])\1+/g,'$1').replace(/\s{2,}/g,' ').trim()};
const ABR=/(?:^|\s)(?:c|St|Sant|núm|No|op|Op|vol|ca|aC|dC|s|Mr|Dr|Jr|Sr|ed|pp|p|cf|ex|etc|[A-Z])\.$/;
function entrada(w){if(!w?.t)return ['',w];const t=treuPar(w.t).replace(/^([^,]{3,70}), (fou|va ser|és|era|was|is) /,'$1 $2 '),re=/[.!?](?=\s+[A-ZÀ-ÖØ-Ý«"“])/g;let m,a=t,b='';while((m=re.exec(t))){const x=t.slice(0,m.index+1);if(!ABR.test(x)){a=x;b=t.slice(m.index+1).trim();break}}
  if(a.split(/\s+/).length<5)return ['',w];
  const r=b?{...w,t:b}:w.mes?.length?{...w,t:w.mes[0],mes:w.mes.slice(1)}:{...w,t:''};return [a,r]}
const entradaH=w=>{const [a]=entrada(w);return a?`<span lang="${w.tl||w.l}">${esc(a)}</span>`:''};
const viqui=w=>!w?.u?'':!w.t?`<p class="font">${fora(w.u,t('Article a la Viquipèdia'))}${w.l===LANG?'':', '+t(LL[w.l])}</p>`:`<div lang="${w.tl||w.l}"><p>${esc(w.t)}</p>${w.mes?.length?`<details class="resta"><summary lang="${LANG}">${t('Llegeix-ne més')}</summary>${w.mes.map(p=>`<p>${esc(p)}</p>`).join('')}</details>`:''}</div><p class="font">${t(w.tl?'Traduït de la {0}{1}, {2}':'Text de la {0}{1}, {2}',fora(w.u,t('Viquipèdia')),w.l===LANG?'':' '+t(LL[w.l]),fora('https://creativecommons.org/licenses/by-sa/4.0/deed.'+(LANG==='en'?'en':'ca'),'CC BY-SA'))}</p>`;
/* Imatges de Wikimedia Commons: crèdit (autor, llicència, fitxer) d'img/credits.json (compositors) i d'info-i/<intèrpret>.json (intèrprets, amb el text: ca, en) */
let CREDITS;const credits=()=>CREDITS??=fetch('img/credits.json',{cache:'no-cache'}).then(r=>r.ok?r.json():{}).catch(()=>{CREDITS=null;return {}});
const creditH=f=>!f?.u?'':t('Imatge: {0}',[f.a&&!/^(unknown|anonymous|anònim|desconegut)/i.test(f.a)&&esc(f.a),f.lu?fora(f.lu,esc(f.l)):f.l==='Public domain'?t('Domini públic'):esc(f.l||''),fora(f.u,'Wikimedia Commons')].filter(Boolean).join(', '));
const retratF=(c,id)=>{const i=retrat(c.id,`alt="${t('Retrat de {0}',c.nom)}"`,'p');return i?`<figure class="retrat">${i}<figcaption class="font" id="${id}"></figcaption></figure>`:''};
const INFOX={}, informaX=u=>INFOX[u]??=fetch(u,{cache:'no-cache'}).then(r=>r.ok?r.json():{}).catch(()=>{delete INFOX[u];return {}});
const llengua=x=>LANG==='en'?x?.en||x?.ca:x?.ca||x?.en;
/* Omple el que falta si la pàgina encara és la mateixa */
async function completa(c,f){const h=location.hash,d=await informa(c);if(location.hash===h)f(d)}
const plegats=(t,l)=>l?.length?`<details><summary>${t} <span>${l.length}</span></summary><ul>${l.join('')}</ul></details>`:'';
const enllacos=(t,l)=>l?.length?`<h2>${t}</h2><ul>${l.join('')}</ul>`:'';

/* ---------- Pàgines ---------- */
const destaca=(p,q)=>(p.auto||0)-(q.auto||0)||(q.imp||0)-(p.imp||0)||!p.wd-!q.wd||q.grav.length-p.grav.length||(p.any||9e3)-(q.any||9e3);
function inici(){
  const anys=D.obres.filter(o=>o.grav.length).map(o=>o.any).filter(Boolean);
  const fitxa=c=>{const o=D.obres.filter(o=>o.c===c.id).sort(destaca),v=o.slice(0,5).sort((p,q)=>(p.any||9e3)-(q.any||9e3));
    return `<section><a class="cara" href="#/compositor/${c.id}" tabindex="-1" aria-hidden="true">${retrat(c.id,'alt="" loading="lazy"','m')}</a><div><h3><a href="#/compositor/${c.id}">${c.nom}</a></h3><p class="anys">${vida(c)}</p><ul>${v.map(o=>`<li><a href="#/obra/${o.id}">${o.titol}</a></li>`).join('')}</ul>${o.length>5?`<a class="mes" href="#/compositor/${c.id}">${o.length===6?t('1 obra més'):t('{0} obres més',nf(o.length-5))}</a>`:''}</div></section>`};
  const cat=ETAPES.map(e=>`<section class="etapa e-${e.id}" id="etapa-${e.id}" tabindex="-1"><header><h2><a href="#/etapa/${e.id}">${t(e.nom)}</a></h2><p><b>${t(e.anys)}</b> ${t(e.text)}</p></header><div class="cataleg">${D.compositors.filter(c=>ETAPA_DE[c.id]===e.id).sort((p,q)=>p.neix-q.neix).map(fitxa).join('')}</div></section>`).join('');
  main.innerHTML=`<div class="inici"><h1>${t('{0} obres per escoltar, del {1} al {2}',nf(D.obres.filter(o=>o.grav.length).length),Math.min(...anys),Math.max(...anys))}</h1>${Portada.html()}${cat}</div>`;
  Portada.munta();
  return t('Cecília · Arxiu sonor de la música clàssica');
}
const GRUPS=[['Simfonies',['Simfonia']],['Concerts',['Concert']],['Orquestra',['Orquestra']],['Òpera i escena',['Òpera']],['Ballets',['Ballet']],['Cantates',['Cantata']],['Cor i orquestra',['Coral']],['Veu',['Veu','Veu i piano','Veu i orquestra']],['Cambra',['Cambra','Instrument sol']],['Teclat',['Teclat']],['Orgue',['Orgue']]];
const natural=new Intl.Collator('ca',{numeric:true}).compare;
const ordena=l=>l.filter(o=>o.any).length>l.length*.6?l.sort((p,q)=>(p.any||9e3)-(q.any||9e3)||natural(p.cat,q.cat)):l.sort((p,q)=>(!p.cat)-(!q.cat)||natural(p.cat,q.cat)||natural(p.titol,q.titol));
const anyG=g=>g.font==='ia'?String(g.any):g.reed?t('reedició del {0}',g.any):t('disc del {0}',g.any);
const VISTA={}; // filtres de cada compositor, per tornar-hi com estava
/* Ràdio d'un compositor (radio/mini.js, data-rc): només si té 2 obres escoltables o més */
let NESC=null;const nEsc=id=>(NESC??=D.obres.reduce((m,o)=>{if(o.grav.length)m[o.c]=(m[o.c]||0)+1;return m},{}))[id]||0;
const radioC=(c,gran)=>nEsc(c.id)<2?'':`<button class="r-comp${gran?' gran':''}" data-rc="${c.id}" data-rn="${esc(c.curt)}" aria-label="${t("Ràdio: obres de {0} a l'atzar",esc(c.curt))}"${gran?'':` title="${t("Ràdio: obres de {0} a l'atzar",esc(c.curt))}"`}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg>${gran?`<span>${c.anonim?t('Ràdio de reculls i tradicions'):t("Escolta'n obres a l'atzar")}</span>`:''}</button>`;
const vida=c=>c.anonim?'':c.recull?`c. ${c.neix}`:c.viu?t('n. {0}',c.neix):`${c.neix}–${c.mor}`;
const fila=(o,qui)=>`<li><span>${anyO(o)}</span><a href="#/obra/${o.id}"><b>${o.titol}</b>${qui?` <small>${comp(o.c).curt}</small>`:''}${o.cat?` <small>${o.cat}</small>`:''}</a><span>${o.grav.length>1?versions(o.grav.length):o.grav.length?principal(o.grav[0]):`<i class="sv">${t('sense versió')}</i>`}</span></li>`;
/* Catàleg amb filtres i cronologia: el d'un compositor o el d'una etapa */
function Cataleg(id,c,O){
  O.sort(destaca);const S=VISTA[id]??={c:new Set,t:new Set,i:new Set,q:'',ordre:'tipus',anys:null,rang:null}, qui=c.etapa?D.compositors.filter(x=>O.some(o=>o.c===x.id)):[];
  const tipus=GRUPS.map(([nom,gs])=>({nom,obres:O.filter(o=>gs.includes(o.genere))})).filter(g=>g.obres.length); tipus.forEach(g=>g.obres.forEach(o=>o.g=g.nom));
  const ins=D.instruments.map((n,i)=>[i,n]).filter(([i])=>O.some(o=>o.ins.includes(i))), amb=O.filter(o=>o.any).length, linia=amb>4;
  const obresN=n=>n===1?t('1 obra'):t('{0} obres',nf(n)), boto=(k,v,n)=>`<button data-f="${k}" data-k="${v}" aria-pressed="false">${n} <small></small></button>`;
  const html=`<section class="cataleg-c"><div class="cc-cap"><h2>${c.etapa?t('Tot el catàleg: '):''}${obresN(O.length)}</h2>${linia?`<p id="estat-l" class="estat-l"></p><div class="zooms"><button id="l-mes" aria-label="${t('Apropa la cronologia')}">+</button><button id="l-menys" aria-label="${t('Allunya la cronologia')}">−</button><button id="l-tot">${c.etapa?t('Tota l\'etapa'):t('Tota la vida')}</button></div>`:''}</div>
  ${linia?`<canvas id="linia" tabindex="0" role="img" title="${t('Clica una etapa o un any per apropar-t\'hi')}" aria-label="${t("Obres de {0} per tipus i any. Fletxes per moure's, més i menys per fer zoom. La mateixa informació és a la llista de sota.",c.curt)}"></canvas>`:''}
  <div class="filtres"><label class="filtra"><span>${t('Cerca')}</span><input id="filtra" type="search" autocomplete="off" placeholder="${t('Títol, catàleg o intèrpret')}"></label>
  ${qui.length?`<div class="fg" role="group" aria-label="${t('Compositor/a')}"><span>${t('Compositor/a')}</span><div><button data-tot="c" aria-pressed="true">${t('Tots')}</button>${qui.map(x=>boto('c',x.id,x.curt)).join('')}</div></div>`:''}
  ${tipus.length>1?`<div class="fg" role="group" aria-label="${t("Tipus d'obra")}"><span>${t('Tipus')}</span><div><button data-tot="t" aria-pressed="true">${t('Tots')}</button>${tipus.map(g=>boto('t',g.nom,t(g.nom))).join('')}</div></div>`:''}
  ${ins.length>1?`<div class="fg" role="group" aria-label="${t('Instruments')}"><span>${t('Instruments')}</span><div><button data-tot="i" aria-pressed="true">${t('Tots')}</button>${ins.map(([i,n])=>boto('i',i,t(n))).join('')}</div></div>`:''}
  <div class="fg" role="group" aria-label="${t('Ordre')}"><span>${t('Endreça per')}</span><div class="ordre">${[['tipus','Tipus'],['etapa','Etapa'],['any','Any']].map(([k,n])=>`<button data-o="${k}">${t(n)}</button>`).join('')}</div></div></div>
  <div class="resum"><p id="resum" role="status"></p><button id="neteja" hidden>${t('Treu els filtres')}</button></div><div id="llista"></div></section>`;
  function munta(){
  const f=$('#filtra'); f.value=S.q;
  for(const o of O) o.net??=net([comp(o.c).nom,o.titol.replace(/[«»"]/g,''),o.cat,o.cat.replace(/[ .]/g,''),...o.grav.map(principal)].join(' '));
  const passa=(o,menys)=>(menys==='c'||!S.c.size||S.c.has(o.c))&&(menys==='t'||!S.t.size||S.t.has(o.g))&&[...S.i].every(i=>o.ins.includes(i))&&(menys==='a'||!S.anys||o.any>=S.anys[0]&&o.any<=S.anys[1])&&net(S.q).split(/\s+/).every(w=>o.net.includes(w));
  const L=linia&&Linia($('#linia'),{c,files:tipus,rang:S.rang,canvi(a,r){S.rang=a&&r;if(String(a)!==String(S.anys)){S.anys=a;refes(true)}},tria(g){S.t=new Set([g.nom]);refes()},estat(x){$('#estat-l').textContent=x||''}});
  function refes(nomesAnys){
    const v=O.filter(o=>passa(o)), filtrat=S.c.size||S.t.size||S.i.size||S.anys||S.q.trim();
    if(L&&!nomesAnys)L.filtra(o=>passa(o,'a'));
    main.querySelectorAll('[data-tot]').forEach(b=>b.setAttribute('aria-pressed',!S[b.dataset.tot].size));
    main.querySelectorAll('[data-f]').forEach(b=>{const t=b.dataset.f!=='i',k=t?b.dataset.k:+b.dataset.k,on=S[b.dataset.f].has(k),n=t?O.filter(o=>(b.dataset.f==='t'?o.g:o.c)===k&&passa(o,b.dataset.f)).length:v.filter(o=>o.ins.includes(k)).length;b.setAttribute('aria-pressed',on);b.disabled=!n&&!on;b.querySelector('small').textContent=n});
    main.querySelectorAll('[data-o]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.o===S.ordre));
    const sd=S.anys?O.filter(o=>!o.any&&passa(o,'a')).length:0;
    $('#resum').textContent=(filtrat?(v.length?`${obresN(v.length)}${S.anys?' '+(S.anys[0]===S.anys[1]?t('del {0}',S.anys[0]):t('del {0} al {1}',S.anys[0],S.anys[1])):''}`:t('No hi ha cap obra amb aquests filtres'))+(sd?`. ${sd===1?t('N\'hi ha 1 més sense data'):t("N'hi ha {0} més sense data",sd)}`:'')+'.':amb<O.length&&S.ordre!=='tipus'?t('{0} de les {1} obres tenen data coneguda.',nf(amb),nf(O.length)):'');
    $('#neteja').hidden=!filtrat;
    const G=new Map, posa=(k,e,o)=>{G.has(k)||G.set(k,{e,l:[]});G.get(k).l.push(o)};
    if(S.ordre==='tipus') for(const g of tipus) for(const o of ordena(g.obres.filter(o=>passa(o)))) posa(g.nom,'',o);
    else for(const o of v.sort((p,q)=>(p.any||9e3)-(q.any||9e3)||natural(p.cat,q.cat))){
      if(!o.any) posa('Sense data','',o);
      else if(S.ordre==='etapa'){const e=etapaAny(o.any);posa(e.nom,e.anys,o)}
      else{const d=Math.floor(o.any/10)*10;posa(`${d}–${d+9}`,c.etapa?'':t('de {0} a {1} anys',Math.max(0,d-c.neix),Math.min(d+9,c.mor)-c.neix),o)}}
    $('#llista').innerHTML=[...G].map(([n,{e,l}])=>`<details class="grup" ${filtrat||S.ordre!=='tipus'&&n!=='Sense data'||l.length<=16||O.length<=40?'open':''}><summary><h3>${t(n)}</h3><span>${l.length}${e?`, ${e}`:''}</span></summary><ul class="llista obres">${l.map(o=>fila(o,qui.length)).join('')}</ul></details>`).join('');
  }
  f.oninput=()=>{S.q=f.value;refes()};
  $('.filtres').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.o)S.ordre=b.dataset.o;else if(b.dataset.tot)S[b.dataset.tot].clear();else{const s=S[b.dataset.f],k=b.dataset.f!=='i'?b.dataset.k:+b.dataset.k;s.delete(k)||s.add(k)}refes()};
  $('#neteja').onclick=()=>{S.c.clear();S.t.clear();S.i.clear();S.q=f.value='';S.anys=S.rang=null;L&&L.tot();refes();f.focus({preventScroll:true})};
  if(L){$('#l-mes').onclick=()=>L.zoom(.6);$('#l-menys').onclick=()=>L.zoom(1.6);$('#l-tot').onclick=L.tot}
  refes();
  }
  return {html,munta};
}
function compositor(id){
  const c=comp(id); if(!c) return noHiEs();
  if(c.anonim) return anonimP(c);
  const con=D.compositors.filter(x=>x!==c&&x.neix<c.mor&&x.mor>c.neix).map(x=>`<a href="#/compositor/${x.id}">${x.curt}</a>`);
  const cat=Cataleg(id,c,D.obres.filter(o=>o.c===id));
  main.innerHTML=`<article class="fitxa">${retratF(c,'credit')}<div><h1>${c.nom}</h1><p class="dades">${vida(c)}, ${c.lloc}${ETAPES.find(e=>e.id===ETAPA_DE[c.id])?` · <a class="sub" href="#/etapa/${ETAPA_DE[c.id]}">${t(ETAPES.find(e=>e.id===ETAPA_DE[c.id]).nom)}</a>`:''}</p>${radioC(c,true)}<p class="prosa" id="entrada"></p><div class="wiki" id="wiki"></div>${con.length?`<p class="dades">${t('Van coincidir en vida: ')}${con.join(', ')}</p>`:''}</div><aside class="mes-info" id="mes-info"></aside></article>
  ${cat.html}`;
  cat.munta();
  if(RETRATS.has(id))credits().then(C=>{const e=$('#credit');if(e&&C[id])e.innerHTML=creditH(C[id])});
  completa(id,async d=>{if(!d.bio?.t){const h=location.hash,x=llengua(await informaX(`info-c/${id}.json`));if(location.hash!==h)return;if(x)d={...d,bio:x}}const [a,r]=entrada(d.bio);$('#entrada').innerHTML=entradaH(d.bio);$('#wiki').innerHTML=viqui(r);
    $('#mes-info').innerHTML=plegats(t('Webs i arxius'),d.webs?.map(w=>`<li>${fora(w.u,esc(w.n))}</li>`))+plegats(t('Llibres i pel·lícules'),d.mes?.map(m=>`<li>${fora(m.u,esc(m.n))}<small>${[m.q,m.d].filter(Boolean).map(esc).join(', ')}</small></li>`))+plegats(t('Guies i crítiques'),d.guies?.map(g=>`<li>${fora(g.u,esc(g.e))}<small>${esc(g.m)}</small></li>`));histS('c',id,$('#mes-info'))});
  return c.nom;
}
/* Anònim (format nou): en lloc de biografia, els reculls amb les seves obres; després, el catàleg de sempre */
function anonimP(c){
  const O=D.obres.filter(o=>o.c===c.id), R=(D.reculls||[]).map(r=>({r,O:O.filter(o=>o.recull?.id===r.id)})).filter(x=>x.O.length), N=6;
  const ord=l=>l.slice().sort((a,b)=>(b.sencer||0)-(a.sencer||0)||(a.recull_ordre||9e3)-(b.recull_ordre||9e3)||a.titol.localeCompare(b.titol,'ca'));
  const cat=Cataleg(c.id,c,O);
  main.innerHTML=`<div class="ep an-cap"><h1>${c.nom}</h1><p class="dades">${t('{0} obres',milP(O.length))}${R.length?` · ${R.length} <a class="sub" href="#/reculls">${t('reculls i tradicions')}</a>`:''}</p>${radioC(c,true)}</div>
  ${R.length?`<section class="an-r"><h2>${t('Reculls i tradicions')}</h2><ol class="an-rl">${R.map(({r,O})=>`<li class="e-${r.e}"><h3><a href="#/recull/${r.id}">${esc(r.nom)}</a></h3><p class="dades">${[anysR(r),D.territoris?.[r.t],ETAPES.find(e=>e.id===r.e)?.nom].filter(Boolean).map(x=>esc(t(x))).join(' · ')}</p><ul>${ord(O).slice(0,N).map(o=>`<li><a href="#/obra/${o.id}">${esc(o.titol)}</a><small>${o.grav.length?versions(o.grav.length):t('sense versió')}</small></li>`).join('')}</ul>${O.length>N?`<a class="an-mes" href="#/recull/${r.id}">${t('Les {0} obres',O.length)}</a>`:''}</li>`).join('')}</ol></section>`:''}
  ${cat.html}`;
  cat.munta();
  return c.nom;
}
/* ---------- Guia: textos per nivells (guia.json) ---------- */
let Guia={etapes:{},obres:{}}, nivell=(()=>{try{return localStorage.nivell}catch{}})()||'basic';
const NIVELLS=[['basic','Bàsic'],['mitja','Mitjà'],['expert','Expert']];
const pnivell=(k,v)=>`<div data-n="${k}" ${k===nivell?'':'hidden'}>${[v].flat().map(t=>`<p>${t}</p>`).join('')}</div>`;
const perNivells=x=>NIVELLS.map(([k])=>pnivell(k,x[k])).join('');
const tria3=()=>`<div class="nivells" role="group" aria-label="${t('Nivell dels textos')}">${NIVELLS.map(([k,n])=>`<button data-nivell="${k}" aria-pressed="${k===nivell}">${t(n)}</button>`).join('')}</div>`;
/* Versió per clau: «#n» = índex únic a GK (robust si dues versions comparteixen id); si no, l'id (guia.json) */
const GV=s=>s==null?null:s[0]==='#'?GK[+s.slice(1)]:G[s];
const tocaP=(g,i,nom)=>`<button class="toca" data-g="${g}" data-p="${i}" aria-label="${nom}">${icona(PLAY)}</button>`;
const fonts=l=>`<p class="font">${t('Fonts: ')}${l.map(([n,u])=>fora(u,n)).join('; ')}</p>`;
/* Pàgina d'època: dades, sense itineraris. Ràdio de l'època: radio/mini.js (data-re o Radio.epoca) */
const milP=n=>LANG==='en'?nf(n):String(n).replace(/\B(?=(\d{3})+(?!\d))/g,'.');
/* Imatge de capçalera de cada època: img/epoques/<id>.webp (1600×560), crèdits a credits.json */
const EP_POS={medieval:'50% 30%',renaixement:'50% 25%',barroc:'50% 35%',classicisme:'50% 30%',romanticisme:'50% 25%',tarda:'50% 32%'};
let EPC=null;const creditsEp=()=>EPC??=fetch('img/epoques/credits.json').then(r=>r.json()).catch(e=>{EPC=null;throw e});
const deEp=e=>({medieval:"de l'Edat mitjana",'segle-xx':'dels segles XX i XXI'})[e.id]||'del '+e.nom;
function etapa(id){
  const e=ETAPES.find(e=>e.id===id); if(!e) return noHiEs();
  const O=D.obres.filter(o=>epO(o)===id), esc1=O.filter(o=>o.grav.length), i=ETAPES.indexOf(e);
  const per=(l,f)=>{const m=new Map;for(const o of l){const k=f(o);if(k!=null&&k!=='')m.set(k,(m.get(k)||0)+1)}return [...m].sort((a,b)=>b[1]-a[1])};
  const nC=per(O,o=>o.c), nE=new Map(per(esc1,o=>o.c)), cs=nC.map(([c,n])=>({c:comp(c),n,s:nE.get(c)||0})).filter(x=>x.c);
  const top=esc1.slice().sort((a,b)=>b.grav.length-a.grav.length||(a.any||9999)-(b.any||9999)).slice(0,20);
  const barres=(l,href,nom)=>{const mx=l[0]?.[1]||1;return `<ul class="ep-bar">${l.map(([k,n])=>`<li><a href="${href(k)}"><span>${esc(nom(k))}</span><i><i style="width:${Math.max(1,n/mx*100)}%"></i></i><b>${milP(n)}</b></a></li>`).join('')}</ul>`};
  const tip=per(O,o=>o.genere), ter=per(O,o=>comp(o.c)?.t), MT=12;
  const ord=(()=>{try{return localStorage.epOrd==='any'?'any':'esc'}catch{return 'esc'}})();
  const llista=o=>cs.slice().sort(o==='any'?(a,b)=>(a.c.neix??0)-(b.c.neix??0):(a,b)=>b.s-a.s||b.n-a.n).map(({c,n,s})=>`<li><a href="#/compositor/${c.id}"><b>${esc(c.curt)}</b><small>${vida(c)}</small></a><span class="ep-n" title="${t('{0} obres escoltables de {1}',milP(s),milP(n))}">${milP(s)} <small>${t('de {0}',milP(n))}</small></span>${radioC(c)}</li>`).join('');
  const pos=EP_POS[e.id]||'50% 50%';
  main.innerHTML=`<div class="ep e-${e.id}"><figure class="ep-img"><img src="img/epoques/${e.id}.webp?v=2" alt="" width="1600" height="560" decoding="async" fetchpriority="high" style="object-position:${pos}" onerror="this.parentNode.remove()"><figcaption id="ep-cr"></figcaption></figure><p class="ep-sup"><a href="#/explorador/e=${e.id}">${t('Explorador')}</a> › ${t('Època')}</p><h1>${t(e.nom)}</h1>
  <p class="dades">${t(e.anys)} · ${t('{0} obres',milP(O.length))} · ${t('{0} escoltables',milP(esc1.length))} · ${t('{0} compositors/es',milP(cs.filter(x=>!x.c.anonim).length))}</p><p class="ep-txt">${t(e.text)}</p>${e.w?`<p class="font">${t('Text de la {0}{1}, {2}',fora(LANG==='en'?'https://en.wikipedia.org/wiki/'+e.wen:'https://ca.wikipedia.org/wiki/'+e.w,t('Viquipèdia')),'',fora('https://creativecommons.org/licenses/by-sa/4.0/deed.'+(LANG==='en'?'en':'ca'),'CC BY-SA'))}</p>`:''}
  <div class="ep-acc">${esc1.length?`<button class="r-comp gran" data-re="${e.id}" data-rn="${esc(e.nom)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg><span>${t('Ràdio {0}',deEp(e),t(e.nom))}</span></button>`:''}<a href="radio/#mida=1&epoca=${e.id}" data-mida data-mida-ep="${e.id}">${t('Ràdio a mida')}</a><a href="#/explorador/e=${e.id}">${t("Obre-la a l'Explorador")}</a><a href="#/cronologia/compositors/ep-${e.id}">${t('Situa-la a la Cronologia')}</a></div>
  <section><h2>${t('Compositors i compositores')} <span>${cs.filter(x=>!x.c.anonim).length}</span></h2><p class="ep-ord" role="group" aria-label="${t('Ordre')}">${t('Ordena per')} <button data-ord="esc" aria-pressed="${ord==='esc'}">${t('obres escoltables')}</button><button data-ord="any" aria-pressed="${ord==='any'}">${t('any de naixement')}</button><span class="ep-lleg">${t("Xifres: obres escoltables, de totes les de l'arxiu")}</span></p><ol class="ep-comp">${llista(ord)}</ol></section>
  ${top.length?`<section><h2>${t('Les més enregistrades')}</h2><ol class="ep-top">${top.map(o=>`<li><a href="#/obra/${o.id}">${esc(o.titol)}</a><small>${[comp(o.c)?.curt,o.cat,anyO(o)].filter(Boolean).join(' · ')}</small><span>${t('{0} versions',o.grav.length)}</span></li>`).join('')}</ol></section>`:''}
  <div class="ep-dos"><section><h2>${t('Per tipus')}</h2>${barres(tip.slice(0,MT),k=>`#/explorador/e=${e.id}&t=${encodeURIComponent(k)}`,k=>t(k))}${tip.length>MT?`<p class="ep-mes"><a href="#/explorador/e=${e.id}">${t("{0} tipus més a l'Explorador",tip.length-MT)}</a></p>`:''}</section>
  <section><h2>${t('Per territori')}</h2>${barres(ter,k=>`#/explorador/e=${e.id}&tr=${k}`,k=>D.territoris[k]?t(D.territoris[k]):'—')}</section></div>
  <nav class="veines">${i?`<a href="#/etapa/${ETAPES[i-1].id}">${t('Abans: ')}${t(ETAPES[i-1].nom)}</a>`:'<span></span>'}${ETAPES[i+1]?`<a href="#/etapa/${ETAPES[i+1].id}">${t('Després: ')}${t(ETAPES[i+1].nom)}</a>`:''}</nav></div>`;
  histS('e',e.id,main.querySelector('.veines'),'beforebegin');
  creditsEp().then(c=>{const x=c[e.id],f=$('#ep-cr');if(x&&f&&f.isConnected)f.innerHTML=`<a href="${x.url}" target="_blank" rel="noopener">${esc(x.curt||x.autor)}, ${esc(x.titol)}, ${x.any} · Wikimedia Commons</a>`}).catch(()=>{});
  main.querySelector('.ep-ord').onclick=ev=>{const b=ev.target.closest('[data-ord]');if(!b)return;try{localStorage.epOrd=b.dataset.ord}catch{};main.querySelectorAll('[data-ord]').forEach(x=>x.setAttribute('aria-pressed',x===b));main.querySelector('.ep-comp').innerHTML=llista(b.dataset.ord)};
  return t(e.nom);
}
/* Taula per comparar versions: una fila per moviment, una columna per versió, barres proporcionals a la durada */
function compara(o){
  const V=o.grav.filter(g=>!g.propi&&g.pistes.length>1); if(V.length<2||o.movs.length<2) return '';
  const s=(g,i)=>g.pistes.find(p=>p.m===i)?.s;
  return `<section class="compara"><h2>${t('Compara-les')}</h2><p class="ajuda">${t('Clica una durada per escoltar aquell moviment en aquella versió.')}</p><div class="corre-t"><table><thead><tr><th></th>${V.map(g=>`<th scope="col">${principal(g)}<small>${anyG(g)}</small></th>`).join('')}</tr></thead><tbody>${o.movs.map((n,i)=>{const M=Math.max(...V.map(g=>s(g,i)||0));return `<tr><th scope="row">${n}</th>${V.map(g=>{const t=s(g,i);return `<td>${t?`<button data-g="${g.id}" data-p="${g.pistes.findIndex(p=>p.m===i)}" aria-label="${n}, ${principal(g)}, ${mmss(t)}"><i style="width:${t/M*100}%"></i><span>${mmss(t)}</span></button>`:''}</td>`}).join('')}</tr>`}).join('')}</tbody></table></div></section>`;
}
function paginaObra(id){
  const o=obra(id); if(!o) return noHiEs();
  const G2=Guia.obres[id], c=comp(o.c), a=1905, b=2025, x=y=>(y-a)/(b-a)*100;
  main.innerHTML=`<div class="obra-cap">${autorH(o)}<h1>${o.titol}</h1><p class="dades">${[o.cat,anyO(o)].filter(Boolean).join(', ')}${o.wd?` <a class="alcrono" href="#/cronologia/compositors/${o.wd[0]}">${t('Mira-la a la cronologia')}</a>`:''}</p>${!G2?'<p class="prosa" id="entrada"></p>':''}${G2?`${tria3()}<div class="prosa">${perNivells(G2)}</div>`:''}${G2?'':'<div class="wiki" id="wiki"></div>'}</div>
  ${G2?`<section class="parts"><h2>${t("Què has d'escoltar")}</h2><ol>${o.movs.map((n,i)=>`<li>${tocaP(G2.millor,i,t('Escolta {0}',n))}<div><h3>${n}</h3>${perNivells(G2.parts[i])}</div></li>`).join('')}</ol></section>`:''}
  <div class="eix" aria-label="${t('Versions per any')}">${[1925,1950,1975,2000].map(y=>`<span style="left:${x(y)}%">${y}</span>`).join('')}${o.grav.filter(g=>!g.reed).map(g=>`<button class="${g.font}" data-g="#${g.k}" style="left:${x(g.any)}%" aria-label="${t('Escolta {0}',principal(g)+', '+g.any)}"><em>${principal(g)}, ${g.any}</em></button>`).join('')}</div>
  <div class="full"><div><h2>${t('Versions')}</h2>${o.grav.map(g=>`<div class="ver" data-v="#${g.k}"><button class="toca" data-g="#${g.k}" aria-label="${t('Escolta {0}',principal(g)+', '+g.any)}">${icona(PLAY)}</button><div>${dorAvis(g)}<span class="any">${g.font==='ia'?t('{0}, àudio lliure',g.any):[anyG(g),g.segell,'YouTube'].filter(Boolean).join(', ')}</span><span class="qui">${enll(g.interp[0])}</span><span class="amb">${g.interp.slice(1).map(enll).join('; ')}</span>${G2?.versions[g.id]?`<span class="nota">${G2.versions[g.id]}</span>`:g.nota?`<span class="nota">${g.nota}</span>`:''}</div></div>`).join('')}</div>
  <div><h2>${t('Parts')}</h2><p class="ajuda" id="ajuda"></p><ol class="movs" id="movs"></ol></div></div>${compara(o)}${G2?`<p class="prosa prova"><b>${t('Prova això.')}</b> ${G2.prova}</p><section class="despres"><h2>${t('I després')}</h2><ul>${G2.despres.map(([k,t])=>`<li><a href="#/obra/${k}"><b>${obra(k).titol}</b></a>, ${comp(obra(k).c).curt}<br>${t}</li>`).join('')}</ul></section>`:''}<section class="critiques" id="critiques"></section>${G2?fonts(G2.fonts):''}`;
  if(!o.grav.length){main.querySelector('.eix')?.remove();main.querySelector('.full').outerHTML=`<p class="sense-v">${t('Encara no n\'hem trobat cap versió per escoltar.')}</p>`}
  completa(c.id,d=>{const x=d.obres?.[id];if(!x)return;if(!G2){const [a,r]=entrada(x);$('#entrada').innerHTML=entradaH(x);$('#wiki').innerHTML=viqui(r)}$('#critiques').innerHTML=enllacos(t('Crítiques i guies de discos'),x.r?.map(g=>`<li>${fora(g.u,esc(g.m))}<small>${esc(g.e[0].toUpperCase()+g.e.slice(1))}</small></li>`))});
  return o.titol+', '+(o.recull?.nom||c.curt);
}
/* ---------- Intèrprets: cerca, rol i ordre a l'adreça (#/interprets/q=…&rol=…&o=…), llista pintada per trams ---------- */
const ORD_I=[['cog','Cognom A–Z'],['ver','Més versions'],['obr','Més obres'],['epo','Època']].map(([k,n])=>[k,t(n)]);
function interprets(){
  const q0=new URLSearchParams((location.hash.split('/')[2]||'')),S={q:q0.get('q')||'',rol:q0.get('rol')||'',o:ORD_I.some(x=>x[0]===q0.get('o'))?q0.get('o'):'cog'};
  const L=Object.values(I);
  for(const p of L)if(!p.t){p.t=net(p.nom+' '+p.rols.join(' '));p.nv=p.grav.length;p.no=new Set(p.grav.map(g=>g.o.id)).size;
    const e={};for(const g of p.grav){const x=epO(g.o);if(x)e[x]=(e[x]||0)+1}const m=Object.entries(e).sort((a,b)=>b[1]-a[1])[0];p.ep=m?m[0]:'';p.ei=m?ETAPES.findIndex(x=>x.id===m[0]):99}
  const RC={};for(const p of L)for(const r of p.rols)RC[r]=(RC[r]||0)+1;
  const ROLS=Object.entries(RC).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'ca'));
  const fmt=nf,etN=id=>t(ETAPES.find(e=>e.id===id)?.nom||'');
  main.innerHTML=`<h1>${t('Intèrprets')}</h1><div class="in-barra"><input id="in-q" type="search" placeholder="${t('Cerca un intèrpret')}" autocomplete="off" aria-label="${t('Cerca un intèrpret')}" value="${esc(S.q)}">
    <div class="in-pop"><button class="in-bt" id="in-rb" aria-haspopup="listbox" aria-expanded="false"></button><div class="in-pan" id="in-rp" role="listbox" hidden></div></div>
    <div class="in-pop"><button class="in-bt" id="in-ob" aria-haspopup="listbox" aria-expanded="false"></button><div class="in-pan" id="in-op" role="listbox" hidden></div></div>
    <span class="in-n" id="in-n" aria-live="polite"></span></div><ol class="in-ll" id="in-ll"></ol><div id="in-mes"></div>`;
  const ll=$('#in-ll');let res=[],fet=0,obs;
  const desa=()=>{const p=new URLSearchParams();if(S.q)p.set('q',S.q);if(S.rol)p.set('rol',S.rol);if(S.o!=='cog')p.set('o',S.o);history.replaceState(null,'','#/interprets'+(p.size?'/'+p.toString():''))};
  const fila=p=>`<li><a href="#/interpret/${p.id}"><span class="in-nom">${esc(p.nom)}</span>${p.rols.length?`<small>${esc(p.rols.slice(0,3).map(r=>t(r)).join(', '))}</small>`:''}</a><span class="in-x">${p.nv===1?t('1 versió'):t('{0} versions',fmt(p.nv))}${p.no!==p.nv?` · ${p.no===1?t('1 obra'):t('{0} obres',fmt(p.no))}`:''}${p.ep?` · ${esc(etN(p.ep))}`:''}</span></li>`;
  const tram=()=>{const fi=Math.min(res.length,fet+(fet?300:150));ll.insertAdjacentHTML('beforeend',res.slice(fet,fi).map(fila).join(''));fet=fi;if(fet>=res.length)obs?.disconnect()};
  const botons=()=>{$('#in-rb').innerHTML=`<span>${t('Rol: ')}${esc(t(S.rol||'Tots'))}</span>${FLETXA_I}`;$('#in-rb').classList.toggle('on',!!S.rol);$('#in-ob').innerHTML=`<span>${t('Ordre: ')}${ORD_I.find(x=>x[0]===S.o)[1]}</span>${FLETXA_I}`};
  const pinta=()=>{const w=net(S.q).split(/\s+/).filter(Boolean);
    res=L.filter(p=>(!S.rol||p.rols.includes(S.rol))&&w.every(x=>p.t.includes(x)));
    const cmp={cog:(a,b)=>cognom(a).localeCompare(cognom(b),'ca'),ver:(a,b)=>b.nv-a.nv||cognom(a).localeCompare(cognom(b),'ca'),obr:(a,b)=>b.no-a.no||b.nv-a.nv,epo:(a,b)=>a.ei-b.ei||b.nv-a.nv}[S.o];
    res.sort(cmp);$('#in-n').textContent=res.length===1?t('1 intèrpret'):t('{0} intèrprets',fmt(res.length));
    ll.innerHTML='';fet=0;obs?.disconnect();tram();botons();
    if(fet<res.length){obs=new IntersectionObserver(e=>{if(e[0].isIntersecting)tram()},{rootMargin:'800px'});obs.observe($('#in-mes'))}
    if(!res.length)ll.innerHTML=`<li class="in-buit">${t('Cap intèrpret amb aquesta cerca.')}</li>`;desa()};
  const tanca=()=>{for(const [b,p] of [['#in-rb','#in-rp'],['#in-ob','#in-op']]){$(p).hidden=true;$(b).setAttribute('aria-expanded','false')}};
  const obre=(b,p,ops,act,tria)=>{const ob=!$(p).hidden;tanca();if(ob)return;
    $(p).innerHTML=ops.map(([v,n,c])=>`<button role="option" data-v="${esc(v)}" aria-selected="${v===act}">${esc(n)}${c!=null?`<small>${fmt(c)}</small>`:''}</button>`).join('');
    $(p).hidden=false;$(b).setAttribute('aria-expanded','true');($(p).querySelector('[aria-selected=true]')||$(p).firstChild)?.focus();
    $(p).onclick=e=>{const x=e.target.closest('button');if(!x)return;tria(x.dataset.v);tanca();$(b).focus();pinta()};
    $(p).onkeydown=e=>{const bs=[...$(p).children],i=bs.indexOf(document.activeElement);if(e.key==='ArrowDown'){e.preventDefault();bs[Math.min(i+1,bs.length-1)]?.focus()}else if(e.key==='ArrowUp'){e.preventDefault();bs[Math.max(i-1,0)]?.focus()}else if(e.key==='Escape'){tanca();$(b).focus()}else if(e.key==='Tab')tanca()}};
  $('#in-rb').onclick=()=>obre('#in-rb','#in-rp',[['',t('Tots'),L.length],...ROLS.map(([r,c])=>[r,t(r),c])],S.rol,v=>S.rol=v);
  $('#in-ob').onclick=()=>obre('#in-ob','#in-op',ORD_I.map(([v,n])=>[v,n]),S.o,v=>S.o=v);
  let tm;$('#in-q').oninput=e=>{clearTimeout(tm);tm=setTimeout(()=>{S.q=e.target.value;pinta()},120)};
  const fora=e=>{if(!document.contains($('#in-rb')))return removeEventListener('click',fora,true);if(!e.target.closest('.in-pop'))tanca()};addEventListener('click',fora,true);
  pinta();
  return t('Intèrprets');
}
/* ---------- Com funciona: text fix; les xifres surten de les dades carregades ---------- */
function comFunciona(){
  const f=nf,ob=D.obres,ev=ob.filter(o=>o.grav.length).length,nv=ob.reduce((s,o)=>s+o.grav.length,0);
  main.innerHTML=LANG==='en'?`<article class="cf">
<h1>How it works</h1>
<p>Cecília is a classical music sound archive. It brings together <a href="#/compositors">${f(D.compositors.filter(c=>!c.anonim).length)} composers</a> from <a href="#/epoques">${f(ETAPES.length)} periods</a> and <a href="#/explorador/nv=2">${f(ob.length)} works</a>, from the Middle Ages to today. For <a href="#/explorador/nv=2&amp;v=1">${f(ev)} works</a> there is at least one recording to listen to, and in total there are <a href="#/versions">${f(nv)} recordings</a>, with <a href="#/interprets">${f((D.interprets||[]).length)} performers</a>.</p>
<h2>Where the data comes from</h2>
<ul>
<li><b>Composers and works.</b> Open Opus and Wikidata, with corrections made by hand. They provide the years, places, periods and catalogue numbers.</li>
<li><b>Recordings.</b> Albums released by record labels, streamed from YouTube. Only tracks that YouTube identifies as released by the label and that can be played outside YouTube are included. A few recordings are free audio from Internet Archive, from albums released before 1963.</li>
<li><b>Diapason d'Or.</b> Awards from Diapason magazine, compiled from diapasonmag.fr and the French Wikipedia.</li>
<li><b>Biographies and descriptions.</b> Wikipedia. The portraits are from Wikimedia Commons.</li>
</ul>
<h2>The views</h2>
<ul>
<li><b>Explorer.</b> You choose a period, a composer and a work, and then a recording. Each column filters the next. On mobile, each choice takes you to the next level, and the back button returns to the previous one.</li>
<li><b>Timeline.</b> Two views of the same period, with the same filters. In <i>Composers</i>, the composers by region over time, with the list or the catalogue below. In <i>Works</i>, each dated work is a dot plotted by year of composition and duration; drag across the chart to see the list. The strip at the top sets the period, which is kept when you switch views.</li>
<li><b>Performers.</b> All the people and ensembles that appear in the recordings, with search, a role filter and sorting.</li>
<li><b>Work page.</b> The recordings sorted by year and the movements of each recording.</li>
</ul>
<p>On the Timeline you can compare up to ${CMPMAX} composers at once.</p>
<h2>The filters</h2>
<p>“Playable only”, “${t('Països Catalans')}” and “Diapason d'Or” are at the top of the Explorer. “More filters” covers region, composer gender, instrument and duration. Your selection is saved in the page address, so the link can be shared.</p>
<h2>“No recording”</h2>
<p>The work is in the catalogue, but we have not yet found a recording released by a label that can be played here. We are still looking.</p>
<h2>The radio</h2>
<ul>
<li><b>Radio.</b> A continuous broadcast, 24 hours a day: everyone hears the same work at the same moment. It plays complete works of between 3 and 90 minutes. No work is repeated within 30 days, and two works by the same composer are never played in a row. Air time is divided between the periods according to fixed quotas.</li>
<li><b>Custom radio.</b> You choose periods, composers, instruments, genres and filters, and the browser picks works at random from that selection. It does not repeat works you have listened to in the last 14 days.</li>
<li><b>Composer radio.</b> Every composer with more than one playable work has a button on their page that plays their works at random.</li>
</ul>
<p>You can keep browsing the site while it plays.</p>
<h2>Privacy</h2>
<p>Recordings play through the YouTube player. When you press play, YouTube may collect data from your browser, in accordance with its own privacy policy.</p>
<p>The site stores some preferences in your browser: collapsed columns, your custom radio selection and the works you have listened to recently. This data does not leave your browser.</p>
</article>`:`<article class="cf">
<h1>Com funciona</h1>
<p>Cecília és un arxiu sonor de música clàssica. Recull <a href="#/compositors">${f(D.compositors.filter(c=>!c.anonim).length)} compositors i compositores</a> de <a href="#/epoques">${f(ETAPES.length)} èpoques</a> i <a href="#/explorador/nv=2">${f(ob.length)} obres</a>, de l'edat mitjana fins avui. De <a href="#/explorador/nv=2&amp;v=1">${f(ev)} obres</a> hi ha almenys una versió per escoltar, i en total hi ha <a href="#/versions">${f(nv)} versions</a>, amb <a href="#/interprets">${f((D.interprets||[]).length)} intèrprets</a>.</p>
<h2>D'on surten les dades</h2>
<ul>
<li><b>Compositors, compositores i obres.</b> Open Opus i Wikidata, amb correccions fetes a mà. D'aquí surten els anys, els llocs, les èpoques i els números de catàleg.</li>
<li><b>Versions.</b> Discos publicats pels segells, que sonen des de YouTube. Només hi entren pistes que YouTube identifica com a publicades pel segell i que es poden reproduir fora de YouTube. Unes quantes versions són àudio lliure d'Internet Archive, de discos publicats abans del 1963.</li>
<li><b>Diapason d'Or.</b> Guardons de la revista Diapason, a partir de diapasonmag.fr i de la Viquipèdia en francès.</li>
<li><b>Biografies i descripcions.</b> Viquipèdia. Els retrats són de Wikimedia Commons.</li>
</ul>
<h2>Les vistes</h2>
<ul>
<li><b>Explorador.</b> Tries una època, un compositor o compositora i una obra, i després una versió. Cada columna filtra la següent. Al mòbil, cada tria passa al nivell següent, i el botó enrere torna al nivell anterior.</li>
<li><b>Cronologia.</b> Dues vistes del mateix període, amb els mateixos filtres. A <i>Compositors</i>, els compositors i compositores per territori al llarg del temps, i a sota la llista o el catàleg. A <i>Obres</i>, cada obra amb any és un punt: l'any de composició i la durada; si arrossegues sobre el gràfic, en veus la llista. A la franja de dalt tries el període, i es manté quan canvies de vista.</li>
<li><b>Intèrprets.</b> Totes les persones i formacions que apareixen a les versions, amb cerca, rol i ordre.</li>
<li><b>Fitxa d'obra.</b> Les versions ordenades per any i les parts de cada versió.</li>
</ul>
<p>A la Cronologia es poden comparar fins a ${CMPMAX} compositors i compositores alhora.</p>
<h2>Els filtres</h2>
<p>«Només les que es poden escoltar», «Països Catalans» i «Diapason d'Or» són a sobre de l'Explorador. A «Més filtres» hi ha el territori, compositores o compositors, l'instrument i la durada. La tria queda a l'adreça de la pàgina, i per tant l'enllaç es pot compartir.</p>
<h2>«Sense versió»</h2>
<p>L'obra és al catàleg, però encara no n'hem trobat cap enregistrament publicat per un segell que es pugui escoltar aquí. La cerca continua.</p>
<h2>La ràdio</h2>
<ul>
<li><b>Ràdio.</b> Una emissió contínua, les 24 hores: tothom sent la mateixa obra al mateix moment. Sonen obres senceres d'entre 3 i 90 minuts. Cap obra no es repeteix en 30 dies, i mai no sonen seguides dues obres del mateix compositor. El temps es reparteix entre les èpoques amb unes quotes fixes.</li>
<li><b>Ràdio a mida.</b> Tries èpoques, compositors i compositores, instruments, gèneres i filtres, i el navegador sorteja obres d'aquesta tria. No repeteix les obres que has escoltat els últims 14 dies.</li>
<li><b>Ràdio d'un compositor o compositora.</b> A la fitxa de cada compositor i compositora amb més d'una obra escoltable hi ha un botó que fa sonar obres seves a l'atzar.</li>
</ul>
<p>Pots continuar navegant per la web mentre sona.</p>
<h2>Privacitat</h2>
<p>Les versions sonen amb el reproductor de YouTube. Quan prems play, YouTube pot recollir dades del teu navegador, d'acord amb la seva pròpia política de privacitat.</p>
<p>La web desa al teu navegador algunes preferències: les columnes plegades, la tria de la ràdio a mida i les obres que has escoltat fa poc. Aquestes dades no surten del navegador.</p>
</article>`;
  return t('Com funciona');
}
const FLETXA_I='<svg class="in-f" viewBox="0 0 10 6" aria-hidden="true"><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>';
const cognom=p=>p.k?p.nom.slice(p.k):p.nom;
/* Pàgina d'intèrpret: dades; foto i text de la Viquipèdia d'info-i/<id>.json (scripts/retrats-bios.py), si n'hi ha. Ràdio de l'intèrpret: radio/mini.js (data-ri o Radio.interpret) */
const radioI=(p,gran)=>p.grav.filter(g=>g.font!=='ia').length<2?'':`<button class="r-comp${gran?' gran':''}" data-ri="${p.id}" data-rn="${esc(p.nom)}" aria-label="${t("Ràdio: versions de {0} a l'atzar",esc(p.nom))}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg>${gran?`<span>${t('Ràdio de {0}',esc(p.nom))}</span>`:''}</button>`;
function interpret(id){
  const p=I[id]; if(!p) return noHiEs();
  const V=p.grav, nO=new Set(V.map(g=>g.o.id)).size, per=(l,f)=>{const m=new Map;for(const x of l)for(const k of [f(x)].flat())if(k!=null)m.set(k,(m.get(k)||0)+1);return [...m].sort((a,b)=>b[1]-a[1])};
  const pc=per(V,g=>g.o.c), amb=per(V,g=>g.interp.filter(x=>x.id!==id).map(x=>x.id)).filter(([,n])=>n>=2).slice(0,8);
  const pl=(n,u,v)=>`${milP(n)} ${t(n===1?u:v)}`;
  const ORD={any:[(a,b)=>(a.any||9999)-(b.any||9999)||a.o.titol.localeCompare(b.o.titol,'ca'),t('any del disc')],comp:[(a,b)=>comp(a.o.c).curt.localeCompare(comp(b.o.c).curt,'ca')||(a.o.any||0)-(b.o.any||0),t('compositor')],obra:[(a,b)=>a.o.titol.localeCompare(b.o.titol,'ca')||(a.any||0)-(b.any||0),t('obra')]};
  const ord=(()=>{try{return ORD[localStorage.ivOrd]?localStorage.ivOrd:'any'}catch{return 'any'}})();
  const fila=g=>{const o=g.o,c=comp(o.c),alt=g.interp.filter(x=>x.id!==id);return `<li><button class="toca" data-g="#${g.k}" aria-label="${t('Escolta {0}',esc(o.titol)+', '+(g.any||''))}">${icona(PLAY)}</button><div class="iv-o"><a href="#/obra/${o.id}">${esc(o.titol)}</a><small>${esc(c.curt)}${alt.length?` · ${t('amb {0}',alt.slice(0,3).map(x=>esc(x.nom)).join(', '))}${alt.length>3?` ${t('i {0} més',alt.length-3)}`:''}`:''}</small></div><span class="iv-d">${g.any||''}${g.segell?`<small>${esc(g.segell)}</small>`:''}</span><span class="iv-dor">${dorMarca(g)}</span></li>`};
  const llista=k=>V.slice().sort(ORD[k][0]).map(fila).join('');
  const barres=pc.slice(0,12).map(([c,n])=>`<li><a href="#/compositor/${c}"><span>${esc(comp(c).curt)}</span><i><i style="width:${Math.max(1,n/pc[0][1]*100)}%"></i></i><b>${milP(n)}</b></a></li>`).join('');
  main.innerHTML=`<div class="ep iv"><p class="ep-sup"><a href="#/interprets">${t('Intèrprets')}</a></p><h1>${esc(p.nom)}</h1>
  <p class="dades">${p.rols.length?esc(p.rols.map(r=>t(r)).join(', '))+' · ':''}${pl(V.length,'versió','versions')} · ${pl(nO,'obra','obres')} · ${pl(pc.filter(([c])=>c!=='anonim').length,'compositor/a','compositors/es')}</p>
  <div class="ep-acc">${radioI(p,true)}<a href="#/explorador/p=${p.id}">${t("Veure'l a l'Explorador")}</a><a href="#/cronologia/obres?p=${p.id}">${t("Veure'n les obres a la Cronologia")}</a></div><div class="iv-bio" id="iv-bio" hidden></div>
  ${pc.length>1?`<section><h2>${t('Compositors i compositores')} <span>${pc.length}</span></h2><ul class="ep-bar">${barres}</ul>${pc.length>12?`<p class="ep-mes">${t('I {0} més a la llista de versions',pc.length-12)}</p>`:''}</section>`:''}
  ${amb.length?`<section><h2>${t('Hi toca amb')}</h2><ul class="iv-amb">${amb.map(([x,n])=>`<li><a href="#/interpret/${x}">${esc(I[x]?.nom||x)}</a> <small>${pl(n,'versió','versions')}</small></li>`).join('')}</ul></section>`:''}
  <section><h2>${t('Versions')} <span>${milP(V.length)}</span></h2><p class="ep-ord" role="group" aria-label="${t('Ordre')}">${t('Ordena per')} ${Object.entries(ORD).map(([k,[,n]])=>`<button data-ord="${k}" aria-pressed="${k===ord}">${n}</button>`).join('')}</p><ol class="iv-l">${llista(ord)}</ol></section></div>`;
  const h=location.hash;informaX(`info-i/${id}.json`).then(x=>{const e=$('#iv-bio'),w=llengua(x);if(location.hash!==h||!e||!(w||x.f))return;
    e.innerHTML=`${x.f?`<figure class="retrat"><img src="img/i/${id}.jpg" alt="${t('Retrat de {0}',esc(p.nom))}"><figcaption class="font">${creditH(x.f)}</figcaption></figure>`:''}<div>${w?`<p class="prosa">${entradaH(w)}</p><div class="wiki">${viqui(entrada(w)[1])}</div>`:''}</div>`;e.classList.toggle('sense-foto',!x.f);e.hidden=false});
  main.querySelector('.ep-ord').onclick=ev=>{const b=ev.target.closest('[data-ord]');if(!b)return;try{localStorage.ivOrd=b.dataset.ord}catch{};main.querySelectorAll('[data-ord]').forEach(x=>x.setAttribute('aria-pressed',x===b));main.querySelector('.iv-l').innerHTML=llista(b.dataset.ord);marca()};
  return p.nom;
}
/* ---------- Comparar compositors: clau cmp=id1,id2 a l'adreça; la Cronologia la llegeix i la conserva ---------- */
const CMPMAX=6, FORMES=['cercle','quadrat','triangle','rombe','triangle avall','creu'];
let CMP=[];
const forma=(i,x,y,r)=>{const a=r*1.15;return ['',`M${x-r},${y-r}h${2*r}v${2*r}h${-2*r}z`,`M${x},${y-a}L${x+a},${y+a*.8}H${x-a}z`,`M${x},${y-a}L${x+a},${y}L${x},${y+a}L${x-a},${y}z`,`M${x},${y+a}L${x+a},${y-a*.8}H${x-a}z`,`M${x-r*.35},${y-a}h${r*.7}v${a-r*.35}h${a-r*.35}v${r*.7}h${r*.35-a}v${a-r*.35}h${-r*.7}v${r*.35-a}h${r*.35-a}v${-r*.7}h${a-r*.35}z`][i]};
const Compara={
  get ids(){return CMP}, actiu:()=>CMP.length>=2, te:id=>CMP.includes(id), index:id=>CMP.indexOf(id),
  amb:h=>{const [b,q]=h.split('?'),u=[...new URLSearchParams(q||'')].filter(([k])=>k!=='cmp').map(([k,v])=>k+'='+v);if(CMP.length)u.unshift('cmp='+CMP.join(','));return b+(u.length?'?'+u.join('&'):'')}, // conserva les altres claus (p= de les Obres)
  llegeix(q){const v=new URLSearchParams(q||'').get('cmp');if(v!=null)CMP=[...new Set(v.split(','))].filter(id=>comp(id)&&!comp(id).recull&&!comp(id).anonim).slice(0,CMPMAX);return v!=null},
  html(formes){const x=CMP.map((id,i)=>{const c=comp(id);return `<span class="cmp-x">${formes?`<svg viewBox="0 0 12 12" aria-hidden="true">${i?`<path d="${forma(i,6,6,4)}"/>`:'<circle cx="6" cy="6" r="4.4"/>'}</svg>`:''}${esc(c.curt||c.nom)}<button data-treu="${id}" aria-label="${t('Treu {0}',esc(c.nom))}">×</button></span>`}).join('');
    return `<span class="cmp-t">${t('Comparar')}</span><div class="cmp-xips">${x}</div>${CMP.length<CMPMAX?`<div class="cmp-q"><input type="search" placeholder="${CMP.length?t('Afegeix-ne un altre'):t('Tria dos compositors/es o més')}" autocomplete="off" aria-label="${t('Afegeix un compositor o compositora per comparar')}"><div class="cmp-res" role="listbox" hidden></div></div>`:''}${CMP.length?`<button class="cmp-buida">${t('Buida')}</button>`:''}${CMP.length===1?`<span class="cmp-n">${t('Cal triar-ne almenys dos per comparar')}</span>`:''}`},
  munta(el,canvi,formes){
    const refa=()=>{el.innerHTML=this.html(formes);history.replaceState(null,'',this.amb(location.hash));navCmp();canvi()};
    el.innerHTML=this.html(formes);el.classList.add('cmp');el.setAttribute('role','group');el.setAttribute('aria-label',t('Comparar compositors i compositores'));
    el.oninput=e=>{const q=e.target.closest('input');if(!q)return;const w=net(q.value).split(/\s+/).filter(Boolean),r=el.querySelector('.cmp-res');
      const l=w.length?D.compositors.filter(c=>!c.recull&&!c.anonim&&!CMP.includes(c.id)&&w.every(z=>net(c.nom).includes(z))).slice(0,8):[];
      r.innerHTML=l.map(c=>`<button role="option" data-posa="${c.id}">${esc(c.nom)} <small>${vida(c)}</small></button>`).join('')||(w.length?`<p>${t('Cap resultat amb aquest nom')}</p>`:'');r.hidden=!w.length};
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
/* L'enllaç de la capçalera a la Cronologia porta l'estat (pestanya, període, filtres i comparació) */
function navCmp(){document.querySelectorAll('.cap nav a').forEach(a=>{if(a.getAttribute('href').startsWith('#/cronologia'))a.setAttribute('href',Crono.amb('#/cronologia/'+Crono.vista))})}
/* Cronologia antiga, fora del menú, per comparar: el fitxer només es baixa si s'hi entra */
function mapaAntic(id){if(window.MapaAntic)return MapaAntic.pagina(id);const h=location.hash;main.innerHTML=`<div class="espera" aria-busy="true"><p>${t('Carregant…')}</p></div>`;const s=document.createElement('script');s.src='mapa-antic.js?v=1';s.onload=()=>{if(location.hash===h)ruta()};document.head.append(s);return t('Cronologia antiga')}
function noHiEs(){main.innerHTML=`<h1>${t('Aquesta pàgina no hi és')}</h1><p class="dades"><a href="#/">${t('Torna a l\'inici')}</a></p>`;return t('No hi és')}
function ruta(){
  const [hh,qq]=location.hash.split('?'),[,t,id]=hh.split('/');
  if(t==='compositor'&&!comp(id)&&recull(id)){location.replace('#/recull/'+id);return}
  /* Obres de recull ajuntades amb les del compositor (D.alias, format nou): l'adreça vella passa a la nova */
  if(t==='obra'&&id&&D.alias?.[id]&&!D.obres.some(o=>o.id===id)){history.replaceState(null,'',location.hash.replace('/obra/'+id,'/obra/'+D.alias[id]));return ruta()}
  /* Portada amb paràmetres de l'Explorador (adreces d'abans): passen a #/explorador/ */
  {const ex=t&&t.includes('=')?t:!t&&qq&&/(^|&)(e|c|o|g|p|t|i|q|v|tr|u|a|r|nv|dor)=/.test(qq)?qq:'';if(ex){history.replaceState(null,'','#/explorador/'+ex);return ruta()}}
  /* Cronologia: #/mapa… i #/nuvol… (adreces antigues) passen a les pestanyes, amb els mateixos paràmetres */
  if(t==='mapa'||t==='nuvol'||(t==='cronologia'&&id!=='compositors'&&id!=='obres')){history.replaceState(null,'','#/cronologia/'+(t==='nuvol'?'obres':'compositors')+(t==='mapa'&&id?'/'+id:'')+(qq?'?'+qq:''));return ruta()}
  Compara.llegeix(qq);
  if(t==='cronologia'){Crono.llegeix(qq);history.replaceState(null,'',Crono.amb(location.hash))}
  navCmp();
  const et=t==='etapa'?ETAPES.find(e=>e.id===id)?.id:t==='obra'?epO(obra(id)):t==='recull'?recull(id)?.e:ETAPA_DE[t==='compositor'?id:''];
  document.body.className=(t==='cronologia'||t==='mapa-antic'?'amb-mapa':t==='arxiu'||t==='explorador'?'amb-arxiu':!t?'amb-inici':'')+(et?' e-'+et:'');
  const cal=necessita(t,id);
  if(cal){const h=location.hash;main.innerHTML=`<div class="espera" aria-busy="true"><p>${window.t('Carregant…')}</p></div>`;tanca();
    cal.then(()=>{if(location.hash===h)ruta()},()=>{if(location.hash===h)main.innerHTML=`<h1>${window.t('No s\'ha pogut carregar')}</h1><p class="dades">${window.t('Torna-ho a provar d\'aquí a una estona.')}</p>`});return}
  const tit=!t?HUBS.inici():t==='portada'?inici():t==='compositor'?compositor(id):t==='obra'?paginaObra(id):t==='cronologia'?(id==='obres'?Nuvol.pagina():Mapa.pagina(hh.split('/')[3])):t==='mapa-antic'?mapaAntic(id):t==='etapa'?etapa(id):t==='interprets'?interprets():t==='interpret'?interpret(id):t==='com-funciona'?comFunciona():t==='arxiu'||t==='explorador'?Arxiu.pagina(hh.slice(t.length+3)):window.HUBS?.[t]?HUBS[t](id):noHiEs();
  document.title=tit; tanca(); marca(); document.body.classList.toggle('a-inici',!t);
  const sec={'':'inici',arxiu:'explorador',interpret:'interprets',compositor:'compositors',etapa:'epoques'}[t]??t;
  document.querySelectorAll('.cap nav a').forEach(a=>a.getAttribute('href').split(/[/?]/)[1]===sec?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
  $('#mn-b').classList.toggle('actiu',!!$('#mn-sub a[aria-current]'));obreExp(false);
  $('.cap').classList.remove('menu-obert','cerca-oberta');$('#menu-b').setAttribute('aria-expanded','false');
}
/* Capçalera al mòbil: menú i cerca plegats en icones */
/* «Explora ▾»: desplegable a l'escriptori; al mòbil, la llista surt sempre oberta dins l'hamburguesa */
const expObert=()=>$('.mn-exp').classList.contains('obert');
function obreExp(o){$('.mn-exp').classList.toggle('obert',o);$('#mn-b').setAttribute('aria-expanded',o)}
$('#mn-b').onclick=()=>obreExp(!expObert());
document.addEventListener('pointerdown',e=>{if(!e.target.closest?.('.mn-exp')&&expObert())obreExp(false)});
$('.mn-exp').addEventListener('keydown',e=>{if(e.key==='Escape'&&expObert()){e.stopPropagation();obreExp(false);$('#mn-b').focus()}});
$('.mn-exp').addEventListener('focusout',e=>{if(!e.currentTarget.contains(e.relatedTarget))obreExp(false)});
$('#menu-b').onclick=()=>{const o=$('.cap').classList.toggle('menu-obert');$('.cap').classList.remove('cerca-oberta');$('#menu-b').setAttribute('aria-expanded',o)};
$('#cerca-b').onclick=()=>{const o=$('.cap').classList.toggle('cerca-oberta');$('.cap').classList.remove('menu-obert');$('#cerca-b').setAttribute('aria-expanded',o);if(o)$('#q').focus()};
/* «Dona suport»: baixa al bloc de suport del peu sense tocar la ruta */
{const b=$('#suport-b');if(b)b.addEventListener('click',e=>{e.preventDefault();const s=$('#suport');if(!s)return;s.scrollIntoView({behavior:'smooth',block:'center'});s.classList.remove('destaca');setTimeout(()=>s.classList.add('destaca'),450);setTimeout(()=>s.classList.remove('destaca'),3200)})}
/* Enllaç a l'altre idioma (capçalera): conserva la pàgina oberta */
{const l=$('#idioma');if(l){l.textContent=LANG==='en'?'Català':'English';l.hreflang=l.lang=LANG==='en'?'ca':'en';const posa=()=>{l.href=altreIdioma()};posa();addEventListener('hashchange',posa);for(const e of ['pointerdown','focus','click'])l.addEventListener(e,posa)}} // replaceState no avisa: també en tocar-lo
/* Marca què sona a la pàgina oberta */
function marca(){
  document.querySelectorAll('[data-g]').forEach(b=>{const p=b.dataset.p,s=!!ara&&ara.g===GV(b.dataset.g)&&(!p||+p===ara.i);b.classList.toggle('sona',s);if(p)b.querySelector('path')?.setAttribute('d',s&&sona?PAUSA:PLAY)});
  document.querySelectorAll('[data-v]').forEach(v=>{const s=!!ara&&ara.g===GV(v.dataset.v);v.classList.toggle('sona',s);v.querySelector('path')?.setAttribute('d',s&&sona?PAUSA:PLAY)});
  const ol=$('#movs'); if(!ol) return;
  const o=obra(location.hash.split('/')[2]); if(!o?.grav.length) return; const g=ara?.g.o===o?ara.g:o.grav[0], m=ara?.g===g?g.pistes[ara.i].m:null, tot=g.pistes[0].m===-1;
  const focus=ol.contains(document.activeElement)?[...ol.querySelectorAll('button')].indexOf(document.activeElement):-1;
  $('#ajuda').textContent=g.propi?t('Pistes de la versió {0}.',(/^[AEIOUÀÈÉÍÒÓÚ]/i.test(principal(g))?"d'":'de ')+principal(g),principal(g)):o.movs.length>1?t('Si canvies de versió mentre escoltes, continua a la mateixa part.'):'';
  ol.innerHTML=g.propi?g.pistes.map((p,i)=>`<li><button data-m="${i}" data-mg="#${g.k}" class="${m===i?'sona':''}">${p.t}<span>${mmss(p.s)}</span></button></li>`).join(''):o.movs.map((n,i)=>{const p=g.pistes.find(p=>p.m===i);return `<li><button data-m="${i}" data-mg="#${g.k}" ${p||tot?'':'disabled'} class="${m===i?'sona':''}">${n}<span>${p?mmss(p.s):''}</span></button></li>`}).join('');
  if(focus>=0) ol.querySelectorAll('button')[focus]?.focus();
}

/* ---------- Reproductor ---------- */
const API=new Promise(ok=>{window.onYouTubeIframeAPIReady=ok});
function carregaAPI(){if(window.YT||$('#ytapi'))return;const s=document.createElement('script');s.id='ytapi';s.src='https://www.youtube.com/iframe_api';document.head.append(s)}
function toca(g,i=0){
  window.Radio?.cedeix(); // la ràdio de la franja cedeix el lloc a l'obra triada
  ara={g,i}; sona=true; $('#avis').textContent='';
  const p=g.pistes[i], o=g.o;
  $('#rep').hidden=false; $('#rep').className=g.font;
  $('#r-obra').textContent=(o.recull?.nom||comp(o.c).curt)+': '+o.titol; $('#r-obra').href='#/obra/'+o.id;
  const mov=p.m<0?(o.movs.length===1?'':t('Obra sencera')):g.propi?p.t:o.movs.length>1?o.movs[p.m]:'';
  $('#r-mov').textContent=mov; $('#r-int').textContent=g.interp.map(x=>x.nom).join(', ');
  $('#versio').innerHTML=o.grav.map(x=>`<option value="#${x.k}" ${x===g?'selected':''}>${principal(x)}, ${x.any}${x.dor?" · Diapason d'Or":''}</option>`).join('');
  $('#r-font').href=g.font==='ia'?g.enllac:'https://www.youtube.com/watch?v='+p.v;
  $('#r-font').textContent=g.font==='ia'?t('Fitxa a Internet Archive'):t('Obre a YouTube');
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
    navigator.mediaSession.metadata=new MediaMetadata({title:mov||o.titol,artist:principal(g),album:comp(o.c).curt+': '+o.titol,artwork:RETRATS.has(o.c)?[{src:new URL('img/'+o.c+'.jpg',location).href}]:[]});
  }
  estat(true); mida();
}
async function tocaYT(v){
  if(ytLlest) return yt.loadVideoById(v);
  carregaAPI(); await API;
  if(yt) return; // encara es crea: onReady agafa el vídeo actual
  yt=new YT.Player('yt',{host:'https://www.youtube-nocookie.com',width:200,height:200,videoId:v,playerVars:{autoplay:1,controls:0,playsinline:1,rel:0,origin:location.origin},events:{
    onReady(){ytLlest=true;if(ara?.g.font!=='yt')return;const p=ara.g.pistes[ara.i];p.v===v?yt.playVideo():yt.loadVideoById(p.v)},
    onStateChange(e){if(ara?.g.font!=='yt')return;if(e.data===1){salts=0;estat(true)}else if(e.data===2)estat(false);else if(e.data===0)seguent()},
    onError(){if(ara?.g.font==='yt')falla(t('YouTube no deixa reproduir aquest vídeo aquí.'))}}});
}
function falla(m){
  const ult=ara.i>=ara.g.pistes.length-1;
  if(ult||++salts>2){salts=0;estat(false);$('#avis').textContent=m+' '+t('Prova una altra versió.');mida();return}
  toca(ara.g,ara.i+1); $('#avis').textContent=m+' '+t('Hem passat a la part següent.'); mida();
}
function estat(s){sona=s;$('#i-play').setAttribute('d',s?PAUSA:PLAY);$('#b-play').setAttribute('aria-label',s?t('Pausa'):t('Reprodueix'));marca()}
function commuta(){
  if(!ara)return;
  if(ara.g.font==='ia') au.paused?au.play():au.pause();
  else if(ytLlest) sona?yt.pauseVideo():yt.playVideo();
}
/* Cua d'un disc: les versions que sonaran després de l'actual (pàgina de recull, «Escolta el disc») */
let CUA=[];window.tocaLlista=L=>{if(!L.length)return;CUA=L.slice(1);toca(L[0])};
function seguent(){ara.i<ara.g.pistes.length-1?toca(ara.g,ara.i+1):CUA.length?toca(CUA.shift()):estat(false)}
function canvia(g){
  if(ara?.g===g) return commuta();
  let i=0;
  if(ara?.g.o===g.o&&!g.propi&&!ara.g.propi){const m=ara.g.pistes[ara.i].m;i=Math.max(0,g.pistes.findIndex(p=>p.m===m))}
  toca(g,i);
}
function temps(t,d){if(!arrossega)$('#pos').value=d?t/d*1000:0;$('#t-ara').textContent=mmss(arrossega?$('#pos').value/1000*d:t);$('#t-tot').textContent=mmss(d)}
const durada=()=>(ara.g.font==='ia'?au.duration:ytLlest&&yt.getDuration())||ara.g.pistes[ara.i].s;
/* Tanca el reproductor de l'obra (X de #rep, i també la de la ràdio): atura el so, amaga la barra i allibera l'espai de sota */
const XS='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
function tancaRep(){
  try{au.pause();au.removeAttribute('src');au.load();if(ytLlest)yt.stopVideo()}catch(_){}
  ara=null;estat(false);$('#rep').hidden=true;$('#avis').textContent='';mida();
  if('mediaSession' in navigator)navigator.mediaSession.metadata=null;
}
{const b=document.createElement('button');b.className='rr-tanca';b.id='r-tanca';b.setAttribute('aria-label',t('Tanca el reproductor'));b.innerHTML=XS;
 b.onclick=()=>{tancaRep();main.focus({preventScroll:true})};$('#rep').append(b)}
function mida(){const r=$('#rep-r'),el=r&&!r.hidden?r:$('#rep');document.documentElement.style.setProperty('--rep',el.hidden?'0px':el.offsetHeight+'px')}
setInterval(()=>{if(!ara)return;temps(ara.g.font==='ia'?au.currentTime:ytLlest?yt.getCurrentTime()||0:0,durada())},400);
au.onplay=()=>estat(true); au.onplaying=()=>{salts=0};
au.onpause=()=>{if(ara?.g.font==='ia'&&!au.ended)estat(false)};
au.onended=seguent;
au.onerror=()=>{if(ara?.g.font==='ia'&&au.getAttribute('src'))falla(t('Internet Archive no respon.'))};
$('#b-play').onclick=commuta; $('#b-seg').onclick=seguent; $('#b-ant').onclick=()=>toca(ara.g,ara.i-1);
$('#pos').oninput=()=>{arrossega=true};
$('#pos').onchange=e=>{const t=e.target.value/1000*durada();arrossega=false;if(ara.g.font==='ia')au.currentTime=t;else if(ytLlest)yt.seekTo(t,true)};
$('#versio').onchange=e=>canvia(GV(e.target.value));
if('mediaSession' in navigator){const s=navigator.mediaSession;s.setActionHandler('nexttrack',()=>ara&&ara.i<ara.g.pistes.length-1&&seguent());s.setActionHandler('previoustrack',()=>ara&&ara.i&&toca(ara.g,ara.i-1))}
main.addEventListener('click',e=>{
  const b=e.target.closest('button'); if(!b) return;
  {const gg=GV(b.dataset.g||b.dataset.mg);if(gg?.o.lleu){b.setAttribute('aria-busy','true');detall(gg.o.c).then(()=>{b.removeAttribute('aria-busy');if(b.isConnected)b.click()},()=>{b.removeAttribute('aria-busy');$('#avis').textContent=t('No s\'ha pogut carregar aquesta obra.')});return}}
  if(b.dataset.etapa){const s=$('#etapa-'+b.dataset.etapa);s.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});s.focus({preventScroll:true})}
  else if(b.dataset.nivell){nivell=b.dataset.nivell;try{localStorage.nivell=nivell}catch{}main.querySelectorAll('[data-n]').forEach(d=>d.hidden=d.dataset.n!==nivell);main.querySelectorAll('[data-nivell]').forEach(x=>x.setAttribute('aria-pressed',x===b))}
  if(b.dataset.p||b.dataset.g||b.dataset.m)CUA=[];
  if(b.dataset.disc)return;
  else if(b.dataset.p){const g=GV(b.dataset.g),i=+b.dataset.p;ara?.g===g&&ara.i===i?commuta():toca(g,i)}
  else if(b.dataset.g) canvia(GV(b.dataset.g));
  else if(b.dataset.m){const g=GV(b.dataset.mg);toca(g,Math.max(0,g.pistes.findIndex(p=>p.m===+b.dataset.m)))}
});
addEventListener('resize',mida);

/* ---------- Cerca ---------- */
/* Índex del cercador: es fa quan el navegador està lliure o a la primera cerca */
function construeixIndex(){return [...D.compositors.map(c=>({n:c.nom,s:c.anonim?t('Obres anònimes'):`${c.dona?t('Compositora'):t('Compositor')}, ${vida(c)}`,h:'#/compositor/'+c.id,t:net(c.nom)})),
    ...(D.reculls||[]).map(r=>({n:r.nom,s:[t(r.tipus==='tradicio'?'Tradició':'Recull'),anysR(r)].filter(Boolean).join(', '),h:'#/recull/'+r.id,t:net(r.nom)})),
    ...D.obres.map(o=>({n:o.titol,s:[autorO(o),o.cat].filter(Boolean).join(', '),h:'#/obra/'+o.id,t:net([o.titol.replace(/[«»‘’]/g,''),o.titol,o.tca||'',o.cat,o.cat.replace(/[\s.]/g,''),comp(o.c).nom,o.genere,...(o.movs?.length<15?o.movs:[])].join(' '))})),
    ...Object.values(I).map(p=>({n:p.nom,s:p.rols.map(r=>t(r)).join(', ')||t('Intèrpret'),h:'#/interpret/'+p.id,t:net(p.nom+' '+p.rols.join(' '))}))]}
let index=null;const fesIndex=()=>index??=construeixIndex();
function tanca(){$('#res').hidden=true;$('#q').value=''}
$('#q').oninput=e=>{
  const q=net(e.target.value).split(/\s+/).filter(Boolean), r=$('#res');
  if(!q.length){r.hidden=true;return}
  const l=fesIndex().filter(x=>q.every(w=>x.t.includes(w))).slice(0,12);
  r.innerHTML=l.map(x=>`<a href="${x.h}">${x.n}<small>${x.s}</small></a>`).join('')||`<p>${t('No hi ha cap resultat. Prova amb un cognom o el número de catàleg.')}</p>`;
  r.hidden=false;
};
$('#q').onkeydown=e=>{const a=$('#res a');if(e.key==='Enter'&&a)location.hash=a.getAttribute('href');if(e.key==='Escape')tanca();if(e.key==='ArrowDown'&&a){e.preventDefault();a.focus()}};
$('#res').onkeydown=e=>{const a=document.activeElement;if(e.key==='ArrowDown'){e.preventDefault();a.nextElementSibling?.focus()}if(e.key==='ArrowUp'){e.preventDefault();(a.previousElementSibling||$('#q')).focus()}if(e.key==='Escape'){tanca();$('#q').focus()}};
$('#res').onclick=e=>{if(e.target.closest('a'))tanca()};
document.addEventListener('click',e=>{if(!e.target.closest('.cerca'))$('#res').hidden=true});

/* ---------- Dades: dades/index.json (lleuger, a l'arrencada) i dades/c/<compositor>.json (detall, quan cal). dades.json ja no es demana. ---------- */
let VER={c:{}};
const idSencer=(x,pre)=>{x=String(x);return x[0]==='='?x.slice(1):pre+'-'+x};
/* Reconstrueix D amb la forma de sempre; cada versió porta id, dur (s), interp (id i nom), dor, any i segell; les pistes arriben amb detall() */
function desplega(ix){
  const C=ix.compositors,IP=ix.interprets,gn=ix.generes,af=ix.af,sg=ix.segells;
  const RC=ix.reculls||[];
  const obres=ix.obres.map(([id,c,titol,cat,any,aprox,genere,ins,a,auto,wd,imp,ro,v,rc,sencer,atr,e,n,forma,conc,foli])=>{
    const cid=C[c].id,oid=idSencer(id,cid),o={id:oid,c:cid,titol,cat:cat||'',any:any||null,genere:gn[genere]||'',ins:ins||[],text:'',movs:[],lleu:true};
    if(a)o.af=af[a];if(aprox)o.aprox=true;if(auto)o.auto=auto;if(wd)o.wd=wd;if(imp)o.imp=imp;if(ro)o.recull_ordre=ro;if(rc&&RC[rc])o.recull=RC[rc];if(sencer)o.sencer=1;if(atr)o.atr=atr;if(e)o.e=e;if(n)o.n=n;if(foli)o.foli=foli;if(forma)o.forma=forma;if(conc?.length)o.conc=conc.map(x=>typeof x==='number'?RC[x]?.id:x).filter(Boolean);
    o.grav=(v||[]).map(([s,d,ip,dor,an,se,r,af],ord)=>{const g={ord,id:idSencer(s,oid),dur:d||0,interp:(ip||[]).map(k=>({id:IP[k][0],nom:IP[k][1]})),any:an||null,segell:sg[se]||'',pistes:[]};if(dor)g.dor=dor;if(r)g.reed=1;if(af)g.afegit=af;return g});
    return o});
  return {compositors:C,obres,instruments:ix.instruments,territoris:ix.territoris,interprets:IP,reculls:RC.filter(Boolean),alias:ix.alias||{}};
}
/* Detall d'un compositor (text i moviments de les obres, versions senceres amb pistes); una sola baixada per compositor */
const DET={};
function detall(c){
  return DET[c]??=(VER.c[c]?fetch(`${DADES}c/${c}.json?v=${VER.c[c]}`).then(r=>{if(!r.ok)throw new Error(c+' '+r.status);return r.json()}):Promise.resolve({})).then(d=>{
    for(const [id,x] of Object.entries(d)){const o=obra(id);if(!o)continue;o.text=t(x.text||'');o.movs=x.movs||[];if(D.E)enObra(o,id,D.E);
      const vist={},ord=[...o.grav].sort((p,q)=>p.ord-q.ord);for(const gf of x.grav||[]){const n=vist[gf.id]=(vist[gf.id]??-1)+1,cand=ord.filter(g=>g.id===gf.id),g=cand[n]||cand[0];if(!g)continue;const dur=g.dur;Object.assign(g,gf);g.dur=dur||g.dur;g.o=o;
        for(const p of g.interp){const y=I[p.id];if(y&&p.rol&&!y.rols.includes(p.rol))y.rols.push(p.rol)}}}
    for(const o of D.obres)if(o.c===c)delete o.lleu;return true}).catch(e=>{delete DET[c];throw e});
}
const detallFet=c=>!D.obres.some(o=>o.c===c&&o.lleu);
/* guia.json i portada.json, només quan una pàgina els necessita */
let GUIA=null;const guia=()=>GUIA??=fetch(LANG==='en'?'guia-en.json':'guia.json',{cache:'no-cache'}).then(r=>r.json()).then(g=>{Guia=g;GUIA.fet=1}).catch(e=>{GUIA=null;throw e});
/* Què ha d'esperar una pàgina abans de pintar-se (null si ja ho té tot) */
function necessita(t,id){
  const l=[],gu=()=>{if(!GUIA?.fet)l.push(guia())};
  if(t==='obra'){const o=obra(id);if(o?.lleu)l.push(detall(o.c));if(o)gu()}
  else if(t==='compositor'){if(comp(id)&&!detallFet(id))l.push(detall(id))}
  else if(t==='interpret'){const p=I[id];if(p)for(const c of new Set(p.grav.map(g=>g.o.c)))if(!detallFet(c))l.push(detall(c))}
  else if(t==='portada'&&!Portada.fet())l.push(Portada.llest());
  else if(t==='cronologia'&&id==='obres'&&!Mapa.llest)l.push(Mapa.carrega()); // noms dels territoris
  return l.length?Promise.all(l):null;
}
fetch(DADES+'versio.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw new Error('versio');return r.json()}).then(v=>{VER=v;return fetch(DADES+'index.json?v='+v.index)}).then(r=>{if(!r.ok)throw new Error('index');return r.json()}).then(async ix=>{const d=desplega(ix);
  if(LANG==='en'){const E=await titolsEn();for(const o of d.obres)enObra(o,o.id,E);d.compositors.forEach(enComp);d.reculls?.forEach(r=>{r.nom=t(r.nom)});d.E=E}
  D=d;for(const c of D.compositors){if(c.e)ETAPA_DE[c.id]=c.e;if(c.id==='anonim'){c.anonim=1;continue}if(!c.mor){c.viu=1;c.mor=new Date().getFullYear()}}
  for(const o of D.obres){o.grav.sort((a,b)=>a.any-b.any);for(const g of o.grav){g.o=o;g.k=GK.push(g)-1;G[g.id]??=g;for(const p of g.interp){const x=I[p.id]??={id:p.id,nom:p.nom,rols:[],grav:[]};if(p.rol&&!x.rols.includes(p.rol))x.rols.push(p.rol);x.grav.push(g)}}}
  for(const [pid,,r,k] of D.interprets||[]){const x=I[pid];if(!x)continue;if(r)x.rols=[r].flat();if(k)x.k=k} // rols i on comença el cognom, de l'índex
  if(D.reculls?.length)$('#mn-rec').hidden=false;
  addEventListener('hashchange',()=>{const era=$('#cv')||$('#arx');ruta();if(era?.isConnected)return;scrollTo(0,0);main.focus({preventScroll:true})}); ruta();(window.requestIdleCallback||setTimeout)(()=>fesIndex(),{timeout:4000});
  // YouTube només quan algú s'acosta a un play (privacitat): ratolí a sobre, focus o primer toc.
  {const PLAY='.toca,[data-g],[data-m],[data-mg],[data-r247],.rd-play,#tr-play,#i-play,#b-play,#rr-play,[class*="play"],[aria-label*="Escolta"],[aria-label*="Reprodu"]';
   const pre=e=>{if(e.target.closest?.(PLAY)){carregaAPI();for(const t of['pointerover','focusin','touchstart'])removeEventListener(t,pre,true)}};
   for(const t of['pointerover','focusin','touchstart'])addEventListener(t,pre,{capture:true,passive:true})}
}).catch(e=>{console.error(e.stack);main.innerHTML=`<h1>${t('No s\'han pogut carregar les dades')}</h1><p class="dades">${t('Torna a carregar la pàgina.')}</p>`});
