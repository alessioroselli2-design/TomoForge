import React from 'react';
import {Button} from '@/components/ui/button';
const field='w-full min-h-11 border border-border bg-input p-2 text-sm';
export default function SupportDieInputs({profile,targets,onChange,range,twin,disabled}){
 const rows=targets??[],self=rows.some(r=>r.self),others=rows.filter(r=>!r.self),max=twin?2:1;
 const change=(index,patch)=>onChange(rows.map((r,i)=>i===index?{...r,...patch}:r));
 return <div data-testid="support-die-targets" className="space-y-2 border border-gold-deep/40 p-2 text-sm"><p>{profile.label} · un d4 {profile.kind==='resistance'?'al tiro salvezza':'alla prova di caratteristica'} scelta. Termina quando utilizzato.</p><p>{range===0?'Contatto':`Entro ${range} m`} · {max===2?'due creature consenzienti':'una creatura consenziente'}.</p>
 <label className="block"><input type="checkbox" checked={self} disabled={disabled||!self&&rows.length>=max} onChange={e=>onChange(e.target.checked?[{self:true},...others]:others)}/> Te stesso</label>
 {rows.map((r,i)=>r.self?null:<div key={i} className="border border-gold-deep/25 p-2 space-y-1"><label className="block">Creatura {i+1}<input className={field} disabled={disabled} value={r.name??''} onChange={e=>change(i,{name:e.target.value})}/></label><label className="block"><input type="checkbox" checked={r.willing===true} disabled={disabled} onChange={e=>change(i,{willing:e.target.checked})}/> Creatura consenziente</label>{range===0?<label className="block"><input type="checkbox" checked={r.touched===true} disabled={disabled} onChange={e=>change(i,{touched:e.target.checked})}/> Creatura toccata</label>:<label className="block">Distanza (m)<input className={field} type="number" min="0" max={range??0} step="0.5" disabled={disabled} value={r.distance??''} onChange={e=>change(i,{distance:e.target.value})}/></label>}<Button type="button" variant="outline" disabled={disabled} onClick={()=>onChange(rows.filter((_,n)=>n!==i))}>RIMUOVI</Button></div>)}
 <Button type="button" variant="outline" disabled={disabled||rows.length>=max} onClick={()=>onChange([...rows,{self:false,name:'',willing:false,...(range===0?{touched:false}:{distance:''})}])}>AGGIUNGI CREATURA</Button></div>;
}
