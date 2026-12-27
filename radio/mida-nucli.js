/* Nucli comú de la ràdio a mida (pàgina /radio/ i barra de la web): catàleg, tria, sorteig i panell.
   Normes: obres senceres, mai dues seguides del mateix compositor, cap obra repetida a la sessió
   ni de les escoltades els últims 14 dies (localStorage radioMida, per clau estable k del catàleg).
   La tria es desa amb ids estables, mai índexs: mida=1&epoca=barroc,…&c=bach,…&ins=Orgue,…&gen=Cantata,…&nomes=1&pc=1&dona=1&dor=1&veu=v|i
   (nomes: només obres sense cap instrument fora de la tria). A /radio/ va a l'adreça; a tots dos llocs, a localStorage radioMidaTria.
   Dades (format a scripts/radio-graella.py): cataleg.json i p/NN.json, NN = n % np. base = camí fins a radio/. Depèn d'ETAPES (linia.js). */
function MidaNucli(base){
  let CAT=null,carregant=null;const PF=new Map;
  const F={ep:new Set,c:new Set,ins:new Set,gen:new Set,tr:new Set,vc:'',nomes:false,pc:false,dona:false,dor:false};
  const net=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const E=t=>String(t).replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[m]);
  const fmt=n=>n.toLocaleString(LOC);
  function carrega(){return carregant??=fetch(base+'cataleg.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw new Error('catàleg '+r.status);return r.json()}).then(d=>{
    if(LANG==='en')for(const c of d.compositors){c[1]=t(c[1]);c[2]=t(c[2])}CAT=d;CAT.ci=new Map(d.compositors.map((c,i)=>[c[0],i]));CAT.pc=d.territoris.indexOf('Països Catalans');
    CAT.gens=d.generes.map((g,i)=>[g,i]).sort((a,b)=>t(a[0]).localeCompare(t(b[0]),LOC));
  }).catch(e=>{carregant=null;throw e})}
  const fitxer=n=>{const f=base+'p/'+String(n%CAT.np).padStart(2,'0')+'.json';if(!PF.has(f))PF.set(f,fetch(f).then(r=>{if(!r.ok)throw new Error(f);return r.json()}).then(async d=>{if(LANG==='en'){const E=await titolsEn();for(const o of Object.values(d.obres||{}))enObra(o,idObraEn(o,E),E);Object.values(d.compositors||{}).forEach(enComp)}return d}).catch(e=>{PF.delete(f);throw e}));return PF.get(f)};

  /* Filtre: dins d'una categoria, O (Barroc o Classicisme); entre categories, I. Els compositors triats restringeixen (Barroc + Mozart = cap) */
  function tria(){
    const C=CAT.compositors,ep=F.ep,cs=new Set([...F.c].map(id=>CAT.ci.get(id)).filter(i=>i!=null)),
      ins=new Set([...F.ins].map(n=>CAT.instruments.indexOf(n)).filter(i=>i>=0)),gen=new Set([...F.gen].map(n=>CAT.generes.indexOf(n)).filter(i=>i>=0)),trs=new Set([...F.tr].map(n=>CAT.territoris.indexOf(n)).filter(i=>i>=0)),vz=new Set(['Veu','Cor'].map(n=>CAT.instruments.indexOf(n)).filter(i=>i>=0)),l=[];
    CAT.obres.forEach((o,n)=>{const c=C[o[0]],e=o[6]!=null&&CAT.etapes?CAT.etapes[o[6]]:c[5],t=o[7]??c[6]; // etapa i territori propis (obres d'Anònim) o els del compositor
      if((!ep.size||ep.has(e))&&(!cs.size||cs.has(o[0]))&&(!ins.size||(F.nomes?o[2].length&&o[2].every(i=>ins.has(i)):o[2].some(i=>ins.has(i))))&&(!gen.size||gen.has(o[1]))&&(!F.pc||t===CAT.pc)&&(!F.tr.size||trs.has(t))&&(!F.dona||c[7])&&(!F.dor||o[4])&&(!F.vc||(F.vc==='v')===o[2].some(i=>vz.has(i))))l.push(n)});
    return l;
  }

  /* Tria <-> text (adreça o localStorage) */
  function llegeix(q){const l=k=>(q.get(k)||'').split(',').filter(Boolean);
    F.ep=new Set(l('epoca'));F.c=new Set(l('c'));F.ins=new Set(l('ins'));F.gen=new Set(l('gen'));F.tr=new Set(l('tr'));F.nomes=q.get('nomes')==='1';F.pc=q.get('pc')==='1';F.dona=q.get('dona')==='1';F.dor=q.get('dor')==='1';F.vc=['v','i'].includes(q.get('veu'))?q.get('veu'):'';
    return q.has('mida')&&q.get('mida')!=='0'}
  function cadena(){const q=new URLSearchParams();q.set('mida','1');
    for(const [k,s] of [['epoca',F.ep],['c',F.c],['ins',F.ins],['gen',F.gen],['tr',F.tr]])if(s.size)q.set(k,[...s].join(','));
    if(F.nomes&&F.ins.size)q.set('nomes','1');for(const k of ['pc','dona','dor'])if(F[k])q.set(k,'1');if(F.vc)q.set('veu',F.vc);
    return q.toString().replace(/%2C/g,',')}
  const desa=()=>{try{localStorage.radioMidaTria=cadena()}catch{}};
  const recupera=()=>{try{llegeix(new URLSearchParams(localStorage.radioMidaTria||''))}catch{}};

  /* Panell: el mateix a /radio/ i a la web */
  const xip=(k,v,n)=>`<span class="cmp-x">${E(n)}<button data-treu="${k}" data-val="${E(v)}" aria-label="${E(t('Treu {0}',n))}">×</button></span>`;
  function pinta(el){
    const cs=[...F.c].filter(id=>CAT.ci.has(id));
    el.innerHTML=`<div class="md-fila" role="group" aria-label="${t('Èpoques')}"><span class="md-t">${t('Èpoques')}</span>${ETAPES.filter(e=>CAT.etapes.includes(e.id)).map(e=>`<button class="md-tog" data-ep="${e.id}" aria-pressed="${F.ep.has(e.id)}">${E(t(e.nom))}</button>`).join('')}</div>
      <div class="md-fila cmp"><span class="md-t">${t('Compositors/es')}</span><div class="cmp-xips">${cs.map(id=>xip('c',id,CAT.compositors[CAT.ci.get(id)][2])).join('')}</div><div class="cmp-q"><input id="md-q" type="search" placeholder="${t('Afegeix un compositor/a')}" autocomplete="off" aria-label="${t('Afegeix un compositor o compositora')}"><div class="cmp-res" id="md-res" role="listbox" hidden></div></div></div>
      <div class="md-fila cmp"><span class="md-t">${t('Instruments')}</span><div class="cmp-xips">${[...F.ins].map(n=>xip('ins',n,t(n))).join('')}</div><select id="md-ins" aria-label="${t('Afegeix un instrument')}"><option value="">${t('Afegeix…')}</option>${CAT.instruments.filter(n=>!F.ins.has(n)).map(n=>LANG==='en'?`<option value="${E(n)}">${E(t(n))}</option>`:`<option>${E(n)}</option>`).join('')}</select>${F.ins.size?`<button class="md-tog" data-b="nomes" aria-pressed="${F.nomes}">${F.ins.size>1?t('Només aquests'):t('Només aquest')}</button>`:''}</div>
      <div class="md-fila cmp"><span class="md-t">${t('Gènere')}</span><div class="cmp-xips">${[...F.gen].map(g=>xip('gen',g,t(g))).join('')}</div><select id="md-gen" aria-label="${t('Afegeix un gènere')}"><option value="">${t('Afegeix…')}</option>${CAT.gens.filter(([g])=>!F.gen.has(g)).map(([g])=>LANG==='en'?`<option value="${E(g)}">${E(t(g))}</option>`:`<option>${E(g)}</option>`).join('')}</select></div>
      <div class="md-fila">${F.tr.size?`<div class="cmp-xips">${[...F.tr].map(x=>xip('tr',x,t(x))).join('')}</div>`:''}<button class="md-tog" data-vc="v" aria-pressed="${F.vc==='v'}">${t('Vocal')}</button><button class="md-tog" data-vc="i" aria-pressed="${F.vc==='i'}">${t('Instrumental')}</button><button class="md-tog" data-b="pc" aria-pressed="${F.pc}">${t('Països Catalans')}</button><button class="md-tog" data-b="dona" aria-pressed="${F.dona}">${t('Compositores')}</button><button class="md-tog" data-b="dor" aria-pressed="${F.dor}">Diapason d'Or</button></div>
      <div class="md-peu"><button class="rd-play" id="md-escolta"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg>${t('Escolta')}</button><span id="md-n" aria-live="polite"></span><button class="cmp-buida" id="md-net">${t('Neteja')}</button></div>`;
    const l=tria(),h=l.reduce((t,n)=>t+CAT.obres[n][3],0)/3600;
    el.querySelector('#md-n').textContent=l.length?`${fmt(l.length)} ${l.length===1?t('obra'):t('obres')}, ~${h<1?Math.max(1,Math.round(h*60))+' min':fmt(Math.round(h))+' h'}`:t('Cap obra amb aquesta tria');
    el.querySelector('#md-escolta').disabled=!l.length;
  }
  /* h.canvi(): la tria ha canviat (abans de repintar); h.escolta(): botó Escolta */
  let ple=false;
  function lliga(el,h){
    const canvi=(foc)=>{h.canvi?.();pinta(el);if(foc)el.querySelector(foc)?.focus()};
    el.onclick=e=>{const b=e.target.closest('button');if(!b)return;
      if(b.dataset.ep){F.ep.has(b.dataset.ep)?F.ep.delete(b.dataset.ep):F.ep.add(b.dataset.ep);canvi(`[data-ep="${b.dataset.ep}"]`)}
      else if(b.dataset.vc){F.vc=F.vc===b.dataset.vc?'':b.dataset.vc;canvi(`[data-vc="${b.dataset.vc}"]`)}
      else if(b.dataset.b){F[b.dataset.b]=!F[b.dataset.b];canvi(`[data-b="${b.dataset.b}"]`)}
      else if(b.dataset.treu){F[b.dataset.treu].delete(b.dataset.val);canvi()}
      else if(b.dataset.posa){F.c.add(b.dataset.posa);canvi('#md-q')}
      else if(b.id==='md-net'){for(const k of ['ep','c','ins','gen','tr'])F[k].clear();F.nomes=F.pc=F.dona=F.dor=false;F.vc='';canvi()}
      else if(b.id==='md-escolta')h.escolta()};
    el.onchange=e=>{if(e.target.id==='md-ins'&&e.target.value){F.ins.add(e.target.value);canvi('#md-ins')}else if(e.target.id==='md-gen'&&e.target.value){F.gen.add(e.target.value);canvi('#md-gen')}};
    el.oninput=e=>{if(e.target.id!=='md-q')return;const w=net(e.target.value).split(/\s+/).filter(Boolean),r=el.querySelector('#md-res');
      const l=w.length?CAT.compositors.filter(c=>!F.c.has(c[0])&&w.every(z=>net(c[1]).includes(z))).slice(0,8):[];
      r.innerHTML=l.map(c=>`<button role="option" data-posa="${c[0]}">${E(c[1])} <small>${c[3]||''}${c[4]?'–'+c[4]:''}</small></button>`).join('')||(w.length?`<p>${t('Cap resultat amb aquest nom')}</p>`:'');r.hidden=!w.length};
    el.onkeydown=e=>{if(e.target.id==='md-q'&&e.key==='Enter'){e.preventDefault();el.querySelector('#md-res button')?.click()}};
    if(!ple){ple=true;document.addEventListener('pointerdown',e=>{const r=el.querySelector('#md-res');if(r&&!e.target.closest('.cmp-q'))r.hidden=true})}
  }

  /* Sorteig: no repetir a la sessió ni les escoltades els últims 14 dies */
  const vistN=new Set,vistId=new Set;let ultim=null,seq=0;
  const recents=()=>{try{const lim=Date.now()-14*864e5;return new Set(JSON.parse(localStorage.radioMida||'[]').filter(x=>x[1]>lim).map(x=>x[0]))}catch{return new Set}};
  const vist=id=>{try{const l=JSON.parse(localStorage.radioMida||'[]').filter(x=>x[0]!==id);l.push([id,Date.now()]);localStorage.radioMida=JSON.stringify(l.slice(-600))}catch{}};
  /* La propera obra: {i,o,g,c,P,inici,fi,tot}; P = pistes [video, segons, moviment, nom]. null si la tria és buida o falla la xarxa */
  async function propera(){
    await carrega();const l=tria();if(!l.length)return null;const rc=recents(),K=n=>CAT.k?.[n];const un=new Set(l.map(n=>CAT.obres[n][0])).size===1;
    for(let i=0;i<40;i++){
      const ok=n=>un||CAT.obres[n][0]!==ultim; // amb un sol compositor no hi ha «mai dos seguits»
      let p=l.filter(n=>!vistN.has(n)&&!vistId.has(K(n))&&!rc.has(K(n))&&ok(n));if(!p.length)p=l.filter(n=>!vistN.has(n)&&!vistId.has(K(n))&&ok(n));if(!p.length)p=l.filter(n=>!vistN.has(n)&&ok(n));if(!p.length)p=l.filter(ok);if(!p.length)p=l;
      const n=p[Math.floor(Math.random()*p.length)];
      try{const d=await fitxer(n),o=d.obres[n],ps=d.pistes[n];vistN.add(n);
        if(!o||!ps)continue;
        const vs=Object.keys(ps).filter(v=>ps[v]?.length&&o.v[v]);if(!vs.length)continue;
        const vi=vs[Math.floor(Math.random()*vs.length)],ri=CAT.obres[n][8],rc0=ri!=null&&CAT.compositors[CAT.obres[n][0]][0]==='anonim'&&CAT.reculls?.[ri];
        let c=d.compositors[o.c];if(rc0)c={...c,curt:rc0[1],nom:rc0[1]}; // obres d'Anònim: a la barra, el recull
        {const k=K(n)||o.k||o.id;vistId.add(k);vist(k)}ultim=CAT.obres[n][0];
        return {i:'m:'+(seq++),o,g:o.v[vi],c,P:ps[vi],inici:0,fi:0,tot:ps[vi].reduce((t,x)=>t+x[1],0)}}
      catch(e){console.error(e);return null}}
    return null;
  }
  return {F,carrega,llest:()=>!!CAT,tria,llegeix,cadena,desa,recupera,pinta,lliga,propera};
}
