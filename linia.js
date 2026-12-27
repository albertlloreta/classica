/* Cronologia d'un compositor: una fila per tipus d'obra, una columna per any. Els anys visibles filtren la llista. */
const ETAPES=[
  {id:'medieval',nom:t('Edat mitjana'),a:800,b:1400,anys:t('fins al 1400'),text:t('La música medieval és la música escrita durant l\'edat mitjana.'),w:'Música_medieval',wen:'Medieval_music'},
  {id:'renaixement',nom:t('Renaixement'),a:1400,b:1600,anys:'1400–1600',text:t('La música del Renaixement és la música europea escrita durant el Renaixement, des de l\'any 1400 fins al 1601 aproximadament.'),w:'Música_del_Renaixement',wen:'Renaissance_music'},
  {id:'barroc',nom:t('Barroc'),a:1600,b:1750,anys:'1600–1750',text:t('La música barroca és un estil musical europeu que abasta tot el segle xvii i la primera meitat del segle xviii.'),w:'Música_barroca',wen:'Baroque_music'},
  {id:'classicisme',nom:t('Classicisme'),a:1750,b:1820,anys:'1750–1820',text:t('En la música occidental, el classicisme musical correspon aproximadament a la música composta entre els anys 1750 i el 1820, amb superposicions considerables als dos extrems amb la música dels períodes precedent, el barroc musical, i posterior, el romanticisme musical.'),w:'Classicisme_musical',wen:'Classical_period_(music)'},
  {id:'romanticisme',nom:t('Romanticisme'),a:1820,b:1860,anys:'1820–1860',text:t('El romanticisme musical correspon aproximadament a la música occidental composta al llarg del segle xix a Europa.'),w:'Romanticisme_musical',wen:'Romantic_music'},
  {id:'tarda',nom:t('Romanticisme tardà'),a:1860,b:1900,anys:'1860–1900',text:t('El postromanticisme fou un moviment intel·lectual, musical i artístic que portà al màxim grau d\'expressivitat el romanticisme durant la segona meitat del segle xix, alhora que va introduir l\'estil posterior, de caràcter més realista.'),w:'Postromanticisme',wen:'Post-romanticism'},
  {id:'segle-xx',nom:t('Segles XX i XXI'),a:1900,b:2030,anys:t('des del 1900'),text:t('La música del segle XX inclou les obres, compositors i grups que han creat i distribuït peces musicals al llarg del segle xx.'),w:'Música_del_segle_XX',wen:'20th-century_classical_music'}];
