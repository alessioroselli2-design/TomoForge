import React from "react";
import {Button} from "@/components/ui/button";
import {abilityOptions} from "@/lib/abilityAdvance";
import {skillAbilities,resolveCheck,flashAvailable,expertiseLimit,expertiseOptions,learnedExpertise,learnExpertise} from "@/lib/checkRules";
import {toast} from "sonner";
const field="w-full min-h-11 border border-gold-deep/40 bg-input p-2 text-base";
export default function CheckRulesPanel({attrs,refs,dynamic,disabled,onChange}){
 const [kind,setKind]=React.useState("skill"),[ability,setAbility]=React.useState("des"),[skill,setSkill]=React.useState("Percezione"),[roll,setRoll]=React.useState(""),[flash,setFlash]=React.useState(false),[expert,setExpert]=React.useState("");
 let preview=null,error="";try{preview=resolveCheck(attrs,{kind,ability,skill,roll,flash},refs,dynamic);}catch(e){if(roll)error=e.message;}
 const known=learnedExpertise(attrs,refs),limit=expertiseLimit(attrs,refs);
 return <details className="border border-gold-deep/40 p-2 text-sm"><summary className="font-heading text-gold">Prove, tiri salvezza e iniziativa</summary><div className="space-y-2 mt-2">
 {limit>0&&<details className="border border-border p-2"><summary className="text-gold">Maestria nelle abilità · {known.length}/{limit}</summary>{known.length>0&&<p>{known.join(" · ")}</p>}{known.length<limit&&<><select className={field} aria-label="Abilità per la Maestria" value={expert} onChange={e=>setExpert(e.target.value)}><option value="">Scegli tra le competenze</option>{expertiseOptions(attrs).filter(s=>!known.includes(s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,""))).map(s=><option key={s}>{s}</option>)}</select><Button type="button" disabled={disabled||!expert} className="w-full" onClick={()=>{try{onChange(learnExpertise(attrs,expert,refs));setExpert("");}catch(e){toast.error(e.message);}}}>APPRENDI MAESTRIA</Button></>}</details>}
 <label className="block">Tiro<select className={field} aria-label="Tipo di tiro" value={kind} onChange={e=>{setKind(e.target.value);setFlash(false);}}><option value="skill">Prova di abilità</option><option value="save">Tiro salvezza</option><option value="ability">Prova di caratteristica</option><option value="initiative">Iniziativa</option></select></label>
 {kind==="skill"?<label className="block">Abilità<select className={field} value={skill} onChange={e=>setSkill(e.target.value)}>{Object.keys(skillAbilities).map(s=><option key={s}>{s}</option>)}</select></label>:kind!=="initiative"&&<label className="block">Caratteristica<select className={field} value={ability} onChange={e=>setAbility(e.target.value)}>{abilityOptions.map(([k,n])=><option key={k} value={k}>{n}</option>)}</select></label>}
 <label className="block">Risultato naturale del d20<input type="number" inputMode="numeric" min="1" max="20" className={field} value={roll} onChange={e=>setRoll(e.target.value)}/></label>
 {flashAvailable(attrs,refs)&&<Button type="button" variant={flash?"default":"outline"} size="sm" onClick={()=>setFlash(v=>!v)} disabled={disabled}>{flash?"LAMPO DI GENIO SELEZIONATO":"USA LAMPO DI GENIO"}</Button>}
 {preview&&<div data-testid="check-result" className="border border-gold-deep/30 p-2"><strong className="text-xl text-gold">{preview.total}</strong><p>d20 {preview.rolled}{preview.die!==preview.rolled?" → "+preview.die+" (Dote Affidabile)":""}{preview.parts.map(r=>" · "+r.label+" "+(r.value>=0?"+":"")+r.value)}</p></div>}
 {error&&<p className="text-xs text-amber-200">{error}</p>}{preview&&flash&&<Button type="button" className="w-full" disabled={disabled} onClick={()=>{onChange(preview.patch);setFlash(false);setRoll("");}}>REGISTRA LAMPO DI GENIO</Button>}
 </div></details>;
}
