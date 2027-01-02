import {dodgeActive,recordDodgeAction} from "@/lib/dodgeRules";
import GoodberryPanel from "@/components/GoodberryPanel";
import {walkingStatus,recordWalkingMovement,walkingJumpPlan} from "@/lib/walkingLedger";
import {giftDepthsKnown} from "@/lib/warlockSenses";
import TableCombatFeatPanel from "@/components/TableCombatFeatPanel";
import RemainingMagicPanel from "@/components/RemainingMagicPanel";
import StrixhavenPanel from "@/components/StrixhavenPanel";
import HighSorceryPanel from "@/components/HighSorceryPanel";
import CampaignBonusPanel from "@/components/CampaignBonusPanel";
import PlanarFeatPanel from "@/components/PlanarFeatPanel";
import {travelSelfBonuses,waterBreathingActive} from "@/lib/travelSpellRules";
import {classMovementBonuses,movementBaseKnown,movementRestriction} from "@/lib/classMovementSpeed";
import {currentWalkingSpeed} from "@/lib/effectiveMovement";
import MonkSurfacePanel from "./MonkSurfacePanel";
import {deftRoving} from "@/lib/deftExplorer";
import SteadyAimPanel from "./SteadyAimPanel";
import {dragonWings} from "@/lib/ascendantDragonMonk";
import {totemElkSpeed,totemFlight} from "@/lib/totemBarbarian";
import {umbralActive} from "@/lib/shadowSorcery";
import {ghostWalkActive} from "@/lib/phantomRules";
import {thief,thiefSecondPending,thiefState} from "@/lib/thiefRules";
import {drunkenSpeed} from "@/lib/drunkenMonk";
import {swordsSpeed} from "@/lib/swordsBard";
import {scoutSpeed} from "@/lib/scoutRogue";
import {bladesongSpeed} from "@/lib/bladesinger";
import {stoneSpeedBonus} from "@/lib/transmuterRules";
import WildWebPanel from "@/components/WildWebPanel";
import WildAttackPanel from "@/components/WildAttackPanel";
import {activeWildForm} from "@/lib/wildShapeRules";
import {standUpCost,terrainMovementCost} from "@/lib/movementRules";
import {hasAdvanceFeat} from "@/lib/abilityAdvance";
import {survivorEligible,championTurnStart} from "@/lib/advancedClassRules";
import React from "react";
import {Button} from "@/components/ui/button";
import {Swords,Shield} from "lucide-react";
import {toast} from "sonner";
import CombatAttackPanel from "@/components/CombatAttackPanel";
import {actionBlock,turnState,consumeTurnAction,gameRuleset,recordDashAction,recordDisengageAction,turnDashBudget,turnDisengaged} from "@/lib/turnActions";
import {classIncapacitated} from "@/lib/classFeatures";
import {nextRound,spellCastBlock,activeEffects,endEffect} from "@/lib/characterLivingCards";

