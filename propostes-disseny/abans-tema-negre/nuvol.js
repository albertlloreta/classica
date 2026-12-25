/* Núvol: cada obra amb any és un punt (any de composició × durada). Les que no tenen cap gravació no tenen durada: van en una franja a sota, buides.
   Temps amb la mateixa escala comprimida que l'arxiu (escAny de linia.js). Hover = fitxa, clic = arxiu, arrossegar = llista. */
const Nuvol=(()=>{
  const W=1200,H=590,M=104,T=24,B=H-74,S0=B+14,S1=B+42;
  let XA=null; // amb comparació, eix lineal sobre les vides dels compositors triats
  const X=y=>XA?M+(y-XA[0])/(XA[1]-XA[0])*(W-M-12):M+escAny(y)*(W-M-12), ANYS=[1200,1400,1500,1600,1650,1700,1750,1800,1850,1900,1950,2000];
  const ly=s=>Math.log10(Math.max(30,s)), Y=s=>B-(ly(s)-ly(30))/(ly(4*3600)-ly(30))*(B-T);
  const dur=o=>{if(!o.grav.length)return 0;const l=o.grav.map(g=>g.pistes.reduce((t,p)=>t+(p.s||0),0)).sort((a,b)=>a-b);return l[l.length>>1]};
  const durT=s=>{const m=Math.round(s/60);return m<1?'<1 min':m<60?m+' min':Math.floor(m/60)+' h'+(m%60?' '+m%60+' min':'')};
  let P=null, F={}, sel=null, PO=null, CO=null;
  /* Les obres sense gravació se separen en vertical amb un valor fix per obra, perquè no canviïn de lloc en filtrar */
  const sacseja=id=>{let h=0;for(const ch of id)h=(h*31+ch.charCodeAt(0))|0;return (h>>>0)%1000/1000};
  const prepara=()=>{if(P)return;CO=new Map(D.compositors.map(c=>[c.id,c]));
    P=D.obres.filter(o=>o.any&&CO.has(o.c)).map(o=>({o,d:dur(o),sv:!o.grav.length,e:CO.get(o.c).e}));PO=new Map(P.map(p=>[p.o.id,p]))};
  let BD=null; // amb comparació: {id: [dalt, alçada]} per compositor, en ordre de naixement
  const lyB=s=>(ly(s)-ly(30))/(ly(4*3600)-ly(30));
  const py=p=>{if(BD){const [t,h]=BD[p.o.c],sv=t+h-16;return p.sv?sv+2+sacseja(p.o.id)*10:sv-6-lyB(p.d)*(h-30)}return p.sv?S0+4+sacseja(p.o.id)*(S1-S0-8):Y(p.d)};
  let DIB=[]; // punts dibuixats, per enganxar el punter a l'obra més propera
  const passa=p=>(!Compara.actiu()||Compara.te(p.o.c))&&(!F.e||p.e===F.e)&&(!F.c||p.o.c===F.c)&&(!F.t||p.o.genere===F.t)&&(F.i===''||F.i==null||(p.o.ins||[]).includes(+F.i));
  const actiu=()=>F.e||F.c||F.t||(F.i!==''&&F.i!=null)||Compara.actiu();
  const opcions=(l,v)=>l.map(([k,n])=>`<option value="${k}" ${String(v??'')===String(k)?'selected':''}>${n}</option>`).join('');
  function controls(){
    const tipus=[...new Set(D.obres.map(o=>o.genere))].sort();
    return `<div class="nv-ctl">${ETAPES.map(e=>`<button class="e-${e.id}" data-e="${e.id}" aria-pressed="${F.e===e.id}">${e.nom}</button>`).join('')}
      <select id="nv-c"><option value="">Tots els compositors</option>${ETAPES.map(e=>{const l=D.compositors.filter(c=>c.e===e.id&&P.some(p=>p.o.c===c.id));return l.length?`<optgroup label="${e.nom}">${opcions(l.map(c=>[c.id,c.curt]),F.c)}</optgroup>`:''}).join('')}</select>
      <select id="nv-t"><option value="">Tots els tipus</option>${opcions(tipus.map(t=>[t,t]),F.t)}</select>
      <select id="nv-i"><option value="">Qualsevol instrument</option>${opcions(D.instruments.map((n,i)=>[i,n]),F.i)}</select>
      <span id="nv-n"></span></div>`;
  }
  function punts(){
    const a=actiu(); let s='', n=0;
    const l=[...P].sort((p,q)=>passa(p)-passa(q));  // els destacats, a sobre
    const cm=Compara.actiu();DIB=[];
    for(const p of l){const on=!a||passa(p); if(on)n++;if(cm&&!on)continue;const x=X(p.o.any),y=py(p);if(on)DIB.push([x,y,p]);
      s+=`<circle class="e-${p.e} ${a?(on?'on':'off'):''}${p.sv?' sv':''}" data-id="${p.o.id}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${cm?3:a&&on?3.2:2.2}"/>`}
    $('#nv-n').textContent=`${n.toLocaleString('ca')} obres${a&&!Compara.actiu()?` de ${P.length.toLocaleString('ca')}`:''} amb any · ${(D.obres.length-P.length).toLocaleString('ca')} sense any no hi surten`;
    return s;
  }
  function eixos(){
    let s='';
    const AA=XA?(()=>{const g=[5,10,20,25,50,100].find(g=>(XA[1]-XA[0])/g<=12),l=[];for(let y=Math.ceil(XA[0]/g)*g;y<=XA[1];y+=g)l.push(y);return l})():ANYS;
    for(const y of AA)s+=`<line class="nv-eix" x1="${X(y)}" x2="${X(y)}" y1="${T}" y2="${S1}"/><text x="${X(y)}" y="${H-12}" text-anchor="middle">${y}</text>`;
    if(BD){for(const [id,[t,h]] of Object.entries(BD)){const c=CO.get(id);
      s+=`<line class="nv-div" x1="0" x2="${W-12}" y1="${t}" y2="${t}"/><rect class="nv-franja" x="${M}" y="${t+h-16}" width="${W-12-M}" height="12"/>
        <text class="nv-bn" x="0" y="${t+18}">${esc(c.curt)}</text><text x="0" y="${t+36}">${vida(c)}</text><text x="${M-8}" y="${t+h-6}" text-anchor="end">Sense versió</text>`}
      return s+`<line class="nv-div" x1="0" x2="${W-12}" y1="${S1}" y2="${S1}"/>`}
    s+=`<rect class="nv-franja" x="${M}" y="${S0}" width="${W-12-M}" height="${S1-S0}"/><text x="${M-8}" y="${(S0+S1)/2+4}" text-anchor="end">Sense versió</text>`;
    for(const [t,v] of [['1 min',60],['5 min',300],['15 min',900],['30 min',1800],['1 h',3600],['3 h',3*3600]])s+=`<line class="nv-eix" x1="${M}" x2="${W-12}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${M-8}" y="${Y(v)+4}" text-anchor="end">${t}</text>`;
    return s;
  }
  const enllac=o=>{const q=new URLSearchParams({e:CO.get(o.c).e,c:o.c,t:o.genere,o:o.id});return '#/arxiu/'+q};
  function llista(){
    const el=$('#nv-llista'); if(!sel){el.innerHTML='<p class="ajuda">Arrossega sobre el núvol per triar una zona i veure-n les obres. Passa per sobre d\'un punt per veure què és; clica\'l per obrir-lo a l\'arxiu.</p>';return}
    const [x0,x1,y0,y1]=sel, a=actiu();
    const l=P.filter(p=>(!a||passa(p))&&X(p.o.any)>=x0&&X(p.o.any)<=x1&&py(p)>=y0&&py(p)<=y1).sort((p,q)=>p.o.any-q.o.any||p.d-q.d);
    el.innerHTML=`<h2>${l.length} obres a la zona triada <button id="nv-treu">Treu la zona</button></h2><ul class="nv-l">${l.slice(0,300).map(p=>`<li><span>${anyO(p.o)}</span><a href="${enllac(p.o)}"><b>${p.o.titol}</b> <small>${CO.get(p.o.c).curt}${p.o.cat?' · '+p.o.cat:''}</small></a><span>${p.sv?'sense versió':durT(p.d)}</span></li>`).join('')}</ul>${l.length>300?`<p class="ajuda">I ${l.length-300} més.</p>`:''}`;
    $('#nv-treu').onclick=()=>{sel=null;$('#nv-zona').setAttribute('width',0);llista()};
  }
  function pagina(){
    prepara();
    main.innerHTML=`<div id="nv"><h1 class="nv-tit">Núvol d'obres <small>quan es van compondre i quant duren</small></h1><div id="nv-cmp"></div>${controls()}
      <div class="nv-graf"><svg id="nv-svg" viewBox="0 0 ${W} ${H}"><g id="nv-e"></g><g id="nv-p"></g><rect id="nv-zona" x="0" y="0" width="0" height="0"/><text x="${M}" y="14" class="nv-lleg" id="nv-lleg">Durada (escala logarítmica) ↑ · any de composició →</text><circle id="nv-act" r="7" cx="-20" cy="-20"/></svg><div id="nv-tip" hidden></div></div>
      <div id="nv-llista"></div></div>`;
    const svg=$('#nv-svg'), tip=$('#nv-tip'), zona=$('#nv-zona');
    let act=null;
    const pinta=()=>{const l=Compara.actiu()?Compara.ids.map(comp):null;
      BD=null;if(l){const o=[...l].sort((p,q)=>p.neix-q.neix),h=(S1-T)/o.length;BD={};o.forEach((c,k)=>BD[c.id]=[T+k*h,h])}
      const ant=String(XA);XA=l?(()=>{const ob=P.filter(p=>Compara.te(p.o.c)).map(p=>p.o.any),a=Math.min(...l.map(c=>c.neix),...ob),b=Math.max(...l.map(c=>c.mor||c.neix+70),...ob),e=Math.max(3,(b-a)*.04);return [a-e,b+e]})():null;
      if(String(XA)!==ant){sel=null;$('#nv-zona').setAttribute('width',0)}$('#nv-e').innerHTML=eixos();$('#nv-p').innerHTML=punts();act=null;tip.hidden=true;$('#nv-act').setAttribute('cx',-20);
      $('#nv-lleg').textContent=BD?'Una banda per compositor · dins de cada banda, durada (escala logarítmica) ↑ · any de composició →':'Durada (escala logarítmica) ↑ · any de composició →';llista()};
    pinta();
    Compara.munta($('#nv-cmp'),pinta);
    $('.nv-ctl').onclick=e=>{const b=e.target.closest('[data-e]');if(!b)return;F.e=F.e===b.dataset.e?'':b.dataset.e;$('.nv-ctl').querySelectorAll('[data-e]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.e===F.e));pinta()};
    $('#nv-c').onchange=e=>{F.c=e.target.value;pinta()};$('#nv-t').onchange=e=>{F.t=e.target.value;pinta()};$('#nv-i').onchange=e=>{F.i=e.target.value;pinta()};
    const pt=e=>{const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(svg.getScreenCTM().inverse())};
    const escala=()=>W/svg.getBoundingClientRect().width;
    const propera=q=>{const k=escala(),lx=12*k;let m=null,d=1e9;const bt=BD?Object.values(BD).find(([t,h])=>q.y>=t&&q.y<t+h):null;
      for(const z of DIB){const dx=Math.abs(z[0]-q.x);if(dx>lx)continue;if(bt&&(z[1]<bt[0]||z[1]>=bt[0]+bt[1]))continue;const dy=Math.abs(z[1]-q.y);if(!bt&&dy>lx*2)continue;const e=dx*dx+(dy/3)**2;if(e<d){d=e;m=z}}return m};
    const mostra=z=>{act=z;const ac=$('#nv-act');if(!z){tip.hidden=true;ac.setAttribute('cx',-20);return}ac.setAttribute('cx',z[0]);ac.setAttribute('cy',z[1]);
      const k=escala(),l=DIB.filter(w=>w!==z&&Math.abs(w[0]-z[0])<2*k&&Math.abs(w[1]-z[1])<4*k),ll=[z,...l],fila=w=>{const o=w[2].o;return `<li><b>${esc(o.titol)}</b><span>${[comp(o.c).curt,o.cat,anyO(o),w[2].sv?'sense versió':durT(w[2].d),o.grav.length>1?o.grav.length+' versions':''].filter(Boolean).join(' · ')}</span></li>`};
      tip.innerHTML=`<ul>${ll.slice(0,4).map(fila).join('')}</ul>${ll.length>4?`<span>i ${ll.length-4} més</span>`:''}`;tip.hidden=false;
      const r=$('.nv-graf').getBoundingClientRect(),sr=svg.getBoundingClientRect(),px=sr.left-r.left+z[0]/k,pyy=sr.top-r.top+z[1]/k,tw=tip.offsetWidth,th=tip.offsetHeight,sc=$('.nv-graf').scrollLeft;
      tip.style.left=Math.max(sc+4,Math.min(px+sc-tw/2,sc+r.width-tw-4))+'px';tip.style.top=(pyy-th-12<0?pyy+14:pyy-th-12)+'px'};
    svg.addEventListener('pointermove',e=>{
      if(ini){const p=pt(e),x=Math.min(p.x,ini.x),y=Math.min(p.y,ini.y);zona.setAttribute('x',x);zona.setAttribute('y',y);zona.setAttribute('width',Math.abs(p.x-ini.x));zona.setAttribute('height',Math.abs(p.y-ini.y));tip.hidden=true;return}
      if(e.pointerType!=='mouse')return;const z=propera(pt(e));svg.style.cursor=z?'pointer':'crosshair';if(z!==act)mostra(z);
    });
    svg.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')mostra(null)});
    let ini=null, mou=false;
    svg.addEventListener('pointerdown',e=>{ini=pt(e);mou=false;svg.setPointerCapture(e.pointerId)});
    svg.addEventListener('pointerup',e=>{
      const p=pt(e), d=ini?Math.hypot(p.x-ini.x,p.y-ini.y):0, a=ini; ini=null;
      if(d<5){zona.setAttribute('width',0);const z=propera(p);if(!z){mostra(null);return}
        if(e.pointerType!=='mouse'&&z!==act){mostra(z);return}location.hash=enllac(z[2].o);return}
      sel=[Math.min(p.x,a.x),Math.max(p.x,a.x),Math.min(p.y,a.y),Math.max(p.y,a.y)];llista();
      $('#nv-llista').scrollIntoView({behavior:'smooth',block:'start'});
    });
    return "Núvol d'obres";
  }
  return {pagina};
})();
