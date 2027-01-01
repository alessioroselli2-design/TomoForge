import {giftEverLiving} from "@/lib/warlockInvocationFeatures";
import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {mercyMonk,mercyKi,mercyDie,mercyCures,mercyHeal,mercyResurrect} from "@/lib/mercyMonk";
import {turnState} from "@/lib/turnActions";
const field="w-full min-h-11 border border-gold-deep/40 bg-input p-2 text-base";
export default function MercyMonkPanel({attrs,refs=[],dynamic,disabled,onChange}){
 const c=mercyMonk(attrs,refs),[mode,setMode]=React.useState("action"),[self,setSelf]=React.useState(true),[name,setName]=React.useState(""),[distance,setDistance]=React.useState(""),[touched,setTouched]=React.useState(false),[rolls,setRolls]=React.useState({}),[cure,setCure]=React.useState(""),[hours,setHours]=React.useState(""),[dead,setDead]=React.useState(false);
 if(!c)return null;
 const ki=mercyKi(attrs,refs),die=mode==="resurrection"?10:mercyDie(attrs,refs),res=mode==="resurrection",count=res?4:1;
 const flurry=turnState(attrs).bonusAttack?.key==="flurry",last=attrs.misericordia_ultimo;
 const apply=()=>{try{const input={mode,target:res||!self?"other":"self",name,distance,touched,roll:rolls[0],rolls:Array.from({length:count},(_,i)=>rolls[i]),cure,hours,dead};onChange(res?mercyResurrect(attrs,input,refs,dynamic):mercyHeal(attrs,input,refs,dynamic));setRolls({});}catch(e){toast.error(e.message);}};
 return <section className="space-y-2 border border-gold-deep/40 p-3" data-testid="mercy-monk-panel"><h3 className="font-heading text-gold">Via della Misericordia</h3><p>Ki {ki?.pool.available??0}/{ki?.pool.total??0} · Arti Marziali d{mercyDie(attrs,refs)}. Competenze: Intuizione, Medicina e Borsa da Erborista.</p><p>Mano del Dolore è disponibile direttamente in Combatti dopo un colpo senz’armi riuscito.</p>
 <label className="block">Privilegio<select className={field} value={mode} onChange={e=>{setMode(e.target.value);setRolls({});setCure("");}}><option value="action">Mano Guaritrice · azione, 1 Ki</option>{flurry&&<option value="flurry">Mano Guaritrice · sostituisci un colpo della Raffica già attivata</option>}{c.level>=17&&<option value="resurrection">Mano della Misericordia Suprema · 5 Ki, 1/riposo lungo</option>}</select></label>
 {!res&&<label><input type="checkbox" checked={self} onChange={e=>setSelf(e.target.checked)}/> Cura te stesso</label>}
 {(res||!self)&&<><label className="block">Creatura<input value={name} onChange={e=>setName(e.target.value)} className={field}/></label><label className="block">Distanza (m)<input type="number" value={distance} onChange={e=>setDistance(e.target.value)} className={field}/></label><label><input type="checkbox" checked={touched} onChange={e=>setTouched(e.target.checked)}/> Creatura effettivamente toccata</label></>}
 {res&&<><label><input type="checkbox" checked={dead} onChange={e=>setDead(e.target.checked)}/> Creatura morta</label><label className="block">Ore trascorse dalla morte<input type="number" min="0" max="24" value={hours} onChange={e=>setHours(e.target.value)} className={field}/></label></>}
 {!res&&self&&giftEverLiving(attrs,refs)?<p className="text-gold">Dono degli Imperituri: dado di cura massimizzato.</p>:Array.from({length:count},(_,i)=><label className="block" key={i}>d{die} cura {i+1}<input type="number" min="1" max={die} value={rolls[i]??""} onChange={e=>setRolls(v=>({...v,[i]:e.target.value}))} className={field}/></label>)}
 {!res&&c.level>=6&&<label className="block">Rimuovi una condizione<select className={field} value={cure} onChange={e=>setCure(e.target.value)}><option value="">Nessuna</option>{mercyCures.map(k=><option key={k}>{k}</option>)}</select></label>}
 <Button type="button" disabled={disabled||mode==="flurry"&&!flurry} onClick={apply}>{res?"Rianima":"Guarisci"}</Button>{last&&<p>{last.name} · {last.heal} PF{last.cure?" · rimossa "+last.cure:""}</p>}
 </section>;
}
