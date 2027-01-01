import {giftEverLiving} from "@/lib/warlockInvocationFeatures";
import ArtificerArmorSmithPanel from "./ArtificerArmorSmithPanel";
import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {specialty,elixirInfo,elixirKinds,elixirNames,brewElixir,consumeElixir,cannonInfo,cannonNames,createCannon,activateCannons,cannonDamage,dismissCannon,explodeCannon,repairCannon,firearmOptions,engraveFirearm,cannonCover,specialtyTrainingOptions,learnSpecialtyTool} from "@/lib/artificerSpecialties";
import {gameSlots} from "@/lib/characterPlay";
import {actionBlock} from "@/lib/turnActions";
import {knownSpell} from "@/lib/characterLivingCards";
const field="w-full bg-input border p-2 min-h-11";
const textInput=(label,value,update,type="text")=><label className="block">{label}<input className={field} type={type} value={value??""} onChange={e=>update(e.target.value)}/></label>;
const check=(label,value,update)=><label className="block"><input type="checkbox" checked={Boolean(value)} onChange={e=>update(e.target.checked)}/> {label}</label>;
const select=(label,value,update,opts)=><label className="block">{label}<select className={field} value={value??""} onChange={e=>update(e.target.value)}><option value="">Scegli</option>{opts.map(([k,n])=><option key={k} value={k}>{n}</option>)}</select></label>;
const slotsFor=a=>gameSlots(a).filter(s=>s.used<s.total).map(s=>[s.index,"Slot "+s.level+"° · "+(s.total-s.used)+" rimasti"]);
const button=(label,disabled,onClick)=><Button type="button" disabled={disabled} onClick={onClick}>{label}</Button>;
function Alchemist({attrs,refs,disabled,apply}){
 const [brew,setBrew]=React.useState({mode:"free",die:"",kind:"",slot:""}),[drink,setDrink]=React.useState({id:"",target:"",self:true,incapacitated:false,externalDrink:false,healingRoll:"",tempRoll:"",transformation:""});
 const p=elixirInfo(attrs,refs);
 if(!p)return null;
 const chosen=p.state.elixirs.find(r=>String(r.id)===drink.id),setB=(k,v)=>setBrew(s=>({...s,[k]:v})),setD=(k,v)=>setDrink(s=>({...s,[k]:v}));
 return <section className="space-y-2 border border-gold-deep/35 p-2 text-sm" data-testid="artificer-alchemist"><h3 className="font-heading text-gold">Alchimista</h3><p>Elisir gratuiti dopo il riposo lungo: {Math.max(0,p.free)} · Fiale libere: {p.flasks} · Strumenti {p.hasTools?"presenti":"mancanti (aggiungili all’inventario)"}</p>
 <details><summary>Elisir Sperimentale</summary>
 {select("Creazione",brew.mode,v=>setB("mode",v),[["free","Dopo riposo lungo · d6"],["slot","Azione e slot · scegli effetto"]])}
 {brew.mode==="free"?textInput("d6 effettivo",brew.die,v=>setB("die",v),"number"):<>{select("Effetto",brew.kind,v=>setB("kind",v),elixirKinds.map(k=>[k,elixirNames[k]]))}{select("Slot da consumare",brew.slot,v=>setB("slot",v),slotsFor(attrs))}</>}
 {button("CREA ELISIR",disabled||!p.hasTools||!p.flasks,()=>apply(()=>brewElixir(attrs,brew,refs)))}
 <p>Elisir disponibili: {p.state.elixirs.map(e=>"#"+e.id+" "+elixirNames[e.kind]).join(" · ")||"nessuno"}</p>
 {p.state.elixirs.length>0&&<>{select("Elisir da consumare",drink.id,v=>setD("id",v),p.state.elixirs.map(e=>[e.id,elixirNames[e.kind]]))}
 {select("Chi beve",drink.self?"self":drink.externalDrink?"ally":"admin",v=>setDrink(s=>({...s,self:v==="self",externalDrink:v==="ally",incapacitated:v==="admin",target:v==="self"?"Me stesso":""})),[["self","Io · mia azione"],["ally","Alleato cosciente · sua azione"],["admin","Somministro a creatura incapacitata · mia azione"]])}
 {!drink.self&&textInput("Destinatario",drink.target,v=>setD("target",v))}
 {chosen?.kind==="healing"&&(drink.self&&giftEverLiving(attrs,refs)?<p>Dono degli Imperituri: 2d4 di cura massimizzati.</p>:textInput("Totale dei 2d4",drink.healingRoll,v=>setD("healingRoll",v),"number"))}
 {p.level>=9&&textInput("Reagenti Ristorativi · totale 2d6",drink.tempRoll,v=>setD("tempRoll",v),"number")}
 {chosen?.kind==="transformation"&&select("Mutamento",drink.transformation,v=>setD("transformation",v),[["aquatic","Adattamento acquatico"],["appearance","Aspetto"],["weapons","Armi naturali"]])}
 {button("CONSUMA ELISIR",disabled||!chosen,()=>{if(apply(()=>consumeElixir(attrs,{...drink,target:drink.self?"Me stesso":drink.target},refs)))setDrink(s=>({...s,id:"",healingRoll:"",tempRoll:""}));})}</>}
 {p.state.last&&<p>Ultimo elisir: {p.state.last.target} · {elixirNames[p.state.last.kind]} · {p.state.last.amount} PF curati · {p.state.last.temporary} PF temporanei</p>}
 {p.state.effects.map((r,i)=><p key={i}>{r.target} · {elixirNames[r.kind]} · {r.remaining} round {r.kind==="swiftness"?"+3 m":r.kind==="resilience"?"+1 CA":r.kind==="boldness"?"+d4 attacchi/TS":r.kind==="flight"?"volo 3 m":r.transformation??""}</p>)}
 </details>{p.level>=5&&<p>Sapiente Alchemico: scegli gli strumenti come focus nel registro del lancio, INT a un tiro di cura o danno appropriato.</p>}{p.level>=9&&<p>Ristorare Inferiore senza slot: selezionalo nel registro degli incantesimi.</p>}{p.level>=15&&<p>Resistenza ad acido e veleno, immunità ad avvelenato. Ristorare Superiore e Guarigione: un lancio gratuito ciascuno per riposo lungo.</p>}</section>;
}
const blankTarget=()=>({name:"",distance:"",save:"",mod:"",natural:"",ac:"",inCone:true,chosen:true,creature:true,self:false});
function CannonTargets({kind,targets,onChange}){
 const edit=(i,k,v)=>onChange(targets.map((r,j)=>i===j?{...r,[k]:v}:r));
 return <div className="space-y-1">{targets.map((r,i)=><div className="border p-1" key={i}>
 {textInput("Bersaglio",r.name,v=>edit(i,"name",v))}
 {textInput("Distanza dal cannone (m)",r.distance,v=>edit(i,"distance",v),"number")}
 {kind==="protector"?<>{check("Destinatario scelto",r.chosen,v=>edit(i,"chosen",v))}{check("Me stesso",r.self,v=>edit(i,"self",v))}</>:kind==="ballista"?<>{textInput("d20 effettivo",r.natural,v=>edit(i,"natural",v),"number")}{textInput("CA effettiva",r.ac,v=>edit(i,"ac",v),"number")}{check("È una creatura",r.creature,v=>edit(i,"creature",v))}</>:<>{kind==="flame"&&check("Nel cono",r.inCone,v=>edit(i,"inCone",v))}{textInput("d20 TS Destrezza",r.save,v=>edit(i,"save",v),"number")}{textInput("Modificatore TS",r.mod,v=>edit(i,"mod",v),"number")}</>}
 {(targets.length>1||["protector","explosion"].includes(kind))&&button("RIMUOVI",false,()=>onChange(targets.filter((_,j)=>i!==j)))}</div>)}{kind!=="ballista"&&targets.length<20&&button("AGGIUNGI BERSAGLIO",false,()=>onChange([...targets,blankTarget()]))}</div>;
}
function Artillerist({attrs,refs,catalog,disabled,apply}){
 const [create,setCreate]=React.useState({kind:"",size:"",legs:true,mode:"free",slot:"",space:false,distance:""}),[events,setEvents]=React.useState({}),[firearm,setFirearm]=React.useState(""),[damage,setDamage]=React.useState({id:"",amount:"",type:""}),[repair,setRepair]=React.useState({id:"",roll:"",completed:false,touch:false}),[blast,setBlast]=React.useState({id:"",distance:"",roll:"",targets:[blankTarget()]}),[distances,setDistances]=React.useState({});
 const p=cannonInfo(attrs,refs);if(!p)return null;
 const change=(setter,k,v)=>setter(s=>({...s,[k]:v})),current=c=>events[c.id]??{id:c.id,distance:"",move:"",roll:"",targets:[blankTarget()]},edit=(c,k,v)=>setEvents(s=>({...s,[c.id]:{...current(c),[k]:v}}));
 const active=p.state.cannons,ids=active.map(c=>[c.id,"#"+c.id+" "+cannonNames[c.kind]]),picked=active.filter(c=>events[c.id]?.chosen).map(c=>current(c));
 const mending=[...(catalog?.baseSpells??[]),...(catalog?.subclassSpells??[])].find(c=>["riparare","mending"].includes(c.name.toLowerCase())&&knownSpell(attrs,c,{catalog,sourceRefs:refs}));
 return <section className="space-y-2 border border-gold-deep/35 p-2 text-sm" data-testid="artificer-artillerist"><h3 className="font-heading text-gold">Artigliere</h3><p>{active.length}/{p.limit} cannoni · CA 18, PF {p.maxHP}, CD {p.dc}, attacco +{p.attack} · {p.dice}d8 danno · {p.state.usedFree?"creazione gratuita utilizzata":"creazione gratuita disponibile"}</p>
 <details><summary>Cannone Mistico · Creazione</summary><p>Strumenti da intagliatore o fabbro {p.hasTools?"presenti":"mancanti"}.</p>
 {select("Configurazione",create.kind,v=>change(setCreate,"kind",v),Object.entries(cannonNames))}
 {select("Dimensione",create.size,v=>change(setCreate,"size",v),[["tiny","Minuscolo"],["small","Piccolo"]])}
 {check("Dotato di gambe",create.legs,v=>change(setCreate,"legs",v))}
 {textInput("Distanza dallo spazio (m)",create.distance,v=>change(setCreate,"distance",v),"number")}
 {check("Spazio libero",create.space,v=>change(setCreate,"space",v))}
 {select("Costo",create.mode,v=>change(setCreate,"mode",v),[["free","Gratuito dopo riposo lungo"],["slot","Slot di livello 1 o superiore"]])}
 {create.mode==="slot"&&select("Slot",create.slot,v=>change(setCreate,"slot",v),slotsFor(attrs))}
 {button("CREA CANNONE",disabled||!p.hasTools||active.length>=p.limit,()=>apply(()=>createCannon(attrs,create,refs)))}</details>
 {active.length>0&&<details><summary>Attiva cannoni · azione bonus</summary>{active.map(c=>{const e=current(c);return <div className="space-y-1 border p-2" key={c.id}><p>#{c.id} {cannonNames[c.kind]} · {c.hp}/{c.max} PF (+{c.temporary??0} temporanei) · {c.remaining} round</p>{check("Attiva",e.chosen,v=>edit(c,"chosen",v))}{e.chosen&&<>{textInput("Distanza da me (m)",e.distance,v=>edit(c,"distance",v),"number")}{c.legs&&textInput("Movimento (m, max 4,5)",e.move,v=>edit(c,"move",v),"number")}{textInput(c.kind==="protector"?"d8":c.kind==="ballista"?p.dice+"d8, raddoppia dadi sul critico (0 se manca)":p.dice+"d8 totali",e.roll,v=>edit(c,"roll",v),"number")}<CannonTargets kind={c.kind} targets={e.targets} onChange={v=>edit(c,"targets",v)}/></>}</div>;})}
 {button("ATTIVA SELEZIONATI",disabled||!picked.length||Boolean(actionBlock(attrs,"bonus")),()=>apply(()=>activateCannons(attrs,picked,refs)))}
 {p.state.last.map((r,i)=><div key={i}>{r.kind==="explosion"?"Esplosione":cannonNames[r.kind]}: {r.targets.map(t=>t.name+" · "+(t.temporary!==undefined?t.temporary+" PF temporanei":t.damage+" danni "+t.type+(t.push?" · spinta 1,5 m":""))).join(" / ")}</div>)}</details>}
 {active.length>0&&<details><summary>Danni e riparazione</summary>{select("Cannone",damage.id,v=>change(setDamage,"id",v),ids)}{textInput("Danni subiti",damage.amount,v=>change(setDamage,"amount",v),"number")}{select("Tipo",damage.type,v=>change(setDamage,"type",v),["Acido","Contundente","Forza","Freddo","Fuoco","Fulmine","Necrotico","Perforante","Psichico","Radioso","Tagliente","Tuono","Veleno"].map(x=>[x,x]))}{button("APPLICA DANNO",disabled,()=>apply(()=>cannonDamage(attrs,damage,refs)))}{button("CONGEDA CANNONE (AZIONE)",disabled||!damage.id,()=>apply(()=>dismissCannon(attrs,damage.id,refs)))}<p>Immunità a veleno e psichico.</p>{mending&&<>{select("Riparare · cannone",repair.id,v=>change(setRepair,"id",v),ids)}{textInput("2d6",repair.roll,v=>change(setRepair,"roll",v),"number")}{check("Trucchetto completato (1 minuto)",repair.completed,v=>change(setRepair,"completed",v))}{check("Toccato",repair.touch,v=>change(setRepair,"touch",v))}{button("RIPARA",disabled,()=>apply(()=>repairCannon(attrs,{...repair,card:mending,catalog},refs)))}</>}</details>}
 {p.level>=5&&<details><summary>Arma da Fuoco Arcana</summary><p>Incidi un focus posseduto dopo riposo lungo, usando strumenti da intagliatore. Nei lanci con questo focus, un d8 di bonus a un tiro di danno.</p>{select("Focus",firearm,setFirearm,firearmOptions(attrs,refs).map(f=>[f.id,f.name]))}{button("INCIDI FOCUS",disabled||!firearm,()=>apply(()=>engraveFirearm(attrs,firearm,refs)))}{p.state.firearm&&<p>Focus inciso: {p.state.firearm.name}</p>}</details>}
 {p.level>=9&&active.length>0&&<details><summary>Cannone Esplosivo</summary>{select("Cannone",blast.id,v=>change(setBlast,"id",v),ids)}{textInput("Distanza da me (m)",blast.distance,v=>change(setBlast,"distance",v),"number")}{textInput("3d8 totali",blast.roll,v=>change(setBlast,"roll",v),"number")}<CannonTargets kind="explosion" targets={blast.targets} onChange={v=>change(setBlast,"targets",v)}/>{button("DETONA",disabled,()=>apply(()=>explodeCannon(attrs,blast,refs)))}</details>}
 {p.level>=15&&<details><summary>Posizione Fortificata</summary><p>Mezza copertura (+2 CA e TS Des) a te/alleati entro 3 m da un cannone. Non si cumula.</p>{active.map(c=><React.Fragment key={c.id}>{textInput("#"+c.id+" distanza della creatura (m)",distances[c.id],v=>setDistances(s=>({...s,[c.id]:v})),"number")}</React.Fragment>)}<p>Bonus copertura: +{cannonCover(attrs,active.map(c=>({id:c.id,distance:distances[c.id]})),refs)}</p></details>}
 </section>;
}
export default function ArtificerSpecialtiesPanel({attrs,refs,catalog,disabled,onChange}){
 const [tool,setTool]=React.useState("");
 if(!["alchemist","artillerist","smith","armorer"].some(k=>specialty(attrs,k,refs)))return null;
 const apply=fn=>{try{onChange(fn());return true;}catch(e){toast.error(e.message);return false;}};
 let training=[];try{training=specialtyTrainingOptions(attrs,refs);if(specialty(attrs,"alchemist",refs))elixirInfo(attrs,refs);if(specialty(attrs,"artillerist",refs))cannonInfo(attrs,refs);}catch(e){return <p role="alert">{e.message}</p>;}
 return <>{training.length>0&&<div className="border p-2">{select("Nuova competenza da specialista",tool,setTool,training.map(t=>[t,t]))}{button("APPRENDI",disabled||!tool,()=>apply(()=>learnSpecialtyTool(attrs,tool,refs)))}</div>}
 <ArtificerArmorSmithPanel attrs={attrs} refs={refs} catalog={catalog} disabled={disabled} onChange={onChange}/><Alchemist attrs={attrs} refs={refs} disabled={disabled} apply={apply}/><Artillerist attrs={attrs} refs={refs} catalog={catalog} disabled={disabled} apply={apply}/></>;
}
