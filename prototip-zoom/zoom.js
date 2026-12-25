/* Vista única amb zoom semàntic sobre l'eix del temps (900–2026).
   Lluny: èpoques i densitat per dècada. Més a prop: compositors com a franges de vida. Més a prop encara: les obres com a punts. */
(()=>{
const A0=900,A1=2026;
/* Escala: escAny de linia.js; per sota del 1100, la mateixa pendent del primer tram */
const PEND=(ESC_T[1][1]-ESC_T[0][1])/(ESC_T[1][0]-ESC_T[0][0]);
const U=y=>y>=1100?escAny(Math.min(y,2030)):(y-1100)*PEND;
const Yi=u=>{if(u<=0)return 1100+u/PEND;for(let k=1;k<ESC_T.length;k++){const [a,p]=ESC_T[k-1],[b,q]=ESC_T[k];if(u<=q)return a+(u-p)/(q-p)*(b-a)}return 2030};
const U0=U(A0),U1=U(A1),MIN=U(1806)-U(1800);
const TINTA='#14233a',SUAU='#43566b',VERM='#b3261e',FULL='#f7f9fa',RATLLA='#8fa5b4';
const LH=26,AX=26;
let cv,cx,W=0,H=0,dpr=1,va=U0,vb=U1,ta=U0,tb=U1,sy=0,tsy=0,raf=0,F=[],G=[],DENS=null,ALT=0,hits=[],barres=[],hov=null,EV='cap',LW=0;
const COL={};
function colors(){const s=document.createElement('span');document.body.append(s);for(const e of ETAPES){s.className='e-'+e.id;const g=getComputedStyle(s);COL[e.id]={fons:g.getPropertyValue('--fons').trim(),clar:g.getPropertyValue('--clar').trim(),mig:g.getPropertyValue('--mig').trim(),fort:g.getPropertyValue('--fort').trim(),suau:g.getPropertyValue('--suau').trim()}}s.parentNode.removeChild(s)}
const sm=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
const AMP=new Map,ample=s=>{let w=AMP.get(s);if(w===undefined)AMP.set(s,w=cx.measureText(s).width);return w};
const X=u=>(u-va)/(vb-va)*W;
/* ---------- Disposició: grups (segons l'eix vertical), carrils i densitat ---------- */
function fes(Fn){F=Fn;const per=new Map;for(const x of F){let l=per.get(x.o.c);if(!l)per.set(x.o.c,l=[]);l.push(x)}
  const item=(c,l)=>{const ob=l.filter(x=>x.o.any).map(x=>(x.u??=U(x.o.any),x)),rec=!!c.recull||!c.mor,a0=c.neix||(ob[0]?.o.any)||1000,b0=c.recull?a0:(c.mor||Math.min(2026,a0+70));
    return {c,ob,nE:l.filter(x=>x.esc).length,nT:l.length,rec:!!c.recull,a:U(c.recull?a0-6:a0),b:U(c.recull?a0+6:b0)}};
  let grups;
  if(EV==='ter')grups=D.territoris.map((n,i)=>({nom:n,items:[...per].filter(([id])=>C.get(id).t===i).map(([id,l])=>item(C.get(id),l))}));
  else if(EV==='tip'){const ts=new Map;for(const x of F){let m=ts.get(x.o.genere);if(!m)ts.set(x.o.genere,m=new Map);let l=m.get(x.o.c);if(!l)m.set(x.o.c,l=[]);l.push(x)}
    grups=[...ts].sort((a,b)=>b[1].size-a[1].size).map(([t,m])=>({nom:t,items:[...m].map(([id,l])=>item(C.get(id),l))}))}
  else grups=[{nom:'',items:[...per].map(([id,l])=>item(C.get(id),l))}];
  /* Carrils: primer els que tenen més obres escoltables, cadascun al primer carril on hi cap */
  const GAP=.004,CM=cmpOn(),MAXL=EV==='cap'||CM?1e9:6;
  G=grups.filter(g=>g.items.length).map(g=>{const ll=[];for(const it of g.items.sort(CM?(p,q)=>p.a-q.a:(p,q)=>q.nE-p.nE||q.nT-p.nT)){let k=CM?-1:ll.findIndex(l=>l.every(o=>it.b+GAP<o.a||it.a>o.b+GAP));if(k<0&&ll.length<MAXL){k=ll.length;ll.push([])}else if(k<0){let m=1e9;ll.forEach((l,i)=>{const s=l.reduce((t,o)=>t+Math.max(0,Math.min(it.b,o.b)-Math.max(it.a,o.a)),0);if(s<m){m=s;k=i}})}ll[k].push(it);it.lane=k;it.g=g}
    for(const l of ll)l.sort((p,q)=>p.a-q.a);g.lanes=ll;return g});
  let y=0;for(const g of G){g.y=y;y+=g.lanes.length*LH+(EV==='cap'?0:10)}ALT=y;
  /* Densitat per dècada: obres datades (escoltables i la resta) i compositors vius */
  const n=Math.ceil((A1-A0)/10),wE=new Float32Array(n),wR=new Float32Array(n),cV=new Float32Array(n);
  for(const x of F)if(x.o.any){const d=Math.floor((x.o.any-A0)/10);if(d>=0&&d<n)(x.esc?wE:wR)[d]++}
  for(const [id] of per){const c=C.get(id);if(c.recull||!c.neix)continue;const a=Math.max(0,Math.floor((c.neix-A0)/10)),b=Math.min(n-1,Math.floor(((c.mor||c.neix+70)-A0)/10));for(let d=a;d<=b;d++)cV[d]++}
  let mW=1,mC=1;for(let d=0;d<n;d++){mW=Math.max(mW,wE[d]+wR[d]);mC=Math.max(mC,cV[d])}DENS={n,wE,wR,cV,mW,mC};
  limitaY();mini();demana()}
/* ---------- Dibuix ---------- */
const altDens=k=>Math.round(H*.34+(62-H*.34)*sm(1.4,4.5,k));
function dibuixa(){raf=0;if(!W||!DENS)return;
  const k=(U1-U0)/(vb-va),HD=altDens(k),LY=AX+HD+8;LW=EV==='cap'?0:(W<600?92:150);
  cx.setTransform(dpr,0,0,dpr,0,0);cx.clearRect(0,0,W,H);hits=[];barres=[];
  /* Èpoques */
  for(const e of ETAPES){const x0=X(U(Math.max(e.a,A0))),x1=X(U(Math.min(e.b,A1)));if(x1<0||x0>W)continue;cx.fillStyle=COL[e.id].fons;cx.globalAlpha=.55;cx.fillRect(x0,0,x1-x0,H);cx.globalAlpha=1}
  /* Anys */
  cx.font='13px Figtree,system-ui,sans-serif';cx.textBaseline='middle';cx.textAlign='center';
  const y0=Math.max(A0,Math.ceil(Yi(va))),y1=Math.min(A1,Math.floor(Yi(vb))),posats=[];
  for(const st of [500,100,50,10,5,1]){if(posats.length>40)break;for(let a=Math.ceil(y0/st)*st;a<=y1;a+=st){const x=X(U(a));if(x<LW+18||x>W-18||X(U(a+st))-x<58||x-X(U(a-st))<58||posats.some(p=>Math.abs(p[0]-x)<58))continue;posats.push([x,a])}}
  for(const [x,a] of posats){cx.fillStyle=SUAU;cx.fillText(a,x,AX/2);cx.fillStyle='rgba(20,35,58,.08)';cx.fillRect(x,AX,1,H-AX)}
  /* Densitat per dècada */
  const d=DENS,base=AX+HD;
  for(let i=0;i<d.n;i++){const a=A0+i*10,x0=X(U(a)),x1=X(U(a+10));if(x1<0||x0>W)continue;const e=COL[etapaAny(a+5).id],w=Math.max(1,x1-x0-(x1-x0>4?1:0));
    const hT=Math.sqrt((d.wE[i]+d.wR[i])/d.mW)*(HD-24),hE=hT*(d.wE[i]/Math.max(1,d.wE[i]+d.wR[i]));
    cx.fillStyle=e.clar;cx.fillRect(x0,base-hT,w,hT-hE);cx.fillStyle=e.fort;cx.fillRect(x0,base-hE,w,hE)}
  cx.strokeStyle='rgba(20,35,58,.55)';cx.lineWidth=1.2;cx.beginPath();let pr=false;
  for(let i=0;i<d.n;i++){const a=A0+i*10,x0=X(U(a)),x1=X(U(a+10));if(x1<-50||x0>W+50){pr=false;continue}const y=base-Math.sqrt(d.cV[i]/d.mC)*(HD-24);if(!pr){cx.moveTo(x0,y);pr=true}else cx.lineTo(x0,y);cx.lineTo(x1,y)}cx.stroke();
  cx.fillStyle='rgba(20,35,58,.18)';cx.fillRect(0,base,W,1);
  cx.textAlign='left';cx.font='600 13px Figtree,system-ui,sans-serif';
  for(const e of ETAPES){const x0=Math.max(LW+4,X(U(Math.max(e.a,A0)))+5),x1=X(U(Math.min(e.b,A1)));const w=ample(e.nom);if(x1-x0>w+8&&x0<W){cx.fillStyle=COL[e.id].suau;cx.fillText(e.nom,x0,AX+12)}}
  if(HD>90){cx.font='13px Figtree,system-ui,sans-serif';cx.fillStyle=SUAU;cx.fillText('Obres amb any per dècada (fosc: escoltables) · línia: compositors vius',LW+8,AX+32)}
  /* Compositors */
  cx.save();cx.beginPath();cx.rect(0,LY,W,H-LY);cx.clip();
  const selC=S.c,selO=S.o;
  for(const g of G){const gy=LY+g.y-sy;if(gy>H||gy+g.lanes.length*LH<LY)continue;
    if(EV!=='cap'){cx.fillStyle='rgba(20,35,58,.14)';cx.fillRect(0,gy-5,W,1)}
    g.lanes.forEach((l,li)=>{const y=gy+li*LH;if(y>H||y+LH<LY)return;
      for(let j=0;j<l.length;j++){const it=l[j],x0=X(it.a),x1=Math.max(x0+4,X(it.b));if(x1<LW||x0>W)continue;const e=COL[it.c.e],sel=it.c.id===selC,ho=hov?.it===it;
        const by=y+LH-9;cx.fillStyle=sel?VERM:ho?e.fort:e.mig;cx.globalAlpha=it.nE||sel?1:.55;
        if(it.rec){cx.fillRect(x0,by-2,Math.max(6,x1-x0),9)}else cx.fillRect(x0,by,x1-x0,5);cx.globalAlpha=1;
        barres.push([x0,x1,y,y+LH,it]);
        /* Nom: si hi cap fins al següent del carril */
        const nx=j+1<l.length?X(l[j+1].a)-8:W+1e4,lx=Math.max(x0,LW+4),nom=it.c.curt,full=it.c.nom;
        cx.font=(sel?'600 ':'500 ')+'13px Figtree,system-ui,sans-serif';
        const t=lx+ample(full)<nx&&x1-x0>ample(full)*.8?full:lx+ample(nom)<nx?nom:'';
        if(t){cx.fillStyle=sel?VERM:it.nE?TINTA:SUAU;cx.fillText(t,lx,y+9)}
        /* Obres com a punts, quan hi ha prou espai per any */
        const ym=((it.c.neix||1500)+(it.c.mor||it.c.neix||1500))/2,ppa=(U(ym+1)-U(ym))*W/(vb-va),al=sm(.5,1.8,ppa);
        if(al>.02&&it.ob.length&&x1>LW){const r=ppa>8?3.6:ppa>3?3:2.4,jit=ppa>5?10:ppa>2.5?5:0;cx.globalAlpha=al;
          cx.beginPath();for(const x of it.ob){if(!x.esc)continue;const px=X(x.u);if(px<LW-4||px>W+4)continue;const py=by+2.5+(x.h-.5)*jit;cx.moveTo(px+r,py);cx.arc(px,py,r,0,6.2832);if(al>.4)hits.push([px,py,x])}cx.fillStyle=e.fort;cx.fill();
          cx.beginPath();for(const x of it.ob){if(x.esc)continue;const px=X(x.u);if(px<LW-4||px>W+4)continue;const py=by+2.5+(x.h-.5)*jit;cx.moveTo(px+r-.6,py);cx.arc(px,py,r-.6,0,6.2832);if(al>.4)hits.push([px,py,x])}cx.strokeStyle=e.fort;cx.lineWidth=1;cx.globalAlpha=al*.45;cx.fillStyle=FULL;cx.fill();cx.stroke();
          cx.globalAlpha=1;
          if(selO){const x=it.ob.find(z=>z.o.id===selO);if(x){const px=X(x.u),py=by+2.5+(x.h-.5)*jit;cx.strokeStyle=VERM;cx.lineWidth=2;cx.beginPath();cx.arc(px,py,r+3,0,6.2832);cx.stroke()}}}
      }});
  }
  /* Etiquetes fixes dels grups (territori o tipus) */
  if(EV!=='cap'){cx.font='600 13px Figtree,system-ui,sans-serif';for(const g of G){const gy=LY+g.y-sy,h=g.lanes.length*LH;if(gy>H||gy+h<LY)continue;
    cx.fillStyle='rgba(247,249,250,.94)';cx.fillRect(0,gy-4,LW,h+4);cx.fillStyle=TINTA;let t=g.nom;while(t.length>3&&ample(t)>LW-12)t=t.slice(0,-2);if(t!==g.nom)t=t.trimEnd()+'…';cx.fillText(t,6,Math.max(gy+9,Math.min(LY+9,gy+h-9)))}}
  cx.restore();
  if(ALT>H-LY){const vh=H-LY,th=Math.max(24,vh*vh/ALT),ty=LY+(vh-th)*sy/Math.max(1,ALT-vh);cx.fillStyle='rgba(20,35,58,.25)';cx.fillRect(W-4,ty,3,th)}
  if(hov){const p=hov.x?[hov.x[0],hov.x[1]]:null;if(p){cx.strokeStyle=TINTA;cx.lineWidth=1.5;cx.beginPath();cx.arc(p[0],p[1],6,0,6.2832);cx.stroke()}}
  miniRect();cami()}
/* ---------- Moviment ---------- */
function limita(a,b){let s=Math.min(U1-U0,Math.max(MIN,b-a));const m=s*.04;a=Math.max(U0-m,Math.min(U1+m-s,a));return [a,a+s]}
function limitaY(){const LY=AX+altDens((U1-U0)/(tb-ta))+8,max=Math.max(0,ALT-(H-LY)+12);tsy=Math.max(0,Math.min(max,tsy));sy=Math.max(0,Math.min(max,sy))}
function demana(){if(!raf)raf=requestAnimationFrame(pas)}
let quiet=0;
function pas(){raf=0;const f=.2;va+=(ta-va)*f;vb+=(tb-vb)*f;sy+=(tsy-sy)*f;
  const mou=Math.abs(ta-va)+Math.abs(tb-vb)>1e-7||Math.abs(tsy-sy)>.3;if(!mou){va=ta;vb=tb;sy=tsy}
  dibuixa();if(mou)demana();else{clearTimeout(quiet);quiet=setTimeout(()=>{S.z=Math.max(A0,Math.round(Yi(va)))+'-'+Math.min(A1,Math.round(Yi(vb)));S.ev=EV==='cap'?'':EV;escriu()},250)}}
function zoom(f,px){const u=va+px/W*(vb-va),fa=u-(u-ta)*f,fb=u+(tb-u)*f;[ta,tb]=limita(fa,fb);limitaY();demana()}
function ves(a,b){[ta,tb]=limita(a,b);limitaY();demana()}
function tot(){ves(U0-(U1-U0)*.01,U1+(U1-U0)*.01)}
/* Anar a un compositor o una obra: zoom animat i el carril a la vista */
function anar(cid,oid){const x=oid&&XO.get(oid),c=C.get(cid||x?.o.c);if(!c)return;S.c=c.id;S.o=x?x.o.id:'';
  if(x?.o.any)ves(U(x.o.any-8),U(x.o.any+8));else if(c.neix)ves(U(c.neix-(c.recull?40:6)),U((c.recull?c.neix+40:c.mor||c.neix+70)+6));
  for(const g of G)for(const l of g.lanes)for(const it of l)if(it.c.id===c.id){const LY=AX+62+8;tsy=Math.max(0,g.y+it.lane*LH-(H-LY)/3);break}
  limitaY();tria();demana()}
/* ---------- Tria i panell ---------- */
function tria(){const p=$('#pn');if(S.o&&XO.get(S.o)){p.hidden=false;fitxaObra($('#pn-cos'),XO.get(S.o).o,F)}else if(S.c&&C.get(S.c)){p.hidden=false;fitxaComp($('#pn-cos'),C.get(S.c),F)}else p.hidden=true;escriu();demana()}
/* ---------- Camí ---------- */
let camiAra='';
function cami(){const k=(U1-U0)/(vb-va),c=S.c&&C.get(S.c),o=S.o&&XO.get(S.o)?.o;let e=null;
  if(c)e=ETAPES.find(z=>z.id===c.e);else if(k>1.8)e=etapaAny(Yi((va+vb)/2));
  const parts=[['tot','Tota la història']];if(e)parts.push(['e:'+e.id,e.nom]);if(c)parts.push(['c:'+c.id,c.curt]);if(o)parts.push(['o:'+o.id,o.cat||o.titol]);
  const h=parts.map(p=>p.join('=')).join('|');if(h===camiAra)return;camiAra=h;
  $('#cami').innerHTML=parts.map(([k,n],i)=>i===parts.length-1&&i>0?`<span aria-current="location">${esc(n)}</span>`:`<button data-cami="${k}">${esc(n)}</button>`).join('<i aria-hidden="true">›</i>')}
/* ---------- Minitira ---------- */
let mc,mx,MW=0;
function mini(){mc=$('#mini');MW=mc.clientWidth;const h=mc.clientHeight;mc.width=MW*dpr;mc.height=h*dpr;mx=mc.getContext('2d');mx.setTransform(dpr,0,0,dpr,0,0);miniRect()}
const MX=u=>(u-U0)/(U1-U0)*MW;
function miniRect(){if(!mx||!DENS)return;const h=mc.clientHeight;mx.clearRect(0,0,MW,h);
  for(const e of ETAPES){const x0=MX(U(Math.max(e.a,A0))),x1=MX(U(Math.min(e.b,A1)));mx.fillStyle=COL[e.id].clar;mx.fillRect(x0,0,x1-x0,h)}
  const d=DENS;for(let i=0;i<d.n;i++){const a=A0+i*10,x0=MX(U(a)),x1=MX(U(a+10)),t=Math.sqrt((d.wE[i]+d.wR[i])/d.mW)*(h-6);mx.fillStyle=COL[etapaAny(a+5).id].fort;mx.globalAlpha=.7;mx.fillRect(x0,h-t,Math.max(1,x1-x0),t);mx.globalAlpha=1}
  const x0=MX(va),x1=MX(vb);mx.fillStyle='rgba(20,35,58,.14)';mx.fillRect(x0,0,x1-x0,h);mx.strokeStyle=VERM;mx.lineWidth=2;mx.strokeRect(Math.max(1,x0),1,Math.max(3,Math.min(MW-1,x1)-Math.max(1,x0)),h-2)}
function miniGestos(){let arr=null;
  mc.onpointerdown=e=>{try{mc.setPointerCapture(e.pointerId)}catch{}const x=e.offsetX,x0=MX(va),x1=MX(vb);
    if(x<x0||x>x1){const u=U0+x/MW*(U1-U0),s=tb-ta;ves(u-s/2,u+s/2);va=ta;vb=tb}arr={x,a:ta}};
  mc.onpointermove=e=>{if(!arr)return;const du=(e.offsetX-arr.x)/MW*(U1-U0),s=tb-ta;[ta,tb]=limita(arr.a+du,arr.a+du+s);va=ta;vb=tb;demana()};
  mc.onpointerup=mc.onpointercancel=()=>{arr=null}}
/* ---------- Gestos a la vista ---------- */
function gestos(){const P=new Map;let mogut=0,d0=0,m0=0;
  const pos=e=>{const r=cv.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]};
  cv.addEventListener('wheel',e=>{e.preventDefault();const u=e.deltaMode===1?18:1,dx=e.deltaX*u,dy=e.deltaY*u,[px]=pos(e);
    if(e.altKey){tsy+=dy;limitaY();demana();return}
    if(Math.abs(dx)>Math.abs(dy)||e.shiftKey){const du=(dx||dy)/W*(tb-ta);[ta,tb]=limita(ta+du,tb+du);demana()}
    else zoom(Math.exp(Math.max(-150,Math.min(150,dy))*(e.ctrlKey?.01:.0022)),px)},{passive:false});
  cv.onpointerdown=e=>{try{cv.setPointerCapture(e.pointerId)}catch{}P.set(e.pointerId,pos(e));cv.focus({preventScroll:true});
    if(P.size===1)mogut=0;else{mogut=99;const [a,b]=[...P.values()];d0=Math.hypot(a[0]-b[0],a[1]-b[1]);m0=(a[0]+b[0])/2}};
  cv.onpointermove=e=>{const q=pos(e),a=P.get(e.pointerId);
    if(!a){if(e.pointerType==='mouse')suraA(q);return}
    if(P.size===1){const dx=q[0]-a[0],dy=q[1]-a[1];mogut+=Math.abs(dx)+Math.abs(dy);if(mogut>4){const du=-dx/W*(vb-va);[ta,tb]=limita(ta+du,tb+du);va=ta;vb=tb;tsy-=dy;limitaY();sy=tsy;cv.style.cursor='grabbing';amagaTip();demana()}P.set(e.pointerId,q)}
    else{P.set(e.pointerId,q);const [m,n]=[...P.values()],d=Math.max(20,Math.hypot(m[0]-n[0],m[1]-n[1])),mid=(m[0]+n[0])/2;
      if(d0>20){const u=va+mid/W*(vb-va),f=d0/d,s=(vb-va)*f;let a2=u-mid/W*s-(mid-m0)/W*s;[ta,tb]=limita(a2,a2+s);va=ta;vb=tb;demana()}d0=d;m0=mid}};
  cv.onpointerup=e=>{const q=pos(e);amagaTip();P.delete(e.pointerId);cv.style.cursor='';if(mogut<=4&&!P.size){const h=troba(q);if(h?.x&&e.pointerType!=='mouse'&&hov?.x?.[2]!==h.x[2]){suraA(q);return}if(h?.x){S.o=h.x[2].o.id;S.c=h.x[2].o.c;tria()}else if(h?.it){S.c=h.it.c.id;S.o='';tria()}}};
  cv.onpointercancel=e=>P.delete(e.pointerId);
  cv.onpointerleave=()=>{hov=null;amagaTip();demana()};
  cv.onkeydown=e=>{const s=tb-ta,c=W/2,f={'+':()=>zoom(.6,c),'=':()=>zoom(.6,c),'-':()=>zoom(1.6,c),'0':tot,ArrowLeft:()=>ves(ta-s*.15,tb-s*.15),ArrowRight:()=>ves(ta+s*.15,tb+s*.15),ArrowUp:()=>{tsy-=LH*3;limitaY();demana()},ArrowDown:()=>{tsy+=LH*3;limitaY();demana()},Escape:()=>{S.o='';S.c='';tria()}}[e.key];if(f){e.preventDefault();f()}}}
function troba([x,y]){let m=null,dm=1e9;for(const h of hits){const dx=Math.abs(h[0]-x),dy=Math.abs(h[1]-y);if(dx>12||dy>14)continue;const d=dx+dy*.3;if(d<dm){dm=d;m=h}}if(m)return {x:m,it:null};
  for(const b of barres)if(y>=b[2]&&y<=b[3]&&x>=b[0]-3&&x<=Math.max(b[1],b[0]+(b[4].c.curt.length*7))+3)return {it:b[4]};return null}
function suraA(q){const h=troba(q);const nou=h?.x?h.x[2].o.id:h?.it?h.it.c.id:null,ant=hov?.x?hov.x[2].o.id:hov?.it?hov.it.c.id:null;cv.style.cursor=h?'pointer':'grab';
  if(nou!==ant){hov=h?{x:h.x,it:h.it||null}:null;demana()}
  const t=$('#tip');if(!h){t.hidden=true;return}
  if(h.x){const ll=[h.x,...hits.filter(z=>z!==h.x&&Math.abs(z[0]-h.x[0])<2&&Math.abs(z[1]-h.x[1])<4)],fila=z=>{const x=z[2],o=x.o;return `<b>${esc(o.titol)}</b><span>${esc(x.c.curt)}${o.cat?' · '+esc(o.cat):''} · ${anyO(o)} · ${o.grav.length?o.grav.length+(o.grav.length>1?' versions':' versió'):'sense versió'}</span>`};
    t.innerHTML=ll.slice(0,4).map(fila).join('')+(ll.length>4?`<span>i ${ll.length-4} més</span>`:'');t.hidden=false;const tw=t.offsetWidth,th=t.offsetHeight,[px,py]=h.x;
    t.style.left=Math.max(4,Math.min(px-tw/2,W-tw-4))+'px';t.style.top=(py-th-12<0?py+14:py-th-12)+'px';return}
  else{const it=h.it;t.innerHTML=`<b>${esc(it.c.nom)}</b><span>${vida(it.c)}${it.c.lloc?' · '+esc(it.c.lloc):''}</span><span>${fmt(it.nT)} obres, ${fmt(it.nE)} escoltables</span>`}
  t.hidden=false;const r=$('#vista').getBoundingClientRect(),tw=t.offsetWidth;t.style.left=Math.min(q[0]+14,r.width-tw-6)+'px';t.style.top=(q[1]+16)+'px'}
const amagaTip=()=>{$('#tip').hidden=true};
/* ---------- Mida ---------- */
function mida(){dpr=devicePixelRatio||1;const r=cv.parentNode.getBoundingClientRect();W=Math.round(r.width);H=Math.round(r.height);cv.width=W*dpr;cv.height=H*dpr;cv.style.width=W+'px';cv.style.height=H+'px';AMP.clear();cx.font='13px Figtree,system-ui,sans-serif';limitaY();mini();demana()}
/* ---------- Arrencada ---------- */
cv=$('#cv');cx=cv.getContext('2d');mc=$('#mini');colors();
let primer=true;
arrenca(Fn=>{if(primer){primer=false;EV=['ter','tip'].includes(S.ev)?S.ev:'cap';$$('#ev button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.ev===EV));
    const z=(S.z||'').split('-').map(Number);if(z.length===2&&z[1]>z[0]){[ta,tb]=limita(U(z[0]),U(z[1]));va=ta;vb=tb}else tot()}
  const senseZ=!fes.fet&&!S.z;fes(Fn);if(!fes.fet){fes.fet=1;if(senseZ&&(S.o||S.c))anar(S.c,S.o);else{tria();if(senseZ)encaixa()}}},(c,o)=>anar(c,o));
gestos();miniGestos();new ResizeObserver(mida).observe($('#vista'));document.fonts.ready.then(()=>{AMP.clear();demana()});
$('#ev').onclick=e=>{const b=e.target.closest('[data-ev]');if(!b)return;EV=b.dataset.ev;$$('#ev button').forEach(z=>z.setAttribute('aria-pressed',z===b));tsy=sy=0;fes(F);S.ev=EV==='cap'?'':EV;escriu()};
$('#z-mes').onclick=()=>zoom(.6,W/2);$('#z-menys').onclick=()=>zoom(1.6,W/2);$('#z-tot').onclick=tot;
$('#cami').onclick=e=>{const b=e.target.closest('[data-cami]');if(!b)return;const [k,v]=b.dataset.cami.split(':');
  if(k==='tot'){S.c='';S.o='';tria();tot()}else if(k==='e'){const z=ETAPES.find(x=>x.id===v);S.c='';S.o='';tria();ves(U(Math.max(z.a,A0)),U(Math.min(z.b,A1)))}else if(k==='c'){S.o='';anar(v)}};
$('#pn-x').onclick=()=>{S.c='';S.o='';tria()};
$('#pn').addEventListener('click',e=>{const c=e.target.closest('[data-vc]'),o=e.target.closest('[data-vo]');if(c)anar(c.dataset.vc);else if(o)anar(null,o.dataset.vo)});
repToca.canvi=()=>requestAnimationFrame(()=>{});repToca.ves=o=>anar(null,o.id);
/* En activar la comparació, encaixa la vista a l'interval vital conjunt */
function encaixa(){if(!cmpOn())return;const l=cmpL().map(id=>C.get(id)).filter(c=>c.neix),a=Math.min(...l.map(c=>c.neix)),b=Math.max(...l.map(c=>c.mor||c.neix+70)),e=Math.max(3,(b-a)*.04);tsy=0;ves(U(a-e),U(b+e))}
arrenca.cmp=encaixa;
window.ZOOM={pas:()=>({va,vb,W,H,G:G.length}),zoom,ves,tot};
})();
