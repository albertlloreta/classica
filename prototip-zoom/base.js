/* Base del prototip: dades, filtres globals (claus v, tr, sx, i, u, e, q), fitxes i reproductor fix.
   Ve de propostes-arxiu/comu.js, adaptat. */
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
const net=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const anyO=o=>o.any?(o.af==='ed'?'publ. ':o.aprox?'c. ':'')+o.any:'';
const durT=s=>{if(!s)return '';const m=Math.round(s/60);return m<1?'<1 min':m<60?m+' min':Math.floor(m/60)+' h'+(m%60?' '+m%60+' min':'')};
const TRAMS=[['curta','Menys de 5 min',0,300],['5-15','De 5 a 15 min',300,900],['15-30','De 15 a 30 min',900,1800],['30-60','De 30 min a 1 h',1800,3600],['llarga','Més d\'1 hora',3600,1e9]];
const vida=c=>c.recull?(c.neix?'c. '+c.neix:''):`${c.neix}–${c.mor&&c.mor!==c.neix?c.mor:''}`;
const fmt=n=>n.toLocaleString('ca');
let D,C=new Map,X=[],XO=new Map,S={};
const durG=g=>g.pistes.reduce((t,p)=>t+(p.s||0),0);
const mediana=l=>{l=[...l].sort((a,b)=>a-b);return l.length?l[l.length>>1]:0};
function carrega(){return fetch('../dades.json').then(r=>r.json()).then(d=>{D=d;for(const c of d.compositors)C.set(c.id,c);
  X=d.obres.filter(o=>C.has(o.c)).map(o=>{const c=C.get(o.c);return {o,c,e:c.e,tr:c.t,dona:!!c.dona,dur:mediana(o.grav.map(durG)),ins:new Set(o.ins||[]),esc:o.grav.length>0,
    txt:net([o.titol,o.cat,c.nom,...o.grav.flatMap(g=>g.interp.map(x=>x.nom))].join(' ')),h:hash(o.id)}});
  for(const x of X)XO.set(x.o.id,x)})}
function hash(s){let h=0;for(const ch of s)h=(h*31+ch.charCodeAt(0))|0;return (h>>>0)%1000/1000}
/* Estat a l'adreça: claus de filtre de l'arxiu, i z (anys visibles), ev (eix vertical), c i o (tria) */
const llegeix=()=>{S=Object.fromEntries(new URLSearchParams(location.hash.slice(1)))};
let tEsc;const escriu=()=>{clearTimeout(tEsc);tEsc=setTimeout(()=>history.replaceState(null,'','#'+new URLSearchParams(Object.entries(S).filter(([,v])=>v!==''&&v!=null))),200)};
/* Comparar: clau cmp=id1,id2 (la mateixa que fa servir la web) */
const cmpL=()=>(S.cmp||'').split(',').filter(id=>C.has(id)&&!C.get(id).recull).slice(0,6), cmpOn=()=>cmpL().length>=2;
function cmpHtml(){const l=cmpL();return `<span class="cmp-t">Comparar</span><div class="cmp-xips">${l.map(id=>`<span class="cmp-x">${esc(C.get(id).curt)}<button data-treu="${id}" aria-label="Treu ${esc(C.get(id).nom)}">×</button></span>`).join('')}</div>${l.length<6?`<div class="cmp-q"><input id="cmp-q" type="search" placeholder="${l.length?'Afegeix-ne un altre':'Tria dos compositors o més'}" autocomplete="off" aria-label="Afegeix un compositor per comparar"><div class="cmp-res" id="cmp-res" role="listbox" hidden></div></div>`:''}${l.length?'<button class="cmp-buida">Buida</button>':''}${l.length===1?'<span class="cmp-n">Cal un altre compositor per comparar</span>':''}`}
function filtra(){const cm=cmpOn()?new Set(cmpL()):null,q=net(S.q).split(/\s+/).filter(Boolean),tr=S.tr==null||S.tr===''?null:+S.tr,T=S.u&&TRAMS.find(t=>t[0]===S.u);
  return X.filter(x=>(!cm||cm.has(x.o.c))&&(!S.v||x.esc)&&(tr==null||x.tr===tr)&&(!S.sx||(S.sx==='d')===x.dona)&&(!S.e||x.e===S.e)&&(S.i==null||S.i===''||x.ins.has(+S.i))&&(!T||x.dur>=T[2]&&x.dur<T[3])&&(!q.length||q.every(w=>x.txt.includes(w))))}
