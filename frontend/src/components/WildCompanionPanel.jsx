import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {familiarFormChoices,wildCompanionInfo,wildCompanionToggle,summonWildCompanion,updateWildCompanionDistance,wildCompanionAction} from "@/lib/wildCompanion";

const field="w-full min-h-11 border border-gold-deep/40 bg-input p-2 text-base";
export default function WildCompanionPanel({attrs,refs,disabled,onChange}){
 const [name,setName]=React.useState(""),[form,setForm]=React.useState(""),[meters,setMeters]=React.useState(""),[free,setFree]=React.useState(false),[summonMeters,setSummonMeters]=React.useState(""),[summonFree,setSummonFree]=React.useState(false);
 let p;try{p=wildCompanionInfo(attrs,refs);}catch(e){return <p role="alert">{e.message}</p>;}
 if(!p)return null;
 const s=p.state,apply=fn=>{if(disabled)return;try{onChange(fn());setMeters("");setFree(false);setSummonMeters("");setSummonFree(false);}catch(e){toast.error(e.message);}};
 const act=kind=>apply(()=>wildCompanionAction(attrs,{kind,distance:meters,free}));
 const space=(max,isSummon=false)=><><label className="block">Distanza in metri (0–{max})<input className={field} type="number" min="0" max={max} step="any" value={isSummon?summonMeters:meters} onChange={e=>(isSummon?setSummonMeters:setMeters)(e.target.value)}/></label><label className="block"><input type="checkbox" checked={isSummon?summonFree:free} onChange={e=>(isSummon?setSummonFree:setFree)(e.target.checked)}/> Spazio libero per il famiglio</label></>;
 return <section className="space-y-2 border border-gold-deep/40 p-2" data-testid="wild-companion"><h4 className="font-heading text-gold">Compagno Selvatico</h4>
 {p.level&&<label className="block text-sm"><input type="checkbox" checked={p.enabled} disabled={disabled} onChange={e=>apply(()=>wildCompanionToggle(attrs,e.target.checked,refs))}/> Regola opzionale di Tasha concordata per la campagna</label>}
 {p.enabled&&p.level&&<><p>Forma Selvatica {p.pool?.available??0}/{p.pool?.total??0} · Durata {p.remainingHours} ore</p><p className="text-xs text-muted-foreground">Un'azione e un uso di Forma Selvatica; nessuno slot o componente materiale. Un solo famiglio folletto.</p>
 <label className="block">Nome del famiglio<input className={field} value={name} maxLength="100" onChange={e=>setName(e.target.value)}/></label>
 <label className="block">Forma<select className={field} value={form} onChange={e=>setForm(e.target.value)}><option value="">Scegli forma</option>{familiarFormChoices(attrs,refs).map(f=><option key={f}>{f}</option>)}</select></label>
 {space(3,true)}<Button type="button" className="w-full" disabled={disabled||!p.pool?.available||!name.trim()||!form||!summonFree||summonMeters===""||Number(summonMeters)<0||Number(summonMeters)>3} onClick={()=>apply(()=>summonWildCompanion(attrs,{name,form,distance:summonMeters,free:summonFree},refs))}>{s?"EVOCA DI NUOVO":"EVOCA FAMIGLIO"}</Button></>}
 {s&&<div className="space-y-2 border border-gold-deep/40 p-2"><p>{s.name} · {s.form} · Folletto · {s.present?"Presente":"Temporaneamente congedato"} · {Math.ceil(s.remaining/10)} min residui</p>
 {p.senses&&<p role="status">Usi i sensi del famiglio fino al prossimo turno; non i tuoi.</p>}
 {s.present?<><p>Distanza: {s.distance} m · Reazione {p.reactionAvailable?"disponibile":"usata"}</p><label className="block">Aggiorna distanza effettiva (m)<input className={field} type="number" min="0" max="1000" step="any" value={meters} onChange={e=>setMeters(e.target.value)}/></label>
 <Button type="button" variant="outline" disabled={disabled||meters===""||Number(meters)<0||Number(meters)>1000} onClick={()=>apply(()=>updateWildCompanionDistance(attrs,meters))}>REGISTRA DISTANZA</Button>
 <Button type="button" variant="outline" disabled={disabled||s.distance>30} onClick={()=>act("sense")}>VEDI E ASCOLTA DAL FAMIGLIO</Button>
 <Button type="button" variant="outline" disabled={disabled} onClick={()=>act("stow")}>CONGEDA TEMPORANEAMENTE</Button>
 <Button type="button" variant="outline" disabled={disabled} onClick={()=>act("zero-hp")}>FAMIGLIO A 0 PF</Button>
 </>:<>{space(9)}<Button type="button" disabled={disabled||!free||meters===""||Number(meters)<0||Number(meters)>9} onClick={()=>act("recall")}>RICHIAMA FAMIGLIO</Button></>}
 <Button type="button" variant="outline" disabled={disabled} onClick={()=>act("dismiss")}>CONGEDA DEFINITIVAMENTE</Button>
 <p className="text-xs text-muted-foreground">L'iniziativa, le statistiche e le altre azioni del famiglio si gestiscono nella scena. Il contatore non restituisce usi di Forma Selvatica quando il famiglio scompare.</p></div>}
 </section>;
}
