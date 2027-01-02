import CosmicOmenSavingSpellInputs from "@/components/CosmicOmenSavingSpellInputs";
import GrimHarvestInputs from "@/components/GrimHarvestInputs";
import {grimHarvestPlan} from "@/lib/necromancyRules";
import React from "react";
import {Button} from "@/components/ui/button";
import {periodicEffectPlan,periodicDicePlan,resolvePeriodicDamage,movePeriodicSpell,periodicOmenSavePlan,resolvePeriodicOmenSave} from "@/lib/periodicSpells";
import {powerSurgeInfo} from "@/lib/warMagic";
import {turnState} from "@/lib/turnActions";
const field="w-full min-h-11 bg-input border border-border px-3 py-2 text-base";
const labels={start:"La creatura inizia il turno nell'area",enter:"La creatura entra nell'area per la prima volta in questo turno",end:"La creatura termina il turno entro 1,5 m dalla sfera",ram:"Urti la creatura con la sfera (azione bonus)"};
const blank={trigger:"",target:"",ownTurn:false,turnOwner:"",distance:"",damageOutcome:"",damageRolls:{},flamesRerolls:{},shapechanger:false,powerSurge:false};
export default function PeriodicSpellPanel({attrs,effect,catalog,refs,disabled,onChange}){
 const [form,setForm]=React.useState(blank),[movement,setMovement]=React.useState(""),[notice,setNotice]=React.useState(""),[moveError,setMoveError]=React.useState("");
 const plan=periodicEffectPlan(attrs,effect.id,catalog);if(!plan)return null;
 const profile=plan.profile,input={...form,damageOutcome:profile.mode==="direct"?"damage":form.damageOutcome};
 const omenPlan=periodicOmenSavePlan(attrs,plan,form.target,refs);let omenPreview=null,omenError="";
 try{if(form.cosmicOmenSave)omenPreview=resolvePeriodicOmenSave(attrs,plan,input,refs);}catch(e){omenError=e.message;}
 const damageOutcome=omenPreview?.outcome??input.damageOutcome;
 const dice=periodicDicePlan(attrs,plan,{...input,damageOutcome,sourceRefs:refs});
 const set=(k,v)=>setForm(old=>({...old,[k]:v}));
 const surge=powerSurgeInfo(attrs,refs);
 const harvestPlan=grimHarvestPlan(attrs,plan.card,plan.provenance.slotLevel,{catalog,sourceRefs:refs});
 let preview=null,error="",records=[];
 try{records=(turnState(attrs).periodicDamage??[]).filter(r=>r.effect===effect.id);if(form.trigger&&form.target&&damageOutcome)preview=resolvePeriodicDamage(attrs,effect.id,input,catalog,refs);}catch(e){if(form.trigger&&form.target)error=e.message;}
 const setTrigger=v=>setForm(old=>({...old,trigger:v,ownTurn:false,turnOwner:"",distance:"",powerSurge:false,harvest:null,cosmicOmenSave:null,damageOutcome:"",damageRolls:{},flamesRerolls:{}}));
 return <details className="space-y-2 border border-gold-deep/40 p-3 mt-2 text-sm"><summary className="cursor-pointer font-heading text-gold">Danni persistenti · slot {plan.provenance.slotLevel} · {dice?.baseCount}d{dice?.sides} {plan.provenance.damageType}</summary>
 <p className="text-xs">Registra quando accade l'evento reale, senza rilanciare l'incantesimo né spendere un altro slot. Creare o spostare l'area sopra una creatura non provoca automaticamente danno.</p>
 {profile.designations&&plan.provenance.exempt.length>0&&<p className="text-xs">Creature escluse: {plan.provenance.exempt.join(" · ")}</p>}
 {profile.move&&<div className="space-y-1 border border-border p-2"><label className="block">Sposta l'area (metri, massimo {profile.move.meters})<input type="number" step="0.5" min="0" max={profile.move.meters} className={field} value={movement} onChange={e=>{setMovement(e.target.value);setMoveError("");}}/></label><Button type="button" className="w-full" variant="outline" disabled={disabled||!movement} onClick={()=>{try{onChange(movePeriodicSpell(attrs,effect.id,movement,catalog));setNotice("Spostamento registrato.");setMovement("");setMoveError("");}catch(e){setMoveError(e.message);}}}>SPOSTA ({profile.move.action==="bonus"?"AZIONE BONUS":"AZIONE"})</Button>{moveError&&<p className="text-amber-200">{moveError}</p>}</div>}
 <label className="block">Evento reale<select className={field} value={form.trigger} onChange={e=>setTrigger(e.target.value)}><option value="">Scegli evento</option>{profile.triggers.map(v=><option key={v} value={v}>{labels[v]}</option>)}</select></label>
 {form.trigger&&<>
 <label className="block">Creatura soggetta al danno<input className={field} value={form.target} maxLength={100} onChange={e=>setForm(old=>({...old,target:e.target.value,harvest:null,cosmicOmenSave:null,damageOutcome:"",damageRolls:{},flamesRerolls:{}}))}/></label>
 {form.trigger!=="ram"&&<label className="flex items-center gap-2"><input type="checkbox" checked={form.ownTurn} onChange={e=>setForm(old=>({...old,ownTurn:e.target.checked,turnOwner:""}))}/> L'evento avviene nel tuo turno</label>}
 {form.trigger==="enter"&&!form.ownTurn&&<label className="block">Creatura nel cui turno è avvenuto l'ingresso<input className={field} maxLength={100} value={form.turnOwner} onChange={e=>set("turnOwner",e.target.value)}/></label>}
 {form.trigger==="ram"&&<label className="block">Metri percorsi dalla sfera<input className={field} type="number" min="0" max={profile.move?.meters} step="0.5" value={form.distance} onChange={e=>set("distance",e.target.value)}/></label>}
 {profile.shapechanger&&<label className="flex items-center gap-2"><input type="checkbox" checked={form.shapechanger} onChange={e=>set("shapechanger",e.target.checked)}/> La creatura è un mutaforma (TS con svantaggio; sul fallimento torna alla forma originale)</label>}
 <CosmicOmenSavingSpellInputs plan={omenPlan} value={form.cosmicOmenSave} onChange={v=>setForm(old=>({...old,cosmicOmenSave:v,target:v?.name??old.target,damageOutcome:"",damageRolls:{},flamesRerolls:{},harvest:null}))} preview={omenPreview} error={omenError} disabled={disabled}/>
 {profile.mode==="save"&&!form.cosmicOmenSave&&<label className="block">Esito del tiro salvezza ({profile.save}{plan.provenance.dc?" · CD "+plan.provenance.dc:""})<select className={field} value={form.damageOutcome} onChange={e=>setForm(old=>({...old,damageOutcome:e.target.value,damageRolls:{},flamesRerolls:{},harvest:null}))}><option value="">Esito al tavolo</option><option value="failure">Fallito</option><option value="success">Riuscito (metà danni)</option></select></label>}
 {dice?.radiantSoul!=null&&!plan.provenance.radiantSoulUsed&&<label className="block"><input type="checkbox" checked={form.radiantSoul===true} onChange={e=>set("radiantSoul",e.target.checked)}/> Anima Radiosa · modificatore Carisma ({dice.radiantSoul}) una volta per questo incantesimo</label>}
 {dice?.elementalAdept&&<label className="block">Adepto Elementale · difesa del bersaglio<select className={field} value={form.elementalTargetDefense??""} onChange={e=>setForm(old=>({...old,elementalTargetDefense:e.target.value}))}><option value="">Non specificata</option><option value="normal">Nessuna</option><option value="resistant">Resistenza ignorata</option><option value="immune">Immunità</option><option value="vulnerable">Vulnerabilità</option></select></label>}
 {damageOutcome&&dice?.count>0&&<div className="grid grid-cols-2 sm:grid-cols-3 gap-2">{Array.from({length:dice.count},(_,i)=><div key={i}><label className="block text-xs">d{dice.sides} · {i+1}<input type="number" inputMode="numeric" min="1" max={dice.sides} className={field} value={form.damageRolls[i]??""} onChange={e=>setForm(old=>({...old,damageRolls:{...old.damageRolls,[i]:e.target.value},flamesRerolls:{...old.flamesRerolls,[i]:""}}))}/></label>{dice.flamesReroll&&Number(form.damageRolls[i])===1&&<label className="block text-xs">Fiamme di Flegesto · nuovo d{dice.sides}<input type="number" min="1" max={dice.sides} className={field} value={form.flamesRerolls?.[i]??""} onChange={e=>setForm(old=>({...old,flamesRerolls:{...old.flamesRerolls,[i]:e.target.value}}))}/></label>}</div>)}</div>}
 {surge&&plan.provenance.caster==="wizard"&&surge.available>0&&<label className="flex gap-2 text-sm"><input type="checkbox" checked={form.powerSurge} onChange={e=>set("powerSurge",e.target.checked)}/> Impulso di Potere (+{surge.damage} danni da forza dopo un danno effettivo)</label>}
 {harvestPlan&&form.target&&damageOutcome&&<GrimHarvestInputs plan={harvestPlan} value={form.harvest} onChange={v=>set("harvest",v)} disabled={disabled} lockedTarget={form.target}/>}
 {preview&&<p className="text-gold">{preview.target}: {preview.total} danni ({preview.type}){preview.shapechanger&&preview.outcome==="failure"?" · torna alla forma originale":""}.</p>}
 {error&&<p className="text-xs text-amber-200">{error}</p>}
 <Button type="button" disabled={disabled||!preview} className="w-full" onClick={()=>{onChange(preview.patch);setNotice(preview.target+": "+preview.total+" danni "+preview.type+".");setForm(blank);}}>REGISTRA DANNO DELL’EFFETTO</Button>
 </>}
 {notice&&<p role="status">{notice}</p>}
 {records.length>0&&<div className="text-xs text-gold">{records.slice(-5).map((r,i)=><p key={i}>{r.target} · {r.total} danni {r.type}</p>)}</div>}
 </details>;
}
