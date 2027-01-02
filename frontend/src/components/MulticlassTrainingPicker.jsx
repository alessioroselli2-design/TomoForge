import React from "react";
import {entryTrainingOptions} from "@/lib/multiclassTraining";
const field="w-full min-h-11 bg-input border border-gold-deep/50 p-2 text-base";
export default function MulticlassTrainingPicker({attrs,name,catalog,refs,choice={},onChange,disabled}){
 const g=entryTrainingOptions(attrs,name,catalog,refs);if(!g)return null;
 const fixed=[...g.armor,...g.weapons,...g.tools];
 return <div className="space-y-2 border border-border p-3 text-sm"><h3 className="font-heading text-gold">Competenze multiclasse · {name}</h3>{fixed.length>0&&<p>Automatiche: {fixed.join(" · ")}</p>}
 {g.needsSkill&&<label className="block">Nuova competenza di abilità<select className={field} disabled={disabled} value={choice.skill??""} onChange={e=>onChange({...choice,skill:e.target.value})}><option value="">Scegli abilità</option>{g.skills.map(s=><option key={s}>{s}</option>)}</select></label>}
 {g.needsInstrument&&<label className="block">Nuovo strumento musicale<select className={field} disabled={disabled} value={choice.instrument??""} onChange={e=>onChange({...choice,instrument:e.target.value})}><option value="">Scegli strumento</option>{g.instruments.map(s=><option key={s}>{s}</option>)}</select></label>}
 {!fixed.length&&!g.needsSkill&&!g.needsInstrument&&<p>Nessuna competenza aggiuntiva.</p>}<p className="text-xs">Non ottieni i tiri salvezza o l'equipaggiamento iniziale della nuova classe.</p></div>;
}
