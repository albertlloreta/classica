/* Reculls (format nou de dades): #/reculls i #/recull/<id>. Obres d'Anònim amb o.recull; D.reculls ve de l'índex.
   Camps de font (Wikidata, sessió de dades): sig, tipus, on, orig, llengua, vq/wp, coord, anys o segle. El que falta no es mostra.
   Text i imatge: info-r/<id>.json {ca,en,f} i img/r/<id>.jpg (scripts/reculls-wiki.py). Mapa: hubs/europa.js (Natural Earth).
   Ràdio: radio/mini.js (data-rr), versions de YouTube del recull a l'atzar. */
(()=>{
  const play='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg>';
  const obresR=id=>D.obres.filter(o=>o.recull?.id===id);
  /* Ordre: l'obra sencera primer, després l'ordre del recull, el número de la font i el títol */
  const ordre=l=>l.slice().sort((a,b)=>(b.sencer||0)-(a.sencer||0)||(a.recull_ordre||9e3)-(b.recull_ordre||9e3)||(!a.n-!b.n)||(a.n&&b.n?a.n.localeCompare(b.n,'ca',{numeric:true}):0)||a.titol.localeCompare(b.titol,'ca'));
  const ep=r=>ETAPES.find(e=>e.id===r.e);
  const trad=r=>r.tipus==='tradicio';
  const primera=o=>o.grav.find(g=>!g.reed)||o.grav[0];
  const nRadio=O=>O.reduce((n,o)=>n+o.grav.filter(g=>g.font!=='ia').length,0);
  const tocaO=o=>{const g=primera(o);return g?`<button class="toca" data-g="#${g.k}" aria-label="${t('Escolta')} ${esc(o.titol)}, ${esc(principal(g))}">${icona(PLAY)}</button>`:'<span class="rc-sv" aria-hidden="true"></span>'};
  const nO=n=>n===1?t('1 peça'):milP(n)+' '+t('peces'), nS=n=>milP(n)+' '+(n===1?t('escoltable'):t('escoltables'));
  const vers=o=>o.grav.length?versions(o.grav.length):'<i class="sv">'+t('sense versió')+'</i>';
  const llista=l=>(l||[]).filter(Boolean).map(x=>esc(t(x))).join(', ');
  /* Nom curt per a la cronologia i el mapa: el nom sense «Còdex de», «Codex», «Manuscript» ni el parèntesi */
  const curt=r=>r.nom.replace(/\s*\([^)]*\)/g,'').replace(/^(Còdex|Codex)\s+(de\s+|d')?/i,'').replace(/\s+(Codex|Manuscript)$/i,'').replace(/^Llibre Vermell de Montserrat$/,'Llibre Vermell').trim();
  /* Què hi ha en aquesta secció (text propi, aprovat per l'Albert el 27/12) */
  const queH=()=>`<p class="rc-que">${t("Obres sense autor conegut, ordenades segons el manuscrit o la tradició en què s'han conservat. Hi ha cant litúrgic, polifonia vocal (organa, conductus, motets), cançons, danses i algunes de les primeres peces escrites per a teclat. Quan el manuscrit atribueix una peça a algú, s'indica a la fitxa de l'obra.")}</p>`;
  const article=r=>LANG==='en'?(r.wp&&['https://en.wikipedia.org/wiki/'+encodeURIComponent(r.wp.replace(/ /g,'_')),'Wikipedia']):(r.vq&&['https://ca.wikipedia.org/wiki/'+encodeURIComponent(r.vq.replace(/ /g,'_')),t('Viquipèdia')]);
  const formes=O=>{const n={};O.forEach(o=>{if(o.forma)n[o.forma]=(n[o.forma]||0)+1});return Object.entries(n).filter(x=>x[1]>1).sort((a,b)=>b[1]-a[1])};

  /* Període d'un recull: els anys, si n'hi ha; si no, el segle sencer */
  const periode=r=>r.anys?.[0]?[r.anys[0],Math.max(r.anys[1]||r.anys[0],r.anys[0])]:r.segle?[(r.segle-1)*100,r.segle*100]:null;
  let A0=800;const A1=1600;

  /* Cronologia: una barra per recull sobre l'eix 800–1600, en carrils perquè no es trepitgin les etiquetes */
  function crono(R,cur){
    A0=Math.min(800,...R.map(x=>periode(x.r||x)).filter(Boolean).map(p=>Math.floor(p[0]/100)*100));
    /* Franges de segle alternes, eix a dalt; punt per a les dates d'any, traç suau quan només se sap el segle */
    const W=1000,LH=34,TOP=34,pes=a=>a<1000?.35:1,u=a=>{a=Math.min(A1,Math.max(A0,a));let v=0;for(let c=A0;c<a;c+=100)v+=pes(c)*Math.min(100,a-c);return v},x=a=>u(a)/u(A1)*W,fi=[],L=[],amp=r=>curt(r).length*7.4+16;
    for(const r of R.map(x=>x.r||x).filter(periode).sort((a,b)=>periode(a)[0]-periode(b)[0]||periode(a)[1]-periode(b)[1])){
      const [a,b0]=periode(r),b=trad(r)?A1:b0,x0=x(a)+3,x1=Math.max(x(b)-3,x0+2),dreta=x0+amp(r)>W,ini=dreta?x1-amp(r):x0,fin=Math.max(x1,ini+amp(r));
      let k=fi.findIndex(f=>f<=ini);if(k<0){k=fi.length;fi.push(0)}fi[k]=fin+6;L.push({r,x0,x1,k,dreta,xs:trad(r)?x(b0)-3:0});
    }
    const H=TOP+fi.length*LH+6,seg=[];for(let a=A0;a<A1;a+=100)seg.push(a);
    return `<svg class="rc-crono" viewBox="0 0 ${W} ${H}" role="img" aria-label="${t('Cronologia dels reculls')}">
      ${seg.map((a,i)=>`${i%2?'':`<rect class="rc-banda" x="${x(a)}" y="0" width="${x(a+100)-x(a)}" height="${H}"/>`}<text class="rc-ax" x="${x(a+50)}" y="20">${pes(a)<1?romà(a/100+1):t('segle {0}',romà(a/100+1))}</text>`).join('')}
      ${L.map(({r,x0,x1,k,dreta,xs})=>{const y=TOP+k*LH,ex=r.anys?.[0],pt=ex&&x1-x0<8;
        return `<a href="#/recull/${r.id}" data-id="${r.id}" class="e-${r.e}${cur?(r.id===cur?' act':' fluix'):''}"><title>${esc(r.nom)}, ${esc(anysR(r))}</title>${xs?`<line class="seg" x1="${x0}" x2="${xs}" y1="${y+22}" y2="${y+22}"/><line class="obert" x1="${xs+8}" x2="${x1-10}" y1="${y+22}" y2="${y+22}"/><path class="fl" d="M${x1-12} ${y+17}l7 5-7 5"/>`:pt?`<circle cx="${x0+2}" cy="${y+22}" r="5"/>`:`<line class="${ex?'':'seg'}" x1="${x0}" x2="${x1}" y1="${y+22}" y2="${y+22}"/>`}<text x="${dreta?x1:x0}" y="${y+12}"${dreta?' text-anchor="end"':''}>${esc(curt(r))}</text></a>`}).join('')}
    </svg>`;
  }

  /* Zones de les tradicions, posades a mà (Albert, 27/12) quan les dades no en porten: on s'ha cantat. Una sola zona per tradició,
     retallada a la línia de costa. x: contorn; o: llocs solts afegits ([lat, lon, radi en graus]).
     Gregorià: l'Europa llatina. Sibil·la: els Països Catalans (es canta a Mallorca i a l'Alguer, UNESCO 2010). */
  const ZONA_MA={sibilla:{et:[38.55,6.4],o:[[40.56,8.32,.45]],
      x:[[42.9,2.9],[42.4,3.6],[40.4,4.9],[38.3,1.1],[37.9,-0.8],[38.6,-1.1],[40.2,-0.7],[41.0,0.1],[42.85,0.6],[42.7,1.8]]},
    /* Tradicions noves (27/12): Elx (Wikidata); la resta, on es canta o es cantava: hispànic, la península Ibèrica; ambrosià, Milà;
       beneventà, Benevent i Montecassino; romà antic, Roma; cant a tenore, el centre de Sardenya; paghjella, Còrsega; goigs, els Països Catalans. */
    'misteri-elx':{et:[37.7,-0.4],o:[[38.27,-0.7,.35]]},
    'cant-hispanic':{et:[40.0,-4.4],x:[[43.6,-9.4],[43.7,-1.6],[42.6,3.3],[40.6,0.8],[37.4,-1.2],[36.0,-5.8],[37.0,-9.2]]},
    'cant-ambrosia':{et:[46.4,9.2],o:[[45.46,9.19,.9]]},
    'cant-beneventa':{et:[40.4,15.9],o:[[41.13,14.78,.8],[41.49,13.81,.5]]},
    'cant-roma-antic':{et:[42.7,11.6],o:[[41.9,12.5,.55]]},
    'cant-a-tenore':{et:[39.0,9.3],o:[[40.2,9.15,.6]]},
    paghjella:{et:[43.2,9.3],o:[[42.2,9.1,.45]]},
    goigs:{et:[41.5,1.6],x:[[42.9,2.9],[42.4,3.6],[40.4,4.9],[38.3,1.1],[37.9,-0.8],[38.6,-1.1],[40.2,-0.7],[41.0,0.1],[42.85,0.6],[42.7,1.8]]},
    gregoria:{et:[51.4,14.6],
      x:[[36.6,-9.5],[43.9,-9.6],[48.7,-5.4],[51.6,-10.6],[56.3,-7.5],[56.3,10.5],[56.3,20.6],[46,20.6],[44.6,15.2],[40.6,19.2],[37.5,16.6],[36.5,14.6],[37.6,11.6],[38.6,8.2],[36.6,2.5],[35.8,-5.6]]}};
  const ZCOL=['#b23a24','#1f5f9a','#3d7a3a','#7a4f8a','#8a6a1f'],zcol=(r,i)=>({gregoria:'#b23a24',sibilla:'#1f5f9a','misteri-elx':'#0f7a7a','cant-hispanic':'#a0701a','cant-ambrosia':'#2f7a3a','cant-beneventa':'#7a4f8a','cant-roma-antic':'#8a4a2a','cant-a-tenore':'#5f7020',paghjella:'#b0457a',goigs:'#2a3f8a'})[r.id]||ZCOL[i%ZCOL.length];
  const zona=r=>r.zona?.length?{o:r.zona.map(([a,b])=>[a,b,.6])}:ZONA_MA[r.id];
  /* Un sol mapa: zones de les tradicions a sota (retallades a la costa) i punts d'origen dels manuscrits a sobre.
     Punt ple: lloc d'origen; punt buit: regió aproximada o lloc on es conserva. */
  function mapa(R,cur){
    if(typeof EUROPA==='undefined')return '';
    const tot=R.map(x=>x.r||x),P=tot.filter(r=>!trad(r)&&r.coord?.length===2),Z=tot.filter(r=>trad(r)&&zona(r)&&(!cur||r.id===cur));if(!P.length&&!Z.length)return '';
    const xy=(a,b)=>EUROPA.xy(a,b).map(v=>+v.toFixed(1)),km=EUROPA.w/31; // ~1° de longitud en unitats del mapa
    const G={};for(const r of P){const k=r.coord.join();(G[k]??=[]).push(r)}
    const pts=Object.values(G).map(rs=>{const r=rs.find(x=>x.id===cur)||rs[0],[x,y]=xy(r.coord[0],r.coord[1]);return {r,rs,x,y}}).filter(p=>p.x>=0&&p.x<=EUROPA.w&&p.y>=0&&p.y<=EUROPA.h);
    const cls=r=>cur?(r.id===cur?' act':' fluix'):'';
    const corba=Q=>{const p=Q.map(([a,b])=>xy(a,b)),n=p.length,m=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];let d=`M${m(p[n-1],p[0])}`;for(let k=0;k<n;k++)d+=`Q${p[k]} ${m(p[k],p[(k+1)%n])}`;return d+'Z'};
    const zones=Z.map((r,i)=>{const z=zona(r),[ex,ey]=xy(...(z.et||z.o[0]));
      return `<g class="tr${cls(r)}" data-ids="${r.id}" style="--z:${zcol(r,i)}"><a href="#/recull/${r.id}"><title>${esc(r.nom)}</title><g clip-path="url(#rc-cl)">${z.x?`<path class="ex" fill="url(#rc-ratlla-${r.id})" d="${corba(z.x)}"/>`:''}${(z.o||[]).map(([a,b,rr])=>{const[x,y]=xy(a,b);return `<circle class="ex" fill="url(#rc-ratlla-${r.id})" cx="${x}" cy="${y}" r="${(rr*km).toFixed(0)}"/>`}).join('')}</g><text class="tz" x="${ex}" y="${ey}" text-anchor="middle">${esc(curt(r))}</text></a></g>`}).join('');
    /* Etiquetes sense trepitjar-se: a la dreta o a l'esquerra, centrades, a dalt o a baix; si no hi caben, només es veuen en passar-hi */
    const LH=32,CW=14.6,ocup=pts.map(p=>[p.x-9,p.y-9,p.x+9,p.y+9]),xoca=b=>b[0]<0||b[2]>EUROPA.w||b[1]<0||b[3]>EUROPA.h||ocup.some(o=>b[0]<o[2]&&b[2]>o[0]&&b[1]<o[3]&&b[3]>o[1]);
    const ord=[...pts].sort((a,b)=>(b.r.id===cur)-(a.r.id===cur)||b.rs.length-a.rs.length||a.y-b.y);
    for(const p of ord){const w=Math.max(...p.rs.map(q=>curt(q).length))*CW,h=p.rs.length*LH;let tria=null;
      for(const dy of [-h/2,-h+8,-8]){for(const dr of [false,true]){const x0=dr?p.x-13-w:p.x+13,b=[x0,p.y+dy,x0+w,p.y+dy+h];if(!xoca(b)){tria={dr,dy};break}}if(tria)break}
      if(!tria&&p.r.id===cur)tria={dr:p.x+w+24>EUROPA.w,dy:-h/2};
      p.et=tria;if(tria){const x0=tria.dr?p.x-13-w:p.x+13;ocup.push([x0,p.y+tria.dy,x0+w,p.y+tria.dy+h])}}
    const punts=pts.sort((a,b)=>(a.r.id===cur)-(b.r.id===cur)).map(({r,rs,x,y,et})=>{const dr=et?et.dr:x+200>EUROPA.w,dy=et?et.dy:-rs.length*LH/2,tx=dr?x-13:x+13,y0=y+dy+LH-8;
      return `<g data-ids="${rs.map(q=>q.id).join(' ')}" class="pt e-${r.e}${cls(r)}${et?'':' sl'}"><circle cx="${x}" cy="${y}" r="${r.id===cur?9:6.5}"${r.coord_reg||r.coord_on?' class="aprox"':''}><title>${rs.map(q=>esc(q.nom)).join(', ')}</title></circle><text x="${tx}" y="${y0}"${dr?' text-anchor="end"':''}>${rs.map((q,i)=>`<a href="#/recull/${q.id}"><title>${esc(q.nom)}${q.coord_reg?' ('+t('regió aproximada')+')':q.coord_on?' ('+t('lloc on es conserva')+')':''}</title><tspan x="${tx}"${i?` dy="${LH}"`:''}${q.id===cur?' class="act"':''}>${esc(curt(q))}</tspan></a>`).join('')}</text></g>`}).join('');
    const llegenda=cur?'':`<div class="rc-ll">${P.length?`<div><b>${t('Manuscrits')}</b><span><i class="lp"></i>${t("lloc d'origen")}</span><span><i class="lp b"></i>${t('regió aproximada o lloc on es conserva')}</span></div>`:''}${Z.length?`<div><b>${t('On es canta o es cantava')}</b>${Z.map((r,i)=>{const z=zona(r),c=zcol(r,i);return `<button type="button" class="rc-llt" data-tr="${r.id}" aria-pressed="false" style="--z:${c}"><i class="lz${i%2?' inv':''}"></i>${esc(curt(r))}</button>`}).join('')}</div>`:''}</div>`;
    return `<svg class="rc-mapa" viewBox="0 0 ${EUROPA.w} ${EUROPA.h}" role="img" aria-label="${t('Mapa dels reculls i les tradicions')}"><defs><clipPath id="rc-cl"><path d="${EUROPA.d}"/></clipPath>${Z.map((r,i)=>`<pattern id="rc-ratlla-${r.id}" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(${i%2?-45:45})"><line x1="0" y1="0" x2="0" y2="9" stroke="${zcol(r,i)}" stroke-width="2.4" opacity=".55"/></pattern>`).join('')}</defs><path class="rc-terra" d="${EUROPA.d}"/>${zones}${punts}</svg>${llegenda}`;
  }

  const segle=r=>{const p=periode(r);return p?Math.floor(p[0]/100)+1:0};
  const grups=R=>{const g={};for(const x of R.slice().sort((a,b)=>(periode(a.r)?.[0]??9e3)-(periode(b.r)?.[0]??9e3))){(g[segle(x.r)]??=[]).push(x)}return Object.entries(g).map(([s,G])=>[+s,G]).sort((a,b)=>(a[0]||99)-(b[0]||99))};
  /* Filtres per segle i territori: exclusius dins cada grup, acumulables entre grups. Amaguen targetes i atenuen la cronologia i el mapa. */
  /* Què hi ha a cada recull, per al filtre de contingut (assignat a mà, 27/12, a partir del que diu la Viquipèdia de cada manuscrit) */
  const TIPUS=[['liturgic','Cant litúrgic'],['polifonia','Polifonia vocal'],['cancons','Cançons'],['danses','Danses'],['teclat','Teclat']];
  const CONT={gregoria:['liturgic'],sibilla:['liturgic'],calixtinus:['liturgic','polifonia'],'carmina-burana':['cancons'],cortona:['cancons'],
    montpeller:['polifonia'],bamberg:['polifonia'],'las-huelgas':['liturgic','polifonia'],fauvel:['polifonia','cancons'],robertsbridge:['teclat','danses'],
    chantilly:['polifonia','cancons'],'llibre-vermell':['cancons','danses'],faenza:['teclat'],'old-hall':['polifonia','liturgic'],
    'cancionero-palacio':['cancons','polifonia'],specialnik:['polifonia','liturgic'],'cancionero-medinaceli':['cancons','polifonia']};
  const cont=r=>r.cont||CONT[r.id]||[];
  const FR={s:'',t:'',c:''};
  const filtresH=R=>{const S=[...new Set(R.map(x=>segle(x.r)).filter(Boolean))].sort((a,b)=>a-b),T=[...new Set(R.map(x=>x.r.t).filter(x=>x!=null&&D.territoris?.[x]))].sort((a,b)=>t(D.territoris[a]).localeCompare(t(D.territoris[b]),'ca'));
    const g=(k,nom,vs,et)=>`<div class="rc-f" role="group" aria-label="${nom}"><span>${nom}</span><button class="xip" data-k="${k}" data-v="" aria-pressed="${FR[k]===''}">${t('Tots')}</button>${vs.map(v=>`<button class="xip" data-k="${k}" data-v="${v}" aria-pressed="${String(FR[k])===String(v)}">${esc(et(v))}</button>`).join('')}</div>`;
    const C=TIPUS.filter(([k])=>R.some(x=>cont(x.r).includes(k))).map(([k])=>k),NC=Object.fromEntries(TIPUS);
    return `<div class="rc-filtres">${g('c',t('Contingut'),C,v=>t(NC[v]))}${g('s',t('Segle'),S,v=>romà(v))}${g('t',t('Territori'),T,v=>t(D.territoris[v]))}</div>`};
  function filtra(R){
    const ok=new Set(R.filter(({r})=>(!FR.s||segle(r)===+FR.s)&&(FR.t===''||r.t===+FR.t)&&(!FR.c||cont(r).includes(FR.c))).map(x=>x.r.id)),tot=!FR.s&&FR.t===''&&!FR.c;
    main.querySelectorAll('.rc-llista li[data-id]').forEach(li=>li.hidden=!ok.has(li.dataset.id));
    main.querySelectorAll('.rc-llista').forEach(ol=>{const h=ol.previousElementSibling;if(h?.classList.contains('rc-h'))h.hidden=ol.hidden=![...ol.children].some(li=>!li.hidden)});
    main.querySelectorAll('.rc-crono a[data-id]').forEach(a=>a.classList.toggle('fluix',!tot&&!ok.has(a.dataset.id)));
    main.querySelectorAll('.rc-mapa g[data-ids]').forEach(g=>g.classList.toggle('fluix',!tot&&!g.dataset.ids.split(' ').some(i=>ok.has(i))));
    main.querySelector('.rc-filtres')?.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;FR[b.dataset.k]=b.dataset.v;
      main.querySelectorAll(`.rc-filtres button[data-k="${b.dataset.k}"]`).forEach(x=>x.setAttribute('aria-pressed',x===b));filtra(R)},{once:true});
  }
  /* Mapa interactiu: en repòs les zones de tradició són grises i sense nom; en passar per una tradició (targeta, cronologia,
     llegenda o la mateixa zona) se'n destaca la zona. Un clic a la llegenda la deixa fixada. */
  function enfoc(){
    const M=main.querySelector('.rc-mapa');if(!M||!M.querySelector('.tr'))return;let fix='';
    const posa=id=>{M.classList.toggle('enfoc',!!id);M.querySelectorAll('.tr').forEach(g=>g.classList.toggle('on',g.dataset.ids===id))};
    const id=e=>{const el=e.target.closest('[data-tr],.rc-llista li[data-id],.rc-crono a[data-id],.rc-mapa .tr');if(!el)return null;const v=el.dataset.tr||el.dataset.id||el.dataset.ids;return M.querySelector(`.tr[data-ids="${v}"]`)?v:null};
    main.addEventListener('mouseover',e=>{const v=id(e);posa(v||fix)});
    main.addEventListener('focusin',e=>{const v=id(e);if(v)posa(v)});
    main.addEventListener('click',e=>{const b=e.target.closest('.rc-llt');if(!b)return;fix=fix===b.dataset.tr?'':b.dataset.tr;
      main.querySelectorAll('.rc-llt').forEach(x=>x.setAttribute('aria-pressed',x.dataset.tr===fix));posa(fix)});
  }
  /* Discos: versions del recull agrupades pels mateixos intèrprets, any i segell; en l'ordre del manuscrit. Només els que tenen 2 peces o més. */
  const clauD=g=>g.interp.map(x=>x.id).sort().join('+')+'|'+(g.any||'')+'|'+(g.segell||'');
  function discos(O){const M=new Map();for(const o of O){const vist=new Set();for(const g of o.grav){const k=clauD(g);if(!g.interp.length||vist.has(k))continue;vist.add(k);if(!M.has(k))M.set(k,{k,g:[]});M.get(k).g.push(g)}}
    return [...M.values()].filter(d=>d.g.length>1).sort((a,b)=>b.g.length-a.g.length||(a.g[0].any||0)-(b.g[0].any||0))}
  HUBS.reculls=()=>{
    const R=(D.reculls||[]).map(r=>({r,O:obresR(r.id)})).filter(x=>x.O.length);
    if(!R.length)return noHiEs();
    const m=mapa(R);
    main.innerHTML=`<div class="rc"><div class="rc-dalt${m?'':' sol'}"><div><h1>${t('Reculls i tradicions')} <span>${R.length}</span></h1>
    <p class="dades">${milP(R.reduce((t,x)=>t+x.O.length,0))} ${t('peces anònimes')}</p>
    ${queH()}
    ${filtresH(R)}
    <div class="ep-acc rc-acc">${comp('anonim')?radioC(comp('anonim'),true):''}</div></div>${m?`<div class="rc-mapa-c">${m}</div>`:''}</div>
    <section class="rc-vis">${crono(R)}</section>
    <div class="rc-cos sol"><div>${[[t('Reculls'),grups(R.filter(x=>!trad(x.r)))],[t('Tradicions'),grups(R.filter(x=>trad(x.r)))]].filter(([,g])=>g.length).map(([h,g],i)=>`<h2 class="rc-h">${h}</h2><ol class="rc-llista">${g.flatMap(x=>x[1]).map(({r,O})=>`<li data-id="${r.id}" class="${ep(r)?'e-'+r.e:''}"><a href="#/recull/${r.id}">${r.img?`<img src="img/r/${r.id}.jpg" alt="" loading="lazy" onerror="this.remove()">`:''}<span class="rc-t">${esc(r.nom)}</span><span class="rc-n">${[r.sig,anysR(r)].filter(Boolean).map(esc).join(' · ')}</span><span class="rc-n">${nO(O.length)} · ${nS(O.filter(o=>o.grav.length).length)}</span></a></li>`).join('')}</ol>`).join('')}</div></div></div>`;
    filtra(R);enfoc();
    return t('Reculls i tradicions');
  };

  HUBS.recull=id=>{
    const r=recull(id); if(!r)return noHiEs();
    const O=ordre(obresR(id)), S=O.filter(o=>o.sencer&&o.grav.length), resta=O.filter(o=>!o.sencer), e=ep(r), F=formes(resta), h=location.hash;
    const fila=o=>`<li${o.forma?` data-f="${esc(o.forma)}"`:''}>${tocaO(o)}<div>${o.n?`<span class="rc-num">${esc(o.n)}</span> `:''}<a href="#/obra/${o.id}">${esc(o.titol)}</a>${[o.forma&&esc(t(o.forma)),o.foli&&esc('f. '+o.foli.replace(/\s*verso/g,'v').replace(/\s*recto/g,'r').replace(/\s*-\s*/g,'–')),o.atr&&t('Atribuïda a {0}',esc(o.atr)),o.conc?.length&&t('També a: {0}',o.conc.map(x=>recull(x)?`<a href="#/recull/${x}">${esc(curt(recull(x)))}</a>`:esc(x)).join(', '))].filter(Boolean).map(x=>`<small>${x}</small>`).join('')}</div><span>${vers(o)}</span></li>`;
    const f=[[t('Sigla'),r.sig&&esc(r.sig)],[t('Data'),anysR(r)],[t('Es conserva a'),llista(r.on)],[t('Signatura'),r.sig_arx&&esc(r.sig_arx)],[t('Origen'),llista(r.orig)],[t('Llengües'),llista(r.llengua)]].filter(x=>x[1]);
    const a=article(r),en=[r.dig&&fora(r.dig,t('Manuscrit digitalitzat')),r.diamm&&fora('https://www.diamm.ac.uk/sources/'+encodeURIComponent(r.diamm)+'/','DIAMM'),a&&fora(a[0],a[1]),r.wd&&fora('https://www.wikidata.org/wiki/'+r.wd,'Wikidata')].filter(Boolean);
    const Rt=D.reculls||[], m=mapa(Rt,id), DS=discos(O);
    main.innerHTML=`<div class="ep rc-p${e?' e-'+e.id:''}"><p class="ep-sup"><a href="#/reculls">${t('Reculls i tradicions')}</a> · <a href="#/compositor/anonim">${t('Anònim')}</a></p><h1>${esc(r.nom)}</h1>
    <div class="rc-cap"><figure class="rc-img" id="rc-img" hidden></figure><div><div class="prosa" id="rc-wiki"></div>
    <dl class="rc-fitxa">${f.map(([k,v])=>`<dt>${k}</dt><dd>${v}</dd>`).join('')}${en.length?`<dt>${t('Més informació')}</dt><dd>${en.join(' · ')}</dd>`:''}</dl>${m&&(r.coord||(trad(r)&&zona(r)))?`<div class="rc-mapa-c petit">${m}</div>`:''}</div></div>
    <section class="rc-vis">${crono(Rt,id)}</section>
    <p class="dades">${nO(O.length)} · ${nS(O.filter(o=>o.grav.length).length)}</p>
    <div class="ep-acc">${nRadio(O)>=2?`<button class="r-comp gran" data-rr="${r.id}" data-rn="${esc(r.nom)}">${play}<span>${t(trad(r)?'Ràdio de la tradició':'Ràdio del recull')}</span></button>`:''}<a href="#/explorador/c=anonim${r.e?'&e='+r.e:''}">${t("Obre'l a l'Explorador")}</a></div>
    ${S.map(o=>`<section class="rc-sencer"><p class="rc-et">${t(trad(r)?'Tota la tradició':'El recull sencer')}</p><div class="rc-sc">${tocaO(o)}<div><a href="#/obra/${o.id}">${esc(o.titol)}</a><small>${vers(o)}</small></div></div></section>`).join('')}
    ${DS.length?`<section class="rc-discos"><h2>${t('Discos')} <span>${DS.length}</span></h2><ol class="rc-dl">${DS.map((d,i)=>`<li${i>=6?' hidden':''}><button class="rc-dp" data-disc="${i}" aria-label="${t('Escolta el disc')}">${play}</button><div><b>${esc(d.g[0].interp.map(x=>x.nom).join(', '))}</b><small>${[d.g[0].any,d.g[0].segell].filter(Boolean).map(esc).join(' · ')}</small><small>${t('{0} de {1} peces',d.g.length,O.length)}</small></div></li>`).join('')}</ol>${DS.length>6?`<button class="rc-mes xip" type="button">${t('Mostra tots els discos')}</button>`:''}</section>`:''}
    ${resta.length?`<section><h2>${t('Peces')} <span>${resta.length}</span></h2>${F.length>1?`<div class="rc-formes" role="group" aria-label="${t('Forma')}"><button class="xip" aria-pressed="true" data-f="">${t('Totes')}</button>${F.map(([f,n])=>`<button class="xip" aria-pressed="false" data-f="${esc(f)}">${esc(t(f))} <small>${n}</small></button>`).join('')}</div>`:''}<ol class="rc-obres">${resta.map(fila).join('')}</ol></section>`:''}</div>`;
    histS('r',r.id,main.querySelector('.rc-p'));
    main.querySelector('.rc-mes')?.addEventListener('click',e=>{main.querySelectorAll('.rc-dl li').forEach(li=>li.hidden=false);e.target.remove()});
    main.querySelector('.rc-dl')?.addEventListener('click',async e=>{const b=e.target.closest('[data-disc]');if(!b)return;const d=DS[+b.dataset.disc];
      const cs=[...new Set(d.g.map(g=>g.o.c))];if(cs.some(c=>!detallFet(c))){b.setAttribute('aria-busy','true');try{await Promise.all(cs.map(c=>detall(c)))}catch{b.removeAttribute('aria-busy');return}b.removeAttribute('aria-busy')}
      const L=d.g.map(g0=>{const o=D.obres.find(x=>x.id===g0.o.id);return o?.grav.find(g=>clauD(g)===d.k)}).filter(g=>g?.pistes.length);window.tocaLlista(L)});
    main.querySelector('.rc-formes')?.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
      main.querySelectorAll('.rc-formes button').forEach(x=>x.setAttribute('aria-pressed',x===b));
      main.querySelectorAll('.rc-obres li').forEach(li=>li.hidden=!!b.dataset.f&&li.dataset.f!==b.dataset.f)});
    /* Text de la Viquipèdia (primera frase destacada i la resta a «Llegeix-ne més») i imatge amb crèdit */
    informaX(`info-r/${id}.json`).then(x=>{if(location.hash!==h)return;const w=llengua(x);
      if(w){const [a,rr]=entrada(w);$('#rc-wiki').innerHTML=(a?`<p class="rc-ent">${entradaH(w)}</p>`:'')+viqui(rr)}
      if(x?.f){const g=$('#rc-img');g.innerHTML=`<img src="img/r/${id}.jpg" alt="${esc(r.nom)}"><figcaption class="font">${creditH(x.f)}</figcaption>`;g.hidden=false}});
    return r.nom;
  };
})();
