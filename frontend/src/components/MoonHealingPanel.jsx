import {giftEverLiving} from "@/lib/warlockInvocationFeatures";
import React from "react";
import {api} from "@/lib/api";
import {Button} from "@/components/ui/button";
import {activeWildForm,moonContext,validMoonHealing} from "@/lib/wildShapeRules";
import {moonHealingPlan,moonCombatHeal} from "@/lib/moonWildShape";
const field="w-full min-h-11 bg-input border border-border p-2";
export default function MoonHealingPanel({attrs,refs,context,disabled,apply}){
 const wild=activeWildForm(attrs),eligible=moonContext(context)&&Boolean(wild),needsSource=eligible&&!validMoonHealing(wild?.moonHealing);
 const [catalog,setCatalog]=React.useState(null),[error,setError]=React.useState(""),[retry,setRetry]=React.useState(0),[slot,setSlot]=React.useState(""),[dice,setDice]=React.useState({});
 React.useEffect(()=>{
  if(!needsSource)return;
  const controller=new AbortController();let alive=true;
  api.get("/library/wild-shape-options",{params:{edition:"2014"},signal:controller.signal,timeout:20000}).then(({data})=>{if(alive){setCatalog(data);setError("");}}).catch(()=>{if(alive)setError("Fonte della cura non raggiungibile.");});
  return()=>{alive=false;controller.abort();};
 },[needsSource,retry]);
 if(!eligible)return null;
 const plan=moonHealingPlan(attrs,refs,catalog);
 if(!plan)return <p className="text-xs text-muted-foreground">{error||"Cura in forma: verifica della fonte del manuale."}{error&&<button type="button" className="underline ml-2" onClick={()=>setRetry(n=>n+1)}>Riprova</button>}</p>;
 const maximized=giftEverLiving(attrs,refs),picked=plan.slots.find(r=>String(r.i)===slot),rolls=picked?Array.from({length:picked.level},(_,i)=>maximized?8:dice[i]??""):[],valid=rolls.length>0&&rolls.every(v=>Number.isInteger(Number(v))&&Number(v)>=1&&Number(v)<=8);
 return <details className="space-y-2 border border-gold-deep/40 p-2 text-sm"><summary className="text-gold cursor-pointer">Forma Selvatica da Combattimento · cura</summary><p>Cura la forma attuale usando uno slot e un’azione bonus, senza lanciare incantesimi.</p>
 <label className="block">Slot da spendere<select aria-label="Slot cura forma selvatica" className={field} value={slot} onChange={e=>{setSlot(e.target.value);setDice({});}}><option value="">Scegli slot</option>{plan.slots.map(r=><option key={r.i} value={r.i}>Livello {r.level} · {r.origin==="tf:pact"?"Patto":r.origin==="tf:sorcery"?"creato":"ordinario"} · {r.total-r.used} disponibili</option>)}</select></label>
 {maximized?<p className="text-gold">Dono degli Imperituri: d8 di cura massimizzati.</p>:rolls.map((v,i)=><label className="block" key={i}>d8 · {i+1}<input type="number" inputMode="numeric" min="1" max="8" className={field} value={v} onChange={e=>setDice(old=>({...old,[i]:e.target.value}))}/></label>)}
 {valid&&<p className="text-gold">Recupero: {Math.min(plan.max-plan.current,rolls.reduce((n,v)=>n+Number(v),0))} PF della forma</p>}{plan.blocked&&<p className="text-xs">{plan.blocked}</p>}
 <Button type="button" disabled={disabled||!picked||!valid||Boolean(plan.blocked)||plan.current>=plan.max} onClick={()=>{if(apply(a=>moonCombatHeal(a,{slot,dice:rolls,catalog},refs).patch)){setSlot("");setDice({});}}}>CURA LA FORMA</Button>
 </details>;
}
