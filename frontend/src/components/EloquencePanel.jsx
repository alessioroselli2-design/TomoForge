import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {eloquenceBard,eloquenceState,eloquenceInfo,unsettlingWords,unsettlingPending,resolveUnsettlingWords,universalSpeech,universalSpeechLimit} from "@/lib/eloquenceBard";
import {availableSpellSlots} from "@/lib/characterLivingCards";
import {actionBlock} from "@/lib/turnActions";
const field="w-full bg-input border p-2 min-h-11";
const wordBlank={target:"",distance:"",visible:false,roll:""},targetBlank={name:"",distance:""};
export default function EloquencePanel({attrs,refs,disabled,onChange}){
 const [words,setWords]=React.useState(wordBlank),[total,setTotal]=React.useState(""),[dc,setDc]=React.useState(""),[targets,setTargets]=React.useState([targetBlank]),[slot,setSlot]=React.useState("");
 const c=eloquenceBard(attrs,refs);if(!c)return null;
 let state,pending,info,speech,limit;try{state=eloquenceState(attrs);pending=unsettlingPending(attrs,refs);info=eloquenceInfo(attrs,"inspiration",refs);speech=eloquenceInfo(attrs,"universal-speech",refs);limit=universalSpeechLimit(attrs,refs);}catch(e){return <p role="alert">{e.message}</p>;}
 const die=c.level>=15?12:c.level>=10?10:c.level>=5?8:6;
 const apply=fn=>{try{onChange(fn());return true;}catch(e){toast.error(e.message);return false;}};
 const set=(key,value)=>setWords(old=>({...old,[key]:value}));
 const setTarget=(i,key,value)=>setTargets(old=>old.map((r,j)=>i===j?{...r,[key]:value}:r));
 return <section className="space-y-2 border border-gold-deep/35 p-2 text-sm" data-testid="eloquence-bard">
 <h3 className="font-heading text-gold">Collegio dell’Eloquenza</h3>
 <p>Arte Oratoria: d20 minimo 10 alle prove di Inganno e Persuasione.</p>
 <details><summary>Parole Inquietanti · 1 Ispirazione Bardica</summary>
 <label className="block">Creatura visibile<input className={field} maxLength="100" value={words.target} onChange={e=>set("target",e.target.value)}/></label>
 <label className="block">Distanza (m)<input type="number" min="0" max="18" className={field} value={words.distance} onChange={e=>set("distance",e.target.value)}/></label><label className="block"><input type="checkbox" checked={words.visible} onChange={e=>set("visible",e.target.checked)}/> Creatura visibile</label>
 <label className="block">d{die} effettivo<input type="number" min="1" max={die} className={field} value={words.roll} onChange={e=>set("roll",e.target.value)}/></label>
 <Button type="button" disabled={disabled||Boolean(actionBlock(attrs,"bonus"))||!info.pool.available||!words.target.trim()||words.distance===""||Number(words.distance)<0||Number(words.distance)>18||!words.visible||words.roll===""} onClick={()=>{if(apply(()=>unsettlingWords(attrs,words,refs)))setWords(wordBlank);}}>USA PAROLE INQUIETANTI</Button>
 {pending&&<div><p className="text-gold">{pending.target}: −{pending.die} al prossimo TS prima dell’inizio del tuo turno.</p><label className="block">Totale effettivo del prossimo TS<input type="number" className={field} value={total} onChange={e=>setTotal(e.target.value)}/></label><label className="block">CD (se nota)<input type="number" min="1" className={field} value={dc} onChange={e=>setDc(e.target.value)}/></label><Button type="button" disabled={disabled||total===""} onClick={()=>{if(apply(()=>resolveUnsettlingWords(attrs,{target:pending.target,total,dc},refs))){setTotal("");setDc("");}}}>RISOLVI TIRO SALVEZZA</Button></div>}
 {state.lastWords&&<p>{state.lastWords.target}: {state.lastWords.raw} − {state.lastWords.penalty} = {state.lastWords.total}{state.lastWords.success===undefined?"":state.lastWords.success?" · Riuscito":" · Fallito"}.</p>}</details>
 {c.level>=6&&<><p>Ispirazione Infallibile: il destinatario conserva il dado se la prova, il TS o l'attacco che lo utilizza fallisce.</p><details><summary>Linguaggio Universale · {speech.pool.available}/{speech.pool.total}</summary><p>Fino a {limit} creature entro 18 m comprendono tutte le lingue che parli per un’ora.</p>
 {targets.map((r,i)=><div className="border p-2" key={i}><label className="block">Creatura {i+1}<input className={field} maxLength="100" value={r.name} onChange={e=>setTarget(i,"name",e.target.value)}/></label><label className="block">Distanza (m)<input type="number" min="0" max="18" className={field} value={r.distance} onChange={e=>setTarget(i,"distance",e.target.value)}/></label>{targets.length>1&&<Button type="button" variant="outline" onClick={()=>setTargets(old=>old.filter((_,j)=>i!==j))}>RIMUOVI</Button>}</div>)}<Button type="button" variant="outline" disabled={targets.length>=limit} onClick={()=>setTargets(old=>[...old,targetBlank])}>AGGIUNGI CREATURA</Button>
 {!speech.pool.available&&<label className="block">Slot da spendere per un altro utilizzo<select className={field} value={slot} onChange={e=>setSlot(e.target.value)}><option value="">Scegli slot</option>{availableSpellSlots(attrs,1).map(r=><option key={r.index} value={r.index}>Livello {r.level} · {r.total-r.used} disponibili</option>)}</select></label>}
 <Button type="button" disabled={disabled||Boolean(actionBlock(attrs,"action"))||targets.some(r=>!r.name.trim()||r.distance==="")||!speech.pool.available&&slot===""} onClick={()=>{if(apply(()=>universalSpeech(attrs,{targets,slot:speech.pool.available?"":slot},refs))){setTargets([targetBlank]);setSlot("");}}}>ATTIVA LINGUAGGIO</Button>
 {state.speech.map(r=><p key={r.target} className="text-gold">{r.target} comprende le tue parole · {r.rounds} round.</p>)}</details></>}
 {c.level>=14&&<p>Ispirazione Contagiosa: nel pannello Ispirazione Bardica dopo un tiro riuscito del destinatario, usa la reazione per concedere un dado a una persona diversa.</p>}
 </section>;
}
