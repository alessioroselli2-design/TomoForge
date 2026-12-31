import {totemElkSpeed,totemFlight} from "@/lib/totemBarbarian";
import {umbralActive} from "@/lib/shadowSorcery";
import {armorSpeed} from "@/lib/artificerArmorSmith";
import {elixirSpeed} from "@/lib/artificerSpecialties";
import {ghostWalkActive} from "@/lib/phantomRules";
import {thief,thiefSecondPending,thiefState} from "@/lib/thiefRules";
import {drunkenSpeed} from "@/lib/drunkenMonk";
import {swordsSpeed} from "@/lib/swordsBard";
import {scoutSpeed} from "@/lib/scoutRogue";
import {gloomSpeed} from "@/lib/gloomStalker";
import {bladesongSpeed} from "@/lib/bladesinger";
import {stoneSpeedBonus} from "@/lib/transmuterRules";
import WildWebPanel from "@/components/WildWebPanel";
import WildAttackPanel from "@/components/WildAttackPanel";
import {activeWildForm} from "@/lib/wildShapeRules";
import {jumpPlan,standUpCost,terrainMovementCost} from "@/lib/movementRules";
import {hasAdvanceFeat} from "@/lib/abilityAdvance";
import {survivorEligible,championTurnStart} from "@/lib/advancedClassRules";
import React from "react";
import {Button} from "@/components/ui/button";
import {Swords,Shield} from "lucide-react";
import {toast} from "sonner";
import CombatAttackPanel from "@/components/CombatAttackPanel";
import {actionBlock,turnState,consumeTurnAction,gameRuleset,recordDashAction} from "@/lib/turnActions";
import {classIncapacitated} from "@/lib/classFeatures";
import {nextRound,spellCastBlock,activeEffects} from "@/lib/characterLivingCards";

