import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import SpellTrainingPicker from "@/components/SpellTrainingPicker";
import {spellTrainingRow,trainingUnconfigured,configureSpellTraining} from "@/lib/spellTrainingFeats";
export default function SpellTrainingFeatsPanel({attrs,refs,catalog,disabled,onChange}){
 const [choices,setChoices]=React.useState({});
 const pending=trainingUnconfigured(attrs),initiate=spellTrainingRow(attrs,"magic-initiate"),ritual=spellTrainingRow(attrs,"ritual-caster"),sniper=spellTrainingRow(attrs,"spell-sniper"),wood=spellTrainingRow(attrs,"wood-elf-magic"),art=spellTrainingRow(attrs,"artificer-initiate");
 if(!pending.length&&!initiate&&!ritual&&!sniper&&!wood&&!art)return null;
 const apply=fn=>{try{onChange(fn());return true;}catch(e){toast.error(e.message);return false;}};
 return <section className="space-y-2 border border-gold-deep/35 p-2 text-sm" data-testid="spell-training-feats"><h3 className="font-heading text-gold">Talenti di addestramento magico</h3>
 {pending.map(r=><details key={r.index}><summary>{r.name} · completa le scelte originali</summary><SpellTrainingPicker kind={r.k} catalog={catalog} choice={choices[r.index]??{}} onChange={p=>setChoices(o=>({...o,[r.index]:{...o[r.index],...p}}))} disabled={disabled}/><Button type="button" disabled={disabled||!choices[r.index]?.trainingClass} onClick={()=>apply(()=>configureSpellTraining(attrs,r.index,choices[r.index],catalog,refs))}>CONFERMA SCELTE DEL TALENTO</Button></details>)}
 {art?.classe_talento&&<p>Rudimenti da Artefice: {[...(art.trucchetti_talento??[]),art.incantesimo_talento].filter(Boolean).map(r=>r.name).join(" · ")}. INT, un lancio gratuito per riposo lungo; anche con slot disponibili. Competenza: {art.strumento_talento?.name}. Puoi usare quello strumento come focus per incantesimi con INT, rispettando componenti costose o consumate.</p>}
 {wood?.classe_talento&&<p>Magia degli Elfi dei Boschi: {(wood.trucchetti_talento??[]).map(r=>r.name).join(" · ")}. Passo Veloce e Passare Senza Tracce dal grimorio, separati dagli slot.</p>}
 {initiate?.classe_talento&&<p>Iniziato alla Magia: {[...(initiate.trucchetti_talento??[]),initiate.incantesimo_talento].filter(Boolean).map(r=>r.name).join(" · ")}. Lanci nel grimorio.</p>}
 {sniper?.classe_talento&&<p>Cecchino Magico: {(sniper.trucchetti_talento??[]).map(r=>r.name).join(" · ")}. Gittata numerica raddoppiata negli incantesimi con tiro per colpire; gli attacchi a distanza ignorano metà e tre quarti di copertura.</p>}
 {ritual?.classe_talento&&<><p>Libro rituale: copia rituali dal grimorio fino al livello {Math.ceil(Number(attrs.livello)/2)}, due ore e 50 mo per livello dell’incantesimo.</p><ul>{(ritual.rituali_talento??[]).map(r=><li key={r.id}>Liv. {r.level} · {r.name}</li>)}</ul></>}</section>;
}
