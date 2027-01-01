import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {steadyAimInfo,steadyAimToggle,activateSteadyAim,recordSteadyAimTableAttack} from "@/lib/steadyAim";
export default function SteadyAimPanel({attrs,refs,disabled,onChange}){
 const [moved,setMoved]=React.useState(""),[first,setFirst]=React.useState(""),[second,setSecond]=React.useState(""),[mode,setMode]=React.useState("normal");
 let info=null;try{info=steadyAimInfo(attrs,refs);}catch(e){return <p role="alert">{e.message}</p>;}
 if(!info)return null;
 const apply=fn=>{if(disabled)return;try{onChange(fn());setMoved("");}catch(e){toast.error(e.message);}};
 return <section className="space-y-2 border border-gold-deep/40 p-2" data-testid="steady-aim">
 <h4 className="font-heading text-gold">Mira Ferma · Tasha</h4>
 <label className="block"><input type="checkbox" checked={info.enabled} disabled={disabled||info.locked} onChange={e=>apply(()=>steadyAimToggle(attrs,e.target.checked,refs))}/> Privilegio opzionale concordato per la campagna</label>
 {info.locked?<p role="status">Velocità 0 fino al termine del turno. {info.pending?"Vantaggio disponibile sul prossimo tiro per colpire.":"Vantaggio utilizzato."}</p>:info.enabled&&<>
 <p className="text-xs">Se non ti sei ancora mosso, usa l'azione bonus per ottenere vantaggio al prossimo tiro per colpire del turno.</p>
 {info.recordedMovement&&<p data-testid="steady-aim-recorded-movement" className="text-gold">Hai già registrato movimento in questo turno: Mira Ferma non disponibile.</p>}<label className="block">Metri già percorsi in questo turno<input className="w-full min-h-11 border bg-input p-2" type="number" min="0" max="1000" step="any" disabled={disabled||info.recordedMovement} value={moved} onChange={e=>setMoved(e.target.value)}/></label>
 <Button type="button" disabled={disabled||!!info.block||info.recordedMovement||moved===""||Number(moved)!==0} onClick={()=>apply(()=>activateSteadyAim(attrs,moved,refs))}>MIRA FERMA (AZIONE BONUS)</Button>
 {info.block&&<p className="text-xs text-muted-foreground">{info.block}</p>}
 </>}
 {info.pending&&<details className="space-y-1"><summary>Tiro al tavolo per attacchi non automatizzati</summary><p className="text-xs">Solo se hai effettuato il tiro fuori dal calcolatore dell'app.</p><label className="block">Circostanze<select className="w-full border bg-input p-2" value={mode} onChange={e=>setMode(e.target.value)}><option value="normal">Normale</option><option value="advantage">Altro vantaggio</option><option value="disadvantage">Svantaggio (annullato)</option></select></label><label className="block">Primo d20<input type="number" min="1" max="20" value={first} onChange={e=>setFirst(e.target.value)} className="w-full border bg-input p-2"/></label>{mode!=="disadvantage"&&<label className="block">Secondo d20<input type="number" min="1" max="20" value={second} onChange={e=>setSecond(e.target.value)} className="w-full border bg-input p-2"/></label>}<Button type="button" disabled={disabled||!first||mode!=="disadvantage"&&!second} onClick={()=>apply(()=>recordSteadyAimTableAttack(attrs,{first,second,circumstances:mode},refs))}>REGISTRA TIRO AL TAVOLO</Button></details>}
 </section>;
}
