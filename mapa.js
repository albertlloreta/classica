/* Cronologia, vista Compositors: #/cronologia/compositors[/Q…]; l'estat comú (període i filtres) és a Crono (crono.js). Dades a mapa.json (scripts/build-mapa.py)
   A dalt, la franja d'obres de l'arxiu per any (dades/index.json, ja carregat) fa de zoom: el període triat és l'eix del gràfic.
   A sota, els compositors i compositores de l'arxiu d'aquest període. L'escala del temps es comprimeix abans del 1600, igual a la franja i al gràfic. */
const Mapa=(()=>{
const MIN=1000,MAX=2026;
const NOSTRES={},OBRA={};let QI=null,OBC=null,cmpClau='';
const K=[{id:'comp',nom:t('Compositors/es'),un:t('compositors/es'),com:'en vida'},{id:'obres',nom:t('Obres'),un:t('obres'),com:'datades'},{id:'interp',nom:t('Intèrprets'),un:t('intèrprets'),com:'vius'}];
let M,car,v0=1400,v1=MAX,u0=0,u1=1,foc=0,sel=null,cv,cx,W,H,caixes=[],raf=0,anim=0,fila=[];
const fmt=n=>n.toLocaleString(LANG==='en'?LOC:'ca-ES',{useGrouping:'always'}), fi=p=>p[2]||Math.min(MAX,p[1]+95);
/* Filtres: territoris (null = tots), sexe ('' | 0 | 1) i mínim d'idiomes a la Viquipèdia. Les obres segueixen el seu compositor. */
const F=Crono.F, clauF=()=>[F.terr&&[...F.terr].join(),F.sexe,F.min].join('|'); let clauF0='', R=[], RN=[], FILA=[], PC=false;
const pers=(k,x)=>k===1?M.comp[x[2]]:x, idi=(k,x)=>pers(k,x)[7], sx=(k,x)=>pers(k,x)[8];
const passa=(k,x)=>{const p=pers(k,x);return (!F.terr||F.terr.has(p[3]))&&(F.sexe===''||p[8]===F.sexe)&&p[7]>=F.min};
const terr=(k,x)=>{const p=pers(k,x);return PC?(p[3]===0?p[9]:-1):FILA[p[3]]}, rang=(k,x)=>k===1?[x[1],x[1]+1]:[x[1],fi(x)+1];
const qid=(k,x)=>k===1?x[4]:x[5];
const cognom=n=>{const p=n.split(' ');return /^(I|II|III|IV|fill|pare)$/.test(p.at(-1))?p.slice(-2).join(' '):p.at(-1)};
const text=(k,x)=>k===1?x[0]+', '+cognom(M.comp[x[2]][0]):x[0];
function carrega(){return car??=fetch('mapa.json',{cache:'no-cache'}).then(r=>r.json()).then(d=>{
  M=d; Crono.terrs(d.terr); for(const c of D.compositors)if(c.wd)NOSTRES[c.wd]=c.id; for(const o of D.obres)for(const q of o.wd||[])OBRA[q]=o.id;
  if(LANG==='en'){for(const o of d.obres){const id=OBRA[o[4]];if(id)o[0]=obra(id)?.titol||o[0]}for(const c of d.comp){const id=NOSTRES[c[5]];c[0]=id?comp(id)?.nom||t(c[0]):t(c[0])}} // anglès: títols i noms de l'arxiu; la resta, etiqueta catalana de Wikidata
  reomple();
  for(const [n,k] of K.entries()) for(const x of d[k.id]) index.push({n:x[0],s:(n===1?t('Obra de {0}',M.comp[x[2]][0])+', '+x[1]:(n?t('Intèrpret'):t('Compositor/a'))+', '+x[1]+'–'+(x[2]||''))+t(', a la cronologia'),h:'#/cronologia/compositors/'+(n===2?'i':'')+qid(n,x),t:net(x[0]+(n===1?' '+M.comp[x[2]][0]:''))});
})}
/* Torna a comptar amb els filtres posats */
function reomple(){
  const L=MAX-MIN+2; PC=F.terr?.size===1&&F.terr.has(0); FILA=[];
  if(PC)R=M.reg; else{R=[];M.terr.forEach((t,i)=>{if(!F.terr||F.terr.has(i)){FILA[i]=R.length;R.push(t)}else FILA[i]=-1})}
  RN=R.map(x=>t(x)); const T=R.length;
  K.forEach((k,n)=>{
    k.files=Array.from({length:T},()=>[]); k.n=0; const dif=Array.from({length:T+1},()=>new Float64Array(L+1));
    for(const x of M[k.id]){if(!passa(n,x))continue;const t=terr(n,x);if(!(t>=0))continue;k.n++;k.files[t].push(x);const [a,b]=rang(n,x);for(const r of[t,T]){dif[r][Math.max(0,a-MIN)]++;dif[r][Math.min(L,b-MIN)]--}}
    k.max=[0,0];
    k.sum=dif.map((r,i)=>{const s=new Float64Array(L+1);let v=0;for(let y=0;y<L;y++){v+=r[y];s[y+1]=s[y]+v;const j=i===T?1:0;if(v>k.max[j])k.max[j]=v}return s});
  });
}
/* Escala de color logarítmica: comença al color de la pàgina (--fons), perquè el buit sigui igual que a la vista Obres */
const RAMPA=Array.from({length:64},(_,i)=>{const t=i/63,a=[236,234,228],b=[217,212,201],c=[172,164,149],m=t<.6?[a,b,t/.6]:[b,c,(t-.6)/.4];return 'rgb('+m[0].map((v,j)=>Math.round(v+(m[1][j]-v)*m[2])).join()+')'});
const color=(v,max)=>v<=0?RAMPA[0]:RAMPA[Math.min(63,Math.round(4+59*Math.log1p(v)/Math.log1p(max)))];
/* Escala comprimida: any -> u (0..1) per trams lineals; fora dels límits s'allarga el tram del costat */
const ESC=[[MIN,0],[1400,.08],[1600,.2],[MAX+1,1]];
const tram=(i,v)=>{let k=1;while(k<ESC.length-1&&v>ESC[k][i])k++;return k};
const uA=y=>{const k=tram(0,y),[a,p]=ESC[k-1],[b,q]=ESC[k];return p+(q-p)*(y-a)/(b-a)};
const aU=u=>{const k=tram(1,u),[a,p]=ESC[k-1],[b,q]=ESC[k];return a+(b-a)*(u-p)/(q-p)};
const pend=y=>{const k=tram(0,y),[a,p]=ESC[k-1],[b,q]=ESC[k];return (q-p)/(b-a)};
u0=uA(v0);
const marge=()=>W<760?0:176, X=y=>marge()+(uA(y)-u0)/(u1-u0)*(W-marge()), Y=x=>aU(u0+(x-marge())/(W-marge())*(u1-u0));
/* Mida de la casella (anys) on cal: com a mínim 4 px */
const pas=(y=(v0+v1)/2)=>{const p=4/((W-marge())/(u1-u0)*pend(y));return [1,2,5,10,20,25,50].find(s=>s>=p)||100};
/* Marques de l'eix: primer les rodones; les fines només on hi caben */
function marques(){const m=marge(),o=[],d=W<760?52:66,ppu=(W-m)/(u1-u0);
  for(let k=1;k<ESC.length;k++){const sa=Math.max(ESC[k-1][0],v0),sb=Math.min(ESC[k][0],v1);if(sb<=sa)continue;
    const py=ppu*(ESC[k][1]-ESC[k-1][1])/(ESC[k][0]-ESC[k-1][0]),g=[1,2,5,10,25,50,100,200].find(g=>g*py>=d)||500; // un sol pas per tram
    for(let a=Math.ceil(sa/g)*g;a<=sb;a+=g){const x=X(a);if(x<m+14||x>W-14)continue;if(o.every(z=>Math.abs(z[1]-x)>=d*.8))o.push([a,x])}}
  return o}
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
  if(z===zona)z=-1;zona=z;Franja.llista();const de=FH.slice(),a=objectiu();cancelAnimationFrame(zA);
  $('#estat').textContent=z<0?t("Fes scroll per apropar-te i arrossega per moure't"):t("{0}. Clica una zona per veure'n la llista; clica el nom o prem Esc per tornar",RN[z]);
  if(de.length!==a.length||matchMedia('(prefers-reduced-motion:reduce)').matches){posaFiles(a);return demana()}
  const t0=performance.now();(function f(t){const q=Math.min(1,Math.max(0,(t-t0)/220)),e=1-(1-q)**3;posaFiles(a.map((v,i)=>de[i]+(v-de[i])*e));pinta();if(q<1)zA=requestAnimationFrame(f)})(t0);
}
const W0=()=>cv.clientWidth;
function disposa(){
  /* Amb Compositors, cada fila ha de tenir lloc per a dos carrils de barres com a mínim (un al mòbil, on el nom va a dalt) */
  {const cm=Compara.actiu(),fm=foc===0&&!cm?(W0()<760?42:45):0,ll=cv.parentElement,mp=cv.closest('.mapa');ll.style.minHeight='';if(mp)mp.style.minHeight='';
   const cal=fm?EIX+3*CAP+2*TIRA+R.length*fm:0,te=ll.clientHeight; // el bloc .mapa té alçada fixa: si cal més lloc, s'allarga tot el bloc i la llista de sota baixa
   if(cal>te&&mp){mp.style.minHeight=(mp.offsetHeight+cal-te)+'px';ll.style.minHeight=cal+'px'}}
  W=cv.clientWidth;H=cv.clientHeight;const r=devicePixelRatio||1;cv.width=W*r;cv.height=H*r;cx.setTransform(r,0,0,r,0,0);
  const h=Math.min(130,(H-EIX-3*CAP-2*TIRA)/Math.max(1,R.length));let y=EIX;fila=[];
  K.forEach((k,i)=>{k.y=y;y+=CAP;k.h=i===foc?h*R.length:TIRA;k.cos=y;y+=k.h;const b=$('#k'+i);b.style.top=k.y+'px';b.setAttribute('aria-pressed',i===foc)});
  K.h=h; if(zona>=R.length)zona=-1; posaFiles(objectiu()); const cm=Compara.actiu(); K.forEach((k,i)=>{$('#k'+i).hidden=cm});
}
function calor(s,max,y,h){
  for(let k=1;k<ESC.length;k++){const sa=Math.max(ESC[k-1][0],Math.floor(v0)),sb=Math.min(ESC[k][0],Math.ceil(v1));if(sb<=sa)continue;const p=pas((sa+sb)/2);
  for(let a=Math.floor(sa/p)*p;a<sb;a+=p){const x=Math.max(marge(),X(a)),x2=X(Math.min(a+p,MAX+1));if(x2<=x)continue;cx.fillStyle=color(taxa(s,a,a+p),max);cx.fillRect(Math.floor(x),y,Math.ceil(x2)-Math.floor(x),h)}}
}
function pinta(){
  raf=0; if(!M||!cv?.isConnected) return;
  if(Compara.actiu()) return pintaCmp();
  const tinta=V.tinta,T=R.length,m=marge(); cx.clearRect(0,0,W,H); caixes=[];
  cx.textBaseline='middle';
  K.forEach((k,i)=>{
    if(i!==foc) return calor(k.sum[T],k.max[1],k.cos,k.h);
    if(i===0)cx.globalAlpha=.4; // amb barres de compositors, la densitat de fons queda suau
    for(let t=0;t<T;t++) calor(k.sum[t],k.max[0],FY[t],FH[t]-1);
    cx.globalAlpha=1;
    /* Fila sota el ratolí, una mica més fosca: es pot clicar (a la zona eixamplada no cal) */
    if(hf>=0&&hf<T&&hf!==zona){cx.globalAlpha=.06;cx.fillStyle=V.tinta;cx.fillRect(0,FY[hf],W,FH[hf]-1);cx.globalAlpha=1}
  });
  /* Eix */
  cx.font='13px Figtree,sans-serif';cx.textAlign='center';
  for(const [a,x] of marques()){cx.fillStyle=V.suau;cx.fillText(a,x,EIX/2);cx.fillStyle='rgba(27,25,23,.12)';cx.fillRect(x,EIX,1,H-EIX)}
  cx.textAlign='left';
  const k=K[foc];
  for(let t=0;t<T;t++){
    if(m){cx.font=(t===zona?'600 ':'')+'14px Figtree,sans-serif';cx.fillStyle=t===zona||zona<0?tinta:V.suau;cx.fillText(RN[t],0,FY[t]+Math.min(FH[t],Math.max(K.h,40))/2)}
  }
  if(foc===0){barres(k,m);globus()}else noms(k,m);
  if(!m){cx.font='600 13px Figtree,sans-serif';for(let t=0;t<T;t++){const y=FY[t],w=cx.measureText(RN[t]).width;cx.fillStyle=V.fons;cx.fillRect(0,y,w+8,16);cx.fillStyle=tinta;cx.fillText(RN[t],4,y+8.5)}}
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
  cx.font='13px Figtree,sans-serif';cx.textAlign='center';
  for(const [a,x] of marques()){cx.fillStyle=V.suau;cx.fillText(a,x,EIX/2);cx.fillStyle='rgba(27,25,23,.12)';cx.fillRect(x,EIX,1,H-EIX)}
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
  if(ord.length>4)ls.push([t('i {0} més',ord.length-4),'',0]);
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
/* Compositors de l'arxiu com a barres de vida (naixement–mort), en carrils perquè cap no en trepitgi cap altra.
   Primer els que tenen més obres per escoltar; els que no hi caben es compten amb un «+N» a la dreta de la fila. */
let ESCC=null,CID=null,hb=null;
const escC=id=>{if(!ESCC){ESCC=new Map;for(const o of D.obres){let q=ESCC.get(o.c);if(!q)ESCC.set(o.c,q=[0,0]);q[0]++;if(o.grav.length)q[1]++}}return ESCC.get(id)||[0,0]};
const compA=id=>(CID??=new Map(D.compositors.map(c=>[c.id,c]))).get(id);
const tonC=id=>tons(ETAPA_DE[id]||compA(id)?.e||'segle-xx').rgb[1];
const rgba=(c,a)=>`rgba(${c.join()},${a})`;
function rodo(x,y,w,h,r){r=Math.min(r,w/2,h/2);cx.beginPath();cx.moveTo(x+r,y);cx.arcTo(x+w,y,x+w,y+h,r);cx.arcTo(x+w,y+h,x,y+h,r);cx.arcTo(x,y+h,x,y,r);cx.arcTo(x,y,x+w,y,r);cx.closePath()}
function barres(k,m){
  const cim=m?3:19;
  for(let t=0;t<R.length;t++){
    const vis=k.files[t].filter(x=>{if(!NOSTRES[x[5]])return false;const [a,b]=rang(0,x);return b>=v0&&a<=v1});
    if(!vis.length)continue;
    const gran=t===zona,fs=gran?14:12,lh=gran?24:19,n=Math.max(0,Math.floor((FH[t]-cim-3)/lh)),y0=FY[t]+cim,ocup=Array.from({length:n},()=>[]);if(n)ocup[n-1].push([W-44,W+99]); // lloc per al «+N»
    const ord=vis.map(x=>[x,escC(NOSTRES[x[5]])]).sort((p,q)=>(q[0]===sel?.x)-(p[0]===sel?.x)||q[1][1]-p[1][1]||q[1][0]-p[1][0]);
    const mx=Math.max(1,...ord.map(o=>o[1][1]));let fora=0;
    for(const [x,[,es]] of ord){
      if(!n){fora++;continue}
      cx.font=`500 ${fs}px Figtree,sans-serif`;
      const [a,b]=rang(0,x),x0=Math.max(m,X(a)),x1=Math.min(W,X(b)),s=text(0,x),tw=ample(s),tx=Math.max(m+2,Math.min(x0,W-tw-6)),l=Math.min(x0,tx)-3,r=Math.max(x1,tx+tw)+8; // prop de la vora dreta, el nom s'arrecera a l'esquerra
      const c=ocup.findIndex(o=>o.every(([p,q])=>r<=p||l>=q));
      if(c<0){fora++;continue}
      ocup[c].push([l,r]);
      const y=y0+c*lh,es2=sel?.x===x,hv=hb===x,col=tonC(NOSTRES[x[5]]),ly=y+lh-5; // nom a dalt, línia de vida fina a sota
      rodo(x0,ly,Math.max(3,x1-x0),hv||es2?4:3,2);cx.fillStyle=es2?V.verm:rgba(col,hv?1:.45+.5*Math.sqrt(es/mx));cx.fill();
      cx.font=`${hv||es2?600:500} ${fs}px Figtree,sans-serif`;const ny=y+(lh-5)/2;
      cx.strokeStyle=V.fons;cx.lineWidth=3;cx.lineJoin='round';cx.strokeText(s,tx,ny); // halo uniforme: el nom sempre sencer
      cx.fillStyle=es2?V.verm:V.tinta;cx.fillText(s,tx,ny);
      caixes.push([l+2,y,r-8-l,lh,x,0]);
    }
    if(fora){const tx='+'+fmt(fora);cx.font='12px Figtree,sans-serif';const w=ample(tx)+10,yy=n?y0+(n-1)*lh+(lh-4-15)/2:FY[t]+(FH[t]-15)/2;
      cx.fillStyle=V.fons;cx.fillRect(W-w-2,yy,w,15);cx.fillStyle=V.suau;cx.textAlign='right';cx.fillText(tx,W-7,yy+8);cx.textAlign='left'}
  }
}
/* Globus del compositor sota el ratolí: nom, anys i obres */
function globus(){
  const c=hb&&caixes.find(c=>c[4]===hb);if(!c)return;const x=hb,[n,e]=escC(NOSTRES[x[5]]);
  const l1=x[0],l2=`${x[1]}–${x[2]||''} · ${fmt(n)} ${t(n===1?'obra':'obres')}, ${fmt(e)} ${t('per escoltar')}`;
  cx.font='600 13px Figtree,sans-serif';const w1=ample(l1);cx.font='12px Figtree,sans-serif';const w2=ample(l2),bw=Math.max(w1,w2)+18,bh=40;
  let bx=Math.min(Math.max(marge()+2,c[0]),W-bw-2),by=c[1]-bh-4;if(by<EIX+2)by=c[1]+c[3]+2;
  cx.fillStyle=V.tinta;rodo(bx,by,bw,bh,4);cx.fill();
  cx.fillStyle='#fff';cx.font='600 13px Figtree,sans-serif';cx.fillText(l1,bx+9,by+13);cx.fillStyle='#d9d4c9';cx.font='12px Figtree,sans-serif';cx.fillText(l2,bx+9,by+29);
}
const slug=s=>net(s).replace(/ł/g,'l').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const demana=()=>{raf||=requestAnimationFrame(pinta)};
/* La vista es guarda en u (escala comprimida); v0 i v1 en són els anys */
const SMIN=.012;
function vistaU(a,b){let s=Math.min(1,Math.max(SMIN,b-a));if(s!==b-a){const c=(a+b)/2;a=c-s/2}a=Math.max(0,Math.min(1-s,a));u0=a;u1=a+s;v0=aU(u0);v1=aU(u1);demana();Franja.brush();Crono.posaPer(u0<=.0005&&u1>=.9995?null:v0,v1)}
const vista=(a,b)=>vistaU(uA(a),uA(b));
function zoom(f,x){const m=marge(),uc=u0+(Math.max(m,x)-m)/(W-m)*(u1-u0),s=Math.min(1,Math.max(SMIN,(u1-u0)*f)),q=(uc-u0)/(u1-u0);vistaU(uc-q*s,uc-q*s+s)}
function volaU(a,b){
  cancelAnimationFrame(anim); if(matchMedia('(prefers-reduced-motion:reduce)').matches) return vistaU(a,b);
  const a0=u0,b0=u1,t0=performance.now();(function pas(t){const q=Math.min(1,Math.max(0,(t-t0)/450)),e=1-(1-q)**3;vistaU(a0+(a-a0)*e,b0+(b-b0)*e);if(q<1)anim=requestAnimationFrame(pas)})(t0);
}
const vola=(a,b)=>volaU(uA(a),uA(b));
const idiomes=n=>n?t(n===1?'Article a la Viquipèdia en 1 idioma':'Article a la Viquipèdia en {0} idiomes',n):t('Sense article a la Viquipèdia');
/* Barra de filtres */
function aplica(){
  clauF0=clauF();
  if(zona>=0)$('#estat').textContent=t("Fes scroll per apropar-te i arrossega per moure't"); zona=-1; reomple(); if(sel&&!passa(sel.k,sel.x)){sel=null;$('#fitxa').hidden=true;history.replaceState(null,'',Crono.amb('#/cronologia/compositors'))}
  Crono.sincro();
  K.forEach((k,i)=>{$('#k'+i+' small').textContent=fmt(k.n)}); $('#buit').hidden=Compara.actiu()?filesCmp().length>0:K[foc].n>0;
  disposa(); demana(); Franja.refa();
}
function filtres(){Crono.munta($('#barra'),'compositors',aplica)}
document.addEventListener('pointerdown',e=>{const d=$('#f-terr');if(d?.open&&!d.contains(e.target))d.open=false;if(zona>=0&&cv?.isConnected&&!e.target.closest('.llenc'))triaZona(-1)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&zona>=0&&cv?.isConnected&&!e.target.closest?.('input,select,details')){triaZona(-1)}});
/* Fitxa lateral */
function obreFitxa(html){const f=$('#fitxa');f.innerHTML='<button class="tanca" aria-label="'+t('Tanca')+'">×</button>'+html;f.hidden=false;f.scrollTop=0}
function tria(k,x,mou){
  if(!passa(k,x)){F.terr=null;F.sexe='';F.min=0;aplica()}
  sel={k,x}; if(foc!==k){foc=k;disposa()}
  if(mou){const [a,b]=rang(k,x);const e=k===1?30:25,s=b-a+2*e,u=W-marge(),q=W<760?1:u/Math.max(u-340,u/3);vola(a-e,a-e+s*q)}
  const id=qid(k,x),tn=t(M.terr[pers(k,x)[3]]),wd=`<a href="https://www.wikidata.org/wiki/${id}" target="_blank" rel="noopener">Wikidata</a>`;
  if(k===1){const c=M.comp[x[2]];
    obreFitxa(`<h2>${x[0]}</h2><p>${t('{0}, de {1}',x[1],`<a href="#/cronologia/compositors/${c[5]}">${c[0]}</a>`)}</p>${OBRA[id]?`<p><a class="escolta" href="#/obra/${OBRA[id]}">${t("Escolta'n versions")}</a></p>`:''}<p class="fonts">${wd}</p>`);
  }else{
    const anys=`${x[1]}–${x[2]||''}`;
    if(k===0){const j=M.comp.indexOf(x),o=M.obres.filter(w=>w[2]===j).sort((a,b)=>a[1]-b[1]);
      obreFitxa(`<h2>${x[0]}</h2><p>${anys}, ${tn}</p><p>${idiomes(x[7])}</p>${NOSTRES[id]?`<p><a class="escolta" href="#/compositor/${NOSTRES[id]}">${t('Obres per escoltar')}</a></p>`:''}${o.length?`<h3>${o.length===1?t('1 obra amb data'):t('{0} obres amb data',fmt(o.length))}</h3><ul>${o.slice(0,400).map(w=>`<li><span>${w[1]}</span><a href="#/cronologia/compositors/${w[4]}">${w[0]}</a></li>`).join('')}</ul>`:'<p>'+t('Wikidata no en té cap obra amb data.')+'</p>'}<p class="fonts">${x[6]?`<a href="https://imslp.org/wiki/${encodeURI(x[6])}" target="_blank" rel="noopener">${t('Partitures a IMSLP')}</a>`:''} ${wd}</p>`);
    }else{const n=I[slug(x[0])];
      obreFitxa(`<h2>${x[0]}</h2><p>${anys}, ${tn}</p><p>${t(x[6])}</p><p>${idiomes(x[7])}</p>${n?`<p><a class="escolta" href="#/interpret/${n.id}">${t('Gravacions per escoltar')}</a></p>`:''}<p class="fonts">${wd}</p>`)}
  }
  demana();
}
function cella(k,ti,any){
  const p=pas(any),a=Math.floor(any/p)*p,b=Math.min(a+p,MAX+1),l=K[k].files[ti].filter(x=>{const [i,f]=rang(k,x);return i<b&&f>a});
  sel=null; demana();
  obreFitxa(`<h2>${RN[ti]}</h2><p>${p===1?a:a+'–'+(b-1)}: ${fmt(l.length)} ${K[k].un}</p><ul>${l.slice(0,150).map(x=>`<li><span>${x[1]}</span><a href="#/cronologia/compositors/${k===2?'i':''}${qid(k,x)}">${text(k,x)}</a></li>`).join('')}</ul>${l.length>150?`<p class="fonts">${t("Només hi surten els 150 primers. Apropa't per veure'n menys alhora.")}</p>`:''}`);
}
const troba=(x,y)=>{let m=null;for(const c of caixes)if(x>=c[0]&&x<=c[0]+c[2]&&y>=c[1]&&y<=c[1]+c[3]&&(!m||c[2]<m[2]))m=c;return m};
const lloc=(x,y)=>{if(Compara.actiu()||x<marge())return -1;return filaDe(y)};
/* El nom del territori: a l'esquerra en escriptori, a dalt de la fila en mòbil */
const nomFila=(x,y)=>{if(Compara.actiu())return -1;const t=filaDe(y);if(t<0)return -1;const m=marge();if(m)return x<m?t:-1;cx.font='600 13px Figtree,sans-serif';return x<=cx.measureText(RN[t]).width+8&&y<=FY[t]+18?t:-1};
function gestos(){
  const P=new Map();let mogut=0,d0=0;
  const pos=e=>{const r=cv.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]};
  cv.addEventListener('wheel',e=>{e.preventDefault();cancelAnimationFrame(anim);const u=e.deltaMode===1?18:1,dx=e.deltaX*u,dy=e.deltaY*u;
    if(Math.abs(dx)>Math.abs(dy)||e.shiftKey){const d=(dx||dy)*(u1-u0)/(W-marge());vistaU(u0+d,u1+d)}
    else zoom(Math.exp(Math.max(-120,Math.min(120,dy))*(e.ctrlKey?.012:.0025)),pos(e)[0])},{passive:false});
  cv.onpointerdown=e=>{cancelAnimationFrame(anim);try{cv.setPointerCapture(e.pointerId)}catch{}P.set(e.pointerId,pos(e));if(P.size===1)mogut=0;else{mogut=99;const [a,b]=[...P.values()];d0=Math.abs(a[0]-b[0])}};
  cv.onpointermove=e=>{
    const q=pos(e),a=P.get(e.pointerId);
    if(!a&&Compara.actiu()){if(e.pointerType!=='mouse')return;const n=propera(...q),c=n?null:troba(...q);cv.style.cursor=n||c?.[5]===0?'pointer':'grab';
      if(n?.w!==hc?.w){hc=n;demana()}$('#estat').textContent=n?`${n.w[0]}, ${anyW(n.w)}`:c?.[5]===0?text(0,c[4]):'';return}
    if(!a){if(e.pointerType!=='mouse')return;{const f=matchMedia('(hover:hover)').matches?filaDe(q[1]):-1;if(f!==hf){hf=f;demana()}}const c=troba(...q),ti=lloc(...q);cv.style.cursor=c||ti>=0||nomFila(...q)>=0?'pointer':'grab';{const h=c?.[5]===0&&foc===0?c[4]:null;if(h!==hb){hb=h;demana()}}
      const st=$('#estat');if(c)st.textContent=text(c[5],c[4])+', '+c[4][1]+(c[5]===1?'':'–'+(c[4][2]||''));
      else if(ti>=0){const yq=Y(q[0]),p=pas(yq),i=Math.floor(yq/p)*p,n=taxa(K[foc].sum[ti],i,i+p);st.textContent=`${RN[ti]}, ${p===1?i:i+'–'+(i+p-1)}: `+(foc===1?fmt(Math.round(n*p))+' '+t('obres'):fmt(Math.round(n))+' '+K[foc].un+' '+t('en vida')+(p===1?'':' '+t('de mitjana')))}
      else st.textContent='';return}
    if(P.size===1){const d=(a[0]-q[0])*(u1-u0)/(W-marge());mogut+=Math.abs(a[0]-q[0])+Math.abs(a[1]-q[1]);if(mogut>4){vistaU(u0+d,u1+d);cv.style.cursor='grabbing'}P.set(e.pointerId,q)}
    else{P.set(e.pointerId,q);const [m,n]=[...P.values()],d=Math.max(10,Math.abs(m[0]-n[0]));if(d0>10)zoom(d0/d,(m[0]+n[0])/2);d0=d}
  };
  cv.onpointerup=e=>{const q=pos(e);P.delete(e.pointerId);
    if(mogut<=4&&!P.size&&Compara.actiu()){const p=propera(...q),c=p?null:troba(...q);
      if(p){if(e.pointerType!=='mouse'&&hc?.w!==p.w){hc=p;demana();return}hc=p;history.replaceState(null,'',Crono.amb('#/cronologia/compositors/'+p.w[4]));tria(1,p.w);return}
      if(c?.[5]===0){history.replaceState(null,'',Crono.amb('#/cronologia/compositors/'+c[4][5]));tria(0,c[4])}else if(hc){hc=null;demana()}return}
    if(mogut<=4&&!P.size){const nf=nomFila(...q);if(nf>=0)return triaZona(nf);const c=troba(...q),t=lloc(...q);if(t>=0&&t!==zona&&!c)return triaZona(t);if(c){const h='#/cronologia/compositors/'+(c[5]===2?'i':'')+qid(c[5],c[4]);history.replaceState(null,'',Crono.amb(h));tria(c[5],c[4])}else if(t>=0)cella(foc,t,Math.floor(Y(q[0])))}};
  cv.onpointerleave=e=>{if(hf>=0||hb){hf=-1;hb=null;demana()}if(Compara.actiu()&&e.pointerType==='mouse'&&hc){hc=null;demana()}if(!P.size)$('#estat').textContent=t("Fes scroll per apropar-te i arrossega per moure't")};
  cv.onpointercancel=e=>P.delete(e.pointerId);
  cv.onkeydown=e=>{
    if(Compara.actiu()&&FC.length&&/^(Arrow(Left|Right|Up|Down)|Enter)$/.test(e.key)){e.preventDefault();
      if(!hc){const f=FC.find(f=>f.ob.length);if(f)hc={f,w:f.ob.find(z=>z[1]>=v0)||f.ob[0]}}
      else if(e.key==='Enter'){tria(1,hc.w);return}
      else{const f=hc.f;let j=f.ob.indexOf(hc.w);
        if(e.key==='ArrowLeft'||e.key==='ArrowRight'){j=Math.max(0,Math.min(f.ob.length-1,j+(e.key==='ArrowRight'?1:-1)));hc={f,w:f.ob[j]}}
        else{const k=Math.max(0,Math.min(FC.length-1,FC.indexOf(f)+(e.key==='ArrowDown'?1:-1))),g=FC[k];if(g.ob.length){const y=hc.w[1];hc={f:g,w:g.ob.reduce((p,q)=>Math.abs(q[1]-y)<Math.abs(p[1]-y)?q:p)}}}}
      if(hc){const px=X(hc.w[1]+.5);if(px<marge()+20||px>W-20){const s=u1-u0,c=uA(hc.w[1]);vistaU(c-s/2,c+s/2)}$('#estat').textContent=`${hc.w[0]}, ${anyW(hc.w)}`}demana();return}
    const s=u1-u0,c=(marge()+W)/2;const f={ArrowLeft:()=>vistaU(u0-s*.15,u1-s*.15),ArrowRight:()=>vistaU(u0+s*.15,u1+s*.15),'+':()=>zoom(.7,c),'-':()=>zoom(1.4,c),'0':()=>vola(MIN,MAX+1)}[e.key];if(f){e.preventDefault();f()}};
}
function encaixa(){const l=filesCmp();if(!l.length)return;const a=Math.min(...l.map(i=>M.comp[i][1])),b=Math.max(...l.map(i=>fi(M.comp[i])));const e=Math.max(4,(b-a)*.04);vola(a-e,b+e)}
function canviCmp(){cmpClau=Compara.ids.join();sel=null;hc=null;$('#fitxa').hidden=true;aplica();if(Compara.actiu())encaixa()}
/* Franja del temps (obres de l'arxiu amb any, per època) i llista dels compositors de l'arxiu del període.
   La franja mostra la vista com un període: arrossegar-hi el tria; arrossegar-lo el mou; la roda, el pessic i +/− del gràfic el mouen. */
