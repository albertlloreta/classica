/* Ràdio de Cecília: emissió contínua simulada (format a scripts/radio-graella.py).
   tros/index.json = {inici, cicle, trossos:[[t0, t1, fitxer], ...]}; cada tros (7 dies) porta els seus items, pistes, obres i compositors.
   Cada navegador calcula què sona amb l'hora del servidor, i tothom sent el mateix al mateix moment. No baixa dades.json. */
const $=s=>document.querySelector(s);
const esc=t=>String(t??'').replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[m]);
const anyO=o=>o.any?(o.af==='ed'?'publ. ':o.aprox?'c. ':'')+o.any:'';
const MESOS=LANG==='en'?['January','February','March','April','May','June','July','August','September','October','November','December']:['gener','febrer','març','abril','maig','juny','juliol','agost','setembre','octubre','novembre','desembre'];
const dorT=d=>!d?'':d[0]==='A'?`Diapason d'Or de l'Année ${d.slice(1)}`:`Diapason d'Or · ${MESOS[+d.slice(5,7)-1]||''} ${d.slice(0,4)}`;
const mmss=s=>{s=Math.max(0,Math.round(s));const h=Math.floor(s/3600),m=Math.floor(s/60)%60;return (h?h+':'+String(m).padStart(2,'0'):m)+':'+String(s%60).padStart(2,'0')};
const vida=c=>c.recull?`c. ${c.neix}`:c.mor?`${c.neix}–${c.mor}`:t('n. {0}',c.neix);
const PLAY='M7 4.5v15l13-7.5z', STOP='M6 6h12v12H6z';

/* Enllaç a l'altre idioma (conserva el #hash de la ràdio a mida) */
{const a=$('#idioma');if(a){a.textContent=LANG==='en'?'Català':'English';a.hreflang=LANG==='en'?'ca':'en';a.href=altreIdioma();a.onclick=()=>{a.href=altreIdioma()}}}

/* Rellotge, trossos i què sona: nucli.js */
const R=Graella(''),{ara,emissio,pista,assegura,precarrega}=R,carrega=R.carrega;

/* Pàgina */
let actual=null,kAra=0,sonant=false,falla=new Set,tEspera=0,MODE='comuna'; // MODE: «comuna» (graella sincronitzada) o «mida» (mida.js)
function pinta(e){
  const o=e.o,c=e.c,et=ETAPES.find(z=>z.id===c.etapa),g=e.g;
  document.body.className='rd-pag'+(et?' e-'+et.id:'');
  $('#comp').innerHTML=`<a href="../#/compositor/${o.c}">${esc(t(c.nom))}</a> (${vida(c)})${et?' · '+esc(t(et.nom)):''}`;
  $('#tit').textContent=o.titol;
  $('#int').textContent=[g.interp.map(p=>p[0]).join(', '),g.segell,g.any].filter(Boolean).join(' · ');
  $('#dor').innerHTML=g.dor?`<span class="dor">${esc(dorT(g.dor))}</span>`:'';
  $('#r-fitxa').href='../#/obra/'+o.id;$('#r-fitxa').textContent=[o.cat,anyO(o)].filter(Boolean).length?t("Fitxa de l'obra ({0})",[o.cat,anyO(o)].filter(Boolean).join(', ')):t("Fitxa de l'obra");
  document.title=`${o.titol} · ${t('Ràdio')} · Cecília`;
  if('mediaSession' in navigator)navigator.mediaSession.metadata=new MediaMetadata({title:o.titol,artist:t(c.nom),album:t('Ràdio de Cecília')});
}
function pintaMov(k){
  const o=actual.o,P=actual.P,mi=k>=0?P[k]?.[2]:null,m=(mi!=null&&o.movs?.[mi])||(k>=0?P[k]?.[3]:"")||"";
  $('#mov').innerHTML=k<0?'':m&&m!==o.titol?`${esc(m)}${P.length>1?`<small>${t('{0} de {1}',k+1,P.length)}</small>`:''}`:P.length>1?(m?`${esc(m)}<small>${t('{0} de {1}',k+1,P.length)}</small>`:t('Part {0} de {1}',k+1,P.length)):'';
}
function pintaTemps(){
  const ar=ara(),fet=Math.min(actual.fi-actual.inici,Math.max(0,ar-actual.inici)),tot=actual.fi-actual.inici;
  $('#fet').style.width=(100*fet/tot).toFixed(2)+'%';$('#fa').textContent=mmss(fet);$('#queden').textContent=t('queden {0}',mmss(tot-fet));
}