// Choose a concrete action performed at the table, never an action-budget checkbox.
const commonActions=["Scatto","Disimpegno","Schivata","Aiuto","Nascondersi","Cercare","Preparare","Usare un oggetto"];
export default function TurnActionsPanel({attributes,sourceRefs,disabled,onChange,catalog,dynamic,compact=false,showAttack=true}){
 const [notice,setNotice]=React.useState(""),[jumpKind,setJumpKind]=React.useState("long"),[runUp,setRunUp]=React.useState(""),[remainingMove,setRemainingMove]=React.useState("");
 let movement=null;try{movement=jumpPlan(attributes,{kind:jumpKind,runUp,remaining:remainingMove},sourceRefs,dynamic);}catch{}
 const [terrain,setTerrain]=React.useState("normal"),[distance,setDistance]=React.useState(""),[climbing,setClimbing]=React.useState(false),[phasing,setPhasing]=React.useState(false);
 let terrainCost=null;try{terrainCost=terrainMovementCost(attributes,{terrain,distance,climbing,phasing:(ghostWalkActive(attributes,sourceRefs)||umbralActive(attributes,sourceRefs))&&phasing},sourceRefs);}catch{}
 const wild=activeWildForm(attributes),speed=String(wild?wild.form.speed.split(", ")[0]:attributes.velocita??"").match(/^(\d+(?:[.,]\d+)?)\s*(?:m|metri)?$/i)?.[1],baseSpeed=speed?Number(speed.replace(",",".")):null;let stoneSpeed=0;try{stoneSpeed=stoneSpeedBonus(attributes,sourceRefs);}catch{}const songSpeed=bladesongSpeed(attributes,sourceRefs,dynamic),effectiveSpeed=baseSpeed===null?null:baseSpeed+armorSpeed(attributes,sourceRefs)+elixirSpeed(attributes,sourceRefs)+stoneSpeed+songSpeed+gloomSpeed(attributes,sourceRefs)+scoutSpeed(attributes,sourceRefs)+swordsSpeed(attributes,sourceRefs)+drunkenSpeed(attributes,sourceRefs)+totemElkSpeed(attributes,catalog,sourceRefs,dynamic),standCost=standUpCost(attributes,effectiveSpeed,sourceRefs);
 let turn,concentration,incapacity="",error="",extraPending=false,extraUsed=false;
 try{turn=turnState(attributes);concentration=activeEffects(attributes).find(r=>r.concentration);incapacity=spellCastBlock(attributes);extraPending=thiefSecondPending(attributes,sourceRefs);extraUsed=Boolean(thief(attributes,sourceRefs)&&thiefState(attributes).reflex?.status==="used");}catch(e){error=e.message;}
 const apply=(fn,message="")=>{if(disabled||error)return;try{onChange(fn(attributes));setNotice(message);}catch(e){toast.error(e.message);}};
 const unavailable=disabled||Boolean(error)||classIncapacitated(attributes);
 const actionUnavailable=unavailable||Boolean(turn&&actionBlock(attributes,"action"));
 const reactionUnavailable=unavailable||Boolean(turn&&actionBlock(attributes,"reaction"));
 return <section className={compact?"space-y-2 border border-gold-deep/65 bg-obsidian/50 p-2.5":"space-y-3 border border-gold-deep/65 bg-obsidian/50 p-3 sm:p-4"} data-testid="turn-actions">
  <div className="flex items-center justify-between gap-2"><h3 className="flex items-center gap-2 font-heading text-base sm:text-lg text-gold"><Swords className="h-4 w-4"/> Turno{turn?" "+turn.round:""}</h3>{extraUsed&&<span className="text-xs text-gold">Turno aggiuntivo registrato</span>}<span className="text-xs text-muted-foreground">5e {gameRuleset(attributes,sourceRefs)}</span></div>
  {error?<p role="alert" className="text-sm text-amber-200">{error}</p>:<>
   <div hidden={!showAttack} className="space-y-2">
    {wild?<WildAttackPanel key={wild.form.id+":"+turn.round} attrs={attributes} refs={sourceRefs} classCatalog={catalog} dynamic={dynamic} disabled={disabled} onChange={onChange}/>:<CombatAttackPanel key={turn.round} attributes={attributes} sourceRefs={sourceRefs} catalog={catalog} dynamic={dynamic} disabled={disabled} onChange={onChange}/>}
    <WildWebPanel attrs={attributes} refs={sourceRefs} disabled={disabled} onChange={onChange}/>
    {gameRuleset(attributes,sourceRefs)==="2014"&&<details className="border border-gold-deep/30 p-2 space-y-2"><summary className="cursor-pointer text-sm text-gold">Movimento e salti</summary><label className="block text-xs">Tipo di salto<select className="w-full min-h-11 bg-input border p-2 text-base" value={jumpKind} onChange={e=>setJumpKind(e.target.value)}><option value="long">In lungo</option><option value="high">In alto</option></select></label><div className="grid grid-cols-2 gap-2"><label className="block text-xs">Rincorsa (m)<input className="w-full min-h-11 bg-input border p-2 text-base" type="number" min="0" step="0.5" value={runUp} onChange={e=>setRunUp(e.target.value)}/></label><label className="block text-xs">Movimento rimasto (m)<input className="w-full min-h-11 bg-input border p-2 text-base" type="number" min="0" step="0.5" value={remainingMove} onChange={e=>setRemainingMove(e.target.value)}/></label></div>{movement&&<p className="text-sm text-gold">Salto massimo: {movement.maximum} m{movement.championBonus>0?" · Atleta Straordinario +"+movement.championBonus+" m":""}{movement.thiefBonus>0?" · Lavoro al Secondo Piano +"+movement.thiefBonus+" m":""}{movement.totemBonus?" · Spirito della Tigre":""}{movement.wind?" · Passo del Vento":""}</p>}{songSpeed>0&&effectiveSpeed!==null&&<p className="text-sm text-gold">Velocità effettiva: {effectiveSpeed} m · Melodia della Lama +3 m.</p>}{stoneSpeed>0&&effectiveSpeed!==null&&<p className="text-sm text-gold">Velocità effettiva: {effectiveSpeed} m · Pietra del Trasmutatore +{stoneSpeed} m.</p>}{scoutSpeed(attributes,sourceRefs)>0&&effectiveSpeed!==null&&<p className="text-sm text-gold">Velocità effettiva: {effectiveSpeed} m · Mobilità Superiore +3 m.</p>}{swordsSpeed(attributes,sourceRefs)>0&&effectiveSpeed!==null&&<p className="text-sm text-gold">Velocità effettiva: {effectiveSpeed} m · Virtuosismo della Lama +3 m.</p>}{drunkenSpeed(attributes,sourceRefs)>0&&effectiveSpeed!==null&&<p className="text-sm text-gold">Velocità effettiva: {effectiveSpeed} m · Tecnica dell’Ubriaco +3 m e Disimpegno.</p>}{totemElkSpeed(attributes,catalog,sourceRefs,dynamic)>0&&effectiveSpeed!==null&&<p className="text-sm text-gold">Velocità effettiva: {effectiveSpeed} m · Spirito dell’Alce +4,5 m.</p>}{totemFlight(attributes,sourceRefs)&&effectiveSpeed!==null&&<p className="text-sm text-gold">Volo totemico: {effectiveSpeed} m; termina su un supporto o registrare la caduta.</p>}{standCost!==null&&<p className="text-xs">Rialzarsi da prono: {standCost} m di movimento.</p>}{hasAdvanceFeat(attributes,"athlete")&&<p className="text-xs text-gold">Atleta: arrampicarsi non costa movimento extra.</p>}<label className="block text-xs">Tipo di terreno<select className="w-full min-h-11 bg-input border p-2 text-base" value={terrain} onChange={e=>setTerrain(e.target.value)}><option value="normal">Normale</option><option value="nonmagical">Difficile non magico</option><option value="magical">Difficile magico</option></select></label>{(ghostWalkActive(attributes,sourceRefs)||umbralActive(attributes,sourceRefs))&&<label className="block text-xs"><input type="checkbox" checked={phasing} onChange={e=>setPhasing(e.target.checked)}/> Attraversamento spettrale (terreno difficile)</label>}{thief(attributes,sourceRefs)&&<label className="block text-xs"><input type="checkbox" checked={climbing} onChange={e=>setClimbing(e.target.checked)}/> Arrampicata · nessun costo extra da Furfante</label>}<label className="block text-xs">Distanza sul terreno (m)<input className="w-full min-h-11 bg-input border p-2 text-base" type="number" min="0" step="0.5" value={distance} onChange={e=>setDistance(e.target.value)}/></label>{terrainCost&&<p className="text-sm text-gold">Costo del movimento: {terrainCost.cost} m{terrainCost.benefit?" · "+terrainCost.benefit:""}</p>}</details>}
    <details className="border border-gold-deep/30 p-2">
     <summary className="cursor-pointer text-sm text-gold">Altre azioni</summary>
     <div className="mt-2 grid grid-cols-2 gap-1.5">
      {commonActions.map(label=><Button type="button" key={label} variant="outline" className="min-h-11 whitespace-normal px-1.5 text-xs" disabled={actionUnavailable} onClick={()=>apply(a=>label==="Scatto"?recordDashAction(a):consumeTurnAction(a,"action"),label+" registrato")}>{label}</Button>)}
     </div>
    </details>
   </div>
   {survivorEligible(attributes,sourceRefs)&&!turn.survivorStarted&&<Button type="button" className="w-full" variant="outline" disabled={disabled||Boolean(dynamic?.enabled&&dynamic.status!=="ready")} onClick={()=>apply(a=>championTurnStart(a,sourceRefs,dynamic),"Inizio turno registrato")}>INIZIA TURNO</Button>}
   {incapacity&&<p className="text-sm text-amber-200">{incapacity}</p>}
   {notice&&<p role="status" className="text-xs text-gold">{notice}</p>}
   <div className="flex items-center justify-between gap-2 border-t border-gold-deep/30 pt-2">
    <div className="min-w-0 text-xs sm:text-sm"><span className="text-gold">Concentrazione: </span>{concentration?concentration.name:"Libera"}</div>
    <Button type="button" data-testid="turn-reaction" variant="outline" title="Registra una reazione effettuata al tavolo" aria-label="Registra reazione al tavolo" className="shrink-0 min-h-11 px-2 text-xs" disabled={reactionUnavailable} onClick={()=>apply(a=>consumeTurnAction(a,"reaction"),"Reazione registrata")}><Shield className="w-4 h-4 mr-1"/>{turn.reaction?"Reazione usata":"Reazione"}</Button>
   </div>
   <Button type="button" data-testid="turn-next-round" variant={compact?"default":"outline"} className={compact?"w-full min-h-11 bg-gold text-obsidian":"w-full"} disabled={disabled} onClick={()=>extraPending?document.querySelector('[data-testid="thief-panel"]')?.scrollIntoView?.({behavior:"smooth",block:"center"}):apply(a=>nextRound(a,sourceRefs,dynamic))}>{extraPending?"RIFLESSI DA FURFANTE · VAI AL PANNELLO":compact?"TERMINA TURNO":"AVANZA DI UN ROUND"}</Button>
  </>}
 </section>;
}
