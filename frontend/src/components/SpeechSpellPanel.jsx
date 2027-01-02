import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {recordSpeechQuestion} from "@/lib/speechSpellRules";
const field="w-full min-h-11 bg-input border p-2 text-base";
export function DeadSpeechInputs({value={},onChange,disabled}){
 const set=(k,v)=>onChange({...value,[k]:v});
 return <section className="space-y-2 border border-gold-deep/40 p-2 text-sm" data-testid="dead-speech-inputs"><h4 className="text-gold">Parlare con i Morti</h4>
 <label className="block">Identificativo del cadavere<input className={field} maxLength="100" disabled={disabled} value={value.name??""} onChange={e=>set("name",e.target.value)}/></label>
 <label className="block">Distanza del cadavere (m)<input className={field} type="number" step="any" min="0" max="3" disabled={disabled} value={value.distance??""} onChange={e=>set("distance",e.target.value)}/></label>
 <label className="block"><input type="checkbox" checked={value.hasMouth===true} disabled={disabled} onChange={e=>set("hasMouth",e.target.checked)}/> Il cadavere ha ancora la bocca</label>
 <label className="block">Condizione effettiva<select className={field} value={value.undead===false?"corpse":value.undead===true?"undead":""} disabled={disabled} onChange={e=>set("undead",e.target.value==="corpse"?false:e.target.value==="undead"?true:undefined)}><option value="">Scegli</option><option value="corpse">Cadavere, non non morto</option><option value="undead">Non morto</option></select></label>
 <label className="block">Lanci precedenti da altre creature<select className={field} value={value.recentOther===false?"none":value.recentOther===true?"recent":""} disabled={disabled} onChange={e=>set("recentOther",e.target.value==="none"?false:e.target.value==="recent"?true:undefined)}><option value="">Scegli fatto effettivo</option><option value="none">Nessun lancio negli ultimi 10 giorni</option><option value="recent">Ha già ricevuto il lancio</option></select></label><p className="text-xs">I lanci registrati qui vengono controllati automaticamente.</p>
 </section>;
}
export function SpeechEffectPanel({attrs,row,disabled,onChange}){
 const p=row.speech_dialogue,[target,setTarget]=React.useState(""),[beast,setBeast]=React.useState(false),[question,setQuestion]=React.useState(""),[answer,setAnswer]=React.useState("");
 if(!p)return null;
 const limit=p.kind==="dead"?5:50;
 return <div data-testid="speech-effect-panel" className="space-y-2 border border-gold-deep/40 p-2 text-sm">
 {p.kind==="dead"?<p className="text-gold">{p.target} · {5-p.questions.length}/5 domande disponibili. Il Master comunica le risposte; il cadavere conosce ciò che sapeva in vita.</p>:<p className="text-gold">Puoi comprendere e parlare con le bestie mentre l’effetto è attivo. Il Master fornisce ciò che sanno.</p>}
 {p.questions.map((q,i)=><div key={i} className="border p-1"><p>{i+1}. {q.target?q.target+": ":""}{q.question}</p>{q.answer&&<p className="text-muted-foreground">{q.answer}</p>}</div>)}
 {p.questions.length<limit&&<>{p.kind==="beast"&&<><label className="block">Bestia effettiva<input className={field} maxLength="100" value={target} onChange={e=>setTarget(e.target.value)}/></label><label className="block"><input type="checkbox" checked={beast} onChange={e=>setBeast(e.target.checked)}/> È una bestia con cui sto comunicando</label></>}
 <label className="block">Domanda effettiva<textarea className={field} maxLength="300" value={question} onChange={e=>setQuestion(e.target.value)}/></label><label className="block">Risposta del Master (facoltativa)<textarea className={field} maxLength="300" value={answer} onChange={e=>setAnswer(e.target.value)}/></label>
 <Button type="button" className="w-full" disabled={disabled||!question.trim()||p.kind==="beast"&&(!target.trim()||!beast)} onClick={()=>{try{onChange(recordSpeechQuestion(attrs,row.id,{target,beast,question,answer}));setQuestion("");setAnswer("");}catch(e){toast.error(e.message);}}}>REGISTRA DOMANDA</Button></>}
 </div>;
}