// Choose a concrete action performed at the table, never an action-budget checkbox.
const commonActions=["Scatto","Disimpegno","Schivata","Aiuto","Nascondersi","Cercare","Preparare","Usare un oggetto"];
export default function TurnActionsPanel({attributes,sourceRefs,disabled,onChange,catalog,dynamic,compact=false,showAttack=true}){
 const [notice,setNotice]=React.useState(""),[jumpKind,setJumpKind]=React.useState("long"),[runUp,setRunUp]=React.useState(""),[remainingMove,setRemainingMove]=React.useState("");
 const [otherMovement,setOtherMovement]=React.useState("0");
 const [terrain,setTerrain]=React.useState("normal"),[distance,setDistance]=React.useState(""),[climbing,setClimbing]=React.useState(false),[swimming,setSwimming]=React.useState(false),[phasing,setPhasing]=React.useState(false);
 let terrainCost=null;try{terrainCost=terrainMovementCost(attributes,{terrain,distance,climbing,swimming,phasing:(ghostWalkActive(attributes,sourceRefs)||umbralActive(attributes,sourceRefs))&&phasing},sourceRefs);}catch{}
 const wild=activeWildForm(attributes),classMove=classMovementBonuses(attributes,sourceRefs,dynamic,catalog),restriction=movementRestriction(attributes,sourceRefs);let stoneSpeed=0;try{stoneSpeed=stoneSpeedBonus(attributes,sourceRefs);}catch{}const songSpeed=bladesongSpeed(attributes,sourceRefs,dynamic),effectiveSpeed=currentWalkingSpeed(attributes,sourceRefs,dynamic,catalog),standCost=standUpCost(attributes,effectiveSpeed,sourceRefs);
 let turn,concentration,incapacity="",error="",extraPending=false,extraUsed=false;
 try{turn=turnState(attributes);concentration=activeEffects(attributes).find(r=>r.concentration);incapacity=spellCastBlock(attributes);extraPending=thiefSecondPending(attributes,sourceRefs);extraUsed=Boolean(thief(attributes,sourceRefs)&&thiefState(attributes).reflex?.status==="used");}catch(e){error=e.message;}
 const apply=(fn,message="")=>{if(disabled||error)return;try{onChange(fn(attributes));setNotice(message);}catch(e){toast.error(e.message);}};
 let walking=null,walkingPatch=null;try{walking=walkingStatus(attributes,sourceRefs,dynamic,catalog,effectiveSpeed);if(!climbing&&!swimming&&String(distance).trim()!=="")walkingPatch=recordWalkingMovement(attributes,{distance,terrain,phasing:(ghostWalkActive(attributes,sourceRefs)||umbralActive(attributes,sourceRefs))&&phasing,otherSpent:otherMovement},sourceRefs,dynamic,catalog);}catch{}
 React.useEffect(()=>{setRunUp("");setRemainingMove("");},[turn?.round]);
 let movement=null;try{movement=walkingJumpPlan(attributes,{kind:jumpKind,runUp,remaining:remainingMove},sourceRefs,dynamic,catalog,effectiveSpeed);}catch{}
 const unavailable=disabled||Boolean(error)||classIncapacitated(attributes);
 const actionUnavailable=unavailable||Boolean(turn&&actionBlock(attributes,"action"));
 const reactionUnavailable=unavailable||Boolean(turn&&actionBlock(attributes,"reaction"));
 return <section className={compact?"space-y-2 border border-gold-deep/65 bg-obsidian/50 p-2.5":"space-y-3 border border-gold-deep/65 bg-obsidian/50 p-3 sm:p-4"} data-testid="turn-actions">
  <div className="flex items-center justify-between gap-2"><h3 className="flex items-center gap-2 font-heading text-base sm:text-lg text-gold"><Swords className="h-4 w-4"/> Turno{turn?" "+turn.round:""}</h3>{extraUsed&&<span className="text-xs text-gold">Turno aggiuntivo registrato</span>}<span className="text-xs text-muted-foreground">5e {gameRuleset(attributes,sourceRefs)}</span></div>
  {error?<p role="alert" className="text-sm text-amber-200">{error}</p>:<>
   {dodgeActive(attributes,sourceRefs,dynamic,catalog)&&<p data-testid="dodge-active" className="text-sm text-gold">Schivata attiva: vantaggio ai TS Destrezza, svantaggio agli attacchi visibili fino al prossimo turno.</p>}
   <TableCombatFeatPanel attrs={attributes} refs={sourceRefs} catalog={catalog} disabled={disabled} onChange={onChange}/>
   <RemainingMagicPanel attrs={attributes} refs={sourceRefs} catalog={catalog} disabled={disabled} onChange={onChange}/>
   <GoodberryPanel attrs={attributes} refs={sourceRefs} disabled={disabled} onChange={onChange}/>
   <StrixhavenPanel attrs={attributes} refs={sourceRefs} catalog={catalog} disabled={disabled} onChange={onChange}/>
   <HighSorceryPanel attrs={attributes} refs={sourceRefs} catalog={catalog} disabled={disabled} onChange={onChange}/>
   <CampaignBonusPanel attrs={attributes} refs={sourceRefs} catalog={catalog} disabled={disabled} onChange={onChange}/>
   <PlanarFeatPanel attrs={attributes} refs={sourceRefs} catalog={catalog} dynamic={dynamic} disabled={disabled} onChange={onChange}/>
   <div hidden={!showAttack} className="space-y-2">
    <SteadyAimPanel attrs={attributes} refs={sourceRefs} disabled={disabled} onChange={onChange}/>
    {wild?<WildAttackPanel key={wild.form.id+":"+turn.round} attrs={attributes} refs={sourceRefs} classCatalog={catalog} dynamic={dynamic} disabled={disabled} onChange={onChange}/>:<CombatAttackPanel key={turn.round} attributes={attributes} sourceRefs={sourceRefs} catalog={catalog} dynamic={dynamic} disabled={disabled} onChange={onChange}/>}
    <WildWebPanel attrs={attributes} refs={sourceRefs} disabled={disabled} onChange={onChange}/>
    {turnDashBudget(attributes,effectiveSpeed)?.count>0&&<p data-testid="turn-dash-budget" className="text-sm text-gold">Scatto: movimento disponibile nel turno {turnDashBudget(attributes,effectiveSpeed).budget} m prima del movimento già speso.</p>}
    {turnDisengaged(attributes)&&<p data-testid="turn-disengage" className="text-sm text-gold">Disimpegno: il movimento non provoca normali attacchi di opportunità per il resto del turno.</p>}
    {turn.cunning?.kind==="hide"&&<p data-testid="cunning-hide-turn" className="text-sm text-gold">Azione Scaltra: {turn.cunning.pending?"completa la prova di Furtività nel pannello Prove":"tentativo registrato contro "+turn.cunning.result.target+" · "+(turn.cunning.result.success?"riuscito":"fallito")}</p>}
    {turn.instinctivePounce&&<p className="text-sm text-gold">Balzo Istintivo: {turn.instinctivePounce.meters} m di movimento aggiuntivo registrato entrando in ira.</p>}
    {gameRuleset(attributes,sourceRefs)==="2014"&&<details className="border border-gold-deep/30 p-2 space-y-2"><summary className="cursor-pointer text-sm text-gold">Movimento e salti</summary><label className="block text-xs">Tipo di salto<select className="w-full min-h-11 bg-input border p-2 text-base" value={jumpKind} onChange={e=>setJumpKind(e.target.value)}><option value="long">In lungo</option><option value="high">In alto</option></select></label><div className="grid grid-cols-2 gap-2"><label className="block text-xs">Rincorsa (m)<input className="w-full min-h-11 bg-input border p-2 text-base" type="number" min="0" step="0.5" value={runUp} onChange={e=>setRunUp(e.target.value)}/></label><label className="block text-xs">Movimento rimasto (m)<input className="w-full min-h-11 bg-input border p-2 text-base" type="number" min="0" step="0.5" value={remainingMove} placeholder={walking?.remaining==null?"Da indicare":String(walking.remaining)} onChange={e=>setRemainingMove(e.target.value)}/></label></div>{walking?.remaining!=null&&<p data-testid="jump-budget" className="text-xs text-muted-foreground">Dal registro: {walking.remaining} m rimasti. Registra prima la rincorsa; il valore dichiarato può ridurre, non aumentare, il limite.</p>}{movement&&<p className="text-sm text-gold">Salto massimo: {movement.maximum} m{movement.championBonus>0?" · Atleta Straordinario +"+movement.championBonus+" m":""}{movement.thiefBonus>0?" · Lavoro al Secondo Piano +"+movement.thiefBonus+" m":""}{movement.totemBonus?" · Spirito della Tigre":""}{movement.wind?" · Passo del Vento":""}</p>}{restriction.reason&&<p className="text-xs text-gold" data-testid="movement-restricted">{restriction.reason} · {effectiveSpeed===null?"Velocità non verificabile":"Velocità effettiva: "+effectiveSpeed+" m"}</p>}{travelSelfBonuses(attributes,sourceRefs).speed>0&&effectiveSpeed!==null&&<p data-testid="travel-speed" className="text-sm text-gold">Velocità effettiva: {effectiveSpeed} m · Passo Veloce +3 m.</p>}{movementBaseKnown(attributes)&&classMove.total>0&&effectiveSpeed!==null&&<p className="text-sm text-gold">Velocità effettiva: {effectiveSpeed} m ·{classMove.monk>0?" Movimento senza Armatura +"+classMove.monk+" m":""}{classMove.barbarian>0?" Movimento Veloce +"+classMove.barbarian+" m":""}{classMove.propulsion>0?" Armatura a Propulsione Arcana +"+classMove.propulsion+" m":""}</p>}{movementBaseKnown(attributes)&&classMove.unknown&&<p className="text-xs text-amber-200">Velocità non verificabile prima della verifica dell’equipaggiamento.</p>}{deftRoving(attributes,sourceRefs)&&effectiveSpeed!==null&&<p className="text-sm text-gold">Girovago: camminare, scalare e nuotare {effectiveSpeed} m · +1,5 m.</p>}{songSpeed>0&&effectiveSpeed!==null&&<p className="text-sm text-gold">Velocità effettiva: {effectiveSpeed} m · Melodia della Lama +3 m.</p>}{stoneSpeed>0&&effectiveSpeed!==null&&<p className="text-sm text-gold">Velocità effettiva: {effectiveSpeed} m · Pietra del Trasmutatore +{stoneSpeed} m.</p>}{scoutSpeed(attributes,sourceRefs)>0&&effectiveSpeed!==null&&<p className="text-sm text-gold">Velocità effettiva: {effectiveSpeed} m · Mobilità Superiore +3 m.</p>}{swordsSpeed(attributes,sourceRefs)>0&&effectiveSpeed!==null&&<p className="text-sm text-gold">Velocità effettiva: {effectiveSpeed} m · Virtuosismo della Lama +3 m.</p>}{drunkenSpeed(attributes,sourceRefs)>0&&effectiveSpeed!==null&&<p className="text-sm text-gold">Velocità effettiva: {effectiveSpeed} m · Tecnica dell’Ubriaco +3 m e Disimpegno.</p>}{totemElkSpeed(attributes,catalog,sourceRefs,dynamic)>0&&effectiveSpeed!==null&&<p className="text-sm text-gold">Velocità effettiva: {effectiveSpeed} m · Spirito dell’Alce +4,5 m.</p>}{dragonWings(attributes,sourceRefs)&&effectiveSpeed!==null&&<p className="text-sm text-gold">Ali Spiegate: {effectiveSpeed} m di volo fino a fine turno.</p>}{totemFlight(attributes,sourceRefs)&&effectiveSpeed!==null&&<p className="text-sm text-gold">Volo totemico: {effectiveSpeed} m; termina su un supporto o registrare la caduta.</p>}{standCost!==null&&<p className="text-xs">Rialzarsi da prono: {standCost} m di movimento.</p>}{hasAdvanceFeat(attributes,"athlete")&&<p className="text-xs text-gold">Atleta: arrampicarsi non costa movimento extra.</p>}<label className="block text-xs">Tipo di terreno<select className="w-full min-h-11 bg-input border p-2 text-base" value={terrain} onChange={e=>setTerrain(e.target.value)}><option value="normal">Normale</option><option value="nonmagical">Difficile non magico</option><option value="magical">Difficile magico</option></select></label>{(ghostWalkActive(attributes,sourceRefs)||umbralActive(attributes,sourceRefs))&&<label className="block text-xs"><input type="checkbox" checked={phasing} onChange={e=>setPhasing(e.target.checked)}/> Attraversamento spettrale (terreno difficile)</label>}{(thief(attributes,sourceRefs)||deftRoving(attributes,sourceRefs))&&<label className="block text-xs"><input type="checkbox" checked={climbing} onChange={e=>{setClimbing(e.target.checked);if(e.target.checked)setSwimming(false);}}/> Arrampicata · nessun costo extra</label>}<label className="block text-xs"><input type="checkbox" checked={swimming} onChange={e=>{setSwimming(e.target.checked);if(e.target.checked){setClimbing(false);setPhasing(false);}}}/> Movimento a nuoto</label>{giftDepthsKnown(attributes,sourceRefs)&&<p className="text-sm text-gold">Dono delle Profondità · respiri sott’acqua; velocità di nuoto {effectiveSpeed??"—"} m (pari alla velocità sul terreno).</p>}{!giftDepthsKnown(attributes,sourceRefs)&&waterBreathingActive(attributes,sourceRefs)&&<p className="text-sm text-gold">Respirare Sott’Acqua · puoi respirare sott’acqua finché dura l’incantesimo.</p>}<label className="block text-xs">Distanza sul terreno (m)<input className="w-full min-h-11 bg-input border p-2 text-base" type="number" min="0" step="0.5" value={distance} onChange={e=>setDistance(e.target.value)}/></label>{terrainCost&&<p className="text-sm text-gold">Costo del movimento: {terrainCost.cost} m{terrainCost.benefit?" · "+terrainCost.benefit:""}</p>}
 {walking&&<div data-testid="walking-ledger" className="space-y-2 border border-gold-deep/30 p-2"><p className="text-sm text-gold">Movimento a piedi registrato: {walking.distance} m · costo {walking.cost} m{walking.remaining!==null?" · rimangono "+walking.remaining+" m":" · velocità non verificata"}</p>{walking.prone&&<p className="text-gold text-xs">Sei prono: il tratto viene registrato strisciando, con costo aggiuntivo automatico.</p>}{walkingPatch&&<p className="text-gold text-xs">Costo effettivo del tratto (incluso altro movimento): {Math.round((walkingPatch.turno_gioco.walkingMovement.cost-walking.cost)*100)/100} m.</p>}<p className="text-xs text-muted-foreground">Registra ogni tratto già percorso a piedi. Per altre modalità usa il calcolo sopra; se hai già consumato movimento fuori dal registro, aggiungi il costo prima del prossimo tratto, una volta sola.</p>{!climbing&&!swimming&&<><label className="block text-xs">Costo di altro movimento appena effettuato e non ancora registrato (m)<input className="w-full min-h-11 bg-input border p-2 text-base" type="number" min="0" step="any" value={otherMovement} onChange={e=>setOtherMovement(e.target.value)}/></label><Button type="button" className="w-full" disabled={unavailable||!walkingPatch} onClick={()=>{apply(a=>recordWalkingMovement(a,{distance,terrain,phasing:(ghostWalkActive(a,sourceRefs)||umbralActive(a,sourceRefs))&&phasing,otherSpent:otherMovement},sourceRefs,dynamic,catalog),"Movimento registrato");setDistance("");setOtherMovement("0");}}>REGISTRA TRATTO A PIEDI</Button></>}</div>}</details>}
    {turn.monkStuns?.length>0&&<div className="space-y-1 border border-gold-deep/40 p-2" data-testid="monk-stunned-targets"><h4 className="text-sm text-gold">Bersagli storditi</h4>{turn.monkStuns.map(r=><p key={r.target} className="text-sm">{r.target} · fino alla fine del tuo turno {r.expiresRound}. Non può agire o muoversi; fallisce automaticamente TS Forza e Destrezza; vantaggio agli attacchi contro di lui.</p>)}</div>}
    <MonkSurfacePanel attrs={attributes} refs={sourceRefs} catalog={catalog} dynamic={dynamic} disabled={disabled} onChange={onChange}/>
    <details className="border border-gold-deep/30 p-2">
     <summary className="cursor-pointer text-sm text-gold">Altre azioni</summary>
     <div className="mt-2 grid grid-cols-2 gap-1.5">
      {commonActions.map(label=><Button type="button" key={label} variant="outline" className="min-h-11 whitespace-normal px-1.5 text-xs" disabled={actionUnavailable} onClick={()=>apply(a=>label==="Scatto"?recordDashAction(a):label==="Disimpegno"?recordDisengageAction(a):label==="Schivata"&&gameRuleset(a,sourceRefs)==="2014"?recordDodgeAction(a,sourceRefs):consumeTurnAction(a,"action"),label+" registrato")}>{label}</Button>)}
     </div>
    </details>
   </div>
   {survivorEligible(attributes,sourceRefs)&&!turn.survivorStarted&&<Button type="button" className="w-full" variant="outline" disabled={disabled||Boolean(dynamic?.enabled&&dynamic.status!=="ready")} onClick={()=>apply(a=>championTurnStart(a,sourceRefs,dynamic),"Inizio turno registrato")}>INIZIA TURNO</Button>}
   {incapacity&&<p className="text-sm text-amber-200">{incapacity}</p>}
   {notice&&<p role="status" className="text-xs text-gold">{notice}</p>}
   <div className="flex items-center justify-between gap-2 border-t border-gold-deep/30 pt-2">
    <div className="min-w-0 text-xs sm:text-sm"><span className="text-gold">Concentrazione: </span>{concentration?concentration.name:"Libera"}</div>
    {concentration&&<Button type="button" data-testid="turn-end-concentration" variant="outline" className="shrink-0 min-h-11 px-2 text-xs" disabled={disabled||Boolean(error)} onClick={()=>apply(a=>endEffect(a,concentration.id),"Concentrazione terminata")}>TERMINA CONCENTRAZIONE</Button>}
    <Button type="button" data-testid="turn-reaction" variant="outline" title="Registra una reazione effettuata al tavolo" aria-label="Registra reazione al tavolo" className="shrink-0 min-h-11 px-2 text-xs" disabled={reactionUnavailable} onClick={()=>apply(a=>consumeTurnAction(a,"reaction"),"Reazione registrata")}><Shield className="w-4 h-4 mr-1"/>{turn.reaction?"Reazione usata":"Reazione"}</Button>
   </div>
   <Button type="button" data-testid="turn-next-round" variant={compact?"default":"outline"} className={compact?"w-full min-h-11 bg-gold text-obsidian":"w-full"} disabled={disabled} onClick={()=>extraPending?document.querySelector('[data-testid="thief-panel"]')?.scrollIntoView?.({behavior:"smooth",block:"center"}):apply(a=>nextRound(a,sourceRefs,dynamic))}>{extraPending?"RIFLESSI DA FURFANTE · VAI AL PANNELLO":compact?"TERMINA TURNO":"AVANZA DI UN ROUND"}</Button>
  </>}
 </section>;
}
