import React from "react";
import PortentPicker from "./PortentPicker";
const field="w-full min-h-11 bg-input border border-border px-3 py-2 text-base";
export default function PortentSpellInputs({attrs,refs,plan,value,onChange,preview,error,disabled,outside,alreadyRolled}){
 if(!plan)return null;
 const update=patch=>onChange({...value,...patch});
 return <details className="space-y-2 border border-gold-deep/40 p-2 text-sm" open={Boolean(value)||undefined}>
 <summary className="cursor-pointer text-gold">Portento · singolo attacco dell’incantesimo</summary>
 <PortentPicker attrs={attrs} refs={refs} value={value} onChange={v=>onChange(v?{target:"",caster:plan.casters.length===1?plan.casters[0].id:"",ac:"",outcome:"",...v}:null)} disabled={disabled} alreadyRolled={alreadyRolled&&!value} turnContext={outside?"outside":"own"}/>
 {value&&<div className="space-y-2">{plan.casters.length>1&&<label className="block">Classe dell’incantesimo<select className={field} value={value.caster} onChange={e=>update({caster:e.target.value})}><option value="">Scegli classe</option>{plan.casters.map(c=><option key={c.id} value={c.id}>{c.name} ({c.ability.toUpperCase()})</option>)}</select></label>}
 <label className="block">Bersaglio effettivo dell’attacco<input className={field} maxLength={100} value={value.target} onChange={e=>update({target:e.target.value,ac:"",outcome:""})}/></label>
 <label className="block">CA effettiva, inclusa copertura (se nota)<input className={field} type="number" min="1" max="99" value={value.ac} onChange={e=>update({ac:e.target.value,outcome:""})}/></label>
 {!value.ac&&<label className="block">Esito reale del tiro sostituito<select className={field} value={value.outcome} onChange={e=>update({outcome:e.target.value})}><option value="">Scegli l’esito se non automatico</option><option value="hit">Colpito</option><option value="miss">Mancato</option><option value="critical">Critico</option></select></label>}
 {preview&&<p data-testid="portent-spell-preview" className="text-gold">Portento d20 {preview.natural} · totale {preview.total} · {({hit:"Colpito",miss:"Mancato",critical:"Critico"})[preview.outcome]}</p>}
 {error&&<p className="text-xs text-amber-200">{error}</p>}</div>}
 </details>;
}
