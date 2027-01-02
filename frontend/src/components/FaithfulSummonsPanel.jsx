import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {faithfulInfo,faithfulSummons} from "@/lib/durableSummons";
const field="w-full bg-input border p-2 min-h-11";
const blank=()=>Array.from({length:4},()=>({name:"",creatureId:"",hp:""}));
export default function FaithfulSummonsPanel({attrs,refs,catalog,disabled,onChange}){
 const [rows,setRows]=React.useState(blank),[unwilling,setUnwilling]=React.useState(false);
 let info;try{info=faithfulInfo(attrs,refs);}catch(e){return <p role="alert">{e.message}</p>;}
 if(!info)return null;
 const creatures=(catalog?.summonCreatures??[]).filter(r=>r.kind==="beast"&&r.cr<=2);
 const set=(i,p)=>setRows(old=>old.map((r,j)=>i===j?{...r,...p}:r));
 return <section className="space-y-2 border border-gold-deep/35 p-2 text-sm" data-testid="faithful-summons"><h3 className="font-heading text-gold">Evocazioni Fedeli · {info.pool.available}/{info.pool.total}</h3>
 {info.ready?<><p>Quattro bestie scelte GS ≤2, un’ora senza concentrazione né slot, a difesa del druido.</p>{String(attrs.pf_attuali)!=="0"&&<label><input type="checkbox" checked={unwilling} onChange={e=>setUnwilling(e.target.checked)}/> Incapacitato contro la tua volontà</label>}{rows.map((r,i)=><div className="space-y-1 border border-border p-2" key={i}><label>Bestia {i+1}<select className={field} value={r.creatureId} onChange={e=>set(i,{creatureId:e.target.value,hp:""})}><option value="">Scegli dal manuale</option>{creatures.map(c=><option key={c.id} value={c.id}>{c.name} · GS {c.cr} · {c.baseHP+2*c.hitDice} PF</option>)}</select></label><label>Nome identificativo<input className={field} maxLength="100" value={r.name} onChange={e=>set(i,{name:e.target.value})}/></label></div>)}<Button type="button" disabled={disabled||rows.some(r=>!r.name.trim()||!r.creatureId)||String(attrs.pf_attuali)!=="0"&&!unwilling} onClick={()=>{try{onChange(faithfulSummons(attrs,{rows,unwilling},catalog,refs));setRows(blank());}catch(e){toast.error(e.message);}}}>EVOCA LE QUATTRO BESTIE</Button></>:<p className="text-xs">Disponibile quando scendi a 0 PF o sei incapacitato involontariamente.</p>}
 </section>;
}
