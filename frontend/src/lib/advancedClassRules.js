import {markInfusionDeathTransition} from "./infusionDeathFade";
import {dodgeActive,validateDodgeIncoming} from "./dodgeRules";
import {homunculusOwnerDeath} from "./homunculusRules";
import {infusionRetaliationOptions,resolveInfusionRetaliation} from "./artificerInfusions";
import {illusionDefenseState,resolveIllusionDefense} from "./illusionDefenseRules";
import {absorbResistance,absorbElementsAvailability,absorbElementsReactionOptions,absorbTypes} from "./absorbElementsRules";
import {activateSpell} from "./characterLivingCards";
import {shieldSpellActive} from "./shieldSpellRules";
import {resolveMagicMissiles} from "./magicMissileRules";
import {metamagicCharismaCap} from "./effectiveAbility";
import {signCurseIncomingTargets,signCurseIncomingCheck} from "./bestowCurseRules";
import {banePenalty,selfBaned} from "./baneSpellRules";
import {shroudIncomingMode,selfShrouded,endSelfShroud} from "./shroudSpellRules";
import {resolveScorchingRays} from "./scorchingRays";
import {resolveEldritchBeams} from "./eldritchBeams";
import {endPactObjectsOnDeath} from "./warlockPacts";
import {devilSightKnown,devilSightSees,ghostGazeActive,ghostDarkvisionSees} from "./warlockSenses";
import {alertKnown,alertUnseenAdvantage} from "./socialFeats";
import {highSorceryWardAvailable,highSorceryWard} from "./highSorceryFeats";
import {planarSootheAvailable,planarSoothe} from "./planarFeats";
import {giantSuccessorInfo,giantStormActive,giantFrostReaction,giantCloudReaction} from "./giantSuccessorRules";
import {racialTalent} from "./racialTalentRules";
import {flegestoActive,flegestoRetaliation} from "./flegestoRules";
import {wildBarbDamageEvent} from "./wildMagicBarbarian";
import {hasFightingStyle} from "./fightingStyles";
import {returnedMissileFacts} from "./returnedMissile";
import {crownChampionActive,oathbreakerResistance} from "./crownOathbreaker";
import {battleragerRetaliation,battleragerRetaliationPatch} from "./battlerager";
import {scribesCommunionAvailable,scribesCommunion,endScribesOnDeath} from "./scribesRules";
import {tombAvailable,tombStart,tombActive} from "./warlockInvocationFeatures";
import {spiritActive,spiritRetaliation} from "./spiritsBard";
import {lunarBoonDiscount} from "./lunarSorcery";
import {astralDeflectAvailable,astralDeflect} from "./astralMonk";
import {drakeReflexAvailable,drakeReflex} from "./rangerCompanions";
import {disperseAvailable,disperseSwarm} from "./tashaRanger";
import {reconcileWildfirePatch} from "./wildfireDruid";
import {fungalCriticalProtected} from "./sporeDruid";
import {spendBastionDice,tashaSorceryInfo,tranceActive} from "./tashaSorcery";
import {wildSurgeActive,wildPlant,breakWildPlant} from "./wildSorcery";
import {stormFuryAvailable,stormFury} from "./sorcererOrigins";
import {amongDead,undyingPatron} from "./undeadPatrons";
import {guardianCoilAvailable,guardianCoil} from "./fathomlessPatron";
import {samuraiExtraTurn} from "./samuraiDeath";
import {wardingManeuverAvailable,wardingManeuver,cavalierInfo} from "./cavalier";
import {psiWarriorInfo,psiField} from "./psiWarrior";
import {dampenElementsReady,dampenTypes,clericReactionPool,sentinelAtDeathsDoor} from "./clericReactions";
import {mastermindMisdirection,misdirectionAvailable} from "./mastermindRules";
import {redemptionCapstone,redemptionDamageSource,redemptionReflect,redemptionState} from "./redemptionPaladin";
import {conquestInvincible} from "./conquestPaladin";
import {ancientsAura} from "./paladinOathRules";
import {martialAdeptKnown} from "./martialTalentRules";
import {hunterChoice} from "./hunterRules";
import {spectralDefense} from "./horizonWalker";
import {landStride} from "./landDruid";
import {thoughtShield,thoughtReflection} from "./greatOldOne";
import {fiendResilience,fiendResists} from "./fiendPatron";
import {hexArmorAvailable,hexArmorReaction} from "./hexblade";
import {songDefenseSlots,songDefense} from "./bladesinger";
import {activePolymorph} from "./shapechanger";
import {illusorySelfAvailable,illusorySelf} from "./illusionistRules";
import {absorbArcaneWard,abjurationWard,spellResistance} from "./abjuration";
import {activeWildForm,wildDefenseTraits} from "./wildShapeRules";
import {selfWard} from "./deathWard";
import {hasSurvivalRules,survivalDamageOptions,resolveSurvivalChoice} from "./survivalRules";
import {isZealotContext} from "./zealotRules";
import {swashbuckler} from "./swashbuckler";
import {combatArmorClass,warMage,arcaneDeflectionAvailable,arcaneDeflectionDefense,arcaneDeflectionPatch,durableMagicBonus,powerSurgeInfo} from "./warMagic";
import {resolveSpellDamage} from "./spellDamageRules";
import {metamagicDefinitions,transmutableDamageTypes} from "./metamagicOptions";
import {battleMasterContext,battleManeuverAvailable,battleParry} from "./battleMaster";
// Explicit 2014 rules; all level gates use the level of the relevant class.
// A player records facts of an event, never whether a rule is applicable.
import {gameClassContexts,classFeatures,classState,featurePool,adjustClassPool,classIncapacitated,spellClassCandidates,halfOrc2014,classIncapacityPatch} from "./classFeatures";
import {gameNumber,changeVitals,gameVitals} from "./characterPlay";
import {actionBlock,consumeTurnAction,turnState,gameRuleset} from "./turnActions";
import {classDefenseTraits} from "./classExtensions";
import {resolveCheck,checkRollMode} from "./checkRules";
import {hasAdvanceFeat} from "./abilityAdvance";
import {shieldMasterBonus,defensiveDuelistAC} from "./combatFeats";
import {normalizeRuleName as norm} from "./transformationState";
export {metamagicDefinitions} from "./metamagicOptions";

