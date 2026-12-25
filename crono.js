/* Cronologia: estat comú de les dues vistes, Compositors (mapa.js) i Obres (nuvol.js).
   Període, territori, Països Catalans, dones i homes i popularitat; la comparació és a Compara (app.js).
   Adreça: #/cronologia/compositors[/id] i #/cronologia/obres, amb per=a-b, terr=i,j, sexe=d|h, pop=n, cmp= i, a Obres, p=. */
const Crono=(()=>{
  const F={terr:null,sexe:'',min:0}, PASSOS=[0,2,5,10,20,30,50,80], CLAUS=['per','terr','sexe','pop'];
  let per=null, vista='compositors', TERR=[], tD=0;
  /* Filtres plegats o desplegats: el que hagi triat la persona (localStorage); si no ha triat mai, oberts només si n'hi ha d'actius */
  let obert=(()=>{try{const v=localStorage.cronoFiltres;return v==='1'?true:v==='0'?false:null}catch{return null}})(), nAct=0;
  const pc=()=>F.terr?.size===1&&F.terr.has(0);
  /* Afegeix l'estat a una adreça i conserva les altres claus (p= de les Obres) */
  const amb=h=>{const [b,q]=h.split('?'),u=[...new URLSearchParams(q||'')].filter(([k])=>!CLAUS.includes(k)).map(([k,v])=>k+'='+v);
    if(per)u.push('per='+per.join('-'));if(F.terr)u.push('terr='+[...F.terr].sort((x,y)=>x-y).join(','));if(F.sexe!=='')u.push('sexe='+(F.sexe?'d':'h'));if(F.min)u.push('pop='+F.min);
    return Compara.amb(b+(u.length?'?'+u.join('&'):''))};
  /* Una clau que no hi és vol dir «com abans», igual que cmp= */
  function llegeix(q){const u=new URLSearchParams(q||'');
    if(u.has('per')){const m=/^(\d{3,4})-(\d{3,4})$/.exec(u.get('per'));per=m&&+m[1]<+m[2]?[+m[1],+m[2]]:null}
    if(u.has('terr'))F.terr=new Set(u.get('terr').split(',').filter(x=>/^\d+$/.test(x)).map(Number));
    if(u.has('sexe'))F.sexe=u.get('sexe')==='d'?1:u.get('sexe')==='h'?0:'';
    if(u.has('pop')){const n=+u.get('pop');F.min=PASSOS.includes(n)?n:0}}
  const pestanyes=()=>document.querySelectorAll('.cr-pest a').forEach(a=>a.setAttribute('href',amb('#/cronologia/'+a.dataset.cr)));
  const desa=()=>{clearTimeout(tD);tD=setTimeout(()=>{if(location.hash.startsWith('#/cronologia/'))history.replaceState(null,'',amb(location.hash));pestanyes();if(typeof navCmp==='function')navCmp()},200)};
  const posaPer=(a,b)=>{const n=a==null?null:[Math.round(a),Math.round(b)];if(String(n)!==String(per)){per=n;desa()}};
  /* Capçalera comuna: títol i commutador Compositors | Obres */
  const cap=(v,extra='')=>{vista=v;return `<div class="mapa-cap cr-cap"><h1>${t('Cronologia')}</h1><nav class="cr-pest" aria-label="${t('Vista de la cronologia')}">${[['compositors',t('Compositors/es')],['obres',t('Obres')]].map(([k,n])=>`<a href="${amb('#/cronologia/'+k)}" data-cr="${k}"${k===v?' aria-current="page"':''}>${n}</a>`).join('')}</nav><button class="cr-fb" id="cr-fb" aria-controls="cr-fl" aria-expanded="false">${t('Filtres')}</button>${extra}</div>`};
  function plec(){const o=obert??nAct>0,b=document.getElementById('cr-fb'),f=document.getElementById('cr-fl');if(!b||!f)return;
    b.textContent=nAct?`${t('Filtres')} · ${nAct}`:t('Filtres');b.setAttribute('aria-expanded',o);b.setAttribute('aria-label',nAct?t("Filtres, {0} d'actius",nAct):t('Filtres'));f.hidden=!o;
    b.onclick=()=>{obert=!(obert??nAct>0);try{localStorage.cronoFiltres=obert?'1':'0'}catch{}plec()}}
  /* Barra de filtres comuna; la popularitat només a Compositors, i cada vista hi pot afegir els seus controls */
  const barra=(v,extra)=>`<details id="f-terr"><summary>${t('Tots els territoris')}</summary><div class="caixa"><div class="caixa-cap"><button data-tots="1">${t('Tots')}</button><button data-tots="0">${t('Cap')}</button></div>${TERR.map((x,i)=>`<label><input type="checkbox" value="${i}" checked> ${t(x)}</label>`).join('')}</div></details>
  <button id="f-pc" aria-pressed="false">${t('Països Catalans')}</button>
  <div class="tria" role="group" aria-label="${t('Homes i dones')}"><button data-sexe="">${t('Tothom')}</button><button data-sexe="1">${t('Dones')}</button><button data-sexe="0">${t('Homes')}</button></div>
  ${v==='compositors'?`<label class="pop"><span>${t('Popularitat')}</span><input id="f-min" type="range" min="0" max="${PASSOS.length-1}" step="1" value="0"><output id="f-txt">${t('Tots')}</output></label>`:''}${extra||''}<button id="f-net" class="net" hidden>${t('Treu els filtres')}</button>`;
  function munta(el,v,canvi,extra){
    el.innerHTML=barra(v,extra);el.classList.add('barra');const d=el.querySelector('#f-terr');
    d.onchange=e=>{if(!e.target.closest('.caixa'))return;const s=new Set([...d.querySelectorAll('input:checked')].map(i=>+i.value));F.terr=s.size===TERR.length?null:s;canvi()};
    el.onclick=e=>{const b=e.target.closest('button');if(!b)return;let net=false;
      if(b.dataset.tots)F.terr=b.dataset.tots==='1'?null:new Set; else if(b.id==='f-pc')F.terr=pc()?null:new Set([0]); else if(b.dataset.sexe!==undefined)F.sexe=b.dataset.sexe===''?'':+b.dataset.sexe; else if(b.id==='f-net'){F.terr=null;F.sexe='';F.min=0;net=true} else return;
      canvi(net)};
    const r=el.querySelector('#f-min');if(r)r.oninput=e=>{F.min=PASSOS[+e.target.value];canvi()};
    d.onkeydown=e=>{if(e.key==='Escape'){d.open=false;d.querySelector('summary').focus()}};
  }
  /* Posa la barra d'acord amb l'estat i el desa a l'adreça; mes = la vista té filtres propis posats */
  function sincro(mes){const el=document.getElementById('barra');desa();
    nAct=(F.terr?1:0)+(F.sexe!==''?1:0)+(vista==='compositors'&&F.min?1:0)+(Compara.ids.length?1:0)+(+mes||0);plec();if(!el?.querySelector('#f-terr'))return;const n=F.terr?.size??TERR.length,P=pc();
    el.querySelector('#f-terr summary').textContent=!F.terr?t('Tots els territoris'):P?t('Països Catalans'):n===1?t(TERR[[...F.terr][0]]):n?t('{0} territoris',n):t('Cap territori');
    el.querySelectorAll('#f-terr input').forEach(i=>i.checked=!F.terr||F.terr.has(+i.value));
    el.querySelector('#f-pc').setAttribute('aria-pressed',P);el.querySelectorAll('[data-sexe]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.sexe===String(F.sexe)));
    const m=el.querySelector('#f-min');if(m){const tx=F.min?t('En {0} idiomes o més',F.min):t('Tots');m.value=PASSOS.indexOf(F.min);m.setAttribute('aria-valuetext',tx);el.querySelector('#f-txt').textContent=tx}
    el.querySelector('#f-net').hidden=!F.terr&&F.sexe===''&&!(m&&F.min)&&!mes}
  /* Un compositor de l'arxiu (D.compositors) passa els filtres comuns? */
  const passa=c=>!!c&&(!F.terr||F.terr.has(c.t??-1))&&(F.sexe===''||(c.dona?1:0)===F.sexe);
  return {F,amb,llegeix,desa,posaPer,cap,munta,sincro,passa,pc,terrs:l=>{TERR=l},get per(){return per},get vista(){return vista}};
})();
