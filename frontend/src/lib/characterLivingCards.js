import {elementalSpellPlan} from "./elementalMonk";
import {totemRitualGrant,totemFlightPending} from "./totemBarbarian";
import {giantCantrip} from "./giantBarbarian";
import {elapseRangerCompanion,shareCompanionSpell,shareCompanionHealing,recordSharedCompanionSpell,validSharedCompanionSpell} from "./rangerCompanions";
import {elapseTashaRanger,feySpellPlan,feyCastAdjustment,feyCastRecord,rangerAttackRider,swarmRanger,feySummonCast,validFeySummon} from "./tashaRanger";
import {wildfireBondEvent,wildfireBondBonus,wildfireBondPatch,elapseWildfire} from "./wildfireDruid";
import {elapseSpores} from "./sporeDruid";
import {tashaOriginKnown,psionicGrant,psionicCastBlock,elapseTashaSorcery} from "./tashaSorcery";
import {wildCastOpportunity,wildSorceryInfo,wildSorceryState,wildSurgeActive,wildCasterChoices,wildSpellSurgePlan,wildSpellSurgeConsume,wildSurgeTick,wildSurgeSave,endWildInvisibility,tidesAvailable,spendTides} from "./wildSorcery";
import {tranceActive,tranceDie,tashaSorceryInfo,restoreBalance} from "./tashaSorcery";
import {elapseShadowSorcery,shadowDarknessKnown,shadowDarknessGrant,shadowHoundSave} from "./shadowSorcery";
import {elapseDragon,elapseStormSorcery,dragonResistanceCast,stormCastPlan,stormCastPatch,divineAffinityKnown,divineHealingReroll} from "./sorcererOrigins";
import {elapseUndead,elapseUndying,undyingSpareKnown,defyDeath,undyingPatron,undyingAggression} from "./undeadPatrons";
import {elapseFathomless,fathomlessEvard} from "./fathomlessPatron";
import {elapseGenie} from "./geniePatron";
import {elapseSmith,elapseArmorer} from "./artificerArmorSmith";
import {elapseAlchemist,elapseCannons,alchemicalBonus,alchemicalFreeSpell} from "./artificerSpecialties";
import {samuraiConscious,samuraiDeathState,endSamuraiDeath} from "./samuraiDeath";
import {elapseCavalier} from "./cavalier";
import {elapsePsiWarrior} from "./psiWarrior";
import {elapseRunes} from "./runeKnight";
import {elapseArcher} from "./arcaneArcher";
import {eldritchWarMagic,eldritchSave,elapseEldritch} from "./eldritchKnight";
import {peaceSelfActive,peaceSelfRoll} from "./peaceCleric";
import {guidedStrikeAvailable,conquestGuidedStrike,elapseConquest} from "./conquestPaladin";
import {spendDestructiveWrath} from "./tempestCleric";
import {elapseNatureLight} from "./clericNatureLight";
import {elapseGrave} from "./graveCleric";
import {elapseKnowledge} from "./knowledgeCleric";
import {trickerySpellOrigin,endTrickeryCloak,elapseTrickeryCleric} from "./trickeryCleric";
import {deathTouchSpell,resolveReaper} from "./deathCleric";
import {orderLawPatch,orderVoiceEvent,orderVoicePatch,elapseOrder} from "./orderCleric";
import {elapsePeace} from "./peaceCleric";
import {elapseTwilight} from "./twilightCleric";
import {clericDomain,clericGrantedCantrip,graveSpareDying,graveSpareEvent} from "./clericDomainRules";
import {elapseSoulknife,psychicVeilActive,endPsychicVeil} from "./soulknifeRules";
import {elapsePhantom} from "./phantomRules";
import {arcaneMageHand,isMageHandName,mageHandCastPatch,stolenSpell,elapseTrickster,magicalAmbush} from "./arcaneTricksterRules";
import {thiefSecondPending} from "./thiefRules";
import {elapseInquisitive} from "./inquisitiveRules";
import {elapseRedemption,redemptionSpellTargets,protectiveSpiritReady} from "./redemptionPaladin";
import {elapseOath,purityProtection,elderTurnStart,elderSpellPlan} from "./paladinOathRules";
import {magicInitiatePlan,ritualTrainingPlan} from "./spellTrainingFeats";
import {elapseChef} from "./skillChefFeats";
import {mentalFeatSpellPlan} from "./mentalFeats";
import {elapseBerserker,frenzyEnding} from "./berserkerRules";
import {elapseBeast} from "./beastBarbarian";
import {elapseStorm} from "./stormBarbarian";
import {consultSpiritsPlan,elapseAncestral} from "./ancestralBarbarian";
import {elapseArchfey,endMistyEscape} from "./archfeyRules";
import {elapseCreation} from "./creationBard";
import {elapseGlamour} from "./glamourBard";
import {elapseEloquence} from "./eloquenceBard";
import {sunArcPlan} from "./sunSoul";
import {drunkenSpellLuck} from "./drunkenMonk";
import {shadowArtsPlan,shadowCantrip,shadowStepAdvantage,endShadowCloak} from "./shadowMonk";
import {elapseKensei} from "./kensei";
import {elapseOpenHand,tranquilityActive,endTranquility} from "./openHand";
import {elapseWhispers} from "./whispersBard";
import {elapseBardInspiration,valorBattleMagic} from "./bardInspiration";
import {scoutSpellAttack} from "./scoutRogue";
import {etherealStepPlan} from "./horizonWalker";
import {natureWardCondition,elapseLand} from "./landDruid";
import {dreamWalkerPlan,dreamWalkerBlock,recordDreamWalker} from "./dreamDruid";
import {recordUnicornCast} from "./shepherd";
import {entropicSpellAttack} from "./greatOldOne";
import {bladesingerCantripAttack} from "./combatActions";
import {validAlchemyEffect,elapseAlchemyClock,stoneCastPatch} from "./transmuterRules";
import {illusionBonusCantrip,recordAutomaticIllusionBonus,illusionSpellProvenance,validIllusionEffect,elapseIllusion} from "./illusionistRules";
import {resolveDurableSummons,elapseDurableSummons} from "./durableSummons";
import {elapseConjuration,rechargeTransposition,conjurationEffectProvenance,validConjurationEffect} from "./conjurationRules";
import {charmDurationOverride,memoryProvenance,validMemoryEffect,elapseMemoryClock} from "./alterMemories";
import {resolveSplitEnchantment,validSplitEffect} from "./enchantmentSpells";
import {elapseEnchantment} from "./enchantmentRules";
import {elapseThralls,resolveAnimateDead} from "./undeadThralls";
import {resolveGrimHarvest} from "./necromancyRules";
import {resolveOverchannelEvent,applyOverchannelEvent} from "./overchannel";
import {resolveSculptSpell} from "./evocationRules";
import {spendPortent} from "./portent";
import {diviner,expertDivinationRecovery,restoreDivinationSlot} from "./divinationRules";
import {assassin,assassinAttackFacts,assassinateOutcome,deathStrikeEvent,deathStrikeMultiplier} from "./assassinRules";
import {resolveDispelChecks,dispelSummary} from "./dispelChecks";
import {abjurationCastPatch} from "./abjuration";
import {beastSpellBlock} from "./beastSpellRules";
import {wildDefenseTraits} from "./wildShapeRules";
import {masterDuelistAttack} from "./masterDuelist";
import {wardCastProvenance,validWardProvenance} from "./deathWard";
import {deathSaveOptions} from "./deathSaves";
import {periodicCastProvenance,validPeriodicProvenance} from "./periodicSpells";
import {avoidMeleeRetaliation} from "./swashbuckler";
import {arcaneDeflectionBlocked,powerSurgeInfo,powerSurgeSpellEvent,powerSurgeSpellPatch} from "./warMagic";
import {favoredGodsAttack} from "./favoredGods";
import {luckyDie} from "./luckyRules";
import {isTomeCantrip,pactRitualAvailable} from "./warlockPacts";
import {resolveSpellDamage,spellDamagePlan} from "./spellDamageRules";
import {verifiedSpellMechanics,reviewedSpellCandidates} from "./verifiedSpellMechanics";
import {needsDailyPreparation,preparationWindow,wizardBookPlan,wizardBookContains,wizardSignatureSpell,wizardCapstonePlan,consumeWizardFreeSpell} from "./spellbookRules";
import {chooseSpellLearningClass,spellLearningChoices,spellLearningEnabled} from "./spellLearningRules";
import {invocationSpell,invocationEffect} from "./warlockInvocations";
import {metamagicSpellModifier,championTurnStart} from "./advancedClassRules";
import {classSpellBlock,gameClassContexts,classSpellcasting,spellClassCandidates,multiclassSpellBlock,subclassSpellAccess,classFeatures,featurePool,adjustClassPool,classIncapacityPatch,classRoundPatch,rageBeyondDeathActive,arcanumBlock,castArcanum} from "./classFeatures";
import { gameNumber, gameVitals, changeVitals } from "./characterPlay.js";
import {actionBlock,consumeTurnAction,advanceTurn,turnState,gameRuleset} from "./turnActions";
import {splitSpellDescription} from "./spellCardView";
import {classDefenseTraits} from "./classExtensions";
import {STARRY_ID,isIncapacitating,readStarryState} from "./transformationState";

