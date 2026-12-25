/* Maqueta B: taula de totes les obres amb facetes a l'esquerra (recomptes en viu) i ordre per columna. */
(async()=>{
const {C,O,ins,terr,gens}=await dades();
const S={e:new Set,t:new Set,g:new Set,i:new Set,v:false,dor:false,dona:false,q:'',o:'any',d:1};
const TXT=O.map(o=>net(o.titol+' '+o.cat+' '+C[o.c].nom));
const FAC=[['e','Època',o=>[o.e],ORDE.map(id=>[id,nomE(id)])],['t','Territori',o=>o.t==null?[]:[o.t],terr.map((n,i)=>[i,n])],
  ['g','Tipus',o=>o.gen?[o.gen]:[],gens.map(g=>[g,g])],['i','Instrument',o=>o.ins,ins.map((n,i)=>[i,n])]];
const passa=(o,k,j,salta)=>{
  if(S.v&&!o.nv)return false;if(S.dor&&!o.dor)return false;if(S.dona&&!o.dona)return false;
  for(const [f,,val] of FAC){if(f===salta||!S[f].size)continue;if(!val(o).some(x=>S[f].has(x)))return false}
  return !S.q||S.q.every(w=>TXT[j].includes(w))};
let L=[],pint=0;
const ord={titol:(a,b)=>a.titol.localeCompare(b.titol,'ca'),comp:(a,b)=>C[a.c].curt.localeCompare(C[b.c].curt,'ca')||(a.any||9e3)-(b.any||9e3),
  any:(a,b)=>(a.any||9e3)-(b.any||9e3)||a.titol.localeCompare(b.titol,'ca'),dur:(a,b)=>(a.dur||-1)-(b.dur||-1),nv:(a,b)=>a.nv-b.nv};
function facetes(){
  const ct={};for(const [f,,val] of FAC){const m=ct[f]=new Map;O.forEach((o,j)=>{if(passa(o,0,j,f))for(const x of val(o))m.set(x,(m.get(x)||0)+1)})}
  const sel=(k,v,n,c,extra='')=>`<button class="tb-o" data-f="${k}" data-v="${esc(v)}" aria-pressed="${S[k] instanceof Set?S[k].has(v):S[k]}"${c?'':' data-zero'}>${extra}<span>${esc(n)}</span><small>${c==null?'':fmt(c)}</small></button>`;
  const nv=O.reduce((t,o,j)=>t+(passa(o,0,j)&&o.nv?1:0),0),nd=O.reduce((t,o,j)=>t+(passa(o,0,j)&&o.dor?1:0),0),nf=O.reduce((t,o,j)=>t+(passa(o,0,j)&&o.dona?1:0),0);
  const actius=S.v||S.dor||S.dona||FAC.some(([f])=>S[f].size);
  $('#f').innerHTML=`<div class="tb-g"><h2>Mostra</h2>${sel('v',1,'Només les que es poden escoltar',S.v?null:nv)}${sel('dor',1,"Diapason d'Or",S.dor?null:nd)}${sel('dona',1,'Compositores',S.dona?null:nf)}${actius?'<button class="tb-net" id="net">Treu tots els filtres</button>':''}</div>`+
    FAC.map(([f,t,,ops])=>`<div class="tb-g"><h2>${t}</h2>${ops.map(([v,n])=>{const c=ct[f].get(v)||0;return c||S[f].has(v)?sel(f,v,n,c,f==='e'?`<i class="e-${v}"></i>`:''):''}).join('')}</div>`).join('');
}
function llista(){
  L=O.filter((o,j)=>passa(o,0,j));const f=ord[S.o];L.sort((a,b)=>f(a,b)*S.d);
  $('#n').textContent=fmt(L.length)+(L.length===1?' obra':' obres');
  $('#sub').textContent=`${fmt(O.length)} obres de ${fmt(C.length)} compositors · ${fmt(O.filter(o=>o.nv).length)} es poden escoltar`;
  document.querySelectorAll('.tb-cap button').forEach(b=>b.dataset.o===S.o?b.setAttribute('aria-sort',S.d>0?'ascending':'descending'):b.removeAttribute('aria-sort'));
  $('#files').innerHTML='';pint=0;mes();
}
function fila(o){const c=C[o.c];return `<a class="tb-r" role="row" href="${obraURL(o)}"${o.nv?'':' data-sv'}><span class="tb-ti">${esc(o.titol)}${o.cat?`<small>${esc(o.cat)}</small>`:''}${o.dor?'<span class="tb-dor" title="Diapason d\'Or">D’OR</span>':''}</span><span class="tb-co"><i class="e-${o.e}"></i>${esc(c.curt)}</span><span class="tb-nm">${o.any?(o.aprox?'c. ':'')+o.any:''}</span><span class="tb-nm">${durT(o.dur)}</span><span class="tb-nm">${o.nv||''}</span></a>`}
function mes(){if(pint>=L.length)return;const n=pint?400:120;$('#files').insertAdjacentHTML('beforeend',L.slice(pint,pint+n).map(fila).join(''));pint+=n}
new IntersectionObserver(e=>{if(e[0].isIntersecting)mes()},{rootMargin:'800px'}).observe($('#mes'));
const tot=()=>{facetes();llista()};
$('#f').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.id==='net'){for(const [f] of FAC)S[f].clear();S.v=S.dor=S.dona=false;return tot()}
  const k=b.dataset.f;if(S[k] instanceof Set){const v=k==='t'||k==='i'?+b.dataset.v:b.dataset.v;S[k].has(v)?S[k].delete(v):S[k].add(v)}else S[k]=!S[k];tot()};
document.querySelector('.tb-cap').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(S.o===b.dataset.o)S.d=-S.d;else{S.o=b.dataset.o;S.d=b.dataset.o==='nv'||b.dataset.o==='dur'?-1:1}llista()};
let tq;$('#q').oninput=e=>{clearTimeout(tq);tq=setTimeout(()=>{S.q=net(e.target.value).split(/\s+/).filter(Boolean);tot()},120)};
$('#fb').onclick=()=>{const o=$('#f').classList.toggle('obert');$('#fb').setAttribute('aria-expanded',o)};
tot();
})();
