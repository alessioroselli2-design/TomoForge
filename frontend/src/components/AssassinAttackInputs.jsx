import React from "react";
const field="w-full min-h-11 border border-gold-deep/40 rounded-none bg-input p-2 text-base";
export default function AssassinAttackInputs({value,onChange,facts,deathDC,deathValue,onDeathChange,deathResult,error,disabled}){
 const set=patch=>onChange({...value,...patch});
 return <details className="space-y-2 border border-gold-deep/40 p-2 text-sm" open={Boolean(value)||undefined}>
 <summary className="text-gold cursor-pointer">Assassinare · stato reale del bersaglio</summary>
 <p className="text-xs">Indica ciò che è avvenuto al tavolo: prima del suo primo turno ottieni vantaggio, e ogni colpo su una creatura ancora sorpresa diventa critico. Un mancato resta mancato.</p>
 <label className="block"><input type="checkbox" checked={Boolean(value)} disabled={disabled} onChange={e=>onChange(e.target.checked?{target:"",status:""}:null)}/> Registra lo stato del bersaglio</label>
 {value&&<div className="space-y-2">
 <label className="block">Creatura bersaglio di Assassinare<input className={field} maxLength={100} value={value.target} onChange={e=>set({target:e.target.value})}/></label>
 <label className="block">Primo turno del bersaglio<select className={field} value={value.status} onChange={e=>set({status:e.target.value})}><option value="">Stato non noto</option><option value="before">Non ha ancora svolto il suo primo turno</option><option value="surprised">Non ha ancora svolto il suo primo turno ed è sorpresa</option><option value="after">Ha già svolto il suo primo turno</option></select></label>
 {facts?.advantage&&<p className="text-gold">Vantaggio da Assassinare{facts.surprised?" · colpo riuscito critico":""}</p>}
 {deathDC!==null&&<div className="space-y-2 border-t border-border pt-2"><strong className="text-gold">Colpo Mortale · TS COS CD {deathDC}</strong><label className="block">Totale effettivo del tiro salvezza della creatura (se noto)<input className={field} type="number" min="-20" max="100" value={deathValue?.total??""} onChange={e=>onDeathChange({...deathValue,total:e.target.value})}/></label>
 <label className="block">Esito del Master (se necessario, es. resistenza leggendaria)<select className={field} value={deathValue?.outcome??""} onChange={e=>onDeathChange({...deathValue,outcome:e.target.value})}><option value="">Calcola dal totale</option><option value="success">Riuscito</option><option value="failure">Fallito</option></select></label>
 {deathResult&&<p className="text-gold">{deathResult.success?"TS riuscito":"TS fallito · raddoppia tutti i danni effettivi dell’attacco dopo il critico"}</p>}
 </div>}
 {error&&<p className="text-xs text-amber-200">{error}</p>}
 </div>}
 </details>;
}
