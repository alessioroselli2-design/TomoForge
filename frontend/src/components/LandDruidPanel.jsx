import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {landDruid,landState,natureSanctuary,sanctuaryDC} from "@/lib/landDruid";
const field="w-full bg-input border p-2 min-h-11";
export default function LandDruidPanel({attrs,refs,dynamic,disabled,onChange}){
 const [name,setName]=React.useState(""),[kind,setKind]=React.useState(""),[total,setTotal]=React.useState(""),[choice,setChoice]=React.useState("");
 const c=landDruid(attrs,refs);if(!c)return null;
 let s;try{s=landState(attrs);}catch(e){return <p role="alert">{e.message}</p>;}
 const dc=sanctuaryDC(attrs,refs,dynamic),previous=s.immune.some(r=>r.name.trim().toLowerCase()===name.trim().toLowerCase());
 return <section className="space-y-2 border border-gold-deep/35 p-2 text-sm" data-testid="land-druid"><h3 className="font-heading text-gold">Circolo della Terra</h3><p>Un trucchetto da Druido in più nel grimorio. Recupero Naturale e incantesimi del terreno scelto.</p>
 {c.level>=6&&<p>Andatura sul Territorio: movimento normale nel terreno difficile non magico, nessun danno dalle piante non magiche attraversate, vantaggio ai TS contro piante magiche che impediscono il movimento.</p>}
 {c.level>=10&&<p>Interdizione della Natura: immunità al veleno e alle malattie; niente charme o paura causati da elementali o folletti.</p>}
 {c.level>=14&&<details><summary>Rifugio della Natura · CD SAG {dc??"—"}</summary><p>Prima dell’attacco di una bestia o pianta contro di te, registra il TS effettivo. Sul successo è immune al rifugio per 24 ore.</p><label className="block">Creatura attaccante<input className={field} value={name} maxLength="100" onChange={e=>setName(e.target.value)}/></label><label className="block">Tipo reale<select className={field} value={kind} onChange={e=>setKind(e.target.value)}><option value="">Scegli tipo</option><option value="beast">Bestia</option><option value="plant">Pianta</option></select></label>{!previous&&<><label className="block">Totale effettivo TS SAG<input type="number" className={field} value={total} onChange={e=>setTotal(e.target.value)}/></label>{total!==""&&Number(total)<dc&&<label className="block">Scelta effettiva sul fallimento<select className={field} value={choice} onChange={e=>setChoice(e.target.value)}><option value="">Scegli</option><option value="other">Altro bersaglio</option><option value="miss">Attacco mancato</option></select></label>}</>}
 <Button type="button" disabled={disabled||!name.trim()||!kind||!previous&&(total===""||Number(total)<dc&&!choice)} onClick={()=>{try{onChange(natureSanctuary(attrs,{name,kind,total,choice},refs,dynamic));}catch(e){toast.error(e.message);}}}>REGISTRA ESITO RIFUGIO</Button>
 {s.last&&<p role="status">{s.last.name} · {({immune:"Già immune",success:"TS riuscito: immune 24 ore",other:"Altro bersaglio",miss:"Attacco mancato"})[s.last.outcome]}</p>}{s.immune.length>0&&<p>Creature immuni: {s.immune.map(r=>r.name+" ("+r.remaining+" round)").join(" · ")}</p>}
 </details>}
 </section>;
}
