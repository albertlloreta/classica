/* Mapa de la portada. De més a menys coneguts, cadascun tan amunt com pot; entre dos que coincideixen en el temps, el de lletra més gran sempre és a sobre. */
const Portada=(()=>{
  let P,pp,ro,terr=null;
  const cx=document.createElement('canvas').getContext('2d'), RENAIX={id:'renaixement',nom:'Renaixement',b:1600};
  const etapa=x=>ETAPA_DE[x[7]]||(x[2]+32<1600?RENAIX.id:etapaAny(x[2]+32).id), ARA=new Date().getFullYear(), mor=x=>x[3]||ARA;
  /* El temps s'estira on hi ha més gent: [any, fracció de l'amplada] */
  const ESCALA=[[1130,0],[1400,.07],[1600,.155],[1650,.21],[1750,.37],[1800,.47],[1900,.815],[1950,.925],[2026,1]];
  const pos=y=>{y=Math.max(ESCALA[0][0],Math.min(ESCALA.at(-1)[0],y));const k=Math.max(1,ESCALA.findIndex(t=>y<=t[0])),[a,p]=ESCALA[k-1],[b,q]=ESCALA[k];return p+(q-p)*(y-a)/(b-a)};
  const html=()=>{const hi=new Set(P.noms.map(x=>x[4]));return `<div class="pt-cap"><p>${t('Com més amunt i més gros, més conegut. Els de ratlla gruixuda, ja els pots escoltar.')}</p><div class="pt-terr" role="group" aria-label="${t("Destaca els d'un territori")}">${P.terr.map((x,i)=>hi.has(i)?`<button data-pt="${i}" aria-pressed="${terr===i}">${t(x)}</button>`:'').join('')}</div></div><div class="pt" id="pt"></div><p class="pt-peu">${t('Conegut vol dir en quants idiomes té article a la Viquipèdia.')} <a href="#/cronologia/compositors">${t("Busca'n més a la Cronologia")}</a></p>`};
  function pinta(){
    const el=$('#pt');if(!el)return;const W=el.clientWidth,petit=W<700,S=petit?[[20,27],[16,24],[13.5,24]]:[[33,36],[22,26],[16.5,22]],DALT=petit?72:62,X=y=>pos(y)*W,fets=[];let H=0,s='';
    for(const x of P.noms){const m=x[5]>=125?0:x[5]>=85?1:2,[cos,alt]=S[m];cx.font=cos<20?`500 ${cos}px Figtree`:`500 ${cos}px "Bodoni Moda"`;const w=cx.measureText(x[0]).width+2,a=X(x[2]),b=X(mor(x)),e=Math.min(a,W-w-3),p=Math.min(a,e),q=Math.max(b,e+w);
      const veins=fets.filter(f=>p<f.q+8&&f.p<q+8).sort((f,g)=>f.y-g.y);let y=veins.reduce((t,f)=>f.m<m?Math.max(t,f.y):t,DALT)+alt;for(const f of veins)if(y>f.y-f.alt&&y-alt<f.y)y=f.y+alt;fets.push({m,alt,p,q,y});H=Math.max(H,y);
      s+=`<a class="e-${etapa(x)}${x[8]?' te':''}${terr!==null&&x[4]!==terr?' no':''}" data-t="${x[4]}" href="#/compositor/${x[7]}" title="${esc(x[1])}, ${x[2]}–${x[3]||''}" style="left:${p}px;top:${y-alt}px;width:${q-p}px;height:${alt}px"><b style="font-size:${cos}px;left:${e-p}px">${esc(x[0])}</b><i style="left:${a-p}px;width:${Math.max(3,b-a)}px"></i></a>`}
    const T=ETAPES.filter(e=>e.b>ESCALA[0][0]), bandes=T.map((e,i)=>{const a=i?X(e.a):0,b=i===T.length-1?W:X(e.b),nom=t(petit?{medieval:'',renaixement:'Renaix.',classicisme:'Classic.',romanticisme:'Romant.',tarda:'Rom. tardà'}[e.id]??e.nom:b-a<110?{medieval:'Edat mitj.',renaixement:'Renaix.'}[e.id]??e.nom:e.nom),tg=i?'button':'div';return `<${tg} class="pt-banda e-${e.id}" ${i?`data-etapa="${e.id}"`:''} style="left:${a}px;width:${b-a}px" ${petit&&i?`aria-label="${t(e.nom)}"`:''}><span>${petit&&!i?'':nom}</span></${tg}>`}).join('');
    const anys=(petit?[1600,1700,1800,1900]:[1200,1400,1500,1600,1650,1700,1750,1800,1825,1850,1875,1900,1925,1950,2000]).map(a=>`<i class="pt-any" style="left:${X(a)}px"><span>${a}</span></i>`).join('');
    el.style.height=H+18+'px';el.innerHTML=bandes+anys+s;
  }
  document.addEventListener('click',e=>{const b=e.target.closest('[data-pt]');if(!b)return;const t=+b.dataset.pt;terr=terr===t?null:t;
    document.querySelectorAll('[data-pt]').forEach(z=>z.setAttribute('aria-pressed',+z.dataset.pt===terr));document.querySelectorAll('#pt a').forEach(a=>a.classList.toggle('no',terr!==null&&+a.dataset.t!==terr))});
  return {html,llest:()=>pp??=fetch('portada.json',{cache:'no-cache'}).then(r=>r.json()).then(x=>{if(LANG==='en')for(const n of x.noms||[]){n[0]=t(n[0]);n[1]=t(n[1])}return P=x}).catch(e=>{pp=null;throw e}),fet:()=>!!P,
    munta(){terr=null;document.querySelectorAll('[data-pt]').forEach(z=>z.setAttribute('aria-pressed','false'));ro?.disconnect();let w=0;ro=new ResizeObserver(([r])=>{const n=Math.round(r.contentRect.width);if(n!==w){w=n;pinta()}});ro.observe($('#pt'));Promise.all([document.fonts.load('500 20px "Bodoni Moda"'),document.fonts.load('500 16px Figtree')]).then(pinta)}};
})();
