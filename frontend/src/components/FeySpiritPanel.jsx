import {turnState} from "@/lib/turnActions";
import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {feySpirits,spiritAttack,spiritDodge,spiritStep,spiritVitals,spiritCharmDamage} from "@/lib/tashaRanger";
import {RangerSaveFields} from "./RangerHitPicker";
const field="w-full bg-obsidian border border-border rounded p-2 text-sm";
function Spirit({attrs,row,disabled,onChange}){
 const [v,setV]=React.useState({commanded:true}),[kind,setKind]=React.useState("attack");
 const s=row.fey_summon,set=(k,x)=>setV(old=>({...old,[k]:x}));
 const mode=v.mode??"normal",effective=s.advantage&&s.round===turnState(attrs).round?(mode==="disadvantage"?"normal":"advantage"):mode,critical=(effective==="advantage"?Math.max(Number(v.d1),Number(v.d2)):effective==="disadvantage"?Math.min(Number(v.d1),Number(v.d2)):Number(v.d1))===20;
 const liveCharms=(s.charms??[]).filter(t=>t.expires>turnState(attrs).round);
 const input=(label,key,type="text")=><label className="block" key={key}>{label}<input className={field} type={type} value={v[key]??""} onChange={e=>set(key,e.target.value)}/></label>;
 const check=(label,key)=><label className="block" key={key}><input type="checkbox" checked={v[key]===true} onChange={e=>set(key,e.target.checked)}/> {label}</label>;
 const apply=()=>{try{const data={...v,id:row.id};onChange(kind==="attack"?spiritAttack(attrs,{...data,piercing:[v.p1,v.p2].slice(0,critical?2:1),force:[v.f1,v.f2].slice(0,critical?2:1)}):kind==="step"?spiritStep(attrs,data):kind==="dodge"?spiritDodge(attrs,data):spiritVitals(attrs,{...data,kind}));setV({commanded:true});}catch(e){toast.error(e.message);}};
 return <details className="space-y-1 border p-2"><summary className="text-gold cursor-pointer">Spirito {s.mood==="angry"?"Rabbioso":s.mood==="joyful"?"Gioioso":"Malandrino"} · {s.hp}/{row.maxHp} PF · CA {row.ac} · {row.remaining_rounds} round</summary>
 <p>Movimento 12 m · immune ad affascinato · {row.attackCount} attacchi, attacco +{s.attack}, CD {s.dc}.</p><p>Posizione: {s.position}</p>{liveCharms.map(t=><div key={t.target}><p>{t.target} affascinato · {t.expires-turnState(attrs).round} round</p><Button disabled={disabled} onClick={()=>{try{onChange(spiritCharmDamage(attrs,{id:row.id,target:t.target,damaged:true}));}catch(e){toast.error(e.message);}}}>La creatura ha subito danni</Button></div>)}{s.darkness&&s.darkness.expires>=turnState(attrs).round&&<p>Oscurità magica: {s.darkness.position} · cubo 1,5 m</p>}
 <label className="block">Evento<select className={field} value={kind} onChange={e=>{setKind(e.target.value);setV({commanded:true});}}><option value="attack">Spada Corta</option><option value="step">Passo Fatato</option><option value="dodge">Schivata</option><option value="damage">Danno ricevuto</option><option value="heal">Guarigione</option></select></label>
 {(kind==="attack"||kind==="step")&&check("Ordine vocale dato (nessuna azione del ranger)","commanded")}
 {kind==="attack"&&<>{input("Bersaglio","target")}{input("Distanza (m)","distance","number")}{input("CA bersaglio","ac","number")}<label className="block">Modalità tiro<select className={field} value={v.mode??"normal"} onChange={e=>set("mode",e.target.value)}><option value="normal">Normale</option><option value="advantage">Vantaggio</option><option value="disadvantage">Svantaggio</option></select></label>{input("Primo d20","d1","number")}{(v.mode&&v.mode!=="normal"||s.advantage)&&input("Secondo d20","d2","number")}{input("Modificatore ulteriore (facoltativo)","modifier","number")}{input("d6 perforante","p1","number")}{input("d6 forza","f1","number")}{critical&&<>{input("d6 extra perforante critico","p2","number")}{input("d6 extra forza critico","f2","number")}</>}</>}
 {kind==="step"&&<>{input("Destinazione","destination")}{input("Distanza (m)","distance","number")}{check("Spazio libero","free")}{check("Spazio visibile","visible")}{s.mood==="joyful"&&<>{input("Creatura da affascinare (facoltativa)","target")}{v.target&&<>{input("Distanza dal bersaglio (m)","targetDistance","number")}{check("Creatura visibile","targetVisible")}<RangerSaveFields value={v} onChange={setV}/></>}</>} {s.mood==="tricksy"&&<>{input("Cubo oscurità (facoltativo)","darkness")}{v.darkness&&input("Distanza dal folletto (m)","darknessDistance","number")}</>}</>}
 {(kind==="damage"||kind==="heal")&&input("PF effettivi","amount","number")}
 <Button disabled={disabled} onClick={apply}>Registra evento Spirito Fatato</Button>
 {s.last?.kind==="attack"&&<p>{s.last.target}: {s.last.outcome==="miss"?"mancato":s.last.piercing+" perforante + "+s.last.force+" forza"}</p>}
 {s.last?.kind==="step"&&<p>Passo Fatato: {s.last.destination}{s.last.effect==="charm"?", "+s.last.target+" affascinato":s.last.darkness?", oscurità a "+s.last.darkness:""}</p>}
 </details>;
}
export default function FeySpiritPanel(props){let rows;try{rows=feySpirits(props.attrs);}catch(e){return <p>{e.message}</p>;}return rows.length?<section className="space-y-2 border border-gold-deep/50 p-2">{rows.map(row=><Spirit key={row.id} {...props} row={row}/>)}</section>:null;}
