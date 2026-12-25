/* Cronologia antiga (abans de la fusió amb la franja del temps), només per comparar: #/mapa-antic. Es carrega quan cal. */
window.MapaAntic=(()=>{
const MIN=1000,MAX=2026;
const NOSTRES={},OBRA={};let QI=null,OBC=null,cmpClau='';
const K=[{id:'comp',nom:'Compositors',un:'compositors',com:'vius'},{id:'obres',nom:'Obres',un:'obres',com:'datades'},{id:'interp',nom:'Intèrprets',un:'intèrprets',com:'vius'}];
let M,car,v0=1400,v1=MAX,foc=0,sel=null,cv,cx,W,H,caixes=[],raf=0,anim=0,fila=[];
const fmt=n=>n.toLocaleString('ca-ES',{useGrouping:'always'}), fi=p=>p[2]||Math.min(MAX,p[1]+95);
/* Filtres: territoris (null = tots), sexe ('' | 0 | 1) i mínim d'idiomes a la Viquipèdia. Les obres segueixen el seu compositor. */
const F={terr:null,sexe:'',min:0}, PASSOS=[0,2,5,10,20,30,50,80]; let R=[], FILA=[], PC=false;
const pers=(k,x)=>k===1?M.comp[x[2]]:x, idi=(k,x)=>pers(k,x)[7], sx=(k,x)=>pers(k,x)[8];
const passa=(k,x)=>{const p=pers(k,x);return (!F.terr||F.terr.has(p[3]))&&(F.sexe===''||p[8]===F.sexe)&&p[7]>=F.min};
const terr=(k,x)=>{const p=pers(k,x);return PC?(p[3]===0?p[9]:-1):FILA[p[3]]}, rang=(k,x)=>k===1?[x[1],x[1]+1]:[x[1],fi(x)+1];
const qid=(k,x)=>k===1?x[4]:x[5];
const cognom=n=>{const p=n.split(' ');return /^(I|II|III|IV|fill|pare)$/.test(p.at(-1))?p.slice(-2).join(' '):p.at(-1)};
const text=(k,x)=>k===1?x[0]+', '+cognom(M.comp[x[2]][0]):x[0];
function carrega(){return car??=fetch('mapa.json',{cache:'no-cache'}).then(r=>r.json()).then(d=>{
  M=d; for(const c of D.compositors)if(c.wd)NOSTRES[c.wd]=c.id; for(const o of D.obres)for(const q of o.wd||[])OBRA[q]=o.id;
  reomple();
  // la cerca ja la indexa la Cronologia nova
})}
/* Torna a comptar amb els filtres posats */
function reomple(){
  const L=MAX-MIN+2; PC=F.terr?.size===1&&F.terr.has(0); FILA=[];
  if(PC)R=M.reg; else{R=[];M.terr.forEach((t,i)=>{if(!F.terr||F.terr.has(i)){FILA[i]=R.length;R.push(t)}else FILA[i]=-1})}
  const T=R.length;
  K.forEach((k,n)=>{
    k.files=Array.from({length:T},()=>[]); k.n=0; const dif=Array.from({length:T+1},()=>new Float64Array(L+1));
    for(const x of M[k.id]){if(!passa(n,x))continue;const t=terr(n,x);if(!(t>=0))continue;k.n++;k.files[t].push(x);const [a,b]=rang(n,x);for(const r of[t,T]){dif[r][Math.max(0,a-MIN)]++;dif[r][Math.min(L,b-MIN)]--}}
    k.max=[0,0];
    k.sum=dif.map((r,i)=>{const s=new Float64Array(L+1);let v=0;for(let y=0;y<L;y++){v+=r[y];s[y+1]=s[y]+v;const j=i===T?1:0;if(v>k.max[j])k.max[j]=v}return s});
  });
}
/* Escala de color: del paper al blau, logarítmica */
const RAMPA=Array.from({length:64},(_,i)=>{const t=i/63,a=[255,255,255],b=[217,212,201],c=[172,164,149],m=t<.6?[a,b,t/.6]:[b,c,(t-.6)/.4];return 'rgb('+m[0].map((v,j)=>Math.round(v+(m[1][j]-v)*m[2])).join()+')'});
const color=(v,max)=>v<=0?RAMPA[0]:RAMPA[Math.min(63,Math.round(4+59*Math.log1p(v)/Math.log1p(max)))];
const marge=()=>W<760?0:176, X=y=>marge()+(y-v0)/(v1-v0)*(W-marge()), Y=x=>v0+(x-marge())/(W-marge())*(v1-v0);
const pas=()=>{const p=4/((W-marge())/(v1-v0));return [1,2,5,10,20].find(s=>s>=p)||25};
const taxa=(s,a,b)=>{a=Math.max(0,a-MIN);b=Math.min(MAX+1-MIN,b-MIN);return b>a?(s[b]-s[a])/(b-a):0};
const amples=new Map(); const ample=s=>{let w=amples.get(cx.font+s);if(w===undefined)amples.set(cx.font+s,w=cx.measureText(s).width);return w};
const CAP=34,TIRA=26,EIX=26;
/* Colors de les variables d'estil.css, perquè el llenç faci joc amb la resta de la web */
const V={tinta:'#1b1917',suau:'#5c5851',verm:'#bf2a1c',fons:'#eceae4'};
const colors=()=>{const c=getComputedStyle(document.documentElement),g=(n,d)=>c.getPropertyValue(n).trim()||d;V.tinta=g('--tinta',V.tinta);V.suau=g('--suau',V.suau);V.verm=g('--vermell',V.verm);V.fons=g('--fons',V.fons)};
/* Zona triada (focus+context): la fila del territori s'eixampla i les altres s'estrenyen, sense desaparèixer */
let zona=-1,zA=0,FY=[],FH=[],hf=-1; // hf: fila sota el ratolí
const ALT_Z=()=>W<760?.42:.38, MIN_F=()=>W<760?18:16;
function objectiu(){const T=R.length,h=K.h,tot=h*T;if(zona<0||zona>=T||T<2||Compara.actiu())return Array(T).fill(h);
  const g=Math.min(tot-(T-1)*MIN_F(),Math.max(h*2.4,tot*ALT_Z())),r=(tot-g)/(T-1);return R.map((_,t)=>t===zona?g:r)}
function posaFiles(h){FH=h;FY=[];let y=K[foc].cos;for(const v of h){FY.push(y);y+=v}}
const filaDe=y=>{for(let t=0;t<FY.length;t++)if(y>=FY[t]&&y<FY[t]+FH[t])return t;return -1};
function triaZona(z){
  if(z===zona)z=-1;zona=z;const de=FH.slice(),a=objectiu();cancelAnimationFrame(zA);
  $('#estat').textContent=z<0?"Fes scroll per apropar-te i arrossega per moure't":`${R[z]}. Clica una zona per veure'n la llista; clica el nom o prem Esc per tornar`;
  if(de.length!==a.length||matchMedia('(prefers-reduced-motion:reduce)').matches){posaFiles(a);return demana()}
  const t0=performance.now();(function f(t){const q=Math.min(1,Math.max(0,(t-t0)/220)),e=1-(1-q)**3;posaFiles(a.map((v,i)=>de[i]+(v-de[i])*e));pinta();if(q<1)zA=requestAnimationFrame(f)})(t0);
}
function disposa(){
  W=cv.clientWidth;H=cv.clientHeight;const r=devicePixelRatio||1;cv.width=W*r;cv.height=H*r;cx.setTransform(r,0,0,r,0,0);
  const h=Math.min(130,(H-EIX-3*CAP-2*TIRA)/Math.max(1,R.length));let y=EIX;fila=[];
  K.forEach((k,i)=>{k.y=y;y+=CAP;k.h=i===foc?h*R.length:TIRA;k.cos=y;y+=k.h;const b=$('#k'+i);b.style.top=k.y+'px';b.setAttribute('aria-pressed',i===foc)});
  K.h=h; if(zona>=R.length)zona=-1; posaFiles(objectiu()); const cm=Compara.actiu(); K.forEach((k,i)=>{$('#k'+i).hidden=cm});
}
function calor(s,max,y,h,p){
  for(let a=Math.floor(v0/p)*p;a<v1;a+=p){const x=Math.max(marge(),X(a)),x2=X(Math.min(a+p,MAX+1));if(x2<=x)continue;cx.fillStyle=color(taxa(s,a,a+p),max);cx.fillRect(Math.floor(x),y,Math.ceil(x2)-Math.floor(x),h)}
}
function pinta(){
  raf=0; if(!M||!cv?.isConnected) return;
  if(Compara.actiu()) return pintaCmp();
  const tinta=V.tinta,p=pas(),T=R.length,m=marge(); cx.clearRect(0,0,W,H); caixes=[];
  cx.textBaseline='middle';
  K.forEach((k,i)=>{
    if(i!==foc) return calor(k.sum[T],k.max[1],k.cos,k.h,p);
    for(let t=0;t<T;t++) calor(k.sum[t],k.max[0],FY[t],FH[t]-1,p);
    /* Fila sota el ratolí, una mica més fosca: es pot clicar (a la zona eixamplada no cal) */
    if(hf>=0&&hf<T&&hf!==zona){cx.globalAlpha=.06;cx.fillStyle=V.tinta;cx.fillRect(0,FY[hf],W,FH[hf]-1);cx.globalAlpha=1}
  });
  /* Eix */
  const s=v1-v0,g=[1,2,5,10,25,50,100].find(g=>s/g<=(W<760?6:12))||200;
  cx.font='13px Figtree,sans-serif';cx.textAlign='center';
  for(let a=Math.ceil(v0/g)*g;a<=v1;a+=g){const x=X(a);if(x<m+14||x>W-14)continue;cx.fillStyle=V.suau;cx.fillText(a,x,EIX/2);cx.fillStyle='rgba(27,25,23,.12)';cx.fillRect(x,EIX,1,H-EIX)}
  cx.textAlign='left';
  const k=K[foc];
  for(let t=0;t<T;t++){
    if(m){cx.font=(t===zona?'600 ':'')+'14px Figtree,sans-serif';cx.fillStyle=t===zona||zona<0?tinta:V.suau;cx.fillText(R[t],0,FY[t]+Math.min(FH[t],Math.max(K.h,40))/2)}
  }
  noms(k,m);
  if(!m){cx.font='600 13px Figtree,sans-serif';for(let t=0;t<T;t++){const y=FY[t],w=cx.measureText(R[t]).width;cx.fillStyle=V.fons;cx.fillRect(0,y,w+8,16);cx.fillStyle=tinta;cx.fillText(R[t],4,y+8.5)}}
}
/* Comparació: una fila per compositor triat, en ordre de naixement, amb la vida i les obres datades sobre el mateix eix */
function filesCmp(){
  QI??=new Map(M.comp.map((x,i)=>[x[5],i]));
  if(!OBC){OBC=new Map;M.obres.forEach(w=>{let l=OBC.get(w[2]);if(!l)OBC.set(w[2],l=[]);l.push(w)})}
  return Compara.ids.map(id=>QI.get(comp(id)?.wd)).filter(i=>i!=null&&passa(0,M.comp[i])).sort((a,b)=>M.comp[a][1]-M.comp[b][1]);
}
let FC=[],hc=null; // files de la comparació i obra activa {f: fila, w: obra}
function pintaCmp(){
  const tinta=V.tinta,m=marge(),l=filesCmp(); cx.clearRect(0,0,W,H); caixes=[]; cx.textBaseline='middle';
  const s=v1-v0,g=[1,2,5,10,25,50,100].find(g=>s/g<=(W<760?6:12))||200;
  cx.font='13px Figtree,sans-serif';cx.textAlign='center';
  for(let a=Math.ceil(v0/g)*g;a<=v1;a+=g){const x=X(a);if(x<m+14||x>W-14)continue;cx.fillStyle=V.suau;cx.fillText(a,x,EIX/2);cx.fillStyle='rgba(27,25,23,.12)';cx.fillRect(x,EIX,1,H-EIX)}
  cx.textAlign='left';
  const h=Math.min(220,Math.max(72,(H-EIX-8)/Math.max(1,l.length)));
  FC=l.map((i,n)=>{const x=M.comp[i],y=EIX+8+n*h;return {i,x,y,h:h-8,by:y+h-8-22,th:Math.max(14,Math.min(56,h-8-62)),ob:(OBC.get(i)||[]).slice().sort((p,q)=>p[1]-q[1])}});
  if(hc&&!FC.some(f=>f.i===hc.f.i))hc=null;else if(hc)hc.f=FC.find(f=>f.i===hc.f.i);
  FC.forEach((f,n)=>{const {x,y,by,th}=f,es=sel?.x===x,a=x[1],b=fi(x)+1,x0=Math.max(m,X(a)),x1=Math.min(W,X(b));
    cx.fillStyle=hc?.f===f?'rgba(255,255,255,.75)':n%2?'rgba(255,255,255,.28)':'rgba(255,255,255,.5)';cx.fillRect(m,y,W-m,f.h);
    const nom=x[0],anys=`${a}–${x[2]||''}`;
    cx.font=(es?'600 ':'500 ')+'14px Figtree,sans-serif';const tx=m?0:4,ty=m?y+f.h/2:y+12;
    cx.fillStyle=es?V.verm:NOSTRES[x[5]]?'#9e2015':tinta;cx.fillText(m?nom:nom+'  '+anys,tx,m?ty-9:ty);
    if(m){cx.font='13px Figtree,sans-serif';cx.fillStyle=V.suau;cx.fillText(anys,0,ty+9)}
    caixes.push([tx,m?y:y+2,m?Math.min(m-6,ample(nom)+4):ample(nom+'  '+anys)+8,m?f.h:20,x,0]);
    if(x1>x0){cx.fillStyle=es?V.verm:'rgba(27,25,23,.5)';cx.fillRect(x0,by,x1-x0,6)}
    for(const w of f.ob){const px=X(w[1]+.5);if(px<m||px>W)continue;const t=OBRA[w[4]],ac=sel?.x===w||hc?.w===w;
      cx.fillStyle=ac?V.verm:t?'#9e2015':'rgba(27,25,23,.55)';
      if(ac)cx.fillRect(px-2,by-th-12,4,th+10);else cx.fillRect(px-(t?1:.5),by-th-2,t?2:1,th)}
  });
  if(hc)etiqueta(hc);
}
/* Etiqueta al costat de l'obra activa, dins la fila: les obres del mateix píxel, fins a 4 */
const anyW=w=>{const o=OBRA[w[4]]&&obra(OBRA[w[4]]);return o?.any?anyO(o):String(w[1])};
function etiqueta({f,w}){
  const px=X(w[1]+.5),l=f.ob.filter(z=>Math.abs(X(z[1]+.5)-px)<2),ord=[w,...l.filter(z=>z!==w)],mo=ord.slice(0,4);
  cx.font='500 13px Figtree,sans-serif';
  const ls=mo.map(z=>{let t=z[0];while(t.length>8&&ample(t)>Math.min(420,W-110))t=t.slice(0,-4)+'…';return [t,anyW(z),OBRA[z[4]]]});
  if(ord.length>4)ls.push([`i ${ord.length-4} més`,'',0]);
  const lh=18,bw=Math.max(...ls.map(([t,a])=>ample(t)+(a?ample(a)+14:0)))+16,bh=ls.length*lh+8;
  const bx=Math.min(Math.max(marge(),px-bw/2),W-bw-2);let bty=f.by-f.th-16-bh;if(bty<f.y+2)bty=Math.max(f.y+2,EIX+2);
  cx.fillStyle=V.tinta;cx.fillRect(bx,bty,bw,bh);const peu=f.by-f.th-12-(bty+bh);if(peu>0)cx.fillRect(Math.min(Math.max(px-1,bx),bx+bw-2),bty+bh,2,peu);
  ls.forEach(([t,a,e],k)=>{const yy=bty+4+lh*k+lh/2;cx.font=(k===0?'600 ':'500 ')+'13px Figtree,sans-serif';cx.fillStyle=e?'#f2b8b4':'#ffffff';cx.fillText(t,bx+8,yy);if(a){cx.font='13px Figtree,sans-serif';cx.fillStyle=V.fons;cx.textAlign='right';cx.fillText(a,bx+bw-8,yy);cx.textAlign='left'}});
}
/* Obra més propera en x dins la fila on és el punter (llindar de 12 px) */
function propera(x,y){const f=FC.find(f=>y>=f.y&&y<=f.y+f.h);if(!f||x<marge())return null;let w=null,d=13;for(const z of f.ob){const e=Math.abs(X(z[1]+.5)-x);if(e<d){d=e;w=z}}return w?{f,w}:null}
/* Noms: primer els més coneguts; com més zoom, més noms hi caben */
function noms(k,m){
  cx.font='500 13px Figtree,sans-serif';
  const cim=m?2:17;
  for(let t=0;t<R.length;t++){
    const gran=t===zona,fs=gran?15:13,lh=gran?22:17,n=Math.floor((FH[t]-cim-1)/lh);if(n<1)continue;
    const alt=Math.min(lh+2,(FH[t]-cim-1)/n),y0=FY[t]+cim,ocup=Array.from({length:n},()=>[]),sostre=gran?180:60;let fallits=0;
    cx.font=`500 ${fs}px Figtree,sans-serif`;
    const llista=sel&&sel.k===foc&&terr(foc,sel.x)===t?[sel.x,...k.files[t].filter(x=>x!==sel.x)]:k.files[t];
    for(const x of llista){
      const [a,b]=rang(foc,x); if(b<v0||a>v1) continue;
      const s=text(foc,x),w=ample(s)+8; let x0=Math.max(m,X(a)),x1=Math.min(W,X(b)),e;
      if(foc===1){e=X(a);if(e<m||e+w>W){if(++fallits>250)break;continue}}
      else{e=(x0+x1)/2-w/2;e=Math.min(Math.max(e,m),W-w)}
      const l=Math.min(e,foc===1?e:Math.max(e,x0)),r=e+w+5;
      const c=ocup.findIndex(o=>o.every(([p,q])=>r<=p||l>=q));
      if(c<0){if(++fallits>250)break;continue}
      ocup[c].push([l,r]); const y=y0+c*alt, es=sel?.x===x;
      const toc=(foc===0&&NOSTRES[x[5]])||(foc===2&&I[slug(x[0])])||(foc===1&&OBRA[x[4]]);
      const ty=y+(alt-3)/2+.5;
      if(es){cx.fillStyle=V.verm;cx.fillRect(e,y,w,alt-3)}else{cx.strokeStyle='rgba(255,255,255,.72)';cx.lineWidth=3.5;cx.lineJoin='round';cx.strokeText(s,e+4,ty)}
      cx.fillStyle=es?'#fff':toc?'#9e2015':V.tinta; cx.fillText(s,e+4,ty);
      if(foc===1){cx.fillStyle=V.verm;cx.fillRect(e,y,2,alt-3)}
      else if(x1-x0>w*.6){cx.fillStyle=es?V.verm:'rgba(27,25,23,.55)';cx.fillRect(x0,y+alt-3,x1-x0,es?2:1)}
      caixes.push([e,y,w,alt,x,foc]);
      if(ocup.reduce((q,o)=>q+o.length,0)>sostre) break;
    }
  }
}
const slug=s=>net(s).replace(/ł/g,'l').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const demana=()=>{raf||=requestAnimationFrame(pinta)};
function vista(a,b){let s=Math.min(MAX+1-MIN,Math.max(8,b-a));if(s!==b-a){const c=(a+b)/2;a=c-s/2}a=Math.max(MIN,Math.min(MAX+1-s,a));v0=a;v1=a+s;demana()}
function zoom(f,x){const y=Y(Math.max(marge(),x)),s=Math.min(MAX+1-MIN,Math.max(8,(v1-v0)*f)),q=(y-v0)/(v1-v0);vista(y-q*s,y-q*s+s)}
function vola(a,b){
  cancelAnimationFrame(anim); if(matchMedia('(prefers-reduced-motion:reduce)').matches) return vista(a,b);
  const a0=v0,b0=v1,t0=performance.now();(function pas(t){const q=Math.min(1,Math.max(0,(t-t0)/450)),e=1-(1-q)**3;vista(a0+(a-a0)*e,b0+(b-b0)*e);if(q<1)anim=requestAnimationFrame(pas)})(t0);
}
const idiomes=n=>n?`Article a la Viquipèdia en ${n===1?'1 idioma':n+' idiomes'}`:'Sense article a la Viquipèdia';
/* Barra de filtres */
function aplica(){
  zona=-1; reomple(); if(sel&&!passa(sel.k,sel.x)){sel=null;$('#fitxa').hidden=true;history.replaceState(null,'',Compara.amb('#/mapa'))}
  const n=F.terr?.size??M.terr.length;
  $('#f-terr summary').textContent=!F.terr?'Tots els territoris':PC?'Països Catalans':n===1?M.terr[[...F.terr][0]]:n?n+' territoris':'Cap territori';
  document.querySelectorAll('#f-terr input').forEach(i=>i.checked=!F.terr||F.terr.has(+i.value));
  $('#f-pc').setAttribute('aria-pressed',PC); document.querySelectorAll('[data-sexe]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.sexe===String(F.sexe)));
  const t=F.min?`En ${F.min} idiomes o més`:'Tots'; $('#f-min').value=PASSOS.indexOf(F.min); $('#f-min').setAttribute('aria-valuetext',t); $('#f-txt').textContent=t;
  K.forEach((k,i)=>{$('#k'+i+' small').textContent=fmt(k.n)}); $('#f-net').hidden=!F.terr&&F.sexe===''&&!F.min; $('#buit').hidden=Compara.actiu()?filesCmp().length>0:K[foc].n>0;
  disposa(); demana();
}
const barra=()=>`<div class="barra"><details id="f-terr"><summary>Tots els territoris</summary><div class="caixa"><div class="caixa-cap"><button data-tots="1">Tots</button><button data-tots="0">Cap</button></div>${M.terr.map((t,i)=>`<label><input type="checkbox" value="${i}" checked> ${t}</label>`).join('')}</div></details>
  <button id="f-pc" aria-pressed="false">Països Catalans</button>
  <div class="tria" role="group" aria-label="Homes i dones"><button data-sexe="">Tothom</button><button data-sexe="1">Dones</button><button data-sexe="0">Homes</button></div>
  <label class="pop"><span>Popularitat</span><input id="f-min" type="range" min="0" max="${PASSOS.length-1}" step="1" value="0"><output id="f-txt">Tots</output></label><button id="f-net" class="net" hidden>Treu els filtres</button></div>`;
function filtres(){
  $('#barra').innerHTML=barra(); const d=$('#f-terr');
  d.onchange=()=>{const s=new Set([...d.querySelectorAll('input:checked')].map(i=>+i.value));F.terr=s.size===M.terr.length?null:s;aplica()};
  $('#barra').onclick=e=>{const b=e.target.closest('button');if(!b)return;
    if(b.dataset.tots)F.terr=b.dataset.tots==='1'?null:new Set; else if(b.id==='f-pc')F.terr=PC?null:new Set([0]); else if(b.dataset.sexe!==undefined)F.sexe=b.dataset.sexe===''?'':+b.dataset.sexe; else if(b.id==='f-net'){F.terr=null;F.sexe='';F.min=0}
    aplica()};
  $('#f-min').oninput=e=>{F.min=PASSOS[+e.target.value];aplica()};
  d.onkeydown=e=>{if(e.key==='Escape'){d.open=false;d.querySelector('summary').focus()}};
}
document.addEventListener('pointerdown',e=>{const d=$('#f-terr');if(d?.open&&!d.contains(e.target))d.open=false;if(zona>=0&&cv?.isConnected&&!e.target.closest('.llenc'))triaZona(-1)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&zona>=0&&cv?.isConnected&&!e.target.closest?.('input,select,details')){triaZona(-1)}});
/* Fitxa lateral */
function obreFitxa(html){const f=$('#fitxa');f.innerHTML='<button class="tanca" aria-label="Tanca">×</button>'+html;f.hidden=false;f.scrollTop=0}
function tria(k,x,mou){
  if(!passa(k,x)){F.terr=null;F.sexe='';F.min=0;aplica()}
  sel={k,x}; if(foc!==k){foc=k;disposa()}
  if(mou){const [a,b]=rang(k,x);const e=k===1?30:25,s=b-a+2*e,u=W-marge(),q=W<760?1:u/Math.max(u-340,u/3);vola(a-e,a-e+s*q)}
  const id=qid(k,x),t=M.terr[pers(k,x)[3]],wd=`<a href="https://www.wikidata.org/wiki/${id}" target="_blank" rel="noopener">Wikidata</a>`;
  if(k===1){const c=M.comp[x[2]];
    obreFitxa(`<h2>${x[0]}</h2><p>${x[1]}, de <a href="#/mapa/${c[5]}">${c[0]}</a></p>${OBRA[id]?`<p><a class="escolta" href="#/obra/${OBRA[id]}">Escolta'n versions</a></p>`:''}<p class="fonts">${wd}</p>`);
  }else{
    const anys=`${x[1]}–${x[2]||''}`;
    if(k===0){const j=M.comp.indexOf(x),o=M.obres.filter(w=>w[2]===j).sort((a,b)=>a[1]-b[1]);
      obreFitxa(`<h2>${x[0]}</h2><p>${anys}, ${t}</p><p>${idiomes(x[7])}</p>${NOSTRES[id]?`<p><a class="escolta" href="#/compositor/${NOSTRES[id]}">Obres per escoltar</a></p>`:''}${o.length?`<h3>${o.length===1?'1 obra amb data':fmt(o.length)+' obres amb data'}</h3><ul>${o.slice(0,400).map(w=>`<li><span>${w[1]}</span><a href="#/mapa/${w[4]}">${w[0]}</a></li>`).join('')}</ul>`:'<p>Wikidata no en té cap obra amb data.</p>'}<p class="fonts">${x[6]?`<a href="https://imslp.org/wiki/${encodeURI(x[6])}" target="_blank" rel="noopener">Partitures a IMSLP</a>`:''} ${wd}</p>`);
    }else{const n=I[slug(x[0])];
      obreFitxa(`<h2>${x[0]}</h2><p>${anys}, ${t}</p><p>${x[6]}</p><p>${idiomes(x[7])}</p>${n?`<p><a class="escolta" href="#/interpret/${n.id}">Gravacions per escoltar</a></p>`:''}<p class="fonts">${wd}</p>`)}
  }
  demana();
}
function cella(k,t,any){
  const p=pas(),a=Math.floor(any/p)*p,b=Math.min(a+p,MAX+1),l=K[k].files[t].filter(x=>{const [i,f]=rang(k,x);return i<b&&f>a});
  sel=null; demana();
  obreFitxa(`<h2>${R[t]}</h2><p>${p===1?a:a+'–'+(b-1)}: ${fmt(l.length)} ${K[k].un}</p><ul>${l.slice(0,150).map(x=>`<li><span>${x[1]}</span><a href="#/mapa/${k===2?'i':''}${qid(k,x)}">${text(k,x)}</a></li>`).join('')}</ul>${l.length>150?`<p class="fonts">Només hi surten els 150 primers. Apropa't per veure'n menys alhora.</p>`:''}`);
}
const troba=(x,y)=>{let m=null;for(const c of caixes)if(x>=c[0]&&x<=c[0]+c[2]&&y>=c[1]&&y<=c[1]+c[3]&&(!m||c[2]<m[2]))m=c;return m};
const lloc=(x,y)=>{if(Compara.actiu()||x<marge())return -1;return filaDe(y)};
/* El nom del territori: a l'esquerra en escriptori, a dalt de la fila en mòbil */
const nomFila=(x,y)=>{if(Compara.actiu())return -1;const t=filaDe(y);if(t<0)return -1;const m=marge();if(m)return x<m?t:-1;cx.font='600 13px Figtree,sans-serif';return x<=cx.measureText(R[t]).width+8&&y<=FY[t]+18?t:-1};
function gestos(){
  const P=new Map();let mogut=0,d0=0;
  const pos=e=>{const r=cv.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]};
  cv.addEventListener('wheel',e=>{e.preventDefault();cancelAnimationFrame(anim);const u=e.deltaMode===1?18:1,dx=e.deltaX*u,dy=e.deltaY*u;
    if(Math.abs(dx)>Math.abs(dy)||e.shiftKey){const d=(dx||dy)*(v1-v0)/(W-marge());vista(v0+d,v1+d)}
    else zoom(Math.exp(Math.max(-120,Math.min(120,dy))*(e.ctrlKey?.012:.0025)),pos(e)[0])},{passive:false});
  cv.onpointerdown=e=>{cancelAnimationFrame(anim);try{cv.setPointerCapture(e.pointerId)}catch{}P.set(e.pointerId,pos(e));if(P.size===1)mogut=0;else{mogut=99;const [a,b]=[...P.values()];d0=Math.abs(a[0]-b[0])}};
  cv.onpointermove=e=>{
    const q=pos(e),a=P.get(e.pointerId);
    if(!a&&Compara.actiu()){if(e.pointerType!=='mouse')return;const n=propera(...q),c=n?null:troba(...q);cv.style.cursor=n||c?.[5]===0?'pointer':'grab';
      if(n?.w!==hc?.w){hc=n;demana()}$('#estat').textContent=n?`${n.w[0]}, ${anyW(n.w)}`:c?.[5]===0?text(0,c[4]):'';return}
    if(!a){if(e.pointerType!=='mouse')return;{const f=matchMedia('(hover:hover)').matches?filaDe(q[1]):-1;if(f!==hf){hf=f;demana()}}const c=troba(...q),t=lloc(...q);cv.style.cursor=c||t>=0||nomFila(...q)>=0?'pointer':'grab';
      const st=$('#estat');if(c)st.textContent=text(c[5],c[4])+', '+c[4][1]+(c[5]===1?'':'–'+(c[4][2]||''));
      else if(t>=0){const p=pas(),i=Math.floor(Y(q[0])/p)*p,n=taxa(K[foc].sum[t],i,i+p);st.textContent=`${R[t]}, ${p===1?i:i+'–'+(i+p-1)}: `+(foc===1?fmt(Math.round(n*p))+' obres':fmt(Math.round(n))+' '+K[foc].un+' vius'+(p===1?'':' de mitjana'))}
      else st.textContent='';return}
    if(P.size===1){const d=(a[0]-q[0])*(v1-v0)/(W-marge());mogut+=Math.abs(a[0]-q[0])+Math.abs(a[1]-q[1]);if(mogut>4){vista(v0+d,v1+d);cv.style.cursor='grabbing'}P.set(e.pointerId,q)}
    else{P.set(e.pointerId,q);const [m,n]=[...P.values()],d=Math.max(10,Math.abs(m[0]-n[0]));if(d0>10)zoom(d0/d,(m[0]+n[0])/2);d0=d}
  };
  cv.onpointerup=e=>{const q=pos(e);P.delete(e.pointerId);
    if(mogut<=4&&!P.size&&Compara.actiu()){const p=propera(...q),c=p?null:troba(...q);
      if(p){if(e.pointerType!=='mouse'&&hc?.w!==p.w){hc=p;demana();return}hc=p;history.replaceState(null,'',Compara.amb('#/mapa/'+p.w[4]));tria(1,p.w);return}
      if(c?.[5]===0){history.replaceState(null,'',Compara.amb('#/mapa/'+c[4][5]));tria(0,c[4])}else if(hc){hc=null;demana()}return}
    if(mogut<=4&&!P.size){const nf=nomFila(...q);if(nf>=0)return triaZona(nf);const c=troba(...q),t=lloc(...q);if(t>=0&&t!==zona&&!c)return triaZona(t);if(c){const h='#/mapa/'+(c[5]===2?'i':'')+qid(c[5],c[4]);history.replaceState(null,'',Compara.amb(h));tria(c[5],c[4])}else if(t>=0)cella(foc,t,Math.floor(Y(q[0])))}};
  cv.onpointerleave=e=>{if(hf>=0){hf=-1;demana()}if(Compara.actiu()&&e.pointerType==='mouse'&&hc){hc=null;demana()}if(!P.size)$('#estat').textContent="Fes scroll per apropar-te i arrossega per moure't"};
  cv.onpointercancel=e=>P.delete(e.pointerId);
  cv.onkeydown=e=>{
    if(Compara.actiu()&&FC.length&&/^(Arrow(Left|Right|Up|Down)|Enter)$/.test(e.key)){e.preventDefault();
      if(!hc){const f=FC.find(f=>f.ob.length);if(f)hc={f,w:f.ob.find(z=>z[1]>=v0)||f.ob[0]}}
      else if(e.key==='Enter'){tria(1,hc.w);return}
      else{const f=hc.f;let j=f.ob.indexOf(hc.w);
        if(e.key==='ArrowLeft'||e.key==='ArrowRight'){j=Math.max(0,Math.min(f.ob.length-1,j+(e.key==='ArrowRight'?1:-1)));hc={f,w:f.ob[j]}}
        else{const k=Math.max(0,Math.min(FC.length-1,FC.indexOf(f)+(e.key==='ArrowDown'?1:-1))),g=FC[k];if(g.ob.length){const y=hc.w[1];hc={f:g,w:g.ob.reduce((p,q)=>Math.abs(q[1]-y)<Math.abs(p[1]-y)?q:p)}}}}
      if(hc){const px=X(hc.w[1]+.5);if(px<marge()+20||px>W-20){const s=v1-v0,c=hc.w[1];vista(c-s/2,c+s/2)}$('#estat').textContent=`${hc.w[0]}, ${anyW(hc.w)}`}demana();return}
    const s=v1-v0,c=(marge()+W)/2;const f={ArrowLeft:()=>vista(v0-s*.15,v1-s*.15),ArrowRight:()=>vista(v0+s*.15,v1+s*.15),'+':()=>zoom(.7,c),'-':()=>zoom(1.4,c),'0':()=>vola(MIN,MAX+1)}[e.key];if(f){e.preventDefault();f()}};
}
function encaixa(){const l=filesCmp();if(!l.length)return;const a=Math.min(...l.map(i=>M.comp[i][1])),b=Math.max(...l.map(i=>fi(M.comp[i])));const e=Math.max(4,(b-a)*.04);vola(a-e,b+e)}
function canviCmp(){cmpClau=Compara.ids.join();sel=null;hc=null;$('#fitxa').hidden=true;aplica();if(Compara.actiu())encaixa()}
function pagina(id){
  if(cv?.isConnected){if(Compara.ids.join()!==cmpClau){Compara.munta($('#m-cmp'),canviCmp);canviCmp()}if(id)va(id);return 'Cronologia'}
  main.innerHTML=`<div class="mapa"><div class="mapa-cap"><h1>Cronologia</h1><p id="estat">Fes scroll per apropar-te i arrossega per moure't</p><div class="zooms"><button id="z-mes" aria-label="Apropa">+</button><button id="z-menys" aria-label="Allunya">−</button><button id="z-tot">Tot</button></div></div>
  <div id="m-cmp"></div><div id="barra"></div><div class="llenc"><p id="buit" hidden>Ningú no compleix aquests filtres. Treu-ne algun o baixa la popularitat.</p><canvas id="cv" tabindex="0" role="img" aria-label="Mapa de calor per territori i any. Fletxes per moure's, més i menys per fer zoom."></canvas>${K.map((k,i)=>`<button class="tipus" id="k${i}" data-k="${i}"></button>`).join('')}<aside id="fitxa" hidden></aside></div>
  <p class="nota-mapa">En vermell, el que ja pots escoltar aquí. Com més fosc, més gent viva o més obres aquell any (escala logarítmica). Territori de naixement, amb les fronteres d'avui. Popularitat: en quants idiomes tenen article a la Viquipèdia; les obres segueixen el seu compositor. Dades de Wikidata: hi falten coses, sobretot fora d'Europa.</p></div>`;
  cv=$('#cv');cx=cv.getContext('2d');
  carrega().then(()=>Promise.all(['400 13px Figtree','500 13px Figtree','600 13px Figtree','500 15px Figtree','500 20px "Bodoni Moda"'].map(f=>document.fonts.load(f).catch(()=>{})))).then(()=>document.fonts.ready).then(()=>{
    if(!cv.isConnected)return; amples.clear(); colors();
    K.forEach((k,i)=>{const b=$('#k'+i);b.innerHTML=`${k.nom} <small>${fmt(M[k.id].length)}</small>`;b.onclick=()=>{foc=i;sel=null;$('#fitxa').hidden=true;aplica()}});
    $('#z-mes').onclick=()=>zoom(.6,(marge()+W)/2);$('#z-menys').onclick=()=>zoom(1.6,(marge()+W)/2);$('#z-tot').onclick=()=>vola(MIN,MAX+1);
    $('#fitxa').onclick=e=>{if(e.target.closest('.tanca')){$('#fitxa').hidden=true;sel=null;history.replaceState(null,'',Compara.amb('#/mapa'));demana()}};
    gestos(); new ResizeObserver(()=>{if(cv.isConnected){disposa();demana()}}).observe(cv); filtres(); Compara.munta($('#m-cmp'),canviCmp); cmpClau=Compara.ids.join(); aplica(); if(id)va(id); else if(Compara.actiu())encaixa();
  }).catch(e=>{console.error(e);$('#estat').textContent="No s'han pogut carregar les dades. Torna a carregar la pàgina."});
  return 'Cronologia';
}
function va(id){const i=id[0]==='i',q=i?id.slice(1):id;for(const k of i?[2]:[0,1]){const x=M[K[k].id].find(x=>qid(k,x)===q);if(x)return tria(k,x,true)}}
return {pagina,carrega,get vista(){return [v0,v1]},get noms(){return caixes.map(c=>c[4][0])}};
})();