const tog=(k,v,n)=>`<button class="ax-tog${String(S[k]??'')===v?' on':''}" data-k="${k}" data-x="${v}" aria-pressed="${String(S[k]??'')===v}">${n}</button>`;
function barra(){const opt=(k,l)=>l.map(([v,n])=>`<option value="${v}" ${String(S[k]??'')===String(v)?'selected':''}>${esc(n)}</option>`).join('');
  return `<div class="fg-barra" role="search"><div class="cq"><input id="f-q" type="search" placeholder="Cerca un compositor o una obra" value="${esc(S.q||'')}" autocomplete="off" aria-label="Cerca" aria-controls="f-res" aria-autocomplete="list"><div id="f-res" class="f-res" role="listbox" hidden></div></div>
  ${tog('v','1','Només les que es poden escoltar')}${tog('tr','0','Països Catalans')}
  <select data-f="e" aria-label="Època"><option value="">Totes les èpoques</option>${opt('e',ETAPES.map(e=>[e.id,e.nom]))}</select>
  <select data-f="sx" aria-label="Compositor"><option value="">Dones i homes</option>${opt('sx',[['d','Dones'],['h','Homes']])}</select>
  <select data-f="i" aria-label="Instrument"><option value="">Qualsevol instrument</option>${opt('i',D.instruments.map((n,i)=>[i,n]))}</select>
  <select data-f="u" aria-label="Durada"><option value="">Qualsevol durada</option>${opt('u',TRAMS.map(t=>[t[0],t[1]]))}</select>
  <button class="fg-plega" id="f-plega" aria-expanded="false">Més filtres</button><span class="fg-n" id="f-n" aria-live="polite"></span><button class="ax-net" id="f-net">Neteja</button></div><div class="cmp" id="f-cmp" role="group" aria-label="Comparar compositors">${cmpHtml()}</div>`}
/* Cerca: filtra i, a més, proposa compositors i obres per anar-hi */
function proposa(){const w=net(S.q).split(/\s+/).filter(Boolean),r=$('#f-res');if(!w.length){r.hidden=true;return}
  const cs=D.compositors.filter(c=>w.every(z=>net(c.nom+' '+c.curt).includes(z))).slice(0,6);
  const os=X.filter(x=>w.every(z=>net(x.o.titol+' '+x.o.cat+' '+x.c.nom).includes(z))).sort((a,b)=>b.esc-a.esc||b.o.grav.length-a.o.grav.length).slice(0,8);
  r.innerHTML=(cs.length?`<p>Compositors</p>${cs.map(c=>`<button role="option" data-vc="${c.id}"><b>${esc(c.nom)}</b> <small>${vida(c)}</small></button>`).join('')}`:'')
    +(os.length?`<p>Obres</p>${os.map(x=>`<button role="option" data-vo="${x.o.id}"><b>${esc(x.o.titol)}</b> <small>${esc(x.c.curt)}${x.o.any?', '+anyO(x.o):', sense any'}</small></button>`).join('')}`:'')||'<p>Res amb aquest text.</p>';
  r.hidden=false}
