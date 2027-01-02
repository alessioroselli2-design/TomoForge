import React from "react";
const field="w-full bg-input border p-2 min-h-11";
export default function ShieldSpellInputs({value,onChange,preview,error,disabled}){
 const v=value??{trigger:"",targeted:false,attackTotal:"",natural20:false};
 const update=p=>onChange({...v,...p});
 return <div className="space-y-2 border border-gold-deep/40 p-2" data-testid="shield-spell-inputs">
  <p className="text-gold">Scudo · +5 CA e immunità a Dardo Incantato fino all'inizio del prossimo turno.</p>
  <label className="block">Evento che provoca Scudo<select className={field} disabled={disabled} value={v.trigger} onChange={e=>onChange({trigger:e.target.value,targeted:false,attackTotal:"",natural20:false})}><option value="">Scegli evento effettivo</option><option value="attack">Un attacco mi ha colpito</option><option value="missile">Dardo Incantato mi bersaglia</option></select></label>
  {v.trigger&&<label className="block"><input type="checkbox" disabled={disabled} checked={v.targeted} onChange={e=>update({targeted:e.target.checked})}/> Sono il bersaglio effettivo</label>}
  {v.trigger==="attack"&&<><label className="block">Totale effettivo del tiro per colpire<input className={field} type="number" min="1" max="100" disabled={disabled} value={v.attackTotal} onChange={e=>update({attackTotal:e.target.value})}/></label><label className="block"><input type="checkbox" disabled={disabled} checked={v.natural20} onChange={e=>update({natural20:e.target.checked})}/> 20 naturale (colpisce comunque)</label></>}
  {preview&&<p className="text-sm text-gold" data-testid="shield-spell-result">{preview.beforeAC===null?"CA +5":`CA ${preview.beforeAC} → ${preview.afterAC}`} · {preview.trigger==="missile"?"Dardo Incantato annullato":preview.prevented?"Attacco innescante mancato":"Attacco innescante colpisce ancora"}.</p>}
  {error&&v.trigger&&<p role="alert" className="text-sm text-amber-200">{error}</p>}
 </div>;
}
