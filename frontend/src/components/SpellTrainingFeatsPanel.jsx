import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import SpellTrainingPicker from "@/components/SpellTrainingPicker";
import {spellTrainingRow,trainingUnconfigured,configureSpellTraining} from "@/lib/spellTrainingFeats";
export default function SpellTrainingFeatsPanel({attrs,refs,catalog,disabled,onChange}){
 const [choices,setChoices]=React.useState({});
 const pending=trainingUnconfigured(attrs),initiate=spellTrainingRow(attrs,"magic-initiate"),ritual=spellTrainingRow(attrs,"ritual-caster");
 if(!pending.length&&!initiate&&!ritual)return null;
 const apply=fn=>{try{onChange(fn());return true;}catch(e){toast.error(e.message);return false;}};
 return <section className="space-y-2 border border-gold-deep/35 p-2 text-sm" data-testid="spell-training-feats"><h3 className="font-heading text-gold">Iniziato alla Magia / Incantatore Rituale</h3>
 {pending.map(r=><details key={r.index}><summary>{r.name} · completa le scelte originali</summary><SpellTrainingPicker kind={r.k} catalog={catalog} choice={choices[r.index]??{}} onChange={p=>setChoices(o=>({...o,[r.index]:{...o[r.index],...p}}))} disabled={disabled}/><Button type="button" disabled={disabled||!choices[r.index]?.trainingClass} onClick={()=>apply(()=>configureSpellTraining(attrs,r.index,choices[r.index],catalog,refs))}>CONFERMA SCELTE DEL TALENTO</Button></details>)}
 {initiate?.classe_talento&&<p>Iniziato alla Magia: {[...(initiate.trucchetti_talento??[]),initiate.incantesimo_talento].filter(Boolean).map(r=>r.name).join(" · ")}. Lanci nel grimorio.</p>}
 {ritual?.classe_talento&&<><p>Libro rituale: copia rituali dal grimorio fino al livello {Math.ceil(Number(attrs.livello)/2)}, due ore e 50 mo per livello dell’incantesimo.</p><ul>{(ritual.rituali_talento??[]).map(r=><li key={r.id}>Liv. {r.level} · {r.name}</li>)}</ul></>}</section>;
}