const cls=(a,id,refs=[])=>gameClassContexts(a,refs).find(c=>c.id===id&&c.edition==="2014");
export const classLevel=(a,id,refs=[])=>cls(a,id,refs)?.level??0;
const score=(a,k)=>gameNumber(a[k],30);
const mod=(a,k)=>{const s=score(a,k);return s===null?null:Math.floor((s-10)/2);};
const sign=n=>n>=0?"+"+n:String(n);
const any=(a,ids,level,refs)=>ids.some(id=>classLevel(a,id,refs)>=level);
export const hasEvasion=(a,refs=[])=>any(a,["rogue","monk"],7,refs)||hunterChoice(a,"evasion",refs);
export const hasUncannyDodge=(a,refs=[])=>classLevel(a,"rogue",refs)>=5||hunterChoice(a,"dodge",refs);
export const hasDeflectMissiles=(a,refs=[])=>classLevel(a,"monk",refs)>=3;
export const hasSlowFall=(a,refs=[])=>classLevel(a,"monk",refs)>=4;
export const damageTypes=["Contundente","Perforante","Tagliente","Acido","Freddo","Fuoco","Forza","Fulmine","Necrotico","Veleno","Psichico","Radioso","Tuono"];
export function damageReactionOptions(a,kind,refs=[],dynamic,catalog,type=""){
 if(classIncapacitated(a)||actionBlock(a,"reaction"))return [];
 return [...infusionRetaliationOptions(a,kind,refs,dynamic).map(r=>({key:r.id,label:r.label})),...(kind!=="fall"&&absorbTypes.includes(norm(type))&&absorbElementsAvailability(a,catalog,refs,dynamic)?[{key:"absorb-elements",label:"Assorbire Elementi · resistenza e primo colpo successivo"}]:[]),...(highSorceryWardAvailable(a,refs)?[{key:"sorcery-ward",label:"Protezione delle Vesti Bianche"}]:[]),...(planarSootheAvailable(a,refs)?[{key:"planar-soothe",label:"Lenire il Dolore · reazione"}]:[]),...(["visible-hit","melee-hit","ranged-weapon-hit"].includes(kind)&&giantSuccessorInfo(a,"giant-frost",refs)?.pool?.available>0?[{key:"giant-frost",label:"Vendetta Gelida · reazione dopo danni"}]:[]),...(["visible-hit","melee-hit","ranged-weapon-hit"].includes(kind)&&giantSuccessorInfo(a,"giant-cloud",refs)?.pool?.available>0?[{key:"giant-cloud",label:"Fuga tra le Nuvole · resistenza e teletrasporto"}]:[]),...(scribesCommunionAvailable(a,refs)?[{key:"scribes-communion",label:"Comunione con il Testo · annulla il danno e perde incantesimi"}]:[]),...(tombAvailable(a,refs)?[{key:"tomb-levistus",label:"Tomba di Levistus · PF temporanei e ghiaccio"}]:[]),...(astralDeflectAvailable(a,refs)?[{key:"astral-deflect",label:"Deviare Energia · d10 + Saggezza"}]:[]),...(drakeReflexAvailable(a,refs)?[{key:"drake-reflex",label:"Resistenza Riflessiva · danno a te"}]:[]),...(disperseAvailable(a,refs)?[{key:"swarm-disperse",label:"Dispersione Brulicante · resistenza e teletrasporto"}]:[]),...(typeof kind==="string"&&kind.startsWith("melee-hit")&&stormFuryAvailable(a,refs)?[{key:"storm-fury",label:"Furia della Tempesta"}]:[]),...(guardianCoilAvailable(a,refs)?[{key:"guardian-coil",label:"Spirale Guardiana · riduci danno"}]:[]),...(typeof kind==="string"&&kind.includes("hit")&&wardingManeuverAvailable(a,catalog,refs)?[{key:"cavalier-ward",label:"Manovra Protettiva · d8 CA"}]:[]),...(psiWarriorInfo(a,refs)?.available>0?[{key:"psi-field",label:"Campo Protettivo · riduci danno"}]:[]),...(typeof kind==="string"&&kind.includes("hit")&&clericReactionPool(a,"sentinel",refs)?.available>0?[{key:"grave-sentinel",label:"Sentinella alla Porta della Morte · annulla critico"}]:[]),...(kind!=="fall"&&dampenElementsReady(a,refs)?[{key:"dampen-elements",label:"Mitigare Elementi · resistenza a un danno elementale"}]:[]),...(typeof kind==="string"&&kind.includes("hit")&&misdirectionAvailable(a,refs)?[{key:"mastermind-misdirection",label:"Fuorviare · cambia bersaglio dell’attacco"}]:[]),...(typeof kind==="string"&&kind.includes("hit")&&spectralDefense(a,refs)?[{key:"spectral-defense",label:"Difesa Spettrale · resistenza a tutto l’attacco"}]:[]),...(typeof kind==="string"&&kind.includes("hit")&&hexArmorAvailable(a,refs)?[{key:"hex-armor",label:"Armatura dei Sortilegi · d6 4–6 manca"}]:[]),...(songDefenseSlots(a,refs,dynamic).length?[{key:"song-defense",label:"Canzone di Difesa · 5 PF per livello slot"}]:[]),...(typeof kind==="string"&&kind.includes("hit")&&illusorySelfAvailable(a,refs)?[{key:"illusory-self",label:"Sosia Illusorio · attacco mancato automaticamente"}]:[]),...(["visible-hit","unseen-hit","melee-hit","melee-hit-unseen","ranged-weapon-hit","ranged-weapon-hit-unseen"].includes(kind)&&arcaneDeflectionDefense(a,refs,dynamic)?[{key:"arcane-deflection",label:"Deviazione Arcana · +2 CA al colpo"}]:[]),...(["melee-hit","melee-hit-unseen"].includes(kind)&&battleManeuverAvailable(a,catalog,"parry",refs)?[{key:"battle-parry",label:"Parata · dado di superiorità"}]:[]),...(["visible-hit","melee-hit","ranged-weapon-hit"].includes(kind)&&hasUncannyDodge(a,refs)?[{key:"dodge",label:"Schivata Prodigiosa"}]:[]),...(kind==="fall"&&hasSlowFall(a,refs)?[{key:"slow-fall",label:"Lentezza di Caduta"}]:[]),...(["ranged-weapon-hit","ranged-weapon-hit-unseen"].includes(kind)&&hasDeflectMissiles(a,refs)?[{key:"deflect",label:"Deviare Proiettili"}]:[]),...(kind==="dex-success"&&!hasEvasion(a,refs)&&shieldMasterBonus(a,dynamic)!==null?[{key:"shield-master",label:"Maestro degli Scudi"}]:[]),...(["melee-hit","melee-hit-unseen"].includes(kind)&&defensiveDuelistAC(a,catalog,refs,dynamic)?[{key:"defensive-duelist",label:"Duellante Difensivo"}]:[])];
}
export function damageTypeRequired(a,refs=[],dynamic,catalog){
 const traits=classDefenseTraits(gameClassContexts(a,refs),a);
 const formTraits=wildDefenseTraits(a,{nonmagicalAttack:true});
 return Boolean(absorbResistance(a)||absorbElementsAvailability(a,catalog,refs,dynamic)||shieldSpellActive(a)||crownChampionActive(a,refs)||oathbreakerResistance(a,refs)||tombActive(a,refs)||wildPlant(a)||wildSurgeActive(a,"piercing",refs)||wildSurgeActive(a,"shield",refs)||dampenElementsReady(a,refs)||thoughtShield(a,refs)||fiendResilience(a,refs)||formTraits.immunity.length||formTraits.resistance.length||formTraits.vulnerability.length||traits.immunity.length||traits.resistance.length||classState(a).active.rage||dynamic?.resistances?.length||a.resistenze?.length||hasAdvanceFeat(a,"heavy-armor-master"));
}
// 2014 Rogue 18: incoming attack rolls cannot have advantage while the
// Rogue is not incapacitated. Preserve real disadvantage or ordinary rolls;
// do not invent an opponent's roll or reverse a hit already resolved by DM.
export function elusiveActive(a,refs=[]){return !activePolymorph(a)&&!classIncapacitated(a)&&gameClassContexts(a,refs).some(c=>c.id==="rogue"&&c.edition==="2014"&&c.level>=18);}
export function incomingAdvantageBlocked(a,refs=[]){return elusiveActive(a,refs)||tranceActive(a,refs)||giantStormActive(a,refs);}
export function canResolveDamage(a,refs=[],dynamic,catalog){
 try{const traits=classDefenseTraits(gameClassContexts(a,refs),a);return Boolean(dodgeActive(a,refs,dynamic,catalog)||infusionRetaliationOptions(a,"melee-hit",refs,dynamic).length||illusionDefenseState(a).mirror||illusionDefenseState(a).blur||absorbResistance(a)||absorbElementsAvailability(a,catalog,refs,dynamic)||shieldSpellActive(a)||devilSightKnown(a,refs)||ghostGazeActive(a,refs)||alertKnown(a,refs)||highSorceryWardAvailable(a,refs)||planarSootheAvailable(a,refs)||giantStormActive(a,refs)||giantSuccessorInfo(a,"giant-frost",refs)?.pool?.available>0||giantSuccessorInfo(a,"giant-cloud",refs)?.pool?.available>0||flegestoActive(a,refs)||elusiveActive(a,refs)||crownChampionActive(a,refs)||oathbreakerResistance(a,refs)||scribesCommunionAvailable(a,refs)||tombAvailable(a,refs)||tombActive(a,refs)||astralDeflectAvailable(a,refs)||drakeReflexAvailable(a,refs)||disperseAvailable(a,refs)||fungalCriticalProtected(a,refs)||tashaSorceryInfo(a,refs)?.state.ward?.self||tranceActive(a,refs)||wildPlant(a)||wildSurgeActive(a,"piercing",refs)||wildSurgeActive(a,"shield",refs)||stormFuryAvailable(a,refs)||undyingPatron(a,refs)||guardianCoilAvailable(a,refs)||cavalierInfo(a,refs)?.level>=7&&cavalierInfo(a,refs)?.wardAvailable>0||psiWarriorInfo(a,refs)?.available>0||clericReactionPool(a,"sentinel",refs)?.available>0||dampenElementsReady(a,refs)||misdirectionAvailable(a,refs)||spectralDefense(a,refs)||landStride(a,refs)||thoughtShield(a,refs)||fiendResilience(a,refs)||gameVitals(a).current===0||activeWildForm(a)?.form.formKind==="elemental"||selfWard(a)||abjurationWard(a,refs)?.hp>0||spellResistance(a,refs)||ancientsAura(a,refs)||conquestInvincible(a,refs)||redemptionCapstone(a,refs)||hasSurvivalRules(a,refs)||hexArmorAvailable(a,refs)||songDefenseSlots(a,refs,dynamic).length||arcaneDeflectionAvailable(a,refs)||illusorySelfAvailable(a,refs)||(battleMasterContext(a,refs)&&classState(a).items["battle-maneuvers"]?.includes("parry")||martialAdeptKnown(a).includes("parry")||hasFightingStyle(a,"superior-technique",refs)&&classState(a).items["battle-technique"]?.includes("parry")))||hasUncannyDodge(a,refs)||hasEvasion(a,refs)||hasSlowFall(a,refs)||hasDeflectMissiles(a,refs)||Boolean(classState(a).active.rage)||Boolean(dynamic?.resistances?.length)||Boolean(traits.immunity.length||traits.resistance.length)||hasAdvanceFeat(a,"heavy-armor-master")||hasAdvanceFeat(a,"dungeon-delver")||hasAdvanceFeat(a,"shield-master")||hasAdvanceFeat(a,"defensive-duelist")||Boolean(Array.isArray(a.resistenze)?a.resistenze.length:a.resistenze);}catch{return false;}
}
export function resolveDamageEvent(a,{amount,kind="other",type="",reaction="",battleragerHit=null,wildBarbRetaliation=null,flegestoHit=null,spiritVendetta=null,nonmagicalAttack=false,weaponAttack=false,trap=false,spellDamage=false,fiendOrigin="other",thoughtSource="",redemptionSource="",redemptionCreature,incomingAttackMode="",incomingSeesInvisible=false,signCurseAttacker="",incomingOtherAdvantage=false,incomingDarknessOnly=false,incomingDarknessNonmagical=false,incomingDarknessDistance="",misdirectionTarget="",misdirectionDistance="",misdirectionCover=false,misdirectionTargeted=false,mundanePlantMovement=false,astralDeflectRoll="",deflectRoll="",parryRoll="",missileCatchable=false,returnMissile=false,returnOutcome="",returnInput=null,relentlessRoll="",relentlessSecond="",attackTotal="",songSlot="",hexAttacker="",hexArmorRoll="",critical=false,cavalierGuardRoll="",psiFieldRoll="",coilDistance="",coilRoll="",sentinelAttacker="",sentinelNormal="",shroudTargets=[],survivalChoice="",survivalRoll="",survivalSecond="",survivalExternal="normal",survivalBonus="",survivalFallback="",huskRoll="",huskWait="",huskTargets=[],undyingWard=null,stormFuryInput=null,clockWardDice=[],wildMissile=false,shieldMissile=false,shieldNatural20=false,sporeNormalDamage="",wildfireDistance="",swarmDisperse=null,drakeDistance="",scribeCommunion=null,giantFrostInput=null,giantCloudInput=null,planarSootheRoll="",sorceryWardInput=null,absorbInput=null,illusionInput=null,infusionRetaliationInput=null}={},refs=[],dynamic,catalog){
 if(activePolymorph(a))throw Error("Usa i danni effettivi della forma di Metamorfosi.");
 if(!["other","mundane","magical","silvered"].includes(fiendOrigin))throw Error("Origine della Resilienza Immonda non valida.");
 if(typeof spellDamage!=="boolean"||spellDamage&&(nonmagicalAttack||kind==="fall"))throw Error("Origine del danno non valida.");
 if(!Array.isArray(shroudTargets)||shroudTargets.length&&reaction!=="arcane-deflection")throw Error("Sudario di Deviazione richiede Deviazione Arcana.");
 const raw=gameNumber(amount);
 if(raw===null||typeof critical!=="boolean"||typeof kind!=="string"||critical&&!kind.includes("hit")||!["other","visible-hit","unseen-hit","melee-hit","melee-hit-unseen","ranged-weapon-hit","ranged-weapon-hit-unseen","dex-success","dex-failure","fall"].includes(kind)||type&&!damageTypes.includes(type))throw Error("Dati del danno non validi.");
 const defense=illusionDefenseState(a);
 // Among the Dead must establish whether the attacker can even target
 // this creature before Mirror Image can redirect an eligible attack.
 const preWard=undyingWard&&kind.includes("hit")&&(defense.mirror||defense.blur)?amongDead(a,undyingWard,refs):null;
 if(preWard&&!preWard.patrono_imperituro_gioco.last.immune&&!preWard.patrono_imperituro_gioco.last.success){
  if(reaction)throw Error("Il non morto non può bersagliarti: nessuna reazione a questo danno.");
  return {patch:preWard,damage:0,effects:["In Mezzo ai Morti: il non morto deve cambiare bersaglio o rinunciare."],targetPrevented:true,caught:false,relentless:null,survivalOffer:{options:[],needsType:false,wild:false},survivalResult:null};
 }
 const illusion=resolveIllusionDefense(a,{kind,input:illusionInput,attackTotal,incomingAttackMode,otherAdvantage:incomingOtherAdvantage||kind.includes("unseen")&&!alertUnseenAdvantage(a,kind,refs),dynamic,refs});
 // A Mirror Image duplicate is a different target; the owner's Dodge
 // cannot impose disadvantage against it. Apply Dodge on all real owner
 // attacks, even when another defense determines that the attack missed.
 if(!illusion?.redirected)validateDodgeIncoming(a,{kind,mode:incomingAttackMode,otherAdvantage:incomingOtherAdvantage},refs,dynamic,catalog);
 if(illusion?.prevented){if(reaction)throw Error("L’illusione ha annullato l’attacco: nessuna reazione al colpo.");return {patch:{...preWard,...illusion.patch},damage:0,effects:[illusion.message],illusionPrevented:true,caught:false,relentless:null,survivalOffer:{options:[],needsType:false,wild:false},survivalResult:null};}
 if(illusion){critical=illusion.natural===20;shieldNatural20=critical;}
 if(absorbResistance(a)&&!type)throw Error("Assorbire Elementi: indica il tipo di danno effettivo.");
 // The active, source-verified Shield spell also protects against its triggering hit.
 // A prevented event spends no second reaction and cannot trigger on-hit damage or retaliation.
 const shieldMiss=message=>{if(reaction)throw Error("Scudo ha annullato l’evento: non utilizzare un’altra reazione.");return {patch:{},damage:0,effects:[message],caught:false,relentless:null,survivalOffer:{options:[],needsType:false,wild:false},survivalResult:null};};
 if(shieldMissile===true){if(!shieldSpellActive(a)||kind!=="other"||norm(type)!=="forza")throw Error("Scudo: l’immunità riguarda soltanto Dardo Incantato effettivo.");return shieldMiss("Scudo: Dardo Incantato annullato");}
 if(shieldSpellActive(a)&&kind.includes("hit")){
  const ac=combatArmorClass(a,refs,dynamic),hit=gameNumber(attackTotal,100);
  if(typeof shieldNatural20!=="boolean"||ac===null||!shieldNatural20&&(!hit||String(attackTotal??"").trim()===""))throw Error("Scudo: indica il totale effettivo del tiro per colpire o il 20 naturale.");
  if(!shieldNatural20&&hit<ac)return shieldMiss("Scudo: attacco mancato contro CA "+ac);
 }
 if(!["","normal","advantage","disadvantage"].includes(incomingAttackMode)||incomingAttackMode&&!kind.includes("hit"))throw Error("Modalità del tiro per colpire avversario non valida.");
 if(kind.includes("unseen")&&incomingDarknessOnly===true&&(devilSightKnown(a,refs)||ghostGazeActive(a,refs)&&incomingDarknessNonmagical===true)){
  const d=String(incomingDarknessDistance??"").trim();if(!d||!Number.isFinite(Number(d))||Number(d)<0)throw Error("Indica la distanza effettiva dell’attaccante nell’oscurità.");
  if(devilSightSees(a,{darknessOnly:true,darknessDistance:incomingDarknessDistance},refs))throw Error("Vista del Diavolo: l’attaccante entro 36 m nell’oscurità è visibile. Registra il colpo come visibile.");
  if(ghostDarkvisionSees(a,{darknessOnly:true,darknessNonmagical:incomingDarknessNonmagical,darknessDistance:incomingDarknessDistance},refs))throw Error("Sguardo Fantasma: l’attaccante entro 9 m nell’oscurità non magica è visibile. Registra il colpo come visibile.");
 }
 shroudIncomingMode(a,{kind,mode:incomingAttackMode,seesInvisible:incomingSeesInvisible,otherAdvantage:incomingOtherAdvantage||kind.includes("unseen")&&!alertUnseenAdvantage(a,kind,refs)});
 if(kind.includes("hit")&&signCurseIncomingTargets(a).length&&incomingAttackMode)signCurseIncomingCheck(a,{target:signCurseAttacker,mode:incomingAttackMode,otherAdvantage:incomingOtherAdvantage||kind.includes("unseen")&&!alertUnseenAdvantage(a,kind,refs)});
 if(incomingAttackMode==="advantage"&&alertUnseenAdvantage(a,kind,refs)&&incomingOtherAdvantage!==true)throw Error("Allerta: il fatto che l’attaccante non sia visto non gli concede vantaggio; registra un’altra causa effettiva o correggi il tiro.");
 if(incomingAttackMode==="advantage"&&incomingAdvantageBlocked(a,refs))throw Error((elusiveActive(a,refs)?"Inafferrabile":giantStormActive(a,refs)?"Aura del Vortice":"Trance dell’Ordine")+": il tiro avversario non può avere vantaggio. Registra il tiro corretto senza vantaggio prima del danno.");
 const redemptionProtected=redemptionDamageSource(a,{source:redemptionSource,creature:redemptionCreature,kind},refs);
 let damage=raw,hitOccurred=kind.includes("hit");const effects=[];let wardPatch=preWard??{};const spikeEvent=battleragerHit?battleragerRetaliation(a,{...battleragerHit,kind},refs):null;
 if(critical&&fungalCriticalProtected(a,refs)){const normal=gameNumber(sporeNormalDamage,raw);if(normal===null||String(sporeNormalDamage??"").trim()===""||normal>raw)throw Error("Corpo Fungino: indica il danno normale senza dadi aggiuntivi del critico.");damage=normal;critical=false;effects.push("Corpo Fungino: critico trasformato in colpo normale");}
 if(wildMissile===true){if(!wildSurgeActive(a,"shield",refs)||norm(type)!=="forza")throw Error("Immunità a Dardo Incantato non disponibile.");damage=0;effects.push("Scudo spettrale: immune a Dardo Incantato");}
 if(undyingWard){if(!undyingPatron(a,refs))throw Error("In Mezzo ai Morti non disponibile.");wardPatch=preWard??amongDead(a,undyingWard,refs);const ward=wardPatch.patrono_imperituro_gioco.last;if(!ward.immune&&!ward.success){if(reaction)throw Error("Il non morto non può bersagliarti: nessuna reazione a questo danno.");damage=0;hitOccurred=false;effects.push("In Mezzo ai Morti: il non morto deve cambiare bersaglio o rinunciare.");}}

 if(mundanePlantMovement===true){if(!landStride(a,refs)||kind!=="other")throw Error("Il beneficio si applica al passaggio attraverso piante non magiche.");damage=0;effects.push("Andatura sul Territorio: nessun danno dalle piante non magiche attraversate.");}let caught=false,relentless=null,spent={};
 // For dexterity save events, enter the full, unreduced damage. Evasion
 // replaces the ordinary half-on-success rule, rather than halving twice.
 if(kind.startsWith("dex-")){
  const evasion=hasEvasion(a,refs);
  if(evasion){damage=kind==="dex-success"?0:Math.floor(damage/2);effects.push("Evasione");}
  else if(kind==="dex-success"){damage=Math.floor(damage/2);effects.push("TS riuscito");}
 }
 let turn={},cavalierResistance=false;
 if(reaction){
  const valid=damageReactionOptions(a,kind,refs,dynamic,catalog,type).find(r=>r.key===reaction);
  if(!valid)throw Error("Questa reazione non è disponibile per il danno registrato.");
  if(!["absorb-elements","infusion-blind","infusion-repel"].includes(reaction))turn=consumeTurnAction(a,"reaction");
  if(["infusion-blind","infusion-repel"].includes(reaction)){const r=resolveInfusionRetaliation(a,reaction,{kind,hit:hitOccurred,input:infusionRetaliationInput},refs,dynamic);turn=r.patch;effects.push(r.message);}
  else if(reaction==="absorb-elements"){/* Cast only when damage survives immunity and previous reductions. */}
  else if(reaction==="sorcery-ward"){const r=highSorceryWard(a,{...sorceryWardInput,self:true,amount:damage},refs);turn=r.patch;damage=r.damage;effects.push("Protezione delle Vesti Bianche: −"+r.reduction+" danni");}
  else if(reaction==="planar-soothe"){const r=planarSoothe(a,{target:"Me stesso",self:true,amount:damage,roll:planarSootheRoll},refs);turn=r.patch;damage=r.damage;effects.push("Lenire il Dolore: −"+r.reduced+" danni");}
  else if(reaction==="giant-cloud"){turn=giantCloudReaction(a,{...giantCloudInput,visible:true,incomingAttack:true},refs);effects.push("Fuga tra le Nuvole: teletrasporto "+giantCloudInput.distance+" m");}
  else if(reaction==="giant-frost"){/* resolve only after actual effective incoming damage */}
  else if(reaction==="tomb-levistus"){if(damage<=0)throw Error("Tomba di Levistus richiede danni effettivi.");turn=tombStart(a,refs);effects.push("Tomba di Levistus: "+turn.pf_temporanei+" PF temporanei");}
  else if(reaction==="drake-reflex"){if(damage<=0)throw Error("Resistenza Riflessiva richiede danno effettivo.");turn=drakeReflex(a,{distance:drakeDistance},refs);effects.push("Resistenza Riflessiva");}
  else if(reaction==="astral-deflect"){const r=astralDeflect(a,{type,damage,roll:astralDeflectRoll},refs,dynamic);turn=r.patch;damage=r.damage;effects.push("Deviare Energia: −"+r.reduction+" danni");}
  else if(reaction==="swarm-disperse"){if(damage<=0)throw Error("Dispersione Brulicante richiede danno effettivo.");turn=disperseSwarm(a,swarmDisperse??{},refs);effects.push("Dispersione Brulicante: teletrasporto "+swarmDisperse.distance+" m");}
  else if(reaction==="storm-fury"){turn=stormFury(a,{...stormFuryInput,meleeHit:kind.startsWith("melee-hit")},refs);const r=turn.stregoneria_tempesta_gioco.lastFury;effects.push("Furia della Tempesta: "+r.damage+" fulmine"+(r.push?" e spinta "+r.push+" m":""));}
  else if(reaction==="cavalier-ward"){const result=wardingManeuver(a,{self:true,hit:true,critical,attackTotal,ac:combatArmorClass(a,refs,dynamic),die:cavalierGuardRoll,damage},catalog,refs);turn=result.patch;damage=result.damage;cavalierResistance=result.resistance;if(result.patch.cavaliere_errante_gioco?.lastWard?.hit===false)hitOccurred=false;}
  else if(reaction==="guardian-coil"){const result=guardianCoil(a,{target:"Me stesso",self:true,distance:coilDistance,received:true,damage,roll:coilRoll},refs);turn=result.patch;damage=result.damage;effects.push("Spirale Guardiana");}
  else if(reaction==="psi-field"){const result=psiField(a,{self:true,damage,roll:psiFieldRoll,received:true},refs);turn=result.patch;damage=result.damage;}
  else if(reaction==="grave-sentinel"){const normal=gameNumber(sentinelNormal,raw);if(critical!==true||normal===null||String(sentinelNormal??"").trim()===""||normal>raw)throw Error("Sentinella: registra il danno normale senza dadi/effetti aggiuntivi del critico.");turn=sentinelAtDeathsDoor(a,{attacker:sentinelAttacker,victim:"Me stesso",distance:0,visible:true,critical:true},refs);damage=normal;critical=false;effects.push("Critico trasformato in colpo normale");}
  else if(reaction==="dampen-elements"){if(raw<=0||!dampenTypes.includes(norm(type)))throw Error("Mitigare Elementi richiede danni effettivi da acido, freddo, fuoco, fulmine o tuono.");}
  else if(reaction==="mastermind-misdirection"){turn=mastermindMisdirection(a,{target:misdirectionTarget,distance:misdirectionDistance,grantingCover:misdirectionCover,targeted:misdirectionTargeted},refs);damage=0;hitOccurred=false;effects.push("Attacco deviato su "+misdirectionTarget.trim()+", risolvi l’attacco contro la sua CA.");}
  else if(reaction==="hex-armor"){const hex=hexArmorReaction(a,{target:hexAttacker,roll:hexArmorRoll},refs);turn=hex.patch;if(hex.miss){damage=0;hitOccurred=false;effects.push("Attacco mancato automaticamente");}}
  else if(reaction==="song-defense"){const song=songDefense(a,songSlot,damage,refs,dynamic);damage-=song.reduction;spent=song.patch;}
  else if(reaction==="illusory-self"){turn=illusorySelf(a,kind,refs);damage=0;hitOccurred=false;}
  else if(reaction==="dodge")damage=Math.floor(damage/2);
  else if(reaction==="shield-master")damage=0;
  else if(reaction==="arcane-deflection"){
   const defense=arcaneDeflectionDefense(a,refs,dynamic),hit=gameNumber(attackTotal,99);
   if(!defense||typeof critical!=="boolean"||!critical&&(hit===null||hit<defense.ac))throw Error("Indica il totale del tiro per colpire avversario (o un critico).");
   turn=arcaneDeflectionPatch(a,refs,shroudTargets);
   if(!critical&&hit<defense.ac+2){damage=0;hitOccurred=false;effects.push("Attacco mancato · CA "+(defense.ac+2));}
   else effects.push("L’attacco colpisce comunque");
  }
  else if(reaction==="defensive-duelist"){
   const defense=defensiveDuelistAC(a,catalog,refs,dynamic),hit=gameNumber(attackTotal,99);
   if(!defense||typeof critical!=="boolean"||!critical&&(hit===null||hit<defense.ac))throw Error("Indica il totale del tiro per colpire al tavolo (o un critico).");
   if(!critical&&hit<defense.ac+defense.bonus){damage=0;hitOccurred=false;effects.push("Attacco mancato · CA "+(defense.ac+defense.bonus));}
   else effects.push("L’attacco colpisce comunque");
  }
  else if(reaction==="battle-parry"){
   if(raw<=0)throw Error("Parata richiede danni subiti da un attacco in mischia.");
   const parry=battleParry(a,catalog,parryRoll,refs,dynamic);damage=Math.max(0,damage-parry.reduction);spent=parry.patch;
  }
  else if(reaction==="slow-fall")damage=Math.max(0,damage-5*classLevel(a,"monk",refs));
  else if(reaction==="deflect"){
   const die=gameNumber(deflectRoll,10),dex=mod({...a,des:dynamic?.status==="ready"?dynamic.scores?.des??a.des:a.des},"des"),level=classLevel(a,"monk",refs);
   if(!die||dex===null)throw Error("Indica il d10 (1–10) e la Destrezza del personaggio.");
   damage=Math.max(0,damage-Math.max(0,die+dex+level));
   caught=damage===0&&missileCatchable===true;
   if(caught)effects.push("Proiettile afferrato");
   if(returnMissile){
    const ki=classFeatures(a,refs).find(f=>f.id==="ki");
    if(!caught||!ki||featurePool(a,ki).available<1||(selfShrouded(a)||selfBaned(a))&&!returnInput||!returnInput&&!["miss","hit","critical"].includes(returnOutcome))throw Error("Il rilancio richiede un proiettile afferrato, 1 Ki e l'esito del tiro per colpire.");
    spent=adjustClassPool(a,ki,1);
    // The returned missile is a monk-weapon attack made during the same
    // reaction; it must never charge another reaction or Attack action.
    const returned=returnInput?returnedMissileFacts(a,returnInput,catalog,refs,dynamic):{outcome:returnOutcome,range:6,longRange:18,proficiency:2+Math.floor((Number(a.livello)-1)/4)};
    if(returned.lucky)spent={...spent,...adjustClassPool({...a,...spent},classFeatures(a,refs).find(f=>f.id==="lucky"),1)};
    turn.turno_gioco={...turn.turno_gioco,returnedMissile:returned};
    effects.push("Proiettile rilanciato · "+({miss:"mancato",hit:"colpito",critical:"critico"}[returned.outcome])+(returned.damage!=null?" · "+returned.damage+" danni "+returned.damageType.toLowerCase():""));
   }
  }
  effects.push(valid.label);
 }
 // The ward is a separate entity. Only personal overflow reaches the
 // wizard's resistance, immunity, temporary HP and concentration.
 const arcane=absorbArcaneWard(a,damage,refs);
 damage=arcane.damage;
 if(arcane.absorbed)effects.push("Interdizione Arcana: "+arcane.absorbed+" danni assorbiti");
 if(!Array.isArray(clockWardDice))throw Error("Dadi Bastione non validi.");
 if(clockWardDice.length){const ward=spendBastionDice({...a,...wardPatch,...turn,...spent},{self:true,damage,rolls:clockWardDice},refs);damage=ward.damage;Object.assign(wardPatch,ward.patch);effects.push("Bastione della Legge: "+ward.reduction+" danni assorbiti");}
 // Use only exact damage types. Multiple resistances never stack.
 const res=Array.isArray(a.resistenze)?a.resistenze:typeof a.resistenze==="string"?a.resistenze.split(/[,;\n]/):[];
 const wild=activeWildForm(a),formTraits=wildDefenseTraits(a,{nonmagicalAttack});
 const heavyArmor=!wild&&dynamic?.status==="ready"&&dynamic.rows?.some(r=>r.kind==="armor"&&r.armorCategory==="heavy");
 const nonmagicalWeaponAttack=nonmagicalAttack===true&&(weaponAttack===true||kind.startsWith("ranged-weapon-hit"))&&kind!=="fall";
 const traits=classDefenseTraits(gameClassContexts(a,refs),a,{heavyArmor,nonmagicalAttack,nonmagicalWeaponAttack});
 const resistances=[...res.filter(r=>typeof r==="string"),...(!wild&&dynamic?.status==="ready"?dynamic.resistances||[]:[]),...traits.resistance,...formTraits.resistance].map(norm);
 if(type&&damage>0&&heavyArmor&&nonmagicalWeaponAttack&&gameRuleset(a,refs)==="2014"&&hasAdvanceFeat(a,"heavy-armor-master")&&["contundente","perforante","tagliente"].includes(norm(type))){damage=Math.max(0,damage-3);effects.push("Maestro delle Armature Pesanti");}
 const rage=Boolean(classState(a).active.rage)&&!heavyArmor;
 const immune=type&&(traits.immunity.includes(norm(type))||formTraits.immunity.includes(norm(type)));
 const resistant=Boolean(cavalierResistance||reaction==="giant-cloud"||reaction==="dampen-elements"||redemptionProtected||conquestInvincible(a,refs)||(reaction==="spectral-defense"||reaction==="swarm-disperse"||reaction==="drake-reflex")||spellDamage&&(spellResistance(a,refs)||ancientsAura(a,refs))||trap&&hasAdvanceFeat(a,"dungeon-delver")||type&&(resistances.includes(norm(type))||absorbResistance(a)===norm(type)||thoughtShield(a,refs)&&norm(type)==="psichico"||fiendResists(a,type,fiendOrigin,refs)||rage&&["Contundente","Perforante","Tagliente"].includes(type)));
 if(reaction==="absorb-elements"){
  if(immune||!damage||resistant&&Math.floor(damage/2)===0)throw Error("Assorbire Elementi: il danno effettivo è già annullato.");
  const actor={...a,...wardPatch,...arcane.patch,...spent};
  const cast=absorbElementsReactionOptions(actor,{type,damage,slot:absorbInput?.slot,caster:absorbInput?.caster,outside:absorbInput?.outside,subtle:absorbInput?.subtle??false},catalog,refs,dynamic);
  turn=activateSpell(actor,cast.card,cast.options);
 }
 if(immune){if(["swarm-disperse","drake-reflex"].includes(reaction))throw Error("Il danno è annullato dall’immunità.");damage=0;effects.push("Immunità");}
 else if(resistant||reaction==="absorb-elements"){
  damage=Math.floor(damage/2);effects.push("Resistenza");
 }
 if(damage&&(norm(type)==="fuoco"&&tombActive(a,refs)||wildPlant(a)||type&&(formTraits.vulnerability.includes(norm(type))||norm(type)==="perforante"&&wildSurgeActive(a,"piercing",refs)))){damage*=2;effects.push("Vulnerabilità");}
 if(reaction==="giant-frost"){turn=giantFrostReaction(a,{...giantFrostInput,visible:true,hit:hitOccurred,received:damage},refs);const r=turn.talenti_giganti_gioco.last;effects.push("Vendetta Gelida: "+r.target+" · "+r.damage+" freddo"+(r.success?"":" · velocità 0 fino al termine del suo prossimo turno"));}
 if(reaction==="scribes-communion"){
  const result=scribesCommunion(a,{...scribeCommunion,damage},catalog,refs);
  const used={...wardPatch,...arcane.patch,...spent,...result.patch};
  if(result.zero)Object.assign(used,changeVitals({...a,...used},"current",0,{sourceRefs:refs}));
  const wildBarb=wildBarbDamageEvent(a,{...a,...used},{hit:hitOccurred,damage:0,retaliation:wildBarbRetaliation,failedSave:kind==="dex-failure"},refs);Object.assign(used,wildBarb.patch);if(wildBarb.retaliation)effects.push("Risposta di forza: "+wildBarb.retaliation.damage+" danni da forza.");
  const fire=flegestoRetaliation(a,{hit:hitOccurred,kind,input:flegestoHit},refs);if(fire){Object.assign(used,fire.patch);effects.push("Fiamme di Flegesto: "+fire.event.target+" subisce "+fire.event.damage+" danni da fuoco.");}
  return {patch:used,damage:0,effects:[...effects,"Comunione con il Testo: danno annullato",...(result.zero?["Libro insufficiente: scendi a 0 PF"]:[])],caught:false,relentless:null,survivalOffer:{options:[],needsType:false,wild:false},survivalResult:null};
 }
 if(returnMissile&&reaction!=="deflect")throw Error("Prima devia il proiettile.");
 if(reaction==="tomb-levistus"&&!damage)throw Error("Tomba di Levistus: il danno è stato annullato.");
 const hp=gameVitals({...a,...turn,...spent}),net=Math.max(0,damage-hp.temporary);
 const activeRage=Boolean(classState(a).active.rage);
 if(activeRage&&classLevel(a,"barbarian",refs)>=11&&!hp.form&&hp.current>0&&hp.max>0&&net>=hp.current&&net-hp.current<hp.max){
  const count=classState(a).marks["relentless-rage-attempts"]??0;
  relentless={dc:10+5*count,mode:checkRollMode(a,{kind:"save",ability:"cos"},refs,dynamic).mode};
 }
 let survives=false;
 if(relentlessRoll!==""){
  if(!relentless)throw Error("Ira Implacabile non utilizzabile per questi danni.");
  const roll=resolveCheck({...a,...turn,...spent},{kind:"save",ability:"cos",roll:relentlessRoll,second:relentlessSecond},refs,dynamic);
  survives=roll.total>=relentless.dc;
  relentless={...relentless,total:roll.total,success:survives};
  effects.push(survives?"Ira Implacabile: rimani a 1 PF":"Ira Implacabile: TS fallito");
 }
 const working={...a,...wardPatch,...(reaction==="absorb-elements"?arcane.patch:{}),...turn,...spent};
 const survivalOffer=survives?{options:[],needsType:false,wild:false}:survivalDamageOptions(working,{damage,type,critical,hp},refs,dynamic);
 const survival=resolveSurvivalChoice(working,survivalOffer,{survivalChoice,survivalRoll,survivalSecond,survivalExternal,survivalBonus,survivalFallback,huskRoll,huskWait,huskTargets,wildfireDistance},refs,dynamic,catalog);
 effects.push(...survival.effects);survives=survives||survival.survives;
 const patch={...wardPatch,...turn,...spent,...arcane.patch,...(reaction==="absorb-elements"?turn:{}),...survival.patch,...(damage?changeVitals({...working,...survival.patch},"damage",damage,{preserveOne:survives&&!survival.restoreHp,critical,sourceRefs:refs,skipArcaneWard:true,dynamic}):{})};
 if(survival.restoreHp&&String(patch.pf_attuali)==="0"&&patch.tiri_salvezza_morte?.status!=="dead"){
  Object.assign(patch,changeVitals({...a,...patch},"heal",survival.restoreHp,{sourceRefs:refs}));
  if(Array.isArray(patch.effetti_attivi??a.effetti_attivi))patch.effetti_attivi=(patch.effetti_attivi??a.effetti_attivi).filter(r=>r.kind!=="condition"||!["prono","prona","prone","incosciente","unconscious"].includes(norm(r.name)));
 }
 if(wildPlant(a)&&String(patch.pf_attuali)==="0")Object.assign(patch,breakWildPlant({...a,...patch}));
 if(survival.lethalExhaustion){Object.assign(patch,classIncapacityPatch({...a,...patch}),endScribesOnDeath({...a,...patch}),homunculusOwnerDeath({...a,...patch}));Object.assign(patch,endPactObjectsOnDeath({...a,...patch},refs));patch.pf_attuali="0";patch.pf_temporanei="0";patch.tiri_salvezza_morte={version:1,status:"dead",successes:0,failures:3,lastRound:turnState(a).round,cause:"instant"};patch.effetti_attivi=(patch.effetti_attivi??a.effetti_attivi??[]).filter(r=>!r.concentration);patch.prove_concentrazione=[];effects.push("Indebolimento 6: morte.");}
 if(survival.extraTurn)Object.assign(patch,samuraiExtraTurn({...a,...patch},refs));
 if(relentlessRoll!==""){
  const state=classState({...a,...patch});
  patch.privilegi_classe_gioco={...state,marks:{...state.marks,"relentless-rage-attempts":(state.marks["relentless-rage-attempts"]??0)+1}};
 }
 const ward=selfWard(a);if(!survives&&ward&&patch.pf_attuali==="1"&&Array.isArray(patch.effetti_attivi)&&!patch.effetti_attivi.some(r=>r.id===ward.id&&r.death_ward?.self))effects.push("Interdizione alla morte: rimani a 1 PF");
 const redemptionReflection=redemptionReflect(a,{source:redemptionSource,protectedSource:redemptionProtected,kind,damage},refs);
 if(redemptionReflection){effects.push("Emissario di Redenzione: "+redemptionReflection.target+" subisce "+redemptionReflection.damage+" danni radiosi prima delle sue difese.");patch.redenzione_gioco={...redemptionState(a),lastReflection:redemptionReflection};}
 const reflection=thoughtReflection(a,type,damage,thoughtSource,refs);if(reflection){effects.push("Scudo del Pensiero: "+reflection.target+" subisce "+reflection.damage+" danni psichici prima delle sue difese.");patch.ultimo_riflesso_pensiero=reflection;}
 const vendetta=spiritActive(a,refs);
 if(spiritVendetta){
  if(vendetta?.number!==5||!vendetta.self||!["melee-hit","melee-hit-unseen"].includes(kind)||typeof spiritVendetta.hit!=="boolean")throw Error("Vendicatore richiede un attacco in mischia contro il bersaglio del racconto.");
  if(spiritVendetta.hit){
   const result=spiritRetaliation({...a,...patch},{attacker:spiritVendetta.attacker,roll:spiritVendetta.roll,hit:true,melee:true,eventId:"tf:vendetta:"+turnState(a).round+":"+(vendetta.events?.length??0)},refs);
   Object.assign(patch,result);effects.push("Vendicatore: "+result.collegio_spiriti_gioco.last.name+" subisce "+result.collegio_spiriti_gioco.last.damage+" danni da forza.");
  }
 }
 if(spikeEvent){Object.assign(patch,battleragerRetaliationPatch({...a,...patch},spikeEvent));effects.push("Castigo Chiodato: "+spikeEvent.target+" subisce 3 danni perforanti.");}
 const orcTurn=turnState({...a,...patch});
 if(orcTurn.orcFuryReaction||racialTalent(a,"orcish-fury",refs)&&survival.survives&&(survivalChoice==="relentless-endurance"||survivalFallback==="relentless-endurance")){const next={...orcTurn};delete next.orcFuryReaction;if(racialTalent(a,"orcish-fury",refs)&&survival.survives&&(survivalChoice==="relentless-endurance"||survivalFallback==="relentless-endurance")&&!next.reaction&&!classIncapacitated({...a,...patch})){next.orcFuryReaction=true;effects.push("Furia Orchesca: puoi effettuare subito un attacco con arma usando la reazione.");}patch.turno_gioco=next;}
 const wildBarb=wildBarbDamageEvent(a,{...a,...patch},{hit:hitOccurred,damage,retaliation:wildBarbRetaliation,failedSave:kind==="dex-failure"},refs);Object.assign(patch,wildBarb.patch);if(wildBarb.retaliation)effects.push("Risposta di forza: "+wildBarb.retaliation.target+" subisce "+wildBarb.retaliation.damage+" danni da forza.");
 const fire=flegestoRetaliation(a,{hit:hitOccurred,kind,input:flegestoHit},refs);if(fire){Object.assign(patch,fire.patch);effects.push("Fiamme di Flegesto: "+fire.event.target+" subisce "+fire.event.damage+" danni da fuoco.");}
 if(returnMissile&&patch.turno_gioco?.returnedMissile)Object.assign(patch,endSelfShroud({...a,...patch}));
 return {patch:markInfusionDeathTransition(a,reconcileWildfirePatch(a,patch),refs,dynamic),damage,effects,caught,relentless,survivalOffer,...(reflection?{reflection}:{}),survivalResult:survival.result??null};
}
// Only a small set of factual, independent numeric effects is surfaced here.
// It does not silently overwrite a hand-entered ability, AC or prepared list.
export function passiveClassRules(a,refs=[]){
 const rows=[],put=(id,level,name,value)=>rows.push({id,level,name,value});
 if(halfOrc2014(a,refs))put("race",1,"Attacchi Selvaggi","Un dado dell’arma aggiuntivo al critico con arma da mischia.");
 for(const c of gameClassContexts(a,refs).filter(c=>c.edition==="2014")){
  const l=c.level,id=c.id,sub=c.sub,ability=k=>mod(a,k);
  if(id==="barbarian"){
   if(l>=5)put(id,5,"Movimento Veloce","+3 m quando non indossa armatura pesante");
   if(l>=9)put(id,9,"Critico Brutale","+"+(l>=17?3:l>=13?2:1)+" dadi dell’arma in mischia");
   if(l>=7)put(id,7,"Istinto Ferino","Vantaggio all’iniziativa");
   if(isZealotContext(c)&&l>=3){put(id,3,"Furia Divina","1d6 + "+Math.floor(l/2)+" danni "+(a.furia_divina_tipo==="radioso"?"radiosi":a.furia_divina_tipo==="necrotico"?"necrotici":"radiosi o necrotici; scelta permanente")+" al primo colpo del tuo turno in ira");put(id,3,"Guerriero degli Dèi","Quando un incantesimo serve a riportarti in vita, non a renderti non morto, il lanciatore non deve fornire le componenti materiali previste per quel lancio; applicazione al tavolo.");}
   if(isZealotContext(c)&&l>=14)put(id,14,"Ira Imperitura","A 0 PF resti cosciente mentre sei in ira; tre fallimenti rinviano la morte fino al termine dell’ira.");
  }
  if(id==="bard"&&l>=2)put(id,2,"Factotum","+"+Math.floor((2+Math.floor((Number(a.livello)-1)/4))/2)+" alle prove senza competenza");
  if(id==="cleric"&&l>=5)put(id,5,"Distruggere Non Morti","GS ≤ "+(l>=17?"4":l>=14?"3":l>=11?"2":l>=8?"1":"1/2"));
  if(id==="druid"&&l>=18)put(id,18,"Corpo Senza Tempo","Invecchi di un anno per ogni dieci anni trascorsi; l’età effettiva si gestisce al tavolo.");
  if(id==="druid"&&l>=18)put(id,18,"Incantesimi Bestiali","Incantesimi da Druido con componenti verbali e somatiche in Forma Selvatica");
  if(id==="druid"&&l===20)put(id,20,"Arcidruido","Forma Selvatica illimitata; in entrambe le forme ignora componenti verbali, somatiche e materiali né costosi né consumati");
  if(id==="fighter"&&l>=3&&["campione","champion"].includes(sub))put(id,3,"Intervallo critico",""+(l>=15?18:19)+"–20 con attacchi con arma");
  if(id==="monk"){
   const movement=l>=18?9:l>=14?7.5:l>=10?6:l>=6?4.5:3;
   if(l>=2)put(id,2,"Movimento senza Armatura","+"+movement+" m senza armatura né scudo");
   if(l>=4)put(id,4,"Lentezza di Caduta","Riduzione "+(5*l)+" PF · reazione");
   if(l>=7)put(id,7,"Evasione","TS DES: nessun danno se riuscito; metà se fallito");
   if(l>=6)put(id,6,"Colpi Potenziati dal Ki","Colpi senz’armi magici per superare resistenze e immunità agli attacchi non magici.");
   if(l>=10)put(id,10,"Purezza del Corpo","Immune a veleni e malattie.");
   if(l>=13)put(id,13,"Lingua del Sole e della Luna","Comprendi ogni lingua parlata; ogni creatura che comprende una lingua capisce ciò che dici.");
   if(l>=14)put(id,14,"Anima Adamantina","Competenza in tutti i tiri salvezza");
   if(l>=15)put(id,15,"Corpo Senza Tempo","Non subisci la fragilità della vecchiaia né invecchiamento magico; non hai bisogno di cibo o acqua.");
  }
  if(id==="paladin"){
   if(l>=3)put(id,3,"Salute Divina","Immune alle malattie.");
   if(l>=6&&ability("car")!==null)put(id,6,"Aura di Protezione",sign(Math.max(1,ability("car")))+" ai TS · "+(l>=18?9:3)+" m se cosciente");
   if(l>=10)put(id,10,"Aura di Coraggio","Immunità alla paura · "+(l>=18?9:3)+" m se cosciente");
   if(l>=11)put(id,11,"Punizione Divina Migliorata","+1d8 radioso sui colpi con arma da mischia");
  }
  if(id==="ranger"&&l>=2)put(id,2,"Focus da Incantatore (Ranger)","Opzione Tasha, se concordata: puoi usare un focus druidico per gli incantesimi da Ranger.");
  if(id==="ranger"&&l>=8)put(id,8,"Andatura sul Territorio","Terreno difficile non magico senza costo aggiuntivo; attraversa piante non magiche senza danni. Vantaggio ai TS contro piante magiche che impediscono il movimento.");
  if(id==="rogue"){
   if(swashbuckler(a,refs)){
    put(id,3,"Gioco di Gambe","I bersagli che attacchi in mischia non possono effettuare attacchi di opportunità contro di te per questo turno.");
    const charisma=ability("car");put(id,3,"Audacia del Fanfarone",(charisma===null?"—":sign(charisma))+" all'iniziativa; furtivo in duello se nessuno è vicino e non hai svantaggio");
   }
   if(l>=5)put(id,5,"Schivata Prodigiosa","Dimezza il danno di un attacco di un aggressore visibile · reazione");
   if(l>=7)put(id,7,"Evasione","TS DES: nessun danno se riuscito; metà se fallito");
   if(l>=11)put(id,11,"Dote Affidabile","Minimo 10 sul d20 nelle prove con competenza");
   if(l>=14)put(id,14,"Percezione Cieca","Creature nascoste/invisibili entro 3 m se puoi udire");
   if(l>=18)put(id,18,"Inafferrabile",elusiveActive(a,refs)?"Attivo: gli attacchi contro di te non hanno vantaggio.":"Non attivo mentre sei incapacitato o in Metamorfosi.");
  }
  if(id==="sorcerer"&&l>=3)put(id,3,"Metamagia",metamagicLimit(a,refs)+" opzioni conosciute");
  if(id==="warlock"&&l>=2)put(id,2,"Suppliche Occulte",(l>=18?8:l>=15?7:l>=12?6:l>=9?5:l>=7?4:l>=5?3:2)+" suppliche conosciute");
  if(id==="wizard"&&warMage(a,refs)){
   put(id,2,"Deviazione Arcana",turnState(a).arcaneDeflectionUntil>=turnState(a).round?"Solo trucchetti fino al termine del turno "+turnState(a).arcaneDeflectionUntil:"+2 CA a un attacco subito o +4 a un TS fallito · reazione");
   if(ability("int")!==null)put(id,2,"Ingegno Tattico",sign(ability("int"))+" all'iniziativa");
   if(l>=6){const surge=powerSurgeInfo(a,refs);if(surge)put(id,6,"Impulso di Potere",surge.available+"/"+(surge.total??"—")+" · +"+surge.damage+" danni da forza con un incantesimo da Mago");}
   if(l>=14)put(id,14,"Sudario di Deviazione",Math.floor(l/2)+" danni da forza a fino a 3 creature entro 18 m usando Deviazione Arcana");
   if(l>=10)put(id,10,"Magia Durevole",durableMagicBonus(a,refs)?"+2 CA e TS attivo":"+2 CA e TS durante la concentrazione");
  }
  if(id==="wizard"&&l>=18)put(id,18,"Maestria negli Incantesimi","Un incantesimo di 1° e uno di 2° selezionati");
  if(id==="artificer"&&l>=10)put(id,10,"Esperto di Oggetti Magici","Massimo "+(l>=18?6:l>=14?5:4)+" oggetti in sintonia");
 }
 return rows;
}
export function criticalThreshold(a,refs=[],mode=null){
 const fighter=cls(a,"fighter",refs);
 return Math.min(mode==="melee"&&conquestInvincible(a,refs)?19:20,fighter?.level>=3&&["campione","champion"].includes(fighter.sub)?fighter.level>=15?18:19:20);
}
const classMetamagicLimit=(a,refs=[])=>{const l=classLevel(a,"sorcerer",refs);return l>=17?4:l>=10?3:l>=3?2:0;};
const adeptMetamagicLimit=(a,refs=[])=>gameClassContexts(a,refs).some(c=>c.edition==="2014")&&hasAdvanceFeat(a,"metamagic-adept")?2:0;
export function metamagicLimit(a,refs=[]){return classMetamagicLimit(a,refs)+adeptMetamagicLimit(a,refs);}

