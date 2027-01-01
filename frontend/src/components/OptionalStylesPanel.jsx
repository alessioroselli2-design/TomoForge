import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {hasFightingStyle} from "@/lib/fightingStyles";
import {interceptionAvailable,recordInterception,unarmedGrappleOptions,recordUnarmedGrappleDamage,blindFightingSees} from "@/lib/optionalCombatStyles";
import {turnState} from "@/lib/turnActions";
const field="w-full bg-input border p-2 min-h-11";
export function BlindFightingInputs({attrs,refs,value={},onChange}){
 if(!hasFightingStyle(attrs,"blind-fighting",refs))return null;
 const update=(k,v)=>onChange({...value,[k]:v});
 let seen=false;try{seen=blindFightingSees(attrs,value,refs);}catch{}
 return <div data-testid="blind-fighting" className="space-y-1 border border-border p-2"><strong>Combattere alla Cieca · 3 m</strong><label className="block">Distanza del bersaglio (metri)<input type="number" min="0" step="any" className={field} value={value.blindDistance??""} onChange={e=>update("blindDistance",e.target.value)}/></label>
 <label className="block"><input type="checkbox" checked={Boolean(value.blindHidden)} onChange={e=>update("blindHidden",e.target.checked)}/> Creatura nascosta a me</label>
 <label className="block"><input type="checkbox" checked={Boolean(value.blindCover)} onChange={e=>update("blindCover",e.target.checked)}/> Bersaglio dietro copertura totale</label>
 {seen&&<p className="text-gold">Il bersaglio è percepito entro la vista cieca: nessuno svantaggio dovuto alla sola invisibilità.</p>}
 </div>;
}
export default function OptionalStylesPanel({attrs,refs,catalog,dynamic,disabled,onChange}){
 const empty={target:"",distance:"",damage:"",die:"",other:false,attackerVisible:false,hit:false};
 const [interception,setInterception]=React.useState(empty),[grapple,setGrapple]=React.useState({target:"",die:""});
 let inter=false,options=[],lastI=null,lastG=null;
 try{const t=turnState(attrs);lastI=t.lastInterception;lastG=t.lastUnarmedGrapple;inter=interceptionAvailable(attrs,catalog,dynamic,refs);options=unarmedGrappleOptions(attrs,refs);}catch{}
 const interceptionStyle=hasFightingStyle(attrs,"interception",refs),unarmedStyle=hasFightingStyle(attrs,"unarmed-fighting",refs);
 if(!interceptionStyle&&!unarmedStyle)return null;
 const apply=fn=>{try{onChange(fn());}catch(e){toast.error(e.message);}};
 return <div data-testid="optional-combat-styles" className="space-y-2 border border-gold-deep/30 p-2">
 {interceptionStyle&&<details className="space-y-1"><summary className="text-gold">Intercettazione · reazione</summary>
 {lastI?<p role="status">{lastI.target} · {lastI.damage} − {lastI.reduced} = {lastI.remaining} danni</p>:!inter?<p>Serve la reazione disponibile e uno scudo o un’arma impugnata.</p>:<>
 <label className="block">Creatura colpita<input className={field} maxLength="100" value={interception.target} onChange={e=>setInterception(v=>({...v,target:e.target.value}))}/></label>
 <label className="block">Distanza della creatura (m)<input className={field} type="number" min="0" step="any" value={interception.distance} onChange={e=>setInterception(v=>({...v,distance:e.target.value}))}/></label>
 <label className="block"><input type="checkbox" checked={interception.other} onChange={e=>setInterception(v=>({...v,other:e.target.checked}))}/> È un’altra creatura</label><label className="block"><input type="checkbox" checked={interception.attackerVisible} onChange={e=>setInterception(v=>({...v,attackerVisible:e.target.checked}))}/> Vedo l’aggressore</label><label className="block"><input type="checkbox" checked={interception.hit} onChange={e=>setInterception(v=>({...v,hit:e.target.checked}))}/> L’attacco ha colpito</label>
 <label className="block">Danni del colpo<input className={field} type="number" min="0" max="9999" value={interception.damage} onChange={e=>setInterception(v=>({...v,damage:e.target.value}))}/></label><label className="block">Risultato d10<input className={field} type="number" min="1" max="10" value={interception.die} onChange={e=>setInterception(v=>({...v,die:e.target.value}))}/></label>
 <Button type="button" className="w-full" disabled={disabled||!interception.other||!interception.attackerVisible||!interception.hit||!interception.target.trim()||interception.distance===""||interception.damage===""||!interception.die} onClick={()=>apply(()=>{const patch=recordInterception(attrs,catalog,dynamic,interception,refs);setInterception(empty);return patch;})}>INTERCETTA · REAZIONE</Button>
 </>}</details>}
 {unarmedStyle&&<details className="space-y-1"><summary className="text-gold">Combattere Disarmato · danni</summary><p className="text-xs">Colpi senz’armi: d6, o d8 quando non impugni armi né scudo.</p>
 {lastG?<p role="status">{lastG.target} · {lastG.damage} contundenti</p>:options.length?<>
 <label className="block">Creatura afferrata<select className={field} value={grapple.target} onChange={e=>setGrapple(v=>({...v,target:e.target.value}))}><option value="">Scegli creatura</option>{options.map(name=><option key={name}>{name}</option>)}</select></label>
 <label className="block">Risultato d4<input className={field} type="number" min="1" max="4" value={grapple.die} onChange={e=>setGrapple(v=>({...v,die:e.target.value}))}/></label>
 <Button type="button" className="w-full" disabled={disabled||!grapple.target||!grapple.die} onClick={()=>apply(()=>{const patch=recordUnarmedGrappleDamage(attrs,grapple,refs);setGrapple({target:"",die:""});return patch;})}>DANNI ALLA PRESA · INIZIO TURNO</Button>
 </>:<p>Il danno alla presa è disponibile all’inizio del turno, su una creatura afferrata da te.</p>}</details>}
 </div>;
}