/* YouTube: el reproductor oficial, visible; els controls són els nostres */
let yt=null,ytLlest=false;
const API=new Promise(ok=>{window.onYouTubeIframeAPIReady=ok});
function creaYT(){
  const s=document.createElement('script');s.src='https://www.youtube.com/iframe_api';document.head.append(s);
  API.then(()=>{const {k,off}=pista(actual,ara());kAra=k;
    yt=new YT.Player('yt',{host:'https://www.youtube-nocookie.com',width:320,height:320,videoId:actual.P[Math.max(0,k)][0],playerVars:{autoplay:0,controls:0,disablekb:1,playsinline:1,rel:0,start:Math.floor(off),origin:location.origin},
      events:{onReady(){ytLlest=true;volum()},onStateChange(e){if(!sonant)return;if(e.data===1){$('#r-avis').textContent='';$('#play').removeAttribute('aria-busy')}else if(e.data===0)seguent()},
        onError(){if(!sonant)return;falla.add(actual.P[kAra][0]);$('#r-avis').textContent=t('Aquesta part no es pot reproduir aquí. Passem a la següent.');seguent()}}})});
}
const espera=()=>{if(MODE==='mida')return Mida.seguent();yt?.stopVideo();clearTimeout(tEspera);tEspera=setTimeout(sintonitza,Math.max(300,(actual.fi-ara())*1000+300))};
function toca(k,off){
  clearTimeout(tEspera);const P=actual.P;
  if(k<0){kAra=-1;pintaMov(-1);return espera()}   // pausa entre obres
  if(MODE==='mida'&&P.some(p=>falla.has(p[0]))){$('#r-avis').textContent=t('Aquesta obra no es pot reproduir sencera aquí. Passem a una altra.');return Mida.seguent()} // a mida, mai una obra a mitges
  while(k<P.length&&falla.has(P[k][0])){k++;off=0}
  if(k>=P.length){ // cap part més d'aquesta obra es pot sentir: esperem la següent de la graella
    if(MODE==='mida'){$('#r-avis').textContent=t('Aquesta obra no es pot reproduir aquí. Passem a una altra.');return Mida.seguent()}
    $('#r-avis').textContent=t('Aquesta obra no es pot reproduir aquí. La ràdio continua a les {0}.',new Date(actual.fi*1000-R.desfase()).toLocaleTimeString(LOC,{hour:'2-digit',minute:'2-digit'}));
    kAra=P.length-1;return espera()}
  kAra=k;pintaMov(k);
  if(ytLlest)yt.loadVideoById({videoId:P[k][0],startSeconds:off});
}
/* Sintonitza amb el rellotge: l'obra, la part i el segon que toquen ara */
function sintonitza(){
  if(MODE==='mida')return Mida.sintonitza();
  const e=emissio(ara());if(!e){assegura(ara()).then(sintonitza,()=>{$('#r-avis').textContent=t("No s'ha pogut carregar la graella. Tornem a provar-ho.");tEspera=setTimeout(sintonitza,5000)});return}if(e.i!==actual.i||e.inici!==actual.inici){actual=e;pinta(e)}
  const {k,off}=pista(actual,ara());toca(k,off);
}
/* En acabar una part: la que toca segons el rellotge si ja hi som, o la següent; en acabar l'obra, el rellotge mana */
function seguent(){
  if(MODE==='mida')return kAra>=0&&kAra+1<actual.P.length?toca(kAra+1,0):Mida.seguent();
  const t=ara();
  if(t>=actual.fi-1)return sintonitza();
  const {k,off}=pista(actual,t);
  if(k<0)return toca(-1,0);
  if(k>kAra)return toca(k,off);
  if(kAra+1<actual.P.length)return toca(kAra+1,0);
  toca(-1,0);
}
function boto(){
  $('#icona').setAttribute('d',sonant?STOP:PLAY);$('#play-t').textContent=sonant?t('Atura'):t('Escolta la ràdio');
  $('#play').setAttribute('aria-label',sonant?t('Atura la ràdio'):t('Escolta la ràdio'));$('#sona').classList.toggle('viu',sonant);
  dispatchEvent(new CustomEvent('visita',{detail:{escolta:sonant||null}})); // visor de visites (stats.allr.cat): escolta o parada
}
function posa(){if(!ytLlest)return;sonant=true;$('#play').setAttribute('aria-busy','true');boto();comptaDorm();sintonitza()}
function para(){if(MODE==='mida')Mida.atura();sonant=false;clearTimeout(tEspera);yt?.stopVideo();$('#play').removeAttribute('aria-busy');boto();comptaDorm()}

