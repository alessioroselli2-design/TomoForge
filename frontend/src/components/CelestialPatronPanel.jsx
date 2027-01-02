import {turnState} from "@/lib/turnActions";
import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {celestialPatron,celestialState,celestialRecipients,vengeanceInfo,searingVengeance} from "@/lib/celestialPatron";
import {classState} from "@/lib/classFeatures";
const field="w-full bg-input border p-2 min-h-11";
export default function CelestialPatronPanel({attrs,refs,dynamic,disabled,onChange}){
 const [rows,setRows]=React.useState([]),[targets,setTargets]=React.useState([]),[roll,setRoll]=React.useState(""),[stand,setStand]=React.useState(true);
 const c=celestialPatron(attrs,refs);if(!c||c.level<10)return null;
 let s,v;try{s=celestialState(attrs);v=vengeanceInfo(attrs,refs,dynamic);}catch(e){return <p role="alert">{e.message}</p>;}
 const apply=fn=>{try{onChange(fn());}catch(e){toast.error(e.message);}};
 return <section className="space-y-2 border border-gold-deep/35 p-2 text-sm" data-testid="celestial-patron"><h3 className="font-heading text-gold">Patrono Celestiale</h3>
 <p>Resilienza Celestiale: i tuoi PF temporanei sono gestiti dal riposo.</p>
 {s.ready&&(classState(attrs).short||classState(attrs).long)&&<><p>Scegli fino a cinque creature visibili alla fine del riposo.</p>{rows.map((r,i)=><div key={i} className="flex flex-col gap-1"><label>Creatura {i+1}<input className={field} maxLength="100" value={r.name} onChange={e=>setRows(old=>old.map((v,n)=>n===i?{...v,name:e.target.value}:v))}/></label><label><input type="checkbox" checked={r.visible} onChange={e=>setRows(old=>old.map((v,n)=>n===i?{...v,visible:e.target.checked}:v))}/> Visibile</label></div>)}<Button type="button" variant="outline" disabled={disabled||rows.length>=5} onClick={()=>setRows(old=>[...old,{name:"",visible:false}])}>AGGIUNGI CREATURA</Button><Button type="button" disabled={disabled||rows.some(r=>!r.name.trim()||!r.visible)} onClick={()=>apply(()=>celestialRecipients(attrs,rows,refs,dynamic))}>REGISTRA RESILIENZA</Button></>}
 {s.recipients.map(r=><p key={r.name}>{r.name} · {r.amount} PF temporanei (non cumulabili)</p>)}
 {v&&<><p>Vendetta Incandescente · {v.pool.available}/1 per riposo lungo</p>{v.ready&&<><p>Sostituisci il tiro salvezza contro morte: recuperi {v.healing} PF.</p><label><input type="checkbox" checked={stand} onChange={e=>setStand(e.target.checked)}/> Rialzati in piedi</label>{targets.map((t,i)=><div key={i} className="space-y-1"><label>Creatura scelta<input className={field} maxLength="100" value={t.name} onChange={e=>setTargets(old=>old.map((r,n)=>n===i?{...r,name:e.target.value}:r))}/></label><label>Distanza (m)<input className={field} type="number" min="0" max="9" value={t.distance} onChange={e=>setTargets(old=>old.map((r,n)=>n===i?{...r,distance:e.target.value}:r))}/></label></div>)}<Button type="button" variant="outline" disabled={disabled||targets.length>=30} onClick={()=>setTargets(old=>[...old,{name:"",distance:""}])}>AGGIUNGI BERSAGLIO</Button>{targets.length>0&&<label className="block">Somma effettiva 2d8<input className={field} type="number" min="2" max="16" value={roll} onChange={e=>setRoll(e.target.value)}/></label>}<Button type="button" disabled={disabled||targets.some(t=>!t.name.trim()||t.distance==="")||targets.length>0&&roll===""} onClick={()=>apply(()=>searingVengeance(attrs,{roll,stand,targets},refs,dynamic))}>USA VENDETTA INCANDESCENTE</Button></>}{s.vengeance&&<p role="status">Recuperati {s.vengeance.healed} PF. {s.vengeance.targets.map(t=>t.name).join(" · ")} {s.vengeance.targets.length>0?"· "+s.vengeance.damage+" danni radiosi ciascuno"+(s.vengeance.round===turnState(attrs).round?", accecati fino a fine turno.":"."):""}</p>}</>}
 </section>;
}
