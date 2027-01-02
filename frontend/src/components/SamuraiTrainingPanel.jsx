import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {samuraiContext,samuraiTraining,samuraiTrainingOptions,samuraiTrainingChoiceValid,chooseSamuraiTraining,samuraiDeathState,samuraiConscious} from "@/lib/samuraiDeath";
const field="w-full bg-input border p-2 min-h-11";
export default function SamuraiTrainingPanel({attrs,refs,disabled,onChange}){
 const [kind,setKind]=React.useState("skill"),[name,setName]=React.useState("");
 const c=samuraiContext(attrs,refs);if(!c)return null;
 let s,d,options;try{s=samuraiTraining(attrs,refs);d=samuraiDeathState(attrs);options=samuraiTrainingOptions(attrs,refs);}catch(e){return <p role="alert">{e.message}</p>;}
 return <section data-testid="samurai-training" className="space-y-2 border border-gold-deep/35 p-2 text-sm"><h3 className="font-heading text-gold">Samurai</h3><details><summary>Competenza Bonus</summary>{s?<p>{s.name}</p>:<><label className="block">Tipo<select className={field} value={kind} onChange={e=>{setKind(e.target.value);setName("");}}><option value="skill">Abilità</option><option value="language">Lingua</option></select></label>{kind==="skill"?<select className={field} value={name} onChange={e=>setName(e.target.value)}><option value="">Scegli</option>{options.skills.map(n=><option key={n}>{n}</option>)}</select>:<input className={field} value={name} onChange={e=>setName(e.target.value)} placeholder="Lingua"/>}{kind==="skill"&&!options.skills.length&&<p>Tutte le abilità disponibili sono già competenti: scegli una lingua.</p>}<Button type="button" disabled={disabled||!samuraiTrainingChoiceValid(attrs,{kind,name},refs)} onClick={()=>{try{onChange(chooseSamuraiTraining(attrs,{kind,name},refs));}catch(e){toast.error(e.message);}}}>REGISTRA COMPETENZA</Button></>}</details>{c.level>=18&&<p>Forza di fronte alla Morte: quando scendi a 0 PF senza morire sul colpo, la reazione concede un turno extra. {samuraiConscious(attrs,refs)?"TURNO EXTRA IN CORSO · registra TS morte, agisci e termina prima di riprendere il turno interrotto.":d.used?"Utilizzo speso fino al riposo lungo.":"Disponibile nel pannello Registra danni."}</p>}</section>;
}
