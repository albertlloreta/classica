/* Explorador (abans Arxiu): època > compositor > tipus > obra > versions > fitxa, en columnes. Prototip. */
const Arxiu=(()=>{
  const BASE='#/explorador/';
  /* Mòbil: una columna cada cop (S.nv), amb molles per tornar; cada salt de nivell és una entrada de l'historial */
  const mob=()=>matchMedia('(max-width:760px)').matches;
  const nivell=()=>S.nv!=null&&S.nv!==''?Math.max(0,Math.min(4,+S.nv||0)):S.g?4:S.o?3:S.c?2:S.e?1:0;
  let X=null, S={}, actiu=0;
  const PLEG=new Set((()=>{try{return JSON.parse(localStorage.axPleg2||'[]')}catch{return []}})());
  const desaPleg=()=>{try{localStorage.axPleg2=JSON.stringify([...PLEG])}catch{}};
  /* Escriptori: sense obra, tres columnes (Època, Compositor, Obres); amb obra, apareixen Versions i Fitxa i Època i Compositor es pleguen soles (OB: les que l'usuari ha tornat a obrir) */
  const AMPLE=['minmax(200px,.8fr)','minmax(190px,.9fr)','minmax(280px,1.5fr)','minmax(200px,1.1fr)','minmax(260px,1.4fr)'];
  const AMPLE3=['minmax(170px,.7fr)','minmax(250px,1fr)','minmax(360px,2.2fr)','0px','0px'];
  const OB=new Set(), plg=i=>!mob()&&(PLEG.has(i)||(!!S.o&&i<2&&!OB.has(i)));
  const NOMS=['Època','Compositor/a','Obres','Versions','Fitxa'].map(x=>t(x));
  const triat=i=>{const o=S.o&&obra(S.o),g=S.g&&G[S.g];return [S.e&&t(ETAPES.find(e=>e.id===S.e)?.nom||''),S.c&&comp(S.c)?.curt,o?.titol,g&&principal(g),''][i]||''};
  const plegada=i=>`<section class="ax-col plegada" data-col="${i}"><button class="ax-obre" data-pleg="${i}" aria-label="${t('Obre la columna {0}',NOMS[i])}"><span>${NOMS[i]}${triat(i)?` · <b>${esc(triat(i))}</b>`:''}</span></button></section>`;
  const plega=i=>`<button class="ax-plega" data-pleg="${i}" aria-label="${t('Plega la columna {0}',NOMS[i])}" title="${t('Plega')}">‹</button>`;
  const NIV=['e','c','o','g']; // el tipus (t) ja no és un nivell: és un filtre de la columna Obres
  const durG=g=>g.dur||0;
  const mediana=l=>{l=[...l].sort((a,b)=>a-b);return l.length?l[l.length>>1]:0};
  const durT=s=>{const m=Math.round(s/60);return m<1?'<1 min':m<60?m+' min':Math.floor(m/60)+' h'+(m%60?' '+m%60+' min':'')};
  const TRAMS=[['curta','Menys de 5 min',0,300],['5-15','De 5 a 15 min',300,900],['15-30','De 15 a 30 min',900,1800],['30-60','De 30 min a 1 h',1800,3600],['llarga','Més d\'1 hora',3600,1e9]];
  const prepara=()=>{if(X)return;for(const c of D.compositors)if(c.e&&!ETAPA_DE[c.id])ETAPA_DE[c.id]=c.e;const VZ=new Set(['Veu','Cor'].map(n=>D.instruments.indexOf(n)).filter(i=>i>=0));X=D.obres.map(o=>({o,tr:comp(o.c).t,dona:!!comp(o.c).dona,dur:mediana(o.grav.map(durG)),e:epO(o),t:o.genere,ins:new Set(o.ins||[]),vc:(o.ins||[]).some(i=>VZ.has(i)),p:new Set(o.grav.flatMap(g=>g.interp.map(x=>x.id))),tt:net([o.titol,o.cat].join(' ')),txt:net([o.titol,o.cat,comp(o.c).nom,comp(o.c).curt,...o.grav.flatMap(g=>g.interp.map(x=>x.nom))].join(' '))}))};
  const llegeix=id=>{S=Object.fromEntries(new URLSearchParams(id||''));const nou=S.o&&D.alias?.[S.o];if(nou&&!D.obres.some(o=>o.id===S.o))S.o=nou};
  const escriu=()=>{const p=new URLSearchParams(Object.entries(S).filter(([,v])=>v!==''&&v!=null));location.hash=BASE+p.toString()};
  const filtra=(senseRang)=>{const q=net(S.q||'').split(/\s+/).filter(Boolean);
    /* Si el text és el nom d'un compositor, «bach» dona les obres de Bach i no les dels intèrprets que es diuen Bach (llevat que el títol o el catàleg hi casin) */
    const qc=q.length?new Set(D.compositors.filter(c=>casaC(c,S.q)).map(c=>c.id)):null, okq=x=>!qc?.size||qc.has(x.o.c)||q.every(w=>x.tt.includes(w));const tr=S.tr==null||S.tr===''?null:+S.tr;return X.filter(x=>(!S.v||x.o.grav.length)&&(!S.dor||x.o.grav.some(g=>g.dor))&&(tr==null||x.tr===tr)&&(!S.sx||(S.sx==='d')===x.dona)&&(!q.length||q.every(w=>x.txt.includes(w))&&okq(x))&&(S.i==null||S.i===''||x.ins.has(+S.i))&&(!S.vc||(S.vc==='v')===x.vc)&&(!S.p||x.p.has(S.p))&&(!S.u||(T=>T&&x.dur>=T[2]&&x.dur<T[3])(TRAMS.find(t=>t[0]===S.u)))&&(senseRang||!S.a||(x.o.any&&x.o.any>=rang()[0]&&x.o.any<=rang()[1])))};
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
  const mil=nf;
  /* Enllaç a la pàgina, a la fila triada (Època, Compositor, Obra): un de sol per nivell; al mòbil va a les molles */
  const PAG={e:['etapa',"Pàgina de l'època",x=>t("Obre la pàgina de l'època: {0}",t(ETAPES.find(e=>e.id===x)?.nom||''))],c:['compositor','Pàgina del compositor o compositora',x=>t('Obre la pàgina de {0}',comp(x)?.nom||'')],o:['obra',"Pàgina de l'obra",x=>t("Obre la pàgina de l'obra: {0}",obra(x)?.titol||'')]};
  const pagA=(k,v,cl='ax-pag')=>`<a class="${cl}" href="#/${PAG[k][0]}/${v}" aria-label="${esc(PAG[k][2](v))}"><span class="ax-pt">${t(PAG[k][1])}</span><span aria-hidden="true">→</span></a>`;
  const ambPag=(k,v,h)=>h.replace(/<\/li>$/,pagA(k,v)+'</li>');
  const item=(k,v,nom,n,extra='')=>`<li><button class="ax-it${(S[k]||'')===v?' sel':''}${v?'':' ax-tots'}" data-k="${k}" data-x="${esc(v)}"><span class="ax-nom">${nom}</span>${extra}${n!=null?`<span class="ax-n">${mil(n)}</span>`:''}</button></li>`;
  const col=(i,tit,html,buit)=>plg(i)?plegada(i):`<section class="ax-col${i===actiu?' actiu':''}" data-col="${i}"><h2>${plega(i)}${tit}</h2><ul>${html||`<li class="ax-buit">${buit}</li>`}</ul></section>`;
  function columnes(){
    const F=filtra(), O=valida(F);
    const ce=compta(F,x=>x.e), l1=F.filter(x=>!S.e||x.e===S.e), cc=compta(l1,x=>x.o.c);
    const l2=l1.filter(x=>!S.c||x.o.c===S.c), ct=compta(l2,x=>x.t);
    const c1=item('e','',t('Totes'),F.length)+ETAPES.filter(e=>ce.get(e.id)).map(e=>ambPag('e',e.id,item('e',e.id,t(e.nom),ce.get(e.id),`<small>${t(e.anys)}</small>`))).join('');
    const lc=D.compositors.filter(c=>cc.get(c.id)).sort((a,b)=>(a.neix??0)-(b.neix??0)), vis=c=>S.c===c.id||casaC(c,S.cq);
    const c2=lc.length?item('c','',t('Tots'),l1.length)+lc.map(c=>ambPag('c',c.id,item('c',c.id,c.curt,cc.get(c.id),`<small>${vida(c)}</small>`).replace('<li>',`<li class="ax-rc"${vis(c)?'':' hidden'}>`).replace('</button></li>',`</button><a class="ax-cfl" tabindex="-1" href="#/compositor/${c.id}" aria-label="${t('Obre la pàgina de {0}',esc(c.nom))}" title="${t('Pàgina de {0}',esc(c.curt))}">→</a></li>`))).join('')+`<li class="ax-buit ax-cq-buit"${lc.some(vis)?' hidden':''}>${t('Cap resultat amb aquest nom')}</li>`:'';
    /* Cerca d'obres (clau q, la del filtre antic): títol, catàleg, compositor i intèrprets, sense accents */
    const oq=`<input id="ax-oq" class="ax-cq" type="search" placeholder="${t('Busca una obra')}" aria-label="${t('Busca una obra per títol, catàleg, compositor/a o intèrpret')}" value="${esc(S.q||'')}" autocomplete="off" spellcheck="false">`;
    const cq=`<input id="ax-cq" class="ax-cq" type="search" placeholder="${t("Busca'n un ({0})",lc.length)}" aria-label="${t('Busca per nom a la columna')}" value="${esc(S.cq||'')}" autocomplete="off" spellcheck="false">`;
    /* Tipus: els principals com a xips, la resta en un desplegable; recompte segons l'època i el compositor triats */
    const lt=[...ct].sort((a,b)=>b[1]-a[1]);
    const durO=Object.fromEntries(O.map(x=>[x.o.id,x.dur]));
    /* Ordre: S.r = clau, amb «-» al final si és descendent. Les obres sense la dada van sempre al final. */
    const rk=(S.r||'any').replace(/-$/,''), dir=(S.r||'').endsWith('-')?-1:1;
    const ORD={any:[o=>!o.any,(p,q)=>p.any-q.any||natural(p.cat,q.cat)],cat:[o=>!o.cat,(p,q)=>natural(p.cat,q.cat)||natural(p.titol,q.titol)],dur:[o=>!durO[o.id],(p,q)=>durO[p.id]-durO[q.id]],tit:[o=>0,(p,q)=>natural(p.titol,q.titol)]};
    const [falta,cmp]=ORD[rk]||ORD.any;
    const ob=O.map(x=>x.o).sort((p,q)=>(rk==='cat'&&p.c!==q.c?dir*natural(comp(p.c).curt,comp(q.c).curt):0)||falta(p)-falta(q)||dir*cmp(p,q)), MAX=400;
    /* Tipus i Ordre: dos botons iguals que obren un panell petit a sota */
    const ORDN=[['any','Any ↑'],['any-','Any ↓'],['cat','Catàleg ↑'],['cat-','Catàleg ↓'],['dur','Durada ↑'],['dur-','Durada ↓'],['tit','Títol A–Z'],['tit-','Títol Z–A']].map(([k,n])=>[k,t(n)]),ra=S.r||'any';
    const opc=(k,v,n,c,sel)=>`<li><button role="menuitemradio" aria-checked="${sel}" data-k="${k}" data-x="${esc(v)}">${n}${c!=null?`<small>${mil(c)}</small>`:''}</button></li>`;
    const pop=(id,et,val,on,items,x='')=>`<span class="ax-pop${on?' on':''}"><button class="ax-pb" data-pop="${id}" aria-haspopup="true" aria-expanded="false">${et}: <b>${esc(val)}</b><i class="ax-chev" aria-hidden="true"></i></button>${x}<ul class="ax-panell" role="menu" aria-label="${et}" hidden>${items}</ul></span>`;
    const ctl=`<span class="ax-ctl">${lt.length>1||S.t?pop('t',t('Tipus'),t(S.t||'Tots'),!!S.t,opc('t','',t('Tots'),l2.length,!S.t)+lt.map(([g,n])=>opc('t',g,t(g),n,S.t===g)).join(''),S.t?`<button class="ax-px" data-k="t" data-x="" aria-label="${t('Treu el tipus')}">×</button>`:''):''}${pop('r',t('Ordre'),(ORDN.find(o=>o[0]===ra)||ORDN[0])[1],false,ORDN.map(([v,n])=>opc('ro',v,n,null,ra===v)).join(''))}</span>`;
    const DUR=Object.fromEntries(O.map(x=>[x.o.id,x.dur]));
    const obV=ob.slice(0,MAX);{const i=S.o?ob.findIndex(o=>o.id===S.o):-1;if(i>=MAX)obV.push(ob[i])} // l'obra triada hi és sempre, encara que quedi més enllà del límit
    const c4=obV.map(o=>ambPag('o',o.id,item('o',o.id,o.titol,null,`<small>${[S.c?'':comp(o.c).curt,o.cat,anyO(o)].filter(Boolean).join(' · ')}</small><span class="ax-dreta"><span>${o.grav.length?durT(DUR[o.id]):`<i class="ax-sv">${t('sense versió')}</i>`}</span>${o.grav.length>1?`<span class="ax-nv">${t('{0} versions',o.grav.length)}</span>`:''}</span>`))).join('')+(ob.length>MAX?`<li class="ax-buit">${t('I {0} més: filtra per veure-les',ob.length-MAX)}</li>`:'');
    const o=S.o&&obra(S.o), tres=!o&&!mob();
    const c5=o?o.grav.map(g=>`<li><div class="ax-ver${S.g===g.id?' sel':''}${S.p&&g.interp.some(x=>x.id===S.p)?' seu':''}"><button class="toca" data-g="#${g.k}" aria-label="${t('Escolta {0}',esc(principal(g)))}">${icona(PLAY)}</button><button class="ax-it" data-k="g" data-x="${g.id}"><span class="ax-nom">${esc(principal(g))}${dorMarca(g)}</span><small>${g.any} · ${durT(durG(g))}${g.font==='ia'?' · '+t('àudio lliure'):g.segell?' · '+esc(g.segell):''}</small></button></div></li>`).join(''):'';
    return `<p class="ax-total">${t('{0} obres',mil(ob.length))}${ob.length!==X.length?` ${t('de {0}',mil(X.length))}`:''}</p><div class="ax-cols${tres?' tres':''}" style="grid-template-columns:${(tres?AMPLE3:AMPLE).map((a,i)=>plg(i)?'34px':a).join(' ')}">${col(0,NOMS[0],c1,t('Cap'))}${col(1,`${NOMS[1]}${cq}`,c2,t('Cap'))}${col(2,`${NOMS[2]} <span>${mil(ob.length)}</span>${oq}${ctl}`,c4,t('Cap obra amb aquests filtres'))}${tres?'<section class="ax-col ax-amaga" data-col="3" aria-hidden="true"></section><section class="ax-col ax-amaga" data-col="4" aria-hidden="true"></section>':col(3,`${NOMS[3]}${o?` <span>${mil(o.grav.length)}</span>`:''}`,c5,t('Tria una obra'))}${tres?'':plg(4)?plegada(4):`<section class="ax-col ax-fitxa" data-col="4"><h2>${plega(4)}${NOMS[4]}</h2><div id="ax-fitxa">${fitxa(o)}</div></section>`}</div>`;
  }
  function fitxa(o){
    if(!o)return S.c?fitxaC(comp(S.c),true):S.e?fitxaE(ETAPES.find(e=>e.id===S.e)):`<p class="ax-buit">${t('Tria un nom de la llista o una obra per veure\'n la fitxa.')}</p>`;
    const c=comp(o.c), g=S.g&&G[S.g];
    const ins=(o.ins||[]).map(i=>`<button class="ax-chip" data-k="i" data-x="${i}">${t(D.instruments[i])}</button>`).join('');
    const gv=g?`<div class="ax-g">${dorAvis(g)}<h3>${g.any}${g.segell?', '+esc(g.segell):''}</h3><ul>${g.interp.map(p=>`<li><button class="ax-chip" data-k="p" data-x="${p.id}">${esc(p.nom)}</button>${p.rol?' '+esc(t(p.rol)):''}</li>`).join('')}</ul>${g.nota?`<p>${esc(g.nota)}</p>`:''}</div>`:'';
    return `${pagA('o',o.id,'ax-fpag')}<p class="ax-autor">${c.nom}</p><h3 class="ax-tit">${o.titol}</h3><p class="ax-dades">${[o.cat,anyO(o),o.genere&&t(o.genere)].filter(Boolean).join(' · ')}</p>${(()=>{const d=o.grav.map(durG).filter(Boolean);if(!d.length)return '';const a=Math.min(...d),b=Math.max(...d);return `<p class="ax-durada">${t('Dura {0}',`<b>${durT(mediana(d))}</b>`)}${d.length>1&&durT(a)!==durT(b)?` <small>${t('(de {0} a {1} segons la versió)',durT(a),durT(b))}</small>`:''}</p>`})()}<p>${ins}</p>${gv}<div id="ax-info"></div>${fitxaC(c,false)}`;
  }
  const fitxaE=e=>`<p class="ax-autor">${t(e.anys)}</p><h3 class="ax-tit">${t(e.nom)}</h3><p class="ax-txt">${t(e.text)}</p>`;
  function fitxaC(c,sol){
    const con=D.compositors.filter(x=>x!==c&&x.neix<c.mor&&x.mor>c.neix).map(x=>`<button class="ax-chip" data-k="c" data-x="${x.id}">${x.curt}</button>`).join('');
    return `<section class="ax-comp${sol?' sol':''}">${retrat(c.id,'alt="" loading="lazy"','m')}<p class="ax-autor">${[vida(c),c.lloc].filter(Boolean).join(' · ')}</p><h3 class="ax-tit">${c.nom}</h3><p class="ax-txt" id="ax-ent"></p><div id="ax-cinfo"></div>${con?`<h4>${t('Van coincidir en vida')}</h4><p>${con}</p>`:''}</section>`;
  }
  const llista=(h,l)=>l?.length?`<h4>${h}</h4><ul class="ax-crit">${l.join('')}</ul>`:'';
  function info(){
    const cid=S.o?obra(S.o)?.c:S.c;
    if(cid)informa(cid).then(d=>{const e=$('#ax-cinfo');if(!e)return;{const n=$('#ax-ent');if(n)n.innerHTML=entradaH(d.bio)}
      e.innerHTML=(d.bio?.t?`<details class="ax-bio"><summary>${t('Biografia')}</summary><p class="ax-txt" lang="${d.bio.l}">${esc(d.bio.t)}</p>${(d.bio.mes||[]).map(p=>`<p class="ax-txt" lang="${d.bio.l}">${esc(p)}</p>`).join('')}<p class="font">${fora(d.bio.u,t('Viquipèdia'))}, CC BY-SA</p></details>`:'')
        +llista(t('Webs i arxius'),d.webs?.map(w=>`<li>${fora(w.u,esc(w.n))}</li>`))
        +llista(t('Llibres i pel·lícules'),d.mes?.map(m=>`<li>${fora(m.u,esc(m.n))}<small>${[m.q,m.d].filter(Boolean).map(esc).join(', ')}</small></li>`))
        +llista(t('Guies de discos'),d.guies?.map(g=>`<li>${fora(g.u,esc(g.m))}<small>${esc(g.e)}</small></li>`))});
    const o=S.o&&obra(S.o); if(!o)return;
    informa(o.c).then(d=>{const x=d.obres?.[o.id],e=$('#ax-info');if(!x||!e||S.o!==o.id)return;
      e.innerHTML=(x.t?`<p class="ax-txt" lang="${x.l}">${esc(x.t)}</p>`:'')+(x.r?.length?`<h4>${t('Crítiques i guies')}</h4><ul class="ax-crit">${x.r.map(r=>`<li>${fora(r.u,esc(r.m))}<small>${esc(r.e)}</small></li>`).join('')}</ul>`:'')});
  }
  let MES=(()=>{try{return localStorage.axMes==='1'}catch{return false}})(), FO=false; // FO: panell de filtres obert (mòbil)
  function barra(){
    const p=S.p&&I[S.p], opt=(k,l)=>l.map(([v,n])=>`<option value="${v}" ${String(S[k]??'')===String(v)?'selected':''}>${n}</option>`).join('');
    const nm=['tr','sx','i','vc','u'].filter(k=>S[k]!=null&&S[k]!=='').length, nf=['v','dor','tr','sx','i','vc','u'].filter(k=>S[k]!=null&&S[k]!=='').length, [r0,r1]=rang();
    const tog=(k,v,n)=>`<button class="ax-tog${String(S[k]??'')===v?' on':''}" data-k="${k}" data-x="${v}" aria-pressed="${String(S[k]??'')===v}">${n}</button>`;
    return `<div class="ax-barra${FO?' fo':''}"><button class="ax-fb" id="ax-fb" aria-expanded="${FO}" aria-controls="ax-togs">${t('Filtres')}${nf?` <b>${nf}</b>`:''}</button><div class="ax-togs" id="ax-togs">${tog('v','1',t('Només les que es poden escoltar'))}${tog('tr','0',t('Països Catalans'))}${D.obres.some(o=>o.grav.some(g=>g.dor))?tog('dor','1',"Diapason d'Or"):''}<button class="ax-mesb" id="ax-mesb" aria-expanded="${MES}">${t('Més filtres')}${nm?` <b>${nm}</b>`:''} <span class="ax-fl">${MES?'▴':'▾'}</span></button></div>${S.a?`<button class="ax-chip on" data-k="a" data-x="" aria-label="${t('Treu el tram {0}–{1}',r0,r1)}">${r0}–${r1} ✕</button>`:''}${p?`<button class="ax-chip on" data-k="p" data-x="">${esc(p.nom)} ✕</button>`:''}<button class="ax-net" id="ax-net">${t('Neteja')}</button></div>`
      +`<div class="ax-mes"${MES?'':' hidden'}><label>${t('Territori')} <select data-f="tr"><option value="">${t('Tots')}</option>${opt('tr',D.territoris.map((n,i)=>[i,t(n)]))}</select></label><label>${t('Compositor/a')} <select data-f="sx"><option value="">${t('Dones i homes')}</option>${opt('sx',[['d',t('Dones')],['h',t('Homes')]])}</select></label><label>${t('Instrument')} <select data-f="i"><option value="">${t('Qualsevol')}</option>${opt('i',D.instruments.map((n,i)=>[i,t(n)]))}</select></label><label>${t('Música')} <select data-f="vc"><option value="">${t('Vocal i instrumental')}</option>${opt('vc',[['v',t('Vocal')],['i',t('Instrumental')]])}</select></label><label>${t('Durada')} <select data-f="u"><option value="">${t('Qualsevol')}</option>${opt('u',TRAMS.map(x=>[x[0],t(x[1])]))}</select></label></div>`;
  }
  function refresca(){
    const ax=$('#arx'); if(!ax)return;
    const sc=[...ax.querySelectorAll('.ax-col')].map(c=>c.scrollTop), fi=document.activeElement?.id, fq=(fi==='ax-cq'||fi==='ax-oq')&&document.activeElement.selectionStart;
    if(!S.o)OB.clear();
    const abans=ax.querySelector('.ax-cols')?.style.gridTemplateColumns;
    ax.querySelector('#ax-cos').innerHTML=columnes();
    {const g=ax.querySelector('.ax-cols'),ara=g.style.gridTemplateColumns;
      if(abans&&abans!==ara&&!mob()&&!matchMedia('(prefers-reduced-motion:reduce)').matches){g.style.gridTemplateColumns=abans;g.offsetWidth;g.style.transition='grid-template-columns .2s ease-out';g.style.gridTemplateColumns=ara}}
    if(fq!==false){const q=$('#'+fi);q?.focus();q?.setSelectionRange(fq,fq)}
    {const p=new URLSearchParams(Object.entries(S).filter(([,v])=>v)).toString();if(!(INICI&&!p))history.replaceState(null,'',BASE+p)}
    ax.querySelectorAll('.ax-col').forEach((c,i)=>{c.scrollTop=sc[i]||0;c.querySelector('.sel')?.scrollIntoView({block:'nearest'})});
    const cs=ax.querySelector('.ax-cols'); if(S.o&&cs.scrollWidth>cs.clientWidth)cs.scrollLeft=cs.scrollWidth;
    molles(); info(); marca();
    /* La fitxa d'una obra mostra rols i notes: en triar-la, baixa el detall del compositor */
    const oo=S.o&&obra(S.o);if(oo?.lleu)detall(oo.c).then(()=>{if(S.o===oo.id&&$('#arx'))refresca()},()=>{});
  }
  function molles(){
    const ax=$('#arx'),n=nivell();ax.dataset.nv=n;let m=$('#ax-mol');
    if(!m){m=document.createElement('nav');m.id='ax-mol';m.className='ax-mol';m.setAttribute('aria-label',t('Nivell'));ax.querySelector('#ax-cos').before(m)}
    m.hidden=n===0;
    m.innerHTML=Array.from({length:n+1},(_,i)=>i<n?`<button data-nv="${i}">${esc(triat(i)||NOMS[i])}</button><span aria-hidden="true">›</span>`:`<b aria-current="step">${NOMS[i]}</b>`).join('');
    {const k=n>=3&&S.o?'o':n>=2&&S.c?'c':n>=1&&S.e?'e':'';if(k)m.insertAdjacentHTML('beforeend',pagA(k,S[k],'ax-mpag'))}
  }
  /* Entradeta de la portada (text de l'Albert), només a la ruta principal */
  let INICI=false;
  /* Capçalera de l'Explorador (la portada és hubs/inici.js) */
  const entrada=()=>`<div class="ax-intro ax-intro-ex"><div class="ax-ent"><h1 class="ax-que">${t('Explorador')}</h1></div></div>`;
  function tancaPop(){document.querySelectorAll('.ax-panell:not([hidden])').forEach(p=>{p.hidden=true;p.parentElement.querySelector('[data-pop]').setAttribute('aria-expanded','false')})}
  document.addEventListener('pointerdown',e=>{if(!e.target.closest('.ax-pop'))tancaPop()});
  document.addEventListener('keydown',e=>{const p=e.target.closest?.('.ax-pop');if(!p)return;const pn=p.querySelector('.ax-panell');if(pn.hidden)return;
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();tancaPop();p.querySelector('[data-pop]').focus();return}
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();e.stopPropagation();const l=[...pn.querySelectorAll('button')],i=l.indexOf(document.activeElement);l[(i+(e.key==='ArrowDown'?1:-1)+l.length)%l.length]?.focus()}
    if(e.key==='Tab')tancaPop()},true);
  function pagina(id,inici){
    prepara(); llegeix(id); INICI=!!inici;
    /* Enllaç amb només l'obra: tria'n el compositor i l'època (refresca els escriu amb replaceState) */
    {const oo=S.o&&!S.c&&obra(S.o);if(oo){S.c=oo.c;if(!S.e)S.e=epO(oo)}}
    if(!$('#arx')){
      main.innerHTML=`<div id="arx">${barra()}<div id="ax-cos"></div></div>`;
      let tq;$('#arx').addEventListener('input',e=>{if(e.target.id!=='ax-oq')return;const v=e.target.value;clearTimeout(tq);tq=setTimeout(()=>{S.q=v;if(!S.q)delete S.q;refresca()},150)});
      
      
      $('#ax-net').onclick=()=>{S={};location.hash=BASE};
      /* Cerca de compositor: filtra la llista al moment, sense tornar a pintar les columnes */
      $('#arx').addEventListener('input',e=>{if(e.target.id!=='ax-cq')return;S.cq=e.target.value;if(!S.cq)delete S.cq;
        const col=e.target.closest('.ax-col');let n=0;col.querySelectorAll('li:has(>[data-k="c"]:not([data-x=""]))').forEach(li=>{const c=comp(li.firstChild.dataset.x),v=S.c===c.id||casaC(c,S.cq);li.hidden=!v;n+=v});
        col.querySelector('.ax-cq-buit')?.toggleAttribute('hidden',n>0);col.scrollTop=0;
        history.replaceState(null,'',BASE+new URLSearchParams(Object.entries(S).filter(([,v])=>v)).toString())});
      $('#arx').addEventListener('keydown',e=>{if(e.target.id==='ax-oq'&&e.key==='Escape'&&e.target.value){e.preventDefault();e.stopPropagation();e.target.value='';e.target.dispatchEvent(new Event('input',{bubbles:true}))}});
      $('#arx').addEventListener('keydown',e=>{if(e.target.id!=='ax-cq')return;
        if(e.key==='Escape'&&e.target.value){e.preventDefault();e.stopPropagation();e.target.value='';e.target.dispatchEvent(new Event('input',{bubbles:true}));return}
        if(e.key==='Enter'){e.preventDefault();const l=[...e.target.closest('.ax-col').querySelectorAll('li:not([hidden])>[data-k="c"]:not([data-x=""])')],b=l.find(b=>b.dataset.x!==S.c)||l[0];if(!b)return;actiu=1;S.c=b.dataset.x;escriu()}});
      $('#arx').addEventListener('change',e=>{const f=e.target.dataset?.f;if(!f)return;S[f]=e.target.value;if(S[f]==='')delete S[f];escriu()});
      $('#arx').addEventListener('click',e=>{if(e.target.closest('#ax-fb')){FO=!FO;$('.ax-barra').classList.toggle('fo',FO);$('#ax-fb').setAttribute('aria-expanded',FO);return}
        if(e.target.closest('#ax-mesb')){MES=!MES;try{localStorage.axMes=MES?'1':''}catch{};$('.ax-mes').hidden=!MES;const b=$('#ax-mesb');b.setAttribute('aria-expanded',MES);b.querySelector('.ax-fl').textContent=MES?'▴':'▾';return}
        const nv=e.target.closest('#ax-mol [data-nv]');if(nv){S.nv=nv.dataset.nv;if(S.nv==='0')delete S.nv;escriu();return}
        const pb=e.target.closest('[data-pop]');if(pb){const p=pb.parentElement.querySelector('.ax-panell'),obre=p.hidden;tancaPop();if(obre){p.hidden=false;pb.setAttribute('aria-expanded','true');(p.querySelector('[aria-checked=true]')||p.querySelector('button'))?.focus()}return}
        const pl=e.target.closest('[data-pleg]');if(pl){const i=+pl.dataset.pleg;if(S.o&&i<2&&!mob()){const f=plg(i);PLEG.delete(i);f?OB.add(i):OB.delete(i)}else PLEG.has(i)?PLEG.delete(i):PLEG.add(i);desaPleg();refresca();return}
        const b=e.target.closest('[data-k]');if(!b)return;const k=b.dataset.k,v=b.dataset.x;
        const c=b.closest('.ax-col'); if(c)actiu=+c.dataset.col;
        if(k==='p'){S={p:v};if(!v)delete S.p}
        else if(k==='i'){S.i=v}
        else if(k==='ro'){S.r=v==='any'?'':v}
        else if(k==='r'){const ara=(S.r||'any').replace(/-$/,'');S.r=ara===v?(S.r?.endsWith('-')?v:v+'-'):v;if(S.r==='any')S.r=''}
        else if(mob()&&c&&NIV.includes(k))S[k]=v; // al mòbil, tocar sempre avança
        else S[k]=S[k]===v&&k!=='g'?'':v;
        if(k==='o'&&S.o)delete S.g;
        if(k==='c'&&S.c&&!b.closest('[data-col="1"]')){S.e=ETAPA_DE[S.c]||S.e;delete S.o;delete S.g}
        if(mob()){const ci=c?+c.dataset.col:-1;if(ci>=0&&ci<4&&NIV.includes(k))S.nv=String(ci+1);else if(k==='c'&&S.c)S.nv='2';else if(k==='p')delete S.nv}
        escriu()});
    }else{$('.ax-mes')?.remove();const b=$('.ax-barra');b.outerHTML=barra();
      $('#ax-net').onclick=()=>{S={};location.hash=BASE};}
    $('.ax-intro')?.remove();$('#arx').insertAdjacentHTML('afterbegin',entrada());
    refresca();
    return INICI?t('Cecília · Arxiu sonor de la música clàssica'):t('Explorador');
  }
  /* Teclat: amunt i avall dins la columna, esquerra i dreta entre columnes */
  addEventListener('keydown',e=>{
    if(!$('#arx')||e.target.closest?.('input,select,textarea')||e.metaKey||e.ctrlKey||e.altKey)return;
    if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault();
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){actiu=Math.max(0,Math.min(3,actiu+(e.key==='ArrowRight'?1:-1)));document.querySelectorAll('.ax-col').forEach(c=>c.classList.toggle('actiu',+c.dataset.col===actiu));return}
    const k=NIV[actiu], l=[...document.querySelectorAll(`.ax-col[data-col="${actiu}"] li:not([hidden])>[data-k="${k}"]`)].map(b=>b.dataset.x);
    if(!l.length)return; const i=l.indexOf(S[k]);
    S[k]=l[Math.max(0,Math.min(l.length-1,i<0?0:i+(e.key==='ArrowDown'?1:-1)))];
    if(k==='o')delete S.g;
    escriu();
  });
  return {pagina};
})();