function arrenca(pinta,ves){
  document.body.insertAdjacentHTML('afterbegin',`<header class="cap"><a class="marca" href="../#/">Clàssica</a><nav aria-label="Vistes"><a href="../#/arxiu/">Arxiu</a> <a href="../#/nuvol" data-cmp>Núvol</a> <a href="../#/mapa" data-cmp>Cronologia</a> <a href="../#/interprets">Intèrprets</a></nav></header><div class="gfil"><p class="fg-carrega">Carregant les obres…</p></div>`);
  let t;const fet=()=>{escriu();const F=filtra();$('#f-n').textContent=fmt(F.length)+' obres';pinta(F)};
  const lliga=()=>{const q=$('#f-q');q.oninput=e=>{clearTimeout(t);t=setTimeout(()=>{S.q=e.target.value;proposa();fet()},160)};
    q.onkeydown=e=>{if(e.key==='ArrowDown'){e.preventDefault();$('#f-res button')?.focus()}else if(e.key==='Escape')$('#f-res').hidden=true;else if(e.key==='Enter'){e.preventDefault();$('#f-res button')?.click()}};
    $('#f-res').onkeydown=e=>{const l=$$('#f-res button'),i=l.indexOf(document.activeElement);if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();const j=i+(e.key==='ArrowDown'?1:-1);(j<0?q:l[Math.min(j,l.length-1)]).focus()}else if(e.key==='Escape'){$('#f-res').hidden=true;q.focus()}}};
  arrenca.refa=fet;
  return carrega().then(()=>{llegeix();$('.gfil').innerHTML=barra();lliga();
    $('.gfil').onclick=e=>{const b=e.target.closest('button');if(!b)return;
      if(b.dataset.posa||b.dataset.treu||b.classList.contains('cmp-buida')){const l=cmpL();S.cmp=(b.dataset.posa?[...l,b.dataset.posa]:b.dataset.treu?l.filter(id=>id!==b.dataset.treu):[]).join(',');
        $('#f-cmp').innerHTML=cmpHtml();navCmp();fet();arrenca.cmp?.();if(b.dataset.posa)$('#cmp-q')?.focus();return}
      if(b.dataset.vc||b.dataset.vo){$('#f-res').hidden=true;ves(b.dataset.vc,b.dataset.vo);return}
      if(b.id==='f-plega'){const o=$('.gfil').classList.toggle('obert');b.setAttribute('aria-expanded',o);return}
      if(b.id==='f-net'){for(const k of ['v','tr','sx','i','u','e','q'])delete S[k];$('.gfil').innerHTML=barra();lliga();fet();return}
      const k=b.dataset.k;if(!k)return;S[k]=S[k]===b.dataset.x?'':b.dataset.x;b.classList.toggle('on',!!S[k]);b.setAttribute('aria-pressed',!!S[k]);fet()};
    $('.gfil').addEventListener('input',e=>{if(e.target.id!=='cmp-q')return;const w=net(e.target.value).split(/\s+/).filter(Boolean),r=$('#cmp-res'),l=cmpL();
      const cs=w.length?D.compositors.filter(c=>!c.recull&&!l.includes(c.id)&&w.every(z=>net(c.nom).includes(z))).slice(0,8):[];
      r.innerHTML=cs.map(c=>`<button role="option" data-posa="${c.id}">${esc(c.nom)} <small>${vida(c)}</small></button>`).join('')||(w.length?'<p>Cap compositor amb aquest nom</p>':'');r.hidden=!w.length});
    $('.gfil').addEventListener('keydown',e=>{if(e.target.id==='cmp-q'&&e.key==='Enter'){e.preventDefault();$('#cmp-res button')?.click()}});
    $('.gfil').onchange=e=>{const s=e.target.closest('select');if(!s)return;S[s.dataset.f]=s.value;fet()};
    document.addEventListener('pointerdown',e=>{if(!e.target.closest('.cq'))$('#f-res').hidden=true;if(!e.target.closest('.cmp-q')&&$('#cmp-res'))$('#cmp-res').hidden=true});navCmp();
    fet()}).catch(e=>{console.error(e);$('.gfil').innerHTML='<p class="fg-carrega">No s\'han pogut carregar les dades.</p>'});
}
/* Els enllaços a Núvol i Cronologia porten la comparació */
function navCmp(){const l=cmpL();$$('.cap a[data-cmp]').forEach(a=>{a.href=a.getAttribute('href').split('?')[0]+(l.length?'?cmp='+l.join(','):'')})}
/* Reproductor fix a baix: fora de la zona que es repinta, no s'atura en moure's */
const principal=g=>g.interp.map(i=>i.nom).join(', ');
function sona(el,o,gi=0){const g=o.grav[gi];if(!g){el.innerHTML='';return}const p=g.pistes[0];
  el.innerHTML=g.font==='yt'?`<iframe src="https://www.youtube-nocookie.com/embed/${p.v}?rel=0&playsinline=1&autoplay=1" title="${esc(o.titol)}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`
    :`<div class="pa-ia"><span>Internet Archive</span><audio controls autoplay src="${p.u}"></audio></div>`}
const REP={o:null,gi:0};
function repToca(o,gi=0){let r=$('#rf');if(!r){document.body.insertAdjacentHTML('beforeend',`<section id="rf" class="rf" aria-label="Reproductor"><div class="rf-disc" id="rf-disc"></div><div class="rf-text"><button class="rf-tit" id="rf-tit"></button><span id="rf-qui"></span><label>Versió <select id="rf-v"></select></label></div><button class="rf-tanca" id="rf-x" aria-label="Tanca el reproductor">×</button></section>`);
    r=$('#rf');$('#rf-v').onchange=e=>repToca(REP.o,+e.target.value);$('#rf-x').onclick=()=>{$('#rf-disc').innerHTML='';r.hidden=true;document.body.classList.remove('amb-rf');REP.o=null;repToca.canvi?.()};$('#rf-tit').onclick=()=>repToca.ves?.(REP.o)}
  REP.o=o;REP.gi=gi;const c=C.get(o.c),g=o.grav[gi];r.hidden=false;document.body.classList.add('amb-rf');
  $('#rf-tit').textContent=o.titol;$('#rf-qui').textContent=c.curt+' · '+principal(g)+(g.any?', '+g.any:'');
  $('#rf-v').innerHTML=o.grav.map((x,i)=>`<option value="${i}" ${i===gi?'selected':''}>${x.any||''} ${esc(principal(x))}${x.dor?" · Diapason d'Or":''}</option>`).join('');sona($('#rf-disc'),o,gi);repToca.canvi?.()}
