import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {healingPotionTypes,potionInventory,potionPanelEligible,healingPotionPlan,drinkHealingPotion,receivedHealingPlan,receiveHealingDice} from "@/lib/healingPotionRules";
import {knownInvocations} from "@/lib/warlockInvocations";
const field="w-full min-h-11 bg-input border p-2 text-base";
const initial={mode:"self",index:"",other:"",adjacent:false,kind:"",extraAction:false};
function ReceivedHealing({attrs,refs,disabled,onChange}){
 const blank={source:"",count:"",sides:"8",modifier:"0",rollTotal:""},[f,setF]=React.useState(blank);
 const last=attrs.turno_gioco?.lastReceivedHealing,edit=(k,v)=>setF(s=>({...s,[k]:v,...(k!=="rollTotal"?{rollTotal:""}:{})}));
 let p=null,error="";if(f.source.trim()&&f.count)try{p=receivedHealingPlan(attrs,f,refs);}catch(e){error=e.message;}
 const valid=p&&(p.maximized||f.rollTotal!==""&&Number.isInteger(Number(f.rollTotal))&&Number(f.rollTotal)>=p.count&&Number(f.rollTotal)<=p.count*p.sides);
 return <details data-testid="received-healing-dice" className="border border-gold-deep/40 p-2 space-y-2"><summary className="text-sm text-gold cursor-pointer">Cura ricevuta · Dono degli Imperituri</summary>
 <p className="text-xs">Per una cura da un incantesimo o altra fonte esterna, usa i dadi e il modificatore effettivi comunicati al tavolo. Non consuma tue azioni o slot.</p>
 <label className="block text-sm">Fonte effettiva della cura<input className={field} maxLength="100" value={f.source} onChange={e=>edit("source",e.target.value)}/></label>
 <label className="block text-sm">Numero dei dadi<input type="number" min="1" max="40" className={field} value={f.count} onChange={e=>edit("count",e.target.value)}/></label>
 <label className="block text-sm">Tipo di dado<select className={field} value={f.sides} onChange={e=>edit("sides",e.target.value)}>{[4,6,8,10,12,20].map(n=><option key={n} value={n}>d{n}</option>)}</select></label>
 <label className="block text-sm">Modificatore fisso<input type="number" min="-30" max="1000" className={field} value={f.modifier} onChange={e=>edit("modifier",e.target.value)}/></label>
 {p&&(p.maximized?<p className="text-gold text-sm">Dono degli Imperituri: {Math.max(0,p.count*p.sides+p.modifier)} PF, dadi massimizzati automaticamente.</p>:<label className="block text-sm">Somma effettiva dei dadi di cura<input type="number" min={p.count} max={p.count*p.sides} className={field} value={f.rollTotal} onChange={e=>edit("rollTotal",e.target.value)}/></label>)}
 {error&&<p className="text-amber-200 text-sm">{error}</p>}
 <Button type="button" className="w-full" disabled={disabled||!valid} onClick={()=>{try{onChange(receiveHealingDice(attrs,{...f,rollTotal:p.maximized?"":f.rollTotal},refs));setF(blank);}catch(e){toast.error(e.message);}}}>REGISTRA CURA RICEVUTA</Button>
 {last&&<p className="text-gold text-sm">{last.source}: {last.gained} PF recuperati{last.maximized?" · Dono degli Imperituri":""}.</p>}
 </details>;
}
export default function HealingPotionPanel({attrs,refs,disabled,onChange}){
 const [form,setForm]=React.useState(initial),[rolls,setRolls]=React.useState({});
 let owned,gift;try{if(!potionPanelEligible(attrs,refs))return null;owned=potionInventory(attrs,refs);gift=knownInvocations(attrs,refs).includes("gift-ever-living");}catch(e){return <p role="alert" className="text-sm text-amber-200">Pozioni: {e.message}</p>;}
 const external=form.mode==="external",last=attrs.turno_gioco?.lastHealingPotion;
 const edit=(k,v)=>{setForm(f=>({...f,[k]:v}));setRolls({});};
 let p=null,error="";if((external?form.kind:form.index!=="")&&(form.mode==="self"||form.other.trim()))try{p=healingPotionPlan(attrs,{...form,kind:external?form.kind:undefined},refs);}catch(e){error=e.message;}
 const valid=p&&(p.maximized||Array.from({length:p.count},(_,i)=>Number(rolls[i])).every(n=>Number.isInteger(n)&&n>=1&&n<=4));
 return <><details className="border border-gold-deep/40 p-2 space-y-2" data-testid="healing-potion-panel">
  <summary className="text-sm text-gold cursor-pointer">Pozioni di guarigione {owned.length?"· "+owned.reduce((n,r)=>n+r.quantity,0)+" in inventario":""}</summary>
  <label className="block text-sm">Chi usa la pozione<select className={field} value={form.mode} onChange={e=>{setForm({...initial,mode:e.target.value});setRolls({});}}><option value="self">Bevo una mia pozione · azione</option><option value="administer">Somministro una mia pozione · azione</option><option value="received">Un’altra creatura mi somministra la mia pozione</option>{gift&&<option value="external">Una creatura mi somministra una sua pozione</option>}</select></label>
  {external?<label className="block text-sm">Tipo di pozione dell’alleato<select className={field} value={form.kind} onChange={e=>edit("kind",e.target.value)}><option value="">Scegli</option>{healingPotionTypes.map(r=><option key={r.id} value={r.id}>{r.label}</option>)}</select></label>:<label className="block text-sm">Pozione posseduta<select className={field} value={form.index} onChange={e=>edit("index",e.target.value)}><option value="">Scegli</option>{owned.map(r=><option key={r.index} value={r.index}>{r.name} · {r.quantity}</option>)}</select></label>}
  {form.mode!=="self"&&<><label className="block text-sm">Creatura effettiva<input className={field} value={form.other} maxLength="100" onChange={e=>edit("other",e.target.value)}/></label><label className="block text-sm"><input type="checkbox" checked={form.adjacent} onChange={e=>edit("adjacent",e.target.checked)}/> A portata di mano, pozione somministrata effettivamente</label>{["received","external"].includes(form.mode)&&<label className="block text-sm"><input type="checkbox" checked={form.extraAction} onChange={e=>edit("extraAction",e.target.checked)}/> Seconda azione effettiva della stessa creatura nel round</label>}</>}
  {p&&<><p className="text-sm">{p.label} · {p.count}d4 + {p.fixed}</p>{p.maximized?<p className="text-gold text-sm">Dono degli Imperituri: {p.count*4+p.fixed} PF, dadi massimizzati automaticamente.</p>:Array.from({length:p.count},(_,i)=><label className="block text-sm" key={i}>d4 cura · {i+1}<input type="number" min="1" max="4" className={field} value={rolls[i]??""} onChange={e=>setRolls(s=>({...s,[i]:e.target.value}))}/></label>)}</>}
  {error&&<p className="text-amber-200 text-sm">{error}</p>}
  <Button type="button" className="w-full" disabled={disabled||!valid} onClick={()=>{try{onChange(drinkHealingPotion(attrs,{...form,kind:external?form.kind:undefined,rolls:p.maximized?[]:Array.from({length:p.count},(_,i)=>Number(rolls[i]))},refs));setForm(initial);setRolls({});}catch(e){toast.error(e.message);}}}>REGISTRA POZIONE</Button>
  {last&&<p className="text-gold text-sm">Ultima pozione: {last.gained} PF {last.mode==="administer"?"per "+last.other:"recuperati"}{last.maximized?" · Dono degli Imperituri":""}.</p>}
 </details>{gift&&<ReceivedHealing attrs={attrs} refs={refs} disabled={disabled} onChange={onChange}/>}</>;
}
