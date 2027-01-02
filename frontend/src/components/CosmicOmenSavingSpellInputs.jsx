import React from 'react';
const field='w-full min-h-11 border bg-input p-2';
export default function CosmicOmenSavingSpellInputs({plan,value,onChange,preview,error,disabled}){
 if(!plan&&!value)return null;
 const v=value??{},set=p=>onChange({...v,...p});
 const name=plan?.name??v.name;
 return <div data-testid="cosmic-omen-save-spell" className="space-y-2 border border-gold-deep/40 p-2 text-sm">
 <label className="block"><input type="checkbox" checked={Boolean(value)} disabled={disabled||!plan&&!value} onChange={e=>onChange(e.target.checked?{name,before:'',caster:plan?.casters.length===1?plan.casters[0].id:'',legendary:false}:null)}/> Presagio Cosmico già dichiarato per {name}</label>
 {value&&<><p>Registra il tiro effettivo di questa creatura, senza il modificatore del Presagio già speso.</p>{(plan?.casters.length??0)>1&&<label className="block">Classe effettiva del lancio<select className={field} disabled={disabled} value={v.caster??''} onChange={e=>set({caster:e.target.value})}><option value="">Scegli classe</option>{plan.casters.map(c=><option key={c.id} value={c.id}>{c.name} · CD {c.dc}</option>)}</select></label>}<label className="block">Totale reale del tiro senza Presagio<input className={field} disabled={disabled} type="number" inputMode="numeric" min="-50" max="210" value={v.before??''} onChange={e=>set({before:e.target.value,legendary:false})}/></label>
 <label className="block"><input type="checkbox" disabled={disabled} checked={v.legendary===true} onChange={e=>set({legendary:e.target.checked})}/> Ha effettivamente usato Resistenza Leggendaria dopo il fallimento</label>
 {preview&&<p data-testid="cosmic-omen-save-preview" className="text-gold">{preview.name}: TS {preview.total} / CD {preview.dc} · {preview.outcome==='success'?'superato':'fallito'}</p>}{error&&v.before!==''&&<p role="alert" className="text-amber-200">{error}</p>}</>}
 </div>;
}