/* Fitxes del panell lateral */
const INFO={},info=id=>INFO[id]??=fetch(`../info/${id}.json`).then(r=>r.ok?r.json():{}).catch(()=>({}));
function fitxaObra(el,o,F){const c=C.get(o.c),x=XO.get(o.id);
  el.innerHTML=`<p class="pn-de"><button class="pn-c" data-vc="${c.id}">${esc(c.nom)}</button>${vida(c)?', '+vida(c):''}</p><h2 class="pn-tit">${esc(o.titol)}</h2>
  <dl class="pn-dl">${[['Catàleg',o.cat],['Any',anyO(o)],['Tipus',o.genere],['Instruments',(o.ins||[]).map(i=>D.instruments[i]).join(', ')],['Durada',durT(x.dur)]].filter(r=>r[1]).map(([k,v])=>`<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
  ${o.grav.length?`<h3 class="pn-h">${o.grav.length===1?'1 versió':o.grav.length+' versions'}</h3><ol class="pa-vers amb-play">${o.grav.map((g,i)=>`<li><button data-gv="${i}" aria-current="${REP.o===o&&REP.gi===i}" aria-label="Escolta ${esc(principal(g))}"><span>${g.any||''}</span><span>${esc(principal(g))}${g.dor?` <abbr class="dor-m" title="Diapason d'Or">D'Or</abbr>`:''}<small>${esc(g.segell||(g.font==='ia'?'Internet Archive':''))}</small></span></button></li>`).join('')}</ol>`:'<p class="pa-buit">Encara no en tenim cap versió.</p>'}
  <p class="pa-mes"><a href="../#/obra/${o.id}">Fitxa de l'obra a la web</a></p>`;
  el.onclick=e=>{const b=e.target.closest('[data-gv]');if(!b)return;$$('[data-gv]',el).forEach(z=>z.setAttribute('aria-current',z===b));repToca(o,+b.dataset.gv)}}
function fitxaComp(el,c,F){const l=F.filter(x=>x.o.c===c.id),tot=X.filter(x=>x.o.c===c.id),e=ETAPES.find(z=>z.id===c.e);
  const esc_=l.filter(x=>x.esc).sort((a,b)=>(a.o.any||9e3)-(b.o.any||9e3));
  el.innerHTML=`<h2 class="pn-tit">${esc(c.nom)}</h2><dl class="pn-dl">${[['Anys',vida(c)],['Lloc',c.lloc],['Època',e?.nom],['Territori',D.territoris[c.t]],['Obres',`${fmt(tot.length)} al catàleg, ${fmt(tot.filter(x=>x.esc).length)} escoltables`+(l.length!==tot.length?`; ${fmt(l.length)} amb els filtres`:'')],['Amb any',fmt(tot.filter(x=>x.o.any).length)]].filter(r=>r[1]).map(([k,v])=>`<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
  <div id="pn-bio"></div>${esc_.length?`<h3 class="pn-h">Escoltables${l.length!==tot.length?' amb els filtres':''}</h3><ul class="pn-ob">${esc_.slice(0,80).map(x=>`<li><button data-vo="${x.o.id}"><span>${anyO(x.o)}</span>${esc(x.o.titol)}</button></li>`).join('')}</ul>${esc_.length>80?`<p class="pa-buit">I ${esc_.length-80} més.</p>`:''}`:''}
  <p class="pa-mes"><a href="../#/compositor/${c.id}">Fitxa del compositor a la web</a></p>`;
  el.onclick=null;
  info(c.id).then(d=>{const b=$('#pn-bio',el);if(!b||!d.bio?.t)return;b.innerHTML=`<p class="pn-bio" lang="${d.bio.l||'ca'}">${esc(d.bio.t)}</p>${(d.bio.mes||[]).slice(0,2).map(p=>`<p class="pn-bio" lang="${d.bio.l||'ca'}">${esc(p)}</p>`).join('')}<p class="pn-font">Font: ${d.bio.u?`<a href="${esc(d.bio.u)}" target="_blank" rel="noopener">Viquipèdia</a>`:'Viquipèdia'}, CC BY-SA</p>`})}
