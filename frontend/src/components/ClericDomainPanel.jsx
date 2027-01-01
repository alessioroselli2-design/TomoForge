import ArcanaPanel from "./ArcanaPanel";
import BlessedStrikesPanel from "@/components/BlessedStrikesPanel";
import ForgeArtisanPanel from "./ForgeArtisanPanel";
import ClericNatureLightPanel from "./ClericNatureLightPanel";
import TempestClericPanel from "./TempestClericPanel";
import GraveClericPanel from "./GraveClericPanel";
import KnowledgeClericPanel from "./KnowledgeClericPanel";
import TrickeryClericPanel from "./TrickeryClericPanel";
import DeathClericPanel from "./DeathClericPanel";
import OrderClericPanel from "./OrderClericPanel";
import ClericTrainingPanel from "./ClericTrainingPanel";
import PeaceClericPanel from "./PeaceClericPanel";
import TwilightClericPanel from "./TwilightClericPanel";
import {forgeBlessingState,forgeTargets,blessForgeItem} from "@/lib/clericForge";
import {classState} from "@/lib/classFeatures";
import ClericReactionsPanel from "./ClericReactionsPanel";
import React from "react";
import {Button} from "@/components/ui/button";
import {toast} from "sonner";
import {clericDomain,clericStrikeCandidates,clericDivineStrike} from "@/lib/clericDomainRules";
import {attackLedger} from "@/lib/combatActions";
const field="w-full bg-input border p-2 min-h-11";
export default function ClericDomainPanel({attrs,refs,disabled,onChange,dynamic,catalog}){
 const [orderTarget,setOrderTarget]=React.useState("");
 const [forgeItem,setForgeItem]=React.useState("");
 const [index,setIndex]=React.useState(""),[type,setType]=React.useState(""),[rolls,setRolls]=React.useState({});
 const c=clericDomain(attrs,refs);if(!c)return null;
 let candidates,last,forge,forgeOptions,forgeWindow;try{forge=forgeBlessingState(attrs);forgeOptions=forgeTargets(attrs,dynamic,catalog,refs);forgeWindow=classState(attrs).long;candidates=clericStrikeCandidates(attrs,refs);last=attackLedger(attrs).find(r=>r.clericDivineStrike)?.clericDivineStrike;}catch(e){return <p role="alert">{e.message}</p>;}
 const hit=candidates.find(r=>String(r.index)===index),chosen=hit?.types.length===1?hit.types[0]:type;
 return <section className="space-y-2 border border-gold-deep/35 p-2 text-sm" data-testid="cleric-domain-panel"><h3 className="font-heading text-gold">Privilegi del dominio</h3>
 {attrs.colpi_benedetti_gioco!==true&&c.level>=8&&["knowledge","light","grave","peace","arcana"].includes(c.domain)&&<p>Incantesimi Potenti: il modificatore di Saggezza ai danni dei trucchetti da Chierico si applica nel grimorio.</p>}
 {attrs.colpi_benedetti_gioco!==true&&c.level>=8&&!["knowledge","light","grave","peace","arcana"].includes(c.domain)&&<details><summary>Colpo Divino</summary><p>Una volta nel tuo turno dopo un colpo con arma contro una creatura: {c.level>=14?"2d8":"1d8"}, dadi raddoppiati al critico.</p><label className="block">Colpo registrato<select className={field} value={index} onChange={e=>{setIndex(e.target.value);setType("");setRolls({});setOrderTarget("");}}><option value="">Scegli</option>{candidates.map(r=><option key={r.index} value={r.index}>{r.weapon} · #{r.index+1}</option>)}</select></label>{hit&&<>{hit.types.length>1&&<label className="block">Tipo di danno<select className={field} value={type} onChange={e=>setType(e.target.value)}><option value="">Scegli</option>{hit.types.map(t=><option key={t}>{t}</option>)}</select></label>}{Array.from({length:hit.dice},(_,i)=><label className="block" key={i}>d8 · {i+1}<input type="number" min="1" max="8" className={field} value={rolls[i]??""} onChange={e=>setRolls(r=>({...r,[i]:e.target.value}))}/></label>)}{c.domain==="order"&&c.level>=17&&<label className="block">Ira dell’Ordine · creatura da maledire (opzionale)<input className={field} value={orderTarget} onChange={e=>setOrderTarget(e.target.value)}/></label>}<Button type="button" disabled={disabled||!chosen||Array.from({length:hit.dice},(_,i)=>rolls[i]).some(v=>!v)} onClick={()=>{try{onChange(clericDivineStrike(attrs,{index,type:chosen,rolls:Array.from({length:hit.dice},(_,i)=>rolls[i]),orderTarget},refs));setIndex("");setRolls({});setType("");setOrderTarget("");}catch(e){toast.error(e.message);}}}>REGISTRA COLPO DIVINO</Button></>}{last&&<p>{last.damage} danni {last.type} aggiuntivi registrati.</p>}</details>}
 <BlessedStrikesPanel attrs={attrs} refs={refs} disabled={disabled} onChange={onChange}/>
 {c.domain==="forge"&&<details><summary>Benedizione della Forgia</summary><p>Al termine del riposo lungo, +1 CA a un’armatura o +1 al tiro per colpire e ai danni di un’arma non magica. Il bonus rende magico l’oggetto e termina al prossimo riposo lungo o alla morte.</p>{forge?<p>Benedetta: {forge.name}.</p>:<><label className="block">Oggetto equipaggiato verificato<select className={field} value={forgeItem} onChange={e=>setForgeItem(e.target.value)}><option value="">Scegli</option>{forgeOptions.map(r=><option key={r.card_id} value={r.card_id}>{r.name}</option>)}</select></label><Button type="button" disabled={disabled||!forgeWindow||!forgeItem} onClick={()=>{try{onChange(blessForgeItem(attrs,forgeItem,dynamic,catalog,refs));setForgeItem("");}catch(e){toast.error(e.message);}}}>BENEDICI OGGETTO</Button>{!forgeWindow&&<p>Disponibile al termine del riposo lungo.</p>}</>}</details>}
 <ForgeArtisanPanel attrs={attrs} refs={refs} disabled={disabled} onChange={onChange}/>
 <ArcanaPanel attrs={attrs} refs={refs} catalog={catalog} disabled={disabled} onChange={onChange}/>
 <ClericTrainingPanel attrs={attrs} refs={refs} catalog={catalog} disabled={disabled} onChange={onChange}/>
 <ClericNatureLightPanel attrs={attrs} refs={refs} disabled={disabled} onChange={onChange}/>
 <TempestClericPanel attrs={attrs} refs={refs} dynamic={dynamic} catalog={catalog} disabled={disabled} onChange={onChange}/>
 <GraveClericPanel attrs={attrs} refs={refs} disabled={disabled} onChange={onChange}/>
 <KnowledgeClericPanel attrs={attrs} refs={refs} catalog={catalog} dynamic={dynamic} disabled={disabled} onChange={onChange}/>
 <TrickeryClericPanel attrs={attrs} refs={refs} disabled={disabled} onChange={onChange}/>
 <DeathClericPanel attrs={attrs} refs={refs} disabled={disabled} onChange={onChange}/>
 <OrderClericPanel attrs={attrs} refs={refs} disabled={disabled} onChange={onChange}/>
 <PeaceClericPanel attrs={attrs} refs={refs} dynamic={dynamic} catalog={catalog} disabled={disabled} onChange={onChange}/>
 <TwilightClericPanel attrs={attrs} refs={refs} dynamic={dynamic} catalog={catalog} disabled={disabled} onChange={onChange}/>
 <ClericReactionsPanel attrs={attrs} refs={refs} disabled={disabled} onChange={onChange}/>
 </section>;
}
