import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {giantStrikeRow,giantStrikeChoice,giantStrikeTypes,configureGiantStrike,giantStrikeInfo,giantCloudInvisible,giantStrikeDC} from "@/lib/giantFeatRules";
const field="w-full bg-input border p-2 min-h-11";
export default function GiantStrikePanel({attrs,refs,catalog,disabled,onChange}){
 const row=giantStrikeRow(attrs,refs),choice=giantStrikeChoice(attrs,refs),[pending,setPending]=React.useState("");
 if(!row)return null;
 let p;try{p=giantStrikeInfo(attrs,refs);}catch(e){return <p role="alert">{e.message}</p>;}
 return <section data-testid="giant-strike-panel" className="space-y-2 border border-gold-deep/35 p-2 text-sm"><h3 className="text-gold">Colpo dei Giganti</h3>
 {!choice?<><label className="block">Variante originale del talento<select className={field} value={pending} onChange={e=>setPending(e.target.value)}><option value="">Scegli</option>{Object.entries(giantStrikeTypes).map(([k,r])=><option key={k} value={k}>{r.label}</option>)}</select></label><Button type="button" disabled={disabled||!pending} onClick={()=>{try{onChange(configureGiantStrike(attrs,pending,catalog,refs));}catch(e){toast.error(e.message);}}}>CONFERMA VARIANTE</Button></>:p&&<><p>{p.spec.label} · {p.pool.available}/{p.pool.total} · recupero riposo lungo. Attiva sul colpo con arma idonea.</p>{giantCloudInvisible(attrs,refs)&&<p data-testid="giant-cloud-active">Invisibile fino all’inizio del prossimo turno, o fino ad attacco o lancio.</p>}
 {p.state.effects.map(r=><p key={r.target+r.effect}>{r.target} · {r.effect==="velocita-zero"?"velocità 0":"svantaggio agli attacchi"} fino al prossimo turno.</p>)}
 {p.state.last&&<p>{p.state.last.target} · +{p.state.last.damage} {p.state.last.type}{p.state.last.effect?" · "+p.state.last.effect:""}</p>}</>}
 </section>;
}
export function GiantStrikeInputs({attrs,plan,creature,value,onChange,disabled}){
 if(!plan)return null;
 return <div data-testid="giant-strike-input" className="space-y-2 border border-gold-deep/35 p-2"><label className="block"><input type="checkbox" checked={Boolean(value)} disabled={disabled} onChange={e=>onChange(e.target.checked?{target:"",rolls:{},ability:"",saveTotal:""}:null)}/> {plan.spec.label} · +{plan.count}d{plan.spec.die} {plan.spec.type==="arma"?"del tipo dell’arma":plan.spec.type}</label>
 {value&&<><label className="block">Bersaglio effettivo<input className={field} value={value.target} onChange={e=>onChange({...value,target:e.target.value})}/></label>
 {Array.from({length:plan.count},(_,i)=><label className="block" key={i}>Dado dei Giganti {i+1} (d{plan.spec.die})<input type="number" min="1" max={plan.spec.die} className={field} value={value.rolls[i]??""} onChange={e=>onChange({...value,rolls:{...value.rolls,[i]:e.target.value}})}/></label>)}
 {plan.spec.save&&creature&&<><label className="block">Caratteristica CD<select className={field} value={value.ability} onChange={e=>onChange({...value,ability:e.target.value})}><option value="">Scegli</option><option value="for">FOR</option><option value="cos">COS</option></select></label><label className="block">TS {plan.spec.save.toUpperCase()} · CD {giantStrikeDC(attrs,value.ability)??"—"}<input type="number" className={field} value={value.saveTotal} onChange={e=>onChange({...value,saveTotal:e.target.value})}/></label></>}
 </>}
 </div>;
}
