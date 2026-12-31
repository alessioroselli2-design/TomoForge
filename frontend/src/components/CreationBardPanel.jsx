import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {creationBard,creationState,creationLimits,creationInfo,performanceCreation,dancerStats,animateCreation,dancerCommand,dancerAct,dancerDamage,dancerDance} from "@/lib/creationBard";
import {availableSpellSlots} from "@/lib/characterLivingCards";
import {turnState,actionBlock} from "@/lib/turnActions";
const field="w-full bg-input border p-2 min-h-11";
const createBlank={name:"",size:"",value:"",distance:"",nonmagical:false,visible:false,supported:false,slot:"",replace:""};
const animateBlank={name:"",size:"",distance:"",visible:false,nonmagical:false,unworn:false,slot:""};
const actBlank={kind:"",target:"",distance:"",roll:"",ca:"",damage:"",mode:"normal",second:""};
const danceBlank={target:"",distance:"",change:"",turnOwner:"",turnNumber:"",startsTurn:false,speed:""};
const sizes=[["tiny","Minuscola"],["small","Piccola"],["medium","Media"],["large","Grande"],["huge","Enorme"]];
const input=(label,value,update,type="text")=><label className="block">{label}<input className={field} type={type} value={value} onChange={e=>update(e.target.value)}/></label>;
const check=(label,value,update)=><label className="block"><input type="checkbox" checked={value} onChange={e=>update(e.target.checked)}/> {label}</label>;
const select=(label,value,update,choices)=><label className="block">{label}<select className={field} value={value} onChange={e=>update(e.target.value)}><option value="">Scegli</option>{choices.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>;
export default function CreationBardPanel({attrs,refs,disabled,onChange}){
 const [create,setCreate]=React.useState(createBlank),[animate,setAnimate]=React.useState(animateBlank),[act,setAct]=React.useState(actBlank),[damage,setDamage]=React.useState({amount:"",type:""}),[dance,setDance]=React.useState(danceBlank);
 const c=creationBard(attrs,refs);if(!c)return null;
 let state,limits,creation,animation,stats;try{state=creationState(attrs);limits=creationLimits(attrs,refs);creation=creationInfo(attrs,"performance-creation",refs);animation=creationInfo(attrs,"animating-performance",refs);stats=dancerStats(attrs,refs);}catch(e){return <p role="alert">{e.message}</p>;}
 if(!limits)return <p>Completa Carisma e livello per il Collegio della Creazione.</p>;
 const apply=fn=>{try{onChange(fn());return true;}catch(e){toast.error(e.message);return false;}};
 const f=(obj,setter,label,key,type)=>input(label,obj[key],v=>setter(old=>({...old,[key]:v})),type),b=(obj,setter,label,key)=>check(label,obj[key],v=>setter(old=>({...old,[key]:v}))),s=(obj,setter,label,key,choices)=>select(label,obj[key],v=>setter(old=>({...old,[key]:v})),choices);
 const slots=min=>availableSpellSlots(attrs,min).map(r=>[String(r.index),"Livello "+r.level+" · "+(r.total-r.used)+" disponibili"]);
 const d=state.dancer,round=turnState(attrs).round;
 return <section className="space-y-2 border border-gold-deep/35 p-2 text-sm" data-testid="creation-bard"><h3 className="font-heading text-gold">Collegio della Creazione</h3><p>Granello di Potenziale: registrato nel pannello Ispirazione Bardica.</p>
 <details><summary>Compimento della Creazione · {creation.pool.available}/{creation.pool.total}</summary><p>{limits.maxItems} oggetti attivi; taglia massima {sizes.find(r=>r[0]===limits.maxSize)?.[1]}; {limits.maxValue===null?"nessun limite di valore":limits.maxValue+" mo"}; durata {limits.rounds/600} ore. Oltre uno, solo un oggetto più grande di Piccolo.</p>
 {f(create,setCreate,"Nome oggetto","name")}{s(create,setCreate,"Taglia","size",sizes.slice(0,sizes.findIndex(r=>r[0]===limits.maxSize)+1))}{limits.maxValue!==null&&f(create,setCreate,"Valore (mo)","value","number")}{f(create,setCreate,"Distanza (m)","distance","number")}{b(create,setCreate,"Oggetto non magico","nonmagical")}{b(create,setCreate,"Spazio libero visibile","visible")}{b(create,setCreate,"Superficie o liquido che lo sostiene","supported")}
 {limits.maxItems>1&&state.items.length>0&&s(create,setCreate,"Oggetto da sostituire (opzionale)","replace",state.items.map(r=>[r.name,r.name]))}
 {!creation.pool.available&&s(create,setCreate,"Slot da spendere","slot",slots(2))}
 <Button type="button" disabled={disabled||Boolean(actionBlock(attrs,"action"))||!creation.pool.available&&!create.slot} onClick={()=>{if(apply(()=>performanceCreation(attrs,{...create,slot:creation.pool.available?"":create.slot},refs)))setCreate(createBlank);}}>CREA OGGETTO</Button>
 {state.items.map(r=><p key={r.name}>{r.name} · {sizes.find(x=>x[0]===r.size)?.[1]} · {r.rounds} round</p>)}</details>
 {stats&&<details><summary>Creazione Animata · {animation.pool.available}/{animation.pool.total}</summary><p>Oggetto Danzante: CA {stats.ac}, PF {stats.maxHP}, velocità e volo {stats.speed} m, attacco +{stats.attack}, 1d10+{stats.damageBonus} forza. Dura un’ora.</p>
 {f(animate,setAnimate,"Nome oggetto","name")}{s(animate,setAnimate,"Taglia","size",sizes.slice(0,4))}{f(animate,setAnimate,"Distanza (m)","distance","number")}{b(animate,setAnimate,"Visibile","visible")}{b(animate,setAnimate,"Non magico","nonmagical")}{b(animate,setAnimate,"Non indossato né trasportato","unworn")}{!animation.pool.available&&s(animate,setAnimate,"Slot da spendere","slot",slots(3))}
 <Button type="button" disabled={disabled||Boolean(actionBlock(attrs,"action"))||!animation.pool.available&&!animate.slot} onClick={()=>{if(apply(()=>animateCreation(attrs,{...animate,slot:animation.pool.available?"":animate.slot},refs)))setAnimate(animateBlank);}}>ANIMA OGGETTO</Button>
 {d&&<div className="space-y-2 border p-2"><p className="text-gold">{d.name} · PF {d.hp}/{d.maxHP} · {d.rounds} round</p><p>Immunità: veleno, psichico; affascinato, avvelenato, spaventato, indebolimento.</p>
 <Button type="button" disabled={disabled||d.commandRound===round||Boolean(actionBlock(attrs,"bonus"))} onClick={()=>apply(()=>dancerCommand(attrs,refs))}>COMANDA (AZIONE BONUS)</Button>
 {s(act,setAct,"Azione dell’oggetto dopo il tuo turno","kind",[["dodge","Schivare"],["dash","Scattare"],["disengage","Disimpegno"],["help","Aiutare"],["hide","Nascondersi"],["search","Cercare"],["slam","Colpo di forza"],["other","Altra azione consentita"]])}
 {act.kind==="slam"&&<>{f(act,setAct,"Bersaglio","target")}{f(act,setAct,"Distanza (m)","distance","number")}{s(act,setAct,"Tiro","mode",[["normal","Normale"],["advantage","Vantaggio"],["disadvantage","Svantaggio"]])}{f(act,setAct,"d20","roll","number")}{act.mode!=="normal"&&f(act,setAct,"Secondo d20","second","number")}{f(act,setAct,"CA bersaglio","ca","number")}{f(act,setAct,"Dadi danno d10 effettivi se colpisce (separati da virgola)","damage")}</>}
 <Button type="button" disabled={disabled||d.lastActionRound===round||!act.kind} onClick={()=>{if(apply(()=>dancerAct(attrs,{...act,damage:act.damage.trim()?act.damage.split(",").map(x=>x.trim()):[]},refs)))setAct(actBlank);}}>REGISTRA AZIONE</Button>{d.last&&<p>{d.last.kind==="slam"?d.last.target+": "+(d.last.hit?d.last.damage+" danni da forza":"mancato"):d.last.kind}</p>}
 {f(damage,setDamage,"Danno subito","amount","number")}{s(damage,setDamage,"Tipo di danno","type",["acido","contundente","freddo","fuoco","forza","fulmine","necrotico","perforante","veleno","psichico","radioso","tagliente","tuono"].map(x=>[x,x]))}<Button type="button" disabled={disabled} onClick={()=>{if(apply(()=>dancerDamage(attrs,damage,refs)))setDamage({amount:"",type:""});}}>REGISTRA DANNO</Button>
 <h4>Danza Irresistibile</h4>{f(dance,setDance,"Creatura","target")}{f(dance,setDance,"Distanza (m)","distance","number")}{f(dance,setDance,"Velocità attuale (m)","speed","number")}{f(dance,setDance,"Turno di (nome)","turnOwner")}{f(dance,setDance,"Numero turno","turnNumber","number")}{b(dance,setDance,"Inizio del turno della creatura","startsTurn")}{s(dance,setDance,"Variazione","change",[["increase","+3 m"],["decrease","−3 m"]])}<Button type="button" disabled={disabled} onClick={()=>{if(apply(()=>dancerDance(attrs,dance,refs)))setDance(danceBlank);}}>REGISTRA DANZA</Button>{d.dance.map((r,i)=><p key={i}>{r.target}: velocità {r.speed} m in questo turno.</p>)}</div>}</details>}
 </section>;
}
