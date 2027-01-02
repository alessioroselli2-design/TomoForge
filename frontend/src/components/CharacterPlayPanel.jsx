import useAttunedSpellbooks from "@/lib/useAttunedSpellbooks";
import {markInfusionDeathTransition} from "@/lib/infusionDeathFade";
import {reconcileDodgePatch} from "@/lib/dodgeRules";
import {ZealotMaterialWaiverPanel} from "./WorldPassivePanel";
import {monkTimelessBody} from "@/lib/monkPassiveRules";
import HealingPotionPanel from "./HealingPotionPanel";
import {reconcileVigorTempPatch} from "@/lib/vigorTempHp";
import RogueBlindsensePanel from "./RogueBlindsensePanel";
import {aspectMoonKnown} from "@/lib/warlockSenses";
import RuneCarverPanel from "@/components/RuneCarverPanel";
import WildBarbarianPanel from "@/components/WildBarbarianPanel";
import EmptyBodyMonkPanel from "./EmptyBodyMonkPanel";
import OptionalStylesPanel from "./OptionalStylesPanel";
import RangerBasePanel from "./RangerBasePanel";
import {dedicatedWeaponChoices,monkOption} from "@/lib/optionalMonk";
import OptionalMonkPanel from "./OptionalMonkPanel";
import OptionalRangerPanel from "./OptionalRangerPanel";
import DeftExplorerPanel from "./DeftExplorerPanel";
import SvirfneblinPanel from "@/components/SvirfneblinPanel";
import CrownPanel from "@/components/CrownPanel";
import OathbreakerPanel from "@/components/OathbreakerPanel";
import LongDeathPanel from "@/components/LongDeathPanel";
import BattleragerPanel from "@/components/BattleragerPanel";
import PurpleDragonPanel from "@/components/PurpleDragonPanel";
import {reconcileBattleragerTemp} from "@/lib/battlerager";
import ChronurgyPanel from "@/components/ChronurgyPanel";
import GravityPanel from "@/components/GravityPanel";
import EchoKnightPanel from "@/components/EchoKnightPanel";
import {scribesContext,scribesScrollOptions,scribesQuillAvailable} from "@/lib/scribesRules";
import ScribesPanel from "@/components/ScribesPanel";
import {wizardFormulaEligible,wizardFormulaToggle,wizardFormulaOptions} from "@/lib/versatileCantripRules";
import SpiritsBardPanel from "./SpiritsBardPanel";
import {reconcileSpiritTempPatch} from "@/lib/spiritsBard";
import LunarSorceryPanel from "./LunarSorceryPanel";
import TashaPaladinOathPanel from "./TashaPaladinOathPanel";
import AscendantDragonMonkPanel from "./AscendantDragonMonkPanel";
import MercyMonkPanel from "./MercyMonkPanel";
import ElementalMonkPanel from "./ElementalMonkPanel";
import AstralMonkPanel from "./AstralMonkPanel";
import TotemBarbarianPanel from "./TotemBarbarianPanel";
import GiantBarbarianPanel from "./GiantBarbarianPanel";
import RangerCompanionsPanel from "./RangerCompanionsPanel";
import {needsBeastCompanionCatalog,reconcileRangerCompanionPatch} from "@/lib/rangerCompanions";
import FeySpiritPanel from "./FeySpiritPanel";
import TashaRangerPanel from "./TashaRangerPanel";
import WildfireDruidPanel from "@/components/WildfireDruidPanel";
import {reconcileWildfirePatch} from "@/lib/wildfireDruid";
import SporeDruidPanel from "@/components/SporeDruidPanel";
import {reconcileSporePatch} from "@/lib/sporeDruid";
import TashaSorceryPanel from "./TashaSorceryPanel";
import WildSorceryPanel from "./WildSorceryPanel";
import ShadowSorceryPanel from "./ShadowSorceryPanel";
import SorcererOriginsPanel from "./SorcererOriginsPanel";
import UndeadPatronsPanel from "./UndeadPatronsPanel";
import FathomlessPatronPanel from "./FathomlessPatronPanel";
import GeniePatronPanel from "./GeniePatronPanel";
import ArtificerBasePanel from "./ArtificerBasePanel";
import ArtificerSpecialtiesPanel from "./ArtificerSpecialtiesPanel";
import SamuraiTrainingPanel from "./SamuraiTrainingPanel";
import CavalierPanel from "./CavalierPanel";
import PsiWarriorPanel from "./PsiWarriorPanel";
import RuneKnightPanel from "./RuneKnightPanel";
import ArcaneArcherPanel from "./ArcaneArcherPanel";
import EldritchKnightPanel from "./EldritchKnightPanel";
import ClericDomainPanel from "@/components/ClericDomainPanel";
import SoulknifePanel from "@/components/SoulknifePanel";
import PhantomPanel from "@/components/PhantomPanel";
import ArcaneTricksterPanel from "@/components/ArcaneTricksterPanel";
import ThiefPanel from "@/components/ThiefPanel";
import MastermindPanel from "@/components/MastermindPanel";
import InquisitivePanel from "@/components/InquisitivePanel";
import RedemptionPaladinPanel from "@/components/RedemptionPaladinPanel";
import ConquestPaladinPanel from "@/components/ConquestPaladinPanel";
import PaladinOathPanel from "@/components/PaladinOathPanel";
import GrappleMountPanel from "@/components/GrappleMountPanel";
import SpellTrainingFeatsPanel from "@/components/SpellTrainingFeatsPanel";
import RacialTalentsPanel from "@/components/RacialTalentsPanel";
import {fadeAwayAvailable,fadeAway,fadeAwayInvisible,endFadeAway} from "@/lib/fadeAwayRules";
import DamageTalentsPanel from "@/components/DamageTalentsPanel";
import ChefPanel from "@/components/ChefPanel";
import MentalFeatsPanel from "@/components/MentalFeatsPanel";
import BerserkerPanel from "@/components/BerserkerPanel";
import BeastBarbarianPanel from "@/components/BeastBarbarianPanel";
import StormBarbarianPanel from "@/components/StormBarbarianPanel";
import AncestralPanel from "@/components/AncestralPanel";
import ArchfeyPanel from "@/components/ArchfeyPanel";
import CreationBardPanel from "@/components/CreationBardPanel";
import GlamourPanel from "@/components/GlamourPanel";
import EloquencePanel from "@/components/EloquencePanel";
import SunSoulPanel from "@/components/SunSoulPanel";
import DrunkenMonkPanel from "@/components/DrunkenMonkPanel";
import ShadowMonkPanel from "@/components/ShadowMonkPanel";
import KenseiPanel from "@/components/KenseiPanel";
import OpenHandPanel from "@/components/OpenHandPanel";
import WhispersPanel from "@/components/WhispersPanel";
import BardInspirationPanel from "@/components/BardInspirationPanel";
import SwordsBardPanel from "@/components/SwordsBardPanel";
import HunterPanel from "@/components/HunterPanel";
import ScoutRoguePanel from "@/components/ScoutRoguePanel";
import MonsterSlayerPanel from "@/components/MonsterSlayerPanel";
import HorizonWalkerPanel from "@/components/HorizonWalkerPanel";
import LandDruidPanel from "@/components/LandDruidPanel";
import DreamDruidPanel from "@/components/DreamDruidPanel";
import {dreamDruid} from "@/lib/dreamDruid";
import FaithfulSummonsPanel from "@/components/FaithfulSummonsPanel";
import ShepherdPanel from "@/components/ShepherdPanel";
import GloomStalkerPanel from "@/components/GloomStalkerPanel";
import CelestialPatronPanel from "@/components/CelestialPatronPanel";
import GreatOldOnePanel from "@/components/GreatOldOnePanel";
import FiendPatronPanel from "@/components/FiendPatronPanel";
import AccursedSpecterPanel from "@/components/AccursedSpecterPanel";
import HexbladePanel from "@/components/HexbladePanel";
import FeatUtilityPanel from "@/components/FeatUtilityPanel";
import BladesingerPanel from "@/components/BladesingerPanel";
import ShapechangerPlay,{ShapechangerActivation} from "@/components/ShapechangerPanel";
import {activePolymorph} from "@/lib/shapechanger";
import TransmuterPanel from "@/components/TransmuterPanel";
import IllusionistPanel from "@/components/IllusionistPanel";
import DurableSummonsPanel from "@/components/DurableSummonsPanel";
import ConjurationPanel from "@/components/ConjurationPanel";
import EnchantmentPanel from "@/components/EnchantmentPanel";
import UndeadThrallsPanel from "@/components/UndeadThrallsPanel";
import CommandUndeadPanel from "@/components/CommandUndeadPanel";
import NecromancyPanel from "@/components/NecromancyPanel";
import PortentPanel from "@/components/PortentPanel";
import ThirdEyePanel from "@/components/ThirdEyePanel";
import DivineInterventionPanel from "@/components/DivineInterventionPanel";
import {interventionCleric,interventionResource} from "@/lib/divineIntervention";
import AssassinPersonaPanel from "@/components/AssassinPersonaPanel";
import ArcaneWardPanel from "@/components/ArcaneWardPanel";
import InspiringLeaderPanel from "@/components/InspiringLeaderPanel";
import DeathWardPanel from "@/components/DeathWardPanel";
import DeathSavesPanel from "@/components/DeathSavesPanel";
import {deathSaveState} from "@/lib/deathSaves";
import {turnState} from "@/lib/turnActions";
import {combatArmorClass} from "@/lib/warMagic";
import HitDicePanel from "@/components/HitDicePanel";
import {hitDiceRecoveryPlan} from "@/lib/hitDice";
import ConcentrationCheckPanel from "@/components/ConcentrationCheckPanel";
import CheckRulesPanel from "@/components/CheckRulesPanel";
import {DamageRulesPanel,ShieldMasterPanel,ProtectionPanel} from "@/components/AdvancedClassPanel";
import {canResolveDamage} from "@/lib/advancedClassRules";
import ClassFeaturesPanel from "@/components/ClassFeaturesPanel";
import useClassPlayCatalog from "@/lib/useClassPlayCatalog";
import {enhancedArcaneFocusBonus} from "@/lib/artificerInfusions";
import {managedClassResource,classFeatures,matchesFeature,gameClassContexts,classSpellcasting} from "@/lib/classFeatures";
import React from "react";
import {useNavigate,useLocation} from "react-router-dom";
import { Heart, Shield, Moon, Sun, Plus, Minus, Save, Swords, Gift, BookOpen, Backpack } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { gameVitals,gameSlotSummary,gameNumber,gameResources,changeVitals,changeResource,addGameResource,removeGameResource,restGame } from "@/lib/characterPlay";
import { toast } from "sonner";
import {starryEligibility,sharedWildShape,adjustWildShape} from "@/lib/starryForm";
import {isWildShapeResource} from "@/lib/wildShapeResource";
import TurnActionsPanel from "@/components/TurnActionsPanel";
import LivingCardsPanel from "@/components/LivingCardsPanel";
import StarryFormPanel from "@/components/StarryFormPanel";
import EquipmentPlayPanel from "@/components/EquipmentPlayPanel";
import CharacterRewardInbox from "@/components/CharacterRewardInbox";
import CharacterEvolutionInbox from "@/components/CharacterEvolutionInbox";

