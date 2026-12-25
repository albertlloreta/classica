/* Hub de versions: totes les versions, filtrades en memòria i pintades per trams de 100.
   Estat a l'adreça: #/versions/q=..&dor=1&r=1&d=1960&s=<segell>&e=<època>&t=<tipus>&o=<ordre> */
(()=>{
const TRAM=100;
const ORDRES=[['afegit','Afegides fa poc'],['nou','Disc més recent'],['antic','Disc més antic'],['comp','Compositor'],['obra','Obra']];
let C=null; // dades precalculades, una sola vegada
function prepara(){
  if(C) return C;
  const col=new Intl.Collator('ca',{numeric:true,sensitivity:'base'}).compare;
  const V=GK, n=V.length, grup={};
  for(const [nom,gs] of GRUPS) for(const g of gs) grup[g]=nom;
  const cs=new Map(D.compositors.map(c=>[c.id,c]));
  // rangs d'obra i compositor per ordenar amb números
  const ob=[...new Set(V.map(g=>g.o))], rO=new Map(ob.slice().sort((a,b)=>col(a.titol,b.titol)).map((o,i)=>[o,i]));
  const rC=new Map(D.compositors.slice().sort((a,b)=>col(a.curt||a.nom,b.curt||b.nom)).map((c,i)=>[c.id,i]));
  const any=new Int16Array(n), rob=new Int32Array(n), rco=new Int32Array(n), ep=new Array(n), ti=new Array(n), se=new Array(n), dec=new Int16Array(n);
  const segs=new Map(); let dor=0, mn=1e4, mx=0;
  for(let k=0;k<n;k++){const g=V[k],o=g.o;any[k]=g.any||0;rob[k]=rO.get(o);rco[k]=rC.get(o.c)??1e6;ep[k]=epO(o);ti[k]=grup[o.genere]||'';se[k]=g.segell||'';
    dec[k]=g.any?Math.floor(g.any/10)*10:0;if(g.dor)dor++;if(g.any){if(g.any<mn)mn=g.any;if(g.any>mx)mx=g.any}if(se[k])segs.set(se[k],(segs.get(se[k])||0)+1)}
  const idx=[...Array(n).keys()], O={
    afegit:idx.slice().sort((a,b)=>(V[b].afegit||0)-(V[a].afegit||0)||any[b]-any[a]||rob[a]-rob[b]),
    nou:idx.slice().sort((a,b)=>any[b]-any[a]||rob[a]-rob[b]),
    antic:idx.slice().sort((a,b)=>(any[a]||9999)-(any[b]||9999)||rob[a]-rob[b]),
    comp:idx.slice().sort((a,b)=>rco[a]-rco[b]||rob[a]-rob[b]||any[a]-any[b]),
    obra:idx.slice().sort((a,b)=>rob[a]-rob[b]||any[a]-any[b])};
  const decs=[];for(let d=Math.floor(mn/10)*10;d<=mx;d+=10)decs.push(d);
  return C={V,n,cs,ep,ti,se,dec,O,dor,mn,mx,segs,decs,txt:null};
}
// text de cerca sense accents: només quan algú cerca
function textos(){
  if(C.txt) return C.txt;
  const tO=new Map(), tI=new Map(), t=new Array(C.n);
  const nomI=p=>tI.get(p.id)??(tI.set(p.id,net(p.nom)),tI.get(p.id));
  for(let k=0;k<C.n;k++){const g=C.V[k],o=g.o;let a=tO.get(o);if(a==null){const c=C.cs.get(o.c);a=net(o.titol+' '+(o.cat||'')+' '+(c?c.nom:''));tO.set(o,a)}
    t[k]=a+' '+g.interp.map(nomI).join(' ')}
  return C.txt=t;
}
const BUIT={q:'',dor:0,r:0,d:0,s:'',e:'',t:'',o:'nou'};
function llegeix(id){
  const S={...BUIT},p=new URLSearchParams(id||'');
  S.q=p.get('q')||'';S.dor=p.get('dor')==='1'?1:0;S.r=p.get('r')==='1'?1:0;S.d=+p.get('d')||0;S.s=p.get('s')||'';
  S.e=ETAPES.some(e=>e.id===p.get('e'))?p.get('e'):'';S.t=GRUPS.some(([n])=>n===p.get('t'))?p.get('t'):'';
  S.o=ORDRES.some(([k])=>k===p.get('o'))?p.get('o'):'nou';return S;
}
const escriu=S=>Object.entries(S).filter(([k,v])=>v&&v!==BUIT[k]).map(([k,v])=>k+'='+encodeURIComponent(v)).join('&');
const fl=(n,u,v)=>milP(n)+' '+(n===1?t(u):t(v));
const fila=g=>{const o=g.o,c=C.cs.get(o.c),ip=g.interp,m=ip.slice(0,3).map(p=>`<a href="#/interpret/${p.id}">${esc(p.nom)}</a>`).join(', ');
  return `<li><button class="toca" data-g="#${g.k}" aria-label="${t('Escolta')} ${esc(o.titol)}, ${esc(ip[0]?.nom||'')}, ${g.any||''}">${icona(PLAY)}</button><div class="iv-o"><a href="#/obra/${o.id}">${esc(o.titol)}</a><small><a class="vs-c" href="#/compositor/${o.c}">${esc(c?.curt||c?.nom||'')}</a>${m?' · '+m:''}${ip.length>3?' '+t('i {0} més',ip.length-3):''}</small></div><span class="iv-d">${g.any||''}${g.reed?'<small>'+t('reedició')+'</small>':''}${g.segell?`<small title="${esc(g.segell)}">${esc(g.segell)}</small>`:''}</span><span class="iv-dor">${dorMarca(g)}</span></li>`};
const XEV='<svg viewBox="0 0 10 6" aria-hidden="true"><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>';

window.HUBS=window.HUBS||{};
HUBS.versions=id=>{
  const t0=performance.now();prepara();
  const S=llegeix(id);
  const opt=(l,v)=>l.map(([k,n])=>`<option value="${esc(k)}"${k===v?' selected':''}>${esc(n)}</option>`).join('');
  main.innerHTML=`<div class="ep vs"><h1>${t('Versions')}</h1>
  <p class="dades">${fl(C.n,'versió','versions')} · ${t("{0} amb Diapason d'Or",milP(C.dor))} · ${fl(C.segs.size,'segell','segells')} · ${t("de l'any {0} a l'any {1}",C.mn,C.mx)}</p>
  <div class="vs-ctl">
    <label class="vs-q"><span class="vh">${t('Cerca')}</span><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></svg><input type="search" autocomplete="off" placeholder="${t('Obra, compositor/a o intèrpret')}" value="${esc(S.q)}"></label>
    <div class="vs-f">
      <button class="vs-x" data-x="dor" aria-pressed="${!!S.dor}">Diapason d'Or <small></small></button>
      <button class="vs-x" data-x="r" aria-pressed="${!!S.r}">${t('Amaga reedicions')}</button>
      <label class="vs-s"><span class="vh">${t('Època')}</span><select data-s="e"><option value="">${t('Totes les èpoques')}</option>${opt(ETAPES.map(e=>[e.id,t(e.nom)]),S.e)}</select>${XEV}</label>
      <label class="vs-s"><span class="vh">${t("Tipus d'obra")}</span><select data-s="t"><option value="">${t('Tots els tipus')}</option>${opt(GRUPS.map(([n])=>[n,t(n)]),S.t)}</select>${XEV}</label>
      <div class="vs-seg"><button class="vs-sb" aria-expanded="false" aria-haspopup="true"><span></span>${XEV}</button>
        <div class="vs-pop" hidden><input type="search" autocomplete="off" placeholder="${t('Cerca un segell')}" aria-label="${t('Cerca un segell')}"><div class="vs-pl" role="list"></div></div></div>
      <label class="vs-s vs-o"><span class="vh">${t('Ordre')}</span><select data-s="o">${opt(ORDRES.map(([k,n])=>[k,t(n)]),S.o)}</select>${XEV}</label>
    </div>
    <div class="vs-h" role="group" aria-label="${t('Versions per dècada del disc')}"></div>
  </div>
  <div class="vs-est"><p class="vs-n" aria-live="polite"></p><button class="vs-tot" hidden>${t('Treu els filtres')}</button></div>
  <ol class="iv-l vs-l"></ol>
  <p class="vs-peu"><button class="vs-mes" hidden></button></p></div>`;
  const el=s=>main.querySelector(s), L=el('.vs-l'), mes=el('.vs-mes'), q=el('.vs-q input'), pop=el('.vs-pop'), sb=el('.vs-sb');
  let R=[], fets=0, carregaR=null;

  const pinta=()=>{const a=fets,b=Math.min(R.length,a+TRAM);let h='';for(let i=a;i<b;i++)h+=fila(C.V[R[i]]);L.insertAdjacentHTML('beforeend',h);fets=b;
    const r=R.length-fets;mes.hidden=!r;mes.textContent=r>TRAM?t("Mostra'n {0} més",TRAM):t('Mostra les {0} que queden',milP(r));if(typeof marca==='function')marca()};

  function filtra(){
    const w=S.q?net(S.q).split(/\s+/).filter(Boolean):[], T=w.length?textos():null, V=C.V, ord=C.O[S.o];
    const nD=new Map(), nS=new Map(), nE={}, nT={}; let nDor=0; R=[];
    for(let i=0;i<ord.length;i++){const k=ord[i],g=V[k];
      if(S.r&&g.reed) continue;
      if(w.length){const t=T[k];let ok=true;for(const x of w)if(!t.includes(x)){ok=false;break}if(!ok)continue}
      const fDor=!S.dor||!!g.dor, fD=!S.d||C.dec[k]===S.d, fS=!S.s||C.se[k]===S.s, fE=!S.e||C.ep[k]===S.e, fT=!S.t||C.ti[k]===S.t;
      const m=fDor+fD+fS+fE+fT; if(m<4) continue;
      const tot=m===5; if(tot){R.push(k);if(g.dor)nDor++}
      if(tot||!fD){const d=C.dec[k];if(d)nD.set(d,(nD.get(d)||0)+1)}
      if(tot||!fS){const s=C.se[k];if(s)nS.set(s,(nS.get(s)||0)+1)}
      if(tot||!fE){const e=C.ep[k];nE[e]=(nE[e]||0)+1}
      if(tot||!fT){const t=C.ti[k];nT[t]=(nT[t]||0)+1}
    }
    // xips i desplegables amb recompte
    el('[data-x=dor] small').textContent=milP(nDor);
    for(const o of el('[data-s=e]').options)if(o.value)o.textContent=`${t(ETAPES.find(e=>e.id===o.value).nom)} (${milP(nE[o.value]||0)})`;
    for(const o of el('[data-s=t]').options)if(o.value)o.textContent=`${t(o.value)} (${milP(nT[o.value]||0)})`;
    el('[data-s=e]').classList.toggle('actiu',!!S.e);el('[data-s=t]').classList.toggle('actiu',!!S.t);
    sb.querySelector('span').textContent=S.s?S.s:t('Tots els segells');sb.classList.toggle('actiu',!!S.s);
    C.nS=nS;if(!pop.hidden)llistaS();
    // histograma per dècada
    const mxD=Math.max(1,...C.decs.map(d=>nD.get(d)||0));
    el('.vs-h').innerHTML=`<div class="vs-hb">${C.decs.map(d=>{const n=nD.get(d)||0;return `<button data-d="${d}" aria-pressed="${S.d===d}" aria-label="${t('Dècada del {0}',d)}: ${fl(n,'versió','versions')}" title="${d}–${d+9}: ${milP(n)}"${n||S.d===d?'':' disabled'}><i style="height:${n?Math.max(4,n/mxD*100):0}%"></i></button>`}).join('')}</div><div class="vs-he" aria-hidden="true">${C.decs.map(d=>`<span>${d%50===0||d===C.decs[0]&&d%50>20||d===C.decs.at(-1)&&d%50<30?d:''}</span>`).join('')}</div>`;
    const act=S.q||S.dor||S.r||S.d||S.s||S.e||S.t;
    el('.vs-n').innerHTML=carregaR?t('Carregant les dades de reedicions…'):`${fl(R.length,'versió','versions')}${S.d?' · '+t('dècada del {0}',S.d):''}`;
    el('.vs-tot').hidden=!act;
    L.innerHTML='';fets=0;pinta();
    history.replaceState(null,'','#/versions'+(escriu(S)?'/'+escriu(S):''));
  }
  function llistaS(){
    const w=net(pop.querySelector('input').value.trim()), l=[...C.nS].filter(([s])=>!w||net(s).includes(w)).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'ca'));
    pop.querySelector('.vs-pl').innerHTML=(S.s?`<button data-sg="">${t('Tots els segells')}</button>`:'')+l.slice(0,150).map(([s,n])=>`<button data-sg="${esc(s)}" aria-pressed="${s===S.s}">${esc(s)} <small>${milP(n)}</small></button>`).join('')+(l.length>150?`<p>${t('I {0} més: escriu per trobar-los',milP(l.length-150))}</p>`:'')+(l.length?'':'<p>'+t('Cap segell amb aquest nom')+'</p>');
  }
  const obreS=o=>{pop.hidden=!o;sb.setAttribute('aria-expanded',o);if(o){pop.querySelector('input').value='';llistaS();pop.querySelector('input').focus()}};
  // Les reedicions vénen amb el detall de cada compositor: es baixen només si es demana amagar-les
  const reed=()=>{if(!S.r||carregaR)return;const l=D.compositors.filter(c=>!detallFet(c.id)).map(c=>detall(c.id).catch(()=>{}));if(!l.length)return;
    carregaR=Promise.all(l).then(()=>{carregaR=null;if(L.isConnected)filtra()});};

  let tq;q.oninput=()=>{clearTimeout(tq);tq=setTimeout(()=>{S.q=q.value.trim();filtra()},160)};
  main.querySelector('.vs').onclick=e=>{const b=e.target.closest('button');if(!b)return;
    if(b.dataset.x){S[b.dataset.x]=S[b.dataset.x]?0:1;b.setAttribute('aria-pressed',!!S[b.dataset.x]);if(b.dataset.x==='r')reed();filtra()}
    else if(b.dataset.d){const d=+b.dataset.d;S.d=S.d===d?0:d;filtra()}
    else if(b===sb)obreS(pop.hidden);
    else if(b.dataset.sg!=null){S.s=b.dataset.sg;obreS(false);sb.focus();filtra()}
    else if(b===mes)pinta();
    else if(b.classList.contains('vs-tot')){Object.assign(S,BUIT,{o:S.o});q.value='';main.querySelectorAll('[data-x]').forEach(x=>x.setAttribute('aria-pressed',false));main.querySelectorAll('select[data-s]').forEach(s=>{if(s.dataset.s!=='o')s.value=''});filtra()}};
  main.querySelector('.vs').onchange=e=>{const s=e.target.closest('select[data-s]');if(s){S[s.dataset.s]=s.value;filtra()}};
  pop.querySelector('input').oninput=llistaS;
  pop.onkeydown=e=>{if(e.key==='Escape'){obreS(false);sb.focus()}else if(e.key==='Enter'&&e.target.matches('input')){e.preventDefault();pop.querySelector('[data-sg]')?.click()}};
  if(!HUBS.versions.fora){HUBS.versions.fora=1;document.addEventListener('pointerdown',e=>{const p=document.querySelector('.vs-pop');if(p&&!p.hidden&&!e.target.closest('.vs-seg')){p.hidden=true;document.querySelector('.vs-sb')?.setAttribute('aria-expanded',false)}})}
  reed();filtra();
  HUBS.versions.ms=Math.round(performance.now()-t0);
  return t('Versions');
};
})();
