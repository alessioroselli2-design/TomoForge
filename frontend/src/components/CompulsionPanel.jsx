import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {compulsionDirection,compulsionMoveSave} from "@/lib/compulsionRules";
import {actionBlock} from "@/lib/turnActions";
const field="w-full min-h-11 bg-input border p-2 text-base";
const targetBlank=()=>({name:"",self:false,distance:"",visible:false,total:"",immune:false,legendaryResistance:false});
function SaveFields({value,onChange,disabled}){
 const set=(k,v)=>onChange({...value,[k]:v});
 return <><label><input disabled={disabled} type="checkbox" checked={value.immune===true} onChange={e=>onChange({...value,immune:e.target.checked,total:"",legendaryResistance:false})}/> Immune all’ammaliamento</label>
 {!value.immune&&<><label className="block">Totale effettivo TS Saggezza<input className={field} disabled={disabled} type="number" value={value.total??""} onChange={e=>set("total",e.target.value)}/></label><label><input type="checkbox" checked={value.legendaryResistance===true} disabled={disabled} onChange={e=>set("legendaryResistance",e.target.checked)}/> Resistenza Leggendaria effettiva</label></>}
 </>;
}
export function CompulsionInputs({value={},onChange,disabled,range}){
 const targets=value.targets??[targetBlank()],setTargets=targets=>onChange({...value,targets}),update=(i,r)=>setTargets(targets.map((x,j)=>i===j?r:x));
 return <section className="space-y-2 border border-gold-deep/40 p-2 text-sm" data-testid="compulsion-inputs"><h4 className="text-gold">Compulsione · gittata {range} m</h4>
 {targets.map((r,i)=><div className="space-y-1 border p-2" key={i}><label><input type="checkbox" disabled={disabled} checked={r.self} onChange={e=>update(i,{...r,self:e.target.checked,name:e.target.checked?"Te stesso":"",distance:e.target.checked?"0":""})}/> Te stesso</label><label className="block">Creatura scelta<input className={field} disabled={disabled||r.self} value={r.name} onChange={e=>update(i,{...r,name:e.target.value})}/></label><label className="block">Distanza (m)<input className={field} type="number" step="any" min="0" max={range} disabled={disabled||r.self} value={r.distance} onChange={e=>update(i,{...r,distance:e.target.value})}/></label><label><input type="checkbox" disabled={disabled} checked={r.visible} onChange={e=>update(i,{...r,visible:e.target.checked})}/> Creatura visibile</label><SaveFields value={r} onChange={v=>update(i,v)} disabled={disabled}/>{targets.length>1&&<Button type="button" variant="outline" onClick={()=>setTargets(targets.filter((_,j)=>j!==i))}>RIMUOVI CREATURA</Button>}</div>)}
 <Button type="button" variant="outline" disabled={disabled||targets.length>=50} onClick={()=>setTargets([...targets,targetBlank()])}>AGGIUNGI CREATURA</Button></section>;
}
const blank={target:"",confirmTurn:false,moved:"",available:"",hazard:false,total:"",immune:false,legendaryResistance:false};
export function CompulsionEffect({attrs,row,refs,dynamic,catalog,disabled,onChange}){
 const p=row.compulsion,[f,setF]=React.useState(blank),[direction,setDirection]=React.useState(""),[horizontal,setHorizontal]=React.useState(false);
 const pending=p.targets.filter(r=>r.processed<p.serial),target=pending.find(r=>r.name===f.target)??pending[0],v={...f,target:target?.name??""},set=(k,x)=>setF(s=>({...s,[k]:x,target:target?.name??""}));
 return <section className="space-y-2 border border-gold-deep/40 p-2 text-sm" data-testid="compulsion-effect"><p className="text-gold">Compulsione · CD {p.dc} · creature: {p.targets.map(r=>r.name).join(", ")}.</p>
 <label className="block">Direzione orizzontale effettiva<input className={field} disabled={disabled} value={direction} onChange={e=>setDirection(e.target.value)}/></label><label><input type="checkbox" checked={horizontal} disabled={disabled} onChange={e=>setHorizontal(e.target.checked)}/> Direzione sul piano orizzontale</label>
 <Button type="button" className="w-full" disabled={disabled||!direction.trim()||!horizontal||Boolean(actionBlock(attrs,"bonus"))} onClick={()=>{try{onChange(compulsionDirection(attrs,row.id,{direction,horizontal}));setF(blank);setDirection("");setHorizontal(false);}catch(e){toast.error(e.message);}}}>INDICA DIREZIONE · AZIONE BONUS</Button>
 {p.direction&&<p>Direzione scelta: {p.direction}. Le creature possono agire prima; il movimento provoca normalmente opportunità, non viene imposto dentro un pericolo evidente.</p>}
 {target&&<><label className="block">Creatura che deve muoversi<select className={field} value={target.name} onChange={e=>setF({...blank,target:e.target.value})}>{pending.map(r=><option key={r.name}>{r.name}</option>)}</select></label>
 <label><input type="checkbox" checked={v.confirmTurn} onChange={e=>set("confirmTurn",e.target.checked)}/> Movimento effettivo nel prossimo turno della creatura verso {p.direction}</label>
 <label className="block">Movimento disponibile (m)<input className={field} type="number" step="any" min="0" value={v.available} onChange={e=>set("available",e.target.value)}/></label><label className="block">Movimento realmente percorso (m)<input className={field} type="number" step="any" min="0" value={v.moved} onChange={e=>set("moved",e.target.value)}/></label>
 <label><input type="checkbox" checked={v.hazard} onChange={e=>set("hazard",e.target.checked)}/> Un ostacolo o pericolo letale evidente ha limitato il movimento</label>
 <SaveFields value={v} onChange={setF} disabled={disabled}/>
 <Button type="button" className="w-full" disabled={disabled||!v.confirmTurn} onClick={()=>{try{onChange(compulsionMoveSave(attrs,row.id,{...v,serial:p.serial},refs,dynamic,catalog));setF(blank);}catch(e){toast.error(e.message);}}}>REGISTRA MOVIMENTO E TS</Button></>}
 </section>;
}
