import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {DamageRulesPanel} from "./AdvancedClassPanel";
import {monkSurfaceLevel,monkSurfaceAvailable,monkSurfacePlan,recordMonkSurfaceMove,monkSurfacePending,settleMonkSurface,monkSurfaceFallPlan,finishMonkSurfaceFall} from "@/lib/movementRules";
import {turnState} from "@/lib/turnActions";
const field="w-full min-h-11 border border-gold-deep/40 bg-input p-2 text-base";
export default function MonkSurfacePanel({attrs,refs=[],dynamic,catalog,disabled,onChange}){
 const [v,setV]=React.useState({surface:"wall",terrain:"normal",distance:"",remaining:"",end:""}),[height,setHeight]=React.useState(""),[rolls,setRolls]=React.useState([]);
 const set=(k,val)=>setV(old=>({...old,[k]:val}));
 const apply=fn=>{try{onChange(fn());return true;}catch(e){toast.error(e.message);return false;}};
 let row,available,pending,plan,fall,error="";
 try{
  row=turnState(attrs).monkSurface;available=monkSurfaceAvailable(attrs,refs);pending=monkSurfacePending(attrs);
  if(monkSurfaceLevel(attrs,refs)<9&&!pending)return null;
  try{plan=monkSurfacePlan(attrs,v,refs);}catch(e){error=e.message;}
  if(pending&&row.position==="wall"&&height!=="")try{fall=monkSurfaceFallPlan(attrs,height,rolls);}catch{}
 }catch(e){return <p role="alert">{e.message}</p>;}
 const number=Number(height),count=height!==""&&Number.isFinite(number)&&number>0&&number<=1000?Math.min(20,Math.floor(number/3)):0;
 return <section className="space-y-2 border border-gold-deep/40 p-3" data-testid="monk-surface">
  <h4 className="font-heading text-gold">Movimento senza Armatura · Superfici</h4>
  <p className="text-xs">Durante il tuo turno puoi attraversare pareti e superfici liquide senza cadere durante il movimento. Non ottieni una velocità di scalata, di nuoto o di volo permanente.</p>
  {available?<><label className="block">Superficie<select aria-label="Superficie" className={field} value={v.surface} onChange={e=>set("surface",e.target.value)}><option value="wall">Verticale</option><option value="liquid">Liquida</option></select></label>
   <label className="block">Terreno<select aria-label="Terreno" className={field} value={v.terrain} onChange={e=>set("terrain",e.target.value)}><option value="normal">Normale</option><option value="nonmagical">Difficile non magico</option><option value="magical">Difficile magico</option></select></label>
   <div className="grid grid-cols-2 gap-2"><label className="block">Distanza percorsa (m)<input className={field} type="number" min=".01" max="1000" step="0.01" value={v.distance} onChange={e=>set("distance",e.target.value)}/></label>
   <label className="block">Movimento effettivo rimasto (m)<input className={field} type="number" min="0" max="1000" step="0.01" value={v.remaining} onChange={e=>set("remaining",e.target.value)}/></label></div>
   <label className="block">Punto di arrivo<select aria-label="Punto di arrivo" className={field} value={v.end} onChange={e=>set("end",e.target.value)}><option value="">Scegli il punto di arrivo</option><option value="support">Appoggio effettivo</option><option value="unsupported">Ancora sulla superficie senza appoggio</option></select></label>
   {plan?<p className="text-gold">Costo: {plan.cost} m · Rimangono {plan.remaining} m</p>:v.distance!==""&&v.remaining!==""&&<p role="alert" className="text-xs text-amber-200">{error}</p>}
   <Button type="button" disabled={disabled||!plan} onClick={()=>{if(apply(()=>recordMonkSurfaceMove(attrs,v,refs)))setV(old=>({...old,distance:"",remaining:String(plan.remaining),end:""}));}}>Registra percorso</Button>
  </>:<p className="text-xs text-amber-200">Non disponibile nello stato attuale del personaggio.</p>}
  {row&&<p className="text-sm">Percorso registrato in questo turno: {row.total} m · Ultimo costo {row.cost} m{row.position==="fallen"?" · Caduta risolta":row.position==="swim"?" · In acqua":""}</p>}
  {pending&&<div className="space-y-2 border p-2"><p className="text-amber-200">Prima del prossimo turno registra l’arrivo effettivo.</p><Button type="button" disabled={disabled} onClick={()=>apply(()=>settleMonkSurface(attrs,"support"))}>Appoggio raggiunto</Button>
   {row.position==="liquid"?<Button type="button" disabled={disabled} onClick={()=>apply(()=>settleMonkSurface(attrs,"swim"))}>Terminato sulla superficie: passo al nuoto</Button>:<>
    <label className="block">Altezza reale della caduta (m)<input className={field} type="number" min=".01" max="1000" step="0.01" value={height} onChange={e=>{setHeight(e.target.value);setRolls([]);}}/></label>
    {Array.from({length:count},(_,i)=><label className="block" key={i}>d6 caduta {i+1}<input className={field} type="number" min="1" max="6" value={rolls[i]??""} onChange={e=>setRolls(old=>Array.from({length:count},(_,j)=>j===i?e.target.value:old[j]??""))}/></label>)}
    {fall&&(fall.damage===0?<Button type="button" disabled={disabled} onClick={()=>apply(()=>finishMonkSurfaceFall(attrs,{height,rolls,damage:0,damagePatch:{}}))}>Registra caduta senza danno</Button>:<DamageRulesPanel key={height+":"+fall.damage} attrs={attrs} refs={refs} amount={String(fall.damage)} dynamic={dynamic} catalog={catalog} disabled={disabled} lockedFall onChange={(damagePatch,preview)=>apply(()=>finishMonkSurfaceFall(attrs,{height,rolls,damage:preview.damage,damagePatch}))}/>)}
   </>}
  </div>}
 </section>;
}
