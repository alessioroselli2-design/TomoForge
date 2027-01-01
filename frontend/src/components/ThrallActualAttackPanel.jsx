import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {thrallActualAttackHint,recordThrallActualAttack,thrallAttackProfiles} from "@/lib/undeadThralls";
const field="w-full min-h-11 bg-input border p-2 text-base";
const initial={attack:"",target:"",distance:"",ac:"",first:"",second:"",mode:"normal",cover:"none",defense:"normal",selfDefense:false};
export default function ThrallActualAttackPanel({attrs,row,disabled,onChange}){
 const [form,setForm]=React.useState(initial),[rolls,setRolls]=React.useState({});
 React.useEffect(()=>{setForm({...initial,attack:thrallAttackProfiles(row?.kind)[0]?.id??""});setRolls({});},[row?.name,row?.kind]);
 if(!row||!["skeleton","zombie"].includes(row.kind)||!row.remaining||!row.current)return null;
 const choices=thrallAttackProfiles(row.kind),set=(k,v)=>{setForm(s=>({...s,[k]:v}));setRolls({});};
 const actual={...form,attack:form.attack||choices[0].id},last=row.lastAttack;
 let h=null,error="";if(form.target.trim()&&form.first&&form.ac&&form.distance!=="")try{h=thrallActualAttackHint(attrs,row.name,actual);}catch(e){error=e.message;}
 const valid=h&&Array.from({length:h.dice},(_,i)=>Number(rolls[i])).every(v=>Number.isInteger(v)&&v>=1&&v<=h.sides);
 const input=(key,label,type="text")=><label className="block" key={key}>{label}<input className={field} type={type} value={form[key]??""} onChange={e=>set(key,e.target.value)}/></label>;
 const check=(key,label)=><label className="block"><input type="checkbox" checked={form[key]===true} onChange={e=>set(key,e.target.checked)}/> {label}</label>;
 const select=(key,label,opts)=><label className="block">{label}<select className={field} value={actual[key]} onChange={e=>set(key,e.target.value)}>{opts.map(([k,n])=><option key={k} value={k}>{n}</option>)}</select></label>;
 return <details data-testid="thrall-actual-attack" className="border border-gold-deep/40 p-2 space-y-2"><summary className="text-sm text-gold">Registra attacco del non morto · turno effettivo</summary>
 {select("attack","Attacco del non morto",choices.map(p=>[p.id,p.label]))}{input("target","Bersaglio effettivo")}{input("distance","Distanza dal non morto (m)","number")}{input("ac","CA senza copertura","number")}
 {select("cover","Copertura", [["none","Nessuna"],["half","Mezza"],["three-quarters","Tre quarti"],["full","Totale (attacco bloccato)"]])}{select("mode","Altre circostanze", [["normal","Normale"],["advantage","Vantaggio"],["disadvantage","Svantaggio"]])}{check("unseenTarget","Il non morto non vede il bersaglio")}{check("targetCannotSee","Il bersaglio non vede il non morto")}{actual.attack==="bow"&&check("adjacentThreat","Ostile entro 1,5 m dal non morto")}
 {!row.command&&check("selfDefense","Il non morto si difende effettivamente da un ostile in assenza di ordini")}
 {input("first","Primo d20 effettivo","number")}{input("second","Secondo d20 (se necessario)","number")}
 {h&&<p className="text-gold">Tiro {({normal:"normale",advantage:"vantaggio",disadvantage:"svantaggio"})[h.rollMode]}: {h.total} contro CA {h.ac} · {h.outcome==="hit"?"Colpito":h.outcome==="critical"?"Critico":"Mancato"}</p>}{error&&<p className="text-amber-200">{error}</p>}
 {h&&h.outcome!=="miss"&&<>{select("defense","Difesa contro il danno", [["normal","Normale"],["resistant","Resistenza"],["immune","Immunità"],["vulnerable","Vulnerabilità"],["nonmagical-resistant","Resistenza alle armi non magiche"],["nonmagical-immune","Immunità alle armi non magiche"]])}{Array.from({length:h.dice},(_,i)=><label key={i} className="block">d{h.sides} danno · {i+1}<input type="number" min="1" max={h.sides} className={field} value={rolls[i]??""} onChange={e=>setRolls(s=>({...s,[i]:e.target.value}))}/></label>)}</>}
 <Button type="button" className="w-full" disabled={disabled||!valid||!row.command&&!form.selfDefense||row.attackRound!=null&&row.attackRound===(attrs.turno_gioco?.round??1)} onClick={()=>{try{onChange(recordThrallActualAttack(attrs,row.name,{...actual,rolls:Array.from({length:h.dice},(_,i)=>Number(rolls[i]))}));setForm({...initial,attack:actual.attack});setRolls({});}catch(e){toast.error(e.message);}}}>REGISTRA ATTACCO NON MORTO</Button>
 {last&&<p className="text-gold">{last.target}: {last.outcome==="miss"?"mancato":last.damage+" danni "+last.type} · tiro {last.total}</p>}
 </details>;
}
