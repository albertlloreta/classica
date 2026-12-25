/* Maqueta C: franja d'obres per any (escala comprimida abans del 1600, com la Cronologia) i llista de compositors del període. */
(async()=>{
const {C,O}=await dades();
const A0=1100,A1=2025,S={a:A0,b:A1,v:false,ob:null,ep:null};
const cv=$('#cv'),fr=$('#fr'),X=y=>escAny(y)*cv.clientWidth;
const anyX=x=>{const w=cv.clientWidth;let lo=A0,hi=A1;while(lo<hi){const m=(lo+hi)>>1;if(escAny(m)*w<x)lo=m+1;else hi=m}return lo};
function franja(){
  const w=cv.clientWidth,h=76,r=devicePixelRatio||1;cv.width=w*r;cv.height=h*r;const g=cv.getContext('2d');g.scale(r,r);
  const n=new Map;for(const o of O){if(!o.any||(S.v&&!o.nv))continue;const k=o.any+'|'+o.e;n.set(k,(n.get(k)||0)+1)}
  const px=new Map;for(const [k,c] of n){const [y,e]=k.split('|'),x=Math.floor(X(+y)),w0=Math.max(1,Math.floor(X(+y+1))-x);const p=px.get(x)||{w:w0,a:new Set,m:{}};p.a.add(+y);p.m[e]=(p.m[e]||0)+c;px.set(x,p)}
  // densitat per any: als trams comprimits un píxel aplega diversos anys
  for(const [x,p] of px){let ny=0;for(let y=A0;y<=A1;y++)if(Math.floor(X(y))===x)ny++;ny=Math.max(1,ny);for(const e in p.m)p.m[e]/=ny}
  let mx=1;for(const p of px.values())mx=Math.max(mx,Object.values(p.m).reduce((a,b)=>a+b,0));
  for(const [x,p] of px){let y0=h;for(const e of ORDE){if(!p.m[e])continue;const hh=Math.max(1,Math.sqrt(p.m[e]/mx)*(h-4));g.fillStyle=`rgb(${tons(e).rgb[1].join()})`;g.fillRect(x,y0-hh,p.w,hh);y0-=hh}}
  const t=[1200,1300,1400,1500,1600,1650,1700,1750,1800,1850,1900,1950,2000];
  let ux=-99;$('#eix').innerHTML=t.filter(y=>{const x=X(y);if(x-ux<44)return false;ux=x;return true}).map(y=>`<span style="left:${X(y)}px">${y}</span>`).join('');
  sel();
}
function sel(){const s=$('#sel');if(S.a<=A0&&S.b>=A1){s.hidden=true;return}s.hidden=false;s.style.left=X(S.a)+'px';s.style.width=Math.max(2,X(S.b+1)-X(S.a))+'px'}
let L=[],pint=0;
function llista(){
  const viu=c=>c.neix&&(c.mor||c.neix)>=S.a&&c.neix<=S.b,dins=o=>(!S.v||o.nv)&&(o.any?o.any>=S.a&&o.any<=S.b:viu(C[o.c]));
  const k=new Map;for(const o of O)if(dins(o))k.set(o.c,(k.get(o.c)||0)+1);
  L=C.filter(c=>k.has(c.i)).map(c=>({c,k:k.get(c.i)||0})).sort((p,q)=>(p.c.neix||9e3)-(q.c.neix||9e3)||p.c.curt.localeCompare(q.c.curt,'ca'));
  const tot=[...k.values()].reduce((a,b)=>a+b,0);
  const ep=ETAPES.find(e=>e.id===S.ep);
  $('#tit').textContent=S.a<=A0&&S.b>=A1?'Del 1100 a avui':ep?ep.nom+' · '+ep.anys:`Del ${S.a} al ${S.b}`;
  $('#sub').textContent=`${fmt(L.length)} compositors · ${fmt(tot)} obres${S.v?' que es poden escoltar':''} · la franja mostra les datades`;
  $('#l').innerHTML='';pint=0;mes();
}
const vidaB=c=>{const a=Math.max(S.a,c.neix||S.a),b=Math.min(S.b,c.mor||c.neix||S.b),w=S.b-S.a||1;return `left:${(a-S.a)/w*100}%;width:${Math.max(1.2,(b-a)/w*100)}%`};
function fila({c,k}){return `<li class="fr-c" data-c="${c.i}"><button class="fr-cb" aria-expanded="${S.ob===c.i}"><span class="fr-n">${esc(c.curt)}</span><span class="fr-a">${esc(vida(c))}</span><span class="fr-b e-${c.e}"><i style="${vidaB(c)}"></i></span><span class="fr-k">${fmt(k)} ${k===1?'obra':'obres'}</span></button>${S.ob===c.i?obres(c):''}</li>`}
function obres(c,tot){const l=O.filter(o=>o.c===c.i&&(!S.v||o.nv)&&(!o.any||o.any>=S.a&&o.any<=S.b)).sort((a,b)=>(a.any||9e3)-(b.any||9e3)||a.titol.localeCompare(b.titol,'ca'));const m=tot?l:l.slice(0,60);
  return `<ul class="fr-o">${m.map(o=>`<li${o.nv?'':' data-sv'}><small>${o.any||''}</small><a href="${obraURL(o)}">${esc(o.titol)}</a></li>`).join('')}${l.length>m.length?`<li><button class="fr-mes" data-tot="${c.i}">Mostra les ${fmt(l.length)} obres</button></li>`:''}</ul>`}
function mes(){if(pint>=L.length)return;const n=pint?200:80;$('#l').insertAdjacentHTML('beforeend',L.slice(pint,pint+n).map(fila).join(''));pint+=n}
new IntersectionObserver(e=>{if(e[0].isIntersecting)mes()},{rootMargin:'600px'}).observe($('#mes'));
$('#l').onclick=e=>{const t=e.target.closest('[data-tot]');if(t){const c=C[+t.dataset.tot];t.closest('.fr-o').outerHTML=obres(c,true);return}
  const b=e.target.closest('.fr-cb');if(!b)return;const li=b.parentElement,i=+li.dataset.c;const ant=S.ob;S.ob=S.ob===i?null:i;
  if(ant!=null){const p=$(`.fr-c[data-c="${ant}"]`);p&&(p.outerHTML=fila(L.find(x=>x.c.i===ant)))}
  if(S.ob!=null){const p=$(`.fr-c[data-c="${i}"]`);p.outerHTML=fila(L.find(x=>x.c.i===i))}};
let ini=null;
fr.onpointerdown=e=>{const r=cv.getBoundingClientRect();ini=anyX(e.clientX-r.left);S.a=S.b=ini;S.ep=null;fr.setPointerCapture(e.pointerId);sel()};
fr.onpointermove=e=>{if(ini==null)return;const r=cv.getBoundingClientRect(),y=anyX(Math.max(0,Math.min(r.width,e.clientX-r.left)));S.a=Math.min(ini,y);S.b=Math.max(ini,y);sel()};
fr.onpointerup=()=>{if(ini==null)return;ini=null;if(S.b-S.a<3){const m=S.a;S.a=m-10;S.b=m+10}S.ob=null;pinta_ep();llista()};
function pinta_ep(){$('#ep').innerHTML=`<button data-ep="" aria-pressed="${S.a<=A0&&S.b>=A1}">Tot</button>`+ETAPES.map(e=>`<button data-ep="${e.id}" aria-pressed="${S.ep===e.id}">${esc(e.nom)}</button>`).join('')}
$('#ep').onclick=e=>{const b=e.target.closest('button');if(!b)return;const ep=ETAPES.find(x=>x.id===b.dataset.ep);S.ep=ep?.id||null;S.a=ep?Math.max(A0,ep.a):A0;S.b=ep?Math.min(A1,ep.b-1):A1;S.ob=null;pinta_ep();sel();llista()};
$('#v').onclick=()=>{S.v=!S.v;$('#v').setAttribute('aria-pressed',S.v);franja();llista()};
addEventListener('resize',()=>{clearTimeout(window.__rz);window.__rz=setTimeout(franja,120)});
pinta_ep();franja();llista();
})();