// All changes are patches to the existing, versioned session draft.
// Spell mechanics come from saved card fields, never from per-cast overrides.
export function spellLevel(value){
 const raw=String(value??"").trim().toLowerCase();
 if(raw==="trucchetto"||raw==="0")return 0;
 const match=raw.match(/^([1-9])(?:\s*°)?(?:\s*livello)?$/);
 return match?Number(match[1]):null;
}
export function availableSpellSlots(attrs,level){
 if(!Number.isInteger(level)||level<1||level>9)return [];
 return (Array.isArray(attrs.slot_incantesimi)?attrs.slot_incantesimi:[]).flatMap((row,index)=>{
  if(!row||typeof row!=="object")return [];
  const slotLevel=spellLevel(row.livello),total=gameNumber(row.totale,99);
  const used=row.usati===undefined||row.usati===""?0:gameNumber(row.usati,99);
  return slotLevel!==null&&slotLevel>=level&&total>0&&used!==null&&used<total
    ?[{index,level:slotLevel,total,used,...(row.origine==="tf:pact"?{pact:true}:{})}]:[];
 }).sort((a,b)=>a.level-b.level||a.index-b.index);
}
const normalize=name=>String(name??"").trim().normalize("NFC").toLocaleLowerCase("it").replace(/[’‘]/g,"'");
const asSpells=value=>Array.isArray(value)?value:typeof value==="string"?value.split(/[\n;,]+/).map(x=>x.trim()).filter(Boolean):[];
export function knownSpell(attrs,card,options={}){
 if(options.specialCast===true&&options.freeFeature==="ki"&&elementalSpellPlan(attrs,card,options))return true;
 if(giantCantrip(attrs,card,options)||tashaOriginKnown(attrs,card,options)||shadowDarknessKnown(attrs,card,options)||fathomlessEvard(attrs,card,options)||undyingSpareKnown(attrs,card,options)||divineAffinityKnown(attrs,card,options))return true;
 if(alchemicalFreeSpell(attrs,card,options)&&!options.ignoreAlchemicalFree)return true;
 if(clericGrantedCantrip(attrs,card,options)||arcaneMageHand(attrs,card,options)||stolenSpell(attrs,card,cardSpellLevel(card),options))return true;
 if(magicInitiatePlan(attrs,card,options)||mentalFeatSpellPlan(attrs,card,options)||shadowCantrip(attrs,card,options)||!options.ignoreDreamWalker&&(dreamWalkerPlan(attrs,card,options)||etherealStepPlan(attrs,card,options)||shadowArtsPlan(attrs,card,options)||sunArcPlan(attrs,card,options)||consultSpiritsPlan(attrs,card,options)))return true;
 if(wizardSignatureSpell(attrs,card,options)||isTomeCantrip(attrs,card,options)||illusionBonusCantrip(attrs,card,options))return true;
 if(subclassSpellAccess(attrs,card,cardSpellLevel(card),options).some(r=>r.mode==='prepared'))return true;
 const known=[...asSpells(attrs.incantesimi),...asSpells(attrs.incantesimi_preparati),...asSpells(attrs.trucchetti)];
 const name=normalize(card?.name);
 const refs=[...(Array.isArray(card?.reference_ids)?card.reference_ids:[]),...(Array.isArray(card?.spell_ids)?card.spell_ids:[])];
 return known.some(k=>k&&(typeof k!=="object"||k.preparato!==false&&k.prepared!==false)&&
   (typeof k==="object"&&(k.card_id===card?.id&&Boolean(card?.id)||k.reference_id&&refs.includes(k.reference_id))
   ||name&&normalize(typeof k==="string"?k:k.nome||k.name)===name));
}
// The personal spell list represents the player's known/prepared selection,
// not the full class spell catalogue.
export function prepareSpell(attrs,card,options={}){
 if(card?.type!=="spell"||!card.name||!card.id)throw Error("Carta incantesimo non valida.");
 const alreadyKnown=knownSpell(attrs,card,options);
 if(alreadyKnown&&!options.learningClass)return {};
 if(alreadyKnown&&!additionalSpellClassChoices(attrs,card,options).some(c=>c.id===options.learningClass))throw Error("L’incantesimo è già disponibile per la classe o deve essere prima associato.");
 const level=cardSpellLevel(card),block=multiclassSpellBlock(attrs,card,level,{...options,learning:true});if(block&&(level<6||multiclassSpellBlock(attrs,card,level,{...options,learning:true,arcanum:true})))throw Error(block);
 const chosen=chooseSpellLearningClass(attrs,card,level,options);
 if(chosen&&needsDailyPreparation(chosen,level)&&!preparationWindow(attrs))throw Error("Modifica la preparazione alla creazione o dopo un riposo lungo.");
 const book=chosen?.id==="wizard"&&level>0?wizardBookPlan(attrs,card,options):null;
 if(book&&!book.already&&!book.canFree)throw Error("Scelte gratuite del libro esaurite. Registra prima la copia dell’incantesimo.");
 const association=chosen?{classe_incantatrice:chosen.id,livello_incantesimo:level,...(book?{origine_libro:book.already?book.origin:"livello"}:{})}:{};
 const existing=attrs.incantesimi;
 if(existing!=null&&!Array.isArray(existing)&&typeof existing!=="string")throw Error("Modifica il grimorio della scheda prima di aggiungere la carta.");
 const list=asSpells(existing);
 const match=k=>typeof k==="object"&&k&&(!chosen||k.classe_incantatrice===chosen.id||!alreadyKnown&&!k.classe_incantatrice)&&(k.card_id===card.id||normalize(k.nome||k.name)===normalize(card.name));
 return {...recordAutomaticIllusionBonus(attrs,card,options),incantesimi:list.some(match)?list.map(k=>match(k)?{...k,preparato:true,prepared:true,...association}:k):[...list,{nome:card.name,...association,...(card.referenceOnly&&card.reference_ids?.[0]?{reference_id:card.reference_ids[0]}:{card_id:card.id})}]};
}
// Existing multiclass sheets may have spell names but no class attribution.
export function legacySpellClassChoices(attrs,card,options={}){
 if(!card||!knownSpell(attrs,card,options)||illusionBonusCantrip(attrs,card,options)||clericGrantedCantrip(attrs,card,options)||!spellLearningEnabled(attrs,options)||gameClassContexts(attrs,options.sourceRefs).length<2)return [];
 const level=cardSpellLevel(card);
 if(subclassSpellAccess(attrs,card,level,options).some(r=>r.mode==="prepared"))return [];
 const name=normalize(card.name);
 const assigned=asSpells(attrs.incantesimi).some(k=>k&&typeof k==="object"&&k.classe_incantatrice&&normalize(k.nome??k.name)===name&&Number(k.livello_incantesimo)===level&&k.preparato!==false&&k.prepared!==false);
 if(assigned)return [];
 const choices=spellLearningChoices(attrs,card,level,{...options,resolvingLegacy:true});
 return choices.length>1?choices:[];
}
// The same spell can independently be learned/prepared by several classes.
export function additionalSpellClassChoices(attrs,card,options={}){
 if(!card||!knownSpell(attrs,card,options)||!spellLearningEnabled(attrs,options)||gameClassContexts(attrs,options.sourceRefs).length<2)return [];
 const level=cardSpellLevel(card),name=normalize(card.name);
 const all=[...asSpells(attrs.incantesimi),...asSpells(attrs.incantesimi_preparati),...asSpells(attrs.trucchetti)].filter(k=>k&&(typeof k!=="object"||k.preparato!==false&&k.prepared!==false)&&normalize(typeof k==="string"?k:k.nome??k.name)===name);
 const existing=new Set(all.filter(r=>typeof r==="object"&&r.classe_incantatrice).map(r=>r.classe_incantatrice));
 if(illusionBonusCantrip(attrs,card,options))existing.add("wizard");
 if(clericGrantedCantrip(attrs,card,options))existing.add("cleric");
 const candidates=spellClassCandidates(attrs,card,level,{...options,learning:true}).filter(c=>c.maxKnownLevel>=level);
 const grants=subclassSpellAccess(attrs,card,level,options).filter(r=>r.mode==="prepared");
 for(const c of candidates)if(grants.some(r=>cleanRule(r.parent)===cleanRule(c.name)&&cleanRule(r.subclass)===cleanRule(c.sub)))existing.add(c.id);
 // A legacy name shared by classes must be attributed before creating another entry.
 if(!existing.size&&all.length){if(candidates.length!==1)return [];existing.add(candidates[0].id);}
 if(!existing.size)return [];
 return spellLearningChoices(attrs,card,level,options).filter(c=>!existing.has(c.id)&&!c.reason);
}
export function assignKnownSpellClass(attrs,card,classId,options={}){
 const choice=legacySpellClassChoices(attrs,card,options).find(c=>c.id===classId);
 if(!choice)throw Error("La classe non corrisponde a un incantesimo conosciuto.");
 if(choice.reason)throw Error(choice.reason);
 const list=asSpells(attrs.incantesimi),name=normalize(card.name);
 const matches=k=>normalize(typeof k==="string"?k:k?.nome??k?.name)===name;
 const metadata={classe_incantatrice:choice.id,livello_incantesimo:cardSpellLevel(card)};
 const next=k=>({...((typeof k==="object"&&k)||{nome:card.name}),...metadata});
 return {incantesimi:list.some(matches)?list.map(k=>matches(k)?next(k):k):[...list,next({nome:card.name,...(card.referenceOnly&&card.reference_ids?.[0]?{reference_id:card.reference_ids[0]}:{card_id:card.id})})]};
}
export const cardSpellLevel=card=>spellLevel(card?.attributes?.livello??card?.attributes?.level??card?.attributes?.livello_incantesimo);
const MAX_SPELL_ROUNDS=5256000; // one year in six-second rounds
const validText=(v,max)=>typeof v==="string"&&v.length<=max;
export function activeEffects(attrs={}){
 const rows=attrs.effetti_attivi;
 if(rows===undefined||rows===null)return [];
 if(!Array.isArray(rows)||rows.length>50)throw Error("Effetti salvati non riconosciuti: non saranno modificati.");
 const ids=new Set();
 let concentrations=0;
 for(const row of rows){
  if(!row||!validText(row.id,160)||!row.id||ids.has(row.id)||!["spell","condition","feature"].includes(row.kind)||row.kind==="feature"&&!validAlchemyEffect(row)
   ||!validText(row.name,160)||!row.name.trim()||typeof row.concentration!=="boolean"
   ||!validText(row.note,300)||!validText(row.duration_label,160)
   ||(row.source_card_id!==undefined&&!validText(row.source_card_id,160))
   ||!["manual","rounds"].includes(row.mode)
   ||(row.mode==="manual"?row.remaining_rounds!==null:(!Number.isInteger(row.remaining_rounds)||row.remaining_rounds<1||row.remaining_rounds>(row.kind==="spell"?MAX_SPELL_ROUNDS:999)))
   ||(row.companion_shared!==undefined&&!validSharedCompanionSpell(row))||(row.fey_summon!==undefined&&!validFeySummon(row))||(row.death_ward!==undefined&&!validWardProvenance(row))||(row.periodic_spell!==undefined&&!validPeriodicProvenance(row))||(row.split_enchantment!==undefined&&!validSplitEffect(row))||(row.alter_memory!==undefined&&!validMemoryEffect(row))||(row.conjuration_verified!==undefined&&!validConjurationEffect(row))||(row.illusion_verified!==undefined&&!validIllusionEffect(row))||(row.fathomlessEvard!==undefined&&(row.fathomlessEvard!==true||row.kind!=="spell"||!row.concentration||!/tentacoli neri di evard|evard.*black tentacles/i.test(row.name)))||(row.wildSurgePolymorph!==undefined&&(row.wildSurgePolymorph!==true||row.kind!=="spell"||row.name!=="Metamorfosi"||row.concentration||row.mode!=="rounds"||row.remaining_rounds>600))||(row.kind==="condition"&&row.concentration))throw Error("Effetti salvati non riconosciuti: non saranno modificati.");
  ids.add(row.id);
  if(row.concentration&&++concentrations>1)throw Error("Più concentrazioni salvate: controlla gli effetti.");
 }
 return rows;
}
// The display joins the timelines; the stored legacy list remains unchanged.
export function sessionEffects(attrs){
 const rows=activeEffects(attrs),starry=readStarryState(attrs);
 return starry?[...rows,starry]:rows;
}
function makeEffect({id,kind,name,source_card_id,concentration=false,mode,rounds,note="",duration_label=""}){
 const limit=kind==="spell"?MAX_SPELL_ROUNDS:999;
 if(mode==="rounds"&&!gameNumber(rounds,limit))throw Error("Durata in round non valida.");
 const row={id,kind,name:String(name??"").trim(),concentration,mode,remaining_rounds:mode==="rounds"?gameNumber(rounds,limit):null,note:String(note).trim(),duration_label:String(duration_label).slice(0,160)};
 if(source_card_id!==undefined)row.source_card_id=source_card_id;
 activeEffects({effetti_attivi:[row]});
 return row;
}
function appendEffect(rows,row){
 if(rows.some(r=>r.id===row.id))throw Error("Effetto già aggiunto");
 if(rows.length>=50)throw Error("Massimo 50 effetti attivi");
 return [...rows,row];
}
const cleanRule=value=>String(value??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim().replace(/\s+/g," ");
const present=value=>typeof value==="string"&&value.trim()&&!/^[—–-]+$/.test(value.trim());
const positive=/^(?:true|1|si|yes|concentrazione|concentration|concentracion)$/;
const negative=/^(?:false|0|no|nessuna|non richiesta|non richiede concentrazione)$/;
export function spellDefaults(card){
 const a=card?.attributes||{};
 const duration=[a.durata,a.duration,splitSpellDescription(card?.description||a.effetto||"").fields.durata].find(present)?.trim()||"";
 const raw=cleanRule(duration);
 const prefix=/^(?:concentrazione|concentration|concentracion|conc\.)\s*[,;:.–-]?\s*/;
 const marked=prefix.test(raw)||/\(\s*(?:concentrazione|concentration|concentracion)\s*\)$/.test(raw);
 const flag=cleanRule(a.concentrazione??a.concentration);
 const concentration=marked||positive.test(flag);
 const base=raw.replace(prefix,"").replace(/\(\s*(?:concentrazione|concentration|concentracion)\s*\)$/,"").trim().replace(/^(?:fino a|up to|hasta)\s+/,"").replace(/\.$/,"").trim();
 const failure={duration,concentration,mode:null,rounds:null};
 if(!duration||marked&&negative.test(flag)||flag&&!positive.test(flag)&&!negative.test(flag)&&!/^[-—–]+$/.test(flag))return failure;
 if(/^(?:istantane[ao]|instantaneous|instantanea|instantaneo|instant)$/.test(base))return concentration?failure:{duration,concentration:false,mode:"instant",rounds:null};
 const time=base.match(/^(\d+)\s*(rounds?|turn[oi]s?|minut[oi]s?|minutes?|min\.?|or[ae]|horas?|hours?|h|giorn[oi]|days?|dias?|settimane?|weeks?|semanas?)$/);
 if(time){
  const n=Number(time[1]),unit=time[2];
  const rounds=n*(/^(?:round|turn)/.test(unit)?1:/^(?:min)/.test(unit)?10:/^(?:or[ae]|hor|hour|h$)/.test(unit)?600:/^(?:giorn|day|dia)/.test(unit)?14400:100800);
  if(!Number.isSafeInteger(rounds)||rounds<1)return failure;
  return {duration,concentration,mode:rounds<=MAX_SPELL_ROUNDS?"rounds":"manual",rounds:rounds<=MAX_SPELL_ROUNDS?rounds:null};
 }
 if(/^(?:permanente|permanent|fino a (?:dissoluzione|che|quando)|finche|until|hasta que|speciale|special|especial)/.test(raw.replace(prefix,"")))return {duration,concentration,mode:"manual",rounds:null};
 return failure;
}
// Use only the labelled casting-time field. Reaction trigger text may follow
// its timing, but must never be treated as an alternative action.
export function spellCastingTime(card){
 const a=card?.attributes||{};
 const raw=[a.tempo_lancio,a.tempo_di_lancio,a.casting_time,a.azione,splitSpellDescription(card?.description||a.effetto||"").fields["tempo di lancio"]].find(present)||"";
 const value=cleanRule(raw);
 const boundary="(?:$|[\\s,;:.()—–-])";
 const matches=pattern=>new RegExp("^(?:(?:1|una?|one)\\s+)?(?:"+pattern+")"+boundary).test(value);
 if(matches("azione bonus|azione aggiuntiva|bonus action|accion adicional|accion bonus|accion extra"))return {kind:"bonus",label:raw};
 if(matches("reazione|reaction|reaccion"))return {kind:"reaction",label:raw};
 if(matches("azione magica|magic action|azione|action|accion magica|accion"))return {kind:"action",label:raw};
 if(/^(?:\d+|un[oa]?|one)\s*(?:minut[oi]s?|minutes?|or[ae]|hours?|horas?|giorn[oi]|days?|dias?)/.test(value))return {kind:"long",label:raw};
 return {kind:null,label:raw};
}
// Ritual permission comes from reviewed catalogue metadata, not a mutable
// card label. A wizard can use a book spell without preparing it.
export function ritualCastPlan(attrs,card,options={}){
 const catalog=options.catalog,level=cardSpellLevel(card);
 if(!card||!level||catalog?.edition!=="2014")return null;
 const matches=[...(catalog.baseSpells||[]),...(catalog.subclassSpells||[])].filter(r=>normalize(r.name)===normalize(card.name)&&cardSpellLevel(r)===level);
 const reference=matches.find(r=>r.attributes?.rituale===true||positive.test(cleanRule(r.attributes?.rituale)));
 if(!reference||matches.some(r=>r.attributes?.rituale===false||negative.test(cleanRule(r.attributes?.rituale))))return null;
 const rounds=castingTimeRounds(spellCastingTime(reference));
 if(rounds===null||!spellDefaults(reference).mode)return null;
 const candidates=spellClassCandidates(attrs,reference,level,{...options,learning:true}).filter(c=>c.edition==="2014"&&c.maxSpellLevel>=level);
 const grants=subclassSpellAccess(attrs,reference,level,options).filter(r=>r.mode==="prepared");
 const known=[...asSpells(attrs.incantesimi),...asSpells(attrs.incantesimi_preparati)].filter(k=>k&&(typeof k!=="object"||k.preparato!==false&&k.prepared!==false)&&normalize(typeof k==="string"?k:k.nome??k.name)===normalize(card.name));
 const eligible=candidates.filter(c=>{
  if(c.id==="wizard")return wizardBookContains(attrs,reference,options);
  if(!["bard","cleric","druid","artificer"].includes(c.id))return false;
  return grants.some(r=>cleanRule(r.parent)===cleanRule(c.name)&&cleanRule(r.subclass)===cleanRule(c.sub))||known.some(k=>typeof k==="object"&&k.classe_incantatrice===c.id)||candidates.length===1&&known.some(k=>typeof k==="string"||!k.classe_incantatrice);
 });
 const totem=totemRitualGrant(attrs,reference,options);if(totem)eligible.push(totem);
 const book=ritualTrainingPlan(attrs,reference,options);if(book?.known)eligible.push({id:"feat-ritual-caster",name:"Incantatore Rituale · "+book.className,edition:"2014",ability:book.ability,dc:book.dc,attack:book.attack,maxKnownLevel:book.cap,maxSpellLevel:book.cap});
 if(pactRitualAvailable(attrs,reference,options)){const warlock=classSpellcasting(attrs,options.sourceRefs).find(c=>c.id==="warlock"&&c.edition==="2014");if(warlock&&!eligible.some(c=>c.id==="warlock"))eligible.push(warlock);}
 return eligible.length?{casters:eligible,rounds:rounds+100,reference}:null;
}
export function castingTimeRounds(time){
 if(time?.kind==="action")return 1;
 if(time?.kind!=="long")return null;
 const value=cleanRule(time.label);
 const m=value.match(/^(\d+|un[oa]?|one)\s*(minut[oi]s?|minutes?|or[ae]|hours?|horas?|giorn[oi]|days?|dias?)(?:\b|\s|$)/);
 if(!m)return null;
 const n=/^\d+$/.test(m[1])?Number(m[1]):1;
 const factor=/^min/.test(m[2])?10:/^(or|hour|hor)/.test(m[2])?600:14400;
 const rounds=n*factor;
 return Number.isSafeInteger(rounds)&&rounds>=1&&rounds<=999999?rounds:null;
}
export function castingDurationLabel(rounds){
 const sec=rounds*6,minutes=Math.floor(sec/60),remaining=sec%60;
 return (minutes?minutes+" min":"")+(remaining?(minutes?" + ":"")+remaining+" s":"");
}
// Register a completed uninterrupted interval outside combat. Timed
// effects elapse without repeated taps, and concentration ends when the
// long casting starts; the slot is spent only after valid completion.
export function elapsedActivityPatch(attrs,rounds,{casting=false}={}){
 if(totemFlightPending(attrs))throw Error("Risolvi la posizione del volo totemico prima di far trascorrere il tempo.");
 const current=turnState(attrs),next=current.round+rounds;
 if(!Number.isSafeInteger(rounds)||rounds<1||!Number.isSafeInteger(next)||next>999999)throw Error("Tempo trascorso oltre il limite del registro.");
 const rows=activeEffects(attrs),effects=rows.flatMap(r=>casting&&r.concentration?[]:r.mode==="manual"?[r]:r.remaining_rounds>rounds?[{...r,remaining_rounds:r.remaining_rounds-rounds}]:[]).map(r=>elapseAlchemyClock(elapseMemoryClock(r,rounds),rounds));
 const patch={...advanceTurn(attrs),...elapseBardInspiration(attrs,rounds),...elapseWhispers(attrs,rounds),...elapseOpenHand(attrs,rounds),...elapseKensei(attrs,rounds),...elapseEloquence(attrs,rounds),...elapseGlamour(attrs,rounds),...elapseCreation(attrs,rounds),...elapseArchfey(attrs,rounds),...elapseAncestral(attrs,rounds),...elapseStorm(attrs,rounds),...elapseBeast(attrs,rounds),...elapseBerserker(attrs,rounds),...elapseChef(attrs,rounds),...elapseOath(attrs,rounds),...elapseCavalier(attrs,rounds),...elapsePsiWarrior(attrs,rounds),...elapseRunes(attrs,rounds),...elapseAlchemist(attrs,rounds),...elapseCannons(attrs,rounds),...elapseSmith(attrs,rounds),...elapseArmorer(attrs,rounds),...elapseGenie(attrs,rounds),...elapseFathomless(attrs,rounds),...elapseUndead(attrs,rounds),...elapseUndying(attrs,rounds),...elapseDragon(attrs,rounds),...elapseStormSorcery(attrs,rounds),...elapseShadowSorcery(attrs,rounds),...elapseTashaSorcery(attrs,rounds),...elapseSpores(attrs,rounds),...elapseTashaRanger(attrs,rounds),...elapseRangerCompanion(attrs,rounds),...elapseWildfire(attrs,rounds),...elapseArcher(attrs,rounds),...elapseEldritch(attrs,rounds),...elapseNatureLight(attrs,rounds),...elapseGrave(attrs,rounds),...elapseKnowledge(attrs,rounds),...elapseTrickeryCleric(attrs,rounds),...elapseOrder(attrs,rounds),...elapsePeace(attrs,rounds),...elapseTwilight(attrs,rounds),...elapseSoulknife(attrs,rounds),...elapsePhantom(attrs,rounds),...elapseTrickster(attrs,rounds),...elapseInquisitive(attrs,rounds),...elapseRedemption(attrs,rounds),...elapseConquest(attrs,rounds),...elapseLand(attrs,rounds),...elapseThralls(attrs,rounds),...elapseEnchantment(attrs,next),...elapseConjuration(attrs,rounds),...elapseDurableSummons(attrs,rounds),...elapseIllusion(attrs,rounds),effetti_attivi:effects,...(casting||rows.some(r=>r.concentration)&&!effects.some(r=>r.concentration)?{prove_concentrazione:[]}: {})};
 patch.turno_gioco.round=next;
 if(patch.turno_gioco.arcaneDeflectionUntil<next)delete patch.turno_gioco.arcaneDeflectionUntil;
 if(patch.turno_gioco.panacheTargets){const remaining=patch.turno_gioco.panacheTargets.filter(t=>t.expiresRound>next);if(remaining.length)patch.turno_gioco.panacheTargets=remaining;else delete patch.turno_gioco.panacheTargets;}
 const state=classRoundPatch(attrs).privilegi_classe_gioco;
 if(state)patch.privilegi_classe_gioco={...state,active:Object.fromEntries(Object.entries(state.active).filter(([,r])=>r.rounds>=rounds).map(([k,r])=>[k,{...r,rounds:r.rounds-rounds+1}]))};
 if(attrs.privilegi_classe_gioco?.active?.rage&&!patch.privilegi_classe_gioco?.active?.rage)Object.assign(patch,frenzyEnding(attrs));
 const starry=readStarryState(attrs);if(starry)patch.trasformazione_attiva=starry.remaining_rounds>rounds?{...starry,remaining_rounds:starry.remaining_rounds-rounds}:null;
 Object.assign(patch,wildSurgeTick({...attrs,...patch},rounds));
 return patch;
}
// A verified feature grants an actual finite no-slot cast, unlike the
// legacy manual record action for characters without an automated ruleset.
export function grantedFreeSpell(attrs,card,options={}){
 const elemental=elementalSpellPlan(attrs,card,options);if(elemental&&(options.freeFeature==="ki"||!options.freeFeature))return {...elemental,elemental:true};
 const psionic=psionicGrant(attrs,card,options);if(psionic&&options.freeFeature==="sorcery")return psionic;
 const mental=mentalFeatSpellPlan(attrs,card,options),initiate=magicInitiatePlan(attrs,card,options);if(initiate&&!initiate.cantrip&&options.freeFeature===initiate.feature?.id)return {...initiate,mentalFeat:true};if(mental&&!mental.cantrip&&(mental.available>0||!initiate?.available||options.freeFeature===mental.feature?.id))return {...mental,mentalFeat:true};if(initiate&&!initiate.cantrip)return {...initiate,mentalFeat:true};
 if(psionic)return psionic;
 const darkness=shadowDarknessGrant(attrs,card,options);if(darkness)return darkness;
 if(fathomlessEvard(attrs,card,options)){const feature=classFeatures(attrs,options.sourceRefs).find(f=>f.id==="grasping-tentacles");if(feature)return {feature,...featurePool(attrs,feature)};}
 const alchemical=alchemicalFreeSpell(attrs,card,options);if(alchemical){const feature=classFeatures(attrs,options.sourceRefs).find(f=>f.id===alchemical.id);if(feature)return {feature,...featurePool(attrs,feature),alchemical:true,tools:alchemical.tools};}
 const consult=consultSpiritsPlan(attrs,card,options);if(consult)return {...consult,consult:true};
 const arc=sunArcPlan(attrs,card,options);if(arc)return {feature:arc.feature,total:arc.total,available:arc.available,cost:arc.cost,sunArc:true};
 const shadow=shadowArtsPlan(attrs,card,options);if(shadow)return {feature:shadow.feature,total:shadow.total,available:shadow.available,cost:shadow.cost,shadowArts:true};
 const fey=feySpellPlan(attrs,card,options);if(fey)return {feature:fey.feature,...fey.pool};
 const step=etherealStepPlan(attrs,card,options);if(step)return {feature:step.feature,total:step.pool.total,available:step.available,ethereal:true};
 const dream=dreamWalkerPlan(attrs,card,options);if(dream)return {feature:dream.feature,total:dream.pool.total,available:dream.available,dream:true};
 const wizard=wizardCapstonePlan(attrs,card,options);
 if(wizard?.selected&&(wizard.kind==="signature"||wizard.entry.active))return {feature:{id:wizard.kind==="mastery"?"wizard-mastery":"wizard-signature-"+wizard.index},wizard:true,total:wizard.kind==="mastery"?Infinity:1,available:wizard.free?(wizard.kind==="mastery"?Infinity:1):0};
 const row=subclassSpellAccess(attrs,card,cardSpellLevel(card),options).find(r=>r.freeFeature==="star-bolt");
 if(!row)return null;
 const feature=classFeatures(attrs,options.sourceRefs).find(f=>f.id===row.freeFeature);
 if(!feature)return null;
 return {feature,...featurePool(attrs,feature)};
}
function undyingSpareEvent(attrs,card,options){
 if(!undyingSpareKnown(attrs,card,options))return null;
 const v=options.undyingSpare??{},g=options.graveSpare;
 const target=g?.target??v.target,distance=g?.distance??v.distance;
 const max=graveSpareDying(attrs,card,options)?9:1.5;
 if(typeof target!=="string"||!target.trim()||target.trim().length>100||String(distance??"").trim()===""||!Number.isFinite(Number(distance))||Number(distance)<0||Number(distance)>max||(g?.living??v.living)!==true||(g?.zero??v.zero)!==true)throw Error("Salvare i Morenti: creatura vivente a 0 PF, entro la gittata effettiva.");
 return {target:target.trim(),roll:v.defyRoll};
}
function freeCastBlock(attrs,card,options){
 if(options.specialCast===true&&options.slot!=="free")return "Lancio speciale non valido.";
 if(options.slot!=="free"||options.specialCast!==true)return "";
 const contexts=gameClassContexts(attrs,options.sourceRefs);
 if(!contexts.some(c=>c.edition==="2014"))return "";
 const grant=grantedFreeSpell(attrs,card,options);
 if(grant?.psionic){const issue=psionicCastBlock(attrs,card,options);if(issue)return issue;}
 if(grant?.alchemical&&!grant.tools)return "Reagenti Ristorativi e Padronanza Chimica richiedono gli strumenti da alchimista nell’inventario.";
 if(grant?.elemental&&(!grant.valid||grant.self&&options.elementalSelf===false))return "Disciplina Elementale: Ki consentiti e, per questa disciplina, bersaglio te stesso.";
 if(grant?.sunArc&&options.freeFeature===grant.feature.id){const arc=sunArcPlan(attrs,card,options);if(!arc?.valid||!arc.attackAction)return "Colpo dell’Onda Incandescente: prima azione Attaccare, Ki consentiti e azione bonus."; }
 if(grant?.dream&&options.freeFeature===grant.feature.id){const block=dreamWalkerBlock(attrs,card,options);if(block)return block;}
 if(!grant||options.freeFeature!==grant.feature.id)return "Nessun privilegio verificato consente questo lancio senza slot.";
 return grant.available>0?"":"Utilizzi senza slot esauriti.";
}
// Lucky is a separate resource from spell slots and sorcery points. A spell
// attack must have a reviewed attack rule and a legal individual caster.
function verifiedSpellAttackCaster(attrs,card,options,classId,label){
 const level=cardSpellLevel(card),catalog=options.catalog,mechanics=verifiedSpellMechanics(card,catalog);
 const key=v=>normalize(v).replace(/[^a-z0-9]+/g," ").trim();
 if(catalog?.edition!=="2014"||!["melee","ranged"].includes(mechanics?.attributes?.attacco_incantesimo)||![...(catalog.baseSpells||[]),...(catalog.subclassSpells||[])].some(r=>key(r.name)===key(card.name)&&cardSpellLevel(r)===level&&r.attributes?.attacco_incantesimo===mechanics.attributes.attacco_incantesimo&&r.attributes?.tempo_lancio&&r.attributes?.durata))throw Error(label+" richiede un tiro per colpire con incantesimo verificato.");
 const casters=spellClassCandidates(attrs,mechanics,level,options).filter(c=>c.maxKnownLevel>=level&&c.attack!==null);
 const caster=classId?casters.find(c=>c.id===classId):casters.length===1?casters[0]:null;
 if(!caster)throw Error("Scegli la classe con cui hai lanciato l’incantesimo.");
 return caster;
}
// A verified damaging single spell attack can be resolved as part of the
// actual cast. Multi-ray/beam spells need separate target/attack events.
function singleVerifiedSpellAttackPlan(attrs,card,slotLevel,options={}){
 if(!card||options.ritual||options.invocation||options.arcanum)return null;
 const mechanics=verifiedSpellMechanics(card,options.catalog),level=cardSpellLevel(card);
 const key=v=>normalize(v).replace(/[^a-z0-9]+/g," ").trim();
 const verified=options.catalog?.edition==="2014"&&["melee","ranged"].includes(mechanics?.attributes?.attacco_incantesimo)&&[...(options.catalog.baseSpells||[]),...(options.catalog.subclassSpells||[])].some(r=>key(r.name)===key(card.name)&&cardSpellLevel(r)===level&&r.attributes?.attacco_incantesimo===mechanics.attributes.attacco_incantesimo&&r.attributes?.tempo_lancio&&r.attributes?.durata);
 const profile=spellDamagePlan(attrs,mechanics,slotLevel);
 if(!verified||profile?.mode!=="attack"||profile.perCount!==1||spellDefaults(mechanics).mode!=="instant"&&!["arma spirituale","spiritual weapon","tocco del vampiro","vampiric touch"].includes(key(card.name)))return null;
 const casters=spellClassCandidates(attrs,mechanics,level,options).filter(c=>c.maxKnownLevel>=level&&c.attack!==null);
 return casters.length?{casters,profile,mechanics}:null;
}
export function swarmSpellHitPlan(attrs,card,slotLevel,options={}){
 if(!swarmRanger(attrs,options.sourceRefs)||options.reactionOutside===true&&spellCastingTime(verifiedSpellMechanics(card,options.catalog)).kind==="reaction")return null;
 return singleVerifiedSpellAttackPlan(attrs,card,slotLevel,options);
}
function swarmSpellEvent(attrs,card,slotLevel,options={}){
 if(!options.swarmSpell?.swarm)return null;
 if(!swarmSpellHitPlan(attrs,card,slotLevel,options)||!["hit","critical"].includes(options.damageOutcome))throw Error("Sciame Riunito richiede un colpo reale con incantesimo nel tuo turno.");
 return rangerAttackRider(attrs,{...options.swarmSpell,weapon:null,outcome:options.damageOutcome,creature:true,external:false},options.sourceRefs);
}
export function spellAttackAugmentPlan(attrs,card,slotLevel,options={}){
 const peace=peaceSelfActive(attrs,options.sourceRefs),guided=guidedStrikeAvailable(attrs,options.sourceRefs),tides=tidesAvailable(attrs,options.sourceRefs),clock=tashaSorceryInfo(attrs,options.sourceRefs),balance=clock?.kind==="clockwork"&&clock.state.balanceUsed<clock.proficiency,trance=tranceActive(attrs,options.sourceRefs);
 if(!peace&&!guided&&!tides&&!balance&&!trance)return null;
 const plan=singleVerifiedSpellAttackPlan(attrs,card,slotLevel,options);
 return plan?{...plan,peace,guided,tides,balance,trance}:null;
}
export function spellAttackAugment(attrs,card,slotLevel,options={}){
 const v=options.spellAugment;if(!v)return null;
 const plan=spellAttackAugmentPlan(attrs,card,slotLevel,options),caster=plan?.casters.find(c=>c.id===v.caster)??(plan?.casters.length===1&&!v.caster?plan.casters[0]:null),first=gameNumber(v.natural,20),ac=gameNumber(v.ac,99),target=String(v.target??"").trim();
 const extra=String(v.extra??"").trim()===""?0:Number(v.extra);
 if(!caster||!first||!ac||!target||target.length>100||!Number.isInteger(extra)||extra<-20||extra>30||!v.peace&&!v.guided&&!v.tides&&!v.balance&&!plan.trance||v.peace&&!plan.peace||v.guided&&!plan.guided||v.tides&&!plan.tides||v.balance&&!plan.balance||options.assassinSpell||options.portentSpell||options.luckySpell||options.favoredSpell||options.duelistSpell||options.entropicSpell||options.deathReaper||options.hexNatural||options.seeking||["seeking","twinned"].includes(options.metamagic))throw Error("Registra un attacco con incantesimo verificato, classe, bersaglio, CA e d20 effettivo, senza combinare altri ritiri.");
 const outside=spellCastingTime(plan.mechanics).kind==="reaction"&&options.reactionOutside===true;
 let patch={},bonus=0,natural=first;
 const external=v.mode??"normal";if(!["normal","advantage","disadvantage"].includes(external))throw Error("Modalità del tiro non valida.");
 let mode=v.tides?(external==="disadvantage"?"normal":"advantage"):external;
 if(v.balance){if(spellCastingTime(plan.mechanics).kind==="reaction")throw Error("Non puoi spendere due reazioni.");Object.assign(patch,restoreBalance(attrs,{self:true,mode,beforeRoll:true},options.sourceRefs));mode="normal";}
 if(v.tides){Object.assign(patch,spendTides({...attrs,...patch},options.sourceRefs));}
 if(v.tides||v.balance||plan.trance){const second=gameNumber(v.second,20);if(mode!=="normal"&&!second)throw Error("Inserisci entrambi i d20 effettivi.");natural=mode==="advantage"?Math.max(first,second):mode==="disadvantage"?Math.min(first,second):first;}
 natural=tranceDie(attrs,natural,options.sourceRefs);
 if(v.peace){const r=peaceSelfRoll(attrs,{...v.peace,outside},"attack",options.sourceRefs);Object.assign(patch,r.patch);bonus+=r.bonus;}
 if(v.guided){Object.assign(patch,conquestGuidedStrike({...attrs,...patch},{actualRoll:true,beforeOutcome:v.beforeOutcome},options.sourceRefs));bonus+=10;}
 const total=natural+caster.attack+extra+bonus,outcome=natural===1?"miss":natural===20?"critical":total>=ac?"hit":"miss";
 return {patch,event:{target,caster:caster.id,natural,ac,total,bonus,outcome},outcome};
}
export function assassinSpellPlan(attrs,card,slotLevel,options={}){
 return assassin(attrs,options.sourceRefs)?singleVerifiedSpellAttackPlan(attrs,card,slotLevel,options):null;
}
export function portentSpellPlan(attrs,card,slotLevel,options={}){
 return diviner(attrs,options.sourceRefs)?singleVerifiedSpellAttackPlan(attrs,card,slotLevel,options):null;
}
export function portentSpellAttack(attrs,card,slotLevel,options={}){
 if(options.portentSpell==null)return null;
 const plan=portentSpellPlan(attrs,card,slotLevel,options),v=options.portentSpell;
 if(!plan||options.assassinSpell||options.luckySpell||options.favoredSpell||options.duelistSpell||options.metamagic==="seeking"||options.seeking===true||options.metamagic==="twinned")throw Error("Portento richiede un singolo tiro per colpire verificato, prima di tirare e senza altri ritiri.");
 const caster=v.caster?plan.casters.find(c=>c.id===v.caster):plan.casters.length===1?plan.casters[0]:null;
 const target=String(v.target??"").trim(),outside=spellCastingTime(plan.mechanics).kind==="reaction"&&options.reactionOutside===true;
 if(!caster||!target||target.length>100||Boolean(v.outside)!==outside)throw Error("Indica classe, bersaglio e turno effettivo del lancio.");
 if(options.mobileSpellTarget&&normalize(options.mobileSpellTarget)!==normalize(target)||options.periodicCaster&&options.periodicCaster!==caster.id)throw Error("Classe e bersaglio devono corrispondere al lancio di Portento.");
 const replacement=spendPortent(attrs,{...v,self:true,kind:"attack"},options.sourceRefs),natural=replacement.value,total=natural+caster.attack;
 const hasAC=String(v.ac??"").trim()!=="",ac=gameNumber(v.ac,99);
 if(hasAC&&!ac)throw Error("CA effettiva non valida.");
 const outcome=natural===1?"miss":natural===20?"critical":hasAC?total>=ac?"hit":"miss":v.outcome;
 if(!["hit","miss","critical"].includes(outcome)||v.outcome&&v.outcome!==outcome||options.damageOutcome&&options.damageOutcome!==outcome)throw Error("Registra l’esito effettivo del tiro sostituito.");
 return {name:String(card.name).slice(0,200),caster:caster.name,target,natural,total,outcome,replacement};
}
export function assassinSpellAttack(attrs,card,slotLevel,options={},previewOnly=false){
 if(options.assassinSpell==null)return null;
 const plan=assassinSpellPlan(attrs,card,slotLevel,options),v=options.assassinSpell;
 if(!plan||options.luckySpell||options.favoredSpell||options.duelistSpell||options.metamagic==="seeking"||options.seeking===true||options.metamagic==="twinned")throw Error("Assassinare richiede un singolo tiro per colpire verificato; registra separatamente correzioni o attacchi multipli.");
 const caster=v.caster?plan.casters.find(c=>c.id===v.caster):plan.casters.length===1?plan.casters[0]:null;
 const facts=assassinAttackFacts(attrs,{target:v.target,status:v.status},options.sourceRefs);
 if(!caster||!facts||!["normal","advantage","disadvantage"].includes(v.externalMode??"normal"))throw Error("Indica classe incantatrice e circostanze effettive.");
 if(options.mobileSpellTarget&&normalize(options.mobileSpellTarget)!==normalize(facts.target)||options.powerSurgeSpell&&(caster.id!=="wizard"||options.powerSurgeTarget&&normalize(options.powerSurgeTarget)!==normalize(facts.target))||options.periodicCaster&&options.periodicCaster!==caster.id)throw Error("Classe e bersaglio dell’attacco devono corrispondere al lancio di Assassinare.");
 const external=v.externalMode??"normal",adv=facts.advantage||external==="advantage",dis=external==="disadvantage",mode=adv&&dis?"normal":adv?"advantage":dis?"disadvantage":"normal";
 const first=gameNumber(v.roll,20),second=gameNumber(v.second,20);
 if(!first||mode!=="normal"&&!second)throw Error("Inserisci i d20 effettivi per Assassinare.");
 const natural=mode==="advantage"?Math.max(first,second):mode==="disadvantage"?Math.min(first,second):first,total=natural+caster.attack;
 const hasAC=String(v.ac??"").trim()!=="",ac=gameNumber(v.ac,99);
 if(hasAC&&!ac)throw Error("CA effettiva non valida.");
 const actual=natural===1?"miss":natural===20?"critical":hasAC?total>=ac?"hit":"miss":v.outcome;
 const outcome=assassinateOutcome(facts,actual);
 if(!["hit","miss","critical"].includes(actual)||actual==="critical"&&natural!==20&&!facts.surprised||v.outcome&&v.outcome!==actual&&v.outcome!==outcome)throw Error("Registra l’esito effettivo del tiro per colpire.");
 let deathStrike=null,deathError="";try{deathStrike=deathStrikeEvent(attrs,facts,outcome,v.deathStrike,options.sourceRefs,options.dynamic);}catch(e){if(!previewOnly)throw e;deathError=e.message;}
 if(options.damageOutcome&&options.damageOutcome!==outcome)throw Error("L’esito dei danni deve corrispondere al tiro di Assassinare.");
 return {name:String(card.name).slice(0,200),caster:caster.name,natural,total,mode,outcome,assassinAttack:facts,...(deathStrike?{deathStrike}:{}),...(deathError?{deathError}:{})};
}
export function masterDuelistSpellAttack(attrs,card,options={}){
 const caster=verifiedSpellAttackCaster(attrs,card,options,options.duelistClass,"Maestro Duellante");
 const mechanics=verifiedSpellMechanics(card,options.catalog),key=normalize(card.name);
 if(options.luckySpell||options.favoredSpell||options.metamagic==="seeking"||options.seeking===true)throw Error("Registra Maestro Duellante separatamente dagli altri ritiri o correzioni di questo tiro.");
 if(spellDefaults(mechanics).mode!=="instant"&&!["arma spirituale","spiritual weapon","tocco del vampiro","vampiric touch"].includes(key))throw Error("Registra solo un tiro per colpire effettivamente effettuato durante questo lancio.");
 const d=options.duelistSpell,disadvantage=d?.disadvantage===true;
 if(!d)throw Error("Registra il tiro mancato.");
 const result=masterDuelistAttack(attrs,{natural:d.original,modifier:caster.attack,dice:disadvantage?[d.first]:[d.first,d.second],disadvantage,ac:d.ac,initialOutcome:"miss",finalOutcome:d.outcome},options.sourceRefs);
 if(options.damageOutcome&&options.damageOutcome!==result.outcome||options.mobileSpellOutcome&&options.mobileSpellOutcome!==result.outcome)throw Error("L’esito dell’attacco deve coincidere con il nuovo tiro.");
 return {...result,name:String(card.name).slice(0,200),caster:caster.name};
}
export function luckySpellAttack(attrs,card,options={}){
 const caster=verifiedSpellAttackCaster(attrs,card,options,options.luckyClass,"Fortunato");
 if(options.metamagic==="seeking"||options.seeking===true)throw Error("Registra Fortunato e Incantesimo Mirato come tiri distinti.");
 const f=classFeatures(attrs,options.sourceRefs).find(r=>r.id==="lucky");
 if(!f||featurePool(attrs,f).available<1)throw Error("Punto fortuna non disponibile.");
 const natural=luckyDie({first:options.luckyOriginal,second:options.luckyOther,extra:options.luckyExtra,mode:options.luckyMode??"normal",choice:options.luckyChoice??"extra"});
 const total=natural+caster.attack,raw=String(options.luckyAC??"").trim(),ac=raw?gameNumber(raw,99):null;
 if(raw&&(!ac||ac<1))throw Error("CA bersaglio non valida.");
 const outcome=natural===1?"miss":natural===20?"critical":ac!==null?total>=ac?"hit":"miss":null;
 if(options.damageOutcome&&outcome&&options.damageOutcome!==outcome)throw Error("L’esito dei danni deve corrispondere al tiro per colpire scelto con Fortunato.");
 return {name:String(card.name).slice(0,200),caster:caster.name,natural,total,outcome,feature:f};
}
export function favoredSpellAttack(attrs,card,options={}){
 const caster=verifiedSpellAttackCaster(attrs,card,options,options.favoredClass,"Prescelto dagli Dèi");
 if(options.luckySpell||options.metamagic==="seeking"||options.seeking===true)throw Error("Registra separatamente i tiri modificati da Fortunato o Incantesimo Mirato.");
 const result=favoredGodsAttack(attrs,{natural:options.favoredNatural,modifier:caster.attack,dice:[options.favoredFirst,options.favoredSecond],ac:options.favoredAC,initialOutcome:options.favoredInitialOutcome,finalOutcome:options.favoredOutcome},options.sourceRefs);
 if(options.damageOutcome&&options.damageOutcome!==result.outcome)throw Error("L’esito dei danni deve corrispondere al tiro per colpire dopo Prescelto dagli Dèi.");
 return {...result,name:String(card.name).slice(0,200),caster:caster.name,natural:Number(options.favoredNatural)};
}
export function meleeSpellRetaliationAvailable(attrs,card,mechanics,options={},time){
 if(!card||!mechanics||!avoidMeleeRetaliation(attrs,options.sourceRefs))return false;
 const level=cardSpellLevel(card),catalog=options.catalog,key=v=>normalize(v).replace(/[^a-z0-9]+/g," ").trim();
 const verified=catalog?.edition==="2014"&&[...(catalog.baseSpells||[]),...(catalog.subclassSpells||[])].some(r=>key(r.name)===key(card.name)&&cardSpellLevel(r)===level&&r.attributes?.attacco_incantesimo==="melee"&&r.attributes?.tempo_lancio&&r.attributes?.durata);
 const initialAttack=spellDefaults(mechanics).mode==="instant"||["arma spirituale","spiritual weapon","tocco del vampiro","vampiric touch"].includes(key(card.name));
 return Boolean(verified&&initialAttack&&mechanics.attributes?.attacco_incantesimo==="melee"&&!(time?.kind==="reaction"&&options.reactionOutside===true)&&!options.ritual);
}
export function meleeSpellRetaliationTarget(attrs,card,mechanics,options={},time){
 const target=String(options.mobileSpellTarget??"").trim(),outcome=options.mobileSpellOutcome??"";
 if(!target&&!outcome)return null;
 if(!meleeSpellRetaliationAvailable(attrs,card,mechanics,options,time))throw Error("Gioco di Gambe o Mobilità richiede un attacco in mischia realmente effettuato nel tuo turno.");
 const actual=options.damageOutcome||outcome;
 if(!target||target.length>100||!["hit","miss","critical"].includes(actual)||outcome&&actual!==outcome)throw Error("Indica creatura ed esito effettivo del tiro per colpire in mischia.");
 return target;
}
function dispelSurgeOptions(attrs,options,result){
 if(!result||!powerSurgeInfo(attrs,options.sourceRefs))return options;
 if(options.powerSurgeEnded!==undefined&&String(options.powerSurgeEnded).trim()!==""&&Number(options.powerSurgeEnded)!==result.ended)throw Error("Il numero di impulsi deve corrispondere agli incantesimi realmente terminati.");
 return {...options,powerSurgeEnded:result.ended};
}
export function spellCastBlock(attrs,card=null,options={}){
 const hp=gameVitals(attrs);
 if(hp.current===0&&(hp.max>0||gameNumber(attrs.pf_attuali)===0)&&!rageBeyondDeathActive(attrs,options.sourceRefs)&&!samuraiConscious(attrs,options.sourceRefs))return "Il personaggio è a 0 PF.";
 const rows=activeEffects(attrs);
 if(rows.some(r=>r.kind==="condition"&&isIncapacitating(r.name)))return "Il personaggio è incapacitato.";
 if(!card)return "";
 const classBlock=classSpellBlock(attrs);if(classBlock)return classBlock;
 try{const spare=undyingSpareEvent(attrs,card,options);if(spare?.roll!==undefined&&String(spare.roll).trim()!=="")defyDeath(attrs,{roll:spare.roll,trigger:"spare",successful:true},options.sourceRefs);trickerySpellOrigin(attrs,options.trickeryOrigin,options.sourceRefs);redemptionSpellTargets(attrs,options,options.sourceRefs);const ambush=magicalAmbush(attrs,card,cardSpellLevel(card),options);if(ambush?.damageSave)options={...options,damageOutcome:ambush.success?"success":"failure"};}catch(e){return e.message;}
 if((dreamWalkerPlan(attrs,card,options)||etherealStepPlan(attrs,card,options)||shadowArtsPlan(attrs,card,options)||sunArcPlan(attrs,card,options)||consultSpiritsPlan(attrs,card,options))&&!options.specialCast&&!knownSpell(attrs,card,{...options,ignoreDreamWalker:true})&&!options.ritual)return "Questo incantesimo è disponibile solo attraverso il privilegio di sottoclasse, finché non viene imparato normalmente.";
 const level=cardSpellLevel(card),ritual=options.ritual===true?ritualCastPlan(attrs,card,options):null;
 try{feyCastAdjustment(attrs,card,options);shareCompanionSpell(attrs,card,options);}catch(e){return e.message;}
 if(alchemicalFreeSpell(attrs,card,options)&&!options.specialCast&&!knownSpell(attrs,card,{...options,ignoreAlchemicalFree:true}))return "Questo incantesimo è disponibile solo tramite il privilegio Alchimista, finché non viene preparato normalmente.";
 const mental=mentalFeatSpellPlan(attrs,card,options)||magicInitiatePlan(attrs,card,options);
 if(mental&&!options.specialCast&&!options.ritual&&!options.arcanum&&!options.invocation){
  const sources=spellClassCandidates(attrs,card,level,{...options,mentalCastSource:""});
  if(mental.row.key==="magic-initiate"&&!mental.cantrip&&sources.length===0)return "Iniziato alla Magia: usa il lancio gratuito; con slot soltanto tramite la classe effettiva che può lanciare questo incantesimo.";
  if(options.mentalCastSource&&!sources.some(c=>c.id===options.mentalCastSource)||!options.mentalCastSource&&sources.length>1)return "Scegli la fonte effettiva del lancio: talento o classe che conosce l’incantesimo.";
 }

 if(arcaneDeflectionBlocked(attrs,level,options.sourceRefs))return "Deviazione Arcana: puoi lanciare soltanto trucchetti fino alla fine del prossimo turno.";
 if(options.ritual===true&&(!ritual||!ritual.casters.some(c=>c.id===(options.ritualClass??(ritual.casters.length===1?ritual.casters[0].id:"")))))return "Rituale non disponibile per questa classe o incantesimo.";
 if(ritual&&(options.arcanum||options.specialCast||options.invocation))return "I rituali non combinano utilizzi speciali.";
 const mechanics=ritual?.reference??verifiedSpellMechanics(card,options.catalog);
 let rules=spellDefaults(mechanics),time=spellCastingTime(mechanics);
 const wild=wildSorceryInfo(attrs,options.sourceRefs),wildChoices=wildCasterChoices(attrs,card,options),wildPlan=wildSpellSurgePlan(attrs,card,time,{...options,mechanics});
 if(wild?.state.awaiting||wild?.state.repeatDue)return "Risolvi l’impulso già determinato.";
 if(wildChoices.length>1&&!options.wildCaster&&(level>0||wildPlan?.needsCaster))return "Scegli la classe effettiva del lancio.";
 if(options.wildCaster&&(!wildChoices.some(c=>c.id===options.wildCaster)||[options.healClass,options.spellAugment?.caster,options.wildSurgeSave?.caster].filter(Boolean).some(id=>id!==options.wildCaster)))return "Classe effettiva del lancio non coerente.";
 if(wildSurgeActive(attrs,"mute",options.sourceRefs)){
  const components=mechanics?.attributes?.casting_components_verified;
  if(!components||components.verbal)return "Impulso: non puoi parlare; questo lancio richiede componenti verbali o non verificate.";
 }
 if(wildPlan?.quick&&!ritual)time={...time,kind:"bonus"};
 if(options.orderLaw){try{orderLawPatch(attrs,card,level,options,time);time={...time,kind:"bonus"};}catch(e){return e.message;}}
 try{orderVoiceEvent(attrs,card,level,options);}catch(e){return e.message;}
 const elder=elderSpellPlan(attrs,card,level,options,time);
 if(elder&&!elder.chosen)return "Campione degli Antichi: scegli la classe effettiva del lancio.";
 if(elder?.bonus)time={...time,kind:"bonus"};
 if(graveSpareDying(attrs,card,options)){try{time={...time,kind:graveSpareEvent(attrs,card,options).action};}catch(e){return e.message;}}

 if(options.specialCast&&options.freeFeature==="ki"&&sunArcPlan(attrs,card,options))time={...time,kind:"bonus"};
 if(options.specialCast&&options.freeFeature==="ethereal-step"&&etherealStepPlan(attrs,card,options)){time={...time,kind:"bonus"};rules={...rules,mode:"rounds",rounds:1,duration:"Fino alla fine del turno"};}
 if(level===null||!rules.mode)return "Dati della carta non riconosciuti.";
 const beastBlock=beastSpellBlock(attrs,card,level,{...options,...(ritual?{ritualClass:options.ritualClass??(ritual.casters.length===1?ritual.casters[0].id:"")}: {})});if(beastBlock)return beastBlock;
 const invocation=options.invocation===true?invocationSpell(attrs,card,options.sourceRefs):null;
 if(options.invocation===true&&!invocation)return "Supplica non conosciuta o incantesimo non compatibile.";
 const freeBlock=freeCastBlock(attrs,card,options);if(freeBlock)return freeBlock;
 const multiBlock=invocation||ritual?null:multiclassSpellBlock(attrs,card,level,options);if(multiBlock)return multiBlock;
 if(!time.kind)return "Tempo di lancio non riconosciuto: correggi la carta.";
 const prolonged=Boolean(ritual)||time.kind==="long";
 if(prolonged&&(gameRuleset(attrs,options.sourceRefs)!=="2014"||!options.completedLongCast||(!ritual&&castingTimeRounds(time)===null)))return "Lancio prolungato: registra il completamento soltanto dopo il tempo richiesto.";
 if(ritual)time={...time,kind:"long"};
 if(options.arcanum){const block=arcanumBlock(attrs,card,level,options.sourceRefs);if(block)return block;}
 try{const choices=availableSpellSlots(attrs,level),slot=options.slot==null||options.slot==="auto"||options.slot===""?choices[0]:choices.find(r=>r.index===Number(options.slot));const elemental=options.specialCast&&options.freeFeature==="ki"?elementalSpellPlan(attrs,card,options):null;const effectiveLevel=elemental?elemental.slotLevel:options.specialCast&&options.freeFeature==="ki"&&sunArcPlan(attrs,card,options)?sunArcPlan(attrs,card,options).slotLevel:ritual||options.slot==='free'||options.arcanum||options.invocation?level:slot?.level??level;feySummonCast(attrs,card,effectiveLevel,options);wildfireBondEvent(attrs,card,effectiveLevel,options);expertDivinationRecovery(attrs,card,slot,options);rules=charmDurationOverride(card,effectiveLevel,options.catalog,rules);if(options.destructiveWrath&&(options.splitEnchantment||options.deathReaper))throw Error("Registra Ira Distruttiva con un singolo calcolo di danno verificato.");const wildSave=wildSurgeSave(attrs,card,{...options,mechanics});if(wildSave)options={...options,damageOutcome:wildSave.outcome};const hound=shadowHoundSave(attrs,card,options);if(hound)options={...options,damageOutcome:hound.outcome};const augment=spellAttackAugment(attrs,card,effectiveLevel,options);if(augment)options={...options,damageOutcome:augment.outcome};const eldritch=eldritchSave(attrs,card,options);if(eldritch&&mechanics?.attributes?.danno_dadi_verificati?.mode==="save")options={...options,damageOutcome:eldritch.outcome};const split=resolveSplitEnchantment(attrs,card,effectiveLevel,options);resolveReaper(attrs,card,effectiveLevel,options);deathTouchSpell(attrs,card,options);if(split)options={...options,...split.shared};resolveSculptSpell(attrs,card,effectiveLevel,options);const assassination=assassinSpellAttack(attrs,card,effectiveLevel,options),foretold=portentSpellAttack(attrs,card,effectiveLevel,options);if(assassination||foretold)options={...options,damageOutcome:(assassination??foretold).outcome};const entropic=entropicSpellAttack(attrs,card,level,options);if(entropic)options={...options,damageOutcome:entropic.outcome};swarmSpellEvent(attrs,card,effectiveLevel,options);const feyCast=feyCastAdjustment(attrs,card,options);if(feyCast?.noConcentration)rules={...rules,mode:"rounds",rounds:10,concentration:false,duration:"1 minuto · Rinforzi Fatati"};const meta=metamagicSpellModifier(attrs,mechanics,time,rules,level,{...options,slotLevel:effectiveLevel});stormCastPlan(attrs,card,meta.time,options);dragonResistanceCast({...attrs,...meta.patch},card,options);memoryProvenance(attrs,card,effectiveLevel,meta.rules,options,split);resolveDurableSummons(attrs,card,effectiveLevel,meta.rules,options);illusionSpellProvenance(attrs,card,options.catalog,meta.rules,options);stoneCastPatch(attrs,card,effectiveLevel,options);resolveOverchannelEvent(attrs,mechanics,effectiveLevel,options);const damageResult=(options.damageOutcome||options.coronaSave||options.destructiveWrath)&&!split?resolveSpellDamage(attrs,mechanics,effectiveLevel,options):null;scoutSpellAttack(attrs,mechanics,options,options.sourceRefs);resolveGrimHarvest(attrs,card,effectiveLevel,{...options,damage:damageResult?.total,outside:meta.time.kind==="reaction"&&options.reactionOutside===true,turnOwner:options.harvest?.turnOwner,namedTarget:options.assassinSpell?.target||options.portentSpell?.target||options.mobileSpellTarget});if(options.luckySpell)luckySpellAttack(attrs,card,options);if(options.favoredSpell)favoredSpellAttack(attrs,card,options);if(options.duelistSpell)masterDuelistSpellAttack(attrs,card,options);const dispelResult=resolveDispelChecks(attrs,card,effectiveLevel,options);const surgeOpts=dispelSurgeOptions(attrs,options,dispelResult);powerSurgeSpellEvent(attrs,card,mechanics,effectiveLevel,{...surgeOpts,powerSurgeOutside:meta.time.kind==="reaction"&&options.reactionOutside===true});periodicCastProvenance(attrs,card,effectiveLevel,options);valorBattleMagic(attrs,card,level,options,meta.time);drunkenSpellLuck(attrs,mechanics,options);meleeSpellRetaliationTarget(attrs,card,mechanics,options,meta.time);time=meta.time;rules=meta.rules;}catch(e){return e.message;}
 if(gameRuleset(attrs,options.sourceRefs)!=="2014"&&rules.concentration&&rows.some(r=>r.concentration))return "Concentrazione già occupata: terminala prima del lancio.";
 if(options.bladesingerCantrip){try{bladesingerCantripAttack(attrs,card,{...options,time,level});return "";}catch(e){return e.message;}}
 if(prolonged)return "";
 return actionBlock(attrs,time.kind,{spell:true,cantrip:level===0,spendsSlot:level>0&&!options.arcanum&&!options.invocation&&!(options.slot==="free"&&options.specialCast===true),reactionOutside:time.kind==="reaction"&&options.reactionOutside===true,ruleset:gameRuleset(attrs,options.sourceRefs)});

}
// Healing dice are recorded as rolled at the table. The application adds
// the casting modifier, upcast dice and class benefits, then updates self HP.
// Immediate hit-point restoration for verified basic-rules healing spells.
// The reported dice and selection of affected creatures are table facts.
const healingRules={
 "cura ferite":{tier:1,dice:1,sides:8,classes:["artificer","bard","cleric","druid","paladin","ranger","sorcerer","warlock"]},
 "parola guaritrice":{tier:1,dice:1,sides:4,classes:["bard","cleric","druid","artificer","sorcerer"]},
 "preghiera di guarigione":{tier:2,dice:2,sides:8,classes:["cleric","sorcerer"],multi:true},
 "parola guaritrice di massa":{tier:3,dice:1,sides:4,classes:["cleric","sorcerer"],multi:true},
 "cura ferite di massa":{tier:5,dice:3,sides:8,classes:["bard","cleric","druid","sorcerer"],multi:true},
 "guarigione":{tier:6,fixed:70,up:10,classes:["cleric","druid","sorcerer"],clears:["accecato","assordato"]}
};
export function spellHealingPlan(attrs,card,slotLevel,sourceRefs=[],catalog,options={}){
 const name=cleanRule(card?.name),spec=healingRules[name],level=Number(slotLevel);
 if(!spec||cardSpellLevel(card)!==spec.tier||!Number.isInteger(level)||level<spec.tier||level>9||gameRuleset(attrs,sourceRefs)!=="2014")return null;
 const contexts=gameClassContexts(attrs,sourceRefs),life=contexts.find(c=>c.id==="cleric"&&c.sub==="dominio della vita"),grave=clericDomain(attrs,sourceRefs)?.domain==="grave";
 const selectedClasses=Array.isArray(attrs.incantesimi)?attrs.incantesimi.filter(k=>k&&typeof k==="object"&&k.classe_incantatrice&&cleanRule(k.nome??k.name)===name&&Number(k.livello_incantesimo)===spec.tier&&k.preparato!==false&&k.prepared!==false).map(k=>k.classe_incantatrice):[];
 const granted=subclassSpellAccess(attrs,card,spec.tier,{catalog,sourceRefs}).filter(r=>r.mode==="prepared");
 const verified=Array.isArray(catalog?.baseSpellAccess)&&catalog.baseSpellAccess.some(r=>cleanRule(r.name)===name&&r.spellLevel===spec.tier);
 const verifiedCasters=verified?spellClassCandidates(attrs,card,spec.tier,{catalog,sourceRefs}):[];
 const casters=classSpellcasting(attrs,sourceRefs).filter(c=>{
  const grant=granted.some(r=>cleanRule(r.parent)===cleanRule(c.name)&&cleanRule(r.subclass)===cleanRule(c.sub));
  if(selectedClasses.length&&!selectedClasses.includes(c.id)&&!grant)return false;
  if(c.maxSpellLevel<spec.tier)return false;
  if(grant||verifiedCasters.some(v=>v.id===c.id))return true;
  return spec.classes.includes(c.id)&&(!(c.id==="sorcerer")||c.sub==="anima divina")&&(!(c.id==="warlock")||c.sub==="il celestiale"&&name==="cura ferite")&&(!(c.id==="artificer")||name==="cura ferite"||c.sub==="alchimista");
 });
 const free=alchemicalFreeSpell(attrs,card,{catalog,sourceRefs});if(free?.id==="alchemist-heal"&&options.specialCast&&options.freeFeature===free.id){const c=classSpellcasting(attrs,sourceRefs).find(r=>r.id==="artificer");if(c&&!casters.some(r=>r.id==="artificer"))casters.push(c);}
 if(free?.id==="alchemist-heal"&&options.specialCast&&options.freeFeature===free.id){for(let i=casters.length-1;i>=0;i--)if(casters[i].id!=="artificer")casters.splice(i,1);}
 if(!casters.length)return null;
 return {dice:spec.fixed?0:spec.dice+level-spec.tier,sides:spec.sides??0,fixed:spec.fixed?spec.fixed+(level-spec.tier)*spec.up:null,level,casters,multi:Boolean(spec.multi),clears:spec.clears||[],bonus:life?2+level:0,selfBonus:life?.level>=6?2+level:0,maximized:life?.level>=17,grave};
}
export function verifiedHealingDice(card,slotLevel,catalog){
 const spec=healingRules[cleanRule(card?.name)],level=Number(slotLevel);
 if(!spec||spec.fixed||!reviewedSpellCandidates(card,catalog).length||cardSpellLevel(card)!==spec.tier||!Number.isInteger(level)||level<spec.tier||level>9)return null;
 return {dice:spec.dice+level-spec.tier,sides:spec.sides};
}
export function resolveSpellHealing(attrs,card,slotLevel,input,sourceRefs=[]){
 const plan=spellHealingPlan(attrs,card,slotLevel,sourceRefs,input.catalog,input);
 if(!plan)throw Error("Non è disponibile una regola di guarigione per questo lancio.");
 const caster=plan.casters.find(c=>c.id===input.healClass)??(plan.casters.length===1?plan.casters[0]:null);
 if(!caster||!["self","ally"].includes(input.healTarget))throw Error("Scegli classe incantatrice e bersaglio.");
 if(input.healOther===true&&(!plan.multi||input.healTarget!=="self"))throw Error("Scelta dei bersagli non valida.");
 let amount=plan.fixed,divinePatch={};
 if(amount===null){
  const score=gameNumber(attrs[caster.ability],30);if(!score)throw Error("Caratteristica da incantatore non valida.");
  const graveTarget=plan.grave&&(input.healTarget==="self"?String(attrs.pf_attuali)==="0":input.graveTargetZero===true);
  let rolled=plan.maximized||graveTarget?plan.dice*plan.sides:gameNumber(input.healRoll,plan.dice*plan.sides);
  if(rolled===null||rolled<plan.dice)throw Error("Inserisci il totale dei "+plan.dice+"d"+plan.sides+".");
  if(input.divineHealing){if(plan.maximized||graveTarget)throw Error("I dadi massimizzati non vengono tirati né ritirati.");const r=divineHealingReroll(attrs,{dice:plan.dice,sides:plan.sides,total:rolled,original:input.divineHealing.original,rerolls:input.divineHealing.rerolls},sourceRefs);rolled=r.total;divinePatch=r.patch;}
  amount=rolled+Math.floor((score-10)/2);
 }
 const alchemy=alchemicalBonus(attrs,card,cardSpellLevel(card),{...input,sourceRefs,healClass:caster.id},true);
 if(input.artificerFocus==="alchemist"&&!(alchemy?.valid&&caster.id==="artificer"&&plan.dice>0))throw Error("Sapiente Alchemico: usa gli strumenti come focus di un incantesimo da Artefice verificato.");
 amount=Math.max(0,amount+plan.bonus+(input.artificerFocus==="alchemist"?alchemy.bonus:0)+wildfireBondBonus(attrs,card,slotLevel,{...input,sourceRefs},"heal"));
 const self=(input.healTarget==="self"?amount:0)+(input.healTarget==="ally"||input.healOther===true?plan.selfBonus:0);
 const patch={...divinePatch,...(self?changeVitals({...attrs,...divinePatch},"heal",self):{})};
 if(input.healTarget==="self"&&plan.clears.length)patch.effetti_attivi=activeEffects(attrs).filter(r=>r.kind!=="condition"||!plan.clears.includes(cleanRule(r.name)));
 return {amount,self,patch};
}
// A slot-funded healing spell triggers the Starry Chalice once, without
// a second action or slot. The player supplies only rolls and target facts.
export function starryChalicePlan(attrs,card,slotLevel,options={}){
 if(options.ritual||options.arcanum||options.invocation||options.slot==="free"||options.specialCast)return null;
 const druid=gameClassContexts(attrs,options.sourceRefs).find(c=>c.id==="druid"&&c.edition==="2014"&&c.sub==="circolo delle stelle"&&c.level>=2);
 if(!druid||!spellHealingPlan(attrs,card,slotLevel,options.sourceRefs,options.catalog))return null;
 let shape;try{shape=readStarryState(attrs);}catch{return null;}
 if(shape?.variant!=="chalice")return null;
 const time=spellCastingTime(verifiedSpellMechanics(card,options.catalog));
 if(time.kind==="long"&&shape.remaining_rounds<=(castingTimeRounds(time)??Infinity))return null;
 const wisdom=gameNumber(attrs.sag,30);
 if(!wisdom)return null;
 return {dice:druid.level>=10?2:1,modifier:Math.floor((wisdom-10)/2)};
}
export function resolveStarryChalice(attrs,card,slotLevel,input){
 const plan=starryChalicePlan(attrs,card,slotLevel,input);
 if(!plan)throw Error("Calice non disponibile per questo lancio.");
 if(!["self","ally"].includes(input.chaliceTarget))throw Error("Scegli il bersaglio del Calice.");
 if(input.chaliceTarget==="ally"&&(input.chaliceDistance==null||String(input.chaliceDistance).trim()===""||!Number.isFinite(Number(input.chaliceDistance))||Number(input.chaliceDistance)<0||Number(input.chaliceDistance)>9))throw Error("Il bersaglio del Calice deve essere entro 9 m.");
 const rolled=gameNumber(input.chaliceRoll,plan.dice*8);
 if(rolled===null||rolled<plan.dice)throw Error("Inserisci il totale dei "+plan.dice+"d8 del Calice.");
 const amount=Math.max(0,rolled+plan.modifier);
 return {amount,patch:input.chaliceTarget==="self"&&amount?changeVitals(attrs,"heal",amount):{}};
}
export function activateSpell(attrs,card,options={}){
 const level=cardSpellLevel(card),ritual=options.ritual===true?ritualCastPlan(attrs,card,options):null,mechanics=ritual?.reference??verifiedSpellMechanics(card,options.catalog);
 let rules=spellDefaults(mechanics);
 if(card?.type!=="spell"||!card.id||!card.name||level===null)throw Error("Completa il livello della carta incantesimo prima di lanciarla.");
 if(options.ritual===true&&!ritual)throw Error("Rituale non disponibile per questa classe o incantesimo.");
 if(!knownSpell(attrs,card,options)&&!ritual&&!(options.invocation===true&&invocationSpell(attrs,card,options.sourceRefs)))throw Error("Aggiungi prima l’incantesimo al grimorio del personaggio.");
 if(!rules.mode)throw Error("Durata o concentrazione non riconosciuta: correggi i dati della carta.");
 const blocked=spellCastBlock(attrs,card,options);
 if(blocked)throw Error(blocked);
 const ambush=magicalAmbush(attrs,card,level,options);if(ambush?.damageSave)options={...options,damageOutcome:ambush.success?"success":"failure"};
 const choices=availableSpellSlots(attrs,level),chosenSlot=options.slot==null||options.slot==="auto"||options.slot===""?choices[0]:choices.find(r=>r.index===Number(options.slot));
 const elemental=options.specialCast&&options.freeFeature==="ki"?elementalSpellPlan(attrs,card,options):null;
 const sunArc=options.specialCast&&options.freeFeature==="ki"?sunArcPlan(attrs,card,options):null;
 const ethereal=options.specialCast&&options.freeFeature==="ethereal-step"&&etherealStepPlan(attrs,card,options);
 const baseTime=spellCastingTime(mechanics),wildPlan=wildSpellSurgePlan(attrs,card,baseTime,{...options,mechanics}),originalTime=wildPlan?.quick&&!ritual?{...baseTime,kind:"bonus"}:baseTime,elder=elderSpellPlan(attrs,card,level,options,originalTime),graveSpare=graveSpareEvent(attrs,card,options),lawPatch=orderLawPatch(attrs,card,level,options,originalTime),voice=orderVoiceEvent(attrs,card,level,options),normalTime=graveSpare?{...originalTime,kind:graveSpare.action}:ethereal||sunArc||elder?.bonus||options.orderLaw?{...originalTime,kind:"bonus"}:originalTime;if(ethereal)rules={...rules,mode:"rounds",rounds:1,duration:"Fino alla fine del turno"};
 const healingLevel=elemental?elemental.slotLevel:sunArc?sunArc.slotLevel:ritual||options.slot==="free"||options.arcanum||options.invocation?level:chosenSlot?.level??level;
 const feySummon=feySummonCast(attrs,card,healingLevel,options),sharedCompanion=shareCompanionSpell(attrs,card,options);
 const wildfireEvent=wildfireBondEvent(attrs,card,healingLevel,options);
 const wildSave=wildSurgeSave(attrs,card,{...options,mechanics});if(wildSave)options={...options,damageOutcome:wildSave.outcome};const hound=shadowHoundSave(attrs,card,options);if(hound)options={...options,damageOutcome:hound.outcome};const augment=spellAttackAugment(attrs,card,healingLevel,options);if(augment)options={...options,damageOutcome:augment.outcome};const eldritch=eldritchSave(attrs,card,options);if(eldritch&&mechanics?.attributes?.danno_dadi_verificati?.mode==="save")options={...options,damageOutcome:eldritch.outcome};
 rules=charmDurationOverride(card,healingLevel,options.catalog,rules);const split=resolveSplitEnchantment(attrs,card,healingLevel,options);if(split)options={...options,...split.shared};
 const assassination=assassinSpellAttack(attrs,card,healingLevel,options),foretold=portentSpellAttack(attrs,card,healingLevel,options);
 if(assassination||foretold)options={...options,damageOutcome:(assassination??foretold).outcome};
 const entropic=entropicSpellAttack(attrs,card,level,options);if(entropic)options={...options,damageOutcome:entropic.outcome};
 const feyCast=feyCastAdjustment(attrs,card,options);if(feyCast?.noConcentration)rules={...rules,mode:"rounds",rounds:10,concentration:false,duration:"1 minuto · Rinforzi Fatati"};const meta=metamagicSpellModifier(attrs,mechanics,ritual?{...normalTime,kind:"long"}:normalTime,rules,level,{...options,slotLevel:healingLevel});const time=meta.time;rules=meta.rules;
 const elapsed=ritual?.rounds??(normalTime.kind==="long"?castingTimeRounds(normalTime):null);
 const patch=options.bladesingerCantrip?bladesingerCantripAttack(attrs,card,{...options,time,level}):elapsed?elapsedActivityPatch(attrs,elapsed,{casting:true}):consumeTurnAction(attrs,time.kind,{spell:true,cantrip:level===0,spendsSlot:level>0&&!options.arcanum&&!options.invocation&&!(options.slot==="free"&&options.specialCast===true),reactionOutside:time.kind==="reaction"&&options.reactionOutside===true,ruleset:gameRuleset(attrs,options.sourceRefs)});
 if(hound)patch.turno_gioco={...patch.turno_gioco,lastHoundSave:hound};
 if(wildSave)patch.turno_gioco={...patch.turno_gioco,lastWildSurgeSave:wildSave};
 if(eldritch){Object.assign(patch,eldritch.patch);patch.turno_gioco={...patch.turno_gioco,lastEldritchSave:eldritch.event};}
 if(augment){const castTurn=patch.turno_gioco;Object.assign(patch,augment.patch);patch.turno_gioco={...patch.turno_gioco,...castTurn,...(augment.patch.turno_gioco?.reaction?{reaction:true}:{}),lastSpellAugment:augment.event};}
 Object.assign(patch,lawPatch,orderVoicePatch({...attrs,...patch,...lawPatch},voice));
 if(graveSpare)patch.turno_gioco={...patch.turno_gioco,lastGraveSpare:graveSpare};
 const undyingSpare=undyingSpareEvent(attrs,card,options);if(undyingSpare){patch.turno_gioco={...patch.turno_gioco,lastUndyingSpare:{target:undyingSpare.target}};if(undyingSpare.roll!==undefined&&String(undyingSpare.roll).trim()!=="")Object.assign(patch,defyDeath({...attrs,...patch},{roll:undyingSpare.roll,trigger:"spare",successful:true},options.sourceRefs));}
 const eldritchMagic=eldritchWarMagic(attrs,card,level,time,options.sourceRefs);if(eldritchMagic)patch.turno_gioco={...patch.turno_gioco,eldritchWarMagic:eldritchMagic};
 const valor=valorBattleMagic(attrs,card,level,options,time);if(valor)patch.turno_gioco={...patch.turno_gioco,valorMagic:valor};
 if(tranquilityActive(attrs,options.sourceRefs)&&(options.tranquilityEnemySpell===true||["melee","ranged"].includes(mechanics?.attributes?.attacco_incantesimo)||options.damageOutcome&&["hit","critical","damage","failure"].includes(options.damageOutcome)))Object.assign(patch,endTranquility({...attrs,...patch},options.sourceRefs));
 const origin=trickerySpellOrigin(attrs,options.trickeryOrigin,options.sourceRefs);if(origin)patch.turno_gioco={...patch.turno_gioco,lastTrickeryOrigin:{spell:card.name,...origin}};
 Object.assign(patch,endShadowCloak({...attrs,...patch},options.sourceRefs),endTrickeryCloak({...attrs,...patch},options.sourceRefs),endMistyEscape({...attrs,...patch},options.sourceRefs));
 if(shadowStepAdvantage(attrs,mechanics?.attributes?.attacco_incantesimo,time.kind==="reaction"?"reaction":"action",options.reactionOutside===true,options.sourceRefs))patch.turno_gioco={...patch.turno_gioco,shadowStep:false};
 const rows=elapsed?patch.effetti_attivi:activeEffects(attrs);
 Object.assign(patch,meta.patch,entropic?.patch??{});
 const stormEvent=stormCastPlan(attrs,card,time,options);if(stormEvent)Object.assign(patch,stormCastPatch({...attrs,...patch},stormEvent,options.sourceRefs));
 if(options.dragonResistance)Object.assign(patch,dragonResistanceCast({...attrs,...patch},card,options));
 if(options.drunkSpellLuck)Object.assign(patch,drunkenSpellLuck({...attrs,...patch},mechanics,options));
 if(level>0&&!ritual){
  const slots=availableSpellSlots(attrs,level);
  // A special casting is a deliberate action in advanced controls, not an
  // automatically inferred entitlement or a normal per-cast confirmation.
  if(options.arcanum)Object.assign(patch,castArcanum({...attrs,...patch},card,level,options.sourceRefs));
  else if(options.invocation===true){}else if(options.slot==="free"&&options.specialCast===true){
   const grant=grantedFreeSpell(attrs,card,options);
   if(grant&&options.freeFeature===grant.feature.id){Object.assign(patch,grant.wizard?consumeWizardFreeSpell({...attrs,...patch},card,options):adjustClassPool({...attrs,...patch},grant.feature,grant.cost??1));if(grant.dream)Object.assign(patch,recordDreamWalker({...attrs,...patch},card,options));}
  }else{
   const slot=options.slot==null||options.slot==="auto"||options.slot===""?slots[0]:slots.find(s=>s.index===gameNumber(options.slot));
   if(!slot)throw Error("Nessuno slot disponibile di livello sufficiente.");
   const refund=expertDivinationRecovery(attrs,card,slot,options);
   patch.slot_incantesimi=restoreDivinationSlot(attrs.slot_incantesimi.map((r,i)=>i===slot.index?{...r,usati:slot.used+1}:r),refund);
  }
 }
 if(options.luckySpell){const {feature,...attack}=luckySpellAttack(attrs,card,options);Object.assign(patch,adjustClassPool({...attrs,...patch},feature,1));patch.turno_gioco={...patch.turno_gioco,lastLuckySpellAttack:attack};}
 if(options.favoredSpell){const {feature,...attack}=favoredSpellAttack(attrs,card,options);Object.assign(patch,adjustClassPool({...attrs,...patch},feature,1));patch.turno_gioco={...patch.turno_gioco,lastFavoredSpellAttack:attack};}
 if(options.duelistSpell){const {feature,...attack}=masterDuelistSpellAttack(attrs,card,options);Object.assign(patch,adjustClassPool({...attrs,...patch},feature,1));patch.turno_gioco={...patch.turno_gioco,lastDuelistSpellAttack:attack};}
 if(foretold){const {replacement,...result}=foretold;Object.assign(patch,replacement.patch);patch.turno_gioco={...patch.turno_gioco,lastPortentSpell:result};}
 if(assassination)patch.turno_gioco={...patch.turno_gioco,lastAssassinSpell:assassination};
 const sculpt=resolveSculptSpell(attrs,card,healingLevel,options);if(sculpt)patch.turno_gioco={...patch.turno_gioco,lastSculpt:sculpt};
 Object.assign(patch,abjurationCastPatch({...attrs,...patch},card,healingLevel,options.catalog,options.sourceRefs));
 const dispelResult=resolveDispelChecks(attrs,card,healingLevel,options);
 if(dispelResult)patch.turno_gioco={...patch.turno_gioco,lastDispel:dispelSummary(dispelResult)};
 const surgeEvent=powerSurgeSpellEvent(attrs,card,mechanics,healingLevel,{...dispelSurgeOptions(attrs,options,dispelResult),powerSurgeOutside:time.kind==="reaction"&&options.reactionOutside===true});
 if(surgeEvent)Object.assign(patch,powerSurgeSpellPatch({...attrs,...patch},surgeEvent,card));
 if(undyingPatron(attrs,options.sourceRefs)&&options.undyingHarmTarget&&mechanics?.attributes?.infligge_danno!==false&&([ "melee","ranged"].includes(mechanics?.attributes?.attacco_incantesimo)||mechanics?.attributes?.danno_dadi_verificati||options.damageOutcome))Object.assign(patch,undyingAggression({...attrs,...patch},options.undyingHarmTarget,options.sourceRefs));
 const meleeTarget=meleeSpellRetaliationTarget(attrs,card,mechanics,options,time);
 if(meleeTarget){const previous=patch.turno_gioco.mobileSpellTargets??[],names=[...new Map([...previous,meleeTarget].map(n=>[normalize(n),n])).values()];if(names.length>20)throw Error("Troppi bersagli di attacchi in mischia registrati.");patch.turno_gioco={...patch.turno_gioco,mobileSpellTargets:names};}

 const reaper=resolveReaper(attrs,card,healingLevel,options),touch=deathTouchSpell({...attrs,...patch},card,options);
 if(reaper)Object.assign(patch,reaper.patch);
 if(touch){Object.assign(patch,touch.patch);patch.turno_gioco={...patch.turno_gioco,lastDeathTouch:touch.event};}
 const damageResult=(options.damageOutcome||options.coronaSave||options.destructiveWrath)&&!split&&!reaper?resolveSpellDamage(attrs,mechanics,healingLevel,options):null;
 Object.assign(patch,scoutSpellAttack(attrs,mechanics,options,options.sourceRefs));
 const swarmEvent=swarmSpellEvent({...attrs,...patch},card,healingLevel,options);if(swarmEvent)Object.assign(patch,swarmEvent.patch);
 if(damageResult?.destructiveWrath)Object.assign(patch,spendDestructiveWrath({...attrs,...patch},options.sourceRefs));
 if(damageResult){patch.turno_gioco={...patch.turno_gioco,...(damageResult.genieWrath?{genieWrath:true}:{}),...(damageResult.graveTouch?{graveTouchUsed:true}:{}),lastSpellDamage:{name:card.name,castId:options.id,damageType:damageResult.damageType,total:damageResult.total*deathStrikeMultiplier(assassination),outcome:damageResult.outcome,per:damageResult.per,rerolled:damageResult.rerolled,...(damageResult.genieWrath?{genieWrath:damageResult.genieWrath}:{}),...(damageResult.graveTouch?{graveTouch:damageResult.graveTouch}:{}),...(options.undeadHitTarget?{undeadHitTarget:String(options.undeadHitTarget).trim().slice(0,100)}:{}),...(time.kind==="reaction"&&options.reactionOutside===true?{outsideOwnTurn:true}:{})}};}
 const chalice=starryChalicePlan(attrs,card,healingLevel,options);
 if(chalice&&!options.healTarget)throw Error("Registra il bersaglio e la cura del Calice per questo incantesimo.");
 if(options.healTarget){
  const result=resolveSpellHealing({...attrs,...patch},card,healingLevel,options,options.sourceRefs);Object.assign(patch,result.patch);Object.assign(patch,shareCompanionHealing({...attrs,...patch},sharedCompanion,result.amount,options.catalog,options.sourceRefs));
  if(level>0&&!ritual&&!options.arcanum&&!options.invocation&&!(options.slot==="free"&&options.specialCast===true)&&result.amount>0)Object.assign(patch,recordUnicornCast({...attrs,...patch},card,options.id,options.sourceRefs));
  if(chalice){const extra=resolveStarryChalice({...attrs,...patch},card,healingLevel,options);Object.assign(patch,extra.patch);}
  else if(options.chaliceTarget)throw Error("Calice non disponibile per questo lancio.");
 }else if(options.chaliceTarget)throw Error("Registra prima la guarigione dell’incantesimo.");
 if(rules.mode!=="instant"){
  const row=makeEffect({id:options.id,kind:"spell",name:card.name,source_card_id:card.id,concentration:rules.concentration,mode:rules.mode,rounds:rules.rounds,note:[options.note,ritual?"Rituale":null,meta.note,invocationEffect(attrs,card,options.sourceRefs)].filter(Boolean).join(" · ").slice(0,300),duration_label:rules.duration});
  if(healingLevel>level)row.cast_level=healingLevel;
  if(feySummon){row.fey_summon=feySummon;activeEffects({effetti_attivi:[row]});}
  if(sharedCompanion){row.companion_shared={name:sharedCompanion.name,instance:sharedCompanion.instance,distance:sharedCompanion.distance};activeEffects({effetti_attivi:[row]});}
  if(shadowDarknessKnown(attrs,card,options)&&options.specialCast&&options.slot==="free"&&options.freeFeature==="sorcery")row.shadowDarkness=true;
  if(fathomlessEvard(attrs,card,options)){row.fathomlessEvard=true;const c=gameClassContexts(attrs,options.sourceRefs).find(x=>x.id==="warlock");if(c&&gameVitals({...attrs,...patch}).temporary<c.level)Object.assign(patch,changeVitals({...attrs,...patch},"temporary",c.level));}
  const periodic=periodicCastProvenance(attrs,card,healingLevel,options);if(periodic){if(!row.concentration)throw Error("La concentrazione dell’incantesimo persistente non è verificata.");row.periodic_spell=periodic;activeEffects({effetti_attivi:[row]});}
  if(split){row.split_enchantment=split.state;activeEffects({effetti_attivi:[row]});}
  const illusion=illusionSpellProvenance(attrs,card,options.catalog,rules,options);if(illusion){row.illusion_verified=illusion;activeEffects({effetti_attivi:[row]});}
  const conjuration=conjurationEffectProvenance(card,options.catalog,rules);if(conjuration){row.conjuration_verified=conjuration;activeEffects({effetti_attivi:[row]});}
  const memory=memoryProvenance(attrs,card,healingLevel,rules,options,split);if(memory){row.alter_memory=memory;activeEffects({effetti_attivi:[row]});}
  const ward=wardCastProvenance(card,options.catalog,options,rules);if(ward){row.death_ward=ward;activeEffects({effetti_attivi:[row]});}
  // The new concentration replaces the previous one only after the cast is valid.
  patch.effetti_attivi=appendEffect(rules.concentration?rows.filter(r=>!r.concentration):rows,row);
  if(rules.concentration&&Array.isArray(attrs.prove_concentrazione))patch.prove_concentrazione=[];
 }
 if(split)Object.assign(patch,split.patch);
 Object.assign(patch,recordAutomaticIllusionBonus({...attrs,...patch},card,options),stoneCastPatch({...attrs,...patch},card,healingLevel,options));
 Object.assign(patch,rechargeTransposition({...attrs,...patch},card,healingLevel,options.catalog,options.sourceRefs));
 const durable=resolveDurableSummons({...attrs,...patch},card,healingLevel,rules,options);if(durable)Object.assign(patch,durable);
 const thralls=resolveAnimateDead({...attrs,...patch},card,healingLevel,options);if(thralls)Object.assign(patch,thralls);
 const harvest=resolveGrimHarvest({...attrs,...patch},card,healingLevel,{...options,damage:damageResult?.total,outside:time.kind==="reaction"&&options.reactionOutside===true,turnOwner:options.harvest?.turnOwner,namedTarget:options.assassinSpell?.target||options.portentSpell?.target||options.mobileSpellTarget});
 if(harvest)Object.assign(patch,harvest.patch);
 const saturation=applyOverchannelEvent({...attrs,...patch},mechanics,healingLevel,options);
 if(saturation){Object.assign(patch,saturation.patch);patch.turno_gioco={...patch.turno_gioco,lastOverchannel:{name:card.name,uses:saturation.uses,damage:saturation.damage}};}
 if(arcaneMageHand(attrs,card,options)){if(Array.isArray(patch.effetti_attivi))patch.effetti_attivi=patch.effetti_attivi.filter(r=>!isMageHandName(r.name)||r.id===options.id);Object.assign(patch,mageHandCastPatch({...attrs,...patch},card,options));}
 if(ambush)patch.turno_gioco={...patch.turno_gioco,lastMagicalAmbush:ambush};
 if(psychicVeilActive({...attrs,...patch},options.sourceRefs)&&(options.veilDamageDealt===true||options.veilForcedSave===true))Object.assign(patch,endPsychicVeil({...attrs,...patch},{damageDealt:options.veilDamageDealt===true,forcedSave:options.veilForcedSave===true},options.sourceRefs));
 Object.assign(patch,redemptionSpellTargets({...attrs,...patch},options,options.sourceRefs));
 if(damageResult?.wildBombardment)patch.magia_selvaggia_stregone_gioco={...wildSorceryState({...attrs,...patch}),lastBombardment:damageResult.wildBombardment.state,bombardmentTurns:damageResult.wildBombardment.turns};
 Object.assign(patch,recordSharedCompanionSpell({...attrs,...patch},card,sharedCompanion));
 Object.assign(patch,feyCastRecord({...attrs,...patch},feyCast));
 Object.assign(patch,wildfireBondPatch({...attrs,...patch},wildfireEvent,card));
 Object.assign(patch,wildSpellSurgeConsume({...attrs,...patch},wildPlan,card));
 Object.assign(patch,endWildInvisibility({...attrs,...patch}));
 if(!ritual&&!options.arcanum&&!options.invocation)Object.assign(patch,wildCastOpportunity({...attrs,...patch},card,healingLevel,{...options,reactionOutside:time.kind==="reaction"&&options.reactionOutside===true}));
 return patch;
}
export function addCondition(attrs,options){
 const rows=activeEffects(attrs);
 if((purityProtection(attrs,options.conditionSourceType)&&["affascinato","affascinata","spaventato","spaventata","posseduto","posseduta","charmed","frightened","possessed"].includes(cleanRule(options.name)))||natureWardCondition(attrs,options.name,options.conditionSourceType)||[...classDefenseTraits(gameClassContexts(attrs),attrs).conditions,...wildDefenseTraits(attrs).conditions].includes(cleanRule(options.name)))throw Error("Il personaggio è immune a questa condizione.");
 const row=makeEffect({...options,kind:"condition",concentration:false});
 if(rows.some(r=>r.kind==="condition"&&normalize(r.name)===normalize(row.name)))throw Error("Questa condizione è già attiva.");
 // Incapacitation ends Starry Form without refunding the consumed use.
 const patch={effetti_attivi:appendEffect(isIncapacitating(row.name)?rows.filter(r=>!r.concentration):rows,row)};
 if(isIncapacitating(row.name)){patch.prove_concentrazione=[];if(readStarryState(attrs))patch.trasformazione_attiva=null;Object.assign(patch,classIncapacityPatch(attrs,row.name));if(attrs.prese_gioco?.targets?.some(r=>r.pinned))patch.effetti_attivi=patch.effetti_attivi.filter(r=>r.id!=="tf:grappler-pin");}
 return patch;
}
export function endEffect(attrs,id){
 if(id===STARRY_ID&&readStarryState(attrs))return {trasformazione_attiva:null};
 return {effetti_attivi:activeEffects(attrs).filter(r=>r.id!==id),...(Array.isArray(attrs.prove_concentrazione)&&activeEffects(attrs).some(r=>r.id===id&&r.concentration)?{prove_concentrazione:[]}:{})};
}
export function nextRound(attrs,refs=[],dynamic){
 if(totemFlightPending(attrs))throw Error("Sintonia dell’Aquila: registra l’appoggio oppure risolvi la caduta prima del prossimo turno.");
 const wild=wildSorceryInfo(attrs,refs);if(wild?.state?.awaiting||wild?.state?.repeatDue)throw Error("Risolvi l’impulso di Magia Selvaggia già determinato prima di avanzare.");
 if(thiefSecondPending(attrs,refs))throw Error("Registra il turno aggiuntivo dei Riflessi da Furfante alla tua iniziativa −10 prima di avanzare il round.");
 if(protectiveSpiritReady(attrs,refs))throw Error("Registra il d6 dello Spirito Protettivo prima di avanzare il turno.");
 if(deathSaveOptions(attrs,refs)?.ready)throw Error("Registra il tiro salvezza contro morte di questo turno prima di avanzare.");
 const patch={...advanceTurn(attrs),...classRoundPatch(attrs),...elapseBardInspiration(attrs,1),...elapseWhispers(attrs,1),...elapseOpenHand(attrs,1),...elapseKensei(attrs,1),...elapseEloquence(attrs,1),...elapseGlamour(attrs,1),...elapseCreation(attrs,1),...elapseArchfey(attrs,1),...elapseAncestral(attrs,1),...elapseStorm(attrs,1),...elapseBeast(attrs,1),...elapseBerserker(attrs,1),...elapseChef(attrs,1),...elapseOath(attrs,1),...elapseCavalier(attrs,1),...elapsePsiWarrior(attrs,1),...elapseRunes(attrs,1),...elapseAlchemist(attrs,1),...elapseCannons(attrs,1),...elapseSmith(attrs,1),...elapseArmorer(attrs,1),...elapseGenie(attrs,1),...elapseFathomless(attrs,1),...elapseUndead(attrs,1),...elapseUndying(attrs,1),...elapseDragon(attrs,1),...elapseStormSorcery(attrs,1),...elapseShadowSorcery(attrs,1),...elapseTashaSorcery(attrs,1),...elapseSpores(attrs,1),...elapseTashaRanger(attrs,1),...elapseRangerCompanion(attrs,1),...elapseWildfire(attrs,1),...elapseArcher(attrs,1),...elapseEldritch(attrs,1),...elapseNatureLight(attrs,1),...elapseGrave(attrs,1),...elapseKnowledge(attrs,1),...elapseTrickeryCleric(attrs,1),...elapseOrder(attrs,1),...elapsePeace(attrs,1),...elapseTwilight(attrs,1),...elapseSoulknife(attrs,1),...elapsePhantom(attrs,1,"",refs),...elapseTrickster(attrs,1),...elapseInquisitive(attrs,1),...elapseRedemption(attrs,1),...elapseConquest(attrs,1),...elapseLand(attrs,1),...elapseThralls(attrs,1),...elapseEnchantment(attrs,turnState(attrs).round+1),...elapseConjuration(attrs,1),...elapseDurableSummons(attrs,1),...elapseIllusion(attrs,1),effetti_attivi:activeEffects(attrs).flatMap(r=>r.mode==="manual"?[r]:r.remaining_rounds===1?[]:[{...r,remaining_rounds:r.remaining_rounds-1}]).map(r=>elapseAlchemyClock(elapseMemoryClock(r,1),1))};
 const starry=readStarryState(attrs);
 if(starry&&!Object.hasOwn(patch,"trasformazione_attiva"))patch.trasformazione_attiva=starry.remaining_rounds===1?null:{...starry,remaining_rounds:starry.remaining_rounds-1};
 if(samuraiDeathState(attrs).active){Object.assign(patch,endSamuraiDeath(attrs));if(String(attrs.pf_attuali)==="0"&&!rageBeyondDeathActive(attrs,refs))Object.assign(patch,classIncapacityPatch({...attrs,...patch}),{effetti_attivi:(patch.effetti_attivi??activeEffects(attrs)).filter(r=>!r.concentration),prove_concentrazione:[]});}
 const champion=championTurnStart({...attrs,...patch},refs,dynamic),elder=elderTurnStart({...attrs,...patch,...champion},refs);return {...patch,...champion,...elder,...wildSurgeTick({...attrs,...patch,...champion,...elder},1,refs)};
}


