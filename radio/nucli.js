/* Nucli comú de la ràdio (pàgina /radio/ i mini reproductor de la web): rellotge del servidor, trossos de la graella i què sona.
   base = camí fins a la carpeta radio/ ('' des de /radio/, 'radio/' des de la web). */
function Graella(base){
  let desfase=0,IX=null;const TR=new Map;
  const ara=()=>(Date.now()+desfase)/1000;
  const volta=t=>(((t-IX.inici)%IX.cicle)+IX.cicle)%IX.cicle;
  const trosDe=x=>IX.trossos.findIndex(([a,b])=>x>=a&&x<b);
  /* Baixa un tros (un cop) i en prepara els inicis acumulats */
  function baixa(j){const f=IX.trossos[j][2];if(!TR.has(f))TR.set(f,fetch(base+f,{cache:'no-cache'}).then(r=>{if(!r.ok)throw new Error(f+' '+r.status);return r.json()}).then(async d=>{if(LANG==='en'){const E=await titolsEn();for(const [id,o] of Object.entries(d.obres||{}))enObra(o,id,E);Object.values(d.compositors||{}).forEach(enComp)}let c=d.t0;d.ini=d.items.map(it=>{const a=c;c+=it[2];return a});d.llest=true;TR.set(f,d);return d}).catch(e=>{TR.delete(f);throw e}));return Promise.resolve(TR.get(f))}
  const assegura=t=>baixa(trosDe(volta(t)));
  let carregant=null;
  /* Índex i hora del servidor (capçalera Date), no la de l'aparell */
  const carrega=()=>carregant??=(async()=>{
    const t0=Date.now(),r=await fetch(base+'tros/index.json',{cache:'no-cache'});if(!r.ok)throw new Error('índex '+r.status);
    const t1=Date.now(),data=Date.parse(r.headers.get('Date'));
    if(data&&Math.abs(data+500-(t0+t1)/2)>1500)desfase=data+500-(t0+t1)/2;
    IX=await r.json();await assegura(ara());
  })().catch(e=>{carregant=null;throw e});
  /* Prop del final del tros (menys d'una hora), baixa el següent; després de l'últim, el primer */
  function precarrega(){if(!IX)return;const x=volta(ara()),j=trosDe(x);if(IX.trossos[j][1]-x<3600)baixa((j+1)%IX.trossos.length).catch(()=>{})}
  /* Què s'emet en un instant t (null si el tros encara no és a punt) */
  function emissio(t){
    const x=volta(t),j=trosDe(x),d=TR.get(IX.trossos[j][2]);if(!d?.llest)return null;
    let a=0,b=d.ini.length-1;while(a<b){const m=(a+b+1)>>1;d.ini[m]<=x?a=m:b=m-1}
    const [oi,vi,seg]=d.items[a],ob=d.obres[oi],inici=t-x+d.ini[a];
    return {i:j+':'+a,o:{id:oi,...ob},g:ob.v[vi],c:d.compositors[ob.c],P:d.pistes[oi][vi],inici,fi:inici+seg};
  }
  /* Pista i segon dins de l'obra; k = -1 en la pausa final */
  function pista(e,t){let x=Math.max(0,t-e.inici);for(let k=0;k<e.P.length;k++){if(x<e.P[k][1])return {k,off:x};x-=e.P[k][1]}return {k:-1,off:0}}
  /* Nom del moviment: P[k][2] és l'índex a movs; si no, el quart camp de la pista */
  const nomMov=(e,k)=>{const P=e.P,mi=k>=0?P[k]?.[2]:null;return (mi!=null&&e.o.movs?.[mi])||(k>=0?P[k]?.[3]:'')||''};
  return {carrega,ara,emissio,pista,assegura,precarrega,nomMov,desfase:()=>desfase};
}
