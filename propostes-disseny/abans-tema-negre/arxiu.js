/* Arxiu: època > compositor > tipus > obra > versions > fitxa, en columnes. Prototip. */
const Arxiu=(()=>{
  let X=null, S={}, actiu=0;
  const PLEG=new Set((()=>{try{return JSON.parse(localStorage.axPleg||'[]')}catch{return []}})());
  const desaPleg=()=>{try{localStorage.axPleg=JSON.stringify([...PLEG])}catch{}};
  const AMPLE=['minmax(130px,.8fr)','minmax(150px,.9fr)','minmax(130px,.8fr)','minmax(220px,1.6fr)','minmax(200px,1.3fr)','minmax(260px,1.6fr)'];
  const NOMS=['Època','Compositor','Tipus','Obres','Versions','Fitxa'];
  const triat=i=>{const o=S.o&&obra(S.o),g=S.g&&G[S.g];return [S.e&&ETAPES.find(e=>e.id===S.e)?.nom,S.c&&comp(S.c)?.curt,S.t||'Tots',o?.titol,g&&principal(g),''][i]||''};
  const plegada=i=>`<section class="ax-col plegada" data-col="${i}"><button class="ax-obre" data-pleg="${i}" aria-label="Obre la columna ${NOMS[i]}"><span>${NOMS[i]}${triat(i)?` · <b>${esc(triat(i))}</b>`:''}</span></button></section>`;
  const plega=i=>`<button class="ax-plega" data-pleg="${i}" aria-label="Plega la columna ${NOMS[i]}" title="Plega">‹</button>`;
  const NIV=['e','c','t','o','g'];
  const durG=g=>g.pistes.reduce((t,p)=>t+(p.s||0),0);
  const mediana=l=>{l=[...l].sort((a,b)=>a-b);return l.length?l[l.length>>1]:0};
  const durT=s=>{const m=Math.round(s/60);return m<1?'<1 min':m<60?m+' min':Math.floor(m/60)+' h'+(m%60?' '+m%60+' min':'')};
  const TRAMS=[['curta','Menys de 5 min',0,300],['5-15','De 5 a 15 min',300,900],['15-30','De 15 a 30 min',900,1800],['30-60','De 30 min a 1 h',1800,3600],['llarga','Més d\'1 hora',3600,1e9]];
  const prepara=()=>{if(X)return;for(const c of D.compositors)if(c.e&&!ETAPA_DE[c.id])ETAPA_DE[c.id]=c.e;X=D.obres.map(o=>({o,tr:comp(o.c).t,dona:!!comp(o.c).dona,dur:mediana(o.grav.map(durG)),e:ETAPA_DE[o.c],t:o.genere,ins:new Set(o.ins||[]),p:new Set(o.grav.flatMap(g=>g.interp.map(x=>x.id))),txt:net([o.titol,o.cat,comp(o.c).nom,...o.grav.flatMap(g=>g.interp.map(x=>x.nom))].join(' '))}))};
  const llegeix=id=>{S=Object.fromEntries(new URLSearchParams(id||''))};
  const escriu=()=>{const p=new URLSearchParams(Object.entries(S).filter(([,v])=>v!==''&&v!=null));location.hash='#/arxiu/'+p.toString()};
  const filtra=(senseRang)=>{const q=net(S.q||'').split(/\s+/).filter(Boolean);const tr=S.tr==null||S.tr===''?null:+S.tr;return X.filter(x=>(!S.v||x.o.grav.length)&&(!S.dor||x.o.grav.some(g=>g.dor))&&(tr==null||x.tr===tr)&&(!S.sx||(S.sx==='d')===x.dona)&&(!q.length||q.every(w=>x.txt.includes(w)))&&(S.i==null||S.i===''||x.ins.has(+S.i))&&(!S.p||x.p.has(S.p))&&(!S.u||(T=>T&&x.dur>=T[2]&&x.dur<T[3])(TRAMS.find(t=>t[0]===S.u)))&&(senseRang||!S.a||(x.o.any&&x.o.any>=rang()[0]&&x.o.any<=rang()[1])))};
  const rang=()=>(S.a||'').split('-').map(Number);
  /* Cerca dins la columna Compositor (S.cq): sense accents, majúscules ni guionets; no toca les obres */
  const pla=s=>net(s||'').replace(/[^a-z0-9]+/g,' ').trim(), cTxt=c=>pla([c.nom,c.curt,c.id].join(' '));
  const casaC=(c,q)=>{const w=pla(q).split(' ').filter(Boolean);if(!w.length)return true;const t=cTxt(c);return w.every(x=>t.includes(x))};
  const compta=(l,f)=>{const m=new Map;for(const x of l){const k=f(x);if(k!=null)m.set(k,(m.get(k)||0)+1)}return m};
  /* Treu seleccions que ja no tenen res a sota */
  function valida(F){
    if(S.e&&!F.some(x=>x.e===S.e))delete S.e;
    let l=F.filter(x=>!S.e||x.e===S.e); if(S.c&&!l.some(x=>x.o.c===S.c))delete S.c;
    l=l.filter(x=>!S.c||x.o.c===S.c); if(S.t&&!l.some(x=>x.t===S.t))delete S.t;
    l=l.filter(x=>!S.t||x.t===S.t); if(S.o&&!l.some(x=>x.o.id===S.o)){delete S.o;delete S.g}
    if(S.g&&!(S.o&&G[S.g]?.o.id===S.o))delete S.g;
    return l;
  }
  const item=(k,v,nom,n,extra='')=>`<li><button class="ax-it${(S[k]||'')===v?' sel':''}${v?'':' ax-tots'}" data-k="${k}" data-x="${esc(v)}"><span class="ax-nom">${nom}</span>${extra}${n!=null?`<span class="ax-n">${n}</span>`:''}</button></li>`;
  const col=(i,tit,html,buit)=>PLEG.has(i)?plegada(i):`<section class="ax-col${i===actiu?' actiu':''}" data-col="${i}"><h2>${plega(i)}${tit}</h2><ul>${html||`<li class="ax-buit">${buit}</li>`}</ul></section>`;
  function columnes(){
    const F=filtra(), O=valida(F);
    const ce=compta(F,x=>x.e), l1=F.filter(x=>!S.e||x.e===S.e), cc=compta(l1,x=>x.o.c);
    const l2=l1.filter(x=>!S.c||x.o.c===S.c), ct=compta(l2,x=>x.t);
    const c1=ETAPES.filter(e=>ce.get(e.id)).map(e=>item('e',e.id,e.nom,ce.get(e.id),`<small>${e.anys}</small>`)).join('');
    const lc=D.compositors.filter(c=>cc.get(c.id)).sort((a,b)=>a.neix-b.neix), vis=c=>S.c===c.id||casaC(c,S.cq);
    const c2=lc.length?lc.map(c=>item('c',c.id,c.curt,cc.get(c.id),`<small>${vida(c)}</small>`).replace('<li>',`<li${vis(c)?'':' hidden'}>`)).join('')+`<li class="ax-buit ax-cq-buit"${lc.some(vis)?' hidden':''}>Cap compositor amb aquest nom</li>`:'';
    const cq=`<input id="ax-cq" class="ax-cq" type="search" placeholder="Busca'n un (${lc.length})" aria-label="Busca un compositor a la columna" value="${esc(S.cq||'')}" autocomplete="off" spellcheck="false">`;
    const c3=item('t','','Tots',l2.length)+[...ct].sort((a,b)=>b[1]-a[1]).map(([t,n])=>item('t',t,t,n)).join('');
    const durO=Object.fromEntries(O.map(x=>[x.o.id,x.dur]));
    /* Ordre: S.r = clau, amb «-» al final si és descendent. Les obres sense la dada van sempre al final. */
    const rk=(S.r||'any').replace(/-$/,''), dir=(S.r||'').endsWith('-')?-1:1;
    const ORD={any:[o=>!o.any,(p,q)=>p.any-q.any||natural(p.cat,q.cat)],cat:[o=>!o.cat,(p,q)=>natural(p.cat,q.cat)||natural(p.titol,q.titol)],dur:[o=>!durO[o.id],(p,q)=>durO[p.id]-durO[q.id]],tit:[o=>0,(p,q)=>natural(p.titol,q.titol)]};
    const [falta,cmp]=ORD[rk]||ORD.any;
    const ob=O.map(x=>x.o).sort((p,q)=>(rk==='cat'&&p.c!==q.c?dir*natural(comp(p.c).curt,comp(q.c).curt):0)||falta(p)-falta(q)||dir*cmp(p,q)), MAX=400;
    const ordre=`<span class="ax-ord">${[['any','Any'],['cat','Catàleg'],['dur','Durada'],['tit','Títol']].map(([k,n])=>`<button data-k="r" data-x="${k}" aria-pressed="${rk===k}" title="${rk===k?'Clica per girar l\'ordre':''}">${n}${rk===k?(dir>0?' ↑':' ↓'):''}</button>`).join('')}</span>`;
    const DUR=Object.fromEntries(O.map(x=>[x.o.id,x.dur]));
    const c4=ob.slice(0,MAX).map(o=>item('o',o.id,o.titol,null,`<small>${[S.c?'':comp(o.c).curt,o.cat,anyO(o)].filter(Boolean).join(' · ')}</small><span class="ax-dreta"><span>${o.grav.length?durT(DUR[o.id]):'<i class="ax-sv">sense versió</i>'}</span>${o.grav.length>1?`<span class="ax-nv">${o.grav.length} versions</span>`:''}</span>`)).join('')+(ob.length>MAX?`<li class="ax-buit">I ${ob.length-MAX} més: filtra per veure-les</li>`:'');
    const o=S.o&&obra(S.o);
    const c5=o?o.grav.map(g=>`<li><div class="ax-ver${S.g===g.id?' sel':''}${S.p&&g.interp.some(x=>x.id===S.p)?' seu':''}"><button class="toca" data-g="${g.id}" aria-label="Escolta ${esc(principal(g))}">${icona(PLAY)}</button><button class="ax-it" data-k="g" data-x="${g.id}"><span class="ax-nom">${esc(principal(g))}${dorMarca(g)}</span><small>${g.any} · ${durT(durG(g))}${g.font==='ia'?' · àudio lliure':g.segell?' · '+esc(g.segell):''}</small></button></div></li>`).join(''):'';
    return `<p class="ax-total">${F.length} obres${F.length!==X.length?` de ${X.length}`:''}</p><div class="ax-cols" style="grid-template-columns:${AMPLE.map((a,i)=>PLEG.has(i)?'34px':a).join(' ')}">${col(0,'Època',c1,'Cap')}${col(1,`Compositor${cq}`,c2,'Cap')}${col(2,'Tipus',c3,'Cap')}${col(3,`Obres <span>${ob.length}</span>${ordre}`,c4,'Cap obra amb aquests filtres')}${col(4,`Versions${o?` <span>${o.grav.length}</span>`:''}`,c5,'Tria una obra')}${PLEG.has(5)?plegada(5):`<section class="ax-col ax-fitxa" data-col="5"><h2>${plega(5)}Fitxa</h2><div id="ax-fitxa">${fitxa(o)}</div></section>`}</div>`;
  }
  function fitxa(o){
    if(!o)return S.c?fitxaC(comp(S.c),true):S.e?fitxaE(ETAPES.find(e=>e.id===S.e)):'<p class="ax-buit">Tria un compositor o una obra per veure\'n la fitxa.</p>';
    const c=comp(o.c), g=S.g&&G[S.g];
    const ins=(o.ins||[]).map(i=>`<button class="ax-chip" data-k="i" data-x="${i}">${D.instruments[i]}</button>`).join('');
    const gv=g?`<div class="ax-g">${dorAvis(g)}<h3>${g.any}${g.segell?', '+esc(g.segell):''}</h3><ul>${g.interp.map(p=>`<li><button class="ax-chip" data-k="p" data-x="${p.id}">${esc(p.nom)}</button>${p.rol?' '+esc(p.rol):''}</li>`).join('')}</ul>${g.nota?`<p>${esc(g.nota)}</p>`:''}</div>`:'';
    return `<p class="ax-autor">${c.nom}</p><h3 class="ax-tit">${o.titol}</h3><p class="ax-dades">${[o.cat,anyO(o),o.genere].filter(Boolean).join(' · ')}</p>${(()=>{const d=o.grav.map(durG).filter(Boolean);if(!d.length)return '';const a=Math.min(...d),b=Math.max(...d);return `<p class="ax-durada">Dura <b>${durT(mediana(d))}</b>${d.length>1&&durT(a)!==durT(b)?` <small>(de ${durT(a)} a ${durT(b)} segons la versió)</small>`:''}</p>`})()}<p>${ins}</p>${gv}<div id="ax-info"></div><p><a class="ax-mes" href="#/obra/${o.id}">Obre la pàgina de l'obra</a></p>${fitxaC(c,false)}`;
  }
  const fitxaE=e=>`<p class="ax-autor">${e.anys}</p><h3 class="ax-tit">${e.nom}</h3><p class="ax-txt">${e.text}</p>`;
  function fitxaC(c,sol){
    const con=D.compositors.filter(x=>x!==c&&x.neix<c.mor&&x.mor>c.neix).map(x=>`<button class="ax-chip" data-k="c" data-x="${x.id}">${x.curt}</button>`).join('');
    const n=D.obres.filter(o=>o.c===c.id).length;
    return `<section class="ax-comp${sol?' sol':''}"><img src="img/${c.id}.jpg" onerror="this.remove()" alt="" loading="lazy"><p class="ax-autor">${vida(c)} · ${c.lloc}</p><h3 class="ax-tit">${c.nom}</h3><p class="ax-txt">${c.text}</p><div id="ax-cinfo"></div>${con?`<h4>Van coincidir en vida</h4><p>${con}</p>`:''}<p><a class="ax-mes" href="#/compositor/${c.id}">Obre la pàgina de ${c.curt} (${n} obres)</a></p></section>`;
  }
  const llista=(t,l)=>l?.length?`<h4>${t}</h4><ul class="ax-crit">${l.join('')}</ul>`:'';
  function info(){
    const cid=S.o?obra(S.o)?.c:S.c;
    if(cid)informa(cid).then(d=>{const e=$('#ax-cinfo');if(!e)return;
      e.innerHTML=(d.bio?.t?`<details class="ax-bio"><summary>Biografia</summary><p class="ax-txt" lang="${d.bio.l}">${esc(d.bio.t)}</p>${(d.bio.mes||[]).map(p=>`<p class="ax-txt" lang="${d.bio.l}">${esc(p)}</p>`).join('')}<p class="font">${fora(d.bio.u,'Viquipèdia')}, CC BY-SA</p></details>`:'')
        +llista('Webs i arxius',d.webs?.map(w=>`<li>${fora(w.u,esc(w.n))}</li>`))
        +llista('Llibres i pel·lícules',d.mes?.map(m=>`<li>${fora(m.u,esc(m.n))}<small>${[m.q,m.d].filter(Boolean).map(esc).join(', ')}</small></li>`))
        +llista('Guies de discos',d.guies?.map(g=>`<li>${fora(g.u,esc(g.m))}<small>${esc(g.e)}</small></li>`))});
    const o=S.o&&obra(S.o); if(!o)return;
    informa(o.c).then(d=>{const x=d.obres?.[o.id],e=$('#ax-info');if(!x||!e||S.o!==o.id)return;
      e.innerHTML=(x.t?`<p class="ax-txt" lang="${x.l}">${esc(x.t)}</p>`:'')+(x.r?.length?`<h4>Crítiques i guies</h4><ul class="ax-crit">${x.r.map(r=>`<li>${fora(r.u,esc(r.m))}<small>${esc(r.e)}</small></li>`).join('')}</ul>`:'')});
  }
  /* Regle de context: només el que tens triat. Sense compositor, les èpoques (clicables). */
  const pc=y=>escAny(y)*100, TICKS=[1200,1300,1400,1500,1600,1650,1700,1750,1800,1850,1900,1950,2000];
  /* L'escala del temps és comprimida abans del 1600 (escAny): el 1200, el 1300 i el 1400 queden junts. Es pinten per ordre d'importància i se salta el que no hi cap amb l'amplada real. */
  const PRIO=[1600,1800,2000,1400,1700,1900,1500,1650,1750,1850,1950,1200,1300];
  function aprima(){const e=document.querySelector('#ax-temps .ax-t-eix'),W=e?.clientWidth;if(!W)return;const fets=[];
    for(const y of PRIO){const s=e.querySelector(`[data-y="${y}"]`);if(!s)continue;s.hidden=false;const x=pc(y)/100*W,w=s.offsetWidth,a=x-w/2,b=x+w/2;
      const ok=a>=0&&b<=W&&fets.every(([p,q])=>b+10<=p||a>=q+10);s.hidden=!ok;if(ok)fets.push([a,b])}}
  function temps(){
    const ticks=TICKS.map(y=>`<span data-y="${y}" style="left:${pc(y)}%">${y}</span>`);
    const c=S.c&&comp(S.c), o=S.o&&obra(S.o);
    let cos='';
    if(!c){
      cos=`<div class="ax-r-etapes">${ETAPES.map(e=>`<button class="e-${e.id}${S.e===e.id?' sel':''}" data-k="e" data-x="${e.id}" style="left:${pc(e.a)}%;width:${pc(e.b)-pc(e.a)}%"><span>${e.nom}</span></button>`).join('')}</div>`;
    }else{
      const n=+c.neix,m=+c.mor||2026, con=D.compositors.filter(x=>x!==c&&+x.neix<m&&(+x.mor||2026)>n).sort((a,b)=>a.neix-b.neix);
      const F=filtra().filter(x=>x.o.c===c.id&&x.o.any&&(!S.t||x.t===S.t));
      cos=`<div class="ax-r-con">${con.map((x,i)=>`<button class="e-${ETAPA_DE[x.id]}" data-k="c" data-x="${x.id}" title="${x.nom}, ${vida(x)}" style="left:${pc(+x.neix)}%;width:${pc(+x.mor||2026)-pc(+x.neix)}%;top:${(i%4)*5}px"></button>`).join('')}</div>`
        +`<div class="ax-r-vida e-${ETAPA_DE[c.id]}" style="left:${pc(n)}%;width:${pc(m)-pc(n)}%">${F.map(x=>`<i style="left:${(x.o.any-n)/(m-n)*100}%"></i>`).join('')}</div>`
        +`<span class="ax-r-nom" style="${pc(m)>72?`right:${100-pc(n)}%;margin-right:8px`:`left:${pc(m)}%`}">${c.curt} ${vida(c)}${con.length?` <small>· va coincidir amb ${con.length} compositors de l'arxiu</small>`:''}</span>`
        +(o?.any?`<div class="ax-r-obra" style="left:${pc(o.any)}%"><span${pc(o.any)>70?' class="esq"':''}>${esc(o.titol)}, ${anyO(o)} · amb ${o.any-n} anys</span></div>`:'');
    }
    const [r0,r1]=rang();
    return `<div class="ax-regle">${cos}</div><div class="ax-t-eix">${ticks.join('')}</div>`
      +(S.a?`<p class="ax-t-peu">Obres compostes entre ${r0} i ${r1} · <button data-k="a" data-x="">Treu el tram</button></p>`:'');
  }
  let MES=(()=>{try{return localStorage.axMes==='1'}catch{return false}})();
  function barra(){
    const p=S.p&&I[S.p], opt=(k,l)=>l.map(([v,n])=>`<option value="${v}" ${String(S[k]??'')===String(v)?'selected':''}>${n}</option>`).join('');
    const nm=['tr','sx','i','u'].filter(k=>S[k]!=null&&S[k]!=='').length;
    const tog=(k,v,n)=>`<button class="ax-tog${String(S[k]??'')===v?' on':''}" data-k="${k}" data-x="${v}" aria-pressed="${String(S[k]??'')===v}">${n}</button>`;
    return `<div class="ax-barra"><input id="ax-q" type="search" placeholder="Filtra per títol, catàleg o intèrpret" value="${esc(S.q||'')}" autocomplete="off">${tog('v','1','Només les que es poden escoltar')}${tog('tr','0','Països Catalans')}${D.obres.some(o=>o.grav.some(g=>g.dor))?tog('dor','1',"Diapason d'Or"):''}<button class="ax-mesb" id="ax-mesb" aria-expanded="${MES}">Més filtres${nm?` <b>${nm}</b>`:''} <span class="ax-fl">${MES?'▴':'▾'}</span></button>${p?`<button class="ax-chip on" data-k="p" data-x="">${esc(p.nom)} ✕</button>`:''}<button class="ax-net" id="ax-net">Neteja</button></div>`
      +`<div class="ax-mes"${MES?'':' hidden'}><label>Territori <select data-f="tr"><option value="">Tots</option>${opt('tr',D.territoris.map((n,i)=>[i,n]))}</select></label><label>Compositor <select data-f="sx"><option value="">Dones i homes</option>${opt('sx',[['d','Dones'],['h','Homes']])}</select></label><label>Instrument <select data-f="i"><option value="">Qualsevol</option>${opt('i',D.instruments.map((n,i)=>[i,n]))}</select></label><label>Durada <select data-f="u"><option value="">Qualsevol</option>${opt('u',TRAMS.map(t=>[t[0],t[1]]))}</select></label></div>`;
  }
  function refresca(){
    const ax=$('#arx'); if(!ax)return;
    const sc=[...ax.querySelectorAll('.ax-col')].map(c=>c.scrollTop), fq=document.activeElement?.id==='ax-cq'&&document.activeElement.selectionStart;
    ax.querySelector('#ax-cos').innerHTML=columnes();
    if(fq!==false){const q=$('#ax-cq');q?.focus();q?.setSelectionRange(fq,fq)}
    const tp=PLEG.has('t'); ax.classList.toggle('tp',tp);
    ax.querySelector('#ax-temps').innerHTML=`<button class="ax-plega ax-tpleg" data-pleg="t" aria-label="${tp?'Obre':'Plega'} el regle temporal" title="${tp?'Obre':'Plega'}">${tp?'›':'‹'}</button>`+(tp?`<span class="ax-t-mini">Regle temporal</span>`:temps());aprima();
    history.replaceState(null,'','#/arxiu/'+new URLSearchParams(Object.entries(S).filter(([,v])=>v)).toString());
    ax.querySelectorAll('.ax-col').forEach((c,i)=>{c.scrollTop=sc[i]||0;c.querySelector('.sel')?.scrollIntoView({block:'nearest'})});
    const cs=ax.querySelector('.ax-cols'); if(S.o&&cs.scrollWidth>cs.clientWidth)cs.scrollLeft=cs.scrollWidth;
    info(); marca();
  }
  function pagina(id){
    prepara(); llegeix(id);
    if(!$('#arx')){
      main.innerHTML=`<div id="arx">${barra()}<div id="ax-temps"></div><div id="ax-cos"></div></div>`;
      new ResizeObserver(aprima).observe($('#ax-temps'));
      const q=$('#ax-q'); let t;
      q.oninput=()=>{clearTimeout(t);t=setTimeout(()=>{S.q=q.value;history.replaceState(null,'','#/arxiu/'+new URLSearchParams(Object.entries(S).filter(([,v])=>v)).toString());refresca()},120)};
      
      
      $('#ax-net').onclick=()=>{S={};location.hash='#/arxiu/'};
      /* Cerca de compositor: filtra la llista al moment, sense tornar a pintar les columnes */
      $('#arx').addEventListener('input',e=>{if(e.target.id!=='ax-cq')return;S.cq=e.target.value;if(!S.cq)delete S.cq;
        const col=e.target.closest('.ax-col');let n=0;col.querySelectorAll('li:has(>[data-k="c"])').forEach(li=>{const c=comp(li.firstChild.dataset.x),v=S.c===c.id||casaC(c,S.cq);li.hidden=!v;n+=v});
        col.querySelector('.ax-cq-buit')?.toggleAttribute('hidden',n>0);col.scrollTop=0;
        history.replaceState(null,'','#/arxiu/'+new URLSearchParams(Object.entries(S).filter(([,v])=>v)).toString())});
      $('#arx').addEventListener('keydown',e=>{if(e.target.id!=='ax-cq')return;
        if(e.key==='Escape'&&e.target.value){e.preventDefault();e.stopPropagation();e.target.value='';e.target.dispatchEvent(new Event('input',{bubbles:true}));return}
        if(e.key==='Enter'){e.preventDefault();const l=[...e.target.closest('.ax-col').querySelectorAll('li:not([hidden])>[data-k="c"]')],b=l.find(b=>b.dataset.x!==S.c)||l[0];if(!b)return;actiu=1;S.c=b.dataset.x;escriu()}});
      $('#arx').addEventListener('change',e=>{const f=e.target.dataset?.f;if(!f)return;S[f]=e.target.value;if(S[f]==='')delete S[f];escriu()});
      $('#arx').addEventListener('click',e=>{if(e.target.closest('#ax-mesb')){MES=!MES;try{localStorage.axMes=MES?'1':''}catch{};$('.ax-mes').hidden=!MES;const b=$('#ax-mesb');b.setAttribute('aria-expanded',MES);b.querySelector('.ax-fl').textContent=MES?'▴':'▾';return}
        const pl=e.target.closest('[data-pleg]');if(pl){const k=pl.dataset.pleg,i=k==='t'?k:+k;PLEG.has(i)?PLEG.delete(i):PLEG.add(i);desaPleg();refresca();return}
        const b=e.target.closest('[data-k]');if(!b)return;const k=b.dataset.k,v=b.dataset.x;
        const c=b.closest('.ax-col'); if(c)actiu=+c.dataset.col;
        if(k==='p'){S={p:v};if(!v)delete S.p}
        else if(k==='i'){S.i=v}
        else if(k==='r'){const ara=(S.r||'any').replace(/-$/,'');S.r=ara===v?(S.r?.endsWith('-')?v:v+'-'):v;if(S.r==='any')S.r=''}
        else S[k]=S[k]===v&&k!=='g'?'':v;
        if(k==='o'&&S.o)delete S.g;
        if(k==='c'&&S.c&&!b.closest('[data-col="1"]')){S.e=ETAPA_DE[S.c];delete S.o;delete S.g}
        escriu()});
    }else{$('.ax-mes')?.remove();const b=$('.ax-barra');b.outerHTML=barra();
      $('#ax-net').onclick=()=>{S={};location.hash='#/arxiu/'};
      const q=$('#ax-q');let t;q.oninput=()=>{clearTimeout(t);t=setTimeout(()=>{S.q=q.value;history.replaceState(null,'','#/arxiu/'+new URLSearchParams(Object.entries(S).filter(([,v])=>v)).toString());refresca()},120)}}
    refresca();
    return 'Arxiu';
  }
  /* Teclat: amunt i avall dins la columna, esquerra i dreta entre columnes */
  addEventListener('keydown',e=>{
    if(!$('#arx')||e.target.closest?.('input,select,textarea')||e.metaKey||e.ctrlKey||e.altKey)return;
    if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault();
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){actiu=Math.max(0,Math.min(4,actiu+(e.key==='ArrowRight'?1:-1)));document.querySelectorAll('.ax-col').forEach(c=>c.classList.toggle('actiu',+c.dataset.col===actiu));return}
    const k=NIV[actiu], l=[...document.querySelectorAll(`.ax-col[data-col="${actiu}"] li:not([hidden])>[data-k="${k}"]`)].map(b=>b.dataset.x);
    if(!l.length)return; const i=l.indexOf(S[k]);
    S[k]=l[Math.max(0,Math.min(l.length-1,i<0?0:i+(e.key==='ArrowDown'?1:-1)))];
    if(k==='o')delete S.g;
    escriu();
  });
  return {pagina};
})();