const ETAPA_DE={};for(const [e,l] of Object.entries({barroc:'monteverdi vivaldi bach handel',classicisme:'haydn mozart beethoven',romanticisme:'schubert mendelssohn chopin schumann liszt wagner verdi',tarda:'bruckner brahms mussorgski txaikovski dvorak mahler albeniz granados sibelius rakhmaninov','segle-xx':'debussy ravel falla bartok stravinski prokofiev mompou xostakovitx'}))for(const c of l.split(' '))ETAPA_DE[c]=e;
/* Escala del temps comprimida al principi: [any, fracció] */
const ESC_T=[[1100,0],[1400,.07],[1600,.2],[2030,1]];
const escAny=y=>{y=Math.max(1100,Math.min(2030,y));const k=Math.max(1,ESC_T.findIndex(t=>y<=t[0])),[a,p]=ESC_T[k-1],[b,q]=ESC_T[k];return p+(q-p)*(y-a)/(b-a)};
const etapaAny=y=>ETAPES.find(e=>y<e.b&&y>=e.a)||(y<ETAPES[0].a?ETAPES[0]:ETAPES.at(-1));
/* Color d'una casella: del paper al color de l'etapa d'aquell any (etapes.css) */
const TONS={},tons=id=>TONS[id]??=(()=>{const d=document.createElement('i');d.className='e-'+id;document.body.append(d);const s=getComputedStyle(d),v=k=>s.getPropertyValue('--'+k).trim(),r={fons:v('fons'),fons2:v('fons2'),rgb:['clar','mig'].map(k=>[1,3,5].map(i=>parseInt(v(k).slice(i,i+2),16)))};d.remove();return r})();
const casella=(id,n,max)=>{const [a,b]=tons(id).rgb,t=Math.log1p(n-1)/Math.log1p(Math.max(5,max)-1);return 'rgb('+a.map((v,i)=>Math.round(v+(b[i]-v)*t)).join()+')'};
function Linia(cv,{c,files,rang,canvi,tria,estat}){
  const cx=cv.getContext('2d'),SOSTRE=24,EIX=24,tots=files.flatMap(f=>f.obres).filter(o=>o.any);
  const A=Math.max(c.neix,Math.min(...tots.map(o=>o.any))-2),B=Math.max(c.mor,...tots.map(o=>o.any))+1;
  let v0=rang?.[0]??A,v1=rang?.[1]??B,W,H,h,caixes=[],raf=0,anim=0,actiu=false,ok=()=>true,max=1,sobre=null,tm=0;
  const m=()=>W<700?0:150,X=y=>m()+(y-v0)/(v1-v0)*(W-m()),Y=x=>v0+(x-m())/(W-m())*(v1-v0),MIN=Math.min(4,B-A);
  const alt=files.length<4?66:files.length<8?50:42; cv.style.height=SOSTRE+EIX+files.length*alt+'px';
  const tot=()=>v0<=A+.01&&v1>=B-.01, anys=()=>tot()?null:[Math.ceil(v0-.5),Math.floor(v1-.5)];
  const demana=()=>{raf||=requestAnimationFrame(pinta)};
  const vista=(a,b)=>{const s=Math.min(B-A,Math.max(MIN,b-a)),q=(a+b)/2;a=Math.max(A,Math.min(B-s,s===b-a?a:q-s/2));v0=a;v1=a+s;demana();clearTimeout(tm);tm=setTimeout(()=>cv.isConnected&&canvi(anys(),[v0,v1]),140)};
  const zoom=(f,x=(m()+W)/2)=>{const y=Y(Math.max(m(),x)),s=Math.min(B-A,Math.max(MIN,(v1-v0)*f)),q=(y-v0)/(v1-v0);vista(y-q*s,y-q*s+s)};
  const vola=(a,b)=>{cancelAnimationFrame(anim);if(matchMedia('(prefers-reduced-motion:reduce)').matches)return vista(a,b);const a0=v0,b0=v1,t0=performance.now();(function f(n){const q=Math.min(1,Math.max(0,(n-t0)/350)),e=1-(1-q)**3;vista(a0+(a-a0)*e,b0+(b-b0)*e);if(q<1)anim=requestAnimationFrame(f)})(t0)};
  function compta(){max=1;files.forEach(f=>{f.n=new Map;f.vis=f.obres.filter(o=>o.any&&ok(o));for(const o of f.vis){const n=(f.n.get(o.any)||0)+1;f.n.set(o.any,n);max=Math.max(max,n)}})}
  function pinta(){
    raf=0;if(!cv.isConnected)return;const M=m(),dalt=SOSTRE+EIX,tinta='#1b1917';cx.clearRect(0,0,W,H);caixes=[];cx.textBaseline='middle';
    files.forEach((f,i)=>{const y=dalt+i*alt;cx.fillStyle='#ffffff';cx.fillRect(M,y,W-M,alt-2);
      for(const [a,n] of f.n){const x=Math.max(M,X(a)),x2=Math.min(W,X(a+1));if(x2<=x)continue;cx.fillStyle=casella(etapaAny(a).id,n,max);cx.fillRect(Math.floor(x),y,Math.max(1,Math.ceil(x2)-Math.floor(x)),alt-2)}
      if(M){cx.font='500 14px Figtree,sans-serif';cx.textAlign='left';cx.globalAlpha=f.vis.length?1:.6;cx.fillStyle=tinta;cx.fillText(t(f.nom),0,y+alt/2-1);cx.globalAlpha=1}});
    ETAPES.forEach((e,i)=>{const a=i?e.a:0,b=i===ETAPES.length-1?3000:e.b;const x=Math.max(M,X(a)),x2=Math.min(W,X(b));if(x2-x<1)return;
      cx.fillStyle=sobre===e?'#ffffff':casella(e.id,3,6);cx.fillRect(x,0,x2-x,SOSTRE-2);if(x>M){cx.fillStyle='rgba(27,25,23,.45)';cx.fillRect(Math.round(x),0,1,H)}
      cx.font='500 13px Figtree,sans-serif';cx.textAlign='center';cx.fillStyle=tinta;if(cx.measureText(e.nom).width+10<x2-x)cx.fillText(e.nom,(x+x2)/2,SOSTRE/2-1)});
    const s=v1-v0,g=[1,2,5,10,20].find(g=>s/g<=(W<700?6:12))||25;cx.font='13px Figtree,sans-serif';cx.textAlign='center';
    for(let a=Math.ceil(v0/g)*g;a<v1;a+=g){const x=X(a+(g===1?.5:0));if(x<M+16||x>W-16)continue;cx.fillStyle='rgba(27,25,23,.8)';cx.fillText(a,x,SOSTRE+EIX/2);if(g>1){cx.fillStyle='rgba(27,25,23,.1)';cx.fillRect(Math.round(x),dalt,1,H-dalt)}}
    cx.textAlign='left';cx.font='500 13px Figtree,sans-serif';
    files.forEach((f,i)=>{const y0=dalt+i*alt+(M?3:15),n=Math.max(1,Math.floor((alt-(M?5:17))/17)),oc=Array.from({length:n},()=>[]);
      if(!M){cx.font='600 11px Figtree,sans-serif';cx.fillStyle=tinta;cx.fillText(t(f.nom),4,y0-7);cx.font='500 13px Figtree,sans-serif'}
      let fallits=0;for(const o of f.vis){if(o.any+1<=v0||o.any>=v1)continue;const tx=o.curt??=curta(o.titol),w=cx.measureText(tx).width+9,e=Math.max(M,X(o.any+.5)-1);if(e+w>W||fallits>200){fallits++;continue}
        const k=oc.findIndex(l=>l.every(([p,q])=>e+w+4<=p||e>=q));if(k<0){fallits++;continue}oc[k].push([e,e+w+4]);const y=y0+k*17;
        cx.lineJoin='round';cx.lineWidth=3.5;cx.strokeStyle='rgba(255,255,255,.75)';cx.strokeText(tx,e+6,y+8);cx.fillStyle=tinta;cx.fillText(tx,e+6,y+8);cx.fillStyle='#bf2a1c';cx.fillRect(e,y+1,2,14);caixes.push([e,y,w,17,o])}});
  }
  const curta=s=>{s=s.replace(/ en (do|re|mi|fa|sol|la|si)( bemoll| sostingut)?( major| menor)?(?=,|$)/,'').replace(/^.*«(.{4,})»$/,'$1');return s.length>30?s.slice(0,28).replace(/[\s,]+\S*$/,'')+'…':s};
  const pos=e=>{const r=cv.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]};
  const troba=([x,y])=>{const b=caixes.find(b=>x>=b[0]&&x<=b[0]+b[2]&&y>=b[1]&&y<=b[1]+b[3]);if(b)return {o:b[4]};if(x<m())return {};if(y<SOSTRE)return {e:etapaAny(Y(x))};const i=Math.floor((y-SOSTRE-EIX)/alt);return files[i]?{f:files[i],y:Math.floor(Y(x))}:{}};
  const P=new Map;let mogut=0,d0=0;
  cv.addEventListener('wheel',e=>{const hor=Math.abs(e.deltaX)>Math.abs(e.deltaY);if(!(e.ctrlKey||actiu||hor&&!tot()))return;e.preventDefault();cancelAnimationFrame(anim);const u=e.deltaMode===1?18:1;
    if(hor){const d=e.deltaX*u*(v1-v0)/(W-m());vista(v0+d,v1+d)}else zoom(Math.exp(Math.max(-120,Math.min(120,e.deltaY*u))*(e.ctrlKey?.012:.0025)),pos(e)[0])},{passive:false});
  cv.onpointerdown=e=>{actiu=e.pointerType==='mouse';cancelAnimationFrame(anim);cv.setPointerCapture(e.pointerId);P.set(e.pointerId,pos(e));if(P.size===1)mogut=0;else{mogut=99;const [a,b]=[...P.values()];d0=Math.abs(a[0]-b[0])}};
  cv.onpointermove=e=>{const q=pos(e),a=P.get(e.pointerId);
    if(!a){if(e.pointerType!=='mouse')return;const r=troba(q),n=r.f?.n.get(r.y)||0;cv.style.cursor=r.o||r.e||n?'pointer':tot()?'default':'grab';if(sobre!==(r.e||null)){sobre=r.e||null;demana()}
      estat(r.o?`${r.o.titol}, ${anyO(r.o)}`:r.e?`${r.e.nom}, ${r.e.anys}`:r.f&&r.y>=c.neix?`${r.y}${r.y<=c.mor&&!c.etapa?`, ${t('{0} anys',r.y-c.neix)}`:''}: ${n} ${t(n===1?'obra':'obres')}`:'');return}
    if(P.size===1){const d=(a[0]-q[0])*(v1-v0)/(W-m());mogut+=Math.abs(a[0]-q[0])+Math.abs(a[1]-q[1]);if(mogut>4&&!tot()){vista(v0+d,v1+d);cv.style.cursor='grabbing'}P.set(e.pointerId,q)}
    else{P.set(e.pointerId,q);const [p,n]=[...P.values()],d=Math.max(10,Math.abs(p[0]-n[0]));if(d0>10)zoom(d0/d,(p[0]+n[0])/2);d0=d}};
  cv.onpointerup=e=>{P.delete(e.pointerId);if(mogut>4||P.size)return;const r=troba(pos(e));if(r.o)location.hash='#/obra/'+r.o.id;else if(r.e)vola(Math.max(A,r.e.a),Math.min(B,r.e.b));else if(r.f?.n.get(r.y)){tria(r.f);const s=Math.max(MIN,Math.min(10,(v1-v0)/4));vola(r.y+.5-s/2,r.y+.5+s/2)}};
  cv.onpointercancel=e=>P.delete(e.pointerId);cv.onpointerleave=()=>{actiu=false;estat('');if(sobre){sobre=null;demana()}};
  cv.onkeydown=e=>{const s=v1-v0,f={ArrowLeft:()=>vista(v0-s*.15,v1-s*.15),ArrowRight:()=>vista(v0+s*.15,v1+s*.15),'+':()=>zoom(.7),'-':()=>zoom(1.4),'0':()=>vola(A,B)}[e.key];if(f){e.preventDefault();f()}};
  const mides=()=>{W=cv.clientWidth;H=cv.clientHeight;const r=devicePixelRatio||1;cv.width=W*r;cv.height=H*r;cx.setTransform(r,0,0,r,0,0);demana()};
  new ResizeObserver(()=>cv.isConnected&&mides()).observe(cv);document.fonts.ready.then(demana);
  compta();
  return {anys,filtra(f){ok=f;compta();demana()},zoom,tot:()=>vola(A,B),get noms(){return caixes.map(b=>b[4].titol)}};
}
