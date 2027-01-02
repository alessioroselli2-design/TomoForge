import React from "react";
const field="w-full min-h-11 bg-input border border-border p-2 text-sm";
const labels={failure:"TS fallito",success:"TS riuscito",immune:"Immune",damage:"Danno diretto",pending:"Esito non ancora noto",targeted:"Bersaglio senza TS"};
const types={humanoid:"umanoide",beast:"bestia"};
export default function SplitEnchantmentInputs({plan,value,onChange,disabled,error,preview,empowered}){
 const targets=value?.targets??[],outcomes=plan.damage?[...plan.damage.outcomes,"immune"]:plan.hasSave?["pending","failure","success","immune"]:["pending","targeted","immune"];
 const change=(i,p)=>onChange({...value,targets:targets.map((r,j)=>i===j?{...r,...p}:r),...("outcome" in p?{rolls:{},rerolls:{}}:{})});
 const rollNeeded=plan.damage&&targets.some(t=>t.outcome==="failure"||t.outcome==="damage"||t.outcome==="success"&&plan.damage.saveSuccess==="half");
 return <section className="space-y-2 border border-gold-deep/40 p-2 text-sm" data-testid="split-enchantment">
 <h4 className="font-heading text-gold">Ammaliamento Condiviso</h4>
 <label className="flex items-center gap-2"><input type="checkbox" checked={Boolean(value)} disabled={disabled||plan.unsupportedDamage} onChange={e=>onChange(e.target.checked?{caster:plan.casters.length===1?plan.casters[0].id:"",targets:[{name:"",inRange:false,type:"",outcome:""},{name:"",inRange:false,type:"",outcome:""}],rolls:{},rerolls:{}}:null)}/> Aggiungi una seconda creatura (nessuno slot o azione extra)</label>
 {plan.unsupportedDamage&&<p>Due tiri per colpire indipendenti non ancora verificati per questo incantesimo.</p>}
 {value&&<>{plan.casters.length>1&&<label>Classe effettiva del lancio<select className={field} value={value.caster??""} onChange={e=>onChange({...value,caster:e.target.value})}><option value="">Scegli classe</option>{plan.casters.map(c=><option key={c.id} value={c.id}>{c.name} · CD {c.dc??"—"}</option>)}</select></label>}
 {targets.map((t,i)=><div className="space-y-1 border border-border p-2" key={i}><label>Bersaglio {i+1}<input aria-label={"Bersaglio Ammaliamento "+(i+1)} className={field} maxLength={100} disabled={disabled} value={t.name} onChange={e=>change(i,{name:e.target.value})}/></label>
 {plan.type!=="creature"&&<label>Tipo effettivo della creatura<select className={field} value={t.type} onChange={e=>change(i,{type:e.target.value})}><option value="">Scegli</option><option value={plan.type}>{types[plan.type]}</option><option value="other">Altro tipo</option></select></label>}
 <label className="flex items-center gap-2"><input type="checkbox" checked={t.inRange===true} onChange={e=>change(i,{inRange:e.target.checked})}/> Entro la gittata effettiva ({plan.range})</label>
 <label>Esito al tavolo<select aria-label={"Esito Ammaliamento "+(i+1)} className={field} value={t.outcome} onChange={e=>change(i,{outcome:e.target.value})}><option value="">Scegli</option>{outcomes.map(o=><option key={o} value={o}>{labels[o]}</option>)}</select></label></div>)}
 {rollNeeded&&<><p>Un solo tiro di danno condiviso, con esiti distinti dei bersagli.</p><div className="grid grid-cols-2 sm:grid-cols-3 gap-2">{Array.from({length:plan.damage.baseCount},(_,i)=><div key={i}><label>d{plan.damage.sides} · {i+1}<input className={field} type="number" min="1" max={plan.damage.sides} value={value.rolls?.[i]??""} onChange={e=>onChange({...value,rolls:{...value.rolls,[i]:e.target.value}})}/></label>{empowered&&<label>Ritira (facoltativo)<input className={field} type="number" min="1" max={plan.damage.sides} value={value.rerolls?.[i]??""} onChange={e=>onChange({...value,rerolls:{...value.rerolls,[i]:e.target.value}})}/></label>}</div>)}</div></>}
 {preview&&<p className="text-gold">CD {preview.state.dc??"—"} · {preview.state.targets.map(t=>t.name+": "+(t.damage===null?labels[t.outcome]:t.damage+" danni")).join(" · ")}</p>}
 {error&&<p className="text-xs text-amber-200">{error}</p>}</>}
 </section>;
}
