/* Maqueta D: quadrícula d'èpoques (columnes) per tipus d'obra (files). Cada casella: recompte i tres compositors principals. */
(async()=>{
const {C,O,gens}=await dades();
const S={v:false,e:null,g:null,tot:false};
const GS=[...gens].sort((a,b)=>O.filter(o=>o.gen===b).length-O.filter(o=>o.gen===a).length).filter(g=>O.some(o=>o.gen===g));
function quadre(){
  const L=O.filter(o=>o.gen&&(!S.v||o.nv)),M=new Map;
  for(const o of L){const k=o.gen+'|'+o.e;let m=M.get(k);if(!m)M.set(k,m={n:0,c:new Map});m.n++;m.c.set(o.c,(m.c.get(o.c)||0)+1)}
  const mx={};for(const [k,m] of M){const e=k.split('|')[1];mx[e]=Math.max(mx[e]||1,m.n)}
  const ne=ORDE.map(e=>L.filter(o=>o.e===e).length);
  $('#sub').textContent=`${fmt(L.length)} obres${S.v?' que es poden escoltar':''}, en ${ORDE.length} èpoques i ${GS.length} tipus. Clica una casella per veure'n les obres.`;
  $('#qd').innerHTML=`<thead><tr><th></th>${ETAPES.map((e,i)=>`<th scope="col">${esc(e.nom)}<small>${esc(e.anys)} · ${fmt(ne[i])}</small></th>`).join('')}</tr></thead><tbody>`+
    GS.map(g=>{const ng=L.filter(o=>o.gen===g).length;return `<tr><th scope="row">${esc(g)}<small>${fmt(ng)}</small></th>${ORDE.map(e=>{const m=M.get(g+'|'+e);if(!m)return '<td><i class="buit"></i></td>';
      const top=[...m.c].sort((a,b)=>b[1]-a[1]).slice(0,3).map(([c])=>esc(C[c].curt)).join(', ');
      return `<td class="e-${e}"><button data-g="${esc(g)}" data-e="${e}" aria-pressed="${S.g===g&&S.e===e}" style="--b:color-mix(in srgb,var(--mig) ${Math.round(8+52*Math.log1p(m.n)/Math.log1p(mx[e]))}%,var(--full))" aria-label="${esc(g)}, ${esc(nomE(e))}: ${fmt(m.n)} obres"><b>${fmt(m.n)}</b><span>${top}</span></button></td>`}).join('')}</tr>`}).join('')+'</tbody>';
}
function llista(){
  const el=$('#l');if(!S.g){el.hidden=true;return}el.hidden=false;
  const l=O.filter(o=>o.gen===S.g&&o.e===S.e&&(!S.v||o.nv)).sort((a,b)=>b.nv-a.nv||(a.any||9e3)-(b.any||9e3)||a.titol.localeCompare(b.titol,'ca'));
  const m=S.tot?l:l.slice(0,120),nc=new Set(l.map(o=>o.c)).size;
  el.innerHTML=`<h2>${esc(S.g)} · ${esc(nomE(S.e))}</h2><p>${fmt(l.length)} obres de ${fmt(nc)} compositors, primer les que tenen més versions</p>
    <ul class="qd-o">${m.map(o=>`<li${o.nv?'':' data-sv'}><a href="${obraURL(o)}">${esc(o.titol)}</a><small>${esc(C[o.c].curt)}${o.any?' · '+o.any:''}</small></li>`).join('')}</ul>${l.length>m.length?`<button class="qd-mes" id="mes">Mostra les ${fmt(l.length)} obres</button>`:''}`;
}
$('#qd').onclick=e=>{const b=e.target.closest('button');if(!b)return;const same=S.g===b.dataset.g&&S.e===b.dataset.e;S.g=same?null:b.dataset.g;S.e=same?null:b.dataset.e;S.tot=false;
  document.querySelectorAll('.qd button[aria-pressed=true]').forEach(x=>x.setAttribute('aria-pressed','false'));if(!same)b.setAttribute('aria-pressed','true');llista();if(!same)$('#l').scrollIntoView({behavior:'smooth',block:'start'})};
$('#l').onclick=e=>{if(e.target.id==='mes'){S.tot=true;llista()}};
$('#v').onclick=()=>{S.v=!S.v;$('#v').setAttribute('aria-pressed',S.v);quadre();llista()};
quadre();
})();
