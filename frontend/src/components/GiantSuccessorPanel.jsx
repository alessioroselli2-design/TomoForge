import {selfBaned} from "@/lib/baneSpellRules";
import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {giantSuccessors,giantSuccessorKnown,giantSuccessorInfo,configureGiantSuccessor,stoneDarkvision,giantStoneThrow,giantStormActive,giantStormStart,giantStormTarget,giantStormTargetStart,giantCloudReaction,giantHillBulwark} from "@/lib/giantSuccessorRules";
import {recordGiantFireBurst,attackRemaining} from "@/lib/combatActions";
import {actionBlock} from "@/lib/turnActions";
const field="w-full bg-input border p-2 min-h-11";
const targetRow=()=>({target:"",distance:"",saveTotal:""});
export default function GiantSuccessorPanel({attrs,refs,context,catalog,disabled,onChange}){
 const key=Object.keys(giantSuccessors).find(k=>giantSuccessorKnown(attrs,k,refs));
 const [ability,setAbility]=React.useState(""),[data,setData]=React.useState({}),[targets,setTargets]=React.useState([targetRow()]),[vision,setVision]=React.useState("");
 if(!key)return null;
 let p;try{p=giantSuccessorInfo(attrs,key,refs);}catch(e){return <p role="alert">{e.message}</p>;}if(!p)return null;
 const apply=fn=>{try{onChange(fn());return true;}catch(e){toast.error(e.message);return false;}};
 const edit=(k,v)=>setData(o=>({...o,[k]:v}));
 const inp=(label,k,type="text")=><label className="block">{label}<input className={field} type={type} value={data[k]??""} onChange={e=>edit(k,e.target.value)}/></label>;
 const check=(label,k)=><label className="block"><input type="checkbox" checked={data[k]===true} onChange={e=>edit(k,e.target.checked)}/> {label}</label>;
 const use=fn=>{if(apply(fn))setData({});};
 const active=giantStormActive(attrs,refs);
 let dark=null;try{if(vision!=="")dark=stoneDarkvision(attrs,vision,refs);else{const raw=attrs.scurovisione_m??attrs.scurovisione_metri??attrs.scurovisione;const match=String(raw??"").match(/^\s*(\d+(?:[.,]\d+)?)\s*(?:m)?\s*$/i);if(match)dark=stoneDarkvision(attrs,Number(match[1].replace(",",".")),refs);else if(raw===false||["no","nessuna"].includes(String(raw).toLowerCase()))dark=stoneDarkvision(attrs,0,refs);}}catch{}
 let fireReady=false;try{fireReady=attackRemaining(attrs,context,catalog)>0;}catch{}
 const ready=Boolean(!disabled&&p.pool?.available&&p.ability);
 return <section data-testid="giant-successor-panel" className="space-y-2 border border-gold-deep/35 p-2 text-sm"><h3 className="text-gold">{p.name}</h3>
 {!p.ability&&<><label className="block">Caratteristica già aumentata<select className={field} value={ability} onChange={e=>setAbility(e.target.value)}><option value="">Scegli</option>{p.stats.map(s=><option key={s}>{s}</option>)}</select></label><Button type="button" disabled={disabled||!ability} onClick={()=>apply(()=>configureGiantSuccessor(attrs,key,ability,refs))}>CONFERMA CARATTERISTICA</Button></>}
 {p.resource&&<p>{p.label} · {p.pool?.available??0}/{p.pool?.total??0} (riposo lungo){p.dc!==null?" · CD "+p.dc:""}</p>}
 {p.resistance&&<p>Resistenza a {p.resistance}.</p>}
 {key==="giant-fire"&&<details><summary>Innesco Ustionante · sostituisci un attacco</summary><p>Creature scelte entro 4,5 m · TS DES, 1d8 + competenza fuoco, metà se riuscito; accecato se fallito fino al tuo prossimo turno.</p>{inp("d8","roll","number")}
 {targets.map((r,i)=><div key={i} className="border p-2 space-y-1">{[["target","Creatura"],["distance","Distanza (m)"],["saveTotal","Totale TS Destrezza"]].map(([k,label])=><label key={k} className="block">{label}<input className={field} type={k==="target"?"text":"number"} value={r[k]} onChange={e=>setTargets(old=>old.map((v,j)=>j===i?{...v,[k]:e.target.value}:v))}/></label>)}{targets.length>1&&<Button type="button" onClick={()=>setTargets(old=>old.filter((v,j)=>i!==j))}>RIMUOVI</Button>}</div>)}
 <Button type="button" variant="outline" disabled={targets.length>=50} onClick={()=>setTargets(old=>[...old,targetRow()])}>AGGIUNGI CREATURA</Button><Button type="button" disabled={!ready||!fireReady} onClick={()=>{if(apply(()=>recordGiantFireBurst(attrs,context,catalog,{targets,roll:data.roll},refs))){setTargets([targetRow()]);setData({});}}}>SOSTITUISCI ATTACCO</Button></details>}
 {key==="giant-stone"&&<><p>Vista cavernosa: {dark===null?"indica scurovisione già posseduta":dark+" m effettivi"}.</p>{dark===null&&<label className="block">Scurovisione base (m, 0 se nessuna)<input className={field} type="number" value={vision} onChange={e=>setVision(e.target.value)}/></label>}
 <details><summary>Tiro di Pietra · azione bonus</summary>{selfBaned(attrs)&&inp("Anatema · d4 reale da sottrarre","baneDie","number")}{inp("Creatura","target")}{inp("Distanza (m)","distance","number")}{inp("CA effettiva","ac","number")}{inp("d20","first","number")}<label className="block">Modalità tiro<select className={field} value={data.mode??"normal"} onChange={e=>edit("mode",e.target.value)}><option value="normal">Normale</option><option value="advantage">Vantaggio</option><option value="disadvantage">Svantaggio</option></select></label>{inp("Secondo d20 (se vantaggio o svantaggio)","second","number")}{check("Il bersaglio mi vede anche se invisibile","seesInvisible")}{inp("Primo d10 (se colpito)","die","number")}{inp("Secondo d10 (solo critico)","die2","number")}{inp("Totale TS Forza (se colpito)","saveTotal","number")}
 <Button type="button" disabled={!ready||Boolean(actionBlock(attrs,"bonus"))} onClick={()=>use(()=>giantStoneThrow(attrs,{...data,rolls:[data.die,data.die2].filter(v=>v!==undefined&&v!=="")},refs))}>LANCIA PIETRA</Button></details></>}
 {key==="giant-storm"&&<><p>{active?"Aura attiva: resistenza a fulmine e tuono; attacchi contro di te con svantaggio.":"Aura inattiva."}</p><Button type="button" disabled={!ready||Boolean(actionBlock(attrs,"bonus"))} onClick={()=>use(()=>giantStormStart(attrs,refs))}>ATTIVA AURA DEL VORTICE</Button>
 {active&&<details><summary>Creatura inizia il turno nell’aura</summary>{inp("Creatura","target")}{inp("Distanza (m)","distance","number")}{check("Inizia effettivamente il turno","beganTurn")}{check("Copertura totale","totalCover")}{inp("Totale TS Forza","saveTotal","number")}<Button type="button" disabled={disabled} onClick={()=>use(()=>giantStormTarget(attrs,{...data,totalCover:data.totalCover===true},refs))}>REGISTRA TS</Button></details>}
 {p.state.stormTargets.filter(r=>r.halfSpeed).map(r=><p key={r.target}>{r.target} · velocità dimezzata fino al suo prossimo turno <Button type="button" variant="outline" disabled={disabled} onClick={()=>apply(()=>giantStormTargetStart(attrs,r.target,refs))}>INIZIA NUOVO TURNO</Button></p>)}</>}
 {key==="giant-hill"&&<details><summary>Baluardo · reazione</summary>{inp("Movimento forzato (m, 0 se solo prono)","forcedDistance","number")}{check("L’effetto mi renderebbe prono","prone")}<Button type="button" disabled={disabled||Boolean(actionBlock(attrs,"reaction"))} onClick={()=>use(()=>giantHillBulwark(attrs,{forcedDistance:data.forcedDistance,prone:data.prone===true},refs))}>RIMANI FERMO</Button><p>Stomaco di Ferro è nei Dadi Vita durante il riposo breve.</p></details>}
 {key==="giant-cloud"&&<details><summary>Fuga tra le Nuvole · attacco mancato</summary><p>Se l’attacco ti colpisce, usa la reazione direttamente in Registra danni.</p>{inp("Creatura visibile che ha effettuato il tiro per colpire","target")}{inp("Destinazione","destination")}{inp("Distanza (m)","distance","number")}{check("Attacco effettivo mancato","incomingAttack")}{check("Destinazione visibile","spaceVisible")}{check("Spazio libero","unoccupied")}<Button type="button" disabled={!ready||Boolean(actionBlock(attrs,"reaction"))} onClick={()=>use(()=>giantCloudReaction(attrs,{...data,visible:true},refs))}>TELETRASPORTATI</Button></details>}
 {key==="giant-frost"&&<p>Vendetta Gelida è in Registra danni, dopo un colpo da una creatura visibile entro 9 m.</p>}
 {p.state.last&&<p data-testid="giant-successor-result">{p.state.last.kind} {p.state.last.target??""}{p.state.last.damage!==undefined?" · "+p.state.last.damage+" "+p.state.last.type:""}{p.state.last.prone?" · prono":""}{p.state.last.results?.map(r=>" · "+r.target+" "+r.damage+" fuoco"+(r.blindUntil?" accecato":"")).join("")}{p.state.last.destination?" · "+p.state.last.destination:""}{p.state.last.prevented!==undefined?" · movimento annullato "+p.state.last.prevented+" m":""}</p>}
 </section>;
}
