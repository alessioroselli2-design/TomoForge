import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {levitationMove} from "@/lib/walkingLedger";
const field="w-full min-h-11 bg-input border p-2 text-base";
export function LevitationInputs({value={},onChange,disabled}){
 const set=(k,v)=>onChange({...value,[k]:v});
 return <section data-testid="levitation-inputs" className="space-y-2 border border-gold-deep/40 p-2 text-sm"><label className="block">Peso complessivo (kg)<input className={field} type="number" step="any" min="0" max="225" disabled={disabled} value={value.weight??""} onChange={e=>set("weight",e.target.value)}/></label>
 <label className="block">Salita iniziale effettiva (m)<input className={field} type="number" step="any" min="0" max="6" disabled={disabled} value={value.altitude??""} onChange={e=>set("altitude",e.target.value)}/></label>
 <label><input type="checkbox" checked={value.clearPath===true} disabled={disabled} onChange={e=>set("clearPath",e.target.checked)}/> Percorso verticale libero</label></section>;
}
const blank={kind:"up",meters:"",surface:false,terrain:"normal",otherSpent:"0"};
export function LevitationEffect({attrs,row,refs,dynamic,catalog,disabled,onChange}){
 const p=row.levitation,[f,setF]=React.useState(blank);
 const set=(k,v)=>setF(s=>({...s,[k]:v})),vertical=attrs.turno_gioco?.levitationMovement?.vertical??0;
 return <section className="space-y-2 border border-gold-deep/40 p-2 text-sm" data-testid="levitation-effect"><p className="text-gold">Quota {p.altitude} m · movimento verticale rimasto {Math.max(0,6-vertical)} m. Non conferisce volo libero. Alla fine dell’incantesimo scendi dolcemente.</p>
 <label className="block">Spostamento reale<select className={field} value={f.kind} onChange={e=>setF({...blank,kind:e.target.value})}><option value="up">Sali</option><option value="down">Scendi</option><option value="horizontal">Spinta o trazione su superficie fissa</option></select></label>
 <label className="block">Spostamento (m)<input className={field} type="number" step="any" min="0" value={f.meters} onChange={e=>set("meters",e.target.value)}/></label>
 {f.kind==="horizontal"&&<><label><input type="checkbox" checked={f.surface} onChange={e=>set("surface",e.target.checked)}/> Superficie fissa effettivamente a portata</label><label className="block">Terreno della superficie<select className={field} value={f.terrain} onChange={e=>set("terrain",e.target.value)}><option value="normal">Normale</option><option value="nonmagical">Difficile non magico</option><option value="magical">Difficile magico</option></select></label></>}
 <label className="block">Altro movimento già speso (m)<input className={field} type="number" step="any" min="0" value={f.otherSpent} onChange={e=>set("otherSpent",e.target.value)}/></label>
 <Button type="button" className="w-full" disabled={disabled||!f.meters} onClick={()=>{try{onChange(levitationMove(attrs,f,refs,dynamic,catalog));setF({...blank,kind:f.kind});}catch(e){toast.error(e.message);}}}>REGISTRA MOVIMENTO IN LEVITAZIONE</Button></section>;
}
