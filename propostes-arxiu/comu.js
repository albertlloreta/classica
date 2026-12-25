/* Comú a les maquetes: dades, barra de filtres global (claus v, tr, sx, i, u, e, q; t només on es diu), fitxa i reproductor.
   Reproductor fix a baix: sempre a les maquetes 5-8 (REP_FIX=true) i com a opció a les 1-4 (botó «Reproductor a baix», clau rf=1). */
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
const net=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const anyO=o=>o.any?(o.af==='ed'?'publ. ':o.aprox?'c. ':'')+o.any:'';
const durT=s=>{if(!s)return '';const m=Math.round(s/60);return m<1?'<1 min':m<60?m+' min':Math.floor(m/60)+' h'+(m%60?' '+m%60+' min':'')};
const TRAMS=[['curta','Menys de 5 min',0,300],['5-15','De 5 a 15 min',300,900],['15-30','De 15 a 30 min',900,1800],['30-60','De 30 min a 1 h',1800,3600],['llarga','Més d\'1 hora',3600,1e9]];
const vida=c=>c.recull?'':`${c.neix}–${c.mor&&c.mor!==c.neix?c.mor:''}`;
let D,C=new Map,X=[],XO=new Map,S={},OPC={};
var REP_FIX=window.REP_FIX||false, FILTRA_T=window.FILTRA_T||false;
const fix=()=>REP_FIX||S.rf==='1';
const durG=g=>g.pistes.reduce((t,p)=>t+(p.s||0),0);
const mediana=l=>{l=[...l].sort((a,b)=>a-b);return l.length?l[l.length>>1]:0};
function carrega(){return fetch('../dades.json').then(r=>r.json()).then(d=>{D=d;for(const c of d.compositors)C.set(c.id,c);
  X=d.obres.filter(o=>C.has(o.c)).map(o=>{const c=C.get(o.c);return {o,c,e:c.e,tr:c.t,dona:!!c.dona,dur:mediana(o.grav.map(durG)),ins:new Set(o.ins||[]),txt:net([o.titol,o.cat,c.nom,...o.grav.flatMap(g=>g.interp.map(x=>x.nom))].join(' '))}});
  for(const x of X)XO.set(x.o.id,x)})}
/* Estat a l'adreça, amb les mateixes claus que l'arxiu */
const llegeix=()=>{S=Object.fromEntries(new URLSearchParams(location.hash.slice(1)))};
const escriu=()=>history.replaceState(null,'','#'+new URLSearchParams(Object.entries(S).filter(([,v])=>v!==''&&v!=null)));
/* filtra(['e','t']) compta sense aquests filtres: serveix per als recomptes de cada faceta */
function filtra(sense){const sk=new Set([].concat(sense||[])),q=net(S.q).split(/\s+/).filter(Boolean),tr=S.tr==null||S.tr===''?null:+S.tr,T=S.u&&TRAMS.find(t=>t[0]===S.u);
  return X.filter(x=>(sk.has('v')||!S.v||x.o.grav.length)&&(sk.has('tr')||tr==null||x.tr===tr)&&(sk.has('sx')||!S.sx||(S.sx==='d')===x.dona)&&(sk.has('e')||!S.e||x.e===S.e)
    &&(!FILTRA_T||sk.has('t')||!S.t||x.o.genere===S.t)&&(sk.has('i')||S.i==null||S.i===''||x.ins.has(+S.i))&&(sk.has('u')||!T||x.dur>=T[2]&&x.dur<T[3])&&(sk.has('q')||!q.length||q.every(w=>x.txt.includes(w))))}
