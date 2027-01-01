import React from "react";
import {applyMovementRestriction} from "@/lib/classMovementSpeed";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {scoutRogue,scoutState,scoutFirstRound,scoutAmbush,scoutEffectiveSpeed,scoutSkirmisherMaximum,scoutMovementModes,scoutSkirmisher,beginScoutCombat} from "@/lib/scoutRogue";
import {actionBlock} from "@/lib/turnActions";
const field="w-full bg-input border p-2 min-h-11";
const blank={target:"",distance:"",enemyEndedTurn:false,moved:"",terrain:"normal"};
export default function ScoutRoguePanel({attrs,refs,dynamic,catalog,disabled,onChange}){
 const [form,setForm]=React.useState(blank);
 const [modeBase,setModeBase]=React.useState({climb:"",swim:""});
 const c=scoutRogue(attrs,refs);if(!c)return null;
 let state,ambush,first,speed,maximum,modes;try{state=scoutState(attrs);ambush=scoutAmbush(attrs,refs);first=scoutFirstRound(attrs,refs);speed=scoutEffectiveSpeed(attrs,refs,dynamic,catalog);maximum=scoutSkirmisherMaximum(attrs,form.terrain,refs,dynamic,catalog);modes=scoutMovementModes(attrs,refs,dynamic,catalog);}catch(e){return <p role="alert">{e.message}</p>;}
 const set=(k,v)=>setForm(old=>({...old,[k]:v}));
 const apply=fn=>{try{onChange(fn());setForm(blank);}catch(e){toast.error(e.message);}};
 return <section className="space-y-2 border border-gold-deep/35 p-2 text-sm" data-testid="scout-rogue">
 <h3 className="font-heading text-gold">Esploratore (Ladro)</h3>
 <p>Survivalista: competenza e raddoppio del bonus in Natura e Sopravvivenza, automatici senza usare le scelte di Maestria.</p>
 <details><summary>Schermagliatore · reazione</summary>
 <p>Movimento massimo {maximum===null?"non calcolabile: registra la velocità":maximum+" m"} senza provocare attacchi di opportunità.</p>
 <label className="block">Nemico<input className={field} maxLength="100" value={form.target} onChange={e=>set("target",e.target.value)}/></label>
 <label className="block">Distanza al termine del suo turno (m)<input type="number" className={field} value={form.distance} min="0" max="1.5" step="0.5" onChange={e=>set("distance",e.target.value)}/></label>
 <label><input type="checkbox" checked={form.enemyEndedTurn} onChange={e=>set("enemyEndedTurn",e.target.checked)}/> Il nemico ha appena terminato il turno</label>
 <label className="block">Terreno<select className={field} value={form.terrain} onChange={e=>set("terrain",e.target.value)}><option value="normal">Normale</option><option value="nonmagical">Difficile non magico</option><option value="magical">Difficile magico</option></select></label>
 <label className="block">Distanza effettiva percorsa (m)<input className={field} type="number" min="0" step="0.5" max={maximum??0} value={form.moved} onChange={e=>set("moved",e.target.value)}/></label>
 <Button type="button" disabled={disabled||Boolean(actionBlock(attrs,"reaction"))||!form.enemyEndedTurn||!form.target.trim()||form.distance===""||Number(form.distance)<0||Number(form.distance)>1.5||form.moved===""||maximum===null||Number(form.moved)<0||Number(form.moved)>maximum} onClick={()=>apply(()=>scoutSkirmisher(attrs,form,refs,dynamic,catalog))}>REGISTRA SCHERMAGLIATORE</Button>
 {state.lastSkirmisher&&<p>{state.lastSkirmisher.target} · {state.lastSkirmisher.moved} m percorsi senza attacchi di opportunità.</p>}</details>
 {c.level>=9&&<details><summary>Mobilità Superiore · +3 m</summary><p>Velocità sul terreno: {speed===null?"non calcolabile":speed+" m"}.</p><p>Il bonus si aggiunge anche a una velocità di scalare o nuotare già posseduta.</p>{[["climb","Scalare"],["swim","Nuotare"]].map(([key,label])=>modes[key]!==null?<p key={key} className="text-gold">{label}: {modes[key]} m</p>:<label key={key} className="block">{label} · velocità base già posseduta prima dei bonus e dell’indebolimento (m)<input type="number" min="0" max="1000" className={field} value={modeBase[key]} onChange={e=>setModeBase(v=>({...v,[key]:e.target.value}))}/>{modeBase[key]!==""&&Number(modeBase[key])>0&&Number(modeBase[key])<=1000&&<span className="text-gold">Effettiva: {applyMovementRestriction(attrs,Number(modeBase[key])+3,refs)??"non verificabile"} m</span>}</label>)}</details>}
 {c.level>=13&&<div className="space-y-2"><p>Maestro di Imboscate: vantaggio all’iniziativa. La prima creatura colpita nel primo round concede vantaggio a tutti gli attacchi contro di essa fino all’inizio del tuo prossimo turno.</p>{first?<p className="text-gold">Primo round attivo.</p>:<Button type="button" disabled={disabled} onClick={()=>apply(()=>beginScoutCombat(attrs,refs))}>REGISTRA INIZIO COMBATTIMENTO</Button>}{ambush&&<p className="text-gold">Vantaggio per tutti contro {ambush.target} fino all’inizio del tuo prossimo turno.</p>}</div>}
 {c.level>=17&&<p>Colpo Improvviso: dopo l’azione Attaccare, un attacco come azione bonus. Può beneficiare di un secondo Attacco Furtivo contro una creatura distinta.</p>}
 </section>;
}
