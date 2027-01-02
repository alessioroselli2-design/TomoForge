import {exhaustionAttackDisadvantage} from "@/lib/exhaustionRules";
import React from "react";
import {deathStrikeDC} from "@/lib/assassinRules";
const field="w-full min-h-11 bg-input border border-border px-3 py-2 text-base";
export default function AssassinSpellInputs({attrs,refs,plan,value,onChange,preview,error,disabled}){
 if(!plan)return null;
 const update=patch=>onChange({...value,...patch});
 const adv=Boolean(value&&["before","surprised"].includes(value.status)||value?.externalMode==="advantage"),dis=exhaustionAttackDisadvantage(attrs,refs)||value?.externalMode==="disadvantage";
 const mode=adv&&dis?"normal":adv?"advantage":dis?"disadvantage":"normal";
 const dc=preview?.assassinAttack.surprised&&preview.outcome!=="miss"?deathStrikeDC(attrs,refs):null;
 return <details className="space-y-2 border border-gold-deep/40 p-2 text-sm" open={Boolean(value)||undefined}>
 <summary className="cursor-pointer text-gold">Assassinare · attacco dell’incantesimo</summary>
 <label className="block"><input type="checkbox" checked={Boolean(value)} disabled={disabled} onChange={e=>onChange(e.target.checked?{target:"",status:"",externalMode:"normal",caster:plan.casters.length===1?plan.casters[0].id:"",roll:"",second:"",ac:"",outcome:"",deathStrike:{}}:null)}/> Risolvi il singolo attacco sul bersaglio reale</label>
 {value&&<div className="space-y-2">
 {plan.casters.length>1&&<label className="block">Classe dell’incantesimo<select className={field} value={value.caster} onChange={e=>update({caster:e.target.value})}><option value="">Scegli classe</option>{plan.casters.map(c=><option key={c.id} value={c.id}>{c.name} ({c.ability.toUpperCase()})</option>)}</select></label>}
 <label className="block">Creatura bersaglio di Assassinare<input className={field} maxLength={100} value={value.target} onChange={e=>update({target:e.target.value,status:"",roll:"",second:"",outcome:"",deathStrike:{}})}/></label>
 <label className="block">Primo turno del bersaglio<select className={field} value={value.status} onChange={e=>update({status:e.target.value,roll:"",second:"",outcome:"",deathStrike:{}})}><option value="">Stato non noto</option><option value="before">Non ha ancora svolto il primo turno</option><option value="surprised">Non ha ancora svolto il primo turno ed è sorpresa</option><option value="after">Ha già svolto il primo turno</option></select></label>
 <label className="block">Circostanze esterne<select className={field} value={value.externalMode} onChange={e=>update({externalMode:e.target.value,second:"",outcome:"",deathStrike:{}})}><option value="normal">Nessun vantaggio o svantaggio esterno</option><option value="advantage">Vantaggio</option><option value="disadvantage">Svantaggio</option></select></label>
 <p className="text-gold">{mode==="advantage"?"Vantaggio":mode==="disadvantage"?"Svantaggio":"Tiro normale"}</p>
 <label className="block">Primo d20 Assassinare<input className={field} type="number" min="1" max="20" value={value.roll} onChange={e=>update({roll:e.target.value,outcome:"",deathStrike:{}})}/></label>
 {mode!=="normal"&&<label className="block">Secondo d20 Assassinare<input className={field} type="number" min="1" max="20" value={value.second} onChange={e=>update({second:e.target.value,outcome:"",deathStrike:{}})}/></label>}
 <label className="block">CA effettiva del bersaglio (se nota)<input className={field} type="number" min="1" max="99" value={value.ac} onChange={e=>update({ac:e.target.value,outcome:"",deathStrike:{}})}/></label>
 {!value.ac&&<label className="block">Esito reale del tiro<select className={field} value={value.outcome} onChange={e=>update({outcome:e.target.value,deathStrike:{}})}><option value="">Scegli esito se non automatico</option><option value="hit">Colpito</option><option value="miss">Mancato</option><option value="critical">Critico</option></select></label>}
 {preview&&<p className="text-gold" data-testid="assassin-spell-preview">d20 {preview.natural} · totale {preview.total} · {({hit:"Colpito",miss:"Mancato",critical:"Critico"})[preview.outcome]}</p>}
 {dc!==null&&<div className="space-y-2 border-t border-border pt-2"><strong className="text-gold">Colpo Mortale · TS COS CD {dc}</strong><label className="block">Totale effettivo TS<input className={field} type="number" min="-20" max="100" value={value.deathStrike?.total??""} onChange={e=>update({deathStrike:{...value.deathStrike,total:e.target.value}})}/></label><label className="block">Esito del Master se necessario<select className={field} value={value.deathStrike?.outcome??""} onChange={e=>update({deathStrike:{...value.deathStrike,outcome:e.target.value}})}><option value="">Calcola dal totale</option><option value="success">Riuscito</option><option value="failure">Fallito</option></select></label>{preview?.deathStrike&&<p className="text-gold">{preview.deathStrike.success?"TS riuscito":"TS fallito · raddoppia i danni effettivi dopo il critico"}</p>}</div>}
 {(error||preview?.deathError)&&<p className="text-xs text-amber-200">{error||preview.deathError}</p>}
 </div>}
 </details>;
}