const field="w-full rounded-none bg-input border-border";
const recoveries=[["manuale","Manuale"],["breve","Riposo breve o lungo"],["lungo","Riposo lungo"]];
function Counter({label,used,total,onChange,disabled}){
 return <div className="flex items-center gap-2">
  <button type="button" aria-label={"Usa "+label} disabled={disabled||used>=total} onClick={()=>onChange(1)} className="h-10 w-10 shrink-0 border border-gold-deep/60 text-gold disabled:opacity-30"><Minus className="mx-auto w-4 h-4"/></button>
  <span className="min-w-[48px] text-center text-lg text-gold tabular-nums" aria-label={label+" disponibili"}>{total-used}/{total}</span>
  <button type="button" aria-label={"Recupera "+label} disabled={disabled||used===0} onClick={()=>onChange(-1)} className="h-10 w-10 shrink-0 border border-gold-deep/60 text-gold disabled:opacity-30"><Plus className="mx-auto w-4 h-4"/></button>
 </div>;
}
export default function CharacterPlayPanel({attributes,dirty,busy,onChange:commitChange,onSave,onDiscard,onReload,conflict,characterId,dynamic,sourceRefs,demo=false,demoCatalog=null,demoSpells=[]}){
 const navigate=useNavigate(),location=useLocation();
 const onChange=delta=>commitChange(markInfusionDeathTransition(attributes,reconcileDodgePatch(attributes,reconcileVigorTempPatch(attributes,reconcileSpiritTempPatch(attributes,reconcileRangerCompanionPatch(attributes,reconcileWildfirePatch(attributes,reconcileSporePatch(attributes,reconcileBattleragerTemp(attributes,delta)))))),sourceRefs,dynamic,catalog),sourceRefs,dynamic));
 const [amount,setAmount]=React.useState("1");
 const [damageOpen,setDamageOpen]=React.useState(false);
 const [tab,setTab]=React.useState("combat");
 const [name,setName]=React.useState("");
 const [total,setTotal]=React.useState("1");
 const [recovery,setRecovery]=React.useState("manuale");
 const [dreamRestLocation,setDreamRestLocation]=React.useState(""),[dreamRestPlane,setDreamRestPlane]=React.useState("");
 const [confirmRest,setConfirmRest]=React.useState(null),[recoverDice,setRecoverDice]=React.useState({}),[foodAndWater,setFoodAndWater]=React.useState(false),[monkMeditation,setMonkMeditation]=React.useState(true);
 const [monkDedicated,setMonkDedicated]=React.useState({weaponId:"",touched:false});
 const [wizardFormula,setWizardFormula]=React.useState({cantripFrom:"",cantripTo:"",consulted:false});
 const [scribeScroll,setScribeScroll]=React.useState({spellId:"",paper:false,quillUsed:false,bookDistance:""});
 const [scribeReplacement,setScribeReplacement]=React.useState({destination:"",sigils:false,destinationAvailable:false,itemId:""});
 const [confirmRemove,setConfirmRemove]=React.useState(null);
 const hp=gameVitals(attributes),slots=gameSlotSummary(attributes),polymorph=activePolymorph(attributes);
 const contexts=gameClassContexts(attributes,sourceRefs),cls=contexts[0],casting=contexts.length>1?classSpellcasting(attributes,sourceRefs,dynamic):[],castingFocus=enhancedArcaneFocusBonus(attributes,sourceRefs);
 const catalogState=useClassPlayCatalog(cls?.edition??"2014",!demo&&contexts.some(c=>c.edition==="2014"),false,contexts.some(c=>c.id==="artificer"),contexts.some(c=>c.id==="druid"&&c.sub==="circolo del pastore"&&c.level>=6),needsBeastCompanionCatalog(attributes,sourceRefs));
 const catalog=demo?demoCatalog:catalogState.data;
 const spellbookItems=useAttunedSpellbooks(attributes,Boolean(confirmRest==="breve"&&scribesContext(attributes,sourceRefs)&&scribeReplacement.destination==="magic"));
 const dedicatedChoices=confirmRest?dedicatedWeaponChoices(attributes,catalog,sourceRefs):[];
 const formulaOptions=confirmRest==="lungo"?wizardFormulaOptions(attributes,catalog,sourceRefs):{from:[],to:[]};
 const scrollOptions=confirmRest==="lungo"?scribesScrollOptions(attributes,catalog,sourceRefs):[];
 let managedShape=false;
 if(starryEligibility(attributes,sourceRefs).ok){try{sharedWildShape(attributes);managedShape=true;}catch{}}
 const automaticIntervention=interventionCleric(attributes,sourceRefs);
 const resources=gameResources(attributes).filter(r=>(!automaticIntervention||!interventionResource(r))&&(!managedShape||!isWildShapeResource(r.name))&&!managedClassResource(attributes,r,sourceRefs));
 const validAmount=gameNumber(amount)!==null,needsDamageRules=canResolveDamage(attributes,sourceRefs,dynamic,catalog);
 const apply=fn=>{try{onChange(fn(attributes));}catch(e){toast.error(e.message);}};
 const add=()=>{try{if(automaticIntervention&&interventionResource({name}))throw Error("Intervento Divino è già gestito automaticamente.");if(classFeatures(attributes,sourceRefs).some(f=>Object.hasOwn(f,"total")&&matchesFeature(f,{nome:name})))throw Error("Questa risorsa è già gestita dal pannello dei privilegi.");if(managedShape&&isWildShapeResource(name))throw Error("La Forma Selvatica e Siderale condividono già il contatore nella trasformazione.");const patch=addGameResource(attributes,{id:globalThis.crypto?.randomUUID?.()||Date.now()+"-"+Math.random().toString(36).slice(2),name,total,recovery});onChange(patch);setName("");setTotal("1");setRecovery("manuale");}catch(e){toast.error(e.message);}};
 let recoveryPlan={pools:[],budget:0,needsChoice:false};try{recoveryPlan=hitDiceRecoveryPlan(attributes,sourceRefs);}catch{}
 const controlsDisabled=busy||conflict;
 const baseArmorClass=dynamic?.enabled?(dynamic.status==="ready"?(dynamic.ac??(!dynamic.hasActive?attributes.classe_armatura:"—")??"—"):"—"):(attributes.classe_armatura??"—");
 const armorClass=combatArmorClass(attributes,sourceRefs,dynamic)??baseArmorClass;
 let shroud=null,death=null;try{shroud=turnState(attributes).lastDeflectingShroud;death=deathSaveState(attributes,sourceRefs);}catch{}
 const tabs=[["combat","Combatti",Swords],["spells","Grimorio",BookOpen],["equipment","Inventario",Backpack],["rest","Riposo",Moon]];
 return <section data-testid="character-play" className="no-print mt-6 space-y-3 border border-gold-deep/65 bg-card/85 p-2.5 sm:p-5">
  {polymorph?<ShapechangerPlay attrs={attributes} refs={sourceRefs} disabled={controlsDisabled} onChange={onChange}/>:<>
  <div className="flex items-center justify-between gap-2"><h2 className="font-heading text-xl text-gold">Modalità gioco{contexts.length?" · "+contexts.map(c=>c.name+" "+c.level).join(" / "):""}</h2><Swords className="w-5 h-5 shrink-0 text-gold" aria-hidden="true"/></div>
  <div className="grid grid-cols-3 gap-1.5 sm:gap-3">
   <div className="min-w-0 border border-gold-deep/40 bg-obsidian/50 px-1 py-2 text-center">
    <h3 className="flex items-center justify-center gap-1 text-xs text-gold"><Heart className="w-4 h-4 shrink-0"/> PF</h3>
    <p className="font-heading text-xl tabular-nums" data-testid="play-hp">{hp.current??"—"} <span className="text-sm text-muted-foreground">/ {hp.max??"—"}</span></p>
    {hp.max>0&&<div role="progressbar" aria-label="Punti ferita" aria-valuenow={hp.current} aria-valuemax={hp.max} aria-valuemin={0} className="h-1 bg-secondary mt-1"><div className="h-full bg-red-700" style={{width:100*hp.current/hp.max+"%"}}/></div>}
   </div>
   <div className="min-w-0 border border-gold-deep/40 bg-obsidian/50 px-1 py-2 text-center"><h3 className="text-xs text-gold">PF temporanei</h3><p data-testid="play-temp-hp" className="font-heading text-xl tabular-nums">{hp.temporary}</p></div>
   <div className="min-w-0 border border-gold-deep/40 bg-obsidian/50 px-2 py-2 text-center"><h3 className="flex items-center justify-center gap-1 text-xs text-gold"><Shield className="w-4 h-4"/> CA</h3><p className="font-heading text-xl tabular-nums">{armorClass}</p></div>
  </div>
  {hp.form&&<p className="text-xs text-gold">PF · {hp.form} · Forma normale: {hp.base.current}/{hp.base.max}.</p>}
  {hp.assumed&&<p className="text-xs text-muted-foreground">PF attuali non impostati: vita piena.</p>}
  {!hp.max&&<p className="text-xs text-muted-foreground">Imposta i PF massimi con Modifica dati.</p>}
  <div className="grid grid-cols-[minmax(58px,1fr)_minmax(0,2fr)_minmax(0,1.3fr)] items-stretch gap-1.5">
   <Input id="play-amount" aria-label="Quantità PF" data-testid="play-amount" type="number" inputMode="numeric" min="0" max="9999" step="1" value={amount} onChange={e=>setAmount(e.target.value)} className={field+" min-w-0 h-11 text-base text-center"}/>
   <Button type="button" data-testid="play-damage" disabled={controlsDisabled||death?.status==="dead"||!validAmount||!hp.max} onClick={()=>{if(needsDamageRules)setDamageOpen(true);else apply(a=>changeVitals(a,"damage",amount,{sourceRefs,dynamic}));}} className="min-w-0 min-h-11 whitespace-normal px-1 bg-red-900 text-white">DANNI</Button>
   <Button type="button" data-testid="play-heal" disabled={controlsDisabled||death?.status==="dead"||!validAmount||!hp.max} onClick={()=>apply(a=>changeVitals(a,"heal",amount,{sourceRefs}))} className="min-w-0 min-h-11 px-1 bg-gold text-obsidian">CURA</Button>
  </div>
  <HealingPotionPanel attrs={attributes} refs={sourceRefs} disabled={controlsDisabled} onChange={onChange}/>
  {fadeAwayAvailable(attributes,sourceRefs)&&<Button type="button" data-testid="fade-away-reaction" className="w-full" disabled={controlsDisabled} onClick={()=>apply(a=>fadeAway(a,sourceRefs))}>SCOMPARIRE · REAZIONE</Button>}
  {fadeAwayInvisible(attributes,sourceRefs)&&<div data-testid="fade-away-active" className="border border-gold-deep/40 p-2 text-sm"><p>Invisibile fino alla fine del prossimo turno. Gli attacchi, danni inflitti e TS imposti terminano l’effetto.</p><Button type="button" variant="outline" disabled={controlsDisabled} onClick={()=>apply(a=>endFadeAway(a))}>TERMINA DOPO UN DANNO O TS REGISTRATO AL TAVOLO</Button></div>}
  {damageOpen&&needsDamageRules&&<DamageRulesPanel attrs={attributes} refs={sourceRefs} dynamic={dynamic} catalog={catalog} disabled={controlsDisabled} amount={amount} onChange={onChange} onClose={()=>setDamageOpen(false)}/>}
  {death?.status==="dead"&&<ZealotMaterialWaiverPanel attrs={attributes} refs={sourceRefs} catalog={catalog}/>}
  <details className="text-xs text-muted-foreground">
   <summary className="cursor-pointer">Regola PF attuali e temporanei</summary>
   <div className="mt-2 flex flex-wrap gap-2">
    <Button type="button" variant="outline" disabled={controlsDisabled||!validAmount||!hp.max} onClick={()=>apply(a=>changeVitals(a,"current",amount,{sourceRefs}))}>{death?.status==="dead"?"REGISTRA RISURREZIONE / RETTIFICA":"IMPOSTA PF ATTUALI"}</Button>
    <Button type="button" variant="outline" data-testid="play-set-temp" disabled={controlsDisabled||!validAmount} onClick={()=>apply(a=>changeVitals(a,"temporary",amount))}>IMPOSTA PF TEMPORANEI</Button>
   </div><p className="mt-1">I PF temporanei vengono sostituiti, non sommati.</p>
  </details>
  <ArcaneWardPanel attrs={attributes} refs={sourceRefs} disabled={controlsDisabled} onChange={onChange}/>
  <DeathWardPanel attrs={attributes} refs={sourceRefs} catalog={catalog} dynamic={dynamic} disabled={controlsDisabled} onChange={onChange}/>
  <FaithfulSummonsPanel attrs={attributes} refs={sourceRefs} catalog={catalog} disabled={controlsDisabled} onChange={onChange}/>
  <CelestialPatronPanel attrs={attributes} refs={sourceRefs} dynamic={dynamic} disabled={controlsDisabled} onChange={onChange}/>
  <DeathSavesPanel attrs={attributes} refs={sourceRefs} dynamic={dynamic} disabled={controlsDisabled} onChange={onChange}/>
  {slots.length>0&&<div className="flex items-center flex-wrap gap-1.5" data-testid="play-slot-summary"><span className="text-xs text-gold">Slot</span>{slots.map(row=><span key={row.level} className="border border-gold-deep/40 rounded-sm px-1.5 py-0.5 text-xs tabular-nums">L{row.level} <strong className="text-gold">{row.available}/{row.total}</strong>{row.pactTotal>0&&<small className="ml-1 text-muted-foreground">({row.pactAvailable}/{row.pactTotal} patto)</small>}{row.createdTotal>0&&<small className="ml-1 text-muted-foreground" title="Slot creati fino al riposo lungo">(+{row.createdTotal} {row.createdTotal===1?"creato":"creati"})</small>}</span>)}</div>}
  <nav aria-label="Sezioni modalità gioco" className="grid grid-cols-4 gap-1 border-y border-gold-deep/40 py-1.5">
   {tabs.map(([id,label,Icon])=><button type="button" key={id} data-testid={"play-tab-"+id} aria-pressed={tab===id} aria-controls={"play-section-"+id} onClick={()=>setTab(id)} className={"min-w-0 min-h-12 flex flex-col items-center justify-center gap-1 rounded-sm border px-0.5 py-1.5 text-[11px] sm:text-xs leading-tight break-words "+(tab===id?"border-gold bg-gold/20 text-gold":"border-transparent text-muted-foreground hover:text-gold")}><Icon className="w-4 h-4 shrink-0"/><span>{label}</span></button>)}
  </nav>
  {shroud&&<p className="text-sm text-gold" role="status">Sudario di Deviazione: {shroud.targets.map(t=>t.name).join(" · ")} · {shroud.damage} danni da forza ciascuna.</p>}
  <ConcentrationCheckPanel attrs={attributes} refs={sourceRefs} dynamic={dynamic} disabled={controlsDisabled} onChange={onChange}/>
  <TurnActionsPanel compact showAttack={tab==="combat"} catalog={catalog} dynamic={dynamic} attributes={attributes} sourceRefs={sourceRefs} disabled={controlsDisabled} onChange={onChange}/>
  <div id="play-section-combat" hidden={tab!=="combat"} className="space-y-3">
   <ProtectionPanel attrs={attributes} refs={sourceRefs} catalog={catalog} dynamic={dynamic} disabled={controlsDisabled} onChange={onChange}/>
   <EmptyBodyMonkPanel attrs={attributes} refs={sourceRefs} disabled={controlsDisabled} onChange={onChange}/>
   <OptionalStylesPanel attrs={attributes} refs={sourceRefs} catalog={catalog} dynamic={dynamic} disabled={controlsDisabled} onChange={onChange}/>
   <ShieldMasterPanel attrs={attributes} dynamic={dynamic} disabled={controlsDisabled} onChange={onChange}/>
   {catalogState.status==="error"&&<Button type="button" variant="outline" onClick={catalogState.retry}>RIPROVA CARICAMENTO REGOLE</Button>}
   <CommandUndeadPanel attrs={attributes} refs={sourceRefs} dynamic={dynamic} disabled={controlsDisabled} onChange={onChange}/>
   <UndeadThrallsPanel attrs={attributes} disabled={controlsDisabled} onChange={onChange}/>
   <DurableSummonsPanel attrs={attributes} refs={sourceRefs} disabled={controlsDisabled} onChange={onChange}/>
   <LandDruidPanel attrs={attributes} refs={sourceRefs} catalog={catalog} dynamic={dynamic} disabled={controlsDisabled} onChange={onChange}/>
   <DreamDruidPanel attrs={attributes} refs={sourceRefs} catalog={catalog} dynamic={dynamic} disabled={controlsDisabled} onChange={onChange}/>
   <ShepherdPanel attrs={attributes} refs={sourceRefs} catalog={catalog} dynamic={dynamic} disabled={controlsDisabled} onChange={onChange}/>
   <EloquencePanel attrs={attributes} refs={sourceRefs} disabled={controlsDisabled} onChange={onChange}/>
   <GlamourPanel attrs={attributes} refs={sourceRefs} catalog={catalog} disabled={controlsDisabled} onChange={onChange}/>
   <CreationBardPanel attrs={attributes} refs={sourceRefs} disabled={controlsDisabled} onChange={onChange}/>
   <SunSoulPanel attrs={attributes} refs={sourceRefs} catalog={catalog} dynamic={dynamic} disabled={controlsDisabled} onChange={onChange}/>
   <DrunkenMonkPanel attrs={attributes} refs={sourceRefs} catalog={catalog} disabled={controlsDisabled} onChange={onChange}/>
   <ShadowMonkPanel attrs={attributes} refs={sourceRefs} dynamic={dynamic} disabled={controlsDisabled} onChange={onChange}/>
   <KenseiPanel attrs={attributes} refs={sourceRefs} catalog={catalog} dynamic={dynamic} disabled={controlsDisabled} onChange={onChange}/>
   <OpenHandPanel attrs={attributes} refs={sourceRefs} disabled={controlsDisabled} onChange={onChange}/>
   <WhispersPanel attrs={attributes} refs={sourceRefs} dynamic={dynamic} disabled={controlsDisabled} onChange={onChange}/>
   <SpiritsBardPanel attrs={attributes} refs={sourceRefs} catalog={catalog} dynamic={dynamic} disabled={controlsDisabled} onChange={onChange}/>
   <ChronurgyPanel attrs={attributes} refs={sourceRefs} disabled={controlsDisabled} onChange={onChange}/>
   <GravityPanel attrs={attributes} refs={sourceRefs} disabled={controlsDisabled} onChange={onChange}/>
   <ScribesPanel attrs={attributes} refs={sourceRefs} catalog={catalog} disabled={controlsDisabled} onChange={onChange}/>
   <BardInspirationPanel catalog={catalog} attrs={attributes} refs={sourceRefs} disabled={controlsDisabled} onChange={onChange}/>
   <SwordsBardPanel attrs={attributes} refs={sourceRefs} catalog={catalog} dynamic={dynamic} disabled={controlsDisabled} onChange={onChange}/>
   <HunterPanel attrs={attributes} refs={sourceRefs} catalog={catalog} dynamic={dynamic} disabled={controlsDisabled} onChange={onChange}/>
   <ScoutRoguePanel attrs={attributes} refs={sourceRefs} dynamic={dynamic} catalog={catalog} disabled={controlsDisabled} onChange={onChange}/>
   <MonsterSlayerPanel attrs={attributes} refs={sourceRefs} disabled={controlsDisabled} onChange={onChange}/>
   <HorizonWalkerPanel attrs={attributes} refs={sourceRefs} disabled={controlsDisabled} onChange={onChange}/>
   <GloomStalkerPanel attrs={attributes} refs={sourceRefs} catalog={catalog} dynamic={dynamic} disabled={controlsDisabled} onChange={onChange}/>
   <GreatOldOnePanel attrs={attributes} refs={sourceRefs} catalog={catalog} dynamic={dynamic} disabled={controlsDisabled} onChange={onChange}/>
   <ArchfeyPanel attrs={attributes} refs={sourceRefs} dynamic={dynamic} disabled={controlsDisabled} onChange={onChange}/>
   <AncestralPanel attrs={attributes} refs={sourceRefs} disabled={controlsDisabled} onChange={onChange}/>
   <StormBarbarianPanel attrs={attributes} refs={sourceRefs} dynamic={dynamic} disabled={controlsDisabled} onChange={onChange}/>
   <BeastBarbarianPanel attrs={attributes} refs={sourceRefs} disabled={controlsDisabled} onChange={onChange}/>
   <BerserkerPanel attrs={attributes} refs={sourceRefs} dynamic={dynamic} disabled={controlsDisabled} onChange={onChange}/>
   <CrownPanel attrs={attributes} refs={sourceRefs} catalog={catalog} disabled={controlsDisabled} onChange={onChange}/>
   <OathbreakerPanel attrs={attributes} refs={sourceRefs} catalog={catalog} disabled={controlsDisabled} onChange={onChange}/>
   <PaladinOathPanel attrs={attributes} refs={sourceRefs} catalog={catalog} disabled={controlsDisabled} onChange={onChange}/>
   <TashaPaladinOathPanel attrs={attributes} refs={sourceRefs} catalog={catalog} dynamic={dynamic} disabled={controlsDisabled} onChange={onChange}/>
   <ConquestPaladinPanel attrs={attributes} refs={sourceRefs} dynamic={dynamic} disabled={controlsDisabled} onChange={onChange}/>
   <SamuraiTrainingPanel attrs={attributes} refs={sourceRefs} disabled={controlsDisabled} onChange={onChange}/>
   <CavalierPanel attrs={attributes} refs={sourceRefs} catalog={catalog} dynamic={dynamic} disabled={controlsDisabled} onChange={onChange}/>
   <PsiWarriorPanel attrs={attributes} refs={sourceRefs} catalog={catalog} dynamic={dynamic} disabled={controlsDisabled} onChange={onChange}/>
   <SvirfneblinPanel attrs={attributes} refs={sourceRefs} disabled={controlsDisabled} onChange={onChange}/>
   <LongDeathPanel attrs={attributes} refs={sourceRefs} dynamic={dynamic} disabled={controlsDisabled} onChange={onChange}/>
   <BattleragerPanel attrs={attributes} refs={sourceRefs} disabled={controlsDisabled} onChange={onChange}/>
   <PurpleDragonPanel attrs={attributes} refs={sourceRefs} disabled={controlsDisabled} onChange={onChange}/>
   <EchoKnightPanel attrs={attributes} refs={sourceRefs} disabled={controlsDisabled} onChange={onChange} dynamic={dynamic}/>
   <RuneKnightPanel attrs={attributes} refs={sourceRefs} disabled={controlsDisabled} onChange={onChange}/>
   <ArcaneArcherPanel attrs={attributes} refs={sourceRefs} catalog={catalog} dynamic={dynamic} disabled={controlsDisabled} onChange={onChange}/>
   <SorcererOriginsPanel attrs={attributes} refs={sourceRefs} catalog={catalog} dynamic={dynamic} disabled={controlsDisabled} onChange={onChange}/>
   <ShadowSorceryPanel attrs={attributes} refs={sourceRefs} disabled={controlsDisabled} onChange={onChange}/>
   <WildSorceryPanel attrs={attributes} refs={sourceRefs} catalog={catalog} dynamic={dynamic} disabled={controlsDisabled} onChange={onChange}/>
   <LunarSorceryPanel attrs={attributes} refs={sourceRefs} catalog={catalog} dynamic={dynamic} disabled={controlsDisabled} onChange={onChange}/>
   <TashaSorceryPanel attrs={attributes} refs={sourceRefs} catalog={catalog} disabled={controlsDisabled} onChange={onChange}/>
   <ElementalMonkPanel attrs={attributes} refs={sourceRefs} dynamic={dynamic} disabled={controlsDisabled} onChange={onChange}/>
   <AscendantDragonMonkPanel attrs={attributes} refs={sourceRefs} catalog={catalog} dynamic={dynamic} disabled={controlsDisabled} onChange={onChange}/>
   <MercyMonkPanel attrs={attributes} refs={sourceRefs} dynamic={dynamic} disabled={controlsDisabled} onChange={onChange}/>
   <AstralMonkPanel attrs={attributes} refs={sourceRefs} dynamic={dynamic} disabled={controlsDisabled} onChange={onChange}/>
   <TotemBarbarianPanel attrs={attributes} refs={sourceRefs} catalog={catalog} dynamic={dynamic} disabled={controlsDisabled} onChange={onChange}/>
   <GiantBarbarianPanel attrs={attributes} refs={sourceRefs} catalog={catalog} disabled={controlsDisabled} onChange={onChange}/>
   <RangerCompanionsPanel attrs={attributes} refs={sourceRefs} catalog={catalog} disabled={controlsDisabled} onChange={onChange}/>
   <FeySpiritPanel attrs={attributes} disabled={controlsDisabled} onChange={onChange}/>
   <OptionalMonkPanel attrs={attributes} refs={sourceRefs} disabled={controlsDisabled} onChange={onChange}/>
   <RogueBlindsensePanel attrs={attributes} refs={sourceRefs} disabled={controlsDisabled} onChange={onChange}/>
   <RangerBasePanel attrs={attributes} refs={sourceRefs} disabled={controlsDisabled} onChange={onChange}/>
   <WildBarbarianPanel attrs={attributes} refs={sourceRefs} catalog={catalog} disabled={controlsDisabled} onChange={onChange}/>
   <OptionalRangerPanel attrs={attributes} refs={sourceRefs} disabled={controlsDisabled} onChange={onChange}/>
   <DeftExplorerPanel attrs={attributes} refs={sourceRefs} dynamic={dynamic} disabled={controlsDisabled} onChange={onChange}/>
   <TashaRangerPanel attrs={attributes} refs={sourceRefs} disabled={controlsDisabled} onChange={onChange}/>
   <SporeDruidPanel attrs={attributes} refs={sourceRefs} disabled={controlsDisabled} onChange={onChange}/>
   <WildfireDruidPanel attrs={attributes} refs={sourceRefs} disabled={controlsDisabled} onChange={onChange}/>
   <UndeadPatronsPanel attrs={attributes} refs={sourceRefs} disabled={controlsDisabled} onChange={onChange}/>
   <FathomlessPatronPanel attrs={attributes} refs={sourceRefs} catalog={catalog} disabled={controlsDisabled} onChange={onChange}/>
   <GeniePatronPanel attrs={attributes} refs={sourceRefs} catalog={catalog} disabled={controlsDisabled} onChange={onChange}/>
   <ArtificerBasePanel attrs={attributes} refs={sourceRefs} catalog={catalog} dynamic={dynamic} disabled={controlsDisabled} onChange={onChange}/>
   <ArtificerSpecialtiesPanel attrs={attributes} refs={sourceRefs} catalog={catalog} disabled={controlsDisabled} onChange={onChange}/>
   <EldritchKnightPanel attrs={attributes} refs={sourceRefs} catalog={catalog} disabled={controlsDisabled} onChange={onChange}/>
   <ClericDomainPanel attrs={attributes} refs={sourceRefs} disabled={controlsDisabled} onChange={onChange} dynamic={dynamic} catalog={catalog}/>
   <SoulknifePanel attrs={attributes} refs={sourceRefs} catalog={catalog} dynamic={dynamic} disabled={controlsDisabled} onChange={onChange}/>
   <PhantomPanel attrs={attributes} refs={sourceRefs} catalog={catalog} dynamic={dynamic} disabled={controlsDisabled} onChange={onChange}/>
   <ArcaneTricksterPanel attrs={attributes} refs={sourceRefs} catalog={catalog} dynamic={dynamic} disabled={controlsDisabled} onChange={onChange}/>
   <ThiefPanel attrs={attributes} refs={sourceRefs} disabled={controlsDisabled} onChange={onChange}/>
   <MastermindPanel attrs={attributes} refs={sourceRefs} catalog={catalog} dynamic={dynamic} disabled={controlsDisabled} onChange={onChange}/>
   <InquisitivePanel attrs={attributes} refs={sourceRefs} dynamic={dynamic} disabled={controlsDisabled} onChange={onChange}/>
   <RedemptionPaladinPanel attrs={attributes} refs={sourceRefs} dynamic={dynamic} disabled={controlsDisabled} onChange={onChange}/>
   <FiendPatronPanel attrs={attributes} refs={sourceRefs} catalog={catalog} dynamic={dynamic} disabled={controlsDisabled} onChange={onChange}/>
   <AccursedSpecterPanel attrs={attributes} refs={sourceRefs} catalog={catalog} dynamic={dynamic} disabled={controlsDisabled} onChange={onChange}/>
   <HexbladePanel attrs={attributes} refs={sourceRefs} catalog={catalog} dynamic={dynamic} disabled={controlsDisabled} onChange={onChange}/>
   <FeatUtilityPanel attrs={attributes} refs={sourceRefs} dynamic={dynamic} disabled={controlsDisabled} onChange={onChange}/>
   <DamageTalentsPanel attrs={attributes} disabled={controlsDisabled} onChange={onChange}/>
   <RacialTalentsPanel attrs={attributes} refs={sourceRefs} disabled={controlsDisabled} onChange={onChange}/>
   <GrappleMountPanel attrs={attributes} refs={sourceRefs} catalog={catalog} dynamic={dynamic} disabled={controlsDisabled} onChange={onChange}/>
   <MentalFeatsPanel attrs={attributes} refs={sourceRefs} catalog={catalog} disabled={controlsDisabled} onChange={onChange}/>
   <SpellTrainingFeatsPanel attrs={attributes} refs={sourceRefs} catalog={catalog} disabled={controlsDisabled} onChange={onChange}/><RuneCarverPanel attrs={attributes} refs={sourceRefs} catalog={catalog} disabled={controlsDisabled} onChange={onChange}/>
   <ChefPanel attrs={attributes} refs={sourceRefs} disabled={controlsDisabled} onChange={onChange}/>
   <BladesingerPanel attrs={attributes} refs={sourceRefs} catalog={catalog} dynamic={dynamic} disabled={controlsDisabled} onChange={onChange}/>
   <ShapechangerActivation attrs={attributes} refs={sourceRefs} catalog={catalog} disabled={controlsDisabled} onChange={onChange}/>
   <TransmuterPanel attrs={attributes} refs={sourceRefs} disabled={controlsDisabled} onChange={onChange}/>
   <IllusionistPanel attrs={attributes} refs={sourceRefs} catalog={catalog} disabled={controlsDisabled} onChange={onChange}/>
   <ConjurationPanel attrs={attributes} refs={sourceRefs} disabled={controlsDisabled} onChange={onChange}/>
   <EnchantmentPanel attrs={attributes} refs={sourceRefs} disabled={controlsDisabled} onChange={onChange}/>
   <NecromancyPanel attrs={attributes} refs={sourceRefs} disabled={controlsDisabled} onChange={onChange}/>
   <PortentPanel attrs={attributes} refs={sourceRefs} disabled={controlsDisabled} onChange={onChange}/>
   <ThirdEyePanel attrs={attributes} refs={sourceRefs} disabled={controlsDisabled} onChange={onChange}/>
   <DivineInterventionPanel attrs={attributes} refs={sourceRefs} disabled={controlsDisabled} onChange={onChange}/>
   <AssassinPersonaPanel attrs={attributes} refs={sourceRefs} disabled={controlsDisabled} onChange={onChange}/>
   {contexts.length>0&&contexts.every(c=>c.edition==="2014")&&<CheckRulesPanel attrs={attributes} catalog={catalog} refs={sourceRefs} dynamic={dynamic} disabled={controlsDisabled} onChange={onChange}/>}
   <ClassFeaturesPanel compact catalog={catalog} dynamic={dynamic} attributes={attributes} sourceRefs={sourceRefs} disabled={controlsDisabled} onChange={onChange}/>
   <StarryFormPanel catalog={catalog} attributes={attributes} sourceRefs={sourceRefs} disabled={controlsDisabled} onChange={onChange} dynamic={dynamic}/>
  </div>
  <div id="play-section-spells" hidden={tab!=="spells"} className="space-y-3">
   {casting.length>0&&<div className="space-y-1 border border-gold-deep/40 p-2 text-sm"><h4 className="font-heading text-gold">Magia per classe</h4>{casting.map(c=><p key={c.id}>{c.name} · {c.ability.toUpperCase()} · CD {c.dc??"—"} · Attacco {c.attack==null?"—":c.attack+castingFocus>=0?"+"+(c.attack+castingFocus):c.attack+castingFocus}{castingFocus>0&&c.attack!=null?" (+"+castingFocus+" Focus Arcano Potenziato)":""} · Incantesimi fino al liv. {c.maxKnownLevel}</p>)}</div>}
   <LivingCardsPanel catalog={catalog} dynamic={dynamic} embedded active={tab==="spells"} demoCards={demo?demoSpells:undefined} attributes={attributes} sourceRefs={sourceRefs} disabled={controlsDisabled} onChange={onChange}/>
  </div>
  <div id="play-section-equipment" hidden={tab!=="equipment"} className="space-y-3">
   {demo?<div className="border border-gold-deep/40 p-3"><h3 className="font-heading text-gold">Equipaggiamento dimostrativo</h3><ul className="list-disc ml-5 mt-2 text-sm">{(attributes.equipaggiamento||[]).map((item,i)=><li key={i}>{item}</li>)}</ul></div>:<EquipmentPlayPanel attributes={attributes} disabled={controlsDisabled} onChange={onChange} dynamic={dynamic} sourceRefs={sourceRefs}/>}
  {!demo&&<><CharacterEvolutionInbox key={"evolution:"+characterId} characterId={characterId} disabled={busy} onApplied={dynamic?.refresh} onOpenCard={id=>{if(dirty&&!window.confirm("Ci sono modifiche non salvate. Uscire dalla scheda?"))return;navigate("/carta/"+encodeURIComponent(id));}}/>
  <CharacterRewardInbox key={characterId} characterId={characterId} disabled={busy} onOpenCard={id=>{if(dirty&&!window.confirm("Ci sono modifiche non salvate. Uscire dalla scheda?"))return;navigate("/carta/"+encodeURIComponent(id));}}/>
  <Button type="button" data-testid="receive-reward-character" variant="outline" className="w-full border-gold-deep/60 text-gold" disabled={busy} onClick={()=>{if(dirty&&!window.confirm("Ci sono modifiche non salvate. Uscire dalla scheda?"))return;navigate("/ricompense?from="+encodeURIComponent(location.pathname));}}><Gift className="w-4 h-4 mr-2"/> RICEVI TRAMITE LINK</Button></>}

  </div>
  <div id="play-section-rest" hidden={tab!=="rest"} className="space-y-3">
  <InspiringLeaderPanel attrs={attributes} refs={sourceRefs} dynamic={dynamic} disabled={controlsDisabled} onChange={onChange}/>
  <details className="border-t border-border pt-4">
   <summary className="cursor-pointer font-heading text-gold">Risorse manuali{resources.length?" ("+resources.length+")":""}</summary>
   <div className="mt-3 space-y-3">
   <p className="text-sm text-muted-foreground">Solo risorse non ancora gestite automaticamente.</p>
   {resources.map(row=><div key={row.index+":"+row.id} className="border border-border p-3">
    <div className="flex flex-wrap items-center justify-between gap-2"><div className="min-w-0"><strong className="text-gold break-words">{row.name}</strong><p className="text-xs text-muted-foreground">{recoveries.find(([v])=>v===row.recovery)?.[1]}</p></div><Counter label={row.name} used={row.used} total={row.total} disabled={controlsDisabled} onChange={delta=>apply(a=>changeResource(a,row.index,delta))}/></div>
    {confirmRemove===row.index?<div className="mt-2 flex flex-wrap gap-2"><span className="text-sm">Rimuovere il contatore?</span><Button type="button" size="sm" disabled={controlsDisabled} onClick={()=>{apply(a=>removeGameResource(a,row.index));setConfirmRemove(null);}}>CONFERMA</Button><Button type="button" size="sm" variant="outline" onClick={()=>setConfirmRemove(null)}>ANNULLA</Button></div>:<button type="button" disabled={controlsDisabled} onClick={()=>setConfirmRemove(row.index)} className="mt-2 text-xs text-muted-foreground underline">Rimuovi contatore</button>}
   </div>)}
   <div className="border border-gold-deep/30 p-3 space-y-2">
    <label className="block text-xs text-gold" htmlFor="resource-name">Nome risorsa</label><Input id="resource-name" value={name} onChange={e=>setName(e.target.value)} maxLength={80} placeholder="Es. Ira" className={field}/>
    <div className="grid grid-cols-2 gap-2"><div><label className="text-xs text-gold" htmlFor="resource-total">Utilizzi massimi</label><Input id="resource-total" type="number" min="1" max="99" inputMode="numeric" value={total} onChange={e=>setTotal(e.target.value)} className={field}/></div><div><label className="text-xs text-gold" htmlFor="resource-recovery">Recupero</label><select id="resource-recovery" value={recovery} onChange={e=>setRecovery(e.target.value)} className="w-full bg-input border border-border h-10 text-sm">{recoveries.map(([v,label])=><option key={v} value={v}>{label}</option>)}</select></div></div>
    <Button type="button" variant="outline" data-testid="play-add-resource" disabled={controlsDisabled||!name.trim()||!gameNumber(total,99)} onClick={add}><Plus className="w-4 h-4 mr-1"/> AGGIUNGI CONTATORE</Button>
   </div>
   </div>
  </details>
  <section className="border-t border-border pt-4 space-y-3">
   <h3 className="font-heading text-xl text-gold">Riposi</h3>
   <div className="flex flex-wrap gap-2"><Button type="button" data-testid="play-short-rest" variant="outline" disabled={controlsDisabled} onClick={()=>{setRecoverDice({});setWizardFormula({cantripFrom:"",cantripTo:"",consulted:false});setScribeScroll({spellId:"",paper:false,quillUsed:false,bookDistance:""});setMonkMeditation(true);setConfirmRest("breve");}}><Sun className="w-4 h-4 mr-2"/> RIPOSO BREVE</Button><Button type="button" data-testid="play-long-rest" variant="outline" disabled={controlsDisabled} onClick={()=>{setRecoverDice({});setWizardFormula({cantripFrom:"",cantripTo:"",consulted:false});setScribeScroll({spellId:"",paper:false,quillUsed:false,bookDistance:""});setDreamRestLocation("");setDreamRestPlane("");setMonkMeditation(true);setConfirmRest("lungo");}}><Moon className="w-4 h-4 mr-2"/> RIPOSO LUNGO</Button></div>
   {wizardFormulaEligible(attributes,sourceRefs)&&<label className="block text-sm"><input type="checkbox" checked={attributes.formule_trucchetti_gioco===true} disabled={controlsDisabled||!!confirmRest} onChange={e=>apply(a=>wizardFormulaToggle(a,e.target.checked,sourceRefs))}/> Formule dei Trucchetti · Tasha (privilegio opzionale concordato per la campagna)</label>}
   <HitDicePanel attrs={attributes} refs={sourceRefs} disabled={controlsDisabled} onChange={onChange}/>
   {confirmRest&&<div className="border border-gold-deep/40 p-3 space-y-2"><p className="text-sm">{confirmRest==="lungo"?"Ripristina PF massimi, azzera PF temporanei e recupera le risorse e gli slot configurati per i riposi.":"Recupera soltanto slot e risorse configurati per il riposo breve. Dopo il riposo puoi spendere i Dadi Vita: TomoForge calcola la cura."}</p>{gameClassContexts(attributes,sourceRefs).some(c=>c.id==="monk"&&c.edition==="2014"&&c.level>=2)&&<label className="block text-xs" data-testid="monk-rest-meditation">Punti Ki<select className={field} value={monkMeditation?"meditate":"skip"} onChange={e=>setMonkMeditation(e.target.value==="meditate")}><option value="meditate">Riposo con almeno 30 minuti di meditazione (recupera Ki)</option><option value="skip">Riposo senza meditazione (mantieni Ki spesi)</option></select></label>}{confirmRest==="lungo"&&aspectMoonKnown(attributes,sourceRefs)&&<p className="text-sm text-gold" data-testid="aspect-moon-rest">Aspetto della Luna: puoi completare il riposo lungo con 8 ore di attività leggera senza dormire.</p>}{confirmRest==="lungo"&&Number(attributes.indebolimento??attributes.livello_indebolimento??0)>0&&(monkTimelessBody({...attributes,mutarforma_gioco:null},sourceRefs)?<p className="text-sm text-gold" data-testid="monk-timeless-rest">Corpo Senza Tempo: non hai bisogno di mangiare o bere per il riposo.</p>:<label className="block"><input type="checkbox" checked={foodAndWater} onChange={e=>setFoodAndWater(e.target.checked)}/> Ho mangiato e bevuto (recupera un livello di indebolimento)</label>)}{confirmRest==="lungo"&&recoveryPlan.needsChoice&&<div className="space-y-1"><p className="text-sm text-gold">Scegli {recoveryPlan.budget} Dadi Vita da recuperare</p>{recoveryPlan.pools.map(p=><label key={p.id} className="block text-sm">{p.name} d{p.die} · {p.used} spesi<input className={field} type="number" inputMode="numeric" min="0" max={p.used} value={recoverDice[p.id]??"0"} onChange={e=>setRecoverDice(old=>({...old,[p.id]:e.target.value}))}/></label>)}</div>}{confirmRest==="lungo"&&dreamDruid(attributes,sourceRefs)?.level>=14&&<div className="space-y-2"><label className="block text-xs">Luogo del riposo lungo (per Viandante dei Sogni)<input className={field} maxLength="100" value={dreamRestLocation} onChange={e=>setDreamRestLocation(e.target.value)}/></label><label className="block text-xs">Piano di esistenza<input className={field} maxLength="100" value={dreamRestPlane} onChange={e=>setDreamRestPlane(e.target.value)}/></label></div>}{monkOption(attributes,"dedicated",sourceRefs)&&<div className="space-y-2 border p-2" data-testid="monk-dedicated-rest"><h4 className="font-heading text-gold">Arma Personalizzata</h4><label className="block">Arma da monaco<select className={field} value={monkDedicated.weaponId} onChange={e=>setMonkDedicated({weaponId:e.target.value,touched:false})}><option value="">Mantieni la scelta precedente</option>{dedicatedChoices.map(w=><option key={w.id} value={w.id}>{w.name}</option>)}</select></label>{monkDedicated.weaponId&&<label className="block"><input type="checkbox" checked={monkDedicated.touched} onChange={e=>setMonkDedicated(old=>({...old,touched:e.target.checked}))}/> Ho toccato l’arma al termine del riposo</label>}</div>}{confirmRest==="lungo"&&attributes.formule_trucchetti_gioco===true&&wizardFormulaEligible(attributes,sourceRefs)&&<div className="space-y-2 border p-2" data-testid="wizard-cantrip-formula"><h4 className="font-heading text-gold">Formule dei Trucchetti</h4><p className="text-xs">Puoi sostituire un solo trucchetto appreso come Mago dopo aver consultato il libro. Lascia vuoto per mantenere quelli attuali.</p><label className="block">Trucchetto da sostituire<select className={field} value={wizardFormula.cantripFrom} onChange={e=>setWizardFormula(old=>({...old,cantripFrom:e.target.value,cantripTo:e.target.value?old.cantripTo:"",consulted:e.target.value?old.consulted:false}))}><option value="">Nessuna sostituzione</option>{formulaOptions.from.map(r=><option key={r.index} value={r.index}>{r.name}</option>)}</select></label>{wizardFormula.cantripFrom!==""&&<><label className="block">Nuovo trucchetto da Mago<select className={field} value={wizardFormula.cantripTo} onChange={e=>setWizardFormula(old=>({...old,cantripTo:e.target.value}))}><option value="">Scegli</option>{formulaOptions.to.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select></label><label className="block"><input type="checkbox" checked={wizardFormula.consulted} onChange={e=>setWizardFormula(old=>({...old,consulted:e.target.checked}))}/> Ho consultato il mio libro degli incantesimi dopo il riposo</label></>}{!formulaOptions.from.length&&<p className="text-xs">Nessun trucchetto appreso da Mago con origine verificata.</p>}</div>}{confirmRest==="breve"&&scribesContext(attributes,sourceRefs)&&<div className="space-y-2 border p-2" data-testid="scribe-book-rest"><h4 className="font-heading text-gold">Libro Risvegliato · trasferimento</h4><p className="text-xs">Durante il riposo breve usa il Calamo Incantato per trasferire la coscienza del libro e gli incantesimi. Le pagine del libro precedente divengono vuote.</p>{scribesQuillAvailable(attributes,sourceRefs)?<><label className="block">Nuovo libro<select aria-label="Nuovo libro risvegliato" className={field} value={scribeReplacement.destination} onChange={e=>setScribeReplacement({destination:e.target.value,sigils:false,destinationAvailable:false,itemId:""})}><option value="">Nessun trasferimento</option><option value="blank">Libro vuoto</option><option value="magic">Libro degli incantesimi magico in sintonia</option></select></label>{scribeReplacement.destination&&<><label className="block"><input type="checkbox" checked={scribeReplacement.destinationAvailable} onChange={e=>setScribeReplacement(s=>({...s,destinationAvailable:e.target.checked}))}/> Ho il nuovo libro effettivamente disponibile</label><label className="block"><input type="checkbox" checked={scribeReplacement.sigils} onChange={e=>setScribeReplacement(s=>({...s,sigils:e.target.checked}))}/> Ho tracciato i sigilli con il Calamo durante il riposo</label>{scribeReplacement.destination==="magic"&&<><label className="block">Oggetto in sintonia<select aria-label="Libro magico in sintonia" className={field} value={scribeReplacement.itemId} onChange={e=>setScribeReplacement(s=>({...s,itemId:e.target.value}))}><option value="">Scegli l’oggetto effettivo</option>{spellbookItems.choices.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select></label>{spellbookItems.status==="loading"?<p role="status" className="text-xs">Verifico i libri in sintonia…</p>:!spellbookItems.choices.length&&<p className="text-xs">Nessun libro magico verificato fra gli oggetti in sintonia.</p>}</>}</>}</>:<p className="text-xs">Prima crea il Calamo Incantato.</p>}</div>}{confirmRest==="lungo"&&scribesContext(attributes,sourceRefs)?.level>=10&&<div className="space-y-2 border p-2" data-testid="scribe-scroll-rest"><h4 className="font-heading text-gold">Scrivano Arcano</h4><p className="text-xs">Al termine del riposo puoi creare una pergamena personale di un incantesimo del libro di 1° o 2° livello con tempo di 1 azione. Verrà lanciato a un livello superiore; la pergamena precedente svanisce comunque.</p>{scribesQuillAvailable(attributes,sourceRefs)?<><label className="block">Incantesimo da trascrivere<select className={field} value={scribeScroll.spellId} onChange={e=>setScribeScroll(old=>({...old,spellId:e.target.value}))}><option value="">Non creare pergamena</option>{scrollOptions.map(r=><option key={r.id} value={r.id}>{r.name} · livello {r.effectiveLevel}</option>)}</select></label>{scribeScroll.spellId&&<><label className="block"><input type="checkbox" checked={scribeScroll.paper} onChange={e=>setScribeScroll(old=>({...old,paper:e.target.checked}))}/> Ho carta o pergamena vuota</label><label className="block"><input type="checkbox" checked={scribeScroll.quillUsed} onChange={e=>setScribeScroll(old=>({...old,quillUsed:e.target.checked}))}/> Uso il Calamo Incantato</label><label className="block">Distanza del libro (m)<input type="number" min="0" max="1.5" step="any" className={field} value={scribeScroll.bookDistance} onChange={e=>setScribeScroll(old=>({...old,bookDistance:e.target.value}))}/></label></>}</>:<p className="text-xs">Prima crea il Calamo Incantato per trascrivere la pergamena.</p>}</div>}{attributes.trasformazione_attiva?.transformation==="starry"&&<p className="text-sm text-gold">Il riposo termina la Forma Siderale.</p>}<div className="flex gap-2"><Button type="button" disabled={controlsDisabled||confirmRest==="breve"&&scribeReplacement.destination==="magic"&&(spellbookItems.status==="loading"||!spellbookItems.choices.some(r=>r.id===scribeReplacement.itemId))} onClick={()=>{try{const pool=managedShape?sharedWildShape(attributes):null;const unified=pool?.merged?adjustWildShape(attributes):{};const patch=restGame({...attributes,...unified},confirmRest,sourceRefs,{hitDiceRecovery:recoverDice,dreamRestLocation,dreamRestPlane,foodAndWater,monkMeditation,wizardFormula,scribeScroll,scribeReplacement:confirmRest==="breve"?scribeReplacement:undefined,attunedSpellbookRecords:spellbookItems.loaded,monkDedicated,catalog});onChange({...unified,...patch});setConfirmRest(null);setScribeReplacement({destination:"",sigils:false,destinationAvailable:false,itemId:""});setMonkDedicated({weaponId:"",touched:false});setFoodAndWater(false);setDreamRestLocation("");setDreamRestPlane("");}catch(e){toast.error(e.message);}}} className="bg-gold text-obsidian">CONFERMA RIPOSO</Button><Button type="button" variant="outline" onClick={()=>setConfirmRest(null)}>ANNULLA</Button></div></div>}
   <p className="text-xs text-muted-foreground">I Dadi Vita e i recuperi collegati ai privilegi vengono calcolati in base alla classe. Le eventuali risorse manuali restano separate.</p>
  </section>
  </div>
  </>}
  {!demo&&<div className="border-t border-gold-deep/40 pt-3 space-y-2">
   {conflict?<p role="alert" className="text-sm text-crimson">La versione salvata è cambiata. Ricarica la scheda prima di continuare: le modifiche locali non saranno sovrascritte automaticamente.</p>:<p role="status" className="text-sm text-gold">{busy?"Salvataggio…":dirty?"Modifiche della sessione da salvare":"Nessuna modifica in sospeso"}</p>}
   <div className="flex flex-wrap gap-2"><Button type="button" data-testid="play-save" disabled={controlsDisabled||!dirty} onClick={onSave} className="bg-gold text-obsidian"><Save className="w-4 h-4 mr-2"/> SALVA SESSIONE</Button>{dirty&&<Button type="button" variant="outline" disabled={busy} onClick={onDiscard}>ANNULLA MODIFICHE</Button>}{conflict&&<Button type="button" variant="outline" disabled={busy} onClick={onReload}>RICARICA SCHEDA</Button>}</div>
  </div>}
 </section>;
}





