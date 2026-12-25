/* Maqueta: catàleg plegable (època > compositor > obres). Només fa servir dades/index.json; cap detall de compositor. */
(async()=>{
  const $=s=>document.querySelector(s),el=$('#pl');
  const E=t=>String(t??'').replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[m]);
  const mil=n=>n.toLocaleString('ca');
  const nat=new Intl.Collator('ca',{numeric:true}).compare;
  const durT=s=>{const m=Math.round(s/60);return !s?'':m<1?'<1 min':m<60?m+' min':Math.floor(m/60)+' h'+(m%60?' '+m%60+' min':'')};
  const mediana=l=>{l=l.filter(Boolean).sort((a,b)=>a-b);return l.length?l[l.length>>1]:0};
  const idSencer=(x,pre)=>{x=String(x);return x[0]==='='?x.slice(1):pre+'-'+x};
  const XEV='<svg class="pl-xev" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3.5 10.5 8 6 12.5"/></svg>';

  let ix;
  try{const v=await fetch('../dades/versio.json',{cache:'no-cache'}).then(r=>r.json());ix=await fetch('../dades/index.json?v='+v.index).then(r=>r.json())}
  catch(e){console.error(e);el.innerHTML='<p class="pl-espera">No s\'ha pogut carregar el catàleg.</p>';return}

  /* Dades planes: per obra, compositor, títol, catàleg, any, tipus, durada (mediana de les versions) i si es pot escoltar */
  const C=ix.compositors,PC=ix.territoris.indexOf('Països Catalans');
  const O=ix.obres.map(([id,c,titol,cat,any,aprox,genere,,,,,,,v])=>({id:idSencer(id,C[c].id),c,titol,cat:cat||'',any:any||0,aprox:!!aprox,t:ix.generes[genere]||'',dur:mediana((v||[]).map(g=>g[1]||0)),sona:!!(v&&v.length)}));
  const per=new Map;O.forEach(o=>{(per.get(o.c)||per.set(o.c,[]).get(o.c)).push(o)});
  const etapa=c=>ETAPA_DE[c.id]||c.e||'';
  const F={v:false,pc:false},obert=new Set,ctl={}; // obert: 'e:barroc', 'c:79'; ctl[c]={t,r}
  const passa=o=>(!F.v||o.sona)&&(!F.pc||C[o.c].t===PC);
  const compte=l=>{let n=0,s=0;for(const o of l)if(passa(o)){n++;if(o.sona)s++}return [n,s]};
  const xifra=([n,s])=>F.v?`${mil(s)} escoltables`:`${mil(n)} obres<span class="pl-sep"> · </span>${mil(s)} escoltables`;
  const anys=e=>`${e.a>800?e.a:''} — ${e.b<2030?e.b:''}`.trim();
  const vida=c=>c.neix&&c.mor&&c.neix!==c.mor?`${c.neix}–${c.mor}`:c.neix?'c. '+c.neix:'';
  const ORD=[['any','Any ↑'],['any-','Any ↓'],['cat','Catàleg'],['dur','Durada ↑'],['dur-','Durada ↓'],['tit','Títol A–Z']];
  const CMP={any:(p,q)=>(!p.any)-(!q.any)||p.any-q.any||nat(p.cat,q.cat),cat:(p,q)=>(!p.cat)-(!q.cat)||nat(p.cat,q.cat)||nat(p.titol,q.titol),dur:(p,q)=>(!p.dur)-(!q.dur)||p.dur-q.dur,tit:(p,q)=>nat(p.titol,q.titol)};

  function obres(ci){
    const s=ctl[ci]||={t:'',r:'any'},tot=per.get(ci).filter(passa),tipus=[...new Set(tot.map(o=>o.t).filter(Boolean))].sort(nat);
    let l=tot.filter(o=>!s.t||o.t===s.t);const k=s.r.replace('-',''),inv=s.r.endsWith('-');
    l.sort(CMP[k]);if(inv){const amb=l.filter(o=>k==='any'?o.any:o.dur),sense=l.filter(o=>!(k==='any'?o.any:o.dur));l=[...amb.reverse(),...sense]}
    const sel=(k,et,ops,val)=>`<label class="pl-sel"><span>${et}:</span><select data-ctl="${k}" data-c="${ci}">${ops.map(([v,n])=>`<option value="${E(v)}"${v===val?' selected':''}>${E(n)}</option>`).join('')}</select></label>`;
    return `<div class="pl-obres"><div class="pl-ctl">${tipus.length>1?sel('t','Tipus',[['','Tots ('+tot.length+')'],...tipus.map(t=>[t,t+' ('+tot.filter(o=>o.t===t).length+')'])],s.t):''}${sel('r','Ordre',ORD,s.r)}</div>
      <ul>${l.map(o=>`<li><a href="../#/obra/${E(o.id)}"><span class="pl-o-t">${E(o.titol)}</span><span class="pl-o-d">${[o.cat&&E(o.cat),o.any?(o.aprox?'c. ':'')+o.any:'',durT(o.dur)].filter(Boolean).join('<span class="pl-sep"> · </span>')}</span><span class="pl-o-s${o.sona?' si':''}" ${o.sona?'title="Es pot escoltar" aria-label="Es pot escoltar"':'aria-hidden="true"'}></span></a></li>`).join('')||'<li class="pl-buit">Cap obra amb aquests filtres.</li>'}</ul></div>`;
  }
  function compositors(eid){
    const cs=C.map((c,i)=>[c,i]).filter(([c,i])=>etapa(c)===eid&&per.has(i)).map(([c,i])=>[c,i,compte(per.get(i))]).filter(x=>x[2][0]).sort((a,b)=>(a[0].neix||0)-(b[0].neix||0)||nat(a[0].nom,b[0].nom));
    return `<div class="pl-dins">${cs.map(([c,i,n])=>{const k='c:'+i,ob=obert.has(k);
      return `<section class="pl-c${ob?' obert':''}"><button class="pl-fr" data-k="${k}" aria-expanded="${ob}">${XEV}<span class="pl-nom">${E(c.nom)}</span><span class="pl-dat">${vida(c)}</span><span class="pl-n">${xifra(n)}</span></button>${ob?obres(i):''}</section>`}).join('')}</div>`;
  }
  function pinta(){
    const ET=[...ETAPES];if(C.some(c=>!etapa(c)&&per.has(C.indexOf(c))))ET.push({id:'',nom:'Sense època',a:800,b:2030});
    let tn=0,ts=0;
    el.innerHTML=ET.map(e=>{const l=C.map((c,i)=>i).filter(i=>etapa(C[i])===e.id&&per.has(i)).flatMap(i=>per.get(i)),n=compte(l);tn+=n[0];ts+=n[1];if(!n[0])return '';
      const k='e:'+e.id,ob=obert.has(k);
      return `<section class="pl-e e-${e.id||'cap'}${ob?' obert':''}"><button class="pl-fr" data-k="${k}" aria-expanded="${ob}">${XEV}<span class="pl-nom">${E(e.nom)}</span><span class="pl-dat">${anys(e)}</span><span class="pl-n">${xifra(n)}</span></button>${ob?compositors(e.id):''}</section>`}).join('');
    $('#pl-total').innerHTML=xifra([tn,ts])+' en total';
  }
  el.addEventListener('click',ev=>{const b=ev.target.closest('.pl-fr');if(!b)return;const k=b.dataset.k;obert.has(k)?obert.delete(k):obert.add(k);pinta();el.querySelector(`[data-k="${k}"]`)?.focus({focusVisible:false,preventScroll:true})});
  el.addEventListener('change',ev=>{const s=ev.target.closest('[data-ctl]');if(!s)return;const c=+s.dataset.c;(ctl[c]||={t:'',r:'any'})[s.dataset.ctl]=s.value;pinta();el.querySelector(`[data-ctl="${s.dataset.ctl}"][data-c="${c}"]`)?.focus()});
  document.querySelector('.pl-filtres').addEventListener('click',ev=>{const b=ev.target.closest('[data-f]');if(!b)return;F[b.dataset.f]=!F[b.dataset.f];b.setAttribute('aria-pressed',F[b.dataset.f]);pinta()});
  pinta();
})();
