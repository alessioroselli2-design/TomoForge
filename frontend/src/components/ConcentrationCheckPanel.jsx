import React from "react";
import {Button} from "@/components/ui/button";
import {pendingConcentration} from "@/lib/characterPlay";
import {resolveConcentrationSave,checkRollMode,luckyAvailable} from "@/lib/checkRules";
import {toast} from "sonner";
export default function ConcentrationCheckPanel({attrs,refs,dynamic,disabled,onChange}){
 const [roll,setRoll]=React.useState(""),[second,setSecond]=React.useState("");
 const [lucky,setLucky]=React.useState(false),[luckyRoll,setLuckyRoll]=React.useState(""),[luckyChoice,setLuckyChoice]=React.useState("extra");
 const canLuck=luckyAvailable(attrs,refs);
 let rows=[],error="",result=null,mode="normal";try{rows=pendingConcentration(attrs);mode=checkRollMode(attrs,{kind:"save",ability:"cos",concentration:true},refs,dynamic).mode;if(rows.length&&roll&&(!lucky||luckyRoll))result=resolveConcentrationSave(attrs,{roll,second,luckyRoll:lucky?luckyRoll:"",luckyChoice},refs,dynamic);}catch(e){error=e.message;}
 if(!rows.length)return null;
 return <section className="space-y-2 border border-gold-deep/50 p-3" aria-label="Prova di concentrazione">
 <h4 className="font-heading text-gold">Mantieni la concentrazione · CD {rows[0].dc}</h4>
 <p className="text-sm">{rows.length>1?rows.length+" tiri da risolvere":"Tiro salvezza su Costituzione"}</p>
 <label className="block text-sm">d20<input aria-label="d20 concentrazione" type="number" inputMode="numeric" min="1" max="20" value={roll} onChange={e=>setRoll(e.target.value)} className="w-full bg-input border border-border p-2"/></label>
 {mode!=="normal"&&<label className="block text-sm">Secondo d20 ({mode==="advantage"?"vantaggio":"svantaggio"})<input type="number" inputMode="numeric" min="1" max="20" value={second} onChange={e=>setSecond(e.target.value)} className="w-full bg-input border border-border p-2"/></label>}
 {(canLuck||lucky)&&<label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={lucky} disabled={!canLuck&&!lucky} onChange={e=>{setLucky(e.target.checked);setLuckyRoll("");setLuckyChoice("extra");}}/> Usa 1 punto fortuna</label>}
 {lucky&&<><label className="block text-sm">d20 aggiuntivo<input type="number" min="1" max="20" inputMode="numeric" value={luckyRoll} onChange={e=>setLuckyRoll(e.target.value)} className="w-full bg-input border border-border p-2"/></label><label className="block text-sm">Dado da usare<select className="w-full bg-input border border-border p-2" value={luckyChoice} onChange={e=>setLuckyChoice(e.target.value)}><option value="extra">Aggiuntivo</option><option value="first">Primo</option>{mode!=="normal"&&<option value="second">Secondo</option>}</select></label></>}
 {result&&<p className="text-sm text-gold">Totale {result.total} · {result.success?"Concentrazione mantenuta":"Concentrazione interrotta"}</p>}
 {error&&<p className="text-xs text-amber-200">{error}</p>}
 <Button type="button" className="w-full" disabled={disabled||!result} onClick={()=>{try{onChange(result.patch);setRoll("");setSecond("");setLucky(false);setLuckyRoll("");setLuckyChoice("extra");toast.success(result.success?"Concentrazione mantenuta":"Concentrazione terminata");}catch(e){toast.error(e.message);}}}>REGISTRA TIRO</Button>
 </section>;
}
