import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {interventionInfo,invokeDivineIntervention,recordInterventionEffect,elapseInterventionDays,reconcileIntervention} from "@/lib/divineIntervention";
const field="w-full min-h-11 border border-border bg-input p-2 text-base";
export default function DivineInterventionPanel({attrs,refs,disabled,onChange}){
 const [request,setRequest]=React.useState(""),[roll,setRoll]=React.useState(""),[effect,setEffect]=React.useState(""),[days,setDays]=React.useState(""),[legacyOutcome,setLegacyOutcome]=React.useState(""),[legacyRest,setLegacyRest]=React.useState(false);
 let info=null,error="",preview=null,daysPatch=null,recovery=null;
 try{info=interventionInfo(attrs,refs);}catch(e){error=e.message;}
 if(!info&&!error)return null;
 if(info&&!info.block&&request.trim()&&(info.automatic||roll))try{preview=invokeDivineIntervention(attrs,{request,roll},refs);}catch(e){error=e.message;}
 if(info?.days&&days)try{daysPatch=elapseInterventionDays(attrs,days,refs);}catch(e){error=e.message;}
 if(info?.legacy&&legacyOutcome)try{recovery=reconcileIntervention(attrs,{outcome:legacyOutcome,daysElapsed:days,restCompleted:legacyRest},refs);}catch(e){error=e.message;}
 const apply=fn=>{try{onChange(fn());return true;}catch(e){toast.error(e.message);return false;}};
 return <section className="space-y-2 border border-gold-deep/40 p-2 text-sm" data-testid="divine-intervention-panel">
 <h4 className="font-heading text-gold">Intervento Divino</h4>
 {info&&<><p className="text-xs text-muted-foreground">{info.automatic?"Successo automatico al 20° livello da Chierico.":"Probabilità: "+info.level+"% · d100, massimo "+info.level+"."} Il Master determina la natura dell’aiuto, senza consumo di slot.</p>
 {info.block&&<p className="text-gold">{info.block}{info.days?" "+info.days+" giorni rimanenti.":""}</p>}
 {info.legacy&&<div className="space-y-2"><label className="block">Esito precedente effettivo<select className={field} value={legacyOutcome} onChange={e=>{setLegacyOutcome(e.target.value);setDays("");setLegacyRest(false);}}><option value="">Scegli</option><option value="success">Successo</option><option value="failure">Fallimento</option></select></label>{legacyOutcome==="success"&&<label className="block">Giorni di gioco trascorsi<input className={field} type="number" min="0" value={days} onChange={e=>setDays(e.target.value)}/></label>}{legacyOutcome==="failure"&&<label className="block"><input type="checkbox" checked={legacyRest} onChange={e=>setLegacyRest(e.target.checked)}/> Riposo lungo effettivamente completato dopo il fallimento</label>}<Button type="button" disabled={disabled||!recovery} onClick={()=>{if(apply(()=>recovery)){setDays("");setLegacyOutcome("");}}}>RECUPERA UTILIZZO PRECEDENTE</Button></div>}
 {!info.block&&<div className="space-y-2"><label className="block">Aiuto effettivamente richiesto<textarea className={field} maxLength={300} value={request} onChange={e=>setRequest(e.target.value)}/></label>{!info.automatic&&<label className="block">Risultato effettivo d100<input className={field} type="number" min="1" max="100" value={roll} onChange={e=>setRoll(e.target.value)}/></label>}{preview&&<p className="text-gold">{preview.last.success?"Intervento riuscito":"Intervento fallito"}</p>}<Button type="button" className="w-full" disabled={disabled||!preview} onClick={()=>{if(apply(()=>invokeDivineIntervention(attrs,{request,roll},refs).patch)){setRequest("");setRoll("");setEffect("");}}}>INVOCA INTERVENTO · AZIONE</Button></div>}
 {info.last&&<div className="border border-border p-2 space-y-2"><strong>{info.last.success?"Ultimo intervento riuscito":"Ultimo intervento fallito"}</strong><p>{info.last.request}{info.last.roll!=null?" · d100 "+info.last.roll:""}</p>{info.last.success&&<><p className="text-xs">Aiuto deciso dal Master: {info.last.effect||"da registrare"}</p>{!info.last.effect&&<><label className="block">Effetto effettivamente deciso<textarea className={field} value={effect} maxLength={300} onChange={e=>setEffect(e.target.value)}/></label><Button type="button" variant="outline" disabled={disabled||!effect.trim()} onClick={()=>{if(apply(()=>recordInterventionEffect(attrs,effect,refs)))setEffect("");}}>REGISTRA AIUTO</Button></>}</>}</div>}
 {info.days>0&&<div className="space-y-2"><label className="block">Giorni di gioco trascorsi (non tempo reale)<input className={field} type="number" min="1" max="36500" value={days} onChange={e=>setDays(e.target.value)}/></label><Button type="button" variant="outline" className="w-full" disabled={disabled||!daysPatch} onClick={()=>{if(apply(()=>daysPatch))setDays("");}}>REGISTRA GIORNI TRASCORSI</Button></div>}
 </>}
 {error&&<p className="text-xs text-amber-200">{error}</p>}
 </section>;
}
