import React from "react";
import PeaceDiePicker from "./PeaceDiePicker";
const field="w-full bg-input border p-2 min-h-11";
const empty={caster:"",target:"",natural:"",ac:"",extra:"",guided:false,beforeOutcome:false,peace:null};
export default function SpellAttackAugmentPicker({attrs,refs,plan,value,onChange,disabled,outside,preview,error}){
 if(!plan)return null;
 const change=(k,v)=>onChange({...value,[k]:v});
 return <details className="space-y-1 border p-2"><summary>Modificatori del tiro per colpire</summary><label className="block"><input type="checkbox" checked={Boolean(value)} disabled={disabled} onChange={e=>onChange(e.target.checked?{...empty,caster:plan.casters.length===1?plan.casters[0].id:""}:null)}/> Registra tiro effettivo con {plan.peace&&plan.guided?"Legame / Colpo Guidato":plan.peace?"Legame Incoraggiante":"Colpo Guidato"}</label>{value&&<>{plan.casters.length>1&&<label className="block">Classe del lancio<select className={field} value={value.caster} onChange={e=>change("caster",e.target.value)}><option value="">Scegli</option>{plan.casters.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>}{[["target","Bersaglio","text"],["natural","d20 effettivo (dopo vantaggio/svantaggio)","number"],["ac","CA effettiva bersaglio","number"],["extra","Altri modificatori al tiro (se presenti)","number"]].map(([k,label,type])=><label key={k} className="block">{label}<input className={field} type={type} value={value[k]} onChange={e=>change(k,e.target.value)}/></label>)}
 {plan.peace&&<PeaceDiePicker attrs={attrs} refs={refs} value={value.peace} onChange={v=>change("peace",v)} disabled={disabled} outside={outside}/>}
 {plan.guided&&<><label className="block"><input type="checkbox" checked={value.guided} onChange={e=>change("guided",e.target.checked)}/> Colpo Guidato · +10</label>{value.guided&&<label className="block"><input type="checkbox" checked={value.beforeOutcome} onChange={e=>change("beforeOutcome",e.target.checked)}/> d20 tirato, esito non ancora stabilito</label>}</>}
 {preview&&<p>Totale {preview.event.total} contro CA {preview.event.ac} · {({hit:"colpito",miss:"mancato",critical:"critico"})[preview.outcome]}</p>}{error&&<p role="alert">{error}</p>}</>}</details>;
}
