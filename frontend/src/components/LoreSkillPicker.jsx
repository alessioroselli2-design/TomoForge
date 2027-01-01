import React from "react";
import {loreSkillOptions} from "@/lib/bardLore";
const field="w-full min-h-11 bg-input border border-gold-deep/50 p-2 text-base";
export default function LoreSkillPicker({attrs,choice=[],onChange,disabled}){
 const options=loreSkillOptions(attrs),count=Math.min(3,options.length);
 return <div className="space-y-2 border border-border p-3 text-sm"><h3 className="font-heading text-gold">Competenze bonus · Collegio della Sapienza</h3><p>Scegli {count} nuove abilità tra quelle non ancora possedute.</p>{Array.from({length:count},(_,i)=><label className="block" key={i}>Competenza {i+1}<select data-testid={`lore-skill-${i}`} aria-label={`Competenza ${i+1} del Collegio della Sapienza`} className={field} disabled={disabled} value={choice[i]??""} onChange={e=>{const next=Array.from({length:count},(_,j)=>choice[j]??"");next[i]=e.target.value;onChange(next);}}><option value="">Scegli abilità</option>{options.filter(v=>v===choice[i]||!choice.includes(v)).map(v=><option key={v}>{v}</option>)}</select></label>)}</div>;
}
