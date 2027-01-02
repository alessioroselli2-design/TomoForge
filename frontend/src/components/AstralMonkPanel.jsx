import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {astralMonk,astralState,astralKi,astralDC,astralDie,activateAstral,astralArms,astralFace,astralBody,astralAwakened} from "@/lib/astralMonk";
import {turnState} from "@/lib/turnActions";
import {RangerSaveFields} from "./RangerHitPicker";
const field="w-full min-h-11 border border-gold-deep/40 bg-input p-2 text-base";
const emptyTarget={name:"",distance:"",visible:false,d1:"",d2:"",modifier:"",mode:"normal"};
const options=[["arms","Braccia",1,3],["face","Volto",1,6],["both","Braccia e volto",2,6],["awakened","Sé Astrale Risvegliato",5,17]];
export default function AstralMonkPanel({attrs,refs=[],dynamic,disabled,onChange}){
 const c=astralMonk(attrs,refs),[kind,setKind]=React.useState("arms"),[targets,setTargets]=React.useState([]),[rolls,setRolls]=React.useState([]);
 if(!c)return null;
 let s,k;try{s=astralState(attrs);k=astralKi(attrs,refs);}catch(e){return <p role="alert">{e.message}</p>;}
 const die=astralDie(attrs,refs),dc=astralDC(attrs,refs,dynamic),round=turnState(attrs).round,arms=astralArms(attrs,refs),face=astralFace(attrs,refs),body=astralBody(attrs,refs),awake=astralAwakened(attrs,refs),selected=options.find(r=>r[0]===kind);
 const set=(i,p)=>setTargets(old=>old.map((r,j)=>i===j?{...r,...p}:r));
 const failed=targets.some(t=>t.d1!==""&&t.modifier!==""&&(t.mode==="normal"||t.d2!=="")&&((t.mode==="advantage"?Math.max(Number(t.d1),Number(t.d2)):t.mode==="disadvantage"?Math.min(Number(t.d1),Number(t.d2)):Number(t.d1))+Number(t.modifier)<dc));
 const apply=()=>{try{onChange(activateAstral(attrs,{kind,targets,rolls:failed?rolls:[]},refs,dynamic));setTargets([]);setRolls([]);}catch(e){toast.error(e.message);}};
 return <section className="space-y-2 border border-gold-deep/40 p-3" data-testid="astral-monk-panel"><h3 className="font-heading text-gold">Via del Sé Astrale</h3><p>Ki {k?.pool.available??0}/{k?.pool.total??0} · CD {dc??"—"} · dado d{die}</p>
 {arms&&<p className="text-gold">Braccia astrali: {s.arms-round} round · colpi senz’armi da forza, Saggezza facoltativa, portata +1,5 m nel proprio turno. Saggezza al posto di Forza nelle prove e TS.</p>}
 {face&&<p className="text-gold">Volto: {s.face-round} round · vista nell’oscurità anche magica entro 36 m; vantaggio Intuizione e Intimidire; voce selettiva a 18 m o amplificata a 180 m.</p>}
 {body&&<p className="text-gold">Corpo: Deviare Energia nel pannello Danni; Braccia Potenziate negli attacchi, una volta per turno.</p>}
 {awake&&<p className="text-gold">Sé Astrale Risvegliato: +2 CA; tre colpi astrali nell’azione Attaccare.</p>}
 <label className="block">Evocazione<select className={field} value={kind} onChange={e=>{setKind(e.target.value);setTargets([]);setRolls([]);}}>{options.filter(r=>c.level>=r[3]).map(([id,label,cost])=><option key={id} value={id}>{label} · {cost} Ki</option>)}</select></label>
 {kind!=="face"&&<div className="space-y-1"><p>Evocazione: ogni creatura scelta visibile entro 3 m effettua TS DES CD {dc}; in caso di fallimento, 2d{die} forza.</p>{targets.map((r,i)=><fieldset key={i} className="border p-2 space-y-1"><legend>Creatura {i+1}</legend><label className="block">Nome<input className={field} maxLength="100" value={r.name} onChange={e=>set(i,{name:e.target.value})}/></label><label className="block">Distanza (m)<input className={field} type="number" min="0" max="3" value={r.distance} onChange={e=>set(i,{distance:e.target.value})}/></label><label><input type="checkbox" checked={r.visible} onChange={e=>set(i,{visible:e.target.checked})}/> Visibile</label><RangerSaveFields value={r} onChange={x=>set(i,x)}/><Button type="button" variant="outline" onClick={()=>setTargets(old=>old.filter((_,j)=>j!==i))}>Rimuovi creatura</Button></fieldset>)}<Button type="button" variant="outline" disabled={disabled||targets.length>=40} onClick={()=>setTargets(old=>[...old,{...emptyTarget}])}>Aggiungi creatura</Button>{failed&&[0,1].map(i=><label key={i} className="block">d{die} forza {i+1}<input type="number" className={field} min="1" max={die} value={rolls[i]??""} onChange={e=>setRolls(old=>Array.from({length:2},(_,j)=>j===i?e.target.value:old[j]??""))}/></label>)}</div>}
 <Button type="button" disabled={disabled||!selected||k?.pool.available<selected[2]} onClick={apply}>Evoca · azione bonus</Button>
 {s.last?.targets?.map(r=><p key={r.name}>{r.name} · TS {r.total}/{r.dc} · {r.damage} danni forza</p>)}
 </section>;
}
