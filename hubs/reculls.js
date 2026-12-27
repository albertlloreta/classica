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
  const nO=n=>n===1?t('1 obra'):milP(n)+' '+t('obres'), nS=n=>milP(n)+' '+(n===1?t('escoltable'):t('escoltables'));
  const vers=o=>o.grav.length?versions(o.grav.length):'<i class="sv">'+t('sense versió')+'</i>';
  const llista=l=>(l||[]).filter(Boolean).map(x=>esc(t(x))).join(', ');
  /* Nom curt per a la cronologia i el mapa: el nom sense «Còdex de», «Codex», «Manuscript» ni el parèntesi */
  const curt=r=>r.nom.replace(/\s*\([^)]*\)/g,'').replace(/^(Còdex|Codex)\s+(de\s+|d')?/i,'').replace(/\s+(Codex|Manuscript)$/i,'').replace(/^Llibre Vermell de Montserrat$/,'Llibre Vermell').trim();
  /* Què és un recull: primera frase dels articles de la Viquipèdia (a /en/, de la Wikipedia) */
  const QUE=LANG==='en'?[['Music manuscripts are handwritten sources of music.','https://en.wikipedia.org/wiki/Music_manuscript','Music manuscript'],['A chansonnier is a manuscript or printed book which contains a collection of chansons, or polyphonic and monophonic settings of songs.','https://en.wikipedia.org/wiki/Chansonnier','Chansonnier']]
    :[["Un còdex és un llibre antic escrit a mà durant l'edat mitjana.",'https://ca.wikipedia.org/wiki/C%C3%B2dex','Còdex'],["Un cançoner és una col·lecció de cançons o poesies d'un o de diversos autors, que pot incloure la partitura de cada cançó.",'https://ca.wikipedia.org/wiki/Can%C3%A7oner','Cançoner']];
  const queH=()=>`<div class="rc-que"><p>${QUE.map(([x])=>esc(x)).join(' ')}</p><p class="font">${t('Text de la {0}{1}, {2}',t('Viquipèdia'),' ('+QUE.map(([,u,n])=>fora(u,esc(n))).join(', ')+')',fora('https://creativecommons.org/licenses/by-sa/4.0/','CC BY-SA'))}</p></div>`;
  const article=r=>LANG==='en'?(r.wp&&['https://en.wikipedia.org/wiki/'+encodeURIComponent(r.wp.replace(/ /g,'_')),'Wikipedia']):(r.vq&&['https://ca.wikipedia.org/wiki/'+encodeURIComponent(r.vq.replace(/ /g,'_')),t('Viquipèdia')]);
  const formes=O=>{const n={};O.forEach(o=>{if(o.forma)n[o.forma]=(n[o.forma]||0)+1});return Object.entries(n).filter(x=>x[1]>1).sort((a,b)=>b[1]-a[1])};

  /* Període d'un recull: els anys, si n'hi ha; si no, el segle sencer */
  const periode=r=>r.anys?.[0]?[r.anys[0],Math.max(r.anys[1]||r.anys[0],r.anys[0])]:r.segle?[(r.segle-1)*100,r.segle*100]:null;
  const A0=800,A1=1600;

  /* Cronologia: una barra per recull sobre l'eix 800–1600, en carrils perquè no es trepitgin les etiquetes */
  function crono(R,cur){
    /* Franges de segle alternes, eix a dalt; punt per a les dates d'any, traç suau quan només se sap el segle */
    const W=1000,LH=34,TOP=34,x=a=>(Math.min(A1,Math.max(A0,a))-A0)/(A1-A0)*W,fi=[],L=[],amp=r=>curt(r).length*7.4+16;
    for(const r of R.map(x=>x.r||x).filter(periode).sort((a,b)=>periode(a)[0]-periode(b)[0]||periode(a)[1]-periode(b)[1])){
      const [a,b0]=periode(r),b=trad(r)?A1:b0,x0=x(a)+3,x1=Math.max(x(b)-3,x0+2),dreta=x0+amp(r)>W,ini=dreta?x1-amp(r):x0,fin=Math.max(x1,ini+amp(r));
      let k=fi.findIndex(f=>f<=ini);if(k<0){k=fi.length;fi.push(0)}fi[k]=fin+6;L.push({r,x0,x1,k,dreta,xs:trad(r)?x(b0)-3:0});
    }
    const H=TOP+fi.length*LH+6,seg=[];for(let a=A0;a<A1;a+=100)seg.push(a);
    return `<svg class="rc-crono" viewBox="0 0 ${W} ${H}" role="img" aria-label="${t('Cronologia dels reculls')}">
      ${seg.map((a,i)=>`${i%2?'':`<rect class="rc-banda" x="${x(a)}" y="0" width="${x(a+100)-x(a)}" height="${H}"/>`}<text class="rc-ax" x="${x(a+50)}" y="20">${t('segle {0}',romà(a/100+1))}</text>`).join('')}
      ${L.map(({r,x0,x1,k,dreta,xs})=>{const y=TOP+k*LH,ex=r.anys?.[0],pt=ex&&x1-x0<8;
        return `<a href="#/recull/${r.id}" class="e-${r.e}${cur?(r.id===cur?' act':' fluix'):''}"><title>${esc(r.nom)}, ${esc(anysR(r))}</title>${xs?`<line class="seg" x1="${x0}" x2="${xs}" y1="${y+22}" y2="${y+22}"/><line class="obert" x1="${xs+8}" x2="${x1-10}" y1="${y+22}" y2="${y+22}"/><path class="fl" d="M${x1-12} ${y+17}l7 5-7 5"/>`:pt?`<circle cx="${x0+2}" cy="${y+22}" r="5"/>`:`<line class="${ex?'':'seg'}" x1="${x0}" x2="${x1}" y1="${y+22}" y2="${y+22}"/>`}<text x="${dreta?x1:x0}" y="${y+12}"${dreta?' text-anchor="end"':''}>${esc(curt(r))}</text></a>`}).join('')}
    </svg>`;
  }

  /* Mapa: lloc d'origen (coord); si és una regió o la institució, el punt va buit */
  function mapa(R,cur){
    if(typeof EUROPA==='undefined')return '';
    const P=R.map(x=>x.r||x).filter(r=>!trad(r)&&r.coord?.length===2);if(!P.length)return '';
    const G={};for(const r of P){const k=r.coord.join();(G[k]??=[]).push(r)}
    const pts=Object.values(G).map(rs=>{const r=rs.find(x=>x.id===cur)||rs[0],[x,y]=EUROPA.xy(r.coord[0],r.coord[1]);return {r,rs,x,y}}).filter(p=>p.x>=0&&p.x<=EUROPA.w&&p.y>=0&&p.y<=EUROPA.h);
    return `<svg class="rc-mapa" viewBox="0 0 ${EUROPA.w} ${EUROPA.h}" role="img" aria-label="${t('Mapa dels reculls')}"><path class="rc-terra" d="${EUROPA.d}"/>
      ${pts.sort((a,b)=>(a.r.id===cur)-(b.r.id===cur)).map(({r,rs,x,y})=>`<g class="e-${r.e}${cur?(r.id===cur?' act':' fluix'):''}"><circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${r.id===cur?11:8}"${r.coord_reg||r.coord_on?' class="aprox"':''}/>${(()=>{const dr=x+Math.max(...rs.map(q=>curt(q).length))*18+20>EUROPA.w,tx=(dr?x-14:x+14).toFixed(0),y0=y+7-(rs.length-1)*19;return `<text x="${tx}" y="${y0.toFixed(0)}"${dr?' text-anchor="end"':''}>${rs.map((q,i)=>`<a href="#/recull/${q.id}"><title>${esc(q.nom)}${q.coord_reg?' ('+t('regió aproximada')+')':q.coord_on?' ('+t('lloc on es conserva')+')':''}</title><tspan x="${tx}"${i?' dy="38"':''}${q.id===cur?' class="act"':''}>${esc(curt(q))}</tspan></a>`).join('')}</text>`})()}</g>`).join('')}
    </svg>`;
  }

  const segle=r=>{const p=periode(r);return p?Math.floor(p[0]/100)+1:0};
  const grups=R=>{const g={};for(const x of R.slice().sort((a,b)=>(periode(a.r)?.[0]??9e3)-(periode(b.r)?.[0]??9e3))){(g[segle(x.r)]??=[]).push(x)}return Object.entries(g).map(([s,G])=>[+s,G]).sort((a,b)=>(a[0]||99)-(b[0]||99))};
  HUBS.reculls=()=>{
    const R=(D.reculls||[]).map(r=>({r,O:obresR(r.id)})).filter(x=>x.O.length);
    if(!R.length)return noHiEs();
    const m=mapa(R);
    main.innerHTML=`<div class="rc"><h1>${t('Reculls i tradicions')} <span>${R.length}</span></h1>
    <p class="dades">${milP(R.reduce((t,x)=>t+x.O.length,0))} ${t('obres anònimes')}</p>
    ${queH()}
    <section class="rc-vis">${crono(R)}</section>
    <div class="rc-cos${m?'':' sol'}">${m?`<div class="rc-mapa-c">${m}</div>`:''}<div>${[[t('Reculls'),grups(R.filter(x=>!trad(x.r)))],[t('Tradicions'),grups(R.filter(x=>trad(x.r)))]].filter(([,g])=>g.length).map(([h,g])=>`<h2 class="rc-h">${h}</h2><ol class="rc-llista">${g.flatMap(x=>x[1]).map(({r,O})=>`<li class="${ep(r)?'e-'+r.e:''}"><a href="#/recull/${r.id}">${r.img?`<img src="img/r/${r.id}.jpg" alt="" loading="lazy" onerror="this.remove()">`:''}<span class="rc-t">${esc(r.nom)}</span><span class="rc-n">${[r.sig,anysR(r)].filter(Boolean).map(esc).join(' · ')}</span><span class="rc-n">${nO(O.length)} · ${nS(O.filter(o=>o.grav.length).length)}</span></a></li>`).join('')}</ol>`).join('')}</div></div></div>`;
    return t('Reculls i tradicions');
  };

  HUBS.recull=id=>{
    const r=recull(id); if(!r)return noHiEs();
    const O=ordre(obresR(id)), S=O.filter(o=>o.sencer&&o.grav.length), resta=O.filter(o=>!o.sencer), e=ep(r), F=formes(resta), h=location.hash;
    const fila=o=>`<li${o.forma?` data-f="${esc(o.forma)}"`:''}>${tocaO(o)}<div>${o.n?`<span class="rc-num">${esc(o.n)}</span> `:''}<a href="#/obra/${o.id}">${esc(o.titol)}</a>${[o.forma&&esc(t(o.forma)),o.foli&&esc('f. '+o.foli.replace(/\s*verso/g,'v').replace(/\s*recto/g,'r').replace(/\s*-\s*/g,'–')),o.atr&&t('Atribuïda a {0}',esc(o.atr)),o.conc?.length&&t('També a: {0}',o.conc.map(x=>recull(x)?`<a href="#/recull/${x}">${esc(curt(recull(x)))}</a>`:esc(x)).join(', '))].filter(Boolean).map(x=>`<small>${x}</small>`).join('')}</div><span>${vers(o)}</span></li>`;
    const f=[[t('Sigla'),r.sig&&esc(r.sig)],[t('Data'),anysR(r)],[t('Es conserva a'),llista(r.on)],[t('Signatura'),r.sig_arx&&esc(r.sig_arx)],[t('Origen'),llista(r.orig)],[t('Llengües'),llista(r.llengua)]].filter(x=>x[1]);
    const a=article(r),en=[r.dig&&fora(r.dig,t('Manuscrit digitalitzat')),r.diamm&&fora('https://www.diamm.ac.uk/sources/'+encodeURIComponent(r.diamm)+'/','DIAMM'),a&&fora(a[0],a[1]),r.wd&&fora('https://www.wikidata.org/wiki/'+r.wd,'Wikidata')].filter(Boolean);
    const Rt=D.reculls||[], m=mapa(Rt,id);
    main.innerHTML=`<div class="ep rc-p${e?' e-'+e.id:''}"><p class="ep-sup"><a href="#/reculls">${t('Reculls i tradicions')}</a> · <a href="#/compositor/anonim">${t('Anònim')}</a></p><h1>${esc(r.nom)}</h1>
    <div class="rc-cap"><figure class="rc-img" id="rc-img" hidden></figure><div><div class="prosa" id="rc-wiki"></div>
    <dl class="rc-fitxa">${f.map(([k,v])=>`<dt>${k}</dt><dd>${v}</dd>`).join('')}${en.length?`<dt>${t('Més informació')}</dt><dd>${en.join(' · ')}</dd>`:''}</dl>${m&&r.coord?`<div class="rc-mapa-c petit">${m}</div>`:''}</div></div>
    <section class="rc-vis">${crono(Rt,id)}</section>
    <p class="dades">${nO(O.length)} · ${nS(O.filter(o=>o.grav.length).length)}</p>
    <div class="ep-acc">${nRadio(O)>=2?`<button class="r-comp gran" data-rr="${r.id}" data-rn="${esc(r.nom)}">${play}<span>${t(trad(r)?'Ràdio de la tradició':'Ràdio del recull')}</span></button>`:''}<a href="#/explorador/c=anonim${r.e?'&e='+r.e:''}">${t("Obre'l a l'Explorador")}</a></div>
    ${S.map(o=>`<section class="rc-sencer"><p class="rc-et">${t(trad(r)?'Tota la tradició':'El recull sencer')}</p><div class="rc-sc">${tocaO(o)}<div><a href="#/obra/${o.id}">${esc(o.titol)}</a><small>${vers(o)}</small></div></div></section>`).join('')}
    ${resta.length?`<section><h2>${t('Obres')} <span>${resta.length}</span></h2>${F.length>1?`<div class="rc-formes" role="group" aria-label="${t('Forma')}"><button class="xip" aria-pressed="true" data-f="">${t('Totes')}</button>${F.map(([f,n])=>`<button class="xip" aria-pressed="false" data-f="${esc(f)}">${esc(t(f))} <small>${n}</small></button>`).join('')}</div>`:''}<ol class="rc-obres">${resta.map(fila).join('')}</ol></section>`:''}</div>`;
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
