import React from "react";
import {Button} from "@/components/ui/button";
import {warMage} from "@/lib/warMagic";
const field="w-full min-h-11 border border-border bg-input p-2 text-base";
export default function DeflectingShroudPicker({attrs,refs,targets=[],onChange,disabled}){
 const context=warMage(attrs,refs);
 if(!context||context.level<14)return null;
 const update=(i,key,v)=>onChange(targets.map((t,j)=>i===j?{...t,[key]:v}:t));
 return <div className="space-y-2 border border-gold-deep/40 p-2 text-sm"><h4 className="font-heading text-gold">Sudario di Deviazione</h4><p className="text-xs">Fino a tre creature entro 18 m: {Math.floor(context.level/2)} danni da forza ciascuna, senza un’altra reazione.</p>
 {targets.map((t,i)=><div className="grid gap-1 border border-border p-2" key={i}><label>Creatura {i+1}<input className={field} maxLength={100} disabled={disabled} value={t.name} onChange={e=>update(i,"name",e.target.value)}/></label><label>Distanza creatura {i+1} (metri)<input type="number" step="0.5" min="0" max="18" className={field} disabled={disabled} value={t.distance} onChange={e=>update(i,"distance",e.target.value)}/></label><Button type="button" variant="outline" disabled={disabled} onClick={()=>onChange(targets.filter((_,j)=>i!==j))}>RIMUOVI BERSAGLIO</Button></div>)}
 {targets.length<3&&<Button type="button" variant="outline" className="w-full" disabled={disabled} onClick={()=>onChange([...targets,{name:"",distance:""}])}>AGGIUNGI BERSAGLIO</Button>}</div>;
}
