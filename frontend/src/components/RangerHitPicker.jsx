import React from "react";
import {rangerAttackChoices,tashaRangerInfo} from "@/lib/tashaRanger";
const field="w-full bg-obsidian border border-border rounded p-2 text-sm";
export function RangerSaveFields({value,onChange}){
 const set=(k,v)=>onChange({...value,[k]:v});
 return <div className="space-y-1">
  <label className="block">Modalità TS<select className={field} value={value.mode??"normal"} onChange={e=>set("mode",e.target.value)}><option value="normal">Normale</option><option value="advantage">Vantaggio</option><option value="disadvantage">Svantaggio</option></select></label>
  <label className="block">d20 effettivo<input className={field} type="number" min="1" max="20" value={value.d1??""} onChange={e=>set("d1",e.target.value)}/></label>
  {value.mode&&value.mode!=="normal"&&<label className="block">Secondo d20<input className={field} type="number" min="1" max="20" value={value.d2??""} onChange={e=>set("d2",e.target.value)}/></label>}
  <label className="block">Modificatore TS<input className={field} type="number" min="-30" max="30" value={value.modifier??""} onChange={e=>set("modifier",e.target.value)}/></label>
 </div>;
}
export default function RangerHitPicker({attrs,refs=[],weapon,outcome,external=false,value,onChange,disabled=false}){
 const p=tashaRangerInfo(attrs,refs);
 if(!p||!["hit","critical"].includes(outcome)||!p.swarm&&(!p.fey||!weapon))return null;
 const v=value??{},set=(k,x)=>onChange({...v,[k]:x}),plan=rangerAttackChoices(attrs,{weapon,outcome,external,target:v.target,owner:v.owner},refs);
 return <fieldset disabled={disabled} className="space-y-2 border border-gold-deep/40 p-2 text-sm">
  <legend className="text-gold">{p.fey?"Colpi Terribili":"Sciame Riunito"}</legend>
  <label className="block">Creatura effettivamente colpita<input className={field} maxLength="100" value={v.target??""} onChange={e=>onChange({...v,target:e.target.value,feyRolls:undefined,swarm:undefined})}/></label>
  {external&&p.fey&&<label className="block">Creatura di cui è il turno<input className={field} value={v.owner??""} maxLength="100" onChange={e=>onChange({...v,owner:e.target.value,feyRolls:undefined})}/></label>}
  {plan.fey&&<><label className="block"><input type="checkbox" checked={Array.isArray(v.feyRolls)} onChange={e=>set("feyRolls",e.target.checked?Array(plan.fey.count).fill(""):undefined)}/> Aggiungi {plan.fey.count}d{plan.fey.size} psichici</label>
   {Array.isArray(v.feyRolls)&&v.feyRolls.map((r,i)=><label className="block" key={i}>d{plan.fey.size} effettivo {i+1}<input className={field} type="number" min="1" max={plan.fey.size} value={r} onChange={e=>set("feyRolls",v.feyRolls.map((x,j)=>i===j?e.target.value:x))}/></label>)}</>}
  {plan.swarm&&<><label className="block">Sciame<select className={field} value={v.swarm?.kind??""} onChange={e=>set("swarm",e.target.value?{kind:e.target.value}:undefined)}><option value="">Non usare</option><option value="damage">1d{plan.swarm.size} perforante</option><option value="push">Sposta il bersaglio (TS Forza CD {p.dc})</option><option value="self">Spostami di 1,5 m{plan.swarm.mighty?" e mezza copertura":""}</option></select></label>
   {v.swarm?.kind==="damage"&&<label className="block">d{plan.swarm.size} effettivo<input className={field} type="number" min="1" max={plan.swarm.size} value={v.swarm.rolls?.[0]??""} onChange={e=>set("swarm",{...v.swarm,rolls:[e.target.value]})}/></label>}
   {v.swarm?.kind==="self"&&<label className="block">Direzione orizzontale<input className={field} value={v.swarm.destination??""} onChange={e=>set("swarm",{...v.swarm,destination:e.target.value})}/></label>}
   {v.swarm?.kind==="push"&&<><RangerSaveFields value={v.swarm} onChange={x=>set("swarm",x)}/><label className="block">Spostamento se TS fallito (m)<input className={field} type="number" min="0" max="4.5" step="0.5" value={v.swarm.distance??""} onChange={e=>set("swarm",{...v.swarm,distance:e.target.value})}/></label>{plan.swarm.mighty&&<label className="block"><input type="checkbox" checked={v.swarm.prone===true} onChange={e=>set("swarm",{...v.swarm,prone:e.target.checked})}/> Rendi prono se TS fallito</label>}</>}
  </>}
 </fieldset>;
}