export function metamagicChoiceState(a,refs=[]){
 const classLimit=classMetamagicLimit(a,refs),featLimit=adeptMetamagicLimit(a,refs);
 const verify=(value,limit)=>{if(!limit)return [];const saved=value??[];if(!Array.isArray(saved)||new Set(saved).size!==saved.length||saved.some(id=>!metamagicDefinitions.some(d=>d.id===id)))throw Error("Metamagia salvata non riconosciuta.");return saved.slice(0,limit);};
 const classKnown=verify(a.metamagia_conosciuta,classLimit),featKnown=verify(a.metamagia_talento,featLimit);
 if(featKnown.some(id=>classKnown.includes(id)))throw Error("Opzioni di Metamagia duplicate.");
 return {classLimit,featLimit,classKnown,featKnown,known:[...classKnown,...featKnown]};
}
// Visible progression is based on the actual Sorcerer class, not total
// levels or separately acquired Adept options/points.
export function metamagicProgressionInfo(a,refs=[]){
 const choices=metamagicChoiceState(a,refs),sorcerer=gameClassContexts(a,refs).find(c=>c.id==="sorcerer"&&c.edition==="2014"),level=sorcerer?.level??0;
 const nextLevel=level>0?[3,10,17].find(n=>n>level)??null:null;
 const features=classFeatures(a,refs),normal=features.find(f=>f.id==="sorcery"),restricted=features.find(f=>f.id==="metamagic-adept");
 return {...choices,level,nextLevel,nextTotal:nextLevel===3?2:nextLevel===10?3:nextLevel===17?4:null,normalPool:normal?featurePool(a,normal):null,adeptPool:restricted?featurePool(a,restricted):null};
}
export function knownMetamagic(a,refs=[]){return metamagicChoiceState(a,refs).known;}
export function learnMetamagic(a,id,refs=[],source=""){
 const state=metamagicChoiceState(a,refs);
 if(!metamagicDefinitions.some(d=>d.id===id)||state.known.includes(id))throw Error("Opzione di Metamagia non valida.");
 const chosen=source||(state.classKnown.length<state.classLimit?"class":"feat");
 if(chosen==="class"&&state.classKnown.length<state.classLimit)return {metamagia_conosciuta:[...state.classKnown,id]};
 if(chosen==="feat"&&state.featKnown.length<state.featLimit)return {metamagia_talento:[...state.featKnown,id]};
 throw Error("Hai già appreso tutte le opzioni disponibili per questa fonte.");
}
const pos=(a,keys)=>keys.map(k=>a[k]).find(x=>typeof x==="string"&&x.trim()&&!/^[-—–]+$/.test(x.trim()));
const saveType=a=>Boolean(pos(a,["tiro_salvezza","ts","saving_throw","tiri_salvezza"])||a.richiede_tiro_salvezza===true);
const isDamage=a=>Boolean(pos(a,["danno","damage"])||a.infligge_danno===true);
export function metamagicSpellModifier(a,card,time,rules,level,options={}){
 const chosen=options.metamagic||"",empowered=options.empowered===true,seeking=options.seeking===true,refs=options.sourceRefs||[];
 if(!chosen&&!empowered&&!seeking){if(Number(options.lunarBoonUses)>0)throw Error("Doni Lunari richiede Metamagia.");return {time,rules,patch:{},note:""};}
 if(!metamagicLimit(a,refs))throw Error("Metamagia non disponibile per questo lancio.");
 const ids=[...(chosen?[chosen]:[]),...(empowered&&chosen!=="empowered"?["empowered"]:[]),...(seeking&&chosen!=="seeking"?["seeking"]:[])];
 if(ids.some(id=>!knownMetamagic(a,refs).includes(id)))throw Error("Questa Metamagia non è conosciuta.");
 const features=classFeatures(a,refs),f=features.find(r=>r.id==="sorcery"),feat=features.find(r=>r.id==="metamagic-adept");
 if(!f&&!feat)throw Error("Punti stregoneria non disponibili.");
 let total=0,note=[],nextTime=time,nextRules=rules,damageTypes=null,seekingAttack=null;
 const fields=card?.attributes||{},charisma=metamagicCharismaCap(a,options.dynamic);
 if(charisma===null&&ids.some(id=>["careful","empowered"].includes(id)))throw Error("Attendi il Carisma effettivo per questa Metamagia.");
 for(const id of ids){
  const d=metamagicDefinitions.find(r=>r.id===id);
  if(!d)throw Error("Metamagia sconosciuta.");
  if(id==="quickened"){
   if(time.kind!=="action")throw Error("Incantesimo Rapido richiede un tempo di lancio di un’azione.");
   nextTime={...time,kind:"bonus"};note.push("Tempo di lancio: azione bonus");
  }else if(id==="extended"){
   if(rules.mode!=="rounds"||rules.rounds<10)throw Error("Incantesimo Esteso richiede durata di almeno un minuto.");
   nextRules={...rules,rounds:Math.min(14400,rules.rounds*2),duration:rules.duration+" · durata estesa"};note.push("Durata estesa");
  }else if(id==="subtle")note.push("Senza componenti verbali e somatiche");
  else if(id==="distant"){
   const range=norm(pos(fields,["gittata","range"])||"");
   if(["contatto","tocco","touch"].includes(range))note.push("Gittata: 9 m");
   else {const m=range.match(/^(\d+(?:[.,]\d+)?)\s*(m|metri|ft|piedi)(?:\s|$)/);if(!m||Number(m[1].replace(",","."))<(m[2]==="m"||m[2]==="metri"?1.5:5))throw Error("Gittata numerica compatibile non verificabile.");note.push("Gittata: "+(2*Number(m[1].replace(",",".")))+" "+m[2]);}
  }else if(id==="careful"||id==="heightened"){
   if(!saveType(fields))throw Error("Il tiro salvezza non è indicato nei dati strutturati dell’incantesimo.");
   note.push(id==="careful"?"Fino a "+charisma+" creature scelte superano il TS":"Una creatura scelta ha svantaggio al primo TS");
  }else if(id==="empowered"){
   if(!isDamage(fields))throw Error("Il danno non è indicato nei dati strutturati dell’incantesimo.");
   if(options.magicMissiles){const result=resolveMagicMissiles(a,card,options.slotLevel??level,options);note.push("Potenziato: "+result.rerolled+" dadi ritirati · "+result.total+" danni");}
   else if(fields.danno_dadi_verificati){const result=options.scorchingRays?resolveScorchingRays(a,card,options.slotLevel??level,options):options.eldritchBeams?resolveEldritchBeams(a,card,options):resolveSpellDamage(a,card,options.slotLevel??level,options);note.push("Potenziato: "+result.rerolled+" dadi ritirati · "+result.total+" danni");}
   else note.push("Ritira fino a "+charisma+" dadi di danno; usa i nuovi risultati");
  }else if(id==="seeking"){
   if(!["melee","ranged"].includes(fields.attacco_incantesimo))throw Error("Incantesimo Mirato richiede un tiro per colpire con incantesimo verificato.");
   if(options.scorchingRays||options.eldritchBeams){const result=options.scorchingRays?resolveScorchingRays(a,card,options.slotLevel??level,options):resolveEldritchBeams(a,card,options);seekingAttack=result.seekingAttack;if(!seekingAttack)throw Error("Incantesimo Mirato: registra il raggio mancato e il nuovo d20.");note.push("Mirato sul raggio: d20 "+seekingAttack.selected+" · totale "+seekingAttack.total+" · "+({hit:"colpito",miss:"mancato",critical:"critico"}[seekingAttack.outcome]));}
   else {
   const candidates=spellClassCandidates(a,card,level,options).filter(c=>c.maxKnownLevel>=level&&c.attack!==null);
   const caster=options.seekingClass?candidates.find(c=>c.id===options.seekingClass):candidates.length===1?candidates[0]:null;
   if(!caster)throw Error("Scegli la classe con cui hai lanciato l’incantesimo.");
   const roll=gameNumber(options.seekingOriginal,20),reroll=gameNumber(options.seekingReroll,20),mode=options.seekingMode??"normal",other=gameNumber(options.seekingOther,20),replace=options.seekingReplace??"first";
   if(!roll||!reroll||!["normal","advantage","disadvantage"].includes(mode)||mode!=="normal"&&(!other||!["first","second"].includes(replace)))throw Error("Registra il tiro mancato e i risultati naturali dei d20.");
   const choose=(x,y)=>mode==="advantage"?Math.max(x,y):mode==="disadvantage"?Math.min(x,y):x;
   const before=choose(roll,other),after=mode==="normal"?reroll:choose(replace==="first"?reroll:roll,replace==="second"?reroll:other);
   const rawAC=options.seekingAC,ac=String(rawAC??"").trim()===""?null:gameNumber(rawAC,99);
   if(ac===0||String(rawAC??"").trim()!==""&&ac===null)throw Error("Classe Armatura del bersaglio non valida.");
   const bane=banePenalty(a,"attack",options.baneSpellDie);const hits=(n)=>n===20||n!==1&&ac!==null&&n+caster.attack+bane>=ac;
   if(ac!==null?hits(before):before===20||options.seekingOriginalOutcome!=="miss"&&before!==1)throw Error("Il tiro precedente deve aver mancato il bersaglio.");
   seekingAttack={original:before,reroll,selected:after,modifier:caster.attack+bane,total:after+caster.attack+bane,...(ac!==null?{outcome:hits(after)?after===20?"critical":"hit":"miss"}:{})};
   note.push("Mirato: d20 "+after+" · totale "+seekingAttack.total+(seekingAttack.outcome?" · "+({hit:"colpito",miss:"mancato",critical:"critico"}[seekingAttack.outcome]):""));
   }
  }else if(id==="transmuted"){
   const types=Array.isArray(fields.tipi_danno)?[...new Set(fields.tipi_danno.map(norm))]:[];
   const eligible=types.filter(type=>transmutableDamageTypes.includes(type)),from=options.transmuteFrom||(eligible.length===1?eligible[0]:""),to=options.transmuteTo;
   if(!eligible.includes(from)||!transmutableDamageTypes.includes(to)||from===to||!isDamage(fields))throw Error("Scegli un tipo di danno elementale verificato dell’incantesimo e un tipo diverso.");
   damageTypes=types.map(type=>type===from?to:type);note.push("Danni: "+from+" → "+to);
  }else if(id==="twinned"){
   const raw=fields.bersagli_massimi??fields.max_targets,range=norm(pos(fields,["gittata","range"])||"");
   const slotLevel=options.slotLevel??level;
   if(Number(raw)!==1||!range||["incantatore","personale","self"].some(x=>range.startsWith(x))||slotLevel>level&&fields.bersagli_aumento_slot!==false||fields.bersagli_solo_creature!==true)throw Error("Bersaglio singolo, creatura e gittata non verificati a questo livello.");
   note.push("Seconda creatura bersaglio");
  }
  total+=d.cost??Math.max(1,options.slotLevel??level);
 }
 if(seekingAttack?.outcome&&options.damageOutcome&&seekingAttack.outcome!==options.damageOutcome)throw Error("L’esito dei danni deve corrispondere al nuovo tiro Mirato.");
 const boon=lunarBoonDiscount(a,card,ids,options.lunarBoonUses,refs,options.catalog);total=Math.max(0,total-boon.discount);if(boon.discount)note.push("Doni Lunari: −"+boon.discount+" punti");
 const restricted=feat?featurePool(a,feat).available:0,regular=f?featurePool(a,f).available:0;
 if(restricted+regular<total)throw Error("Punti stregoneria insufficienti.");
 const costFeat=Math.min(total,restricted),costNormal=total-costFeat;
 let patch=boon.patch;if(costFeat)patch={...patch,...adjustClassPool({...a,...patch},feat,costFeat)};
 if(costNormal)patch={...patch,...adjustClassPool({...a,...patch},f,costNormal)};
 return {time:nextTime,rules:nextRules,patch,note:note.join(" · "),...(damageTypes?{damageTypes}:{}),...(seekingAttack?{seekingAttack}:{})};
}


export function survivorEligible(a,refs=[]){
 const fighter=cls(a,"fighter",refs);
 return Boolean(fighter?.level>=18&&["campione","champion"].includes(fighter.sub));
}
// At the beginning of each personal turn, only while above zero and at or
// below half of maximum HP. A turn stamp prevents retroactive/repeated healing.
export function championTurnStart(a,refs=[],dynamic){
 if(!survivorEligible(a,refs))return {};
 const turn=turnState(a);
 if(turn.survivorStarted)return {};
 if(dynamic?.enabled&&dynamic.status!=="ready")return {};
 const hp=gameVitals(a),constitution=gameNumber(dynamic?.status==="ready"?dynamic.scores?.cos??a.cos:a.cos,30);
 if(hp.max===null||hp.current===null||!constitution)return {};
 const amount=5+Math.floor((constitution-10)/2);
 const heal=hp.current>0&&hp.current*2<=hp.max&&amount>0?changeVitals(a,"heal",amount):{};
 return {...heal,turno_gioco:{...turn,survivorStarted:true}};
}
