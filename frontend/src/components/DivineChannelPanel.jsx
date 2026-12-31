import React from "react";
import {Button} from "@/components/ui/button";
import {channelOptions,channelBlock,applyDomainChannel} from "@/lib/domainChannelRules";
import {skillAbilities} from "@/lib/checkRules";
import {toast} from "sonner";
const field="w-full min-h-11 border border-gold-deep/40 bg-input p-2 text-base";
export default function DivineChannelPanel({attrs,refs,catalog,disabled,onChange}){
 const options=channelOptions(attrs,catalog,refs).filter(r=>r.mode!=="oath-event");
 const [key,setKey]=React.useState(""),[form,setForm]=React.useState({}),[notice,setNotice]=React.useState("");
 if(!options.length)return null;
 const chosen=options.find(r=>r.key===key),set=(k,v)=>setForm(f=>({...f,[k]:v}));
 let block="";try{if(chosen)block=channelBlock(attrs,chosen,refs);}catch(e){block=e.message;}
 return <section className="space-y-2 border border-gold-deep/40 p-2" data-testid="divine-channel-choices"><h4 className="font-heading text-gold">Incanalare Divinità · dominio / giuramento</h4>
 <select aria-label="Opzione di Incanalare Divinità" className={field} value={key} disabled={disabled} onChange={e=>{setKey(e.target.value);setForm({});}}><option value="">Scegli il privilegio</option>{options.map(r=><option key={r.key} value={r.key}>{r.label}</option>)}</select>
 {chosen?.mode==="knowledge"&&<label className="block text-sm">Abilità<select className={field} value={form.skill??""} onChange={e=>set("skill",e.target.value)}><option value="">Scegli</option>{Object.keys(skillAbilities).map(s=><option key={s}>{s}</option>)}</select></label>}
 {chosen?.mode==="life"&&<><label className="block text-sm">PF totali da distribuire (max {5*chosen.level})<input type="number" inputMode="numeric" min="1" max={5*chosen.level} className={field} value={form.amount??""} onChange={e=>set("amount",e.target.value)}/></label><label className="block text-sm">Di cui a me<input type="number" inputMode="numeric" min="0" className={field} value={form.self??"0"} onChange={e=>set("self",e.target.value)}/></label></>}
 {chosen?.mode==="light"&&<label className="block text-sm">Risultato 2d10<input className={field} type="number" min="2" max="20" value={form.roll??""} onChange={e=>set("roll",e.target.value)}/></label>}
 {chosen?.mode==="max-damage"&&<><label className="block text-sm">Tipo di danno<select className={field} value={form.type??""} onChange={e=>set("type",e.target.value)}><option value="">Scegli</option><option>Fulmine</option><option>Tuono</option></select></label><label className="block text-sm">Numero di dadi<input className={field} type="number" min="1" max="40" value={form.dice??""} onChange={e=>set("dice",e.target.value)}/></label><label className="block text-sm">Dado<select className={field} value={form.sides??""} onChange={e=>set("sides",e.target.value)}><option value="">Scegli</option>{[4,6,8,10,12,20].map(n=><option key={n} value={n}>d{n}</option>)}</select></label></>}
 {block&&<p className="text-xs text-amber-200">{block}</p>}<Button type="button" className="w-full" disabled={disabled||!chosen||Boolean(block)} onClick={()=>{try{const result=applyDomainChannel(attrs,catalog,key,form,refs);onChange(result.patch);setNotice(result.message);setKey("");setForm({});}catch(e){toast.error(e.message);}}}>USA PRIVILEGIO</Button>{notice&&<p role="status" className="text-sm text-gold">{notice}</p>}</section>;
}
