import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {portentInfo,recordPortentDice,spendPortent} from "@/lib/portent";
const field="w-full min-h-11 border border-border bg-input p-2 text-base";
export default function PortentPanel({attrs,refs,disabled,onChange}){
 const [dice,setDice]=React.useState({}),[form,setForm]=React.useState({index:"",target:"",visible:false,kind:"",outside:false,turnOwner:""});
 let info=null,error="",preview=null;try{info=portentInfo(attrs,refs);}catch(e){error=e.message;}
 if(!info&&!error)return null;
 const vals=Array.from({length:info?.count??0},(_,i)=>dice[i]??"");
 const valid=vals.every(v=>Number.isInteger(Number(v))&&Number(v)>=1&&Number(v)<=20);
 const set=p=>setForm(f=>({...f,...p}));
 if(info?.state&&form.index!==""&&form.kind&&form.target.trim())try{preview=spendPortent(attrs,{...form,self:false},refs);}catch(e){error=e.message;}
 return <section className="space-y-2 border border-gold-deep/40 p-2 text-sm" data-testid="portent-panel">
 <h4 className="font-heading text-gold">{info?.count===3?"Portento Superiore":"Portento"}</h4>
 {info&&<>{!info.state?<><p>Registra i {info.count} d20 reali tirati dopo il riposo lungo effettivamente completato.</p><div className="grid grid-cols-3 gap-2">{vals.map((v,i)=><label key={i} className="block">d20 {i+1}<input className={field} type="number" min="1" max="20" value={v} onChange={e=>setDice(d=>({...d,[i]:e.target.value}))}/></label>)}</div><Button type="button" className="w-full" disabled={disabled||Boolean(info.blocked)||!valid} onClick={()=>{try{onChange(recordPortentDice(attrs,vals,refs));setDice({});}catch(e){toast.error(e.message);}}}>REGISTRA DADI DEL RIPOSO LUNGO</Button></>:<>
 <div className="flex flex-wrap gap-2">{info.state.dice.map((d,i)=><span key={i} className={"border border-border p-2 "+(info.available.some(x=>x.index===i)?"text-gold":"line-through text-muted-foreground")}>d20: {d}</span>)}</div>
 {info.available.length>0?<details className="border border-border p-2 space-y-2"><summary className="cursor-pointer">Sostituisci il tiro di una creatura visibile</summary><p className="text-xs">Prima del tiro. La scheda non suppone modificatori o risultato finale di altre creature.</p>
 <label className="block">Dado registrato<select className={field} value={form.index} onChange={e=>set({index:e.target.value})}><option value="">Scegli</option>{info.available.map(d=><option key={d.index} value={d.index}>{d.value}</option>)}</select></label>
 <label className="block">Creatura bersaglio<input className={field} maxLength={100} value={form.target} onChange={e=>set({target:e.target.value,visible:false})}/></label><label className="block"><input type="checkbox" checked={form.visible} onChange={e=>set({visible:e.target.checked})}/> La creatura è effettivamente visibile</label>
 <label className="block">Tipo di tiro<select className={field} value={form.kind} onChange={e=>set({kind:e.target.value})}><option value="">Scegli</option><option value="attack">Tiro per colpire</option><option value="save">Tiro salvezza</option><option value="ability">Prova di caratteristica</option></select></label>
 <label className="block">Turno effettivo<select className={field} value={form.outside?"other":"self"} onChange={e=>set({outside:e.target.value==="other",turnOwner:""})}><option value="self">Il mio turno</option><option value="other">Turno di un’altra creatura</option></select></label>{form.outside&&<label className="block">Creatura di turno<input className={field} maxLength={100} value={form.turnOwner} onChange={e=>set({turnOwner:e.target.value})}/></label>}
 {preview&&<p className="text-gold">Il d20 sostituito è {preview.value}.</p>}<Button type="button" className="w-full" disabled={disabled||!preview} onClick={()=>{try{onChange(spendPortent(attrs,{...form,self:false},refs).patch);setForm({index:"",target:"",visible:false,kind:"",outside:false,turnOwner:""});}catch(e){toast.error(e.message);}}}>REGISTRA SOSTITUZIONE</Button></details>:<p>Tutti i dadi consumati. Recupero al riposo lungo.</p>}
 {info.state.spent.length>0&&<div className="text-xs"><strong>Ultimo Portento</strong><p>{info.state.spent.at(-1).target} · d20 {info.state.spent.at(-1).value}</p></div>}
 </>}{info.blocked&&<p>{info.blocked}</p>}</>}
 {error&&<p className="text-xs text-amber-200">{error}</p>}</section>;
}