function capcalera(){return `<header class="cap"><a class="marca" href="../#/">Clàssica</a><nav aria-label="Vistes"><a href="#" aria-current="page"><b>Arxiu</b></a> <a href="../#/nuvol">Núvol</a> <a href="../#/mapa">Cronologia</a> <a href="../#/interprets">Intèrprets</a></nav></header>`}
const tog=(k,v,n)=>`<button class="ax-tog${String(S[k]??'')===v?' on':''}" data-k="${k}" data-x="${v}" aria-pressed="${String(S[k]??'')===v}">${n}</button>`;
function barra(){const opt=(k,l)=>l.map(([v,n])=>`<option value="${v}" ${String(S[k]??'')===String(v)?'selected':''}>${esc(n)}</option>`).join('');
  const q=`<input id="f-q" type="search" placeholder="Cerca per títol, catàleg, compositor o intèrpret" value="${esc(S.q||'')}" autocomplete="off" aria-label="Cerca">`;
  const fi=`<span class="fg-n" id="f-n" aria-live="polite"></span>${REP_FIX?'':tog('rf','1','Reproductor a baix')}<button class="ax-net" id="f-net">Neteja</button>`;
  if(OPC.nomesQ)return `<div class="fg-barra" role="search">${q}${fi}</div>`;
  return `<div class="fg-barra" role="search">${OPC.senseQ?'':q}
  ${tog('v','1','Només les que es poden escoltar')}${tog('tr','0','Països Catalans')}
  <select data-f="e" aria-label="Època"><option value="">Totes les èpoques</option>${opt('e',ETAPES.map(e=>[e.id,e.nom]))}</select>
  <select data-f="sx" aria-label="Compositor"><option value="">Dones i homes</option>${opt('sx',[['d','Dones'],['h','Homes']])}</select>
  <select data-f="i" aria-label="Instrument"><option value="">Qualsevol instrument</option>${opt('i',D.instruments.map((n,i)=>[i,n]))}</select>
  <select data-f="u" aria-label="Durada"><option value="">Qualsevol durada</option>${opt('u',TRAMS.map(t=>[t[0],t[1]]))}</select>
  ${fi}</div>`}
/* Munta capçalera i barra; cada canvi de filtre crida pinta(F). opc: senseQ (la cerca és a la pàgina), nomesQ (la resta de filtres són a la pàgina) */
function arrenca(titol,pinta,opc={}){OPC=opc;
  document.body.insertAdjacentHTML('afterbegin',capcalera()+`<div class="gfil"><p class="fg-carrega">Carregant 28.000 obres…</p></div>`);
  let t;const lliga=()=>{const q=$('#f-q');if(q)q.oninput=e=>{clearTimeout(t);t=setTimeout(()=>{S.q=e.target.value;fet()},140)}};
  const fet=()=>{escriu();const F=filtra();$('#f-n').textContent=F.length.toLocaleString('ca')+' obres';pinta(F)};
  arrenca.refa=fet;arrenca.barra=()=>{$('.gfil').innerHTML=barra();lliga()};
  carrega().then(()=>{llegeix();arrenca.barra();if(fix())repMunta();
    $('.gfil').onclick=e=>{const b=e.target.closest('button');if(!b)return;
      if(b.id==='f-net'){for(const k of ['v','tr','sx','i','u','e','q','t'])delete S[k];arrenca.barra();OPC.neteja?.();fet();return}
      const k=b.dataset.k;if(!k)return;S[k]=S[k]===b.dataset.x?'':b.dataset.x;b.classList.toggle('on',!!S[k]);b.setAttribute('aria-pressed',!!S[k]);
      if(k==='rf'){if(S.rf)repMunta();else repTreu()}fet()};
    $('.gfil').onchange=e=>{const s=e.target.closest('select');if(!s)return;S[s.dataset.f]=s.value;fet()};
    fet()}).catch(e=>{console.error(e);$('.gfil').innerHTML='<p class="fg-carrega">No s\'han pogut carregar les dades.</p>'});
}
/* Fitxa d'obra amb reproductor i versions */
const principal=g=>g.interp.map(i=>i.nom).join(', ');
function sona(el,o,gi=0,auto=false){const g=o.grav[gi];if(!g){el.innerHTML='';return}const p=g.pistes[0];
  el.innerHTML=g.font==='yt'?`<iframe src="https://www.youtube-nocookie.com/embed/${p.v}?rel=0&playsinline=1${auto?'&autoplay=1':''}" title="${esc(o.titol)}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`
    :`<div class="pa-ia"><span>Internet Archive</span><audio controls ${auto?'autoplay':''} src="${p.u}"></audio></div>`}
