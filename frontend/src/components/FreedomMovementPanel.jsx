import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {freedomEscapeTargets} from "@/lib/freedomSpellRules";
import {freedomEscape} from "@/lib/walkingLedger";
const field="w-full min-h-11 bg-input border p-2 text-base";
export function FreedomMovementPanel({attrs,refs,dynamic,catalog,disabled,onChange}){
 const [id,setId]=React.useState(""),[fact,setFact]=React.useState(false),[spent,setSpent]=React.useState("0");
 const targets=freedomEscapeTargets(attrs);
 return <section className="space-y-2 border border-gold-deep/40 p-2 text-sm" data-testid="freedom-movement-effect">
  <p className="text-gold">Ignora il terreno difficile; nessuna paralisi o costrizione magica. Il nuoto non comporta movimento aggiuntivo; non conferisce respirazione acquatica.</p>
  {targets.length>0&&<><label className="block">Impedimento da cui liberarsi<select className={field} value={id} onChange={e=>{setId(e.target.value);setFact(false);}}><option value="">Scegli</option>{targets.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select></label>
  <label className="block"><input type="checkbox" checked={fact} onChange={e=>setFact(e.target.checked)}/> Impedimento effettivamente non magico</label><label className="block">Movimento speso fuori dal registro (m)<input className={field} type="number" step="any" min="0" value={spent} onChange={e=>setSpent(e.target.value)}/></label>
  <Button disabled={disabled||!id||!fact} type="button" className="w-full" onClick={()=>{try{onChange(freedomEscape(attrs,{id,nonmagical:fact,otherSpent:spent},refs,dynamic,catalog));setId("");setFact(false);setSpent("0");}catch(e){toast.error(e.message);}}}>LIBERATI · 1,5 M DI MOVIMENTO</Button></>}
 </section>;
}
