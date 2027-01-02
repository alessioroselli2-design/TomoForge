import React from "react";
const field="w-full min-h-11 bg-input border border-gold-deep/40 p-2 text-base";
// Real choices only: the starting class's fixed grants are derived once when
// forging a new character, never imposed on a previously saved character.
export default function StartingTrainingPicker({plan,draft={},onChange}){
 const o=plan?.options;if(!o)return null;
 const active=draft.startingClassId===o.id?draft:{},skills=active.startingSkills??[],tools=active.startingTools??[];
 const update=(key,index,value,count)=>{const prev=key==="startingSkills"?skills:tools;const rows=Array.from({length:count},(_,i)=>i===index?value:prev[i]??"");onChange?.({...draft,startingClassId:o.id,startingSkills:skills,startingTools:tools,[key]:rows});};
 const slots=(kind,count,choices,selected,key)=>Array.from({length:count},(_,i)=><label className="block text-sm text-gold" key={key+i}>{kind} {i+1}<select data-testid={`starting-${key}-${i}`} className={field} value={selected[i]??""} onChange={e=>update(key,i,e.target.value,count)}><option value="">Scegli</option>{choices.filter(k=>k===selected[i]||!selected.includes(k)).map(k=><option key={k}>{k}</option>)}</select></label>);
 return <section className="space-y-2 border border-gold-deep/40 p-3" data-testid="starting-training"><h3 className="font-heading text-gold">Competenze iniziali · {o.name}</h3><p className="text-xs text-muted-foreground">Armature, armi, tiri salvezza e strumenti fissi sono assegnati automaticamente. Scegli soltanto le competenze previste dal manuale.</p><div className="text-sm">Tiri salvezza: {o.saves.join(" · ")}<br/>Armature: {o.armor.join(" · ")||"Nessuna"}<br/>Armi: {o.weapons.join(" · ")} {o.tools.length>0&&<><br/>Strumenti: {o.tools.join(" · ")}</>}</div>{slots("Abilità",o.count,o.skills,skills,"startingSkills")}{slots("Strumento",o.toolCount,o.toolChoices,tools,"startingTools")}{plan.errors.length>0&&<p className="text-xs text-amber-200" role="status">{plan.errors.join(" · ")}</p>}</section>;
}
