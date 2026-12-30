import React from "react";
import {Button} from "@/components/ui/button";
import {hitDicePools,songOfRestDie,spendHitDie} from "@/lib/hitDice";
import {classState} from "@/lib/classFeatures";
import {toast} from "sonner";
export default function HitDicePanel({attrs,refs,disabled,onChange}){
 const [id,setId]=React.useState(""),[roll,setRoll]=React.useState(""),[song,setSong]=React.useState("");
 let pools=[],short=false,error="";try{pools=hitDicePools(attrs,refs);short=classState(attrs).short;}catch(e){error=e.message;}
 if(!pools.length)return null;
 const chosen=pools.find(p=>p.id===id&&p.used<p.total)??pools.find(p=>p.used<p.total);
 const songDie=songOfRestDie(attrs,refs);
 return <section className="space-y-2 border border-gold-deep/40 p-3"><h4 className="font-heading text-gold">Dadi Vita</h4>
 <div className="flex flex-wrap gap-2">{pools.map(p=><span className="border border-border p-2 text-sm" key={p.id}>{p.name} · d{p.die} {p.total-p.used}/{p.total}</span>)}</div>
 {short&&chosen?<><label className="block text-sm">Dado<select className="w-full bg-input border border-border p-2" value={chosen.id} onChange={e=>{setId(e.target.value);setRoll("");}}>{pools.filter(p=>p.used<p.total).map(p=><option key={p.id} value={p.id}>{p.name} d{p.die}</option>)}</select></label>
 <label className="block text-sm">Risultato d{chosen.die}<input className="w-full bg-input border border-border p-2" type="number" inputMode="numeric" min="1" max={chosen.die} value={roll} onChange={e=>setRoll(e.target.value)}/></label>
 {songDie>0&&!attrs.canto_riposo_usato&&<label className="block text-sm">Canto di Riposo · d{songDie} (facoltativo)<input className="w-full bg-input border border-border p-2" type="number" inputMode="numeric" min="1" max={songDie} value={song} onChange={e=>setSong(e.target.value)}/></label>}
 <Button type="button" className="w-full" disabled={disabled||!roll} onClick={()=>{try{const result=spendHitDie(attrs,{classId:chosen.id,roll,songRoll:song},refs);onChange(result.patch);setRoll("");setSong("");toast.success("Cura: "+result.healing+" PF");}catch(e){toast.error(e.message);}}}>SPENDI DADO VITA</Button></>:<p className="text-xs text-muted-foreground">{short?"Nessun dado disponibile.":"Utilizzabili durante il riposo breve."}</p>}
 {error&&<p className="text-xs text-amber-200">{error}</p>}</section>;
}
