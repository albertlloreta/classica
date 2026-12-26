/* Idioma de la pàgina. La versió anglesa és a /en/ (el Worker serveix els mateixos fitxers sense el prefix).
   En local, ?lang=en també hi porta. La clau de cada text és el text català; EN (i18n/en.js) en dona l'anglès.
   t('Text') · t('{0} versions',n) amb marcadors {0},{1}… · un valor d'EN pot ser una funció (args)=>text. */
const LANG=/^\/en(\/|$)/.test(location.pathname)||new URLSearchParams(location.search).get('lang')==='en'?'en':'ca';
const LOC=LANG==='en'?'en-GB':'ca';
window.EN=window.EN||{};
function t(k,...a){
  let v=LANG==='en'?EN[k]:undefined;
  if(typeof v==='function')return v(...a);
  if(v==null)v=k;
  return a.length?v.replace(/\{(\d)\}/g,(m,i)=>a[i]??''):v;
}
/* Xifres: 28.561 en català, 28,561 en anglès */
const nf=n=>Number(n).toLocaleString(LOC);
/* Adreça de la mateixa pàgina en l'altre idioma (conserva el #hash) */
const altreIdioma=()=>{
  const p=location.pathname.replace(/^\/en(\/|$)/,'/');
  return (LANG==='en'?p:'/en'+p)+location.hash;
};
document.documentElement.lang=LANG;
/* Textos fixos de l'HTML (capçalera, peu, reproductors): tradueix nodes de text i atributs si EN en té la clau.
   data-t="clau" substitueix l'innerHTML (paràgrafs amb enllaços dins); data-ca-only amaga un element en anglès; data-en-href canvia l'enllaç. */
function tradueix(arrel){
  if(LANG!=='en')return;
  const w=document.createTreeWalker(arrel,NodeFilter.SHOW_TEXT);
  for(let n;(n=w.nextNode());){const s=n.nodeValue.trim();if(s&&EN[s]!=null&&typeof EN[s]!=='function')n.nodeValue=n.nodeValue.replace(s,EN[s])}
  arrel.querySelectorAll('[placeholder],[aria-label],[title],[alt]').forEach(e=>{for(const a of ['placeholder','aria-label','title','alt']){const v=e.getAttribute(a);if(v&&typeof EN[v]==='string')e.setAttribute(a,EN[v])}});
  arrel.querySelectorAll('[data-t]').forEach(e=>{const v=EN[e.dataset.t];if(typeof v==='string')e.innerHTML=v});
  arrel.querySelectorAll('[data-ca-only]').forEach(e=>e.hidden=true);
  arrel.querySelectorAll('[data-en-href]').forEach(e=>e.href=e.dataset.enHref);
}
document.addEventListener('DOMContentLoaded',()=>{tradueix(document.body);if(LANG==='en'&&EN.__titol)document.title=EN.__titol});
/* Títols d'obra i noms de compositor en anglès (només a /en/). i18n/titols-en.json: {id: títol}, i18n/movs-en.json: {id: [moviments]}.
   Es regeneren amb scripts/titols-en.py després de cada build. */
let TEN=null;
const titolsEn=()=>LANG!=='en'?Promise.resolve(null):TEN??=Promise.all(['/i18n/titols-en.json?v=1','/i18n/movs-en.json?v=1'].map(u=>fetch(u).then(r=>r.ok?r.json():{}).catch(()=>({})))).then(([t,m])=>({t,m}));
function enObra(o,id,E){
  if(!E||!o)return o;id=id||o.id;const n=E.t[id];
  if(n&&o.titol!==n){o.tca??=o.titol;if(o.movs?.length===1&&o.movs[0]===o.tca)o.movs=[n];o.titol=n}
  else if(o.tca&&o.movs?.length===1&&o.movs[0]===o.tca)o.movs=[o.titol];
  if(E.m[id])o.movs=E.m[id];
  return o;
}
function enComp(c){if(LANG==='en'&&c){if(c.nom)c.nom=t(c.nom);if(c.curt)c.curt=t(c.curt);if(c.text)c.text=t(c.text);if(c.lloc)c.lloc=c.lloc.split(' – ').map(l=>window.ENLLOC?.[l]??l).join(' – ')}return c}
/* Ràdio a mida: les obres no porten id; es dedueix de l'id d'una versió (id de l'obra + intèrpret), del prefix més llarg que hi ha a titols-en */
function idObraEn(o,E){if(o.id)return o.id;const v=Object.keys(o.v||{})[0];if(!v)return '';const p=v.split('-');for(let i=p.length-1;i>1;i--){const k=p.slice(0,i).join('-');if(E.t[k]||E.m[k])return k}return ''}
