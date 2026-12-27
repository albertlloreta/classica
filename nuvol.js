/* Cronologia, vista Obres (#/cronologia/obres; abans, el Núvol): cada obra amb any és un punt (any de composició × durada). Les que no tenen cap gravació no tenen durada: van en una franja a sota, buides.
   Temps amb l'escala comprimida de la franja (Mapa.U). Hover = fitxa, clic = arxiu, roda = zoom, arrossegar = moure's, Maj+arrossegar = llista. */
const Nuvol=(()=>{
  const W=1200,H=590,M=104,T=24,B=H-74,S0=B+14,S1=B+42;
  let XA=null; // el període triat (Crono.per): eix amb l'escala de la franja, entre els seus límits
  const uA=y=>Mapa.U.uA(y), RX=()=>XA||[Mapa.U.MIN,Mapa.U.MAX+1], X=y=>{const [a,b]=RX();return M+(uA(y)-uA(a))/(uA(b)-uA(a)||1)*(W-M-12)};
  const ly=s=>Math.log10(Math.max(30,s)), Y=s=>B-(ly(s)-ly(30))/(ly(4*3600)-ly(30))*(B-T);
  const dur=o=>{if(!o.grav.length)return 0;const l=o.grav.map(g=>g.dur||0).sort((a,b)=>a-b);return l[l.length>>1]};
  const durT=s=>{const m=Math.round(s/60);return m<1?'<1 min':m<60?m+' min':Math.floor(m/60)+' h'+(m%60?' '+m%60+' min':'')};
  let P=null, F={}, sel=null, PO=null, CO=null;
  /* Intèrprets (clau p=id,id a l'adreça, la de l'Explorador): unió; cada obra pren el color del primer intèrpret triat que hi surt */
  let PI=[], PV=null; const PIMAX=4;
  const prepPI=()=>{PV=PI.map(id=>{const m=new Map;for(const g of I[id]?.grav||[]){const o=g.o;(m.get(o.id)||m.set(o.id,[]).get(o.id)).push(g)}return m})};
  const quin=p=>{for(let k=0;k<PV.length;k++)if(PV[k].has(p.o.id))return k;return -1};
  /* Les obres sense gravació se separen en vertical amb un valor fix per obra, perquè no canviïn de lloc en filtrar */
  const sacseja=id=>{let h=0;for(const ch of id)h=(h*31+ch.charCodeAt(0))|0;return (h>>>0)%1000/1000};
  const prepara=()=>{if(P)return;CO=new Map(D.compositors.map(c=>[c.id,c]));
    P=D.obres.filter(o=>o.any&&CO.has(o.c)).map(o=>({o,d:dur(o),sv:!o.grav.length,e:epO(o)}));PO=new Map(P.map(p=>[p.o.id,p]))};
  let BD=null; // amb comparació: {id: [dalt, alçada]} per compositor, en ordre de naixement
  const lyB=s=>(ly(s)-ly(30))/(ly(4*3600)-ly(30));
  const py=p=>{if(BD){const [t,h]=BD[p.o.c],sv=t+h-16;return p.sv?sv+2+sacseja(p.o.id)*10:sv-6-lyB(p.d)*(h-30)}return p.sv?S0+4+sacseja(p.o.id)*(S1-S0-8):Y(p.d)};
  let DIB=[]; // punts dibuixats, per enganxar el punter a l'obra més propera
  const dins=p=>!XA||p.o.any>=XA[0]&&p.o.any<XA[1];
  const passa=p=>(!PI.length||quin(p)>=0)&&(!Compara.actiu()||Compara.te(p.o.c))&&Crono.passa(CO.get(p.o.c))&&(!F.c||p.o.c===F.c)&&(!F.t||p.o.genere===F.t)&&(F.i===''||F.i==null||(p.o.ins||[]).includes(+F.i));
  const propis=()=>(PI.length?1:0)+(F.c?1:0)+(F.t?1:0)+(F.i!==''&&F.i!=null?1:0); // filtres propis actius, per al comptador
  const actiu=()=>PI.length||Crono.F.terr||Crono.F.sexe!==''||F.c||F.t||(F.i!==''&&F.i!=null)||Compara.actiu();
  const opcions=(l,v)=>l.map(([k,n])=>`<option value="${k}" ${String(v??'')===String(k)?'selected':''}>${n}</option>`).join('');
  /* Controls propis de les Obres, dins la barra de filtres comuna */
  function controls(){
    const tipus=[...new Set(D.obres.map(o=>o.genere))].sort();
    return `<select id="nv-c" aria-label="${t('Compositor/a')}"><option value="">${t('Qualsevol compositor/a')}</option>${ETAPES.map(e=>{const l=D.compositors.filter(c=>P.some(p=>p.o.c===c.id&&p.e===e.id));return l.length?`<optgroup label="${e.nom}">${opcions(l.map(c=>[c.id,c.curt]),F.c)}</optgroup>`:''}).join('')}</select>
      <select id="nv-t" aria-label="${t("Tipus d'obra")}"><option value="">${t('Tots els tipus')}</option>${opcions(tipus.map(g=>[g,t(g)]),F.t)}</select>
      <select id="nv-i" aria-label="Instrument"><option value="">${t('Qualsevol instrument')}</option>${opcions(D.instruments.map((n,i)=>[i,t(n)]),F.i)}</select>`;
  }
  function punts(){
    const a=actiu(); let s='', n=0;
    const l=[...P].sort((p,q)=>passa(p)-passa(q));  // els destacats, a sobre
    const cm=Compara.actiu();DIB=[];
    for(const p of l){if(!dins(p))continue;const on=!a||passa(p); if(on)n++;if(cm&&!on)continue;const x=X(p.o.any),y=py(p);if(on)DIB.push([x,y,p]);
      const ki=on&&PI.length?quin(p):-1;
      s+=`<circle class="e-${p.e} ${a?(on?'on':'off'):''}${p.sv?' sv':''}${ki>=0?' nv-p'+ki:''}" data-id="${p.o.id}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${cm?3:a&&on?3.2:2.2}"/>`}
    const tt=XA?P.filter(dins).length:P.length,fmt=x=>x.toLocaleString(LOC);
    $('#nv-n').textContent=`${fmt(n)} ${t(n===1?'obra':'obres')}${a&&!cm&&n!==tt?` ${t('de {0}',fmt(tt))}`:''} ${XA?t('del {0} al {1}',XA[0],XA[1]-1):t('amb any')} · ${t('{0} sense any no hi surten',fmt(D.obres.length-P.length))}`;
    return s;
  }
  function eixos(){
    let s='';
    /* Amb període, primer els anys més rodons, i els altres només on hi caben */
    const AA=(()=>{const [r0,r1]=RX(),l=[];for(const g of [500,100,50,10,5,1])for(let y=Math.ceil(r0/g)*g;y<=r1;y+=g){const x=X(y);if(X(y+g)-x<72||x<M+12||x>W-24)continue;if(l.every(z=>Math.abs(X(z)-x)>=58))l.push(y)}return l})();
    for(const y of AA)s+=`<line class="nv-eix" x1="${X(y)}" x2="${X(y)}" y1="${T}" y2="${S1}"/><text x="${X(y)}" y="${H-12}" text-anchor="middle">${y}</text>`;
    if(BD){let k=0;for(const [id,[t,h]] of Object.entries(BD)){const c=CO.get(id);
      s+=`<rect class="nv-banda" x="${M}" y="${t}" width="${W-12-M}" height="${h}" fill="rgb(255 255 255 / ${k++%2?.28:.5})"/><line class="nv-div" x1="0" x2="${W-12}" y1="${t}" y2="${t}"/><rect class="nv-franja" x="${M}" y="${t+h-16}" width="${W-12-M}" height="12"/>
        <text class="nv-bn" x="0" y="${t+18}">${esc(c.curt)}</text><text x="0" y="${t+36}">${vida(c)}</text><text x="${M-8}" y="${t+h-6}" text-anchor="end">${window.t('Sense versió')}</text>`}
      return s+`<line class="nv-div" x1="0" x2="${W-12}" y1="${S1}" y2="${S1}"/>`}
    s+=`<rect class="nv-franja" x="${M}" y="${S0}" width="${W-12-M}" height="${S1-S0}"/><text x="${M-8}" y="${(S0+S1)/2+4}" text-anchor="end">${t('Sense versió')}</text>`;
    for(const [t,v] of [['1 min',60],['5 min',300],['15 min',900],['30 min',1800],['1 h',3600],['3 h',3*3600]])s+=`<line class="nv-eix" x1="${M}" x2="${W-12}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${M-8}" y="${Y(v)+4}" text-anchor="end">${t}</text>`;
    return s;
  }
  const enllac=o=>{const q=new URLSearchParams({e:epO(o),c:o.c,t:o.genere,o:o.id});return '#/explorador/'+q};
  function llista(){
    const el=$('#nv-llista'); if(!sel){el.innerHTML='';return}
    const [x0,x1,y0,y1]=sel, a=actiu();
    const l=P.filter(p=>(!a||passa(p))&&X(p.o.any)>=x0&&X(p.o.any)<=x1&&py(p)>=y0&&py(p)<=y1).sort((p,q)=>p.o.any-q.o.any||p.d-q.d);
    el.innerHTML=`<h2>${t('{0} obres a la zona triada',l.length)} <button id="nv-treu">${t('Treu la zona')}</button></h2><ul class="nv-l">${l.slice(0,300).map(p=>`<li><span>${anyO(p.o)}</span><a href="${enllac(p.o)}"><b>${p.o.titol}</b> <small>${CO.get(p.o.c).curt}${p.o.cat?' · '+p.o.cat:''}</small></a><span>${p.sv?t('sense versió'):durT(p.d)}</span></li>`).join('')}</ul>${l.length>300?`<p class="ajuda">${t('I {0} més.',l.length-300)}</p>`:''}`;
    $('#nv-treu').onclick=()=>{sel=null;$('#nv-zona').setAttribute('width',0);llista()};
  }
  function pagina(){
    prepara();
    main.innerHTML=`<div id="nv">${Crono.cap('obres','<p id="nv-n"></p><div class="zooms"><button id="z-mes" aria-label="'+t('Apropa')+'">+</button><button id="z-menys" aria-label="'+t('Allunya')+'">−</button><button id="z-tot">'+t('Tot')+'</button></div>')}<div class="cr-fl" id="cr-fl"><div id="nv-cmp"></div><div id="nv-int" class="cmp" role="group" aria-label="${t('Filtra per intèrpret')}"></div><div id="barra"></div></div>
      <div class="fr-m"><div class="fr-cap"><div class="fr-e" id="fr-ep" role="group" aria-label="${t('Èpoques')}"></div></div><div class="fr" id="fr" role="group" title="${t("Obres de l'arxiu amb any. Arrossega-hi per triar un període.")}" aria-label="${t('Franja del temps: arrossega per triar el període del gràfic')}"><canvas id="fr-cv" aria-hidden="true"></canvas><div class="fr-sel" id="fr-sel" hidden></div></div><div class="fr-eix" id="fr-eix"></div></div>
      <div class="nv-graf"><svg id="nv-svg" viewBox="0 0 ${W} ${H}" aria-describedby="nv-aj"><title id="nv-aj">${t("Fes scroll per apropar-te i arrossega per moure't. Per veure la llista d'obres d'una zona, arrossega-hi amb la tecla Maj premuda. Passa per sobre d'un punt per veure què és; clica'l per obrir-lo a l'inici.")}</title><g id="nv-e"></g><g id="nv-p"></g><rect id="nv-zona" x="0" y="0" width="0" height="0"/><text x="${M}" y="14" class="nv-lleg" id="nv-lleg">${t('Durada (escala logarítmica) ↑ · any de composició →')}</text><circle id="nv-act" r="7" cx="-20" cy="-20"/></svg><div id="nv-tip" hidden></div></div>
      <div id="nv-llista"></div></div>`;
    const svg=$('#nv-svg'), tip=$('#nv-tip'), zona=$('#nv-zona');
    let act=null;
    const pinta=()=>{const l=Compara.actiu()?Compara.ids.map(comp):null;
      BD=null;if(l){const o=[...l].sort((p,q)=>p.neix-q.neix),h=(S1-T)/o.length;BD={};o.forEach((c,k)=>BD[c.id]=[T+k*h,h])}
      const ant=String(XA);XA=Crono.per;
      if(String(XA)!==ant){sel=null;$('#nv-zona').setAttribute('width',0)}$('#nv-e').innerHTML=eixos();$('#nv-p').innerHTML=punts();act=null;tip.hidden=true;$('#nv-act').setAttribute('cx',-20);
      $('#nv-lleg').textContent=BD?t('Una banda per compositor/a · dins de cada banda, durada (escala logarítmica) ↑ · any de composició →'):t('Durada (escala logarítmica) ↑ · any de composició →');llista()};
    /* Intèrprets: llegeix p= de l'adreça; xips amb el color de cada un i el recompte d'obres; autocompletat sense accents */
    PI=[...new Set((new URLSearchParams(location.hash.split('?')[1]||'').get('p')||'').split(',').filter(id=>I[id]))].slice(0,PIMAX);prepPI();
    const ni=$('#nv-int');
    const desaP=()=>{const [b,q]=location.hash.split('?'),u=[...new URLSearchParams(q||'')].filter(([k])=>k!=='p').map(([k,v])=>k+'='+v);if(PI.length)u.push('p='+PI.join(','));history.replaceState(null,'',b+(u.length?'?'+u.join('&'):''))};
    const xipsP=()=>{ni.innerHTML=`<span class="cmp-t">${t('Intèrpret')}</span><div class="cmp-xips">${PI.map((id,k)=>`<span class="cmp-x"><i class="nv-pt nv-p${k}" aria-hidden="true"></i><a href="#/interpret/${id}">${esc(I[id].nom)}</a> <small>${PV[k].size.toLocaleString(LOC)}</small><button data-treup="${id}" aria-label="${t('Treu {0}',esc(I[id].nom))}">×</button></span>`).join('')}</div>${PI.length<PIMAX?`<div class="cmp-q"><input type="search" placeholder="${PI.length?t('Afegeix-ne un altre'):t('Filtra per intèrpret')}" autocomplete="off" aria-label="${t('Afegeix un intèrpret')}"><div class="cmp-res" role="listbox" hidden></div></div>`:''}${PI.length>1?'<span class="cmp-n">'+t('Obres amb alguna versió de qualsevol dels triats')+'</span>':''}`};
    const canviP=()=>{prepPI();xipsP();desaP();pinta();Crono.sincro(propis())};
    let LI=null;
    ni.oninput=e=>{const q=e.target.closest('input');if(!q)return;LI??=Object.values(I).map(x=>[x,net(x.nom)]).sort((a,b)=>b[0].grav.length-a[0].grav.length);
      const w=net(q.value).split(/\s+/).filter(Boolean),r=ni.querySelector('.cmp-res'),l=w.length?LI.filter(([x,t])=>!PI.includes(x.id)&&w.every(z=>t.includes(z))).slice(0,8).map(([x])=>x):[];
      r.innerHTML=l.map(x=>`<button role="option" data-posap="${x.id}">${esc(x.nom)} <small>${[x.rols.slice(0,2).map(r=>t(r)).join(', '),t(x.grav.length===1?'{0} versió':'{0} versions',x.grav.length)].filter(Boolean).join(' · ')}</small></button>`).join('')||(w.length?'<p>'+t('Cap intèrpret amb aquest nom')+'</p>':'');r.hidden=!w.length};
    ni.onkeydown=e=>{const r=ni.querySelector('.cmp-res');if(!r)return;const l=[...r.querySelectorAll('button')],i=l.indexOf(document.activeElement);
      if(e.key==='Enter'&&e.target.matches('input')){e.preventDefault();l[0]?.click()}
      else if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();const j=i+(e.key==='ArrowDown'?1:-1);(j<0?ni.querySelector('input'):l[Math.min(j,l.length-1)])?.focus()}
      else if(e.key==='Escape'){r.hidden=true;ni.querySelector('input').focus()}};
    ni.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.posap){PI.push(b.dataset.posap);canviP();ni.querySelector('input')?.focus()}else if(b.dataset.treup){PI=PI.filter(x=>x!==b.dataset.treup);canviP()}};
    /* Amb comparació nova, el període s'ajusta a les vides dels compositors triats (com a Compositors) */
    const encaixa=()=>{if(!Compara.actiu())return;const l=Compara.ids.map(comp),ob=P.filter(p=>Compara.te(p.o.c)).map(p=>p.o.any),a=Math.min(...l.map(c=>c.neix).filter(Boolean),...ob),b=Math.max(...l.map(c=>c.mor||c.neix+70).filter(Boolean),...ob),e=Math.max(4,(b-a)*.04);Crono.posaPer(a-e,b+e+1)};
    /* Franja del període: la mateixa que a Compositors (dibuix de mapa.js); arrossegar-hi tria el període, arrossegar-lo el mou */
    const FR=(()=>{const fcv=$('#fr-cv'),fr=$('#fr'),{aU,MIN,MAX}=Mapa.U;let FW=0,mode=null,ini=0,off=0,ux=0,raf=0;
      const U=()=>{const p=Crono.per;return p?[uA(p[0]),uA(p[1])]:[0,1]},ple=()=>{const [a,b]=U();return a<=.0005&&b>=.9995};
      const brush=()=>{const [a,b]=U(),s=$('#fr-sel');s.hidden=ple();s.style.left=(a*FW).toFixed(1)+'px';s.style.width=Math.max(2,(b-a)*FW).toFixed(1)+'px';
        $('#fr-ep').querySelectorAll('button').forEach(x=>{const e=ETAPES.find(z=>z.id===x.dataset.ep);x.setAttribute('aria-pressed',e?Math.abs(a-uA(Math.max(MIN,e.a)))<.003&&Math.abs(b-uA(Math.min(MAX+1,e.b)))<.003:ple())})};
      const posa=(a,b)=>{let s=Math.min(1,Math.max(.012,b-a));if(s!==b-a){const c=(a+b)/2;a=c-s/2}a=Math.max(0,Math.min(1-s,a));Crono.posaPer(a<=.0005&&a+s>=.9995?null:aU(a),aU(a+s));brush();raf||=requestAnimationFrame(()=>{raf=0;pinta()})};
      /* A l'escriptori, la franja s'alinea amb l'àrea de dibuix del gràfic */
      const alinea=()=>{const g=$('.nv-graf'),m=svg.getScreenCTM();let l=0,d=0;if(m&&!matchMedia('(max-width:760px)').matches){const r=g.getBoundingClientRect();l=Math.max(0,m.e+M*m.a-r.left);d=Math.max(0,r.right-(m.e+(W-12)*m.a))}for(const el of [fr,$('#fr-eix')]){el.style.marginLeft=l+'px';el.style.marginRight=d+'px'}};
      const uX=e=>{const r=fcv.getBoundingClientRect();return Math.max(0,Math.min(1,(e.clientX-r.left)/r.width))};
      $('#fr-ep').innerHTML='<button data-ep="">'+t('Tot')+'</button>'+ETAPES.map(e=>`<button data-ep="${e.id}">${e.nom}</button>`).join('');
      $('#fr-ep').onclick=ev=>{const b=ev.target.closest('button');if(!b)return;const e=ETAPES.find(x=>x.id===b.dataset.ep);e?posa(uA(Math.max(MIN,e.a)),uA(Math.min(MAX+1,e.b))):posa(0,1)};
      fr.onpointerdown=e=>{try{fr.setPointerCapture(e.pointerId)}catch{}const u=uX(e),[a,b]=U();ux=e.clientX;if(!ple()&&u>=a&&u<=b){mode='mou';off=u-a;fr.style.cursor='grabbing'}else{mode='nou';ini=u}};
      fr.onpointermove=e=>{const u=uX(e),[a,b]=U();if(!mode){fr.style.cursor=!ple()&&u>=a&&u<=b?'grab':'crosshair';return}
        if(mode==='mou')posa(u-off,u-off+(b-a));else if(Math.abs(e.clientX-ux)>4)posa(Math.min(ini,u),Math.max(ini,u))};
      fr.onpointerup=e=>{if(mode==='nou'&&Math.abs(e.clientX-ux)<=4){const [a,b]=U(),s=ple()?.1:b-a;posa(ini-s/2,ini+s/2)}mode=null;fr.style.cursor=''};
      fr.onpointercancel=()=>{mode=null};
      return {U,posa,pinta(){if(!fcv.isConnected)return;alinea();const m=svg.getScreenCTM();if(m?.a)svg.style.setProperty('--fs',(13/m.a).toFixed(2)+'px');FW=Mapa.franja(fcv,$('#fr-eix'))||FW;brush()}};
    })();
    const canvi=net=>{if(net===true){F.c=F.t=F.i='';for(const k of ['c','t','i'])$('#nv-'+k).value=''}Crono.sincro(propis());pinta();FR.pinta()};
    Crono.munta($('#barra'),'obres',canvi,controls());Crono.sincro(propis());
    $('#nv-c').onchange=e=>{F.c=e.target.value;canvi()};$('#nv-t').onchange=e=>{F.t=e.target.value;canvi()};$('#nv-i').onchange=e=>{F.i=e.target.value;canvi()};
    xipsP();
    if(Compara.actiu()&&!Crono.per)encaixa();
    pinta();
    /* Mòbil: el gràfic (1200 px) va dins un contenidor amb desplaçament; en entrar, centra'l a l'any mitjà de les obres visibles */
    {const g=$('.nv-graf');if(g.scrollWidth>g.clientWidth+4){const ys=P.filter(p=>p.o.any).map(p=>p.o.any).sort((a,b)=>a-b),ym=ys[ys.length>>1];if(ym)g.scrollLeft=Math.max(0,X(ym)/W*g.scrollWidth-g.clientWidth/2)}}
    Compara.munta($('#nv-cmp'),()=>{encaixa();pinta();desaP();FR.pinta();Crono.sincro(propis())});
    /* Zoom: el mateix estat que el període (Crono.per), amb l'escala de la franja */
    const zoom=(f,x)=>{const [a,b]=FR.U(),uc=a+(Math.max(M,Math.min(W-12,x))-M)/(W-M-12)*(b-a),s=Math.min(1,Math.max(.012,(b-a)*f)),q=(uc-a)/(b-a);FR.posa(uc-q*s,uc-q*s+s)};
    $('#z-mes').onclick=()=>zoom(.6,(M+W-12)/2);$('#z-menys').onclick=()=>zoom(1.6,(M+W-12)/2);$('#z-tot').onclick=()=>FR.posa(0,1);
    FR.pinta();new ResizeObserver(()=>{if(svg.isConnected)FR.pinta()}).observe($('.nv-graf'));
    const pt=e=>{const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(svg.getScreenCTM().inverse())};
    const escala=()=>W/svg.getBoundingClientRect().width;
    const propera=q=>{const k=escala(),lx=12*k;let m=null,d=1e9;const bt=BD?Object.values(BD).find(([t,h])=>q.y>=t&&q.y<t+h):null;
      for(const z of DIB){const dx=Math.abs(z[0]-q.x);if(dx>lx)continue;if(bt&&(z[1]<bt[0]||z[1]>=bt[0]+bt[1]))continue;const dy=Math.abs(z[1]-q.y);if(!bt&&dy>lx*2)continue;const e=dx*dx+(dy/3)**2;if(e<d){d=e;m=z}}return m};
    const mostra=z=>{act=z;const ac=$('#nv-act');if(!z){tip.hidden=true;ac.setAttribute('cx',-20);return}ac.setAttribute('cx',z[0]);ac.setAttribute('cy',z[1]);
      const k=escala(),l=DIB.filter(w=>w!==z&&Math.abs(w[0]-z[0])<2*k&&Math.abs(w[1]-z[1])<4*k),ll=[z,...l],fila=w=>{const o=w[2].o,vi=PI.length?PI.flatMap((id,k)=>(PV[k].get(o.id)||[]).map(g=>`<i class="nv-p${k}"></i>${esc(I[id].nom)}${g.any?', '+g.any:''}`)):[];return `<li><b>${esc(o.titol)}</b><span>${[comp(o.c).curt,o.cat,anyO(o),w[2].sv?t('sense versió'):durT(w[2].d),o.grav.length>1?t('{0} versions',o.grav.length):''].filter(Boolean).join(' · ')}</span>${vi.length?`<span class="nv-tv">${vi.slice(0,3).join(' · ')}${vi.length>3?` ${t('i {0} més',vi.length-3)}`:''}</span>`:''}</li>`};
      tip.innerHTML=`<ul>${ll.slice(0,4).map(fila).join('')}</ul>${ll.length>4?`<span>${t('i {0} més',ll.length-4)}</span>`:''}`;tip.hidden=false;
      const r=$('.nv-graf').getBoundingClientRect(),sr=svg.getBoundingClientRect(),px=sr.left-r.left+z[0]/k,pyy=sr.top-r.top+z[1]/k,tw=tip.offsetWidth,th=tip.offsetHeight,sc=$('.nv-graf').scrollLeft;
      tip.style.left=Math.max(sc+4,Math.min(px+sc-tw/2,sc+r.width-tw-4))+'px';tip.style.top=(pyy-th-12<0?pyy+14:pyy-th-12)+'px'};
    /* Gestos com a Compositors: roda o pessic per apropar-se, arrossegar per moure's; amb Maj, arrossegar tria una zona */
    const ampla=()=>(W-M-12)*(svg.getScreenCTM()?.a||1);
    svg.addEventListener('wheel',e=>{e.preventDefault();const u=e.deltaMode===1?18:1,dx=e.deltaX*u,dy=e.deltaY*u,[a,b]=FR.U();
      if(Math.abs(dx)>Math.abs(dy)||e.shiftKey){const d=(dx||dy)*(b-a)/ampla();FR.posa(a+d,b+d)}
      else zoom(Math.exp(Math.max(-120,Math.min(120,dy))*(e.ctrlKey?.012:.0025)),pt(e).x)},{passive:false});
    let ini=null, mode=null, us=null, d0=0; const TP=new Map;
    const xTP=()=>{const [a,b]=[...TP.values()];return [Math.max(10,Math.abs(a[0]-b[0])),pt({clientX:(a[0]+b[0])/2,clientY:(a[1]+b[1])/2}).x]};
    svg.addEventListener('pointerdown',e=>{
      if(e.pointerType!=='mouse'){TP.set(e.pointerId,[e.clientX,e.clientY]);if(TP.size===2){d0=xTP()[0];mode='pessic';ini=null;zona.setAttribute('width',0);return}}
      ini=pt(e);us=FR.U();mode=e.pointerType!=='mouse'?'toc':e.shiftKey?'zona':'mou';try{svg.setPointerCapture(e.pointerId)}catch{}});
    svg.addEventListener('pointermove',e=>{
      if(mode==='pessic'){if(!TP.has(e.pointerId))return;TP.set(e.pointerId,[e.clientX,e.clientY]);const [d,x]=xTP();if(d0>10)zoom(d0/d,x);d0=d;return}
      if(ini&&mode==='zona'){const p=pt(e),x=Math.min(p.x,ini.x),y=Math.min(p.y,ini.y);zona.setAttribute('x',x);zona.setAttribute('y',y);zona.setAttribute('width',Math.abs(p.x-ini.x));zona.setAttribute('height',Math.abs(p.y-ini.y));tip.hidden=true;return}
      if(ini&&mode==='mou'){const p=pt(e);if(Math.abs(p.x-ini.x)<5&&svg.style.cursor!=='grabbing')return;const du=-(p.x-ini.x)/(W-M-12)*(us[1]-us[0]);FR.posa(us[0]+du,us[1]+du);svg.style.cursor='grabbing';mostra(null);return}
      if(ini||e.pointerType!=='mouse')return;const z=propera(pt(e));svg.style.cursor=z?'pointer':e.shiftKey?'crosshair':'grab';if(z!==act)mostra(z);
    });
    svg.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'&&!ini)mostra(null)});
    svg.addEventListener('pointercancel',e=>{TP.delete(e.pointerId);ini=null;mode=null});
    svg.addEventListener('pointerup',e=>{TP.delete(e.pointerId);if(mode==='pessic'){if(!TP.size)mode=null;return}
      const p=pt(e), d=ini?Math.hypot(p.x-ini.x,p.y-ini.y):0, a=ini, m=mode; ini=null; mode=null; svg.style.cursor='';
      if(!a)return;
      if(d<5){zona.setAttribute('width',0);const z=propera(p);if(!z){mostra(null);return}
        if(e.pointerType!=='mouse'&&z!==act){mostra(z);return}location.hash=enllac(z[2].o);return}
      if(m!=='zona')return;
      sel=[Math.min(p.x,a.x),Math.max(p.x,a.x),Math.min(p.y,a.y),Math.max(p.y,a.y)];llista();
      $('#nv-llista').scrollIntoView({behavior:'smooth',block:'start'});
    });
    return t('Cronologia')+' · '+t('Obres');
  }
  return {pagina};
})();
