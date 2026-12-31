import React from "react";
import {spellTrainingClassOptions,spellTrainingOptions} from "@/lib/spellTrainingFeats";
const field="w-full min-h-11 border border-gold-deep/40 bg-input p-2 text-base";
export default function SpellTrainingPicker({kind,catalog,choice={},onChange,disabled}){
 const classes=spellTrainingClassOptions(catalog,kind),cls=choice.trainingClass,cantrips=spellTrainingOptions(catalog,cls,0),first=spellTrainingOptions(catalog,cls,1,kind==="ritual-caster");
 const chooseMany=(key,i,value)=>{const values=Array.from({length:2},(_,n)=>choice[key]?.[n]??"");values[i]=value;onChange({[key]:values});};
 return <div className="space-y-2"><label className="block text-sm">Lista del talento<select className={field} disabled={disabled} value={cls??""} onChange={e=>onChange({trainingClass:e.target.value,trainingCantrips:[],trainingSpell:"",trainingRituals:[]})}><option value="">Scegli classe</option>{classes.map(r=><option key={r.id} value={r.id}>{r.name} · {r.ability.toUpperCase()}</option>)}</select></label>
 {cls&&kind==="magic-initiate"&&<>{[0,1].map(i=><label key={i} className="block text-sm">Trucchetto {i+1}<select className={field} disabled={disabled} value={choice.trainingCantrips?.[i]??""} onChange={e=>chooseMany("trainingCantrips",i,e.target.value)}><option value="">Scegli</option>{cantrips.map(r=><option key={r.id} value={r.id} disabled={choice.trainingCantrips?.[1-i]===r.id}>{r.name}</option>)}</select></label>)}<label className="block text-sm">Incantesimo di 1° livello<select className={field} disabled={disabled} value={choice.trainingSpell??""} onChange={e=>onChange({trainingSpell:e.target.value})}><option value="">Scegli</option>{first.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select></label></>}
 {cls&&kind==="ritual-caster"&&[0,1].map(i=><label key={i} className="block text-sm">Rituale iniziale {i+1}<select className={field} disabled={disabled} value={choice.trainingRituals?.[i]??""} onChange={e=>chooseMany("trainingRituals",i,e.target.value)}><option value="">Scegli</option>{first.map(r=><option key={r.id} value={r.id} disabled={choice.trainingRituals?.[1-i]===r.id}>{r.name}</option>)}</select></label>)}
 </div>;
}
