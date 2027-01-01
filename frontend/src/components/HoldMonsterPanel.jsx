import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {heldMonsterEndTurn} from "@/lib/holdMonsterRules";
const field="w-full min-h-11 bg-input border p-2 text-base";
function SaveFields({value={},onChange,disabled}){
 const set=(k,v)=>onChange({...value,[k]:v});
 return <><label className="block"><input type="checkbox" disabled={disabled} checked={value.immune===true} onChange={e=>onChange({...value,immune:e.target.checked,total:"",legendaryResistance:false})}/> Creatura immune alla paralisi</label>
 {!value.immune&&<><label className="block">Totale effettivo TS Saggezza<input className={field} disabled={disabled} type="number" value={value.total??""} onChange={e=>set("total",e.target.value)}/></label><label className="block"><input type="checkbox" checked={value.legendaryResistance===true} disabled={disabled} onChange={e=>set("legendaryResistance",e.target.checked)}/> Resistenza Leggendaria effettivamente usata</label></>}
 </>;
}
export function HoldMonsterInputs({value={},onChange,disabled,range=27}){
 const next=v=>onChange({immune:false,legendaryResistance:false,...v});
 return <section data-testid="hold-monster-inputs" className="space-y-2 border border-gold-deep/40 p-2 text-sm"><label className="block">Distanza effettiva del bersaglio (m)<input className={field} type="number" min="0" max={range} step="any" disabled={disabled} value={value.distance??""} onChange={e=>next({...value,distance:e.target.value})}/></label><SaveFields value={value} onChange={next} disabled={disabled}/></section>;
}
export function HoldMonsterEffect({attrs,row,disabled,onChange}){
 const p=row.hold_monster,[f,setF]=React.useState({immune:false,legendaryResistance:false,confirmEndTurn:false,total:""});if(!p)return null;
 return <section data-testid="hold-monster-effect" className="space-y-2 border border-gold-deep/40 p-2 text-sm"><p className="text-gold">{p.target} · paralizzato · CD Saggezza {p.dc} · TS Forza e Destrezza falliti automaticamente; vantaggio agli attacchi, colpi critici entro 1,5 m.</p>
 <p>Alla fine del turno della creatura può ripetere il TS. Nessuna azione del tuo personaggio viene consumata.</p>
 <label className="block"><input type="checkbox" disabled={disabled} checked={f.confirmEndTurn} onChange={e=>setF(s=>({...s,confirmEndTurn:e.target.checked}))}/> Fine effettiva del turno {p.turn+1} del bersaglio</label>
 <SaveFields value={f} onChange={setF} disabled={disabled}/>
 <Button type="button" className="w-full" disabled={disabled||!f.confirmEndTurn} onClick={()=>{try{onChange(heldMonsterEndTurn(attrs,row.id,{...f,turn:p.turn+1}));setF({immune:false,legendaryResistance:false,confirmEndTurn:false,total:""});}catch(e){toast.error(e.message);}}}>REGISTRA NUOVO TS SAGGEZZA</Button>
 </section>;
}
