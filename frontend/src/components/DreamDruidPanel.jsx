import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {dreamDruid,dreamState,hearthActive,startHearth,leaveHearth,hiddenPathsInfo,hiddenPath} from "@/lib/dreamDruid";
const field="w-full bg-input border p-2 min-h-11";
const blank={name:"",selfDistance:"",touched:false,startingRest:false,target:"self",destination:"",meters:"",visible:false,unoccupied:false,willing:false};
export default function DreamDruidPanel({attrs,refs,disabled,onChange}){
 const [form,setForm]=React.useState(blank);const set=(k,v)=>setForm(old=>({...old,[k]:v}));
 const c=dreamDruid(attrs,refs);if(!c||c.level<6)return null;
 let s,h,p;try{s=dreamState(attrs);h=hearthActive(attrs,refs);p=hiddenPathsInfo(attrs,refs);}catch(e){return <p role="alert">{e.message}</p>;}
 const apply=fn=>{try{onChange(fn());setForm(blank);}catch(e){toast.error(e.message);}};
 const input=(key,label,type="text")=><label className="block">{label}<input className={field} type={type} value={form[key]} onChange={e=>set(key,e.target.value)}/></label>;
 const check=(key,label)=><label className="block"><input type="checkbox" checked={form[key]} onChange={e=>set(key,e.target.checked)}/> {label}</label>;
 return <section className="space-y-2 border border-gold-deep/35 p-2 text-sm" data-testid="dream-druid"><h3 className="font-heading text-gold">Circolo dei Sogni</h3><details><summary>Focolare della Luce Lunare e dell’Ombra</summary>{h?<><p>Attivo: {h.name} · entro 9 m +5 alle prove Furtività e Percezione. La luce delle fiamme aperte non è visibile all’esterno; la copertura totale blocca la sfera.</p><Button type="button" disabled={disabled} onClick={()=>apply(()=>leaveHearth(attrs,refs))}>REGISTRA USCITA DAL FOCOLARE</Button></>:<>{input("name","Punto del riposo")}{input("selfDistance","Distanza dal punto (m)","number")}{check("touched","Punto effettivamente toccato")}{check("startingRest","Inizio effettivo di un riposo")}<Button type="button" disabled={disabled||!form.touched||!form.startingRest||!form.name.trim()} onClick={()=>apply(()=>startHearth(attrs,form,refs))}>CREA FOCOLARE</Button></>}</details>
 {p&&<details><summary>Sentieri Nascosti · {p.pool.available}/{p.pool.total} per riposo lungo</summary>{s.lastPath&&<p>{s.lastPath.name} · {s.lastPath.destination} · {s.lastPath.meters} m.</p>}<label className="block">Bersaglio<select className={field} value={form.target} onChange={e=>set("target",e.target.value)}><option value="self">Te stesso (azione bonus)</option><option value="ally">Altra creatura (azione)</option></select></label>{form.target==="ally"&&<>{input("name","Creatura")}{check("touched","Creatura toccata")}{check("willing","Creatura consenziente")}</>}{input("destination","Destinazione")}{input("meters","Distanza (m)","number")}{check("visible","Destinazione visibile")}{check("unoccupied","Spazio libero")}<Button type="button" disabled={disabled||!p.pool.available||!form.visible||!form.unoccupied||!form.destination.trim()||form.meters===""} onClick={()=>apply(()=>hiddenPath(attrs,form,refs))}>TELETRASPORTA</Button></details>}
 {c.level>=14&&<p>Viandante dei Sogni: dopo riposo breve, Sogno, Scrutare o Cerchio di Teletrasporto nel grimorio senza slot e materiali. Ultimo riposo lungo: {s.lastLongRest? s.lastLongRest.name+" ("+s.lastLongRest.plane+")":"non registrato"}.</p>}
 </section>;
}