/* Volum */
let mut=false;
const volum=(f=1)=>{if(!ytLlest)return;const v=+$('#vol').value;mut||v===0?yt.mute():yt.unMute();yt.setVolume(Math.round(v*f))};

/* Temporitzador per dormir: els últims vint segons abaixa el volum i atura la ràdio */
let dorm='0',dormA=0;
function comptaDorm(){dormA=!sonant||dorm==='0'?0:Date.now()+(dorm==='fi'?Math.max(60,actual.fi-ara()-1):dorm*60)*1000;volum();pintaDorm()}
function pintaDorm(){
  const min=Math.ceil((dormA-Date.now())/60000);
  const tx=dorm==='0'?t('Temporitzador per dormir'):dorm==='fi'?t("S'atura al final de l'obra"):!dormA?t("S'aturarà al cap de {0} min",dorm):min>1?t("S'atura d'aquí a {0} min",min):t("S'atura d'aquí a menys d'un minut");
  const q=dorm==='0'?t('Temporitzador'):dorm==='fi'?t("Fi de l'obra"):`${dormA?Math.max(1,min):dorm} min`;
  $('#dorm').title=tx;$('#dorm-tria').setAttribute('aria-label',tx);$('#dorm-queda').textContent=q;$('#dorm').classList.toggle('on',dorm!=='0');
}
function miraDorm(){
  if(!sonant||!dormA)return;const q=(dormA-Date.now())/1000;
  if(q<=0){dorm=$('#dorm-tria').value='0';para();$('#r-avis').textContent=t("La ràdio s'ha aturat. Bona nit.");return}
  volum(Math.min(1,q/20));pintaDorm();
}

/* Cada segon: el temps, el temporitzador i, si no sona, l'obra que s'emet */
function batec(){
  if(!actual)return;
  precarrega();
  if(MODE==='mida'){Mida.batec();pintaTemps();miraDorm();return}
  if(!sonant&&ara()>=actual.fi){const e=emissio(ara());if(!e){assegura(ara()).catch(()=>{});return}actual=e;pinta(actual);const {k,off}=pista(actual,ara());kAra=k;pintaMov(k);if(ytLlest)yt.cueVideoById({videoId:actual.P[Math.max(0,k)][0],startSeconds:k<0?0:off})}
  else if(!sonant){const {k}=pista(actual,ara());if(k!==kAra){kAra=k;pintaMov(k)}}
  /* Si sona la part que toca però s'ha desviat més de 15 s del rellotge, hi torna */
  if(sonant&&ytLlest&&yt.getPlayerState?.()===1){const {k,off}=pista(actual,ara());if(k===kAra&&Math.abs(yt.getCurrentTime()-off)>15)yt.seekTo(off,true)}
  pintaTemps();miraDorm();
}

carrega().then(()=>{
  actual=emissio(ara());pinta(actual);const {k}=pista(actual,ara());kAra=k;pintaMov(k);pintaTemps();creaYT();
  $('#play').onclick=()=>sonant?para():posa();
  $('#vol').oninput=()=>{mut=false;$('#volum').dataset.mut=+$('#vol').value===0?'1':'';volum()};
  $('#mut').onclick=()=>{mut=!mut;$('#volum').dataset.mut=mut?'1':'';$('#mut').setAttribute('aria-pressed',mut);volum()};
  $('#dorm-tria').onchange=e=>{dorm=e.target.value;comptaDorm()};
  setInterval(batec,1000);pintaDorm();
}).catch(e=>{console.error(e);$('#tit').textContent=t("No s'ha pogut sintonitzar la ràdio.");$('#comp').textContent=t('Torna-ho a provar d\'aquí a una estona.')});
