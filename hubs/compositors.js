/* Hub de compositors: #/compositors/q=…&e=…&t=…&s=d|h&esc=1&o=…&v=g (filtres, ordre i vista a l'adreça) */
(()=>{
const ORD=[['cog','cognom'],['neix','naixement'],['obr','obres'],['esc','obres escoltables']];
const TRAM=120;
let X=null; // índex calculat un sol cop
const prepara=()=>{
  if(X)return X;
  const nO={},nE={};for(const o of D.obres){nO[o.c]=(nO[o.c]||0)+1;if(o.grav.length)nE[o.c]=(nE[o.c]||0)+1}
  const col=new Intl.Collator('ca',{sensitivity:'base'});
  /* Clau de cognom: «curt» porta el nom de pila quan cal distingir (Alessandro Scarlatti, C. P. E. Bach); es treu, llevat de reculls i reis (Alfons X) */
  const cognom=c=>{const k=c.curt||c.nom;if(c.recull||c.anonim)return k;
    const p=c.nom.split(' ')[0]+' ',r=k.replace(/^([A-ZÀ-Ý]\.\s*)+/,''),s=r.startsWith(p)&&r.length>p.length?r.slice(p.length):r;return /^[IVXL]+$/.test(s)?k:s};
  const clau=c=>cognom(c).replace(/^(d'|de |del |da |di |van |von |le |la )+/i,'')+' '+c.nom;
  X=D.compositors.map(c=>({c,id:c.id,e:ETAPA_DE[c.id]||c.e||(c.anonim?epO(D.obres.find(o=>o.c===c.id)):''),t:c.t??null,dona:!!c.dona,rec:!!c.recull||!!c.anonim,
    no:nO[c.id]||0,ne:nE[c.id]||0,k:clau(c),tx:net(c.nom+' '+(c.curt||'')+' '+(c.lloc||''))}));
  X.col=col;return X;
};
HUBS.compositors=()=>{
  const L=prepara(),f=milP,pl=(n,u,v)=>`${f(n)} ${n===1?u:v}`,etN=id=>ETAPES.find(e=>e.id===id)?.nom||'';
  const P=new URLSearchParams(location.hash.split('/')[2]||''),llista=k=>(P.get(k)||'').split(',').filter(Boolean);
  const S={q:P.get('q')||'',e:new Set(llista('e').filter(id=>ETAPES.some(x=>x.id===id))),t:new Set(llista('t').map(Number).filter(n=>D.territoris[n]!=null)),
    s:['d','h'].includes(P.get('s'))?P.get('s'):'',esc:P.get('esc')==='1',o:ORD.some(x=>x[0]===P.get('o'))?P.get('o'):'cog',v:P.get('v')==='g'?'g':'l'};
  const nEscT=L.filter(x=>x.ne&&!x.c.anonim).length,nDon=L.filter(x=>x.dona).length;
  const xip=(g,v,n)=>`<button class="cp-x" data-g="${g}" data-v="${v}" aria-pressed="false">${esc(n)} <small></small></button>`;
  const TER=D.territoris.map((n,i)=>[i,n]).filter(([i])=>L.some(x=>x.t===i));
  main.innerHTML=`<div class="ep cp"><h1>${t('Compositors i compositores')}</h1>
  <p class="dades">${pl(L.filter(x=>!x.c.anonim).length,t('compositor/a'),t('compositors/es'))} · ${t('{0} amb obres escoltables',f(nEscT))} · ${pl(nDon,t('dona'),t('dones'))}</p>
  <div class="cp-barra"><input id="cp-q" type="search" placeholder="${t('Cerca per nom o lloc')}" autocomplete="off" aria-label="${t('Cerca per nom o lloc')}" value="${esc(S.q)}">
  <p class="ep-ord cp-ord" role="group" aria-label="${t('Ordre')}">${t('Ordena per')} ${ORD.map(([k,n])=>`<button data-o="${k}" aria-pressed="${k===S.o}">${t(n)}</button>`).join('')}</p>
  <p class="cp-vis" role="group" aria-label="${t('Vista')}"><button data-vis="l" aria-pressed="${S.v==='l'}">${t('Llista')}</button><button data-vis="g" aria-pressed="${S.v==='g'}">${t('Retrats')}</button></p></div>
  <div class="cp-f">
   <div class="cp-fg" role="group" aria-label="${t('Època')}"><span>${t('Època')}</span><div>${ETAPES.map(e=>xip('e',e.id,t(e.nom))).join('')}</div></div>
   <div class="cp-fg" role="group" aria-label="${t('Territori')}"><span>${t('Territori')}</span><div>${TER.map(([i,n])=>xip('t',i,t(n))).join('')}</div></div>
   <div class="cp-fg" role="group" aria-label="${t('Altres')}"><span>${t('Altres')}</span><div>${xip('s','d',t('Dones'))}${xip('s','h',t('Homes'))}${xip('esc','1',t('Amb obres escoltables'))}</div></div>
  </div>
  <div class="cp-res"><span class="in-n" id="cp-n" aria-live="polite"></span><button class="cp-neteja" id="cp-net" hidden>${t('Treu els filtres')}</button></div>
  <ol class="cp-ll" id="cp-ll"></ol><p class="cp-mes"><button id="cp-mes" hidden></button></p></div>`;
  const ll=$('#cp-ll'),mes=$('#cp-mes');let res=[],fet=0;
  /* Filtre amb un grup exclòs, per als recomptes de cada xip */
  const passa=(x,w,sense)=>(sense==='e'||!S.e.size||S.e.has(x.e))&&(sense==='t'||!S.t.size||S.t.has(x.t))
    &&(sense==='s'||!S.s||(S.s==='d'?x.dona:!x.dona&&!x.rec))&&(sense==='esc'||!S.esc||x.ne>0)&&w.every(z=>x.tx.includes(z));
  const desa=()=>{const p=new URLSearchParams();if(S.q)p.set('q',S.q);if(S.e.size)p.set('e',[...S.e].join(','));if(S.t.size)p.set('t',[...S.t].join(','));
    if(S.s)p.set('s',S.s);if(S.esc)p.set('esc','1');if(S.o!=='cog')p.set('o',S.o);if(S.v==='g')p.set('v','g');
    history.replaceState(null,'','#/compositors'+(p.size?'/'+p.toString().replace(/%2C/g,','):''))};
  const cara=x=>`<span class="cp-cara" aria-hidden="true">${esc(x.k.charAt(0).toUpperCase())}${retrat(x.id,'alt="" loading="lazy"','m')}</span>`;
  const fila=x=>{const c=x.c;return `<li>${cara(x)}<div class="cp-qui"><a href="#/compositor/${c.id}">${esc(c.nom)}</a><small>${vida(c)}${c.lloc?', '+esc(c.lloc):''}</small></div>`
    +`<span class="cp-dd">${x.e?`<a class="cp-ep" href="#/etapa/${x.e}">${esc(t(etN(x.e)))}</a>`:''}<span class="cp-n">${pl(x.no,t('obra'),t('obres'))} · ${f(x.ne)} ${x.ne===1?t('escoltable'):t('escoltables')}</span></span>${radioC(c)||'<span class="cp-r0"></span>'}</li>`};
  const graella=x=>{const c=x.c;return `<li><a href="#/compositor/${c.id}">${cara(x)}<b>${esc(c.curt||c.nom)}</b></a><small>${vida(c)}</small><small>${pl(x.no,t('obra'),t('obres'))} · ${f(x.ne)} ${t('escolt.')}</small></li>`};
  const tram=()=>{const fi=Math.min(res.length,fet+(fet?200:TRAM));ll.insertAdjacentHTML('beforeend',res.slice(fet,fi).map(S.v==='g'?graella:fila).join(''));fet=fi;
    const r=res.length-fet;mes.hidden=r<=0;if(r>0)mes.textContent=t("Mostra'n més ({0})",f(r))};
  const xips=w=>{for(const b of main.querySelectorAll('.cp-x')){const g=b.dataset.g,v=b.dataset.v;
    const on=g==='e'?S.e.has(v):g==='t'?S.t.has(+v):g==='s'?S.s===v:S.esc;
    const n=L.filter(x=>passa(x,w,g)&&(g==='e'?x.e===v:g==='t'?x.t===+v:g==='s'?(v==='d'?x.dona:!x.dona&&!x.rec):x.ne>0)).length;
    b.setAttribute('aria-pressed',on);b.querySelector('small').textContent=f(n);b.disabled=!n&&!on}};
  const CMP={cog:(a,b)=>L.col.compare(a.k,b.k),neix:(a,b)=>a.c.neix-b.c.neix||L.col.compare(a.k,b.k),obr:(a,b)=>b.no-a.no||b.ne-a.ne||L.col.compare(a.k,b.k),esc:(a,b)=>b.ne-a.ne||b.no-a.no||L.col.compare(a.k,b.k)};
  const pinta=()=>{const w=net(S.q).split(/\s+/).filter(Boolean);
    res=L.filter(x=>passa(x,w)).sort(CMP[S.o]);
    $('#cp-n').textContent=pl(res.filter(x=>!x.c.anonim).length,t('compositor/a'),t('compositors/es'));
    $('#cp-net').hidden=!(S.e.size||S.t.size||S.s||S.esc||S.q);
    ll.className='cp-ll'+(S.v==='g'?' cp-g':'');ll.innerHTML='';fet=0;tram();xips(w);
    if(!res.length)ll.innerHTML='<li class="in-buit">'+t('Cap resultat amb aquests filtres.')+'</li>';desa()};
  main.querySelector('.cp-f').onclick=ev=>{const b=ev.target.closest('.cp-x');if(!b)return;const g=b.dataset.g,v=b.dataset.v;
    if(g==='e')S.e.has(v)?S.e.delete(v):S.e.add(v);else if(g==='t')S.t.has(+v)?S.t.delete(+v):S.t.add(+v);else if(g==='s')S.s=S.s===v?'':v;else S.esc=!S.esc;pinta()};
  main.querySelector('.cp-ord').onclick=ev=>{const b=ev.target.closest('[data-o]');if(!b)return;S.o=b.dataset.o;main.querySelectorAll('[data-o]').forEach(x=>x.setAttribute('aria-pressed',x===b));pinta()};
  main.querySelector('.cp-vis').onclick=ev=>{const b=ev.target.closest('[data-vis]');if(!b)return;S.v=b.dataset.vis;main.querySelectorAll('[data-vis]').forEach(x=>x.setAttribute('aria-pressed',x===b));pinta()};
  $('#cp-net').onclick=()=>{S.e.clear();S.t.clear();S.s='';S.esc=false;S.q='';$('#cp-q').value='';pinta()};
  mes.onclick=tram;
  let tm;$('#cp-q').oninput=e=>{clearTimeout(tm);tm=setTimeout(()=>{S.q=e.target.value;pinta()},120)};
  pinta();
  return t('Compositors i compositores');
};
})();
