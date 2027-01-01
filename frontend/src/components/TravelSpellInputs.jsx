import React from 'react';
import {Button} from '@/components/ui/button';
const field='w-full min-h-11 border border-border bg-input p-2 text-sm';
export default function TravelSpellInputs({profile,targets,onChange,slotLevel,twin,distant,disabled,free}){
 const rows=targets??[],self=rows.some(r=>r.self),others=rows.filter(r=>!r.self),max=profile.kind==='trace'?30:Math.max(1,slotLevel??1)+(twin?1:0);
 const change=(index,patch)=>onChange(rows.map((r,i)=>i===index?{...r,...patch}:r));
 return <div data-testid="travel-spell-targets" className="space-y-2 border border-gold-deep/40 p-2 text-sm"><p>{profile.label} · {profile.kind==='longstrider'?'+3 m di velocità per creatura '+(distant?'entro 9 m.':'toccata.'):' +10 Furtività, tracce rintracciabili solo magicamente. Creature scelte entro 9 m.'}</p>{profile.kind==='longstrider'&&<p>Fino a {max} {max===1?'creatura':'creature'}{free?' · senza slot: una creatura (due se Gemellato)':''}.</p>}
 <label className="block"><input type="checkbox" checked={self} disabled={disabled||!self&&rows.length>=max} onChange={e=>onChange(e.target.checked?[{self:true},...others]:others)}/> Te stesso</label>
 {rows.map((r,i)=>r.self?null:<div key={i} className="border border-gold-deep/25 p-2 space-y-1"><label className="block">Creatura {i+1}<input className={field} disabled={disabled} value={r.name??''} onChange={e=>change(i,{name:e.target.value})}/></label>{profile.kind==='longstrider'&&!distant?<label className="block"><input type="checkbox" checked={r.touched===true} disabled={disabled} onChange={e=>change(i,{touched:e.target.checked})}/> Creatura toccata</label>:<label className="block">Distanza (m)<input className={field} type="number" min="0" max="9" step="0.5" disabled={disabled} value={r.distance??''} onChange={e=>change(i,{distance:e.target.value})}/></label>}<Button type="button" variant="outline" disabled={disabled} onClick={()=>onChange(rows.filter((_,n)=>n!==i))}>RIMUOVI</Button></div>)}
 <Button type="button" variant="outline" disabled={disabled||rows.length>=max} onClick={()=>onChange([...rows,{self:false,name:'',...(profile.kind==='longstrider'&&!distant?{touched:false}:{distance:''})}])}>AGGIUNGI CREATURA</Button></div>;
}
