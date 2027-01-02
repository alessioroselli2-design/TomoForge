import {vitalityAuraCast,validVitalityAura} from "./vitalityAuraRules";
import {armorSpellBlock} from "./armorTrainingRules";
import {massHealingPlan,resolveMassHealing} from "./massHealingRules";
import {markInfusionDeathTransition,elapseInfusionDeath} from "./infusionDeathFade";
import {homunculusDelivery} from "./homunculusRules";
import {preventArmorProne} from "./artificerInfusions";
import {arcaneGrimoireFocusEvent} from "./arcaneGrimoireFocus";
import {druidicFocusCastEvent} from "./druidicFocusRules";
import {illusionDefenseCastProvenance,validIllusionDefenseEffect} from "./illusionDefenseRules";
import {persistentMeleeCastPlan,validPersistentMeleeEffect,persistentMeleeEventPatch} from "./persistentMeleeSpells";
import {absorbElementsCastPlan,validAbsorbElementsEffect,resolveAbsorbSpellRider} from "./absorbElementsRules";
import {shieldSpellPlan,validShieldSpellEffect} from "./shieldSpellRules";
import {resolveMagicMissiles} from "./magicMissileRules";
import {warCasterReactionPlan,warCasterTime} from "./warCasterReaction";
import {somaticHandsPlan} from "./warCasterHands";
import {effectiveAbilityScore} from "./effectiveAbility";
import {sculptorCastPlan,validSculptorEffect} from "./sculptorPolymorph";
import {activateSculptorForm} from "./shapechanger";
import {slowCastPlan,validSlowEffect,slowSelfPendingEnd,slowPendingCast,slowDelayRoll,reserveSlowCast,restoreSlowCast,slowExternalTargets,slowedTarget} from "./slowSpellRules";
import {signCurseClock,signCursePlan,validSignCurse,selfCursePending,spellSignCurseDamage} from "./bestowCurseRules";
import {baneCastPlan,validBaneEffect,selfBaned,banePenalty} from "./baneSpellRules";
import {shroudCastPlan,validShroudEffect,selfShrouded,shroudEffect,endSelfShroud} from "./shroudSpellRules";
import {compulsionCastPlan,validCompulsionEffect,compulsionSelfPending} from "./compulsionRules";
import {confusionCastPlan,validConfusionEffect,confusionSelfPending} from "./confusionRules";
import {levitationStartPlan,levitationProvenance,validLevitation,levitationLandingPatch} from "./levitationRules";
import {holdMonsterPlan,validHoldMonsterEffect,heldMonsterNames,heldMonster,heldMonsterCritical} from "./holdMonsterRules";
import {freedomCastProvenance,validFreedomEffect,freedomBlocksCondition,freedomConditionRelevant,freedomActive,isSpeedReduction,validSpeedReduction} from "./freedomSpellRules";
import {invocationIllusionPlan,visualIllusionProvenance,validVisualIllusion} from "./visualIllusionRules";
import {eyeStartPlan,surveyProvenance,validSurveyEffect} from "./surveySpellRules";
import {deadSpeechPlan,speechCastProvenance,validSpeechEffect,recordDeadSpeechCast,elapseDeadSpeech,isBeastSpeechEffect} from "./speechSpellRules";
import {concentrationStartBlock} from "./concentrationGuard";
import {markVigorTemp,reconcileVigorTempPatch} from "./vigorTempHp";
import {isInvocationMageArmor} from "./characterEquipment";
import {isPersonalInvocationEffect,personalInvocationClockError} from "./personalInvocationEffects";
import {cosmicOmenSavingSpell,cosmicOmenSavingDamageOptions} from "./cosmicOmenSavingSpell";
import {resolveTwinnedSaveDamage} from "./twinnedSaveDamage";
import {metamagicSaveEvent,metamagicSaveLabel,validMetamagicSave,metamagicSaveDamageOptions,carefulSaveDamage,resolveHeightenedSave} from "./metamagicSaves";
import {goodberryPlan,createGoodberries,ageGoodberries} from "./goodberryRules";
import {cosmicOmenAttackPending,recordCosmicOmenAttack} from "./starryForm";
import {strokeLuckFeature,strokeLuckAttackPlan,strokeLuckAttackPatch} from "./strokeLuck";
import {spellRecordMatches,spellRecordActive,legacyAmbiguousRecord} from "./spellIdentityRules";
import {countercharmSilenceCondition} from "./bardCountercharm";
import {pactBladeFocusInfo} from "./pactBladeFocus";
import {aspectMoonKnown} from "./warlockSenses";
import {devilSightKnown,ghostGazeActive,borrowedSensesActive,ownSenseBlocked} from "./warlockSenses";
import {poisonerElapsed,gunnerKnown} from "./tableCombatFeats";
import {hasAdvanceFeat} from "./abilityAdvance";
import {aberrantSpellPlan,aberrantDie,aberrantDiePatch,cartomancerSpellPlan,cartomancerAce,cartomancerCast,cartomancerSpent,cartomancerElapsed} from "./remainingMagicFeats";
import {strixhavenSpellPlan,strixhavenRitualGrant,registerStrixhavenMascot,strixhavenMascotState} from "./strixhavenFeats";
import {highSorcerySpellPlan,highSorceryBalanceAvailable,highSorceryBalance} from "./highSorceryFeats";
import {planarSpellPlan,planarElapsed,planarKnown,planarFlareEffects,planarTrigger} from "./planarFeats";
import {runeCarverSpellPlan} from "./runeCarver";
import {giantSuccessorElapsed} from "./giantSuccessorRules";
import {endGiantCloud,giantCloudInvisible,expireGiantStrike} from "./giantFeatRules";
import {elapseDragonbornFear} from "./dragonbornBreath";
import {elapseWildBarb,endWildBarbRage,wildBarbSpiritPending,wildBarbBolsterActive,wildBarbBolsterDie} from "./wildMagicBarbarian";
import {resolvedPatronSpellVariant} from "./classFeatures";
import {moonAlterSelfKnown,alterSelfCastPlan,validAlterSelfEffect} from "./alterSelfRules";
import {elapseTurnUndead} from "./turnUndead";
import {supportDieCast,validSupportDieEffect,supportDieEffectNote} from "./supportDieSpells";
import {travelSpellCast,validTravelSpellEffect,travelEffectNote} from "./travelSpellRules";
import {racialMagicPlan,racialMagicCastPlan,spendRacialMagic} from "./racialMagicFeats";
import {exhaustionAttackDisadvantage,exhaustionAttackMode} from "./exhaustionRules";
import {monkStunAdvantage,monkStunnedSavePlan} from "./monkStunRules";
import {monkSurfacePending} from "./movementRules";
import {validEmptyBodyEffect,emptyBodyProjectionPlan,emptyBodyActive} from "./emptyBodyMonk";
import {hasFightingStyle} from "./fightingStyles";
import {styleCantripKnown} from "./styleCantrips";
import {foeSlayerInfo,foeSlayerPlan} from "./rangerFoeSlayer";
import {feralSenses,unseenTargetDisadvantage,endRangerCamouflage} from "./rangerBaseRules";
import {kiActionPatch,monkOption,monkOptionalInfo,focusedAimPlan} from "./optionalMonk";
import {validOptionalRangerEffect,rangerPrimalKnown,rangerPrimalGrant,natureVeilActive,rangerOption,favoredFoeHit} from "./optionalRanger";
import {svirfPlan,svirfCastPlan,spendSvirf} from "./svirfneblinMagic";
import {elapseCrown,elapseOathbreaker} from "./crownOathbreaker";
import {elapseArcana,arcanaSpellBreaker} from "./arcanaCleric";
import {elapseLongDeath} from "./longDeathMonk";
import {chronurgyInfo,storeChronurgyBead,elapseChronurgy} from "./chronurgyRules";
import {validGravityEffect,recordGravityCast} from "./gravityRules";
import {elapseEcho,syncEchoAvatar} from "./echoKnight";
import {scribesFocusInfo,scribesQuickRitualPlan,scribesDamagePlan,scribesState,scribesMindCastPlan,scribesMindCastPatch,scribesScrollCastPlan,spendScribesScroll,scribesLostSpell} from "./scribesRules";
import {steadyAimPending,consumeSteadyAim} from "./steadyAim";
import {blessedCantripEvent} from "./blessedStrikes";
import {elapseWildCompanion,wildCompanionDelivery,wildCompanionState} from "./wildCompanion";
import {spellAttackCoverInfo,spellSniperRangeCard,sniperTargetAC} from "./spellSniperRules";
import {invocationRangeCard,resolveEldritchBeams,recordEldritchBeams} from "./eldritchBeams";
import {resolveScorchingRays,recordScorchingRays} from "./scorchingRays";
import {elapseInvocationFeatures,giftEverLiving,oneShadowsActive,endOneShadows,clearInvocationFamiliar,pactFamiliarDelivery} from "./warlockInvocationFeatures";
import {mortalBulwark,bulwarkKinds,mortalBanish} from "./tashaPaladinOaths";
import {spiritSessionKnown,spiritFocusBonus,spiritGhostActive,spiritGhostHit,spiritGuidanceCard} from "./spiritsBard";
import {lunarKnown,lunarFreeGrant,lunarMoonFire,endLunarInvisible,lunarInvisible} from "./lunarSorcery";
import {dragonFallPending} from "./ascendantDragonMonk";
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
import {magicInitiatePlan,ritualTrainingPlan,spellSniperPlan,artificerInitiatePlan} from "./spellTrainingFeats";
import {elapseChef} from "./skillChefFeats";
import {mentalFeatSpellPlan} from "./mentalFeats";
import {elapseBerserker,frenzyEnding} from "./berserkerRules";
import {elapseBeast} from "./beastBarbarian";
import {elapseStorm} from "./stormBarbarian";
import {consultSpiritsPlan,elapseAncestral} from "./ancestralBarbarian";
import {elapseArchfey,endMistyEscape} from "./archfeyRules";
import {fadeAwayInvisible,endFadeAway,spellBreaksFadeAway} from "./fadeAwayRules";
import {celestialGrantedCantrip} from "./celestialPatron";
import {flegestoCastPatch} from "./flegestoRules";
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
import {beastSpellBlock,druidComponentPlan} from "./beastSpellRules";
import {wildDefenseTraits} from "./wildShapeRules";
import {masterDuelistAttack} from "./masterDuelist";
import {wardCastProvenance,validWardProvenance} from "./deathWard";
import {deathSaveOptions} from "./deathSaves";
import {periodicCastProvenance,validPeriodicProvenance} from "./periodicSpells";
import {avoidMeleeRetaliation} from "./swashbuckler";
import {arcaneDeflectionBlocked,powerSurgeInfo,powerSurgeSpellEvent,powerSurgeSpellPatch} from "./warMagic";
import {favoredGodsAttack} from "./favoredGods";
import {luckyDie} from "./luckyRules";
import {isTomeCantrip,isChainFamiliar,pactRitualAvailable,elapsePactBlade} from "./warlockPacts";
import {resolveSpellDamage,spellDamagePlan} from "./spellDamageRules";
import {verifiedSpellMechanics,reviewedSpellCandidates} from "./verifiedSpellMechanics";
import {needsDailyPreparation,preparationWindow,wizardBookPlan,wizardBookContains,wizardSignatureSpell,wizardCapstonePlan,consumeWizardFreeSpell} from "./spellbookRules";
import {chooseSpellLearningClass,spellLearningChoices,spellLearningEnabled} from "./spellLearningRules";
import {invocationSpell,invocationEffect,invocationCastPlan,spendInvocation} from "./warlockInvocations";
import {metamagicSpellModifier,championTurnStart,knownMetamagic} from "./advancedClassRules";
import {classSpellBlock,gameClassContexts,classSpellcasting,spellClassCandidates,multiclassSpellBlock,subclassSpellAccess,classFeatures,featurePool,adjustClassPool,classIncapacityPatch,classEndActive,classRoundPatch,rageBeyondDeathActive,arcanumBlock,castArcanum} from "./classFeatures";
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
const normalize=name=>{const n=String(name??"").trim().normalize("NFC").toLocaleLowerCase("it").replace(/[’‘]/g,"'");return ["zona della verità","zona della verita","zona di verita"].includes(n)?"zona di verità":n==="forza fantasmagorica"?"allucinazione di forza":n;};
const asSpells=value=>Array.isArray(value)?value:typeof value==="string"?value.split(/[\n;,]+/).map(x=>x.trim()).filter(Boolean):[];
export function knownSpell(attrs,card,options={}){
 if(moonAlterSelfKnown(attrs,card,options))return true;
 if(rangerPrimalKnown(attrs,card,options)||styleCantripKnown(attrs,card,options).length||!options.ignoreEmptyBody&&emptyBodyProjectionPlan(attrs,card,options))return true;
 const racial=options.ignoreRacialMagic?null:racialMagicPlan(attrs,card,options);if(racial&&(racial.cantrip||options.specialCast===true&&options.freeFeature===racial.feature?.id))return true;
 if(options.specialCast===true&&Boolean(options.freeFeature)&&svirfPlan(attrs,card,options)?.feature.id===options.freeFeature)return true;
 if(options.specialCast===true&&options.freeFeature==="scribe-scroll"&&scribesScrollCastPlan(attrs,card,options))return true;
 if(options.specialCast===true&&options.freeFeature==="ki"&&(elementalSpellPlan(attrs,card,options)||emptyBodyProjectionPlan(attrs,card,options)))return true;
 if(spiritSessionKnown(attrs,card,options)||lunarKnown(attrs,card,options)||giantCantrip(attrs,card,options)||tashaOriginKnown(attrs,card,options)||shadowDarknessKnown(attrs,card,options)||fathomlessEvard(attrs,card,options)||undyingSpareKnown(attrs,card,options)||divineAffinityKnown(attrs,card,options))return true;
 if(alchemicalFreeSpell(attrs,card,options)&&!options.ignoreAlchemicalFree)return true;
 if(celestialGrantedCantrip(attrs,card,options)||clericGrantedCantrip(attrs,card,options)||arcaneMageHand(attrs,card,options)||stolenSpell(attrs,card,cardSpellLevel(card),options))return true;
 if(aberrantSpellPlan(attrs,card,options)||cartomancerSpellPlan(attrs,card,options)||strixhavenSpellPlan(attrs,card,options)||highSorcerySpellPlan(attrs,card,options)||planarSpellPlan(attrs,card,options)||runeCarverSpellPlan(attrs,card,options)||artificerInitiatePlan(attrs,card,options)||magicInitiatePlan(attrs,card,options)||spellSniperPlan(attrs,card,options)||mentalFeatSpellPlan(attrs,card,options)||shadowCantrip(attrs,card,options)||!options.ignoreDreamWalker&&(dreamWalkerPlan(attrs,card,options)||etherealStepPlan(attrs,card,options)||shadowArtsPlan(attrs,card,options)||sunArcPlan(attrs,card,options)||consultSpiritsPlan(attrs,card,options)))return true;
 if(wizardSignatureSpell(attrs,card,options)||isTomeCantrip(attrs,card,options)||isChainFamiliar(attrs,card,options)||illusionBonusCantrip(attrs,card,options))return true;
 if(subclassSpellAccess(attrs,card,cardSpellLevel(card),options).some(r=>r.mode==='prepared'))return true;
 const known=[...asSpells(attrs.incantesimi),...asSpells(attrs.incantesimi_preparati),...asSpells(attrs.trucchetti)];
 return known.some(k=>spellRecordActive(k)&&spellRecordMatches(k,card,options.catalog));
}
// Existing name-only data with multiple genuine tiers needs an exact factual
// association, not a new unearned spell or a guessed level.
export function legacyAmbiguousSpell(attrs,card,options={}){
 return ["incantesimi","incantesimi_preparati","trucchetti"].some(field=>asSpells(attrs[field]).some(r=>spellRecordActive(r)&&legacyAmbiguousRecord(r,card,options.catalog)));
}
function resolveAmbiguousSpell(attrs,card,level,options){
 const chosen=chooseSpellLearningClass(attrs,card,level,{...options,resolvingLegacy:true});
 if(!chosen)throw Error("Scegli il livello e la classe effettiva dell’incantesimo storico.");
 for(const field of ["incantesimi","incantesimi_preparati","trucchetti"]){
  const list=asSpells(attrs[field]),i=list.findIndex(r=>spellRecordActive(r)&&legacyAmbiguousRecord(r,card,options.catalog));
  if(i<0)continue;
  const meta={classe_incantatrice:chosen.id,livello_incantesimo:level,...(card.referenceOnly&&card.reference_ids?.[0]?{reference_id:card.reference_ids[0]}:{card_id:card.id})};
  return {[field]:list.map((r,j)=>j===i?{...((typeof r==="object"&&r)||{nome:card.name}),...meta}:r)};
 }
 throw Error("Incantesimo storico non disponibile.");
}
// The personal spell list represents the player's known/prepared selection,
// not the full class spell catalogue.
export function prepareSpell(attrs,card,options={}){
 if(card?.type!=="spell"||!card.name||!card.id)throw Error("Carta incantesimo non valida.");
 const alreadyKnown=knownSpell(attrs,card,options);
 if(alreadyKnown&&!options.learningClass)return {};
 if(alreadyKnown&&!additionalSpellClassChoices(attrs,card,options).some(c=>c.id===options.learningClass))throw Error("L’incantesimo è già disponibile per la classe o deve essere prima associato.");
 const level=cardSpellLevel(card),block=multiclassSpellBlock(attrs,card,level,{...options,learning:true});if(block&&(level<6||multiclassSpellBlock(attrs,card,level,{...options,learning:true,arcanum:true})))throw Error(block);
 if(!alreadyKnown&&legacyAmbiguousSpell(attrs,card,options))return resolveAmbiguousSpell(attrs,card,level,options);
 const chosen=chooseSpellLearningClass(attrs,card,level,options);
 if(chosen&&needsDailyPreparation(chosen,level)&&!preparationWindow(attrs))throw Error("Modifica la preparazione alla creazione o dopo un riposo lungo.");
 const book=chosen?.id==="wizard"&&level>0?wizardBookPlan(attrs,card,options):null;
 if(book&&!book.present)throw Error("Serve un libro degli incantesimi effettivamente disponibile.");
 if(book?.temporaryLost)throw Error("Comunione con il Testo: attendi i riposi richiesti perché l’incantesimo riappaia.");
 if(book&&!book.already&&!book.canFree)throw Error("Scelte gratuite del libro esaurite. Registra prima la copia dell’incantesimo.");
 const association=chosen?{classe_incantatrice:chosen.id,livello_incantesimo:level,...(book?{origine_libro:book.already?book.origin:"livello"}:{})}:{};
 const existing=attrs.incantesimi;
 if(existing!=null&&!Array.isArray(existing)&&typeof existing!=="string")throw Error("Modifica il grimorio della scheda prima di aggiungere la carta.");
 const list=asSpells(existing);
 const match=k=>typeof k==="object"&&k&&(!chosen||k.classe_incantatrice===chosen.id||!alreadyKnown&&!k.classe_incantatrice)&&spellRecordMatches(k,card,options.catalog);
 return {...recordAutomaticIllusionBonus(attrs,card,options),incantesimi:list.some(match)?list.map(k=>match(k)?{...k,preparato:true,prepared:true,...association}:k):[...list,{nome:card.name,...association,...(card.referenceOnly&&card.reference_ids?.[0]?{reference_id:card.reference_ids[0]}:{card_id:card.id})}]};
}
// Existing multiclass sheets may have spell names but no class attribution.
export function legacySpellClassChoices(attrs,card,options={}){
 if(!card||!knownSpell(attrs,card,options)||racialMagicPlan(attrs,card,options)?.cantrip&&!knownSpell(attrs,card,{...options,ignoreRacialMagic:true})||illusionBonusCantrip(attrs,card,options)||celestialGrantedCantrip(attrs,card,options)||clericGrantedCantrip(attrs,card,options)||styleCantripKnown(attrs,card,options).length||!spellLearningEnabled(attrs,options)||gameClassContexts(attrs,options.sourceRefs).length<2)return [];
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
 if(!card||!knownSpell(attrs,card,options)||!spellLearningEnabled(attrs,options)||gameClassContexts(attrs,options.sourceRefs).length<2&&!racialMagicPlan(attrs,card,options)?.cantrip)return [];
 const level=cardSpellLevel(card);
 const all=[...asSpells(attrs.incantesimi),...asSpells(attrs.incantesimi_preparati),...asSpells(attrs.trucchetti)].filter(k=>spellRecordActive(k)&&spellRecordMatches(k,card,options.catalog));
 const existing=new Set(all.filter(r=>typeof r==="object"&&r.classe_incantatrice).map(r=>r.classe_incantatrice));
 if(illusionBonusCantrip(attrs,card,options))existing.add("wizard");
 if(celestialGrantedCantrip(attrs,card,options)||isChainFamiliar(attrs,card,options))existing.add("warlock");
 if(clericGrantedCantrip(attrs,card,options))existing.add("cleric");
 for(const c of styleCantripKnown(attrs,card,options))existing.add(c);
 const candidates=spellClassCandidates(attrs,card,level,{...options,learning:true}).filter(c=>c.maxKnownLevel>=level);
 const grants=subclassSpellAccess(attrs,card,level,options).filter(r=>r.mode==="prepared");
 for(const c of candidates)if(grants.some(r=>cleanRule(r.parent)===cleanRule(c.name)&&cleanRule(r.subclass)===cleanRule(c.sub)))existing.add(c.id);
 // A legacy name shared by classes must be attributed before creating another entry.
 if(!existing.size&&all.length){if(candidates.length!==1)return [];existing.add(candidates[0].id);}
 if(!existing.size&&!racialMagicPlan(attrs,card,options)?.cantrip)return [];
 return spellLearningChoices(attrs,card,level,options).filter(c=>!existing.has(c.id)&&!c.reason);
}
export function assignKnownSpellClass(attrs,card,classId,options={}){
 const choice=legacySpellClassChoices(attrs,card,options).find(c=>c.id===classId);
 if(!choice)throw Error("La classe non corrisponde a un incantesimo conosciuto.");
 if(choice.reason)throw Error(choice.reason);
 const list=asSpells(attrs.incantesimi);
 const matches=k=>spellRecordMatches(k,card,options.catalog)&&(typeof k!=="object"||!k.classe_incantatrice);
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
  if(!row||!validText(row.id,160)||!row.id||ids.has(row.id)||!["spell","condition","feature"].includes(row.kind)||row.kind==="feature"&&!validAlchemyEffect(row)&&!validGravityEffect(row)&&!validOptionalRangerEffect(row)&&!validEmptyBodyEffect(row)
   ||!validText(row.name,160)||!row.name.trim()||typeof row.concentration!=="boolean"
   ||(row.metamagic_save!==undefined&&(row.kind!=="spell"||!row.metamagic_save||row.metamagic_save.spell!==row.name||!validMetamagicSave(row.metamagic_save)))
   ||!validText(row.note,300)||!validText(row.duration_label,160)
   ||(row.source_card_id!==undefined&&!validText(row.source_card_id,160))
   ||!["manual","rounds"].includes(row.mode)
   ||(row.mode==="manual"?row.remaining_rounds!==null:(!Number.isInteger(row.remaining_rounds)||row.remaining_rounds<1||row.remaining_rounds>(row.kind==="spell"?MAX_SPELL_ROUNDS:999)))
   ||(row.illusion_defense!==undefined&&!validIllusionDefenseEffect(row))||(row.persistent_melee!==undefined&&!validPersistentMeleeEffect(row))||(row.absorb_elements!==undefined&&!validAbsorbElementsEffect(row))||(row.shield_spell!==undefined&&!validShieldSpellEffect(row))||(row.companion_shared!==undefined&&!validSharedCompanionSpell(row))||(row.fey_summon!==undefined&&!validFeySummon(row))||(row.death_ward!==undefined&&!validWardProvenance(row))||(row.support_die!==undefined&&!validSupportDieEffect(row))||(row.alter_self!==undefined&&!validAlterSelfEffect(row))||(row.travel_spell!==undefined&&!validTravelSpellEffect(row))||(row.vitality_aura!==undefined&&!validVitalityAura(row))||(row.periodic_spell!==undefined&&!validPeriodicProvenance(row))||(row.split_enchantment!==undefined&&!validSplitEffect(row))||(row.alter_memory!==undefined&&!validMemoryEffect(row))||(row.conjuration_verified!==undefined&&!validConjurationEffect(row))||(row.illusion_verified!==undefined&&!validIllusionEffect(row))||(row.fathomlessEvard!==undefined&&(row.fathomlessEvard!==true||row.kind!=="spell"||!row.concentration||!/tentacoli neri di evard|evard.*black tentacles/i.test(row.name)))||(row.wildSurgePolymorph!==undefined&&(row.wildSurgePolymorph!==true||row.kind!=="spell"||row.name!=="Metamorfosi"||row.concentration||row.mode!=="rounds"||row.remaining_rounds>600))||(row.invocation_curse_target!==undefined&&(row.kind!=="spell"||typeof row.invocation_curse_target!=="string"||!row.invocation_curse_target.trim()||row.invocation_curse_target.length>100||!["sortilegio","scagliare maledizione"].includes(cleanRule(row.name))))||(row.invocation_grant!==undefined&&(row.kind!=="spell"||typeof row.invocation_grant!=="string"||!/^[-a-z]{3,48}$/.test(row.invocation_grant)))||(row.arcane_survey!==undefined&&!validSurveyEffect(row))||(row.visual_illusion!==undefined&&!validVisualIllusion(row))||(row.freedom_movement!==undefined&&!validFreedomEffect(row))||(row.hold_monster!==undefined&&!validHoldMonsterEffect(row))||(row.confusion!==undefined&&!validConfusionEffect(row))||(row.compulsion!==undefined&&!validCompulsionEffect(row))||(row.shroud!==undefined&&!validShroudEffect(row))||(row.bane!==undefined&&!validBaneEffect(row))||(row.sign_curse!==undefined&&!validSignCurse(row))||(row.slow!==undefined&&!validSlowEffect(row))||(row.sculptor!==undefined&&!validSculptorEffect(row))||(row.levitation!==undefined&&!validLevitation(row))||(row.condition_origin!==undefined&&(row.kind!=="condition"||!freedomConditionRelevant(row.name)||!["magic","nonmagical","unknown"].includes(row.condition_origin)))||(row.movement_reduction!==undefined&&!validSpeedReduction(row))||(row.speech_dialogue!==undefined&&!validSpeechEffect(row))||(row.kind==="condition"&&row.concentration))throw Error("Effetti salvati non riconosciuti: non saranno modificati.");
  ids.add(row.id);
  if(row.concentration&&++concentrations>1)throw Error("Più concentrazioni salvate: controlla gli effetti.");
 }
 return rows;
}
// Resolve only the saved first save of a still-active spell. No new action,
// spell slot or sorcery point is spent, and other targets are unaffected.
export function resolvePendingMetamagicSave(attrs,id,input={}){
 const rows=activeEffects(attrs),row=rows.find(r=>r.id===id);
 if(!row?.metamagic_save?.pending)throw Error("Il primo tiro salvezza non è in attesa.");
 const event=resolveHeightenedSave(row.metamagic_save,input);
 const updated=rows.map(r=>r.id===id?{...r,metamagic_save:event,note:r.note.replace(metamagicSaveLabel(row.metamagic_save),metamagicSaveLabel(event)).slice(0,300)}:r);activeEffects({effetti_attivi:updated});
 return {effetti_attivi:updated,turno_gioco:{...turnState(attrs),lastMetamagicSave:event}};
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
 const matches=[...(catalog.baseSpells||[]),...(catalog.subclassSpells||[]),...(catalog.strixhavenFeatSpells||[])].filter(r=>normalize(r.name)===normalize(card.name)&&cardSpellLevel(r)===level);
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
 const mascot=strixhavenRitualGrant(attrs,reference,options);if(mascot)eligible.push(mascot);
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
export function elapsedActivityPatch(attrs,rounds,{casting=false,dynamic}={}){
 if(confusionSelfPending(attrs))throw Error("Confusione: completa il turno effettivo prima di avanzare il tempo.");
 if(wildBarbSpiritPending(attrs))throw Error("Risolvi lo spirito esplosivo prima di avanzare il tempo.");
 if(monkSurfacePending(attrs))throw Error("Movimento senza Armatura: registra un appoggio, il nuoto o la caduta prima di avanzare il tempo.");
 if(dragonFallPending(attrs))throw Error("Ali Spiegate: registra l’appoggio oppure risolvi la caduta prima di avanzare il turno.");
 if(totemFlightPending(attrs))throw Error("Risolvi la posizione del volo totemico prima di far trascorrere il tempo.");
 const current=turnState(attrs),next=current.round+rounds;
 if(!Number.isSafeInteger(rounds)||rounds<1||!Number.isSafeInteger(next)||next>999999)throw Error("Tempo trascorso oltre il limite del registro.");
 const rows=activeEffects(attrs),effects=rows.flatMap(r=>casting&&r.concentration?[]:r.mode==="manual"?[r]:r.remaining_rounds>rounds?[{...r,remaining_rounds:r.remaining_rounds-rounds}]:[]).map(r=>elapseAlchemyClock(elapseMemoryClock(r,rounds),rounds));
 const patch={...advanceTurn(attrs),...ageGoodberries(attrs,rounds),...elapsePactBlade(attrs,rounds),...elapseInvocationFeatures(attrs,rounds),...elapseDeadSpeech(attrs,rounds),...elapseBardInspiration(attrs,rounds),...elapseWhispers(attrs,rounds),...elapseOpenHand(attrs,rounds),...elapseKensei(attrs,rounds),...elapseEloquence(attrs,rounds),...elapseGlamour(attrs,rounds),...elapseCreation(attrs,rounds),...elapseArchfey(attrs,rounds),...elapseAncestral(attrs,rounds),...elapseStorm(attrs,rounds),...elapseBeast(attrs,rounds),...elapseBerserker(attrs,rounds),...elapseChef(attrs,rounds),...elapseOath(attrs,rounds),...elapseCavalier(attrs,rounds),...elapsePsiWarrior(attrs,rounds),...elapseRunes(attrs,rounds),...elapseAlchemist(attrs,rounds),...elapseCannons(attrs,rounds),...elapseSmith(attrs,rounds),...elapseArmorer(attrs,rounds),...elapseGenie(attrs,rounds),...elapseFathomless(attrs,rounds),...elapseUndead(attrs,rounds),...elapseUndying(attrs,rounds),...elapseDragon(attrs,rounds),...elapseStormSorcery(attrs,rounds),...elapseShadowSorcery(attrs,rounds),...elapseTashaSorcery(attrs,rounds),...elapseSpores(attrs,rounds),...elapseTashaRanger(attrs,rounds),...elapseRangerCompanion(attrs,rounds),...elapseWildfire(attrs,rounds),...elapseWildCompanion(attrs,rounds),...elapseArcher(attrs,rounds),...elapseEldritch(attrs,rounds),...elapseNatureLight(attrs,rounds),...elapseGrave(attrs,rounds),...elapseKnowledge(attrs,rounds),...elapseTrickeryCleric(attrs,rounds),...elapseOrder(attrs,rounds),...elapsePeace(attrs,rounds),...elapseTwilight(attrs,rounds),...elapseSoulknife(attrs,rounds),...elapsePhantom(attrs,rounds),...elapseTrickster(attrs,rounds),...elapseInquisitive(attrs,rounds),...elapseRedemption(attrs,rounds),...elapseConquest(attrs,rounds),...elapseLand(attrs,rounds),...elapseThralls(attrs,rounds),...elapseEnchantment(attrs,next),...elapseConjuration(attrs,rounds),...elapseDurableSummons(attrs,rounds),...elapseIllusion(attrs,rounds),effetti_attivi:effects,...(casting||rows.some(r=>r.concentration)&&!effects.some(r=>r.concentration)?{prove_concentrazione:[]}: {})};
 patch.turno_gioco.round=next;
 if(patch.turno_gioco.arcaneDeflectionUntil<next)delete patch.turno_gioco.arcaneDeflectionUntil;
 if(patch.turno_gioco.monkStuns){const remaining=patch.turno_gioco.monkStuns.filter(t=>t.expiresRound>=next);if(remaining.length)patch.turno_gioco.monkStuns=remaining;else delete patch.turno_gioco.monkStuns;}
 if(patch.turno_gioco.panacheTargets){const remaining=patch.turno_gioco.panacheTargets.filter(t=>t.expiresRound>next);if(remaining.length)patch.turno_gioco.panacheTargets=remaining;else delete patch.turno_gioco.panacheTargets;}
 const state=classRoundPatch(attrs).privilegi_classe_gioco;
 if(state)patch.privilegi_classe_gioco={...state,active:Object.fromEntries(Object.entries(state.active).filter(([,r])=>r.rounds>=rounds).map(([k,r])=>[k,{...r,rounds:r.rounds-rounds+1}]))};
 Object.assign(patch,elapseWildBarb(attrs,rounds));
 if(attrs.privilegi_classe_gioco?.active?.rage&&!patch.privilegi_classe_gioco?.active?.rage)Object.assign(patch,frenzyEnding(attrs),endWildBarbRage({...attrs,...patch}));
 const starry=readStarryState(attrs);if(starry)patch.trasformazione_attiva=starry.remaining_rounds>rounds?{...starry,remaining_rounds:starry.remaining_rounds-rounds}:null;
 Object.assign(patch,poisonerElapsed(attrs,rounds),cartomancerElapsed(attrs,rounds),planarElapsed(attrs,rounds),giantSuccessorElapsed(attrs,rounds),expireGiantStrike(attrs,rounds),elapseDragonbornFear(attrs,rounds),elapseTurnUndead(attrs,rounds),elapseCrown(attrs,rounds),elapseOathbreaker(attrs,rounds),elapseArcana(attrs,rounds),elapseLongDeath(attrs,rounds),elapseChronurgy(attrs,rounds),elapseEcho(attrs,rounds),wildSurgeTick({...attrs,...patch},rounds));
 Object.assign(patch,elapseInfusionDeath({...attrs,...patch},rounds));
 return markInfusionDeathTransition(attrs,reconcileVigorTempPatch(attrs,{...patch,...syncEchoAvatar({...attrs,...patch}),...levitationLandingPatch(attrs,patch)}),[],dynamic);
}
// A verified feature grants an actual finite no-slot cast, unlike the
// legacy manual record action for characters without an automated ruleset.
export function grantedFreeSpell(attrs,card,options={}){
 if(options.freeFeature==="aberrant-mark"){const p=aberrantSpellPlan(attrs,card,options);return p?.feature?.id===options.freeFeature?{...p,mentalFeat:true}:null;}
 if(options.freeFeature==="strixhaven-initiate"){const p=strixhavenSpellPlan(attrs,card,options);return p?.feature?.id===options.freeFeature?{...p,mentalFeat:true}:null;}
 if(/^(high-sorcery-|divinely-favored-)/.test(String(options.freeFeature??""))){const p=highSorcerySpellPlan(attrs,card,options);return p?.feature?.id===options.freeFeature?{...p,mentalFeat:true}:null;}
 if(String(options.freeFeature??"").startsWith("planar-")){const p=planarSpellPlan(attrs,card,options);return p?.feature?.id===options.freeFeature?{...p,mentalFeat:true}:null;}
 if(String(options.freeFeature??"").startsWith("rune-carver-")){const p=runeCarverSpellPlan(attrs,card,options);return p?.feature.id===options.freeFeature?{...p,mentalFeat:true}:null;}
 if(options.freeFeature==="artificer-initiate"){const p=artificerInitiatePlan(attrs,card,options);return p&&!p.cantrip?{...p,mentalFeat:true}:null;}
 if(moonAlterSelfKnown(attrs,card,options)&&(!options.freeFeature||options.freeFeature==="moon-alter-self")){const feature=classFeatures(attrs,options.sourceRefs).find(f=>f.id==="moon-alter-self");if(feature)return {feature,...featurePool(attrs,feature),moonAlterSelf:true};}
 const primal=rangerPrimalGrant(attrs,card,options);if(primal&&(!options.freeFeature||options.freeFeature===primal.feature.id))return primal;
 const svirf=svirfPlan(attrs,card,options);if(svirf&&(!options.freeFeature||options.freeFeature===svirf.feature.id))return svirf;
 const racial=!options.ignoreRacialMagic?racialMagicPlan(attrs,card,options):null;if(racial&&!racial.cantrip&&(!options.freeFeature||options.freeFeature===racial.feature.id))return racial;
 if(options.freeFeature==="scribe-scroll"||options.scribeScrollCast===true){const scroll=scribesScrollCastPlan(attrs,card,options);if(scroll)return scroll;if(options.freeFeature==="scribe-scroll")return null;}
 const lunar=lunarFreeGrant(attrs,card,options);if(lunar&&(!options.freeFeature||options.freeFeature===lunar.feature.id))return lunar;
 const astral=emptyBodyProjectionPlan(attrs,card,options);if(astral&&(!options.freeFeature||options.freeFeature==="ki"))return astral;
 const elemental=elementalSpellPlan(attrs,card,options);if(elemental&&(options.freeFeature==="ki"||!options.freeFeature))return {...elemental,elemental:true};
 const psionic=psionicGrant(attrs,card,options);if(psionic&&options.freeFeature==="sorcery")return psionic;
 const art=artificerInitiatePlan(attrs,card,options);if(art&&!art.cantrip&&options.freeFeature===art.feature?.id)return {...art,mentalFeat:true};
 const mental=mentalFeatSpellPlan(attrs,card,options),initiate=magicInitiatePlan(attrs,card,options);if(initiate&&!initiate.cantrip&&options.freeFeature===initiate.feature?.id)return {...initiate,mentalFeat:true};if(mental&&!mental.cantrip&&(mental.available>0||!initiate?.available||options.freeFeature===mental.feature?.id))return {...mental,mentalFeat:true};if(initiate&&!initiate.cantrip)return {...initiate,mentalFeat:true};
 if(art&&!art.cantrip)return {...art,mentalFeat:true};
 const rune=runeCarverSpellPlan(attrs,card,options);if(rune)return {...rune,mentalFeat:true};
 const planar=planarSpellPlan(attrs,card,options);if(planar&&!planar.cantrip)return {...planar,mentalFeat:true};
 const dragon=highSorcerySpellPlan(attrs,card,options);if(dragon&&!dragon.cantrip)return {...dragon,mentalFeat:true};
 const strix=strixhavenSpellPlan(attrs,card,options);if(strix&&!strix.cantrip)return {...strix,mentalFeat:true};
 const mark=aberrantSpellPlan(attrs,card,options);if(mark&&!mark.cantrip)return {...mark,mentalFeat:true};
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
 if(grant?.racialMagic){try{racialMagicCastPlan(attrs,card,options);}catch(e){return e.message;}}
 if(grant?.svirf){try{svirfCastPlan(attrs,card,{...options,id:options.id??"preview"});}catch(e){return e.message;}}
 if(grant?.scribeScroll){try{spendScribesScroll(attrs,card,options);}catch(e){return e.message;}}
 if(grant?.psionic){const issue=psionicCastBlock(attrs,card,options);if(issue)return issue;}
 if(grant?.alchemical&&!grant.tools)return "Reagenti Ristorativi e Padronanza Chimica richiedono gli strumenti da alchimista nell’inventario.";
 if(grant?.emptyBodyAstral&&(options.astralProjectionOthers===true||options.ritual===true))return "Corpo Vuoto: Proiezione Astrale soltanto su di te, senza componenti materiali.";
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
 const verified=options.catalog?.edition==="2014"&&["melee","ranged"].includes(mechanics?.attributes?.attacco_incantesimo)&&[...(options.catalog.baseSpells||[]),...(options.catalog.subclassSpells||[]),...(options.catalog.spiritSessionSpells||[]),...(options.catalog.planarFeatSpells||[]),...(options.catalog.dragonlanceFeatSpells||[]),...(options.catalog.strixhavenFeatSpells||[]),...(options.catalog.runeCarverSpells||[])].some(r=>key(r.name)===key(card.name)&&cardSpellLevel(r)===level&&r.attributes?.attacco_incantesimo===mechanics.attributes.attacco_incantesimo&&r.attributes?.tempo_lancio&&r.attributes?.durata);
 const profile=spellDamagePlan(attrs,mechanics,slotLevel);
 if(!verified||profile?.mode!=="attack"||profile.perCount!==1||spellDefaults(mechanics).mode!=="instant"&&!["arma spirituale","spiritual weapon","tocco del vampiro","vampiric touch"].includes(key(card.name)))return null;
 const casters=spellClassCandidates(attrs,mechanics,level,options).filter(c=>c.maxKnownLevel>=level&&c.attack!==null);
 return casters.length?{casters,profile,mechanics}:null;
}
export function swarmSpellHitPlan(attrs,card,slotLevel,options={}){
 if(!swarmRanger(attrs,options.sourceRefs)||options.reactionOutside===true&&warCasterTime(spellCastingTime(verifiedSpellMechanics(card,options.catalog)),options).kind==="reaction")return null;
 return singleVerifiedSpellAttackPlan(attrs,card,slotLevel,options);
}
function swarmSpellEvent(attrs,card,slotLevel,options={}){
 if(!options.swarmSpell?.swarm)return null;
 if(!swarmSpellHitPlan(attrs,card,slotLevel,options)||!["hit","critical"].includes(options.damageOutcome))throw Error("Sciame Riunito richiede un colpo reale con incantesimo nel tuo turno.");
 return rangerAttackRider(attrs,{...options.swarmSpell,weapon:null,outcome:options.damageOutcome,creature:true,external:false},options.sourceRefs);
}
export function spellAttackAugmentPlan(attrs,card,slotLevel,options={}){
 const warCaster=options.warCaster??null;
 const strokeLuck=Boolean(strokeLuckFeature(attrs,options.sourceRefs));
 const cosmicOmen=cosmicOmenAttackPending(attrs,options.sourceRefs)?.modifier??0;
 const wildBarbBoost=wildBarbBolsterActive(attrs,options.sourceRefs),peace=peaceSelfActive(attrs,options.sourceRefs),guided=guidedStrikeAvailable(attrs,options.sourceRefs),tides=tidesAvailable(attrs,options.sourceRefs),clock=tashaSorceryInfo(attrs,options.sourceRefs),balance=clock?.kind==="clockwork"&&clock.state.balanceUsed<clock.proficiency,trance=tranceActive(attrs,options.sourceRefs);
 const blind=hasFightingStyle(attrs,"blind-fighting",options.sourceRefs),feral=feralSenses(attrs,options.sourceRefs),foeSlayer=foeSlayerInfo(attrs,options.sourceRefs)?.canUse===true;
 const aim=monkOption(attrs,"aim",options.sourceRefs)&&(monkOptionalInfo(attrs,options.sourceRefs)?.pool?.available??0)>0,foe=rangerOption(attrs,"foe",options.sourceRefs),invisible=selfShrouded(attrs)||giantCloudInvisible(attrs,options.sourceRefs)||fadeAwayInvisible(attrs,options.sourceRefs)||oneShadowsActive(attrs,options.sourceRefs)||spiritGhostActive(attrs,options.sourceRefs)||lunarInvisible(attrs,options.sourceRefs)||natureVeilActive(attrs,options.sourceRefs)||emptyBodyActive(attrs,options.sourceRefs),bulwark=mortalBulwark(attrs,options.sourceRefs);
 const sniper=spellAttackCoverInfo(attrs,invocationRangeCard(attrs,verifiedSpellMechanics(card,options.catalog),options.sourceRefs),options);
 const steady=steadyAimPending(attrs,warCasterTime(spellCastingTime(verifiedSpellMechanics(card,options.catalog)),options).kind==="reaction"&&options.reactionOutside===true,options.sourceRefs),stunned=Boolean(turnState(attrs).monkStuns?.length),held=heldMonsterNames(attrs),exhausted=exhaustionAttackDisadvantage(attrs,options.sourceRefs);
 const senses=devilSightKnown(attrs,options.sourceRefs)||ghostGazeActive(attrs,options.sourceRefs)||borrowedSensesActive(attrs,options.sourceRefs)||ownSenseBlocked(attrs,"sight",options.sourceRefs);
 const planarChaos=planarKnown(attrs,"planar-chaotic",options.sourceRefs),sorceryBalance=highSorceryBalanceAvailable(attrs,options.sourceRefs),gunner=(gunnerKnown(attrs,options.sourceRefs)||hasAdvanceFeat(attrs,"crossbow-expert"))&&verifiedSpellMechanics(card,options.catalog)?.attributes?.attacco_incantesimo==="ranged";
 if(!warCaster&&!slowExternalTargets(attrs).length&&!selfBaned(attrs)&&!wildBarbBoost&&!peace&&!guided&&!tides&&!balance&&!trance&&!invisible&&!bulwark&&!sniper&&!steady&&!foe&&!aim&&!feral&&!foeSlayer&&!blind&&!stunned&&!held.length&&!exhausted&&!planarChaos&&!sorceryBalance&&!gunner&&!senses&&!strokeLuck&&!cosmicOmen)return null;
 const plan=singleVerifiedSpellAttackPlan(attrs,card,slotLevel,options);
 return plan?{...plan,warCaster,slowTargets:slowExternalTargets(attrs),bane:selfBaned(attrs),strokeLuck,cosmicOmen,wildBarbBoost,peace,guided,tides,balance,trance,invisible,bulwark,sniper,steady,foe,aim,feral,foeSlayer,blind,stunned,held,exhausted,planarChaos,sorceryBalance,gunner,closeRangeFeat:gunnerKnown(attrs,options.sourceRefs)?"Pistolero":hasAdvanceFeat(attrs,"crossbow-expert")?"Esperto di Balestre":null,senses,ranged:plan.mechanics.attributes?.attacco_incantesimo==="ranged"}:null;
}
export function spellAttackAugment(attrs,card,slotLevel,options={}){
 const v=options.spellAugment;if(!v)return null;
 const plan=spellAttackAugmentPlan(attrs,card,slotLevel,options),caster=plan?.casters.find(c=>c.id===v.caster)??(plan?.casters.length===1&&!v.caster?plan.casters[0]:null),first=gameNumber(v.natural,20),ac=gameNumber(v.ac,99),target=String(v.target??"").trim();
 const extra=String(v.extra??"").trim()===""?0:Number(v.extra);
 if(v.targetCreature!==undefined&&typeof v.targetCreature!=="boolean"||!caster||!first||!ac||!target||target.length>100||!Number.isInteger(extra)||extra<-20||extra>30||!v.peace&&!v.guided&&!v.tides&&!v.balance&&!plan.wildBarbBoost&&!plan.trance&&!plan.invisible&&!plan.bulwark&&!plan.sniper&&!plan.steady&&!plan.foe&&!plan.aim&&!plan.feral&&!plan.foeSlayer&&!plan.blind&&!plan.stunned&&!plan.held.length&&!plan.exhausted&&!plan.planarChaos&&!v.sorceryBalance&&!plan.gunner&&!plan.senses&&!plan.strokeLuck&&!plan.cosmicOmen&&!plan.bane&&!plan.warCaster&&!plan.slowTargets.length||v.strokeLuck&&!plan.strokeLuck||v.sorceryBalance&&!plan.sorceryBalance||v.foeSlayer&&!plan.foeSlayer||v.peace&&!plan.peace||v.guided&&!plan.guided||v.tides&&!plan.tides||v.balance&&!plan.balance||options.assassinSpell||options.portentSpell||options.luckySpell||options.favoredSpell||options.duelistSpell||options.entropicSpell||options.deathReaper||options.hexNatural||options.seeking||["seeking","twinned"].includes(options.metamagic))throw Error("Registra un attacco con incantesimo verificato, classe, bersaglio, CA e d20 effettivo, senza combinare altri ritiri.");
 if(v.adjacentThreat!==undefined&&(typeof v.adjacentThreat!=="boolean"||v.adjacentThreat&&!plan.ranged))throw Error("La vicinanza del nemico riguarda un attacco a distanza.");
 if(v.unseenTarget===true&&v.blindCover===true)throw Error("Il bersaglio è dietro copertura totale.");
 if(plan.warCaster&&(cleanRule(plan.warCaster.target)!==cleanRule(target)||v.targetCreature===false))throw Error("Il tiro deve colpire la creatura che provoca la reazione.");
 const opportunityAdjacent=Boolean(plan.warCaster&&plan.ranged&&String(plan.warCaster.distance??"").trim()!==""&&Number(plan.warCaster.distance)<=1.5&&plan.warCaster.targetSeesYou===true&&plan.warCaster.targetIncapacitated===false),adjacentThreat=v.adjacentThreat||opportunityAdjacent;
 const targetAC=sniperTargetAC(plan.sniper,v,ac)-(slowedTarget(attrs,target)?2:0);
 const outside=warCasterTime(spellCastingTime(plan.mechanics),options).kind==="reaction"&&options.reactionOutside===true;
 let patch={},bonus=wildBarbBolsterDie(attrs,"attack",v.wildBarbDie,options.sourceRefs)+plan.cosmicOmen+banePenalty(attrs,"attack",v.baneDie),natural=first;
 const external=v.mode??"normal";if(!["normal","advantage","disadvantage"].includes(external))throw Error("Modalità del tiro non valida.");
 const stunned=v.targetCreature!==false&&monkStunAdvantage(attrs,target);
 const held=v.targetCreature!==false&&Boolean(heldMonster(attrs,target));if(held&&(String(v.heldDistance??"").trim()===""||!Number.isFinite(Number(v.heldDistance))||Number(v.heldDistance)<0||Number(v.heldDistance)>1000))throw Error("Indica la distanza effettiva dalla creatura paralizzata.");
 const advantage=Boolean(planarFlareEffects(attrs,options.sourceRefs).attackAdvantage||stunned||held||plan.steady||v.tides||plan.invisible&&v.seesInvisible!==true||plan.bulwark&&bulwarkKinds.includes(v.targetKind))||external==="advantage",disadvantage=plan.exhausted||external==="disadvantage"||Boolean(plan.ranged&&adjacentThreat&&!plan.gunner)||unseenTargetDisadvantage(attrs,{unseenTarget:v.unseenTarget,targetCreature:v.targetCreature,blindDistance:v.blindDistance,blindHidden:v.blindHidden,blindCover:v.blindCover,cover:v.cover,darknessOnly:v.darknessOnly,darknessNonmagical:v.darknessNonmagical,darknessDistance:v.darknessDistance,borrowedSight:v.borrowedSight},options.sourceRefs);
 let mode=advantage&&disadvantage?"normal":advantage?"advantage":disadvantage?"disadvantage":"normal";
 if(v.balance){if(warCasterTime(spellCastingTime(plan.mechanics),options).kind==="reaction")throw Error("Non puoi spendere due reazioni.");Object.assign(patch,restoreBalance(attrs,{self:true,mode,beforeRoll:true},options.sourceRefs));mode="normal";}
 if(v.tides){Object.assign(patch,spendTides({...attrs,...patch},options.sourceRefs));}
 if(plan.wildBarbBoost||plan.steady||v.tides||v.balance||plan.trance||plan.invisible||plan.bulwark||plan.sniper||plan.foe||plan.aim||plan.feral||plan.foeSlayer||plan.blind||plan.stunned||held||plan.exhausted||plan.planarChaos||v.sorceryBalance||plan.gunner||adjacentThreat||plan.warCaster||plan.senses||plan.strokeLuck||plan.cosmicOmen||plan.bane||plan.slowTargets.length){const second=gameNumber(v.second,20);if(mode!=="normal"&&!second)throw Error("Inserisci entrambi i d20 effettivi.");natural=mode==="advantage"?Math.max(first,second):mode==="disadvantage"?Math.min(first,second):first;}
 natural=tranceDie(attrs,natural,options.sourceRefs);
 if(v.sorceryBalance){if(v.tides||v.balance||v.focusedAim||v.foeSlayer||v.peace||v.guided)throw Error("Equilibrio Magico: registra separatamente il tiro da altre correzioni.");const r=highSorceryBalance({...attrs,...patch},{kind:"attack",natural},options.sourceRefs);natural=r.natural;Object.assign(patch,r.patch);}
 if(v.peace){const r=peaceSelfRoll(attrs,{...v.peace,outside},"attack",options.sourceRefs);Object.assign(patch,r.patch);bonus+=r.bonus;}
 if(v.guided){Object.assign(patch,conquestGuidedStrike({...attrs,...patch},{actualRoll:true,beforeOutcome:v.beforeOutcome},options.sourceRefs));bonus+=10;}
 let total=natural+caster.attack+extra+bonus,outcome=natural===1?"miss":natural===20?"critical":total>=targetAC?"hit":"miss",focus=null;
 if(v.focusedAim){if(options.metamagic)throw Error("Registra Mira Focalizzata separatamente dalla Metamagia di questo lancio.");const working={...attrs,...patch};focus=focusedAimPlan(working,{points:v.focusedAim.points,natural,modifier:caster.attack+extra+bonus,ac:targetAC,initialOutcome:outcome},options.sourceRefs);const ki=classFeatures(working,options.sourceRefs).find(f=>f.id==="ki");Object.assign(patch,adjustClassPool(working,ki,focus.points));total=focus.after;bonus+=focus.bonus;outcome=focus.outcome;}
 let slayer=null;
 if(v.foeSlayer){
  if(v.focusedAim||v.peace||v.guided||v.tides||v.balance||options.metamagic)throw Error("Sterminatore di Nemici: registra questo lancio separatamente dalle altre modifiche del d20.");
  slayer=foeSlayerPlan(attrs,{...v.foeSlayer,target,ac:targetAC,external:0},{target,natural,modifier:caster.attack+extra+bonus,outcome,creature:v.targetCreature!==false,outside},options.sourceRefs);
  if(slayer.mode==="attack"){total=slayer.after;bonus+=slayer.bonus;outcome=slayer.outcome;}
 }
 let stroke=null;
 if(v.strokeLuck===true){if(v.cover==="full"||v.blindCover===true)throw Error("Il bersaglio è dietro copertura totale.");stroke=strokeLuckAttackPlan({...attrs,...patch},{outcome,withinRange:v.strokeLuckInRange},options.sourceRefs);Object.assign(patch,strokeLuckAttackPatch({...attrs,...patch},{outcome,withinRange:v.strokeLuckInRange},options.sourceRefs));outcome="hit";}
 if(held)outcome=heldMonsterCritical(attrs,target,Number(v.heldDistance),outcome);
 if(plan.cosmicOmen)Object.assign(patch,recordCosmicOmenAttack(attrs,total,options.sourceRefs));
 Object.assign(patch,planarTrigger(attrs,{...attrs,...patch},{kind:"attack",natural},options.sourceRefs));
 return {patch,event:{target,caster:caster.id,natural,ac:targetAC,total,bonus,outcome,...(slowedTarget(attrs,target)?{slowACPenalty:2}:{}),...(plan.bane?{baneDie:Number(v.baneDie)}:{}),...(plan.cosmicOmen?{omenModifier:plan.cosmicOmen}:{}),...(stroke?{strokeLuck:stroke.event}:{}),...(adjacentThreat?{adjacentThreat:true,gunnerIgnoredProximity:Boolean(plan.gunner),roll:mode}:{}),...(stunned?{monkStunnedTarget:target,roll:mode}:{}),...(held?{heldMonsterTarget:target,heldMonsterDistance:Number(v.heldDistance),roll:mode}:{}),...(plan.exhausted?{exhaustionDisadvantage:true,roll:mode}:{}),...(focus?{focusedAim:focus}:{}),...(slayer?{foeSlayer:slayer}:{}),...((plan.foe||plan.feral||plan.foeSlayer||plan.blind||plan.stunned)?{targetCreature:v.targetCreature!==false}:{})},outcome};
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
 const target=String(v.target??"").trim(),outside=warCasterTime(spellCastingTime(plan.mechanics),options).kind==="reaction"&&options.reactionOutside===true;
 if(!caster||!target||target.length>100||Boolean(v.outside)!==outside)throw Error("Indica classe, bersaglio e turno effettivo del lancio.");
 if(options.mobileSpellTarget&&normalize(options.mobileSpellTarget)!==normalize(target)||options.periodicCaster&&options.periodicCaster!==caster.id)throw Error("Classe e bersaglio devono corrispondere al lancio di Portento.");
 const replacement=spendPortent(attrs,{...v,self:true,kind:"attack"},options.sourceRefs),natural=replacement.value,total=natural+caster.attack+banePenalty(attrs,"attack",options.baneSpellDie);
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
 const external=v.externalMode??"normal",adv=facts.advantage||external==="advantage",dis=exhaustionAttackDisadvantage(attrs,options.sourceRefs)||external==="disadvantage",mode=adv&&dis?"normal":adv?"advantage":dis?"disadvantage":"normal";
 const first=gameNumber(v.roll,20),second=gameNumber(v.second,20);
 if(!first||mode!=="normal"&&!second)throw Error("Inserisci i d20 effettivi per Assassinare.");
 const natural=mode==="advantage"?Math.max(first,second):mode==="disadvantage"?Math.min(first,second):first,total=natural+caster.attack+banePenalty(attrs,"attack",options.baneSpellDie);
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
 const d=options.duelistSpell,disadvantage=d?.disadvantage===true||exhaustionAttackDisadvantage(attrs,options.sourceRefs);
 if(!d)throw Error("Registra il tiro mancato.");
 const result=masterDuelistAttack(attrs,{natural:d.original,modifier:caster.attack+banePenalty(attrs,"attack",options.baneSpellDie),dice:disadvantage?[d.first]:[d.first,d.second],disadvantage,ac:d.ac,initialOutcome:"miss",finalOutcome:d.outcome},options.sourceRefs);
 if(options.damageOutcome&&options.damageOutcome!==result.outcome||options.mobileSpellOutcome&&options.mobileSpellOutcome!==result.outcome)throw Error("L’esito dell’attacco deve coincidere con il nuovo tiro.");
 return {...result,name:String(card.name).slice(0,200),caster:caster.name};
}
export function luckySpellAttack(attrs,card,options={}){
 const caster=verifiedSpellAttackCaster(attrs,card,options,options.luckyClass,"Fortunato");
 if(options.metamagic==="seeking"||options.seeking===true)throw Error("Registra Fortunato e Incantesimo Mirato come tiri distinti.");
 const f=classFeatures(attrs,options.sourceRefs).find(r=>r.id==="lucky");
 if(!f||featurePool(attrs,f).available<1)throw Error("Punto fortuna non disponibile.");
 const natural=luckyDie({first:options.luckyOriginal,second:options.luckyOther,extra:options.luckyExtra,mode:exhaustionAttackMode(attrs,options.luckyMode??"normal",options.sourceRefs),choice:options.luckyChoice??"extra",opposingLuck:options.luckyOpposing===true});
 const total=natural+caster.attack+banePenalty(attrs,"attack",options.baneSpellDie),raw=String(options.luckyAC??"").trim(),ac=raw?gameNumber(raw,99):null;
 if(raw&&(!ac||ac<1))throw Error("CA bersaglio non valida.");
 const outcome=natural===1?"miss":natural===20?"critical":ac!==null?total>=ac?"hit":"miss":null;
 if(options.damageOutcome&&outcome&&options.damageOutcome!==outcome)throw Error("L’esito dei danni deve corrispondere al tiro per colpire scelto con Fortunato.");
 return {name:String(card.name).slice(0,200),caster:caster.name,natural,total,outcome,...(options.luckyOpposing===true?{opposingLuck:true}:{}),feature:f};
}
export function favoredSpellAttack(attrs,card,options={}){
 const caster=verifiedSpellAttackCaster(attrs,card,options,options.favoredClass,"Prescelto dagli Dèi");
 if(options.luckySpell||options.metamagic==="seeking"||options.seeking===true)throw Error("Registra separatamente i tiri modificati da Fortunato o Incantesimo Mirato.");
 const result=favoredGodsAttack(attrs,{natural:options.favoredNatural,modifier:caster.attack+banePenalty(attrs,"attack",options.baneSpellDie),dice:[options.favoredFirst,options.favoredSecond],ac:options.favoredAC,initialOutcome:options.favoredInitialOutcome,finalOutcome:options.favoredOutcome},options.sourceRefs);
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
function spiritGhostSpell(a,mechanics,options){
 const active=spiritGhostActive(a,options.sourceRefs),isAttack=["melee","ranged"].includes(mechanics?.attributes?.attacco_incantesimo);
 if(!active||!isAttack){if(options.spiritGhost)throw Error("Racconto del Fantasma non applicabile a questo incantesimo.");return null;}
 if(options.spiritGhostCreature===false)return null;
 const outcome=options.damageOutcome||options.spiritGhostOutcome;
 if(!["hit","critical","miss"].includes(outcome))throw Error("Racconto del Fantasma: registra l’esito effettivo dell’attacco di incantesimo.");
 if(outcome==="miss"){if(options.spiritGhost)throw Error("Un attacco mancato non termina il Fantasma.");return null;}
 if(options.spellAugment?.target&&normalize(options.spellAugment.target)!==normalize(options.spiritGhost?.name??options.spellAugment.target))throw Error("Il Fantasma si applica alla stessa creatura attaccata.");
 return spiritGhostHit(a,{name:options.spellAugment?.target,...options.spiritGhost,outcome,self:true},options.sourceRefs);
}
function spellMortalBanish(a,mechanics,options,damageResult){
 if(!options.spellBulwarkBanish)return {};
 const b=options.spellBulwarkBanish;
 if(!mortalBulwark(a,options.sourceRefs)||!["melee","ranged"].includes(mechanics?.attributes?.attacco_incantesimo)||!["hit","critical"].includes(damageResult?.outcome)||!damageResult?.total||options.spellAugment?.target&&normalize(options.spellAugment.target)!==normalize(b.name))throw Error("Baluardo dei Mortali: attacco di incantesimo riuscito con danni effettivi alla stessa creatura.");
 return mortalBanish(a,{...b,hit:true,damage:damageResult.total},options.sourceRefs,options.dynamic);
}
export function spellCastBlock(attrs,card=null,options={}){
 if(options.slowComplete===true){try{const p=restoreSlowCast(attrs,card,options);return spellCastBlock(p.virtual,card,p.options);}catch(e){return e.message;}}
 if(options.homunculusDelivery){try{homunculusDelivery(attrs,card,options);}catch(e){return e.message;}}
 if(options.wildCompanionDelivery){try{wildCompanionDelivery(attrs,card,options);}catch(e){return e.message;}}
 const hp=gameVitals(attrs);
 if(hp.current===0&&(hp.max>0||gameNumber(attrs.pf_attuali)===0)&&!rageBeyondDeathActive(attrs,options.sourceRefs)&&!samuraiConscious(attrs,options.sourceRefs))return "Il personaggio è a 0 PF.";
 const rows=activeEffects(attrs);
 if(rows.some(r=>r.kind==="condition"&&isIncapacitating(r.name)))return "Il personaggio è incapacitato.";
 const armorBlock=armorSpellBlock(attrs,options.dynamic,options.sourceRefs);if(armorBlock)return armorBlock;
 if(!card)return "";
 if(options.warCaster&&typeof options.warCaster.target==="string"&&options.warCaster.target.trim()&&(!Array.isArray(options.redemptionTargets)||!options.redemptionTargets.length))options={...options,redemptionTargets:[options.warCaster.target.trim()]};
 try{deadSpeechPlan(attrs,card,options);eyeStartPlan(attrs,card,options);holdMonsterPlan(attrs,card,options);confusionCastPlan(attrs,card,options);compulsionCastPlan(attrs,card,options);shroudCastPlan(attrs,card,options);baneCastPlan(attrs,card,options);signCursePlan(attrs,card,options);slowCastPlan(attrs,card,options);sculptorCastPlan(attrs,card,options);levitationStartPlan(attrs,card,options);invocationIllusionPlan(attrs,card,options);alterSelfCastPlan(attrs,card,options);resolvedPatronSpellVariant(attrs,card,cardSpellLevel(card),options);}catch(e){return e.message;}
 if(scribesLostSpell(attrs,card,options.sourceRefs))return "Comunione con il Testo: questo incantesimo è perduto fino ai riposi lunghi richiesti.";
 const classBlock=classSpellBlock(attrs);if(classBlock)return classBlock;
 if(cleanRule(card.name)==="guarigione di massa"&&massHealingPlan(attrs,card,9,options)){try{if(!options.massHealing)return "Ripartisci i 700 PF tra le creature della Guarigione di Massa.";resolveMassHealing(attrs,card,9,options);}catch(e){return e.message;}}
 try{const spare=undyingSpareEvent(attrs,card,options);if(spare?.roll!==undefined&&String(spare.roll).trim()!=="")defyDeath(attrs,{roll:spare.roll,trigger:"spare",successful:true},options.sourceRefs);trickerySpellOrigin(attrs,options.trickeryOrigin,options.sourceRefs);redemptionSpellTargets(attrs,options,options.sourceRefs);const ambush=magicalAmbush(attrs,card,cardSpellLevel(card),options);if(ambush?.damageSave)options={...options,damageOutcome:ambush.success?"success":"failure"};}catch(e){return e.message;}
 if(emptyBodyProjectionPlan(attrs,card,options)&&!options.specialCast&&!knownSpell(attrs,card,{...options,ignoreEmptyBody:true}))return "Corpo Vuoto: registra il lancio speciale di Proiezione Astrale, 8 Ki e solo su te stesso.";
 if((dreamWalkerPlan(attrs,card,options)||etherealStepPlan(attrs,card,options)||shadowArtsPlan(attrs,card,options)||sunArcPlan(attrs,card,options)||consultSpiritsPlan(attrs,card,options))&&!options.specialCast&&!knownSpell(attrs,card,{...options,ignoreDreamWalker:true})&&!options.ritual)return "Questo incantesimo è disponibile solo attraverso il privilegio di sottoclasse, finché non viene imparato normalmente.";
 const level=cardSpellLevel(card),ritual=options.ritual===true?ritualCastPlan(attrs,card,options):null;
 if(options.pactFocus===true){const focus=pactBladeFocusInfo(attrs,card,options);if(!focus?.available)return focus?.reason??"Focus del Patto non disponibile per queste componenti.";}
 if(options.scribesFocus===true){const f=scribesFocusInfo(attrs,card,options);if(!f?.available)return f?.reason??"Libro Risvegliato non disponibile come focus per questo lancio.";}
 try{feyCastAdjustment(attrs,card,options);shareCompanionSpell(attrs,card,options);}catch(e){return e.message;}
 if(moonAlterSelfKnown(attrs,card,options)&&!options.specialCast&&!options.invocation&&!knownSpell(attrs,card,{...options,ignoreMoonAlterSelf:true}))return "Mille Forme: lancia Alterare Se Stesso senza slot, oppure apprendi l’incantesimo con una classe idonea.";
 if(alchemicalFreeSpell(attrs,card,options)&&!options.specialCast&&!knownSpell(attrs,card,{...options,ignoreAlchemicalFree:true}))return "Questo incantesimo è disponibile solo tramite il privilegio Alchimista, finché non viene preparato normalmente.";
 const racial= racialMagicPlan(attrs,card,options),mental=mentalFeatSpellPlan(attrs,card,options)||magicInitiatePlan(attrs,card,options)||artificerInitiatePlan(attrs,card,options)||runeCarverSpellPlan(attrs,card,options)||planarSpellPlan(attrs,card,options)||highSorcerySpellPlan(attrs,card,options)||strixhavenSpellPlan(attrs,card,options)||aberrantSpellPlan(attrs,card,options)||cartomancerSpellPlan(attrs,card,options)||spellSniperPlan(attrs,card,options)|| (racial?.cantrip?racial:null);
 if(racial&&!racial.cantrip&&!options.specialCast&&!options.ritual&&!options.arcanum&&!options.invocation&&!knownSpell(attrs,card,{...options,ignoreRacialMagic:true}))return "Lancia tramite il talento razziale senza slot, oppure apprendi l’incantesimo con una classe.";
 if(mental&&!options.specialCast&&!options.ritual&&!options.arcanum&&!options.invocation){
  const sources=spellClassCandidates(attrs,card,level,{...options,mentalCastSource:""});
  if(["magic-initiate","aberrant-mark"].includes(mental.row.key)&&!mental.cantrip&&sources.length===0)return "Iniziato alla Magia: usa il lancio gratuito; con slot soltanto tramite la classe effettiva che può lanciare questo incantesimo.";
  if(options.mentalCastSource&&!sources.some(c=>c.id===options.mentalCastSource)||!options.mentalCastSource&&sources.length>1)return "Scegli la fonte effettiva del lancio: talento o classe che conosce l’incantesimo.";
 }

 if(arcaneDeflectionBlocked(attrs,level,options.sourceRefs))return "Deviazione Arcana: puoi lanciare soltanto trucchetti fino alla fine del prossimo turno.";
 if(options.ritual===true&&(!ritual||!ritual.casters.some(c=>c.id===(options.ritualClass??(ritual.casters.length===1?ritual.casters[0].id:"")))))return "Rituale non disponibile per questa classe o incantesimo.";
 if(ritual&&(options.arcanum||options.specialCast||options.invocation))return "I rituali non combinano utilizzi speciali.";
 let scribeRitual;try{scribeRitual=scribesQuickRitualPlan(attrs,ritual,options);scribesMindCastPlan(attrs,card,options);}catch(e){return e.message;}
 const mechanics=ritual?.reference??spellSniperRangeCard(attrs,invocationRangeCard(attrs,spiritGuidanceCard(attrs,verifiedSpellMechanics(card,options.catalog),options),options.sourceRefs),options);
 try{const absorb=absorbElementsCastPlan(attrs,card,options);const somatic=absorb?.focus?.held?null:somaticHandsPlan(attrs,card,options);if(somatic?.block)return somatic.block;shieldSpellPlan(attrs,card,options);}catch(e){return e.message;}
 try{monkStunnedSavePlan(attrs,mechanics,options);}catch(e){return e.message;}
 const rawTime=spellCastingTime(mechanics);let warCaster=null;
 try{if(options.warCaster){const choices=availableSpellSlots(attrs,level),slot=options.slot==null||options.slot==="auto"||options.slot===""?choices[0]:choices.find(r=>r.index===Number(options.slot));warCaster=warCasterReactionPlan(attrs,card,{...options,slotLevel:level===0?0:slot?.level??level},rawTime);}}catch(e){return e.message;}
 let rules=spellDefaults(mechanics),time=warCasterTime(rawTime,options);
 try{options=metamagicSaveDamageOptions(metamagicSaveEvent(attrs,card,level,options),mechanics,options);}catch(e){return e.message;}
 try{const omen=cosmicOmenSavingSpell(attrs,card,level,options);options=cosmicOmenSavingDamageOptions(omen,options);}catch(e){return e.message;}
 try{const ace=cartomancerCast(attrs,card,options);if(ace)time={...time,kind:"bonus"};else if(cartomancerAce(attrs,card,options)&&!knownSpell(attrs,card,{...options,ignoreCartomancerAce:true}))return "Lancia tramite Asso Nascosto come azione bonus, oppure apprendi normalmente questo incantesimo.";aberrantDie(attrs,card,options);}catch(e){return e.message;}
 const wild=wildSorceryInfo(attrs,options.sourceRefs),wildChoices=wildCasterChoices(attrs,card,options),wildPlan=wildSpellSurgePlan(attrs,card,warCaster?rawTime:time,{...options,mechanics});
 if(warCaster&&(wildPlan?.quick||wildPlan?.needsCaster))return "Impulso di Magia Selvaggia: verifica il tempo di lancio effettivo prima della reazione di Incantatore da Guerra.";
 if(wild?.state.awaiting||wild?.state.repeatDue)return "Risolvi l’impulso già determinato.";
 if(wildChoices.length>1&&!options.wildCaster&&(level>0||wildPlan?.needsCaster))return "Scegli la classe effettiva del lancio.";
 if(options.wildCaster&&(!wildChoices.some(c=>c.id===options.wildCaster)||[options.healClass,options.spellAugment?.caster,options.wildSurgeSave?.caster].filter(Boolean).some(id=>id!==options.wildCaster)))return "Classe effettiva del lancio non coerente.";
 if(wildSurgeActive(attrs,"mute",options.sourceRefs)){
  const components=mechanics?.attributes?.casting_components_verified;
  const subtle=options.metamagic==="subtle"&&knownMetamagic(attrs,options.sourceRefs).includes("subtle")&&reviewedSpellCandidates(card,options.catalog).length>0;
  if(!components||components.verbal&&!subtle&&!druidComponentPlan(attrs,card,options)?.verbalWaived)return "Impulso: non puoi parlare; questo lancio richiede componenti verbali o non verificate.";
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
 let invPlan=null;try{invPlan=invocationCastPlan(attrs,card,options);}catch(e){return e.message;}
 if(["armor","leap","vigor"].includes(invPlan?.invocation.key)){const clockError=personalInvocationClockError(invPlan,spellDefaults(mechanics),spellCastingTime(mechanics));if(clockError)return clockError;}
 const invocation=invPlan?.invocation??null;try{rules=signCurseClock(attrs,card,options,rules);}catch(e){return e.message;}
 const steadyAttack=steadyAimPending(attrs,time.kind==="reaction"&&options.reactionOutside===true,options.sourceRefs)&&(["melee","ranged"].includes(mechanics?.attributes?.attacco_incantesimo)||mechanics?.attributes?.danno_dadi_verificati?.mode==="attack");
 if(exhaustionAttackDisadvantage(attrs,options.sourceRefs)&&options.damageOutcome&&mechanics?.attributes?.danno_dadi_verificati?.mode==="attack"&&!options.spellAugment&&!options.eldritchBeams&&!options.scorchingRays&&!options.portentSpell&&!options.assassinSpell&&!options.luckySpell&&!options.favoredSpell&&!options.duelistSpell&&!options.entropicSpell&&!options.hexNatural&&!options.seeking&&options.metamagic!=="seeking"&&!options.splitEnchantment&&!options.deathReaper&&!options.moonFire)return "Indebolimento: registra il tiro per colpire effettivo con svantaggio (o il tiro sostituito) prima del calcolo dei danni.";
 if(selfBaned(attrs)&&(["melee","ranged"].includes(mechanics?.attributes?.attacco_incantesimo)||mechanics?.attributes?.danno_dadi_verificati?.mode==="attack")&&!options.eldritchBeams&&!options.scorchingRays&&!options.spellAugment&&!options.portentSpell&&!options.assassinSpell&&!options.luckySpell&&!options.favoredSpell&&!options.duelistSpell&&!options.entropicSpell&&!options.seeking&&options.metamagic!=="seeking")return "Anatema: registra ciascun tiro per colpire e il relativo d4 reale.";
 if(selfShrouded(attrs)&&(["melee","ranged"].includes(mechanics?.attributes?.attacco_incantesimo)||mechanics?.attributes?.danno_dadi_verificati?.mode==="attack")&&!options.eldritchBeams&&!options.scorchingRays&&!options.spellAugment&&!options.portentSpell&&!options.assassinSpell&&!options.luckySpell&&!options.favoredSpell&&!options.duelistSpell&&!options.entropicSpell&&!options.seeking)return "Sudario delle Ombre: registra il tiro per colpire effettivo prima che l’invisibilità termini.";
 const pendingOmenAttack=cosmicOmenAttackPending(attrs,options.sourceRefs)&&(["melee","ranged"].includes(mechanics?.attributes?.attacco_incantesimo)||mechanics?.attributes?.danno_dadi_verificati?.mode==="attack");
 if(pendingOmenAttack&&!options.spellAugment&&!options.eldritchBeams&&!options.scorchingRays)return "Presagio Cosmico: registra il tiro effettivo nella scheda prima di lanciare, oppure registra il tiro al tavolo nel pannello Presagio Cosmico per un attacco non automatizzato.";
 if(steadyAttack&&!options.spellAugment&&!options.eldritchBeams&&!options.scorchingRays&&!options.portentSpell)return "Mira Ferma: registra il tiro per colpire effettivo con vantaggio (o il tiro sostituito da Portento). Per gli attacchi non automatizzati registra il tiro al tavolo nel pannello Mira Ferma.";

 try{resolveEldritchBeams(attrs,mechanics,options);}catch(e){return e.message;}
 const freeBlock=freeCastBlock(attrs,card,options);if(freeBlock)return freeBlock;
 const multiBlock=invocation||ritual?null:multiclassSpellBlock(attrs,card,level,options);if(multiBlock)return multiBlock;
 if(!time.kind)return "Tempo di lancio non riconosciuto: correggi la carta.";
 if(warCaster&&!options.eldritchBeams&&!options.scorchingRays&&singleVerifiedSpellAttackPlan(attrs,card,level,options)&&!options.spellAugment&&!options.portentSpell&&!options.assassinSpell&&!options.luckySpell&&!options.favoredSpell&&!options.duelistSpell&&!options.entropicSpell)return "Incantatore da Guerra: registra il tiro effettivo per colpire la creatura che provoca la reazione.";
 const prolonged=Boolean(ritual&&(!scribeRitual||scribeRitual.rounds>1))||time.kind==="long";
 if(prolonged&&(gameRuleset(attrs,options.sourceRefs)!=="2014"||!options.completedLongCast||(!ritual&&castingTimeRounds(time)===null)))return "Lancio prolungato: registra il completamento soltanto dopo il tempo richiesto.";
 if(ritual&&prolonged)time={...time,kind:"long"};
 if(options.arcanum){const block=arcanumBlock(attrs,card,level,options.sourceRefs);if(block)return block;}
 try{const choices=availableSpellSlots(attrs,level),slot=options.slot==null||options.slot==="auto"||options.slot===""?choices[0]:choices.find(r=>r.index===Number(options.slot));const elemental=options.specialCast&&options.freeFeature==="ki"?elementalSpellPlan(attrs,card,options):null;const effectiveLevel=options.specialCast&&options.freeFeature==="scribe-scroll"?scribesScrollCastPlan(attrs,card,options)?.effectiveLevel:invPlan?invPlan.level:elemental?elemental.slotLevel:options.specialCast&&options.freeFeature==="ki"&&sunArcPlan(attrs,card,options)?sunArcPlan(attrs,card,options).slotLevel:ritual||options.slot==='free'||options.arcanum||options.invocation?level:slot?.level??level;if(options.scribesDamage&&!slot)throw Error("Libro Risvegliato: occorre uno slot disponibile.");resolveScorchingRays(attrs,mechanics,effectiveLevel,options);resolveMagicMissiles(attrs,card,effectiveLevel,options);resolveTwinnedHealing(attrs,card,effectiveLevel,options);resolveMassHealing(attrs,card,effectiveLevel,options);resolveTwinnedSaveDamage(attrs,card,effectiveLevel,options);distantHealingTarget(attrs,card,effectiveLevel,options);goodberryPlan(attrs,card,effectiveLevel,options);travelSpellCast(attrs,card,effectiveLevel,options);supportDieCast(attrs,card,mechanics,options);scribesDamagePlan(attrs,card,effectiveLevel,options);feySummonCast(attrs,card,effectiveLevel,options);wildfireBondEvent(attrs,card,effectiveLevel,options);expertDivinationRecovery(attrs,card,slot,options);rules=charmDurationOverride(card,effectiveLevel,options.catalog,rules);if(options.destructiveWrath&&(options.splitEnchantment||options.deathReaper))throw Error("Registra Ira Distruttiva con un singolo calcolo di danno verificato.");const wildSave=wildSurgeSave(attrs,card,{...options,mechanics});if(wildSave)options={...options,damageOutcome:wildSave.outcome};const hound=shadowHoundSave(attrs,card,options);if(hound)options={...options,damageOutcome:hound.outcome};if(planarKnown(attrs,"planar-chaotic",options.sourceRefs)&&singleVerifiedSpellAttackPlan(attrs,card,effectiveLevel,options)&&!options.spellAugment&&!options.portentSpell&&!options.assassinSpell&&!options.luckySpell&&!options.favoredSpell&&!options.duelistSpell&&!options.entropicSpell&&!options.eldritchBeams)throw Error("Compagno del Caos: registra il d20 effettivo dell’attacco con incantesimo.");const augment=spellAttackAugment(attrs,card,effectiveLevel,options);if(augment)options={...options,damageOutcome:augment.outcome};const eldritch=eldritchSave(attrs,card,options);if(eldritch&&mechanics?.attributes?.danno_dadi_verificati?.mode==="save")options={...options,damageOutcome:eldritch.outcome};const split=resolveSplitEnchantment(attrs,card,effectiveLevel,options);resolveReaper(attrs,card,effectiveLevel,options);deathTouchSpell(attrs,card,options);if(split)options={...options,...split.shared};resolveSculptSpell(attrs,card,effectiveLevel,options);const assassination=assassinSpellAttack(attrs,card,effectiveLevel,options),foretold=portentSpellAttack(attrs,card,effectiveLevel,options);if(assassination||foretold)options={...options,damageOutcome:(assassination??foretold).outcome};const entropic=entropicSpellAttack(attrs,card,level,options);if(entropic)options={...options,damageOutcome:entropic.outcome};swarmSpellEvent(attrs,card,effectiveLevel,options);const feyCast=feyCastAdjustment(attrs,card,options);if(feyCast?.noConcentration)rules={...rules,mode:"rounds",rounds:10,concentration:false,duration:"1 minuto · Rinforzi Fatati"};const meta=metamagicSpellModifier(attrs,mechanics,time,rules,level,{...options,slotLevel:effectiveLevel});stormCastPlan(attrs,card,meta.time,options);dragonResistanceCast({...attrs,...meta.patch},card,options);memoryProvenance(attrs,card,effectiveLevel,meta.rules,options,split);resolveDurableSummons(attrs,card,effectiveLevel,meta.rules,options);illusionSpellProvenance(attrs,card,options.catalog,meta.rules,options);stoneCastPatch(attrs,card,effectiveLevel,options);resolveOverchannelEvent(attrs,mechanics,effectiveLevel,options);spiritGhostSpell(attrs,mechanics,options);const lunarPair=lunarMoonFire(attrs,card,options,options.dynamic);const damageResult=(options.damageOutcome||options.coronaSave||options.destructiveWrath||options.monkStunnedSave)&&!lunarPair&&!split?resolveSpellDamage(attrs,mechanics,effectiveLevel,options):null;const persistent=persistentMeleeCastPlan(attrs,card,effectiveLevel,options);if(!persistent)resolveAbsorbSpellRider(attrs,card,mechanics,damageResult?.outcome??options.damageOutcome,meta.time.kind==="reaction"&&options.reactionOutside===true,options);spellMortalBanish(attrs,mechanics,options,damageResult);spellSignCurseDamage(attrs,mechanics,damageResult,options);scoutSpellAttack(attrs,mechanics,options,options.sourceRefs);resolveGrimHarvest(attrs,card,effectiveLevel,{...options,damage:damageResult?.total,outside:meta.time.kind==="reaction"&&options.reactionOutside===true,turnOwner:options.harvest?.turnOwner,namedTarget:options.assassinSpell?.target||options.portentSpell?.target||options.mobileSpellTarget});if(options.luckySpell)luckySpellAttack(attrs,card,options);if(options.favoredSpell)favoredSpellAttack(attrs,card,options);if(options.duelistSpell)masterDuelistSpellAttack(attrs,card,options);const dispelResult=resolveDispelChecks(attrs,card,effectiveLevel,options);const surgeOpts=dispelSurgeOptions(attrs,options,dispelResult);powerSurgeSpellEvent(attrs,card,mechanics,effectiveLevel,{...surgeOpts,powerSurgeOutside:meta.time.kind==="reaction"&&options.reactionOutside===true});periodicCastProvenance(attrs,card,effectiveLevel,options);valorBattleMagic(attrs,card,level,options,meta.time);drunkenSpellLuck(attrs,mechanics,options);meleeSpellRetaliationTarget(attrs,card,mechanics,options,meta.time);time=meta.time;rules=meta.rules;}catch(e){return e.message;}
 if(options.favoredFoeSpell||options.spellAugment&&rangerOption(attrs,"foe",options.sourceRefs))try{
  const selectedSlot=availableSpellSlots(attrs,level).find(r=>r.index===Number(options.slot))??availableSpellSlots(attrs,level)[0];
  const actualLevel=options.specialCast||options.arcanum||options.invocation?level:selectedSlot?.level??level;
  const event=spellAttackAugment(attrs,card,actualLevel,options);if(!event&&options.favoredFoeSpell)throw Error("Avversario Prescelto: registra prima il tiro per colpire verificato.");
  if(event){if(rules.concentration&&options.favoredFoeSpell?.mark===true)throw Error("Concentrazione già richiesta dall’incantesimo: non puoi contrassegnare anche Avversario Prescelto.");favoredFoeHit(attrs,{input:{...options.favoredFoeSpell,target:event.event.target},outcome:event.outcome,creature:event.event.targetCreature!==false,outside:time.kind==="reaction"&&options.reactionOutside===true,refs:options.sourceRefs});}
 }catch(e){return e.message;}
 if(rules.concentration||prolonged){const concentrationBlock=concentrationStartBlock(attrs);if(concentrationBlock)return concentrationBlock;}
 if(options.bladesingerCantrip){try{bladesingerCantripAttack(attrs,card,{...options,time,level});return "";}catch(e){return e.message;}}
 if(prolonged)return "";
 try{slowDelayRoll(attrs,time,options);}catch(e){return e.message;}
 return actionBlock(attrs,time.kind,{spell:true,cantrip:level===0,spendsSlot:!ritual&&(Boolean(invPlan?.slot)||level>0&&!options.arcanum&&!options.invocation&&!(options.slot==="free"&&options.specialCast===true)),reactionOutside:time.kind==="reaction"&&options.reactionOutside===true,ruleset:gameRuleset(attrs,options.sourceRefs)});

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
 "guarigione":{tier:6,fixed:70,up:10,classes:["cleric","druid","sorcerer"],clears:["accecato","accecata","blinded","assordato","assordata","deafened","malattia","malato","malata","disease","diseased"]},
 "guarigione di massa":{tier:9,fixed:700,up:0,pool:700,classes:["cleric","sorcerer"],multi:true,clears:["accecato","accecata","blinded","assordato","assordata","deafened","malattia","malato","malata","disease","diseased"]}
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
 return {dice:spec.fixed?0:spec.dice+level-spec.tier,sides:spec.sides??0,fixed:spec.fixed?spec.fixed+(level-spec.tier)*spec.up:null,level,casters,multi:Boolean(spec.multi),...(spec.pool?{pool:spec.pool}:{}),clears:spec.clears||[],bonus:life?2+level:0,selfBonus:life?.level>=6?2+level:0,maximized:life?.level>=17,selfMaximized:giftEverLiving(attrs,sourceRefs),grave};
}
export function verifiedHealingDice(card,slotLevel,catalog){
 const spec=healingRules[cleanRule(card?.name)],level=Number(slotLevel);
 if(!spec||spec.fixed||!reviewedSpellCandidates(card,catalog).length||cardSpellLevel(card)!==spec.tier||!Number.isInteger(level)||level<spec.tier||level>9)return null;
 return {dice:spec.dice+level-spec.tier,sides:spec.sides};
}
// Distant Spell changes touch to 9 m, or doubles the verified numerical
// range. A named external creature's HP are not stored in the caster sheet.
export function distantHealingPlan(attrs,card,slotLevel,options={}){
 if(options.metamagic!=="distant")return null;
 const plan=spellHealingPlan(attrs,card,slotLevel,options.sourceRefs,options.catalog,options);
 if(!plan||plan.multi)return null;
 const m=verifiedSpellMechanics(card,options.catalog),v=m?.attributes,r=cleanRule(v?.gittata),touch=["contatto","tocco","touch"].includes(r),match=r.match(/^(\d+(?:[.,]\d+)?)\s*(?:m|metri)(?:\s|$)/);
 const distance=match?Number(match[1].replace(",",".")):null;
 if(!reviewedSpellCandidates(card,options.catalog).length||v?.bersagli_massimi!==1||v.bersagli_solo_creature!==true||!touch&&!(distance>=1.5))throw Error("Incantesimo Distante: gittata verificata non disponibile per questa cura.");
 return {...plan,range:touch?9:distance*2};
}
export function distantHealingTarget(attrs,card,slotLevel,options={}){
 const p=distantHealingPlan(attrs,card,slotLevel,options);if(!p)return null;
 if(options.massHealing)return null;
 if(!["self","ally"].includes(options.healTarget))throw Error("Incantesimo Distante: scegli il bersaglio effettivo della cura.");
 const self=options.healTarget==="self",name=self?"Me stesso":String(options.distantHealName??"").trim(),distance=self?0:Number(options.distantHealDistance);
 if(!name||name.length>100||!self&&["me stesso","me stessa","self","io"].includes(cleanRule(name))||!self&&(String(options.distantHealDistance??"").trim()===""||!Number.isFinite(distance)||distance<0||distance>p.range||options.distantHealType!=="living"))throw Error("Incantesimo Distante: indica una creatura valida, distinta da te, entro "+p.range+" m.");
 return {spell:card.name,level:slotLevel,name,self,distance,range:p.range};
}
export function resolveSpellHealing(attrs,card,slotLevel,input,sourceRefs=[]){
 const plan=spellHealingPlan(attrs,card,slotLevel,sourceRefs,input.catalog,input);
 if(!plan)throw Error("Non è disponibile una regola di guarigione per questo lancio.");
 if(plan.pool)throw Error("Guarigione di Massa: ripartisci il totale fra le creature effettive.");
 distantHealingTarget(attrs,card,slotLevel,{...input,sourceRefs});
 const caster=plan.casters.find(c=>c.id===input.healClass)??(plan.casters.length===1?plan.casters[0]:null);
 if(!caster||!["self","ally"].includes(input.healTarget))throw Error("Scegli classe incantatrice e bersaglio.");
 if(input.healOther===true&&(!plan.multi||input.healTarget!=="self"))throw Error("Scelta dei bersagli non valida.");
 let amount=plan.fixed,divinePatch={};
 if(amount===null){
  const score=effectiveAbilityScore(attrs,caster.ability,input.dynamic);if(!score)throw Error("Attendi una caratteristica effettiva da incantatore valida.");
  const graveTarget=plan.grave&&(input.healTarget==="self"?String(attrs.pf_attuali)==="0":input.graveTargetZero===true);
  const giftMax=plan.selfMaximized&&input.healTarget==="self";
  let rolled=plan.maximized||graveTarget||giftMax?plan.dice*plan.sides:gameNumber(input.healRoll,plan.dice*plan.sides);
  if(rolled===null||rolled<plan.dice)throw Error("Inserisci il totale dei "+plan.dice+"d"+plan.sides+".");
  if(input.divineHealing){if(plan.maximized||graveTarget||giftMax)throw Error("I dadi massimizzati non vengono tirati né ritirati.");const r=divineHealingReroll(attrs,{dice:plan.dice,sides:plan.sides,total:rolled,original:input.divineHealing.original,rerolls:input.divineHealing.rerolls},sourceRefs);rolled=r.total;divinePatch=r.patch;}
  amount=rolled+Math.floor((score-10)/2);
 }
 const alchemy=alchemicalBonus(attrs,card,cardSpellLevel(card),{...input,sourceRefs,healClass:caster.id},true);
 if(input.artificerFocus==="alchemist"&&!(alchemy?.valid&&caster.id==="artificer"&&plan.dice>0))throw Error("Sapiente Alchemico: usa gli strumenti come focus di un incantesimo da Artefice verificato.");
 const focus=input.spiritFocus?.kind==="heal"?(caster.id!=="bard"||plan.dice<1?(()=>{throw Error("Focus Spirituale richiede un tiro di cura da Bardo.");})():spiritFocusBonus(attrs,card,{...input,sourceRefs},"heal")):0;
 amount=Math.max(0,amount+focus+plan.bonus+(input.artificerFocus==="alchemist"?alchemy.bonus:0)+wildfireBondBonus(attrs,card,slotLevel,{...input,sourceRefs},"heal"));
 const healsOther=input.healTarget==="ally"||input.healOther===true;
 // A spell must actually restore HP to a different creature before Blessed
 // Healer triggers. A named external creature's HP are not in this sheet.
 const missing=healsOther&&plan.selfBonus>0?gameNumber(input.healMissingHP):null;
 if(healsOther&&plan.selfBonus>0&&missing===null)throw Error("Registra i PF mancanti effettivi della creatura curata.");
 const externalRestored=missing===null?null:Math.min(amount,missing),blessed=externalRestored>0?plan.selfBonus:0;
 const self=(input.healTarget==="self"?amount:0)+blessed;
 const patch={...divinePatch,...(self?changeVitals({...attrs,...divinePatch},"heal",self):{})};
 if(input.healTarget==="self"&&plan.clears.length)patch.effetti_attivi=activeEffects(attrs).filter(r=>r.kind!=="condition"||!plan.clears.includes(cleanRule(r.name)));
 return {amount,self,patch,...(missing===null?{}:{missingHP:missing,externalRestored,blessed})};
}
// Single-target verified healing spells can be Twinned in 2014. The two
// actual creatures may have distinct rolled healing, but only one cast,
// sorcery cost, slot and Blessed Healer trigger. Only self HP are modified.
export function twinnedHealingPlan(attrs,card,slotLevel,options={}){
 if(options.metamagic!=="twinned")return null;
 const plan=spellHealingPlan(attrs,card,slotLevel,options.sourceRefs,options.catalog,options);
 if(!plan)return null;
 const m=verifiedSpellMechanics(card,options.catalog),v=m?.attributes,range=cleanRule(v?.gittata),touch=["contatto","tocco","touch"].includes(range),distance=range.match(/^(\d+(?:[.,]\d+)?)\s*(?:m|metri)(?:\s|$)/);
 if(plan.multi||!reviewedSpellCandidates(card,options.catalog).length||v?.bersagli_massimi!==1||v.bersagli_solo_creature!==true||slotLevel>cardSpellLevel(card)&&v.bersagli_aumento_slot!==false||!touch&&!distance)throw Error("Incantesimo Gemellato: cura verificata di una sola creatura a questo livello, non a gittata personale.");
 return {...plan,touch,range:touch?1.5:Number(distance[1].replace(",","."))};
}
export function resolveTwinnedHealing(attrs,card,slotLevel,options={}){
 const plan=twinnedHealingPlan(attrs,card,slotLevel,options);if(!plan)return null;
 const caster=options.healClass?plan.casters.find(c=>c.id===options.healClass):plan.casters.length===1?plan.casters[0]:null,rows=options.twinnedHealing;
 if(!caster||!Array.isArray(rows)||rows.length!==2)throw Error("Incantesimo Gemellato: scegli la classe e due creature distinte.");
 if(options.arcanaBreak||options.spiritFocus||options.divineHealing||options.artificerFocus||options.wildfireBondKind||options.wildfireBondDie||options.wildfireOrigin==="spirit"||options.shareCompanion)throw Error("Incantesimo Gemellato: le modifiche a un singolo tiro o destinatario vanno risolte separatamente per questa cura.");
 const names=new Set();let selfCount=0;
 const targets=rows.map(r=>{
  const name=r?.self===true?"Me stesso":String(r?.name??"").trim(),key=cleanRule(name),self=r?.self===true;
  if(!r||typeof r.self!=="boolean"||!name||name.length>100||!self&&["me stesso","me stessa","self","io"].includes(key)||names.has(key)||self&&++selfCount>1||r.targetType&&r.targetType!=="living")throw Error("Scegli due creature realmente distinte, non costrutti o non morti.");names.add(key);
  const distance=self?0:Number(r.distance);
  if(!self&&(plan.touch?r.touched!==true:String(r.distance??"").trim()===""||!Number.isFinite(distance)||distance<0||distance>plan.range))throw Error(plan.touch?"Conferma il contatto effettivo con entrambe le creature.":"Entrambe le creature devono essere entro "+plan.range+" m.");
  const result=resolveSpellHealing(attrs,card,slotLevel,{...options,healClass:caster.id,healTarget:self?"self":"ally",healRoll:r.roll,healOther:false,healMissingHP:r.missingHP,graveTargetZero:r.atZero===true},options.sourceRefs);
  return {name,self,amount:result.amount,...(!self?(plan.touch?{touched:true}:{distance}):{}),...(result.missingHP===undefined?{}:{missingHP:result.missingHP,restored:result.externalRestored})};
 });
 const selfAmount=targets.reduce((n,r)=>n+(r.self?r.amount:0),0)+(targets.some(r=>!r.self&&r.restored>0)?plan.selfBonus:0),before=gameVitals(attrs).current,patch=selfAmount?changeVitals(attrs,"heal",selfAmount):{};
 if(targets.some(r=>r.self)&&plan.clears.length)patch.effetti_attivi=activeEffects(attrs).filter(r=>r.kind!=="condition"||!plan.clears.includes(cleanRule(r.name)));
 const selfRestored=Math.max(0,gameVitals({...attrs,...patch}).current-before);
 return {amount:targets.reduce((n,r)=>n+r.amount,0),self:selfAmount,patch,event:{spell:card.name,caster:caster.id,level:slotLevel,targets,selfAmount,selfRestored}};
}
// A slot-funded healing spell triggers the Starry Chalice once, without
// a second action or slot. The player supplies only rolls and target facts.
export function starryChalicePlan(attrs,card,slotLevel,options={}){
 if(options.ritual||options.arcanum||options.invocation||options.slot==="free"||options.specialCast)return null;
 const druid=gameClassContexts(attrs,options.sourceRefs).find(c=>c.id==="druid"&&c.edition==="2014"&&c.sub==="circolo delle stelle"&&c.level>=2);
 if(!druid||!spellHealingPlan(attrs,card,slotLevel,options.sourceRefs,options.catalog,options))return null;
 let shape;try{shape=readStarryState(attrs);}catch{return null;}
 if(shape?.variant!=="chalice")return null;
 const time=spellCastingTime(verifiedSpellMechanics(card,options.catalog));
 if(time.kind==="long"&&shape.remaining_rounds<=(castingTimeRounds(time)??Infinity))return null;
 const wisdom=effectiveAbilityScore(attrs,"sag",options.dynamic);
 return {dice:druid.level>=10?2:1,modifier:wisdom===null?null:Math.floor((wisdom-10)/2)};
}
export function resolveStarryChalice(attrs,card,slotLevel,input){
 const plan=starryChalicePlan(attrs,card,slotLevel,input);
 if(!plan)throw Error("Calice non disponibile per questo lancio.");
 if(plan.modifier===null)throw Error("Attendi il calcolo della Saggezza effettiva del Druido.");
 if(!["self","ally"].includes(input.chaliceTarget))throw Error("Scegli il bersaglio del Calice.");
 const self=input.chaliceTarget==="self",name=self?"Me stesso":String(input.chaliceName??"").trim(),distance=self?0:Number(input.chaliceDistance);
 if(!self&&(input.chaliceDistance==null||String(input.chaliceDistance).trim()===""||!Number.isFinite(distance)||distance<0||distance>9))throw Error("Il bersaglio del Calice deve essere entro 9 m.");
 if(!name||name.length>100||!self&&["me stesso","me stessa","self","io","te stesso","te stessa"].includes(cleanRule(name)))throw Error("Indica il nome effettivo della creatura distinta da te.");
 const rolled=self&&giftEverLiving(attrs,input.sourceRefs)?plan.dice*8:gameNumber(input.chaliceRoll,plan.dice*8);
 if(rolled===null||rolled<plan.dice)throw Error("Inserisci il totale dei "+plan.dice+"d8 del Calice.");
 const amount=Math.max(0,rolled+plan.modifier);
 return {amount,event:{spell:card.name,level:slotLevel,name,self,distance,dice:plan.dice,rolled,modifier:plan.modifier,amount},patch:self&&amount?changeVitals(attrs,"heal",amount):{}};
}
export function chronurgyBeadPlan(attrs,card,options={}){
 const p=chronurgyInfo(attrs,options.sourceRefs),level=cardSpellLevel(card),slots=availableSpellSlots(attrs,level),slot=options.slot==null||options.slot==="auto"||options.slot===""?slots[0]:slots.find(s=>s.index===Number(options.slot));
 if(!p||p.level<10||p.state.beadUsed||p.state.bead||!slot||slot.level>4||!level||level>4||card?.type!=="spell"||!reviewedSpellCandidates(card,options.catalog).length||!spellClassCandidates(attrs,card,level,options).some(c=>c.id==="wizard"&&c.maxSpellLevel>=level)||!knownSpell(attrs,card,options))return null;
 const mechanics=verifiedSpellMechanics(card,options.catalog),time=spellCastingTime(mechanics),rules=spellDefaults(mechanics);
 if(!["action","bonus"].includes(time.kind)||!rules.mode||options.ritual||options.specialCast||options.arcanum||options.invocation)return null;
 return {p,slot,level,time};
}
export function castChronurgyBead(attrs,card,options={}){
 const plan=chronurgyBeadPlan(attrs,card,options);
 if(!plan||options.componentsProvided!==true)throw Error("Sospensione Arcana: incantesimo da Mago verificato, preparato, componenti effettive disponibili, slot fino al 4° livello.");
 const block=spellCastBlock(attrs,card,{catalog:options.catalog,sourceRefs:options.sourceRefs,slot:plan.slot.index});
 if(block)throw Error(block);
 const action=consumeTurnAction(attrs,plan.time.kind,{spell:true,cantrip:false,spendsSlot:true,ruleset:gameRuleset(attrs,options.sourceRefs)});
 const slot_incantesimi=attrs.slot_incantesimi.map((r,i)=>i===plan.slot.index?{...r,usati:plan.slot.used+1}:r);
 return {...action,slot_incantesimi,...storeChronurgyBead({...attrs,...action},{id:card.id,spell:card.name,level:plan.level,slot:plan.slot.level,dc:plan.p.dc,attack:plan.p.attack},options.sourceRefs)};
}
export function activateSpell(attrs,card,options={}){
 if(options.slowComplete===true){const p=restoreSlowCast(attrs,card,options);return {...activateSpell(p.virtual,card,p.options),lentezza_lancio_gioco:null};}
 const level=cardSpellLevel(card),ritual=options.ritual===true?ritualCastPlan(attrs,card,options):null,mechanics=ritual?.reference??spellSniperRangeCard(attrs,invocationRangeCard(attrs,spiritGuidanceCard(attrs,verifiedSpellMechanics(card,options.catalog),options),options.sourceRefs),options);
 let rules=spellDefaults(mechanics);
 if(card?.type!=="spell"||!card.id||!card.name||level===null)throw Error("Completa il livello della carta incantesimo prima di lanciarla.");
 if(options.ritual===true&&!ritual)throw Error("Rituale non disponibile per questa classe o incantesimo.");
 if(!knownSpell(attrs,card,options)&&!ritual&&!(options.invocation===true&&invocationSpell(attrs,card,options.sourceRefs)))throw Error("Aggiungi prima l’incantesimo al grimorio del personaggio.");
 if(!rules.mode)throw Error("Durata o concentrazione non riconosciuta: correggi i dati della carta.");
 const blocked=spellCastBlock(attrs,card,options);
 if(blocked)throw Error(blocked);
 const shield=shieldSpellPlan(attrs,card,options),absorb=absorbElementsCastPlan(attrs,card,options);
 let metaSave=metamagicSaveEvent(attrs,card,level,options);options=metamagicSaveDamageOptions(metaSave,mechanics,options);
 const omenSave=cosmicOmenSavingSpell(attrs,card,level,options);options=cosmicOmenSavingDamageOptions(omenSave,options);
 const scribeRitual=scribesQuickRitualPlan(attrs,ritual,options);
 const svirf=options.specialCast===true&&Boolean(options.freeFeature)&&svirfPlan(attrs,card,options)?.feature.id===options.freeFeature?svirfCastPlan(attrs,card,options):null;
 const invPlan=invocationCastPlan(attrs,card,options),hold=holdMonsterPlan(attrs,card,options),confusion=confusionCastPlan(attrs,card,options),compulsion=compulsionCastPlan(attrs,card,options),shroud=shroudCastPlan(attrs,card,options),bane=baneCastPlan(attrs,card,options),signCurse=signCursePlan(attrs,card,options),slow=slowCastPlan(attrs,card,options),sculptor=sculptorCastPlan(attrs,card,options),beamResult=resolveEldritchBeams(attrs,mechanics,options);
 const ambush=magicalAmbush(attrs,card,level,options);if(ambush?.damageSave)options={...options,damageOutcome:ambush.success?"success":"failure"};
 const choices=availableSpellSlots(attrs,level),chosenSlot=options.slot==null||options.slot==="auto"||options.slot===""?choices[0]:choices.find(r=>r.index===Number(options.slot));
 const elemental=options.specialCast&&options.freeFeature==="ki"?elementalSpellPlan(attrs,card,options):null;
 const sunArc=options.specialCast&&options.freeFeature==="ki"?sunArcPlan(attrs,card,options):null;
 const ethereal=options.specialCast&&options.freeFeature==="ethereal-step"&&etherealStepPlan(attrs,card,options);
 const rawTime=spellCastingTime(mechanics),warCaster=warCasterReactionPlan(attrs,card,{...options,slotLevel:level===0?0:chosenSlot?.level??level},rawTime),aceCast=cartomancerCast(attrs,card,options),markDie=aberrantDie(attrs,card,options),baseTime=aceCast?{...rawTime,kind:"bonus"}:warCasterTime(rawTime,options),wildPlan=wildSpellSurgePlan(attrs,card,warCaster?rawTime:baseTime,{...options,mechanics}),originalTime=wildPlan?.quick&&!ritual?{...baseTime,kind:"bonus"}:baseTime,elder=elderSpellPlan(attrs,card,level,options,originalTime),graveSpare=graveSpareEvent(attrs,card,options),lawPatch=orderLawPatch(attrs,card,level,options,originalTime),voice=orderVoiceEvent(attrs,card,level,options),normalTime=graveSpare?{...originalTime,kind:graveSpare.action}:ethereal||sunArc||elder?.bonus||options.orderLaw?{...originalTime,kind:"bonus"}:originalTime;if(ethereal)rules={...rules,mode:"rounds",rounds:1,duration:"Fino alla fine del turno"};
 const healingLevel=options.specialCast&&options.freeFeature==="scribe-scroll"?scribesScrollCastPlan(attrs,card,options)?.effectiveLevel:invPlan?invPlan.level:elemental?elemental.slotLevel:sunArc?sunArc.slotLevel:ritual||options.slot==="free"||options.arcanum||options.invocation?level:chosenSlot?.level??level;
 const rayResult=resolveScorchingRays(attrs,mechanics,healingLevel,options),missileResult=resolveMagicMissiles(attrs,card,healingLevel,options);
 const persistent=persistentMeleeCastPlan(attrs,card,healingLevel,options);
 const twinSave=resolveTwinnedSaveDamage(attrs,card,healingLevel,options);
 const alteredSelf=alterSelfCastPlan(attrs,card,options);
 const patronVariant=resolvedPatronSpellVariant(attrs,card,level,options);
 const support=supportDieCast(attrs,card,mechanics,options),travel=travelSpellCast(attrs,card,healingLevel,options),scribeDamage=scribesDamagePlan(attrs,card,healingLevel,options),scribeMind=scribesMindCastPlan(attrs,card,options);
 const feySummon=feySummonCast(attrs,card,healingLevel,options),sharedCompanion=shareCompanionSpell(attrs,card,options);
 const wildfireEvent=wildfireBondEvent(attrs,card,healingLevel,options);
 const wildSave=wildSurgeSave(attrs,card,{...options,mechanics});if(wildSave)options={...options,damageOutcome:wildSave.outcome};const hound=shadowHoundSave(attrs,card,options);if(hound)options={...options,damageOutcome:hound.outcome};const augment=spellAttackAugment(attrs,card,healingLevel,options);if(augment)options={...options,damageOutcome:augment.outcome};const eldritch=eldritchSave(attrs,card,options);if(eldritch&&mechanics?.attributes?.danno_dadi_verificati?.mode==="save")options={...options,damageOutcome:eldritch.outcome};
 rules=signCurseClock(attrs,card,options,rules);rules=charmDurationOverride(card,healingLevel,options.catalog,rules);const split=resolveSplitEnchantment(attrs,card,healingLevel,options);if(split)options={...options,...split.shared};
 const assassination=assassinSpellAttack(attrs,card,healingLevel,options),foretold=portentSpellAttack(attrs,card,healingLevel,options);
 if(assassination||foretold)options={...options,damageOutcome:(assassination??foretold).outcome};
 const entropic=entropicSpellAttack(attrs,card,level,options);if(entropic)options={...options,damageOutcome:entropic.outcome};
 const feyCast=feyCastAdjustment(attrs,card,options);if(feyCast?.noConcentration)rules={...rules,mode:"rounds",rounds:10,concentration:false,duration:"1 minuto · Rinforzi Fatati"};const meta=metamagicSpellModifier(attrs,mechanics,ritual&&(!scribeRitual||scribeRitual.rounds>1)?{...normalTime,kind:"long"}:normalTime,rules,level,{...options,slotLevel:healingLevel});const time=meta.time;rules=meta.rules;if(absorb){if(time.kind!=="reaction"||rules.concentration)throw Error("Assorbire Elementi: tempo di lancio non valido.");rules={...rules,mode:"rounds",rounds:2,duration:"Resistenza fino al prossimo turno; primo colpo in mischia nel turno successivo"};}
 const delay=slowDelayRoll(attrs,time,options);if(delay!==null&&delay>=11)return reserveSlowCast(attrs,card,level,options,chosenSlot,invPlan,meta.patch,options.specialCast&&options.slot==="free"?grantedFreeSpell(attrs,card,options):null);
 const elapsed=scribeRitual?(scribeRitual.rounds>1?scribeRitual.rounds:null):ritual?.rounds??(normalTime.kind==="long"?castingTimeRounds(normalTime):null);
 const patch=options.bladesingerCantrip?bladesingerCantripAttack(attrs,card,{...options,time,level}):elapsed?elapsedActivityPatch(attrs,elapsed,{casting:true}):consumeTurnAction(attrs,time.kind,{spell:true,cantrip:level===0,spendsSlot:!ritual&&(Boolean(invPlan?.slot)||level>0&&!options.arcanum&&!options.invocation&&!(options.slot==="free"&&options.specialCast===true)),reactionOutside:time.kind==="reaction"&&options.reactionOutside===true,ruleset:gameRuleset(attrs,options.sourceRefs)});
 if(scribeRitual)Object.assign(patch,scribeRitual.patch);
 if(omenSave)Object.assign(patch,omenSave.patch);
 if(scribeDamage)patch.scribi_gioco={...scribesState({...attrs,...patch}),lastDamage:{...scribeDamage,cast:card.name,round:turnState(attrs).round}};
 if(scribeMind)Object.assign(patch,scribesMindCastPatch({...attrs,...patch},scribeMind));
 if(hound)patch.turno_gioco={...patch.turno_gioco,lastHoundSave:hound};
 if(wildSave)patch.turno_gioco={...patch.turno_gioco,lastWildSurgeSave:wildSave};
 if(eldritch){Object.assign(patch,eldritch.patch);patch.turno_gioco={...patch.turno_gioco,lastEldritchSave:eldritch.event};}
 if(augment){const castTurn=patch.turno_gioco;Object.assign(patch,augment.patch);patch.turno_gioco={...patch.turno_gioco,...castTurn,...(augment.patch.turno_gioco?.reaction?{reaction:true}:{}),lastSpellAugment:augment.event,...(augment.event.foeSlayer?{lastFoeSlayer:augment.event.foeSlayer}:{})};}
 Object.assign(patch,lawPatch,orderVoicePatch({...attrs,...patch,...lawPatch},voice));
 if(graveSpare)patch.turno_gioco={...patch.turno_gioco,lastGraveSpare:graveSpare};
 const undyingSpare=undyingSpareEvent(attrs,card,options);if(undyingSpare){patch.turno_gioco={...patch.turno_gioco,lastUndyingSpare:{target:undyingSpare.target}};if(undyingSpare.roll!==undefined&&String(undyingSpare.roll).trim()!=="")Object.assign(patch,defyDeath({...attrs,...patch},{roll:undyingSpare.roll,trigger:"spare",successful:true},options.sourceRefs));}
 const eldritchMagic=eldritchWarMagic(attrs,card,level,time,options.sourceRefs);if(eldritchMagic)patch.turno_gioco={...patch.turno_gioco,eldritchWarMagic:eldritchMagic};
 const valor=valorBattleMagic(attrs,card,level,options,time);if(valor)patch.turno_gioco={...patch.turno_gioco,valorMagic:valor};
 if(tranquilityActive(attrs,options.sourceRefs)&&(options.tranquilityEnemySpell===true||twinSave?.total>0||["melee","ranged"].includes(mechanics?.attributes?.attacco_incantesimo)||options.damageOutcome&&["hit","critical","damage","failure"].includes(options.damageOutcome)))Object.assign(patch,endTranquility({...attrs,...patch},options.sourceRefs));
 const origin=trickerySpellOrigin(attrs,options.trickeryOrigin,options.sourceRefs);if(origin)patch.turno_gioco={...patch.turno_gioco,lastTrickeryOrigin:{spell:card.name,...origin}};
 Object.assign(patch,endLunarInvisible({...attrs,...patch}),endShadowCloak({...attrs,...patch},options.sourceRefs),endTrickeryCloak({...attrs,...patch},options.sourceRefs),endMistyEscape({...attrs,...patch},options.sourceRefs));
 if(shadowStepAdvantage(attrs,mechanics?.attributes?.attacco_incantesimo,time.kind==="reaction"?"reaction":"action",options.reactionOutside===true,options.sourceRefs))patch.turno_gioco={...patch.turno_gioco,shadowStep:false};
 const rows=elapsed?patch.effetti_attivi:activeEffects(attrs);
 Object.assign(patch,meta.patch,entropic?.patch??{});
 if(metaSave)patch.turno_gioco={...patch.turno_gioco,lastMetamagicSave:metaSave};
 if(twinSave)patch.turno_gioco={...patch.turno_gioco,lastTwinnedSaveDamage:twinSave};
 if(options.metamagic==="subtle"&&reviewedSpellCandidates(card,options.catalog).length){const c=mechanics.attributes.casting_components_verified;if(c&&[c.verbal,c.somatic,c.material].every(v=>typeof v==="boolean"))patch.turno_gioco={...patch.turno_gioco,lastSubtleCasting:{spell:card.name,verbalWaived:c.verbal,somaticWaived:c.somatic,materialRequired:c.material,muted:wildSurgeActive(attrs,"mute",options.sourceRefs)}};}
 const stormEvent=stormCastPlan(attrs,card,time,options);if(stormEvent)Object.assign(patch,stormCastPatch({...attrs,...patch},stormEvent,options.sourceRefs));
 if(options.dragonResistance)Object.assign(patch,dragonResistanceCast({...attrs,...patch},card,options));
 if(options.drunkSpellLuck)Object.assign(patch,drunkenSpellLuck({...attrs,...patch},mechanics,options));
 if(level>0&&!ritual){
  const slots=availableSpellSlots(attrs,level);
  // A special casting is a deliberate action in advanced controls, not an
  // automatically inferred entitlement or a normal per-cast confirmation.
  if(options.arcanum)Object.assign(patch,castArcanum({...attrs,...patch},card,level,options.sourceRefs));
  else if(options.invocation===true){Object.assign(patch,spendInvocation({...attrs,...patch},invPlan,options.sourceRefs));patch.turno_gioco={...patch.turno_gioco,lastInvocationCast:{name:invPlan.invocation.name,spell:card.name,level:invPlan.level,pactSlot:Boolean(invPlan.slot),...(invPlan.target?{target:invPlan.target}:{})}};}else if(options.slot==="free"&&options.specialCast===true){
   const grant=grantedFreeSpell(attrs,card,options);
   if(grant&&options.freeFeature===grant.feature.id){Object.assign(patch,grant.racialMagic?spendRacialMagic({...attrs,...patch},card,options):grant.svirf?spendSvirf({...attrs,...patch},card,options):grant.scribeScroll?spendScribesScroll({...attrs,...patch},card,options):grant.wizard?consumeWizardFreeSpell({...attrs,...patch},card,options):adjustClassPool({...attrs,...patch},grant.feature,grant.cost??1));if(grant.dream)Object.assign(patch,recordDreamWalker({...attrs,...patch},card,options));}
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
 for(const row of [options.luckySpell&&patch.turno_gioco.lastLuckySpellAttack,options.favoredSpell&&patch.turno_gioco.lastFavoredSpellAttack,options.duelistSpell&&patch.turno_gioco.lastDuelistSpellAttack,assassination,entropic].filter(Boolean))Object.assign(patch,planarTrigger(attrs,{...attrs,...patch},{kind:"attack",natural:row.natural},options.sourceRefs));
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
 const moonFire=lunarMoonFire(attrs,card,options,options.dynamic);if(moonFire)patch.turno_gioco={...patch.turno_gioco,lastMoonFire:moonFire};
 const damageResult=(options.damageOutcome||options.coronaSave||options.destructiveWrath||options.monkStunnedSave)&&!moonFire&&!split&&!reaper?resolveSpellDamage(attrs,mechanics,healingLevel,options):null;
 if(metaSave?.kind==="careful"){metaSave=carefulSaveDamage(metaSave,spellDamagePlan(attrs,mechanics,healingLevel,options),damageResult,options);patch.turno_gioco={...patch.turno_gioco,lastMetamagicSave:metaSave};}
 if(options.flegestoAura===true){if(!reviewedSpellCandidates(card,options.catalog).length)throw Error("Fiamme di Flegesto richiede una fonte verificata.");const actualFireType=spellDamagePlan(attrs,mechanics,healingLevel,options)?.damageType??null;Object.assign(patch,flegestoCastPatch({...attrs,...patch},mechanics,actualFireType,options));}
 Object.assign(patch,endGiantCloud({...attrs,...patch}));
 if(spellBreaksFadeAway(mechanics,damageResult,options))Object.assign(patch,endFadeAway({...attrs,...patch}));
 const banished=spellMortalBanish({...attrs,...patch},mechanics,options,damageResult);if(Object.keys(banished).length)Object.assign(patch,banished);
 if(options.spiritFocus?.kind==="damage"&&!damageResult&&!rayResult)throw Error("Focus Spirituale richiede un calcolo effettivo dei danni.");
 if(options.spiritFocus?.kind==="heal"&&!options.healTarget)throw Error("Focus Spirituale richiede un calcolo effettivo della cura.");
 const ghost=spiritGhostSpell(attrs,mechanics,options);if(ghost){Object.assign(patch,ghost.patch);patch.turno_gioco={...patch.turno_gioco,lastSpiritGhostHit:ghost.event};}
 Object.assign(patch,scoutSpellAttack(attrs,mechanics,options,options.sourceRefs));
 const swarmEvent=swarmSpellEvent({...attrs,...patch},card,healingLevel,options);if(swarmEvent)Object.assign(patch,swarmEvent.patch);
 if(beamResult){Object.assign(patch,recordEldritchBeams({...attrs,...patch},beamResult,options.sourceRefs));for(const row of beamResult.results)Object.assign(patch,planarTrigger(attrs,{...attrs,...patch},{kind:"attack",natural:row.natural},options.sourceRefs));}
 if(rayResult){
  for(let n=0;n<rayResult.destructiveCount;n++)Object.assign(patch,spendDestructiveWrath({...attrs,...patch},options.sourceRefs));
  Object.assign(patch,recordScorchingRays({...attrs,...patch},rayResult,options.sourceRefs));
  for(const row of rayResult.results)Object.assign(patch,planarTrigger(attrs,{...attrs,...patch},{kind:"attack",natural:row.natural},options.sourceRefs));
  patch.turno_gioco={...patch.turno_gioco,lastScorchingCastId:options.id,lastSpellDamage:{name:card.name,castId:options.id,level:healingLevel,damageType:rayResult.results.some(r=>r.necrotic||r.genieDamage||r.signCurseDamage)?null:rayResult.damageType,total:rayResult.total,outcome:rayResult.results.every(r=>r.outcome==="miss")?"miss":"hit",per:null,rerolled:rayResult.rerolled}};
 }
 if(missileResult)patch.turno_gioco={...patch.turno_gioco,lastMagicMissiles:{...missileResult,castId:options.id},lastSpellDamage:{name:card.name,castId:options.id,level:healingLevel,damageType:missileResult.damageType??"forza",total:missileResult.total,outcome:"damage",per:null,rerolled:missileResult.rerolled,...(time.kind==="reaction"&&options.reactionOutside===true?{outsideOwnTurn:true}:{})}};
 if(damageResult?.destructiveWrath)Object.assign(patch,spendDestructiveWrath({...attrs,...patch},options.sourceRefs));
 const curseSpell=spellSignCurseDamage(attrs,mechanics,damageResult,options);
 if(damageResult){patch.turno_gioco={...patch.turno_gioco,...(damageResult.genieWrath?{genieWrath:true}:{}),...(damageResult.graveTouch?{graveTouchUsed:true}:{}),lastSpellDamage:{name:card.name,castId:options.id,level:healingLevel,damageType:curseSpell?null:damageResult.damageType,total:damageResult.total*deathStrikeMultiplier(assassination)+(curseSpell?.damage??0),...(curseSpell?{signCurseDamage:curseSpell}:{}),outcome:damageResult.outcome,per:damageResult.per,rerolled:damageResult.rerolled,...(damageResult.flamesRerolled?{flamesRerolled:damageResult.flamesRerolled}:{}),...(damageResult.monkStunnedSave?{monkStunnedSave:damageResult.monkStunnedSave}:{}),...(damageResult.genieWrath?{genieWrath:damageResult.genieWrath}:{}),...(damageResult.graveTouch?{graveTouch:damageResult.graveTouch}:{}),...(options.undeadHitTarget?{undeadHitTarget:String(options.undeadHitTarget).trim().slice(0,100)}:{}),...(time.kind==="reaction"&&options.reactionOutside===true?{outsideOwnTurn:true}:{})}};}
 Object.assign(patch,blessedCantripEvent({...attrs,...patch},card,level,damageResult,beamResult,options,twinSave));
 const twinHeal=resolveTwinnedHealing({...attrs,...patch},card,healingLevel,options),massHeal=resolveMassHealing({...attrs,...patch},card,healingLevel,options),chalice=starryChalicePlan(attrs,card,healingLevel,options);
 if(chalice&&!options.healTarget&&!twinHeal&&!massHeal)throw Error("Registra il bersaglio e la cura del Calice per questo incantesimo.");
 if(twinHeal){
  Object.assign(patch,twinHeal.patch);patch.turno_gioco={...patch.turno_gioco,lastTwinnedHealing:twinHeal.event};
  if(level>0&&!ritual&&!options.arcanum&&!options.invocation&&!(options.slot==="free"&&options.specialCast===true)&&twinHeal.amount>0)Object.assign(patch,recordUnicornCast({...attrs,...patch},card,options.id,options.sourceRefs));
  if(chalice){const extra=resolveStarryChalice({...attrs,...patch},card,healingLevel,options);Object.assign(patch,extra.patch);patch.turno_gioco={...patch.turno_gioco,lastStarryChalice:extra.event};}
  else if(options.chaliceTarget)throw Error("Calice non disponibile per questo lancio.");
 }else if(massHeal){
  Object.assign(patch,massHeal.patch);patch.turno_gioco={...patch.turno_gioco,lastMassHealing:massHeal.event};
  if(level>0&&!ritual&&!options.arcanum&&!options.invocation&&!(options.slot==="free"&&options.specialCast===true)&&massHeal.amount>0)Object.assign(patch,recordUnicornCast({...attrs,...patch},card,options.id,options.sourceRefs));
  if(chalice){const extra=resolveStarryChalice({...attrs,...patch},card,healingLevel,options);Object.assign(patch,extra.patch);patch.turno_gioco={...patch.turno_gioco,lastStarryChalice:extra.event};}
  else if(options.chaliceTarget)throw Error("Calice non disponibile per questo lancio.");
 }else if(options.healTarget){
  const result=resolveSpellHealing({...attrs,...patch},card,healingLevel,options,options.sourceRefs);Object.assign(patch,result.patch);const distant=distantHealingTarget(attrs,card,healingLevel,options);if(distant)patch.turno_gioco={...patch.turno_gioco,lastDistantHealing:{...distant,amount:result.amount,...(result.missingHP===undefined?{}:{missingHP:result.missingHP,restored:result.externalRestored})}};if(options.arcanaBreak)Object.assign(patch,arcanaSpellBreaker({...attrs,...patch},{...options.arcanaBreak,healing:result.amount,slotLevel:healingLevel,healTarget:options.healTarget,spentSlot:Boolean(chosenSlot)&&!ritual&&!options.specialCast&&!options.arcanum&&!options.invocation&&options.slot!=="free",catalog:options.catalog,sourceRefs:options.sourceRefs}));Object.assign(patch,shareCompanionHealing({...attrs,...patch},sharedCompanion,result.amount,options.catalog,options.sourceRefs));
  if(level>0&&!ritual&&!options.arcanum&&!options.invocation&&!(options.slot==="free"&&options.specialCast===true)&&result.amount>0)Object.assign(patch,recordUnicornCast({...attrs,...patch},card,options.id,options.sourceRefs));
  if(chalice){const extra=resolveStarryChalice({...attrs,...patch},card,healingLevel,options);Object.assign(patch,extra.patch);patch.turno_gioco={...patch.turno_gioco,lastStarryChalice:extra.event};}
  else if(options.chaliceTarget)throw Error("Calice non disponibile per questo lancio.");
 }else if(options.chaliceTarget||options.arcanaBreak)throw Error("Registra prima la guarigione dell’incantesimo.");
 if(hold&&(rules.mode!=="rounds"||![10,20].includes(rules.rounds)||!rules.concentration))throw Error("Blocca Mostri: durata o concentrazione non verificata.");
 if(confusion&&(rules.mode!=="rounds"||![10,20].includes(rules.rounds)||!rules.concentration))throw Error("Confusione: durata e concentrazione non verificate.");
 if(bane&&(rules.mode!=="rounds"||![10,20].includes(rules.rounds)||!rules.concentration))throw Error("Anatema: durata e concentrazione non verificate.");
 if(sculptor&&(rules.mode!=="rounds"||![600,1200].includes(rules.rounds)||!rules.concentration))throw Error("Metamorfosi: durata e concentrazione non verificate.");
 if(slow&&(rules.mode!=="rounds"||![10,20].includes(rules.rounds)||!rules.concentration))throw Error("Lentezza: durata e concentrazione non verificate.");
 if(shroud&&(rules.mode!=="rounds"||![600,1200].includes(rules.rounds)||!rules.concentration))throw Error("Invisibilità: durata e concentrazione non verificate.");
 if(compulsion&&(rules.mode!=="rounds"||![10,20].includes(rules.rounds)||!rules.concentration))throw Error("Compulsione: durata e concentrazione non verificate.");
 if(rules.mode!=="instant"&&(!sculptor||sculptor.targets.length>0)&&(!slow||slow.targets.length>0)&&(!signCurse||signCurse.targets.length>0)&&(!bane||bane.targets.length>0)&&(!compulsion||compulsion.targets.length>0)&&(!confusion||confusion.targets.length>0)&&!hold?.initial.success&&!svirf?.event?.success&&!(invPlan?.invocation.key==="vigor"&&!invPlan.tempReplace)){
  const row=makeEffect({id:options.id,kind:"spell",name:card.name,source_card_id:card.id,concentration:rules.concentration,mode:rules.mode,rounds:rules.rounds,note:[options.note,patronVariant,support?supportDieEffectNote(support):null,travel?travelEffectNote(travel):null,options.specialCast&&Boolean(options.freeFeature)&&racialMagicPlan(attrs,card,options)?.feature?.id===options.freeFeature?racialMagicPlan(attrs,card,options).row.label:null,svirf?svirf.event?("Magia Svirfneblin · "+svirf.event.target+" · "+(svirf.event.condition==="blind"?"accecato":"assordato")):("Magia Svirfneblin · su se stesso"+(svirf.p.spec.materialFree?" · nessuna componente materiale":"")):null,ritual?(scribeRitual?"Rituale · Libro Risvegliato":"Rituale"):null,meta.note,metaSave?metamagicSaveLabel(metaSave):null,scribeMind?"Origine: Mente Manifesta ("+scribeMind.distance+" m)":null,scribeDamage?"Libro Risvegliato: "+scribeDamage.from+" → "+scribeDamage.type:null,invPlan?"Supplica: "+invPlan.invocation.name:null,invPlan?.target?"Bersaglio: "+invPlan.target:null,invocationEffect(attrs,card,options.sourceRefs)].filter(Boolean).join(" · ").slice(0,300),duration_label:rules.duration});
  const illusionDefense=illusionDefenseCastProvenance(attrs,card,rules,options);if(illusionDefense){row.illusion_defense=illusionDefense;activeEffects({effetti_attivi:[row]});}
  if(persistent){row.persistent_melee=persistent.provenance;activeEffects({effetti_attivi:[row]});}
  if(absorb){row.absorb_elements=absorb;activeEffects({effetti_attivi:[row]});}
  if(shield){row.shield_spell=shield;activeEffects({effetti_attivi:[row]});patch.turno_gioco={...patch.turno_gioco,lastShieldSpell:shield};}
  if(hold){row.hold_monster=hold;activeEffects({effetti_attivi:[row]});}
  if(confusion){row.confusion=confusion;activeEffects({effetti_attivi:[row]});}
  if(compulsion){row.compulsion=compulsion;activeEffects({effetti_attivi:[row]});}
  if(shroud){row.shroud=shroud;activeEffects({effetti_attivi:[row]});}
  if(bane){row.bane=bane;activeEffects({effetti_attivi:[row]});}
  if(signCurse){row.sign_curse=signCurse;activeEffects({effetti_attivi:[row]});}
  if(slow){row.slow=slow;activeEffects({effetti_attivi:[row]});}
  if(sculptor){row.sculptor=sculptor;activeEffects({effetti_attivi:[row]});if(sculptor.targets.some(t=>t.self))Object.assign(patch,activateSculptorForm(attrs,row.id,sculptor.targets.find(t=>t.self),Boolean(sculptor.caster)));}
  const levitation=levitationProvenance(attrs,card,rules,options);if(levitation){row.levitation=levitation;activeEffects({effetti_attivi:[row]});patch.levitazione_atterraggio_gioco=null;}
  const freedom=freedomCastProvenance(attrs,card,rules,options,invPlan?.invocation.key);if(freedom){row.freedom_movement=freedom;activeEffects({effetti_attivi:[row]});}
  const visualIllusion=visualIllusionProvenance(attrs,card,rules,options);if(visualIllusion){row.visual_illusion=visualIllusion;activeEffects({effetti_attivi:[row]});}
  const survey=surveyProvenance(attrs,card,rules,options);if(survey){row.arcane_survey=survey;activeEffects({effetti_attivi:[row]});}
  const dialogue=speechCastProvenance(attrs,card,rules,options);if(dialogue){row.speech_dialogue=dialogue;activeEffects({effetti_attivi:[row]});Object.assign(patch,recordDeadSpeechCast({...attrs,...patch},dialogue));}
  if(healingLevel>level)row.cast_level=healingLevel;
  if(metaSave){row.metamagic_save=metaSave;activeEffects({effetti_attivi:[row]});}
  if(travel){row.travel_spell=travel;activeEffects({effetti_attivi:[row]});}
  if(support){row.support_die=support;activeEffects({effetti_attivi:[row]});}
  if(alteredSelf){row.alter_self=alteredSelf;activeEffects({effetti_attivi:[row]});}
  if(invPlan)row.invocation_grant=invPlan.invocation.key;
  if(invPlan?.invocation.key==="vigor")Object.assign(patch,markVigorTemp(row));
  if(options.invocationCurseTarget!=null&&String(options.invocationCurseTarget).trim()){if(!["sortilegio","scagliare maledizione"].includes(cleanRule(card.name))||typeof options.invocationCurseTarget!=="string"||options.invocationCurseTarget.trim().length>100)throw Error("Bersaglio della maledizione non valido.");row.invocation_curse_target=options.invocationCurseTarget.trim();}
  if(feySummon){row.fey_summon=feySummon;activeEffects({effetti_attivi:[row]});}
  if(sharedCompanion){row.companion_shared={name:sharedCompanion.name,instance:sharedCompanion.instance,distance:sharedCompanion.distance};activeEffects({effetti_attivi:[row]});}
  if(shadowDarknessKnown(attrs,card,options)&&options.specialCast&&options.slot==="free"&&options.freeFeature==="sorcery")row.shadowDarkness=true;
  if(fathomlessEvard(attrs,card,options)){row.fathomlessEvard=true;const c=gameClassContexts(attrs,options.sourceRefs).find(x=>x.id==="warlock");if(c&&gameVitals({...attrs,...patch}).temporary<c.level)Object.assign(patch,changeVitals({...attrs,...patch},"temporary",c.level));}
  const vitality=vitalityAuraCast(card,rules,healingLevel,options);if(vitality){row.vitality_aura=vitality;activeEffects({effetti_attivi:[row]});}
  const periodic=periodicCastProvenance(attrs,card,healingLevel,options);if(periodic){if(!row.concentration)throw Error("La concentrazione dell’incantesimo persistente non è verificata.");row.periodic_spell=periodic;activeEffects({effetti_attivi:[row]});}
  if(split){row.split_enchantment=split.state;activeEffects({effetti_attivi:[row]});}
  const illusion=illusionSpellProvenance(attrs,card,options.catalog,rules,options);if(illusion){row.illusion_verified=illusion;activeEffects({effetti_attivi:[row]});}
  const conjuration=conjurationEffectProvenance(card,options.catalog,rules);if(conjuration){row.conjuration_verified=conjuration;activeEffects({effetti_attivi:[row]});}
  const memory=memoryProvenance(attrs,card,healingLevel,rules,options,split);if(memory){row.alter_memory=memory;activeEffects({effetti_attivi:[row]});}
  const ward=wardCastProvenance(card,options.catalog,options,rules);if(ward){row.death_ward=ward;activeEffects({effetti_attivi:[row]});}
  // A new concentration is allowed only after the player has ended the old one.
  const activeRows=illusionDefense?.kind==="mirror"?rows.filter(r=>r.kind!=="spell"||!["immagine speculare","mirror image"].includes(cleanRule(r.name))):persistent?.profile.kind==="spiritual-weapon"?rows.filter(r=>r.kind!=="spell"||!["arma spirituale","spiritual weapon"].includes(cleanRule(r.name))):dialogue?.kind==="beast"?rows.filter(r=>!isBeastSpeechEffect(r)):visualIllusion?.kind==="mask"?rows.filter(r=>r.visual_illusion?.kind!=="mask"):["armor","leap","vigor"].includes(invPlan?.invocation.key)?rows.filter(r=>!isPersonalInvocationEffect(r,invPlan.invocation.key)):rows;
  patch.effetti_attivi=appendEffect(rules.concentration?activeRows.filter(r=>!r.concentration):activeRows,row);
  if(rules.concentration&&Array.isArray(attrs.prove_concentrazione))patch.prove_concentrazione=[];
 }
 if(sculptor)patch.turno_gioco={...patch.turno_gioco,lastSculptorCast:{dc:sculptor.dc,initial:sculptor.initial}};
 if(slow)patch.turno_gioco={...patch.turno_gioco,lastSlowCast:{dc:slow.dc,initial:slow.initial}};
 if(signCurse)patch.turno_gioco={...patch.turno_gioco,lastSignCurse:{dc:signCurse.dc,mode:signCurse.mode,initial:signCurse.initial}};
 if(bane)patch.turno_gioco={...patch.turno_gioco,lastBaneCast:{dc:bane.dc,initial:bane.initial}};
 if(compulsion)patch.turno_gioco={...patch.turno_gioco,lastCompulsionCast:{dc:compulsion.dc,initial:compulsion.initial}};
 if(confusion)patch.turno_gioco={...patch.turno_gioco,lastConfusionCast:{dc:confusion.dc,radius:confusion.radius,initial:confusion.initial}};
 if(hold)patch.turno_gioco={...patch.turno_gioco,lastHoldMonsterSave:{target:hold.target,dc:hold.dc,turn:0,...hold.initial}};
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
 Object.assign(patch,redemptionSpellTargets({...attrs,...patch},warCaster?{...options,redemptionTargets:[warCaster.target]}:options,options.sourceRefs));
 if(damageResult?.wildBombardment)patch.magia_selvaggia_stregone_gioco={...wildSorceryState({...attrs,...patch}),lastBombardment:damageResult.wildBombardment.state,bombardmentTurns:damageResult.wildBombardment.turns};
 Object.assign(patch,recordSharedCompanionSpell({...attrs,...patch},card,sharedCompanion));
 Object.assign(patch,feyCastRecord({...attrs,...patch},feyCast));
 Object.assign(patch,wildfireBondPatch({...attrs,...patch},wildfireEvent?.kind==="damage"&&rayResult?{...wildfireEvent,die:rayResult.wildfireBonus}:wildfireEvent?.kind==="damage"&&damageResult?.wildfireBond!==undefined?{...wildfireEvent,die:damageResult.wildfireBond}:wildfireEvent,card));
 Object.assign(patch,wildSpellSurgeConsume({...attrs,...patch},wildPlan,card));
 Object.assign(patch,endWildInvisibility({...attrs,...patch}),endOneShadows({...attrs,...patch}),endRangerCamouflage({...attrs,...patch}));
 if(selfShrouded(attrs))Object.assign(patch,endSelfShroud({...attrs,...patch},"spell",shroudEffect(attrs).id));
 if(options.wildCompanionDelivery)Object.assign(patch,wildCompanionDelivery({...attrs,...patch},card,options));
 if(options.pactFamiliarDelivery)Object.assign(patch,pactFamiliarDelivery({...attrs,...patch},card,options));
 if(options.homunculusDelivery)Object.assign(patch,homunculusDelivery({...attrs,...patch},card,options));
 if(["trova famiglio","find familiar"].includes(cleanRule(card.name))){if(wildCompanionState(attrs))patch.compagno_selvatico_gioco=null;Object.assign(patch,clearInvocationFamiliar({...attrs,...patch}));}
 if(["trova famiglio","find familiar"].includes(cleanRule(card.name))&&strixhavenMascotState(attrs)&&!options.mascotForm)patch.mascotte_strixhaven_gioco=null;
 if(options.mascotForm)Object.assign(patch,registerStrixhavenMascot({...attrs,...patch},card,options));
 if(aceCast)Object.assign(patch,cartomancerSpent({...attrs,...patch},aceCast));
 if(markDie)Object.assign(patch,aberrantDiePatch({...attrs,...patch},markDie,options.sourceRefs));
 if(!ritual&&!options.arcanum&&!options.invocation)Object.assign(patch,wildCastOpportunity({...attrs,...patch},card,healingLevel,{...options,reactionOutside:time.kind==="reaction"&&options.reactionOutside===true}));
 if(options.favoredFoeSpell||augment&&rangerOption(attrs,"foe",options.sourceRefs)){
  if(!augment)throw Error("Avversario Prescelto richiede l’attacco con incantesimo verificato.");
  const event=favoredFoeHit({...attrs,...patch},{input:{...options.favoredFoeSpell,target:augment.event.target},outcome:augment.outcome,creature:augment.event.targetCreature!==false,outside:time.kind==="reaction"&&options.reactionOutside===true,refs:options.sourceRefs});
  if(event)Object.assign(patch,event.patch);
 }
 Object.assign(patch,createGoodberries({...attrs,...patch},card,healingLevel,options));
 Object.assign(patch,recordGravityCast({...attrs,...patch},{id:options.id,name:card.name,round:turnState({...attrs,...patch}).round,outcome:damageResult?.outcome??(augment?.event?.outcome??null)},options.sourceRefs));
 if(persistent)Object.assign(patch,persistentMeleeEventPatch(attrs,patch,persistent.provenance,options.sourceRefs));
 const absorbRider=persistent?null:resolveAbsorbSpellRider(attrs,card,mechanics,damageResult?.outcome??options.damageOutcome,time.kind==="reaction"&&options.reactionOutside===true,options,{...attrs,...patch});
 if(absorbRider){Object.assign(patch,absorbRider.patch);patch.turno_gioco={...patch.turno_gioco,lastAbsorbSpellRider:{name:card.name,outcome:damageResult?.outcome??options.damageOutcome,...absorbRider.event}};}
 Object.assign(patch,kiActionPatch(attrs,patch,time.kind,options.sourceRefs));
 if(options.scribesFocus===true){const f=scribesFocusInfo(attrs,card,options);if(!f?.available)throw Error(f?.reason??"Libro Risvegliato non disponibile come focus.");patch.turno_gioco={...patch.turno_gioco,lastScribesFocus:{name:card.name,caster:"wizard",focus:"Libro degli Incantesimi Risvegliato"}};}
 if(options.scribesFocus===true||options.scribesDamage||options.scribesQuickRitual)patch.scribi_gioco={...scribesState({...attrs,...patch}),bookPossessed:true};
 if(options.pactFocus===true){const f=pactBladeFocusInfo(attrs,card,options);if(!f?.available)throw Error(f?.reason??"Focus del Patto non disponibile.");patch.turno_gioco={...patch.turno_gioco,lastPactFocus:{name:card.name,weapon:f.weapon,weaponId:f.weaponId,caster:"warlock"}};}
 const druidComponents=druidComponentPlan(attrs,card,options);if(druidComponents)patch.turno_gioco={...patch.turno_gioco,lastDruidComponentCasting:druidComponents};
 const arcaneFocus=arcaneGrimoireFocusEvent(attrs,card,options);if(arcaneFocus)patch.turno_gioco={...patch.turno_gioco,lastArcaneGrimoireFocus:arcaneFocus};
 const druidicFocus=druidicFocusCastEvent(attrs,card,options);if(druidicFocus)patch.turno_gioco={...patch.turno_gioco,lastDruidicFocus:druidicFocus};
 if(warCaster)patch.turno_gioco={...patch.turno_gioco,lastWarCasterReaction:warCaster};
 const somaticHands=absorb?.focus?.held?null:somaticHandsPlan(attrs,card,options);if(somaticHands?.method==="war-caster")patch.turno_gioco={...patch.turno_gioco,lastSomaticCasting:{spell:card.name,method:somaticHands.method,hands:somaticHands.hands}};
 return reconcileVigorTempPatch(attrs,(augment||beamResult||options.portentSpell||["melee","ranged"].includes(mechanics?.attributes?.attacco_incantesimo)||mechanics?.attributes?.danno_dadi_verificati?.mode==="attack")?consumeSteadyAim(attrs,patch,time.kind==="reaction"&&options.reactionOutside===true,options.sourceRefs):patch);
}
export function addCondition(attrs,options){
 const rows=activeEffects(attrs),rawCondition=cleanRule(options.name),conditionName=/^(malattia|disease):\s*\S/.test(rawCondition)?"malattia":/^(veleno|poison):\s*\S/.test(rawCondition)?"avvelenato":rawCondition;
 if(options.armorProne!==undefined&&typeof options.armorProne!=="boolean")throw Error("Scelta Armatura della Forza Magica non valida.");
 if(options.armorProne===true){if(!["prono","prone"].includes(conditionName))throw Error("Armatura della Forza Magica impedisce soltanto di essere buttato prono.");return preventArmorProne(attrs,options.sourceRefs);}
 if((purityProtection(attrs,options.conditionSourceType)&&["affascinato","affascinata","spaventato","spaventata","posseduto","posseduta","charmed","frightened","possessed"].includes(cleanRule(options.name)))||natureWardCondition(attrs,options.name,options.conditionSourceType)||[...classDefenseTraits(gameClassContexts(attrs),attrs).conditions,...wildDefenseTraits(attrs).conditions].includes(conditionName))throw Error("Il personaggio è immune a questa condizione.");
 if(aspectMoonKnown(attrs,options.sourceRefs)&&(["sonno","sleep","addormentato","addormentata","asleep"].includes(conditionName)||["privo di sensi","priva di sensi","incosciente","unconscious"].includes(conditionName)&&options.conditionCause==="sleep"))throw Error("Aspetto della Luna: il personaggio non può essere costretto a dormire.");
 if(freedomConditionRelevant(options.name)){
  if(options.conditionOrigin!==undefined&&!["","magic","nonmagical","unknown"].includes(options.conditionOrigin))throw Error("Origine della condizione non valida.");
  if(freedomActive(attrs)&&!["magic","nonmagical"].includes(options.conditionOrigin))throw Error("Libertà di Movimento: indica se la condizione è causata da magia o non magica.");
  if(freedomBlocksCondition(attrs,options.name,options.conditionOrigin))throw Error("Libertà di Movimento impedisce questa condizione magica.");
 }
 const row=makeEffect({...options,kind:"condition",concentration:false});
 if(freedomConditionRelevant(options.name)&&["magic","nonmagical","unknown"].includes(options.conditionOrigin))row.condition_origin=options.conditionOrigin;
 if(isSpeedReduction(options.name)){
  const r=options.movementReduction;
  if(!r||typeof r.value==="boolean"||String(r.value??"").trim()==="")throw Error("Indica la riduzione di velocità effettiva.");
  row.movement_reduction={kind:r.kind,value:Number(r.value)};
  if(!validSpeedReduction(row))throw Error("Indica origine e riduzione effettiva: metri positivi o moltiplicatore da 0 a meno di 1.");
 }
 if(rows.some(r=>r.kind==="condition"&&normalize(r.name)===normalize(row.name)))throw Error("Questa condizione è già attiva.");
 // Incapacitation ends Starry Form without refunding the consumed use.
 const patch={effetti_attivi:appendEffect(isIncapacitating(row.name)?rows.filter(r=>!r.concentration):rows,row)};
 if(countercharmSilenceCondition(row.name))Object.assign(patch,classEndActive(attrs,"countercharm"));
 if(isIncapacitating(row.name)){patch.prove_concentrazione=[];if(readStarryState(attrs))patch.trasformazione_attiva=null;Object.assign(patch,classIncapacityPatch(attrs,row.name));if(attrs.prese_gioco?.targets?.some(r=>r.pinned))patch.effetti_attivi=patch.effetti_attivi.filter(r=>r.id!=="tf:grappler-pin");}
 return {...patch,...syncEchoAvatar({...attrs,...patch}),...levitationLandingPatch(attrs,patch)};
}
export function dismissInvocationMageArmor(attrs,id){
 const rows=activeEffects(attrs),row=rows.find(r=>r.id===id);
 if(!isInvocationMageArmor(row))throw Error("Armatura Magica della supplica non attiva.");
 return {...consumeTurnAction(attrs,"action"),effetti_attivi:rows.filter(r=>r.id!==id)};
}
export function endEffect(attrs,id){
 if(["tf:echo-avatar-blind","tf:echo-avatar-deaf"].includes(id)&&attrs.eco_gioco?.avatar)throw Error("Termina Avatar dell’Eco dal relativo privilegio.");
 if(id===STARRY_ID&&readStarryState(attrs))return {trasformazione_attiva:null};
 const patch={effetti_attivi:activeEffects(attrs).filter(r=>r.id!==id),...(Array.isArray(attrs.prove_concentrazione)&&activeEffects(attrs).some(r=>r.id===id&&r.concentration)?{prove_concentrazione:[]}:{})};return reconcileVigorTempPatch(attrs,{...patch,...levitationLandingPatch(attrs,patch)});
}
export function nextRound(attrs,refs=[],dynamic){
 const pendingSlow=slowPendingCast(attrs);
 if(compulsionSelfPending(attrs))throw Error("Compulsione: completa il movimento obbligatorio e il TS prima di avanzare.");
 if(confusionSelfPending(attrs))throw Error("Confusione: completa il comportamento e il TS del tuo turno prima di avanzare.");
 if(selfCursePending(attrs))throw Error("Presagio di Sventura: registra il TS Saggezza di inizio turno prima di avanzare.");
 if(slowSelfPendingEnd(attrs))throw Error("Lentezza: registra il TS Saggezza di fine turno prima di avanzare.");
 if(wildBarbSpiritPending(attrs))throw Error("Risolvi lo spirito esplosivo prima di avanzare il turno.");
 if(monkSurfacePending(attrs))throw Error("Movimento senza Armatura: registra un appoggio, il nuoto o la caduta prima di avanzare il tempo.");
 if(dragonFallPending(attrs))throw Error("Ali Spiegate: registra l’appoggio oppure risolvi la caduta prima di avanzare il turno.");
 if(totemFlightPending(attrs))throw Error("Sintonia dell’Aquila: registra l’appoggio oppure risolvi la caduta prima del prossimo turno.");
 const wild=wildSorceryInfo(attrs,refs);if(wild?.state?.awaiting||wild?.state?.repeatDue)throw Error("Risolvi l’impulso di Magia Selvaggia già determinato prima di avanzare.");
 if(thiefSecondPending(attrs,refs))throw Error("Registra il turno aggiuntivo dei Riflessi da Furfante alla tua iniziativa −10 prima di avanzare il round.");
 if(protectiveSpiritReady(attrs,refs))throw Error("Registra il d6 dello Spirito Protettivo prima di avanzare il turno.");
 if(deathSaveOptions(attrs,refs)?.ready)throw Error("Registra il tiro salvezza contro morte di questo turno prima di avanzare.");
 const patch={...advanceTurn(attrs),...(pendingSlow&&turnState(attrs).round>=pendingSlow.round+1?{lentezza_lancio_gioco:null}:{}),...ageGoodberries(attrs,1),...elapsePactBlade(attrs,1,refs),...poisonerElapsed(attrs,1),...cartomancerElapsed(attrs,1),...planarElapsed(attrs,1),...giantSuccessorElapsed(attrs,1),...expireGiantStrike(attrs,1),...elapseDragonbornFear(attrs,1),...elapseTurnUndead(attrs,1),...elapseCrown(attrs,1),...elapseOathbreaker(attrs,1),...elapseArcana(attrs,1),...elapseLongDeath(attrs,1),...elapseChronurgy(attrs,1),...elapseEcho(attrs,1),...elapseInvocationFeatures(attrs,1),...elapseDeadSpeech(attrs,1),...classRoundPatch(attrs),...elapseBardInspiration(attrs,1),...elapseWhispers(attrs,1),...elapseOpenHand(attrs,1),...elapseKensei(attrs,1),...elapseEloquence(attrs,1),...elapseGlamour(attrs,1),...elapseCreation(attrs,1),...elapseArchfey(attrs,1),...elapseAncestral(attrs,1),...elapseStorm(attrs,1),...elapseBeast(attrs,1),...elapseBerserker(attrs,1),...elapseChef(attrs,1),...elapseOath(attrs,1),...elapseCavalier(attrs,1),...elapsePsiWarrior(attrs,1),...elapseRunes(attrs,1),...elapseAlchemist(attrs,1),...elapseCannons(attrs,1),...elapseSmith(attrs,1),...elapseArmorer(attrs,1),...elapseGenie(attrs,1),...elapseFathomless(attrs,1),...elapseUndead(attrs,1),...elapseUndying(attrs,1),...elapseDragon(attrs,1),...elapseStormSorcery(attrs,1),...elapseShadowSorcery(attrs,1),...elapseTashaSorcery(attrs,1),...elapseSpores(attrs,1),...elapseTashaRanger(attrs,1),...elapseRangerCompanion(attrs,1),...elapseWildfire(attrs,1),...elapseWildCompanion(attrs,1),...elapseArcher(attrs,1),...elapseEldritch(attrs,1),...elapseNatureLight(attrs,1),...elapseGrave(attrs,1),...elapseKnowledge(attrs,1),...elapseTrickeryCleric(attrs,1),...elapseOrder(attrs,1),...elapsePeace(attrs,1),...elapseTwilight(attrs,1),...elapseSoulknife(attrs,1),...elapsePhantom(attrs,1,"",refs),...elapseTrickster(attrs,1),...elapseInquisitive(attrs,1),...elapseRedemption(attrs,1),...elapseConquest(attrs,1),...elapseLand(attrs,1),...elapseThralls(attrs,1),...elapseEnchantment(attrs,turnState(attrs).round+1),...elapseConjuration(attrs,1),...elapseDurableSummons(attrs,1),...elapseIllusion(attrs,1),effetti_attivi:activeEffects(attrs).flatMap(r=>r.mode==="manual"?[r]:r.remaining_rounds===1?[]:[{...r,remaining_rounds:r.remaining_rounds-1}]).map(r=>elapseAlchemyClock(elapseMemoryClock(r,1),1))};
 Object.assign(patch,elapseWildBarb(attrs,1));
 if(attrs.privilegi_classe_gioco?.active?.rage&&!patch.privilegi_classe_gioco?.active?.rage)Object.assign(patch,endWildBarbRage({...attrs,...patch}));
 const starry=readStarryState(attrs);
 if(starry&&!Object.hasOwn(patch,"trasformazione_attiva"))patch.trasformazione_attiva=starry.remaining_rounds===1?null:{...starry,remaining_rounds:starry.remaining_rounds-1};
 if(samuraiDeathState(attrs).active){Object.assign(patch,endSamuraiDeath(attrs));if(String(attrs.pf_attuali)==="0"&&!rageBeyondDeathActive(attrs,refs))Object.assign(patch,classIncapacityPatch({...attrs,...patch}),{effetti_attivi:(patch.effetti_attivi??activeEffects(attrs)).filter(r=>!r.concentration),prove_concentrazione:[]});}
 const champion=championTurnStart({...attrs,...patch},refs,dynamic),elder=elderTurnStart({...attrs,...patch,...champion},refs);const result={...patch,...champion,...elder,...wildSurgeTick({...attrs,...patch,...champion,...elder},1,refs)};Object.assign(result,elapseInfusionDeath({...attrs,...result},1));return markInfusionDeathTransition(attrs,reconcileVigorTempPatch(attrs,{...result,...syncEchoAvatar({...attrs,...result}),...levitationLandingPatch(attrs,result)}),refs,dynamic);
}


