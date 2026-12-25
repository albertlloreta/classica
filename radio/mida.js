/* Ràdio a mida a /radio/: pestanya, adreça i enllaç amb el reproductor de radio.js. La tria, el sorteig i el panell són a mida-nucli.js. */
const Mida=(()=>{
  const M=MidaNucli('');
  const llegeix=()=>M.llegeix(new URLSearchParams(location.hash.slice(1))); // #mida o #mida=1, amb filtres o sense
  const escriu=()=>history.replaceState(null,'','#'+M.cadena());
  const propera=()=>M.propera();
  async function comença(){
    if(!ytLlest){$('#r-avis').textContent=t('El reproductor encara es prepara. Torna-ho a provar en un moment.');return}
    MODE='mida';$('#md-escolta').setAttribute('aria-busy','true');
    const e=await propera();$('#md-escolta').removeAttribute('aria-busy');
    if(!e){$('#r-avis').textContent=t('Cap obra amb aquesta tria.');return}
    sonant=true;obre(e);boto();comptaDorm();
  }
  function obre(e){actual=e;pinta(e);ancora(0,0);$('#r-avis').textContent='';toca(0,0)}
  /* Ancora inici i fi a l'hora d'ara segons la part i el segon que sonen: el temps i el temporitzador funcionen igual que a l'emissió comuna */
  function ancora(k,off){const ab=actual.P.slice(0,Math.max(0,k)).reduce((t,p)=>t+p[1],0);actual.inici=ara()-ab-off;actual.fi=actual.inici+actual.tot}
  async function seguent(){const e=await propera();if(!e){para();$('#r-avis').textContent=t('No queden obres amb aquesta tria.');return}if(sonant)obre(e)}
  /* Aturar i reprendre on era */
  let repren=null;
  const atura=()=>{if(actual?.i?.startsWith('m:'))repren={k:Math.max(0,kAra),t:ytLlest?yt.getCurrentTime():0}};
  function sinto(){if(!actual?.i?.startsWith('m:'))return comença();const r=repren||{k:Math.max(0,kAra),t:0};repren=null;ancora(r.k,r.t);toca(r.k,r.t)}
  function batec(){if(sonant&&ytLlest&&yt.getPlayerState?.()===1&&kAra>=0)ancora(kAra,yt.getCurrentTime())}

  /* Pestanyes */
  async function mode(m){
    $$('#rd-modes button').forEach(b=>b.setAttribute('aria-selected',b.dataset.m===m));
    if(m==='mida'){$('#mida').hidden=false;if(!M.llest()){$('#mida').innerHTML=`<p class="md-t">${t('Carregant el catàleg…')}</p>`;try{await M.carrega()}catch(e){console.error(e);$('#mida').innerHTML=`<p class="md-t">${t("No s'ha pogut carregar el catàleg.")}</p>`;return}}
      if(!$('#md-n')){if(!/mida/.test(location.hash))M.recupera();M.pinta($('#mida'));M.lliga($('#mida'),{canvi:()=>{escriu();M.desa()},escolta:comença})}escriu();M.desa()}
    else{$('#mida').hidden=true;history.replaceState(null,'',location.pathname+location.search);
      if(MODE==='mida'&&actual){MODE='comuna';repren=null;const e=emissio(ara());if(e){actual=e;pinta(e)}if(sonant)sintonitza();else{const {k}=pista(actual,ara());kAra=k;pintaMov(k)}}}
  }
  return {llegeix,mode,sintonitza:sinto,seguent,batec,atura};
})();
const $$=s=>[...document.querySelectorAll(s)];
/* Pestanyes: s'activen de seguida, sense esperar la graella; #mida (o #mida=1&…) obre «A mida» */
$('#rd-modes').onclick=e=>{const b=e.target.closest('[data-m]');if(b)Mida.mode(b.dataset.m)};
if(Mida.llegeix())Mida.mode('mida');
addEventListener('hashchange',()=>{if(Mida.llegeix())Mida.mode('mida')});
