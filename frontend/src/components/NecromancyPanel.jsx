import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {necromancer,grimHarvestState,preventNecromancyMaxReduction} from "@/lib/necromancyRules";
export default function NecromancyPanel({attrs,refs,disabled,onChange}){
 const c=necromancer(attrs,refs);
 const [amount,setAmount]=React.useState("");
 let state=null,error="";try{state=grimHarvestState(attrs);}catch(e){error=e.message;}
 if(!c)return null;
 return <section className="space-y-2 border border-gold-deep/40 p-2 text-sm"><h4 className="font-heading text-gold">Raccolto Macabro</h4>
 {state?.last&&<p>Ultimo: {state.last.target} · {state.last.healed} PF effettivamente recuperati (massimo {state.last.amount}).</p>}
 {c.level>=10&&<div className="space-y-2 border-t border-border pt-2"><h4 className="font-heading text-gold">Assuefatto alla Non Morte</h4><p>Resistenza necrotica applicata ai danni. I PF massimi non possono essere ridotti da effetti del gioco.</p>
 <label className="block text-xs">Riduzione effettiva dei PF massimi tentata (non normale danno)<input className="w-full min-h-11 bg-input border border-border p-2" type="number" min="1" max="9999" value={amount} onChange={e=>setAmount(e.target.value)}/></label>
 <Button type="button" className="w-full" variant="outline" disabled={disabled||!/^\d+$/.test(amount)||Number(amount)<1||Number(amount)>9999} onClick={()=>{try{onChange(preventNecromancyMaxReduction(attrs,amount,refs));setAmount("");}catch(e){toast.error(e.message);}}}>REGISTRA RIDUZIONE IMPEDITA</Button>
 {attrs.riduzione_pf_massimi_negata_gioco?.amount&&<p className="text-gold">Riduzione di {attrs.riduzione_pf_massimi_negata_gioco.amount} PF massimi impedita; nessuna modifica ai PF.</p>}</div>}
 {error&&<p role="alert">{error}</p>}</section>;
}
