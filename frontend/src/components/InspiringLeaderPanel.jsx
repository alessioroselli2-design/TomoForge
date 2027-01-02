import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {inspiringLeaderPlan,recordInspiringSpeech,recordInspiredAllyRest} from "@/lib/inspiringLeader";
const field="w-full min-h-11 bg-input border border-border p-2 text-base";
const empty=()=>({self:false,name:"",distance:"",friendly:true,seesOrHears:false,understands:false});
export default function InspiringLeaderPanel({attrs,refs,dynamic,disabled,onChange}){
 const [self,setSelf]=React.useState(false),[targets,setTargets]=React.useState([]),[completed,setCompleted]=React.useState(false),[notice,setNotice]=React.useState("");
 let plan,error="";
 try{plan=inspiringLeaderPlan(attrs,refs,dynamic);}catch(e){error=e.message;}
 if(!plan&&!error)return null;
 const available=plan?.recipients??[],selfAvailable=!available.some(r=>r.self);
 const selected=[...(self&&selfAvailable?[{self:true}]:[]),...targets],ready=selected.length>0&&selected.length<=6&&targets.every(r=>r.name.trim()&&r.distance!==""&&r.seesOrHears&&r.understands&&Number(String(r.distance).replace(",","."))<=9&&Number(String(r.distance).replace(",","."))>=0);
 const setTarget=(i,p)=>setTargets(old=>old.map((r,j)=>i===j?{...r,...p}:r));
 const apply=(fn,message)=>{try{onChange(fn());setNotice(message);return true;}catch(e){toast.error(e.message);return false;}};
 return <details className="space-y-2 border border-gold-deep/40 p-2 text-sm"><summary className="cursor-pointer font-heading text-gold">Condottiero Ispiratore</summary>
 {error&&<p className="text-amber-200">{error}</p>}
 {plan&&<><p>Un discorso di 10 minuti conferisce <strong className="text-gold">{plan.amount} PF temporanei</strong> a ciascuna di massimo sei creature amichevoli entro 9 m che ti vedono o sentono e comprendono.</p>
 {selfAvailable?<label className="block"><input type="checkbox" checked={self} onChange={e=>setSelf(e.target.checked)}/> Includi te stesso (un bersaglio)</label>:<p className="text-xs">Hai già ricevuto il beneficio: completa un riposo breve o lungo per riceverlo di nuovo.</p>}
 {targets.map((r,i)=><div className="space-y-2 border border-border p-2" key={i}><label className="block text-xs">Creatura amichevole {i+1}<input className={field} maxLength="100" value={r.name} onChange={e=>setTarget(i,{name:e.target.value})}/></label><label className="block text-xs">Distanza effettiva (metri)<input type="number" step="0.5" min="0" max="9" className={field} value={r.distance} onChange={e=>setTarget(i,{distance:e.target.value})}/></label><label className="block"><input type="checkbox" checked={r.seesOrHears} onChange={e=>setTarget(i,{seesOrHears:e.target.checked})}/> Ti vede o ti sente</label><label className="block"><input type="checkbox" checked={r.understands} onChange={e=>setTarget(i,{understands:e.target.checked})}/> Ti comprende</label><button className="text-xs underline" type="button" onClick={()=>setTargets(old=>old.filter((_,j)=>i!==j))}>Rimuovi</button></div>)}
 <Button type="button" variant="outline" disabled={disabled||selected.length>=6} onClick={()=>setTargets(old=>[...old,empty()])}>AGGIUNGI CREATURE</Button><label className="block"><input type="checkbox" checked={completed} onChange={e=>setCompleted(e.target.checked)}/> Discorso di 10 minuti realmente completato</label>
 {plan.blocked&&<p className="text-xs text-amber-200">{plan.blocked}</p>}
 <Button type="button" disabled={disabled||Boolean(plan.blocked)||!ready||!completed} onClick={()=>{if(apply(()=>recordInspiringSpeech(attrs,{targets:selected,completed},refs,dynamic),"Discorso registrato: "+plan.amount+" PF temporanei per creatura.")){setSelf(false);setTargets([]);setCompleted(false);}}}>REGISTRA DISCORSO</Button>
 <p className="text-xs">I PF temporanei non si sommano. Le schede altrui non vengono modificate automaticamente.</p></>}
 {available.length>0&&<div className="space-y-2"><strong className="text-gold">Creature già ispirate</strong>{available.map(r=><div key={r.key} className="flex flex-wrap gap-2 items-center"><span>{r.name} · {r.amount} PF temporanei</span>{!r.self&&<Button type="button" size="sm" variant="outline" disabled={disabled} onClick={()=>apply(()=>recordInspiredAllyRest(attrs,r.key),"Riposo effettivo registrato per "+r.name)}>RIPOSO COMPLETATO</Button>}</div>)}<p className="text-xs">Registra il riposo breve o lungo realmente concluso da ogni alleato prima di poterlo ispirare di nuovo.</p></div>}
 {notice&&<p role="status" className="text-gold">{notice}</p>}
 </details>;
}