function fitxa(el,o){if(!o){el.innerHTML='<p class="pa-buit">Tria una obra per escoltar-la.</p>';return}const c=C.get(o.c),x=XO.get(o.id),f=fix();
  el.innerHTML=`<p class="ax-autor"><a href="../#/compositor/${c.id}">${esc(c.nom)}</a>${vida(c)?', '+vida(c):''}</p><h3 class="ax-tit">${esc(o.titol)}</h3><p class="ax-dades">${[o.cat,anyO(o),o.genere,durT(x.dur)].filter(Boolean).join(' · ')}</p>
  ${o.grav.length?`${f?'':'<div class="pa-disc" id="pa-disc"></div>'}<ol class="pa-vers${f?' amb-play':''}">${o.grav.map((g,i)=>`<li><button data-gv="${i}" aria-current="${f?REP.o===o&&REP.gi===i:i===0}"${f?` aria-label="Escolta ${esc(principal(g))}"`:''}><span>${g.any||''}</span><span>${esc(principal(g))}<small>${esc(g.segell||(g.font==='ia'?'Internet Archive':''))}</small></span></button></li>`).join('')}</ol>`:'<p class="pa-buit">Encara no en tenim cap versió.</p>'}
  <p class="pa-mes"><a href="../#/obra/${o.id}">Fitxa de l'obra</a></p>`;
  if(o.grav.length&&!f)sona($('#pa-disc',el),o,0);
  el.onclick=e=>{const b=e.target.closest('[data-gv]');if(!b)return;$$('[data-gv]',el).forEach(z=>z.setAttribute('aria-current',z===b));if(fix())repToca(o,+b.dataset.gv);else sona($('#pa-disc',el),o,+b.dataset.gv,true)}}
/* Reproductor fix a baix: viu fora de la zona que es repinta, i per això no s'atura en canviar de vista o de filtre */
const REP={o:null,gi:0};
function repMunta(){if($('#rf'))return;document.body.insertAdjacentHTML('beforeend',`<section id="rf" class="rf" aria-label="Reproductor" hidden><div class="rf-disc" id="rf-disc"></div><div class="rf-text"><a id="rf-tit"></a><span id="rf-qui"></span><label>Versió <select id="rf-v"></select></label></div><button class="rf-tanca" id="rf-x" aria-label="Tanca el reproductor">×</button></section>`);
  $('#rf-v').onchange=e=>repToca(REP.o,+e.target.value);$('#rf-x').onclick=()=>{$('#rf-disc').innerHTML='';$('#rf').hidden=true;document.body.classList.remove('amb-rf');REP.o=null}}
function repTreu(){const r=$('#rf');if(r)r.parentNode.removeChild(r);document.body.classList.remove('amb-rf');REP.o=null}
function repToca(o,gi=0){repMunta();REP.o=o;REP.gi=gi;const c=C.get(o.c),g=o.grav[gi];$('#rf').hidden=false;document.body.classList.add('amb-rf');
  $('#rf-tit').textContent=o.titol;$('#rf-tit').href='../#/obra/'+o.id;$('#rf-qui').textContent=c.curt+' · '+principal(g)+(g.any?', '+g.any:'');
  $('#rf-v').innerHTML=o.grav.map((x,i)=>`<option value="${i}" ${i===gi?'selected':''}>${x.any||''} ${esc(principal(x))}</option>`).join('');sona($('#rf-disc'),o,gi,true)}
/* Intèrprets: índex fet a demanda */
let IP=null;
function interprets(){if(IP)return IP;const m=new Map;for(const x of X)for(const g of x.o.grav)for(const p of g.interp){let r=m.get(p.id);if(!r)m.set(p.id,r={id:p.id,nom:p.nom,net:net(p.nom),obres:new Set});r.obres.add(x.o.id)}return IP=[...m.values()]}
/* Llista d'obres (per a les maquetes que en mostren) */
const llistaObres=(l,max=600)=>`<ul class="pa-llista">${l.slice(0,max).map(x=>`<li><button class="${x.o.grav.length?'':'sv'}" data-o="${x.o.id}" aria-current="${S.o===x.o.id}"><span class="t">${esc(x.o.titol)}</span><small>${[x.o.genere,x.o.cat,anyO(x.o)].filter(Boolean).join(' · ')}</small><span class="n">${x.o.grav.length?x.o.grav.length+(x.o.grav.length>1?' versions':' versió'):'sense versió'}</span></button></li>`).join('')}</ul>${l.length>max?`<p class="pa-buit">I ${l.length-max} més. Afina la cerca.</p>`:''}`;
const perObra=(a,b)=>(!!b.o.grav.length-!!a.o.grav.length)||(a.o.any||9e3)-(b.o.any||9e3)||a.o.titol.localeCompare(b.o.titol,'ca');
