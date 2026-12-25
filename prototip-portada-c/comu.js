/* Maquetes de portada: càrrega de dades/index.json (format a scripts/particio.py) i utilitats comunes. */
const $=(s,r=document)=>r.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const net=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const fmt=n=>n.toLocaleString('ca');
const durT=s=>{if(!s)return '';const m=Math.round(s/60);return m<60?m+' min':Math.floor(m/60)+' h'+(m%60?' '+String(m%60).padStart(2,'0'):'')};
const ORDE=ETAPES.map(e=>e.id);
async function dades(){
  const v=await (await fetch('../dades/versio.json',{cache:'no-cache'})).json();
  const d=await (await fetch('../dades/index.json?v='+v.index)).json();
  const C=d.compositors.map((c,i)=>({i,id:c.id,nom:c.nom,curt:c.curt||c.nom,neix:c.neix||0,mor:c.mor||0,e:c.e||etapaAny(c.neix||1900).id,t:c.t??null,dona:!!c.dona,recull:!!c.recull,n:0,ne:0}));
  const O=d.obres.map(f=>{
    const c=C[f[1]],id=String(f[0]),v=f[13]||[],ds=v.map(x=>x[1]||0).filter(Boolean).sort((a,b)=>a-b);
    const o={id:id[0]==='='?id.slice(1):c.id+'-'+id,c:f[1],titol:f[2]||'',cat:f[3]||'',any:f[4]||0,aprox:!!f[5],gen:d.generes[f[6]||0]||'',ins:f[7]||[],
      nv:v.length,dur:ds.length?ds[ds.length>>1]:0,dor:v.some(x=>x[3]),e:c.e,t:c.t,dona:c.dona};
    c.n++;if(o.nv)c.ne++;return o});
  return {C,O,ins:d.instruments,terr:d.territoris,gens:d.generes.slice(1)};
}
const nomE=id=>ETAPES.find(e=>e.id===id)?.nom||id;
const anysE=id=>ETAPES.find(e=>e.id===id)?.anys||'';
const obraURL=o=>'../#/obra/'+encodeURIComponent(o.id);
const vida=c=>c.recull?'anònim':c.neix&&c.mor&&c.mor!==c.neix?c.neix+'–'+c.mor:c.neix?String(c.neix):'';
