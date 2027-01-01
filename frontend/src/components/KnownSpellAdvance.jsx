import React from "react";
import {knownSpellAdvanceOptions} from "@/lib/knownSpellAdvance";
const field="w-full min-h-11 bg-input border border-gold-deep/50 p-2 text-base";
export default function KnownSpellAdvance({attrs,catalog,className,nextLevel,refs,subclass,value={},onChange,disabled}){
 const choices=knownSpellAdvanceOptions(attrs,catalog,className,nextLevel,refs,subclass);
 const from=choices.choices.filter(r=>r.options.length);
 if(!from.length)return null;
 const chosen=from.find(r=>r.from.index===String(value.from));
 return <details data-testid="known-spell-advance" className="space-y-2 border border-gold-deep/40 p-3"><summary className="font-heading text-gold cursor-pointer">Sostituzione facoltativa di un incantesimo conosciuto</summary><p className="text-sm">Una scelta della classe che avanza, secondo il suo livello e la lista verificata. Non cambia gli incantesimi delle altre classi.</p>
 <label className="block text-sm">Incantesimo da sostituire<select aria-label="Incantesimo da sostituire" className={field} disabled={disabled} value={chosen?.from.index??""} onChange={e=>onChange({from:e.target.value,to:""})}><option value="">Mantieni gli incantesimi</option>{from.map(({from:x})=><option key={x.index} value={x.index}>{x.name} · liv. {x.level}</option>)}</select></label>
 {chosen&&<label className="block text-sm">Nuovo incantesimo conosciuto<select aria-label="Nuovo incantesimo conosciuto" className={field} disabled={disabled} value={value.to??""} onChange={e=>onChange({...value,to:e.target.value})}><option value="">Scegli incantesimo</option>{chosen.options.map(x=><option key={x.id} value={x.id}>{x.name} · liv. {x.level}</option>)}</select></label>}
 </details>;
}
