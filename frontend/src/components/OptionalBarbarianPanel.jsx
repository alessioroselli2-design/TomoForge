import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {primalKnowledgeInfo,learnPrimalKnowledge,pounceInfo,togglePounce} from "@/lib/optionalBarbarian";
export default function OptionalBarbarianPanel({attrs,refs,dynamic,catalog,disabled,onChange}){
 const [skill,setSkill]=React.useState("");
 let knowledge,pounce;try{knowledge=primalKnowledgeInfo(attrs,refs);pounce=pounceInfo(attrs,refs,dynamic,catalog);}catch(e){return <p role="alert">{e.message}</p>;}
 if(!knowledge&&!pounce)return null;
 const apply=fn=>{if(disabled)return;try{onChange(fn());setSkill("");}catch(e){toast.error(e.message);}};
 return <section className="space-y-2 border border-gold-deep/40 p-2" data-testid="optional-barbarian"><h4 className="font-heading text-gold">Privilegi opzionali del Barbaro · Tasha</h4>
 {knowledge&&<div className="space-y-2"><strong>Conoscenza Primordiale</strong><p className="text-xs">Una competenza aggiuntiva al 3° e al 10° livello da Barbaro, se prevista dalla campagna.</p>{knowledge.chosen.map(r=><p key={r.level}>Livello {r.level}: {r.skill}</p>)}{knowledge.next&&<><label className="block">Competenza di livello {knowledge.next}<select className="w-full min-h-11 border bg-input p-2" value={skill} onChange={e=>setSkill(e.target.value)}><option value="">Scegli una nuova competenza</option>{knowledge.available.map(s=><option key={s}>{s}</option>)}</select></label><Button type="button" disabled={disabled||!knowledge.available.includes(skill)} onClick={()=>apply(()=>learnPrimalKnowledge(attrs,skill,refs))}>APPRENDI COMPETENZA</Button></>}</div>}
 {pounce&&<div><strong>Balzo Istintivo</strong><label className="block"><input type="checkbox" checked={pounce.enabled} disabled={disabled} onChange={e=>apply(()=>togglePounce(attrs,e.target.checked,refs))}/> Regola opzionale concordata per la campagna</label><p className="text-xs">{pounce.maximum===null?"Imposta la velocità nella scheda.":"Fino a "+pounce.maximum+" m di movimento aggiuntivo come parte dell’azione bonus per entrare in ira."}</p></div>}
 </section>;
}
