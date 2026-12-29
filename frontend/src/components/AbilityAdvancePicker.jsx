import React from "react";
import {abilityOptions,verifiedAdvanceFeats,advanceFeatAbilities} from "@/lib/abilityAdvance";
const field="w-full min-h-11 border border-gold-deep/40 bg-input p-2 text-base";
export default function AbilityAdvancePicker({attrs,catalog,choice={},onChange,disabled}){
 const feats=verifiedAdvanceFeats(attrs,catalog),feat=feats.find(f=>f.id===choice.feat),featAbilities=advanceFeatAbilities(feat);
 const set=patch=>onChange({...choice,...patch});
 const valid=(key,other)=>Number(attrs[key])+(key===other?2:1)<=20&&Number(attrs[key])>0;
 return <section className="space-y-2 border border-gold-deep/40 p-3" data-testid="ability-advance-picker">
 <h3 className="font-heading text-gold">Aumento di caratteristica</h3>
 <label className="block text-sm">Scegli il beneficio<select data-testid="ability-advance-mode" className={field} disabled={disabled} value={choice.mode??""} onChange={e=>set({mode:e.target.value})}><option value="">Scegli</option><option value="scores">+2 punti caratteristica</option>{feats.length>0&&<option value="feat">Talento (se consentito dal Master)</option>}</select></label>
 {choice.mode==="scores"&&<>{["first","second"].map((key,i)=><label className="block text-sm" key={key}>Punto {i+1}<select data-testid={"ability-advance-"+key} className={field} value={choice[key]??""} disabled={disabled} onChange={e=>set({[key]:e.target.value})}><option value="">Scegli caratteristica</option>{abilityOptions.map(([k,n])=><option disabled={!valid(k,choice[i===0?"second":"first"])} value={k} key={k}>{n} · {attrs[k]||"—"}</option>)}</select></label>)}<p className="text-xs text-muted-foreground">Puoi scegliere la stessa caratteristica due volte se non supera 20.</p></>}
 {choice.mode==="feat"&&<label className="block text-sm">Talento verificato<select data-testid="ability-advance-feat" className={field} value={choice.feat??""} disabled={disabled} onChange={e=>set({feat:e.target.value,ability:""})}><option value="">Scegli talento</option>{feats.map(f=><option value={f.id} key={f.id}>{f.name}</option>)}</select></label>}
 {choice.mode==="feat"&&featAbilities.length>1&&<label className="block text-sm">Caratteristica del talento<select data-testid="ability-advance-feat-stat" className={field} value={choice.ability??""} onChange={e=>set({ability:e.target.value})}><option value="">Scegli caratteristica</option>{abilityOptions.filter(([k])=>featAbilities.includes(k)).map(([k,n])=><option key={k} value={k} disabled={Number(attrs[k])>=20||!Number(attrs[k])}>{n}</option>)}</select></label>}
 </section>;
}
