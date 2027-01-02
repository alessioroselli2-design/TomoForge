import React from "react";
const field="w-full bg-input border p-2 min-h-11";
const makeTarget=(darts,warCaster)=>({name:warCaster?.target??"",distance:warCaster?.distance??"",darts,visible:Boolean(warCaster),totalCover:false,shield:false,defense:"normal"});
const initial=(plan,warCaster)=>({targets:[makeTarget(plan.count,warCaster)],mode:"shared",rolls:plan.maximized?[]:[""],rerolls:{},caster:plan.caster??"",bonusIndex:0});
export default function MagicMissileInputs({plan,value,onChange,warCaster,preview,error,disabled}){
 if(!plan)return null;
 const update=(patch)=>onChange({...value,...patch});
 const updateTarget=(i,patch)=>{const targets=value.targets.map((r,j)=>i===j?{...r,...patch}:r);update({targets,...(targets.every(r=>r.shield||r.defense==="immune")?{rolls:[],rerolls:{}}:{})});};
 const add=()=>{const i=value.targets.findIndex(r=>Number(r.darts)>1);if(i<0)return;const targets=value.targets.map((r,j)=>i===j?{...r,darts:Number(r.darts)-1}:r);targets.push(makeTarget(1));update({targets,mode:"shared",rolls:[value.rolls?.[0]??""],rerolls:{},bonusIndex:0});};
 const remove=i=>{const removed=Number(value.targets[i].darts)||1,targets=value.targets.filter((_,j)=>i!==j);if(!targets.length)return;targets[0]={...targets[0],darts:Number(targets[0].darts)+removed};update({targets,mode:"shared",rolls:[value.rolls?.[0]??""],rerolls:{},bonusIndex:0});};
 const allBlocked=value?.targets?.every(r=>r.shield||r.defense==="immune"),dice=allBlocked||plan.maximized?0:value?.mode==="individual"?plan.count:1;
 return <div data-testid="magic-missile-inputs" className="space-y-2 border border-gold-deep/40 p-2">
  <label className="block"><input type="checkbox" checked={Boolean(value)} disabled={disabled} onChange={e=>onChange(e.target.checked?initial(plan,warCaster):null)}/> Calcola tutti i dardi effettivi · Dardo Incantato</label>
  <p className="text-sm text-gold">{plan.count} dardi · slot {plan.slotLevel}° · ciascuno 1d4 + 1 {plan.damageType??"forza"} · gittata {plan.range} m. Nessun tiro per colpire o TS.</p>
  {value&&<>
   {plan.evocation&&plan.casters.length>1&&<label className="block">Classe effettiva del lancio<select className={field} disabled={disabled} value={value.caster??""} onChange={e=>update({caster:e.target.value})}><option value="">Scegli classe</option>{plan.casters.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>}
   {value.targets.map((r,i)=><div key={i} className="space-y-1 border border-border p-2" data-testid={'magic-missile-target-'+i}>
    <label className="block">Creatura {i+1}<input className={field} disabled={disabled||Boolean(warCaster)} maxLength="100" value={r.name} onChange={e=>updateTarget(i,{name:e.target.value})}/></label>
    <label className="block">Distanza (m)<input className={field} disabled={disabled||Boolean(warCaster)} type="number" min="0" max={plan.range} step="any" value={r.distance} onChange={e=>updateTarget(i,{distance:e.target.value})}/></label>
    <label className="block"><input type="checkbox" disabled={disabled||Boolean(warCaster)} checked={r.visible} onChange={e=>updateTarget(i,{visible:e.target.checked})}/> Creatura visibile</label>
    <label className="block"><input type="checkbox" disabled={disabled} checked={r.totalCover} onChange={e=>updateTarget(i,{totalCover:e.target.checked})}/> Copertura totale</label>
    <label className="block">Dardi assegnati<input className={field} disabled={disabled||Boolean(warCaster)} type="number" min="1" max={plan.count} value={r.darts} onChange={e=>updateTarget(i,{darts:e.target.value})}/></label>
    <label className="block"><input type="checkbox" disabled={disabled} checked={r.shield} onChange={e=>updateTarget(i,{shield:e.target.checked})}/> Scudo effettivo (immunità ai dardi)</label>
    <label className="block">Difesa dai danni da {plan.damageType??"forza"}<select className={field} disabled={disabled} value={r.defense} onChange={e=>updateTarget(i,{defense:e.target.value})}><option value="normal">Normale</option><option value="resistant">Resistenza</option><option value="immune">Immunità</option><option value="vulnerable">Vulnerabilità</option></select></label>
    {!warCaster&&value.targets.length>1&&<button type="button" className="text-sm text-gold" disabled={disabled} onClick={()=>remove(i)}>Rimuovi creatura {i+1}</button>}
   </div>)}
   {!warCaster&&value.targets.some(r=>Number(r.darts)>1)&&<button type="button" className="border p-2 text-gold" disabled={disabled} onClick={add}>AGGIUNGI CREATURA</button>}
   {value.targets.length===1&&!allBlocked&&!plan.maximized&&<label className="block text-sm">Dadi effettivamente tirati al tavolo<select className={field} disabled={disabled} value={value.mode} onChange={e=>update({mode:e.target.value,rolls:Array(e.target.value==="individual"?plan.count:1).fill(""),rerolls:{},bonusIndex:0})}><option value="shared">Un d4 condiviso</option><option value="individual">D4 separati (se stabilito dal DM)</option></select></label>}
   {plan.maximized&&!allBlocked&&<p className="text-gold">Dadi massimizzati: 4 per dardo.</p>}
   {allBlocked&&<p className="text-gold">Tutti i bersagli sono immuni ai dardi.</p>}
   {Array.from({length:dice},(_,i)=><div key={i} className="grid grid-cols-2 gap-2"><label className="block">{dice===1?"d4 condiviso":"d4 dardo "+(i+1)}<input className={field} disabled={disabled} type="number" min="1" max="4" value={value.rolls?.[i]??""} onChange={e=>update({rolls:Array.from({length:dice},(_,j)=>j===i?e.target.value:value.rolls?.[j]??"")})}/></label>{plan.empowered&&<label className="block">Ritira d4 {i+1}<input className={field} disabled={disabled} type="number" min="1" max="4" value={value.rerolls?.[i]??""} onChange={e=>update({rerolls:{...value.rerolls,[i]:e.target.value}})}/></label>}</div>)}
   {plan.evocationBonus>0&&!allBlocked&&<><p className="text-gold">Invocazione Potente: +{plan.evocationBonus} a un tiro di danno.</p>{value.mode==="individual"&&<label className="block">Dardo per Invocazione Potente<select className={field} disabled={disabled} value={value.bonusIndex??0} onChange={e=>update({bonusIndex:Number(e.target.value)})}>{Array.from({length:plan.count},(_,i)=><option key={i} value={i}>{i+1}</option>)}</select></label>}</>}
   {preview&&<div data-testid="magic-missile-result" className="text-sm text-gold">{preview.results.map(r=><p key={r.name}>{r.name}: {r.darts} dardi · {r.damage} danni {preview.damageType??"forza"}{r.shield?" (Scudo)":""}</p>)}<p>Totale {preview.total} danni.</p></div>}
   {error&&<p role="alert" className="text-sm text-amber-200">{error}</p>}
  </>}
 </div>;
}
