import React from "react";
import {Button} from "@/components/ui/button";
import {deathWardProfile,selfWard,receiveDeathWard} from "@/lib/deathWard";
import {deathRulesSupported} from "@/lib/deathSaves";
import {instantDeathEvent} from "@/lib/characterPlay";
import {activeEffects} from "@/lib/characterLivingCards";
import {toast} from "sonner";
const field="w-full min-h-11 bg-input border border-border px-2";
export default function DeathWardPanel({attrs,refs,catalog,dynamic,disabled,onChange}){
 const ward=selfWard(attrs),[confirm,setConfirm]=React.useState(false),[caster,setCaster]=React.useState(""),[rounds,setRounds]=React.useState("4800"),[extended,setExtended]=React.useState(false);
 const supported=deathRulesSupported(attrs,refs),available=supported&&[...(catalog?.baseSpells??[]),...(catalog?.subclassSpells??[])].some(c=>deathWardProfile(c,catalog));
 if(!supported)return null;
 const apply=fn=>{try{activeEffects(attrs);const patch=fn();activeEffects({...attrs,...patch});onChange(patch);return true;}catch(e){toast.error(e.message);return false;}};
 return <details className="space-y-2 border border-gold-deep/40 p-2 text-sm"><summary className="cursor-pointer font-heading text-gold">{ward?"Interdizione alla morte · attiva su di te":"Morte istantanea e protezioni"}</summary>
 {ward&&<p>{ward.remaining_rounds} round rimanenti. Al primo danno che ti porterebbe a 0 PF, resta 1 PF e la protezione termina (salvo altro privilegio applicato prima). In Forma Selvatica verifica al tavolo la trasformazione. Il riposo breve sottrae almeno 1 ora, quello lungo 8; termina l’effetto se al tavolo è trascorso più tempo.</p>}
 {confirm?<div className="space-y-2"><p>Confermi un effetto realmente subito che causa morte istantanea senza infliggere danni? {ward?"Interdizione alla morte annullerà l’effetto.":"Il personaggio morirà, senza effettuare tiri salvezza contro morte."}</p><Button type="button" disabled={disabled} onClick={()=>{if(apply(()=>instantDeathEvent(attrs,refs,dynamic).patch))setConfirm(false);}}>{ward?"ANNULLA L’EFFETTO MORTALE":"CONFERMA MORTE ISTANTANEA"}</Button><Button type="button" variant="outline" onClick={()=>setConfirm(false)}>INDIETRO</Button></div>:<Button type="button" variant="outline" disabled={disabled||attrs.tiri_salvezza_morte?.status==="dead"} onClick={()=>setConfirm(true)}>REGISTRA MORTE ISTANTANEA SENZA DANNI</Button>}
 {available&&<details><summary className="cursor-pointer text-gold">Registra protezione ricevuta da un altro incantatore</summary><div className="space-y-2 mt-2"><label className="block">Incantatore<input className={field} value={caster} maxLength={80} onChange={e=>setCaster(e.target.value)}/></label><label className="block"><input type="checkbox" checked={extended} onChange={e=>{setExtended(e.target.checked);setRounds(e.target.checked?"9600":"4800");}}/> Durata estesa realmente applicata</label><label className="block">Round rimanenti (600 = 1 ora)<input type="number" className={field} min="1" max={extended?9600:4800} value={rounds} onChange={e=>setRounds(e.target.value)}/></label><Button type="button" variant="outline" disabled={disabled||!caster.trim()||attrs.tiri_salvezza_morte?.status==="dead"} onClick={()=>{if(apply(()=>receiveDeathWard(attrs,catalog,{id:globalThis.crypto?.randomUUID?.()||Date.now()+"-ward",rounds,caster,extended})))setCaster("");}}>REGISTRA PROTEZIONE RICEVUTA</Button><p className="text-xs">Solo dopo un lancio effettivo sul tuo personaggio. Non consuma i tuoi slot.</p></div></details>}
 </details>;
}
