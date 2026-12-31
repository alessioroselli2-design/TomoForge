import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {clericDomain} from "@/lib/clericDomainRules";
import {natureLightState,charmAnimalsPlants,natureCharmDamage,masterOfNature,toggleCoronaLight,radianceOfDawn,preserveLife} from "@/lib/clericNatureLight";
import {gameVitals} from "@/lib/characterPlay";
import {actionBlock} from "@/lib/turnActions";
const field="w-full bg-input border p-2 min-h-11";
const defaultNature={name:"",type:"beast",distance:"",sees:false,immune:false,save:""};
const defaultLight={name:"",distance:"",hostile:true,cover:false,save:"",defense:"normal"};
const defaultLife={name:"",distance:"",self:false,eligible:false,max:"",current:"",amount:""};
export default function ClericNatureLightPanel({attrs,refs,disabled,onChange}){
 const [rows,setRows]=React.useState([]),[darkness,setDarkness]=React.useState([]),[rolls,setRolls]=React.useState(["",""]),[designated,setDesignated]=React.useState(""),[commands,setCommands]=React.useState({});
 const c=clericDomain(attrs,refs);if(!c||!["nature","light","life"].includes(c.domain))return null;
 let s;try{s=natureLightState(attrs);}catch(e){return <p role="alert">{e.message}</p>;}
 const apply=fn=>{try{onChange(fn());setRows([]);return true;}catch(e){toast.error(e.message);return false;}};
 const f=(r,i,k,label,type="text")=><label className="block">{label}<input className={field} type={type} value={r[k]??""} onChange={e=>setRows(xs=>xs.map((x,j)=>i===j?{...x,[k]:e.target.value}:x))}/></label>,b=(r,i,k,label)=><label className="block"><input type="checkbox" checked={r[k]===true} onChange={e=>setRows(xs=>xs.map((x,j)=>i===j?{...x,[k]:e.target.checked}:x))}/> {label}</label>;
 const select=(r,i,k,label,opts)=><label className="block">{label}<select className={field} value={r[k]} onChange={e=>setRows(xs=>xs.map((x,j)=>i===j?{...x,[k]:e.target.value}:x))}>{opts.map(([k,n])=><option key={k} value={k}>{n}</option>)}</select></label>;
 return <div className="space-y-2" data-testid="nature-light-life">{c.domain==="light"&&c.level>=17&&<details><summary>Corona di Luce</summary><p>Luce intensa 18 m, fioca altri 9 m per un minuto. I nemici nell’area intensa hanno svantaggio ai TS contro incantesimi da fuoco o radiosi.</p><Button type="button" disabled={disabled||Boolean(actionBlock(attrs,"action"))} onClick={()=>apply(()=>toggleCoronaLight(attrs,refs))}>{s.corona?"DISATTIVA":"ATTIVA"} CORONA</Button>{s.corona>0&&<p>{s.corona} round rimanenti.</p>}</details>}
 {c.level>=2&&<details><summary>{c.domain==="nature"?"Charme su Animali e Vegetali":c.domain==="light"?"Splendore dell’Alba":"Preservare Vita"}</summary>
 <p>{c.domain==="nature"?"Bestie o piante che ti vedono entro 9 m, TS Saggezza; affascinate per un minuto o fino a danno.":c.domain==="light"?"2d10 + livello del Chierico danni radiosi ai nemici entro 9 m, TS COS dimezza; copertura totale esclusa. Dissolve oscurità magica entro 9 m.":"Distribuisci fino a "+5*c.level+" PF a creature entro 9 m, senza superare metà dei PF massimi."}</p>
 {c.domain==="nature"&&<label className="block">Altre creature amichevoli designate (separate da virgola)<input className={field} value={designated} onChange={e=>setDesignated(e.target.value)}/></label>}
 {c.domain==="light"&&<>{rolls.map((v,i)=><label key={i} className="block">D10 {i+1}<input className={field} type="number" min="1" max="10" value={v} onChange={e=>setRolls(xs=>xs.map((x,j)=>i===j?e.target.value:x))}/></label>)}{darkness.map((r,i)=><div key={i} className="border p-2"><label className="block">Oscurità magica<input className={field} value={r.name} onChange={e=>setDarkness(xs=>xs.map((x,j)=>i===j?{...x,name:e.target.value}:x))}/></label><label className="block">Distanza (m)<input className={field} type="number" value={r.distance} onChange={e=>setDarkness(xs=>xs.map((x,j)=>i===j?{...x,distance:e.target.value}:x))}/></label><Button type="button" onClick={()=>setDarkness(xs=>xs.filter((_,j)=>j!==i))}>RIMUOVI</Button></div>)}<Button type="button" disabled={darkness.length>=100} onClick={()=>setDarkness(xs=>[...xs,{name:"",distance:"",magical:true}])}>AGGIUNGI OSCURITÀ MAGICA</Button></>}
 {rows.map((r,i)=><div key={i} className="border p-2 space-y-1">{c.domain==="life"&&b(r,i,"self","Me stesso")}{!r.self&&<>{f(r,i,"name","Creatura")}{f(r,i,"distance","Distanza (m)","number")}</>}
 {c.domain==="nature"&&<>{select(r,i,"type","Tipo",[["beast","Bestia"],["plant","Pianta"]])}{b(r,i,"sees","Mi vede")}{b(r,i,"immune","Immune ad affascinato")}{f(r,i,"save","Totale TS Saggezza","number")}</>}
 {c.domain==="light"&&<>{b(r,i,"hostile","Ostile")}{b(r,i,"cover","Copertura totale")}{!r.cover&&f(r,i,"save","Totale TS COS","number")}{select(r,i,"defense","Difesa contro radioso",[["normal","Normale"],["resistant","Resistente"],["immune","Immune"],["vulnerable","Vulnerabile"]])}</>}
 {c.domain==="life"&&<>{b(r,i,"eligible","Creatura non costrutto né non morto")}{r.self?<p>PF {gameVitals(attrs).current}/{gameVitals(attrs).max}</p>:<>{f(r,i,"current","PF attuali","number")}{f(r,i,"max","PF massimi","number")}</>}{f(r,i,"amount","PF da curare","number")}</>}
 <Button type="button" onClick={()=>setRows(xs=>xs.filter((_,j)=>j!==i))}>RIMUOVI</Button></div>)}
 <Button type="button" disabled={rows.length>=100} onClick={()=>setRows(xs=>[...xs,{...(c.domain==="nature"?defaultNature:c.domain==="light"?defaultLight:defaultLife)}])}>AGGIUNGI CREATURA</Button>
 <Button type="button" disabled={disabled||Boolean(actionBlock(attrs,"action"))||c.domain!=="light"&&!rows.length} onClick={()=>apply(()=>c.domain==="nature"?charmAnimalsPlants(attrs,{targets:rows,designated:designated.split(",").map(x=>x.trim()).filter(Boolean)},refs):c.domain==="light"?radianceOfDawn(attrs,{targets:rows,rolls,darkness},refs):preserveLife(attrs,{targets:rows},refs))}>USA INCANALARE DIVINITÀ</Button>
 {c.domain==="nature"&&s.lastCharm&&<p>CD {s.lastCharm.dc}: {s.lastCharm.results.map(r=>r.target+" "+(r.success?"resiste":"affascinato")).join(" · ")}</p>}
 {c.domain==="light"&&s.lastRadiance&&<p>CD {s.lastRadiance.dc}. {s.lastRadiance.results.map(r=>r.target+": "+r.damage+" danni").join(" · ")} {s.lastRadiance.darkness.length?"Oscurità dissolta: "+s.lastRadiance.darkness.join(", "):""}</p>}
 {c.domain==="life"&&s.lastPreserve&&<p>{s.lastPreserve.results.map(r=>r.target+": "+r.before+" → "+r.after+" PF").join(" · ")}</p>}
 </details>}
 {c.domain==="nature"&&s.charmed.length>0&&<details open><summary>Creature affascinate</summary>{s.charmed.map(r=><div key={r.target}><p>{r.target} · {r.rounds} round</p><Button type="button" disabled={disabled} onClick={()=>apply(()=>natureCharmDamage(attrs,r.target))}>HA SUBITO DANNO</Button>{c.level>=17&&<label className="block">Comando per il prossimo turno<input className={field} value={commands[r.target]??""} onChange={e=>setCommands(v=>({...v,[r.target]:e.target.value}))}/></label>}</div>)}{c.level>=17&&<Button type="button" disabled={disabled||Boolean(actionBlock(attrs,"bonus"))} onClick={()=>apply(()=>masterOfNature(attrs,{commands:s.charmed.filter(t=>commands[t.target]?.trim()).map(t=>({target:t.target,command:commands[t.target]}))},refs))}>COMANDA CREATURE</Button>}</details>}
 </div>;
}
