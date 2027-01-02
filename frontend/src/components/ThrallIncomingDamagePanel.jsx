import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {thrallIncomingTypes,thrallIncomingPlan,recordThrallIncoming} from "@/lib/undeadThralls";
const field="w-full min-h-11 bg-input border p-2 text-base";
const initial={amount:"",type:"",critical:false,roll:"",extra:"0"};
export default function ThrallIncomingDamagePanel({attrs,row,disabled,onChange}){
 const [form,setForm]=React.useState(initial);
 React.useEffect(()=>setForm(initial),[row?.name]);
 if(!row||!["skeleton","zombie"].includes(row.kind)||!row.current)return null;
 const edit=(k,v)=>setForm(s=>({...s,[k]:v}));
 let p=null,error="";if(form.amount&&form.type)try{p=thrallIncomingPlan(attrs,row.name,form);}catch(e){error=e.message;}
 const valid=p&&(!p.fortitude||Number.isInteger(Number(form.roll))&&Number(form.roll)>=1&&Number(form.roll)<=20&&/^-?\d+$/.test(form.extra));
 return <details data-testid="thrall-incoming-damage" className="border border-gold-deep/40 p-2 space-y-2"><summary className="text-sm text-gold">Danno subito · difese automatiche</summary><label className="block">Danno ricevuto prima delle difese<input className={field} type="number" min="1" max="9999" value={form.amount} onChange={e=>edit("amount",e.target.value)}/></label><label className="block">Tipo del danno ricevuto<select className={field} value={form.type} onChange={e=>edit("type",e.target.value)}><option value="">Scegli</option>{thrallIncomingTypes.map(t=><option key={t} value={t}>{t}</option>)}</select></label><label className="block"><input type="checkbox" checked={form.critical} onChange={e=>edit("critical",e.target.checked)}/> Colpo critico</label>{p&&<p className="text-gold">{p.damage} danni effettivi{p.immune?" · Immunità":p.vulnerable?" · Vulnerabilità":""}</p>}{p?.fortitude&&<><p>Tenacia dei Non Morti · TS COS CD {p.dc}, modificatore base +3.</p><label className="block">d20 Tenacia effettivo<input className={field} type="number" min="1" max="20" value={form.roll} onChange={e=>edit("roll",e.target.value)}/></label><label className="block">Altri modificatori del TS<input className={field} type="number" min="-13" max="27" value={form.extra} onChange={e=>edit("extra",e.target.value)}/></label></>}{error&&<p className="text-amber-200">{error}</p>}<Button type="button" className="w-full" disabled={disabled||!valid} onClick={()=>{try{onChange(recordThrallIncoming(attrs,row.name,form));setForm(initial);}catch(e){toast.error(e.message);}}}>APPLICA DANNO AL NON MORTO</Button>{row.lastIncoming&&<p className="text-gold">Ultimo danno: {row.lastIncoming.damage} {row.lastIncoming.type}.</p>}</details>;
}