const Franja=(()=>{
  let fcv,fx,FW=0,mode=null,ini=0,off=0,ux=0,tL=0,PA=null,L=[],pint=0,ob=null,tot=new Set;let CI=null;
  const ci=id=>(CI??=new Map(D.compositors.map(c=>[c.id,c]))).get(id);
  const passaC=c=>!!c&&(!F.terr||F.terr.has(c.t??-1))&&(F.sexe===''||(c.dona?1:0)===F.sexe)&&(!Compara.actiu()||Compara.ids.includes(c.id));
  const terrZona=()=>zona>=0&&!PC&&!Compara.actiu()?M.terr.indexOf(R[zona]):-1;
  const e$=s=>document.getElementById(s);
  /* Obres datades per any i època, segons els filtres */
  let clauA='',ANY=null;
  function anys(){const k=[F.terr&&[...F.terr].join(),F.sexe,Compara.ids.join()].join('|');if(k===clauA)return ANY;clauA=k;ANY=new Map;
    for(const o of D.obres){if(!o.any)continue;const c=ci(o.c);if(!passaC(c))continue;const e=epO(o)||'segle-xx';let p=ANY.get(o.any);if(!p)ANY.set(o.any,p={});p[e]=(p[e]||0)+1}
    return ANY}
  function pinta(){
    if(!fcv?.isConnected)return;const m=marge();e$('fr').style.marginLeft=e$('fr-eix').style.marginLeft=m+'px';
    const w=dibuixa(fcv,e$('fr-eix'));if(!w)return;FW=w;brush();
  }
  /* Pinta la franja en un llenç (també el de la vista Obres) i en torna l'amplada */
  function dibuixa(fcv,eix){
    const fx=fcv.getContext('2d'),w=fcv.clientWidth,h=fcv.clientHeight,r=devicePixelRatio||1;if(!w)return 0;fcv.width=w*r;fcv.height=h*r;fx.setTransform(r,0,0,r,0,0);
    /* Píxel a píxel: als trams comprimits un píxel aplega diversos anys, i es fa la mitjana */
    const px=new Map;for(const [y,p] of anys()){const x=Math.floor(uA(y)*w);if(x<0||x>=w)continue;let q=px.get(x);if(!q)px.set(x,q={n:Math.max(1,1/(pend(y)*w)),w:Math.max(1,Math.ceil(uA(y+1)*w)-x),m:{}});for(const e in p)q.m[e]=(q.m[e]||0)+p[e]}
    let mx=1;
    for(const q of px.values()){let t=0;for(const e in q.m)t+=q.m[e]/q.n;mx=Math.max(mx,t)}
    fx.clearRect(0,0,w,h);const ord=ETAPES.map(e=>e.id);
    for(const [x,q] of px){let y0=h;for(const e of ord){const v=q.m[e]/q.n;if(!v)continue;const hh=Math.max(1,Math.sqrt(v/mx)*(h-2));fx.fillStyle=`rgb(${tons(e).rgb[1].join()})`;fx.fillRect(x,y0-hh,q.w,hh);y0-=hh}}
    let ul=-99;eix.innerHTML=[1100,1200,1300,1400,1500,1600,1650,1700,1750,1800,1850,1900,1950,2000].filter(y=>{const x=uA(y)*w;if(x<14||x-ul<40||x>w-14)return false;ul=x;return true}).map(y=>`<span style="left:${(uA(y)*w).toFixed(1)}px">${y}</span>`).join('');
    return w;
  }
  const ple=()=>u0<=.0005&&u1>=.9995;
  function brush(){
    if(!fcv?.isConnected)return;const s=e$('fr-sel');s.hidden=ple();s.style.left=(u0*FW).toFixed(1)+'px';s.style.width=Math.max(2,(u1-u0)*FW).toFixed(1)+'px';
    const ep=e$('fr-ep');ep.querySelectorAll('button').forEach(b=>{const e=ETAPES.find(x=>x.id===b.dataset.ep);b.setAttribute('aria-pressed',e?Math.abs(u0-uA(Math.max(MIN,e.a)))<.003&&Math.abs(u1-uA(Math.min(MAX+1,e.b)))<.003:ple())});
    clearTimeout(tL);tL=setTimeout(llista,180);
  }
  const uX=e=>{const r=fcv.getBoundingClientRect();return Math.max(0,Math.min(1,(e.clientX-r.left)/r.width))};
  function munta(){
    fcv=e$('fr-cv');fx=fcv.getContext('2d');const fr=e$('fr');
    e$('fr-ep').innerHTML=`<button data-ep="">${t('Tot')}</button>`+ETAPES.map(e=>`<button data-ep="${e.id}">${e.nom}</button>`).join('');
    e$('fr-ep').onclick=ev=>{const b=ev.target.closest('button');if(!b)return;const e=ETAPES.find(x=>x.id===b.dataset.ep);e?vola(Math.max(MIN,e.a),Math.min(MAX+1,e.b)):volaU(0,1)};
    fr.onpointerdown=e=>{cancelAnimationFrame(anim);try{fr.setPointerCapture(e.pointerId)}catch{}const u=uX(e);ux=e.clientX;if(!ple()&&u>=u0&&u<=u1){mode='mou';off=u-u0;fr.style.cursor='grabbing'}else{mode='nou';ini=u}};
    fr.onpointermove=e=>{const u=uX(e);if(!mode){fr.style.cursor=!ple()&&u>=u0&&u<=u1?'grab':'crosshair';return}
      if(mode==='mou'){const s=u1-u0;vistaU(u-off,u-off+s)}else if(Math.abs(e.clientX-ux)>4)vistaU(Math.min(ini,u),Math.max(ini,u))};
    fr.onpointerup=e=>{if(mode==='nou'&&Math.abs(e.clientX-ux)<=4){const s=ple()?.1:u1-u0;volaU(ini-s/2,ini+s/2)}mode=null;fr.style.cursor=''};
    fr.onpointercancel=()=>{mode=null};
    e$('fr-l').onclick=ev=>{const t=ev.target.closest('[data-tot]');if(t){tot.add(t.dataset.tot);obre(t.dataset.tot);return}
      const b=ev.target.closest('.fr-cb');if(!b)return;const id=b.dataset.c,ant=ob;ob=ob===id?null:id;if(ant)obre(ant);if(ob)obre(ob)};
    new IntersectionObserver(e=>{if(e[0].isIntersecting)mes()},{rootMargin:'600px'}).observe(e$('fr-mes'));
    /* Línia a l'any sota el cursor: qui hi coincideix */
    const tb=e$('fr-taula'),cur=e$('fr-cur');
    tb.onpointermove=ev=>{if(ev.pointerType!=='mouse'||!PA)return;const r=e$('fr-esc').getBoundingClientRect(),t=tb.getBoundingClientRect(),x=ev.clientX-r.left;if(x<0||x>r.width||matchMedia('(max-width:760px)').matches){cur.hidden=true;return}
      const [a,b]=PA,y=Math.round(aU(uA(a)+x/r.width*(uA(b+1)-uA(a))));cur.hidden=false;cur.style.left=(ev.clientX-t.left)+'px';cur.firstChild.textContent=y};
    tb.onpointerleave=()=>{cur.hidden=true};
    lligaCat();pinta();
  }
  /* Llista: compositors de l'arxiu amb obres al període; les obres sense any compten per la vida del compositor */
  const per=()=>[Math.max(MIN,Math.round(v0)),Math.min(new Date().getFullYear(),Math.round(v1)-1)];
  const dins=(o,c,a,b)=>o.any?o.any>=a&&o.any<=b:c.neix&&(c.mor||c.neix)>=a&&c.neix<=b;
  function llista(){
    if(!fcv?.isConnected)return;const [a,b]=per(),zt=terrZona(),k=new Map;let n=0;
    for(const o of D.obres){const c=ci(o.c);if(!passaC(c)||(zt>=0&&c.t!==zt)||!dins(o,c,a,b))continue;const q=k.get(o.c)||k.set(o.c,[0,0]).get(o.c);q[0]++;if(o.grav.length)q[1]++;n++}
    L=D.compositors.filter(c=>k.has(c.id)&&!c.anonim).map(c=>({c,k:k.get(c.id)})).sort((p,q)=>(p.c.neix||9e3)-(q.c.neix||9e3)||p.c.curt.localeCompare(q.c.curt,'ca'));
    PA=[a,b];if(ob&&!k.has(ob))ob=null;
    e$('fr-tit').textContent=`${t("A l'arxiu, del {0} al {1}",a,b)}${zt>=0?' · '+t(M.terr[zt]):''}`;
    e$('fr-n').textContent=L.length?`${fmt(L.length)} ${t(L.length===1?'compositor/a':'compositors/es')} · ${fmt(n)} ${t(n===1?'obra':'obres')}. ${t('Les obres sense any compten pels anys de vida del compositor o compositora.')}`:t('Cap compositor ni compositora de l\'arxiu en aquest període amb aquests filtres.');
    const cat=VL==='cat';e$('fr-cat').hidden=!cat;e$('fr-taula').hidden=cat;e$('fr-mes').hidden=cat;
    document.querySelectorAll('.fr-vt button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.vl===VL));
    if(cat){e$('fr-l').innerHTML='';pint=L.length;cataleg();return}
    escala();e$('fr-l').innerHTML='';pint=0;mes();
  }
  /* Eix de la llista: la mateixa escala comprimida que el gràfic, entre els límits del període */
  const pU=y=>{const [a,b]=PA,ua=uA(a),ub=uA(b+1);return (uA(y)-ua)/(ub-ua||1)*100};
  function escala(){const el=e$('fr-esc'),w=el.clientWidth||300,[a,b]=PA,o=[];
    const ppu=w/(uA(b+1)-uA(a)||1);
    for(let k=1;k<ESC.length;k++){const sa=Math.max(ESC[k-1][0],a),sb=Math.min(ESC[k][0],b);if(sb<sa)continue;const py=ppu*(ESC[k][1]-ESC[k-1][1])/(ESC[k][0]-ESC[k-1][0]),g=[1,2,5,10,25,50,100,200].find(g=>g*py>=64)||500; // un sol pas per tram
      for(let y=Math.ceil(sa/g)*g;y<=sb;y+=g){const x=pU(y)*w/100;if(x<16||x>w-16)continue;if(o.every(z=>Math.abs(z[1]-x)>=52))o.push([y,x])}}
    el.innerHTML=o.map(([y])=>`<span style="left:${pU(y).toFixed(2)}%">${y}</span>`).join('')}
  const barra=c=>{const [a,b]=PA,n=c.neix||a,m=c.mor||c.neix||b,x=Math.max(a,n),y=Math.min(b+1,m+1),l=pU(x);return {st:`left:${l.toFixed(2)}%;width:${Math.max(1,pU(y)-l).toFixed(2)}%`,cl:(n<a?' esq':'')+(m>b?' dre':'')}};
  const fila=({c,k:[n,e]})=>{const br=barra(c);return `<li class="fr-c" data-li="${c.id}"><button class="fr-cb" data-c="${c.id}" aria-expanded="${ob===c.id}"><span class="fr-q"><span class="fr-n">${c.nom}</span><span class="fr-a">${vida(c)}</span></span><span class="fr-b e-${ETAPA_DE[c.id]||c.e||'segle-xx'}"><i class="${br.cl}" style="${br.st}"></i></span><span class="fr-k"><b>${fmt(n)} ${t(n===1?'obra':'obres')}</b><small>${fmt(e)} ${t(e===1?'escoltable':'escoltables')}</small></span></button>${ob===c.id?obres(c):''}</li>`};
  function obres(c){const [a,b]=PA,l=D.obres.filter(o=>o.c===c.id&&dins(o,c,a,b)).sort((p,q)=>(p.any||9e3)-(q.any||9e3)||p.titol.localeCompare(q.titol,'ca')),m=tot.has(c.id)?l:l.slice(0,60);
    return `<div class="fr-o"><p class="fr-ca"><a href="#/compositor/${c.id}">${t('Fitxa de {0}',c.curt)}</a></p><ul>${m.map(o=>`<li${o.grav.length?'':' data-sv'}><small>${o.any?(o.aprox?'c. ':'')+o.any:''}</small><a href="#/obra/${o.id}">${o.titol}</a></li>`).join('')}${l.length>m.length?`<li><button class="fr-mes" data-tot="${c.id}">${t('Mostra les {0} obres',fmt(l.length))}</button></li>`:''}</ul></div>`}
  function obre(id){const li=document.querySelector(`.fr-c[data-li="${CSS.escape(id)}"]`),x=L.find(z=>z.c.id===id);if(li&&x)li.outerHTML=fila(x)}
  function mes(){if(pint>=L.length)return;const n=pint?200:80;e$('fr-l').insertAdjacentHTML('beforeend',L.slice(pint,pint+n).map(fila).join(''));pint+=n}
  /* Vista «Catàleg»: franges plegables època › compositor › obres, dins el mateix període i amb els mateixos filtres */
  let VL=(()=>{try{return localStorage.cronoLlista==='cat'?'cat':'vida'}catch{return 'vida'}})();
  const OBC=new Set,CTL={},nat=new Intl.Collator('ca',{numeric:true}).compare;
  const XEV='<svg class="pl-xev" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3.5 10.5 8 6 12.5"/></svg>';
  const xifra=(n,e)=>`${fmt(n)} ${t(n===1?'obra':'obres')}<span class="pl-sep"> · </span>${fmt(e)} ${t(e===1?'escoltable':'escoltables')}`;
  const durM=o=>{const l=o.grav.map(g=>g.dur||0).filter(Boolean).sort((p,q)=>p-q);return l.length?l[l.length>>1]:0};
  const durT=s=>{const m=Math.round(s/60);return !s?'':m<1?'<1 min':m<60?m+' min':Math.floor(m/60)+' h'+(m%60?' '+m%60+' min':'')};
  const ORD=[['any',t('Any ↑')],['any-',t('Any ↓')],['cat',t('Catàleg')],['dur',t('Durada ↑')],['dur-',t('Durada ↓')],['tit',t('Títol A–Z')]];
  const CMP={any:(p,q)=>(!p.any)-(!q.any)||p.any-q.any||nat(p.cat,q.cat),cat:(p,q)=>(!p.cat)-(!q.cat)||nat(p.cat,q.cat)||nat(p.titol,q.titol),dur:(p,q)=>(!p.d)-(!q.d)||p.d-q.d,tit:(p,q)=>nat(p.titol,q.titol)};
  function obresCat(c){
    const [a,b]=PA,s=CTL[c.id]||={t:'',r:'any'},tota=D.obres.filter(o=>o.c===c.id&&dins(o,c,a,b)).map(o=>Object.assign(o,{d:durM(o)})),tipus=[...new Set(tota.map(o=>o.genere).filter(Boolean))].sort(nat);
    let l=tota.filter(o=>!s.t||o.genere===s.t);const k=s.r.replace('-',''),inv=s.r.endsWith('-');l.sort(CMP[k]);
    if(inv){const te=o=>k==='any'?o.any:o.d;l=[...l.filter(te).reverse(),...l.filter(o=>!te(o))]}
    const sel=(k,et,ops,v)=>`<label class="pl-sel"><span>${et}:</span><select data-ctl="${k}" data-c="${c.id}">${ops.map(([x,n])=>`<option value="${x}"${x===v?' selected':''}>${n}</option>`).join('')}</select></label>`;
    return `<div class="pl-obres"><div class="pl-ctl">${tipus.length>1?sel('t',t('Tipus'),[['',t('Tots')+' ('+tota.length+')'],...tipus.map(g=>[g,t(g)+' ('+tota.filter(o=>o.genere===g).length+')'])],s.t):''}${sel('r',t('Ordre'),ORD,s.r)}<a class="pl-fitxa" href="#/compositor/${c.id}">${t('Fitxa de {0}',c.curt)}</a></div>
      <ul>${l.map(o=>`<li><a href="#/obra/${o.id}"><span class="pl-o-t">${o.titol}</span><span class="pl-o-d">${[o.cat,o.any?(o.aprox?'c. ':'')+o.any:'',durT(o.d)].filter(Boolean).join('<span class="pl-sep"> · </span>')}</span><span class="pl-o-s${o.grav.length?' si':''}" ${o.grav.length?`title="${t('Es pot escoltar')}" aria-label="${t('Es pot escoltar')}"`:'aria-hidden="true"'}></span></a></li>`).join('')||'<li class="pl-buit">'+t('Cap obra amb aquests filtres.')+'</li>'}</ul></div>`}
  function cataleg(){
    const per=new Map;for(const x of L){const e=ETAPA_DE[x.c.id]||x.c.e||'segle-xx';(per.get(e)||per.set(e,[]).get(e)).push(x)}
    e$('fr-cat').innerHTML=ETAPES.filter(e=>per.has(e.id)).map(e=>{const l=per.get(e.id),n=l.reduce((t,x)=>t+x.k[0],0),es=l.reduce((t,x)=>t+x.k[1],0),k='e:'+e.id,ob=OBC.has(k);
      return `<section class="pl-e${ob?' obert':''}"><button class="pl-fr" data-pk="${k}" aria-expanded="${ob}">${XEV}<span class="pl-nom">${e.nom}</span><span class="pl-dat">${e.a>MIN?e.a:''} — ${e.b<2030?e.b:''}</span><span class="pl-n">${xifra(n,es)}</span></button>${ob?`<div class="pl-dins">${l.map(({c,k:[cn,ce]})=>{const kk='c:'+c.id,o2=OBC.has(kk);return `<section class="pl-c${o2?' obert':''}"><button class="pl-fr" data-pk="${kk}" aria-expanded="${o2}">${XEV}<span class="pl-nom">${c.nom}</span><span class="pl-dat">${vida(c)}</span><span class="pl-n">${xifra(cn,ce)}</span></button>${radioC(c)}${o2?obresCat(c):''}</section>`}).join('')}</div>`:''}</section>`}).join('')||'<p class="fr-sub">'+t('Cap compositor ni compositora de l\'arxiu en aquest període amb aquests filtres.')+'</p>'}
  function lligaCat(){const el=e$('fr-cat');
    el.onclick=ev=>{const b=ev.target.closest('[data-pk]');if(!b)return;const k=b.dataset.pk;OBC.has(k)?OBC.delete(k):OBC.add(k);cataleg();el.querySelector(`[data-pk="${CSS.escape(k)}"]`)?.focus({focusVisible:false,preventScroll:true})};
    el.onchange=ev=>{const s=ev.target.closest('[data-ctl]');if(!s)return;(CTL[s.dataset.c]||={t:'',r:'any'})[s.dataset.ctl]=s.value;cataleg();el.querySelector(`[data-ctl="${s.dataset.ctl}"][data-c="${CSS.escape(s.dataset.c)}"]`)?.focus()};
    document.querySelector('.fr-vt').onclick=ev=>{const b=ev.target.closest('[data-vl]');if(!b||b.dataset.vl===VL)return;VL=b.dataset.vl;try{localStorage.cronoLlista=VL}catch{}llista()}}
  return {munta,pinta,brush,llista,dibuixa,refa(){clauA='';pinta();clearTimeout(tL);llista()}};
})();
function pagina(id){
  if(cv?.isConnected){if(Compara.ids.join()!==cmpClau){Compara.munta($('#m-cmp'),canviCmp);canviCmp()}
    /* L'adreça ha canviat amb la vista oberta: s'hi posa el període i els filtres que porti */
    const p=Crono.per,cf=clauF();if(p&&(Math.round(v0)!==p[0]||Math.round(v1)!==p[1]))vistaU(uA(p[0]),uA(p[1]));if(cf!==clauF0){clauF0=cf;aplica()}
    if(id)va(id);return t('Cronologia')}
  main.innerHTML=`<div class="mapa">${Crono.cap('compositors',`<p id="estat">${t("Fes scroll per apropar-te i arrossega per moure't")}</p><div class="zooms"><button id="z-mes" aria-label="${t('Apropa')}">+</button><button id="z-menys" aria-label="${t('Allunya')}">−</button><button id="z-tot">${t('Tot')}</button></div>`)}
  <div class="cr-fl" id="cr-fl"><div id="m-cmp"></div><div id="barra"></div></div>
  <div class="fr-m"><div class="fr-cap"><div class="fr-e" id="fr-ep" role="group" aria-label="${t('Èpoques')}"></div><span class="fr-aj">${t("Obres de l'arxiu amb any. Arrossega-hi per triar un període.")}</span></div><div class="fr" id="fr" role="group" aria-label="${t('Franja del temps: arrossega per triar el període del gràfic')}"><canvas id="fr-cv" aria-hidden="true"></canvas><div class="fr-sel" id="fr-sel" hidden></div></div><div class="fr-eix" id="fr-eix"></div></div>
  <div class="llenc"><p id="buit" hidden>${t('Ningú no compleix aquests filtres. Treu-ne algun o baixa la popularitat.')}</p><canvas id="cv" tabindex="0" role="img" aria-label="${t("Mapa de calor per territori i any. Fletxes per moure's, més i menys per fer zoom.")}"></canvas>${K.map((k,i)=>`<button class="tipus" id="k${i}" data-k="${i}"></button>`).join('')}<aside id="fitxa" hidden></aside></div>
  <p class="nota-mapa">${t("En vermell, el que ja pots escoltar aquí. Com més fosc, més gent viva o més obres aquell any (escala logarítmica). Territori de naixement, amb les fronteres d'avui. Popularitat: en quants idiomes tenen article a la Viquipèdia; les obres segueixen el seu compositor o compositora. Dades de Wikidata: hi falten coses, sobretot fora d'Europa.")}</p></div>
  <section class="fr-ll" id="fr-ll"><div class="fr-llcap"><h2 id="fr-tit"></h2><div class="tria fr-vt" role="group" aria-label="${t('Vista de la llista')}"><button data-vl="vida">${t('Línies de vida')}</button><button data-vl="cat">${t('Catàleg')}</button></div></div><p class="fr-sub" id="fr-n"></p><div class="pl-llista" id="fr-cat" hidden></div><div class="fr-taula" id="fr-taula"><div class="fr-cap2" aria-hidden="true"><span></span><div class="fr-esc" id="fr-esc"></div><span></span></div><ol class="fr-l" id="fr-l"></ol><div class="fr-cur" id="fr-cur" hidden><span></span></div></div><div id="fr-mes"></div></section>`;
  cv=$('#cv');cx=cv.getContext('2d');
  carrega().then(()=>Promise.all(['400 13px Figtree','500 13px Figtree','600 13px Figtree','500 15px Figtree','500 20px "Bodoni Moda"'].map(f=>document.fonts.load(f).catch(()=>{})))).then(()=>document.fonts.ready).then(()=>{
    if(!cv.isConnected)return; amples.clear(); colors();
    K.forEach((k,i)=>{const b=$('#k'+i);b.innerHTML=`${k.nom} <small>${fmt(M[k.id].length)}</small>`;b.onclick=()=>{foc=i;sel=null;$('#fitxa').hidden=true;aplica()}});
    $('#z-mes').onclick=()=>zoom(.6,(marge()+W)/2);$('#z-menys').onclick=()=>zoom(1.6,(marge()+W)/2);$('#z-tot').onclick=()=>vola(MIN,MAX+1);
    $('#fitxa').onclick=e=>{if(e.target.closest('.tanca')){$('#fitxa').hidden=true;sel=null;history.replaceState(null,'',Crono.amb('#/cronologia/compositors'));demana()}};
    gestos(); Franja.munta(); if(Crono.per)vistaU(uA(Crono.per[0]),uA(Crono.per[1])); new ResizeObserver(()=>{if(cv.isConnected){disposa();demana();Franja.pinta()}}).observe(cv); filtres(); Compara.munta($('#m-cmp'),canviCmp); cmpClau=Compara.ids.join(); aplica(); if(id)va(id); else if(Compara.actiu()&&!Crono.per)encaixa();
  }).catch(e=>{console.error(e);$('#estat').textContent=t("No s'han pogut carregar les dades. Torna a carregar la pàgina.")});
  return t('Cronologia');
}
function va(id){if(id.startsWith('tr-')){const k=+id.slice(3);if(Number.isInteger(k)&&k>=0&&k<M.terr.length){F.terr=new Set([k]);aplica()}return}if(id.startsWith('ep-')){const e=ETAPES.find(x=>'ep-'+x.id===id);if(e)vola(Math.max(MIN,e.a),Math.min(MAX+1,e.b));return}const i=id[0]==='i',q=i?id.slice(1):id;for(const k of i?[2]:[0,1]){const x=M[K[k].id].find(x=>qid(k,x)===q);if(x)return tria(k,x,true)}}
return {pagina,carrega,get llest(){return !!M},franja:(c,e)=>Franja.dibuixa(c,e),U:{uA,aU,MIN,MAX},get vista(){return [v0,v1]},get noms(){return caixes.map(c=>c[4][0])}};
})();
