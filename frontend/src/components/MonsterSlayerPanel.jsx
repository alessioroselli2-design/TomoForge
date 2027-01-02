import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {monsterSlayer,slayerState,selectSlayerPrey,useSlayerSense as applySlayerSense,slayerSenseInfo,slayerDamageTypes,useMagicNemesis as applyMagicNemesis,slayerNemesisInfo} from "@/lib/monsterSlayer";
import {actionBlock} from "@/lib/turnActions";
const field="w-full bg-input border p-2 min-h-11";
const blank={target:"",distance:"",visible:false,hidden:"",immunities:[],resistances:[],vulnerabilities:[],qualifiers:"",trigger:"",save:""};
export default function MonsterSlayerPanel({attrs,refs,disabled,onChange}){
 const [form,setForm]=React.useState(blank);
 const c=monsterSlayer(attrs,refs);if(!c)return null;
 let state,sense,nemesis;try{state=slayerState(attrs);sense=slayerSenseInfo(attrs,refs);nemesis=slayerNemesisInfo(attrs,refs);}catch(e){return <p role="alert">{e.message}</p>;}
 const set=(k,v)=>setForm(old=>({...old,[k]:v}));
 const apply=fn=>{try{onChange(fn());setForm(blank);}catch(e){toast.error(e.message);}};
 const targetInvalid=!form.target.trim()||form.distance===""||Number(form.distance)<0||Number(form.distance)>18||!form.visible;
 return <section className="space-y-2 border border-gold-deep/35 p-2 text-sm" data-testid="monster-slayer">
 <h3 className="font-heading text-gold">Uccisore di Mostri</h3>
 <label className="block">Creatura visibile<input className={field} value={form.target} maxLength="100" onChange={e=>set("target",e.target.value)}/></label><label className="block">Distanza (m)<input type="number" className={field} value={form.distance} min="0" max="18" onChange={e=>set("distance",e.target.value)}/></label><label><input type="checkbox" checked={form.visible} onChange={e=>set("visible",e.target.checked)}/> Creatura visibile</label>
 <Button type="button" className="w-full" disabled={disabled||Boolean(actionBlock(attrs,"bonus"))||targetInvalid} onClick={()=>apply(()=>selectSlayerPrey(attrs,form,refs))}>DESIGNA PREDA</Button>
 {state.prey&&<p className="text-gold">Preda: {state.prey.target} · +1d6 al primo colpo con arma per turno.</p>}
 <details><summary>Percezione del Cacciatore · {sense.pool.available}/{sense.pool.total}</summary>
 <label className="block">Esito reale del Master<select className={field} value={form.hidden} onChange={e=>set("hidden",e.target.value)}><option value="">Scegli</option><option value="no">Difese rilevabili</option><option value="yes">Nessuna difesa rilevata</option></select></label>
 {form.hidden==="no"&&<>{[["immunities","Immunità"],["resistances","Resistenze"],["vulnerabilities","Vulnerabilità"]].map(([key,label])=><fieldset key={key} className="border p-1"><legend>{label}</legend>{slayerDamageTypes.map(t=><label key={t} className="inline-block mr-2"><input type="checkbox" checked={form[key].includes(t)} onChange={e=>set(key,e.target.checked?[...form[key],t]:form[key].filter(x=>x!==t))}/> {t}</label>)}</fieldset>)}<label className="block">Condizioni delle difese comunicate a tavola<input className={field} maxLength={200} value={form.qualifiers} onChange={e=>set("qualifiers",e.target.value)}/></label></>}
 <Button type="button" disabled={disabled||targetInvalid||!sense.pool.available||Boolean(actionBlock(attrs,"action"))||!form.hidden} onClick={()=>apply(()=>applySlayerSense(attrs,{...form,hiddenFromDivination:form.hidden==="yes"},refs))}>REGISTRA PERCEZIONE</Button>
 {state.lastSense&&<p>{state.lastSense.target}: {state.lastSense.hidden?"nessuna difesa rilevata.":"Immunità "+(state.lastSense.immunities.join(", ")||"nessuna")+" · Resistenze "+(state.lastSense.resistances.join(", ")||"nessuna")+" · Vulnerabilità "+(state.lastSense.vulnerabilities.join(", ")||"nessuna")+" "+state.lastSense.qualifiers}</p>}</details>
 {c.level>=7&&<p>Difesa Soprannaturale: +1d6 al tiro salvezza imposto dalla preda o alla prova per sfuggire alla sua lotta.</p>}
 {nemesis&&<details><summary>Nemesi degli Incantatori · {nemesis.pool.available}/{nemesis.pool.total}</summary><label className="block">Evento reale<select className={field} value={form.trigger} onChange={e=>set("trigger",e.target.value)}><option value="">Scegli</option><option value="spell">Lancio di un incantesimo</option><option value="teleport">Teletrasporto</option></select></label><label className="block">TS Saggezza avversario (CD {8+2+Math.floor((Number(attrs.livello)-1)/4)+Math.floor((Number(attrs.sag)-10)/2)})<select className={field} value={form.save} onChange={e=>set("save",e.target.value)}><option value="">Scegli esito reale</option><option value="success">Riuscito</option><option value="failure">Fallito</option></select></label><Button type="button" disabled={disabled||targetInvalid||!form.trigger||!form.save||!nemesis.pool.available||Boolean(actionBlock(attrs,"reaction"))} onClick={()=>apply(()=>applyMagicNemesis(attrs,form,refs))}>USA NEMESI</Button>{state.lastNemesis&&<p>{state.lastNemesis.target}: {state.lastNemesis.blocked?"Lancio o teletrasporto impedito.":"TS riuscito."}</p>}</details>}
 </section>;
}
