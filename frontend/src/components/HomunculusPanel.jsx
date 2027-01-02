import {useState} from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {homunculusInfo,registerHomunculus,homunculusCommand,homunculusAction,homunculusCondition,homunculusDamage,homunculusMending,homunculusSkipTurn} from "@/lib/homunculusRules";
import {classIncapacitated} from "@/lib/classFeatures";
import {turnState,actionBlock} from "@/lib/turnActions";
import {knownSpell} from "@/lib/characterLivingCards";
import {reviewedSpellCandidates} from "@/lib/verifiedSpellMechanics";
import {normalizeRuleName as norm} from "@/lib/transformationState";
const field="w-full min-h-11 bg-input border border-gold-deep/50 p-2 text-base";
const names={dodge:"Schivata",strike:"Colpo di Forza",dash:"Scatto",disengage:"Disimpegno",help:"Aiuto",hide:"Nascondersi",search:"Cercare",ready:"Preparare",object:"Usare oggetto",other:"Altra azione effettiva"};
const types=["Acido","Contundente","Forza","Freddo","Fuoco","Fulmine","Necrotico","Perforante","Psichico","Radioso","Tagliente","Tuono","Veleno"];
const empty={kind:"dodge",movementMode:"walk",move:"0",target:"",distance:"",natural:"",second:"",ac:"",rollMode:"normal",cover:"none",visible:false,defense:"normal",d1:"",d2:""};
export default function HomunculusPanel({attrs,refs,catalog,dynamic,disabled,onChange}){
 const [name,setName]=useState(""),[action,setAction]=useState(empty),[dmg,setDmg]=useState({amount:"",type:"Forza",dexHalf:false,save:"",dc:""}),[mend,setMend]=useState({first:"",second:"",touch:false,completed:false});
 let p;try{p=homunculusInfo(attrs,refs,dynamic);}catch(e){return <p role="alert">{e.message}</p>;}if(!p)return null;
 const c=p.companion,t=turnState(attrs),ownerUnable=classIncapacitated(attrs),run=fn=>{try{onChange(fn());}catch(e){toast.error(e.message);}};
 const set=(k,v)=>setAction(a=>({...a,[k]:v}));
 const change=(setter,k,v)=>setter(a=>({...a,[k]:v}));
 const f=(label,k,type="text")=><label className="block">{label}<input className={field} type={type} value={action[k]} onChange={e=>set(k,e.target.value)}/></label>;
 const select=(label,k,options)=><label className="block">{label}<select className={field} value={action[k]} onChange={e=>set(k,e.target.value)}>{options.map(([id,n])=><option key={id} value={id}>{n}</option>)}</select></label>;
 const button=(label,block,fn)=><Button type="button" className="w-full whitespace-normal h-auto py-2" disabled={disabled||Boolean(block)} onClick={()=>run(fn)}>{label}</Button>;
 const mending=[...(catalog?.baseSpells??[]),...(catalog?.subclassSpells??[])].find(r=>["riparare","mending"].includes(norm(r.name))&&reviewedSpellCandidates(r,catalog).length&&knownSpell(attrs,r,{catalog,sourceRefs:refs,dynamic}));
 const ordered=c?.command?.round===t.round?c.command.kind:null,selected=ordered??action.kind;
 const chosen=ownerUnable?selected:ordered??"dodge";
 const natural=Number(action.natural),second=Number(action.second),selectedDie=action.rollMode==="advantage"?Math.max(natural,second):action.rollMode==="disadvantage"?Math.min(natural,second):natural,base=Number(action.ac)+(action.cover==="half"?2:action.cover==="three-quarters"?5:0),hit=selectedDie===20||selectedDie!==1&&selectedDie+p.attack>=base;
 return <section className="space-y-2 border border-gold-deep/45 p-3" data-testid="homunculus-panel"><h4 className="text-gold font-heading text-lg">Servo Omuncolo</h4>
 <p className="text-sm">Cuore: {p.heart.item} · CA {p.ac} · PF massimi {p.max} · volo 9 m / cammino 6 m.<br/>BC {p.pb} · Attacco +{p.attack} · 1d4 + {p.damageBonus} forza · Furtività +{p.stealth} / Percezione +{p.perception} · Scurovisione 18 m. Immune a veleno, avvelenamento e indebolimento.</p>
 {!c&&!p.dead?<><label className="block">Nome del servitore presente<input className={field} value={name} onChange={e=>setName(e.target.value)}/></label>{button("REGISTRA SERVO OMUNCOLO",!name.trim(),()=>registerHomunculus(attrs,{name},refs,dynamic))}</>:!c||c.status==="vanished"?<p className="text-sm text-gold">Il servitore è svanito; il cuore rimane. Nessuna riapparizione automatica.</p>:<>
 <p className="text-gold" data-testid="homunculus-hp">{c.name} · PF {c.hp}/{p.max} · reazione {c.reactionUsed?"usata":"disponibile"}</p>
 <label className="block"><input type="checkbox" checked={c.incapacitated} onChange={e=>run(()=>homunculusCondition(attrs,{incapacitated:e.target.checked},refs,dynamic))}/> Servitore incapacitato</label>
 {c.actedRound===t.round?<p>Turno del servitore già registrato.</p>:c.incapacitated?button("REGISTRA TURNO SALTATO",false,()=>homunculusSkipTurn(attrs,refs,dynamic)):<>
 {select("Azione da svolgere","kind",Object.entries(names))}{!ownerUnable&&!ordered&&action.kind!=="dodge"&&button("ORDINA · AZIONE BONUS",actionBlock(attrs,"bonus"),()=>homunculusCommand(attrs,action.kind,refs,dynamic))}
 <p className="text-xs">Azione effettiva nel suo turno: {names[chosen]}. {ownerUnable?"Artefice incapacitato: può scegliere liberamente.":"Senza ordine può solo Schivare."}</p>
 {select("Spostamento","movementMode",[["walk","Cammino"],["fly","Volo"]])}{f("Distanza percorsa (m)","move","number")}
 {chosen==="strike"&&<>{f("Bersaglio","target")}{f("Distanza dal servitore (m)","distance","number")}<label className="block"><input type="checkbox" checked={action.visible} onChange={e=>set("visible",e.target.checked)}/> Vedo il bersaglio</label>{f("CA base del bersaglio","ac","number")}{select("Copertura","cover",[["none","Nessuna"],["half","Mezza"],["three-quarters","Tre quarti"]])}{select("Circostanze effettive del tiro","rollMode",[["normal","Normale"],["advantage","Vantaggio"],["disadvantage","Svantaggio"]])}{f("Primo d20 effettivo","natural","number")}{action.rollMode!=="normal"&&f("Secondo d20 effettivo","second","number")}{hit&&action.natural&&action.ac&&<>{f("Danno d4 1","d1","number")}{selectedDie===20&&f("Danno d4 2","d2","number")}{select("Difesa effettiva","defense",[["normal","Normale"],["resistant","Resistente"],["immune","Immune"],["vulnerable","Vulnerabile"]])}</>}</>}
 {["help","hide","search","ready","object","other"].includes(chosen)&&f("Bersaglio o scopo","target")}
 {button("REGISTRA TURNO DEL SERVITORE",false,()=>homunculusAction(attrs,{...action,kind:chosen,damageRolls:chosen==="strike"&&hit?[action.d1,...(selectedDie===20?[action.d2]:[])]:[]},refs,dynamic))}
 </>}
 {c.last&&<p data-testid="homunculus-last" className="text-sm text-gold">{names[c.last.kind]??c.last.kind}{c.last.target?" · "+c.last.target:""}{c.last.kind==="strike"?" · "+(c.last.hit?"Colpito":"Mancato")+" · "+c.last.total+" · "+c.last.damage+" danni forza":""}{c.last.kind==="delivery"?" · "+c.last.spell:""}</p>}
 <details><summary>Danni e Riparare</summary><label className="block">Danno prima di difese<input className={field} type="number" value={dmg.amount} onChange={e=>change(setDmg,"amount",e.target.value)}/></label><label className="block">Tipo<select className={field} value={dmg.type} onChange={e=>change(setDmg,"type",e.target.value)}>{types.map(k=><option key={k}>{k}</option>)}</select></label><label className="block"><input type="checkbox" checked={dmg.dexHalf} onChange={e=>change(setDmg,"dexHalf",e.target.checked)}/> TS Destrezza che dimezza il danno</label>{dmg.dexHalf&&<>{[["save","Totale TS Destrezza effettivo"],["dc","CD"]].map(([k,label])=><label key={k} className="block">{label}<input className={field} type="number" value={dmg[k]} onChange={e=>change(setDmg,k,e.target.value)}/></label>)}</>}{button("APPLICA DANNO AL SERVITORE",!String(dmg.amount).trim(),()=>homunculusDamage(attrs,dmg,refs,dynamic))}
 {mending&&<>{[["first","Primo d6"],["second","Secondo d6"]].map(([k,label])=><label key={k} className="block">{label}<input className={field} type="number" value={mend[k]} onChange={e=>change(setMend,k,e.target.value)}/></label>)}{[["touch","Servo toccato"],["completed","Riparare completato (1 minuto)"]].map(([k,label])=><label key={k} className="block"><input type="checkbox" checked={mend[k]} onChange={e=>change(setMend,k,e.target.checked)}/> {label}</label>)}{button("RIPARA SERVO OMUNCOLO",!mend.first||!mend.second||!mend.touch||!mend.completed,()=>homunculusMending(attrs,{rolls:[mend.first,mend.second],touch:mend.touch,completed:mend.completed,card:mending,catalog},refs,dynamic))}</>}
 </details></>}
 </section>;
}
