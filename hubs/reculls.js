/* Reculls (format nou de dades): #/reculls i #/recull/<id>. Obres d'Anònim amb o.recull; D.reculls ve de l'índex.
   Època i territori, del recull. Ràdio: radio/mini.js (data-rr), versions de YouTube del recull a l'atzar. */
(()=>{
  const play='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg>';
  const obresR=id=>D.obres.filter(o=>o.recull?.id===id);
  /* Ordre: l'obra sencera primer, després l'ordre del recull si n'hi ha, i si no, el títol */
  const ordre=l=>l.slice().sort((a,b)=>(b.sencer||0)-(a.sencer||0)||(a.recull_ordre||9e3)-(b.recull_ordre||9e3)||(!a.n-!b.n)||(a.n&&b.n?a.n.localeCompare(b.n,'ca',{numeric:true}):0)||a.titol.localeCompare(b.titol,'ca'));
  const ep=r=>ETAPES.find(e=>e.id===r.e);
  const dadesR=r=>[anysR(r),D.territoris?.[r.t]&&t(D.territoris[r.t]),ep(r)&&t(ep(r).nom)].filter(Boolean);
  const primera=o=>o.grav.find(g=>!g.reed)||o.grav[0];
  const nRadio=O=>O.reduce((n,o)=>n+o.grav.filter(g=>g.font!=='ia').length,0);
  const tocaO=o=>{const g=primera(o);return g?`<button class="toca" data-g="#${g.k}" aria-label="${t('Escolta')} ${esc(o.titol)}, ${esc(principal(g))}">${icona(PLAY)}</button>`:'<span class="rc-sv" aria-hidden="true"></span>'};
  const nO=n=>n===1?t('1 obra'):milP(n)+' '+t('obres'), nS=n=>milP(n)+' '+(n===1?t('escoltable'):t('escoltables'));
  /* Camps de font (Wikidata): sig, tipus, on, orig, llengua, vq/wp, img. El que falta no es mostra. */
  const imgU=(f,w)=>'https://commons.wikimedia.org/wiki/Special:FilePath/'+encodeURIComponent(f.replace(/ /g,'_'))+'?width='+w;
  const imgP=f=>'https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(f.replace(/ /g,'_'));
  const llista=l=>(l||[]).filter(Boolean).map(x=>esc(t(x))).join(', ');
  const article=r=>LANG==='en'?(r.wp&&['https://en.wikipedia.org/wiki/'+encodeURIComponent(r.wp.replace(/ /g,'_')),'Wikipedia']):(r.vq&&['https://ca.wikipedia.org/wiki/'+encodeURIComponent(r.vq.replace(/ /g,'_')),t('Viquipèdia')]);
  const fitxaR=r=>{const f=[[t('Sigla'),r.sig&&esc(r.sig)],[t('Es conserva a'),llista(r.on)],[t('Origen'),llista(r.orig)],[t('Llengües'),llista(r.llengua)]].filter(x=>x[1]);
    const a=article(r),en=[a&&fora(a[0],a[1]),r.wd&&fora('https://www.wikidata.org/wiki/'+r.wd,'Wikidata')].filter(Boolean);
    return f.length||en.length?`<dl class="rc-fitxa">${f.map(([k,v])=>`<dt>${k}</dt><dd>${v}</dd>`).join('')}${en.length?`<dt>${t('Més informació')}</dt><dd>${en.join(' · ')}</dd>`:''}</dl>`:''};
  const imatgeR=r=>r.img?`<figure class="rc-img"><a href="${esc(imgP(r.img))}" target="_blank" rel="noopener"><img src="${esc(imgU(r.img,640))}" alt="${esc(r.nom)}" loading="lazy"></a><figcaption class="font">${t('Imatge: {0}',fora(imgP(r.img),'Wikimedia Commons'))}</figcaption></figure>`:'';
  const formes=O=>{const n={};O.forEach(o=>{if(o.forma)n[o.forma]=(n[o.forma]||0)+1});return Object.entries(n).filter(x=>x[1]>1).sort((a,b)=>b[1]-a[1])};
  const vers=o=>o.grav.length?versions(o.grav.length):'<i class="sv">'+t('sense versió')+'</i>';

  HUBS.reculls=()=>{
    const R=(D.reculls||[]).map(r=>({r,O:obresR(r.id)})).filter(x=>x.O.length);
    if(!R.length)return noHiEs();
    main.innerHTML=`<div class="rc"><h1>${t('Reculls')} <span>${R.length}</span></h1>
    <p class="dades">${milP(R.reduce((t,x)=>t+x.O.length,0))} ${t('obres anònimes')}</p>
    <ol class="rc-llista">${R.map(({r,O})=>`<li class="${ep(r)?'e-'+r.e:''}">${r.img?`<img class="rc-mini" src="${esc(imgU(r.img,160))}" alt="" loading="lazy">`:''}<h2><a href="#/recull/${r.id}">${esc(r.nom)}</a>${r.sig?` <small>${esc(r.sig)}</small>`:''}</h2><p class="rc-d">${dadesR(r).map(esc).join(' · ')}</p><p class="rc-n">${nO(O.length)} · ${nS(O.filter(o=>o.grav.length).length)}</p></li>`).join('')}</ol></div>`;
    return t('Reculls');
  };

  HUBS.recull=id=>{
    const r=recull(id); if(!r)return noHiEs();
    const O=ordre(obresR(id)), S=O.filter(o=>o.sencer&&o.grav.length), resta=O.filter(o=>!o.sencer), e=ep(r);
    const fila=o=>`<li${o.forma?` data-f="${esc(o.forma)}"`:''}>${tocaO(o)}<div>${o.n?`<span class="rc-num">${esc(o.n)}</span> `:''}<a href="#/obra/${o.id}">${esc(o.titol)}</a>${[o.forma&&esc(t(o.forma)),o.atr&&t('Atribuïda a {0}',esc(o.atr)),o.conc?.length&&t('També a: {0}',o.conc.map(x=>recull(x)?`<a href="#/recull/${x}">${esc(recull(x).sig||recull(x).nom)}</a>`:esc(x)).join(', '))].filter(Boolean).map(x=>`<small>${x}</small>`).join('')}</div><span>${vers(o)}</span></li>`;
    const F=formes(resta);
    main.innerHTML=`<div class="ep rc-p${e?' e-'+e.id:''}"><p class="ep-sup"><a href="#/reculls">${t('Reculls')}</a> · <a href="#/compositor/anonim">${t('Anònim')}</a></p><h1>${esc(r.nom)}</h1>
    <p class="dades">${[anysR(r),D.territoris?.[r.t]?`<a href="#/territoris/${r.t}">${esc(t(D.territoris[r.t]))}</a>`:'',e?`<a href="#/etapa/${e.id}">${esc(t(e.nom))}</a>`:''].filter(Boolean).join(' · ')}</p>
    <p class="dades">${nO(O.length)} · ${nS(O.filter(o=>o.grav.length).length)}</p>
    ${r.img||r.sig||r.on?.length||r.orig?.length||r.llengua?.length?`<div class="rc-cap">${imatgeR(r)}${fitxaR(r)}</div>`:''}
    <div class="ep-acc">${nRadio(O)>=2?`<button class="r-comp gran" data-rr="${r.id}" data-rn="${esc(r.nom)}">${play}<span>${t('Ràdio del recull')}</span></button>`:''}<a href="#/explorador/c=anonim${r.e?'&e='+r.e:''}">${t("Obre'l a l'Explorador")}</a></div>
    ${S.map(o=>`<section class="rc-sencer"><p class="rc-et">${t('El recull sencer')}</p><div class="rc-sc">${tocaO(o)}<div><a href="#/obra/${o.id}">${esc(o.titol)}</a><small>${vers(o)}</small></div></div></section>`).join('')}
    ${resta.length?`<section><h2>${t('Obres')} <span>${resta.length}</span></h2>${F.length>1?`<div class="rc-formes" role="group" aria-label="${t('Forma')}"><button class="xip" aria-pressed="true" data-f="">${t('Totes')}</button>${F.map(([f,n])=>`<button class="xip" aria-pressed="false" data-f="${esc(f)}">${esc(t(f))} <small>${n}</small></button>`).join('')}</div>`:''}<ol class="rc-obres">${resta.map(fila).join('')}</ol></section>`:''}</div>`;
    main.querySelector('.rc-formes')?.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
      main.querySelectorAll('.rc-formes button').forEach(x=>x.setAttribute('aria-pressed',x===b));
      main.querySelectorAll('.rc-obres li').forEach(li=>li.hidden=!!b.dataset.f&&li.dataset.f!==b.dataset.f)});
    return r.nom;
  };
})();
