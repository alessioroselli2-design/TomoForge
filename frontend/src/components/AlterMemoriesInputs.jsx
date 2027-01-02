import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {alterMemories,memoryActionPlan,endMemoryTarget} from "@/lib/alterMemories";
const field="w-full min-h-11 bg-input border border-border p-2 text-sm";
const time=n=>{const sec=n*6,h=Math.floor(sec/3600),m=Math.floor(sec%3600/60),s=sec%60;return [h?h+" h":null,m?m+" min":null,s?s+" s":null].filter(Boolean).join(" ")||"0 s";};
export function MemoryCharmInputs({plan,value,onChange,disabled,split}){
 const targets=split?split.state.targets.filter(t=>t.outcome==="failure"):null;
 return <section className="space-y-2 border border-gold-deep/40 p-2 text-sm" data-testid="memory-charm-inputs"><h4 className="font-heading text-gold">Alterare Ricordi</h4>
 <label className="flex items-center gap-2"><input type="checkbox" checked={Boolean(value)} disabled={disabled||targets?.length===0} onChange={e=>onChange(e.target.checked?{target:targets?.length===1?targets[0].name:"",charmed:false}:null)}/> Rendi inconsapevole un bersaglio effettivamente affascinato</label>
 {value&&<>{targets?<label>Creatura affascinata<select className={field} value={value.target} onChange={e=>onChange({...value,target:e.target.value,charmed:false})}><option value="">Scegli</option>{targets.map(t=><option key={t.name}>{t.name}</option>)}</select></label>:<label>Creatura effettivamente affascinata<input aria-label="Bersaglio Alterare Ricordi" className={field} maxLength={100} value={value.target} onChange={e=>onChange({...value,target:e.target.value,charmed:false})}/></label>}
 <label className="flex items-center gap-2"><input type="checkbox" checked={value.charmed===true} onChange={e=>onChange({...value,charmed:e.target.checked})}/> Il bersaglio sta realmente subendo l'affascinamento di questo lancio</label>
 <p className="text-xs">Non si accorge dell'affascinamento; prima che termini potrai usare un'azione per tentare di cancellare parte del tempo trascorso (TS Intelligenza, CD Mago {plan.dc}).</p></>}
 </section>;
}
export function MemoryActionPanel({attrs,row,refs,disabled,onChange}){
 const [value,setValue]=React.useState({rounds:"",stillCharmed:false,mode:"normal",reported:"",roll:"",modifier:"",second:""});
 const change=p=>setValue(v=>({...v,...p})),r=row.alter_memory;
 const plan=memoryActionPlan(attrs,row,refs);
 return <section className="space-y-2 border border-gold-deep/40 p-2 text-sm" data-testid="memory-action-panel"><h4 className="font-heading text-gold">Alterare Ricordi · {r.target}</h4>
 <p>La creatura non è consapevole dell'affascinamento. {r.ended?"L’affascinamento è terminato.":r.used?"Azione già utilizzata per questo lancio.":"Tempo trascorso: "+time(r.elapsed)+"."}</p>
 {r.last&&<p className="text-gold">{r.last.success?"TS riuscito: ricordi conservati.":"TS fallito: dimentica "+time(r.last.forgotten)+"."}</p>}
 {plan&&<>{plan.block&&<p className="text-amber-200">{plan.block}</p>}{plan.max<1?<p>Attendi che trascorra tempo di gioco prima di alterare i ricordi.</p>:<><p>Tempo massimo attuale: {time(plan.max)}. TS Intelligenza · CD {plan.dc}.</p>
 <label>Intervallo da dimenticare (1 round = 6 secondi)<input className={field} type="number" min="1" max={plan.max} value={value.rounds} onChange={e=>change({rounds:e.target.value})}/></label>
 <label className="flex items-center gap-2"><input type="checkbox" checked={value.stillCharmed} onChange={e=>change({stillCharmed:e.target.checked})}/> La creatura è ancora realmente affascinata</label>
 <label>Esito del TS comunicato dal Master, oppure calcola dai dadi<select className={field} value={value.reported} onChange={e=>change({reported:e.target.value,roll:"",modifier:"",second:""})}><option value="">Calcola dai dadi</option><option value="success">TS riuscito</option><option value="failure">TS fallito</option></select></label>
 {!value.reported&&<><label>Modalità effettiva<select className={field} value={value.mode} onChange={e=>change({mode:e.target.value,second:""})}><option value="normal">Normale</option><option value="advantage">Vantaggio</option><option value="disadvantage">Svantaggio</option></select></label><div className="grid grid-cols-2 gap-2"><label>d20<input className={field} type="number" min="1" max="20" value={value.roll} onChange={e=>change({roll:e.target.value})}/></label>{value.mode!=="normal"&&<label>Secondo d20<input className={field} type="number" min="1" max="20" value={value.second} onChange={e=>change({second:e.target.value})}/></label>}<label>Mod. TS Intelligenza<input className={field} type="number" min="-30" max="60" value={value.modifier} onChange={e=>change({modifier:e.target.value})}/></label></div></>}
 <Button type="button" className="w-full" disabled={disabled||Boolean(plan.block)||!value.stillCharmed||!/^\d+$/.test(value.rounds)||Number(value.rounds)<1||Number(value.rounds)>plan.max||!value.reported&&(!value.roll||!value.modifier||value.mode!=="normal"&&!value.second)} onClick={()=>{try{onChange(alterMemories(attrs,row.id,value,refs).patch);}catch(e){toast.error(e.message);}}}>ALTERA RICORDI · AZIONE</Button></>}
 {!r.ended&&<Button type="button" className="w-full" variant="outline" disabled={disabled} onClick={()=>{try{onChange(endMemoryTarget(attrs,row.id));}catch(e){toast.error(e.message);}}}>LA CREATURA NON È PIÙ AFFASCINATA</Button>}</>}
 </section>;
}
export {time as memoryTime};
