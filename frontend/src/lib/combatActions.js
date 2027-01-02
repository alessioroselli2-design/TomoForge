import {armorAbilityDisadvantage} from "./armorTrainingRules";
import {resolveAbsorbRider,validAbsorbRiderEvent} from "./absorbElementsRules";
import {selfSlowed,slowSelfAttackAvailable,slowActionBlock,slowExternalTargets,slowedTarget} from "./slowSpellRules";
import {signCurseDamageTargets,signCurseDamage} from "./bestowCurseRules";
import {banePenalty} from "./baneSpellRules";
import {endSelfShroud} from "./shroudSpellRules";
import {confusionSelfMelee,confusionActionBlock,confusionEvent} from "./confusionRules";
import {heldWeaponTarget,heldMonsterCritical} from "./holdMonsterRules";
import {underwaterAttackFacts} from "./underwaterCombat";
import {cosmicOmenAttackPending,recordCosmicOmenAttack} from "./starryForm";
import {strokeLuckAttackPlan,validStrokeLuckAttack} from "./strokeLuck";
import {pactFamiliarAttackResult} from "./pactFamiliarAttacks";
import {poisonerAttack} from "./tableCombatFeats";
import {strixhavenMascotAttack} from "./strixhavenFeats";
import {highSorceryBalance} from "./highSorceryFeats";
import {planarKnown,planarTrigger} from "./planarFeats";
import {preciseStrikeUse,swordStrikeUse,preciseStrikeAvailable} from "./solamniaFeats";
import {giantFireBurst} from "./giantSuccessorRules";
import {giantStrikeUse,giantCloudInvisible,endGiantCloud} from "./giantFeatRules";
import {skulkerAttackEvent} from "./skulkerRules";
import {wildBarbBolsterDie,wildBarbThrow} from "./wildMagicBarbarian";
import {alterSelfNatural} from "./alterSelfRules";
import {exhaustionAttackDisadvantage} from "./exhaustionRules";
import {knownStunnedHitTarget} from "./monkStunRules";
import {liveCheckScore} from "./wildChecks";
import {emptyBodyActive,monkLevel2014} from "./emptyBodyMonk";
import {foeSlayerPlan,validFoeSlayerEvent} from "./rangerFoeSlayer";
import {endRangerCamouflage} from "./rangerBaseRules";
import {kiActionPatch,kiFueledAvailable,focusedAimPlan,validFocusedAim} from "./optionalMonk";
import {monkWeapon} from "./classPlayCatalog";
import {favoredFoeHit,natureVeilActive,validFoeEvent} from "./optionalRanger";
import {longDeathDrop,longDeathMonk} from "./longDeathMonk";
import {battleragerArmor,battleragerWeapon} from "./battlerager";
import {echoAttackPlan,echoAttackAvailable} from "./echoKnight";
import {steadyAimPending,consumeSteadyAim} from "./steadyAim";
import {oneShadowsActive,endOneShadows,pactFamiliarReactionReady,pactFamiliarUseReaction,invocationFeatureInfo} from "./warlockInvocationFeatures";
import {subclassEligibilityError} from "./subclassEligibility";
import {spiritGhostActive,spiritGhostHit} from "./spiritsBard";
import {lunarInvisible,endLunarInvisible} from "./lunarSorcery";
import {gloryCounter,consumeGloryCounter,mortalBulwark,bulwarkKinds,mortalBanish,legendHitAvailable} from "./tashaPaladinOaths";
import {dragonBreath} from "./ascendantDragonMonk";
import {mercyHarm} from "./mercyMonk";
import {elementalFangsStart,elementalFangsStrike,elementalFangsDamage} from "./elementalMonk";
import {astralAwakened,astralAttackAvailable,astralReach,astralEmpoweredDamage} from "./astralMonk";
import {totemAttackFacts,totemTigerTrigger} from "./totemBarbarian";
import {giantCleaveDamage,giantReach} from "./giantBarbarian";
import {rangerAttackRider} from "./tashaRanger";
import {sporeMeleeDamage} from "./sporeDruid";
import {tidesAvailable,spendTides,endWildInvisibility} from "./wildSorcery";
import {tranceActive,tranceDie,restoreBalance} from "./tashaSorcery";
import {undyingPatron,undyingAggression,undeadPatron} from "./undeadPatrons";
import {genieWrath} from "./geniePatron";
import {armorHit,smithMagicWeapon} from "./artificerArmorSmith";
import {elixirSelf,elixirBoldness} from "./artificerSpecialties";
import {cavalier,cavalierMark,markAttackTargets,specialMarkAttack} from "./cavalier";
import {psiMasterPending} from "./psiWarrior";
import {runeKnight,runeGiantActive,runeState} from "./runeKnight";
import {magicArrow,arcaneArcher,archerBow} from "./arcaneArcher";
import {eldritchWarMagicPending,eldritchStrikeHit} from "./eldritchKnight";
import {duplicateAdvantage,trickeryInvisible,endTrickeryCloak} from "./trickeryCleric";
import {peaceSelfRoll} from "./peaceCleric";
import {psychicBonusAvailable,validatePsychicBlade,homingStrike,psychicVeilActive,endPsychicVeil} from "./soulknifeRules";
import {phantom} from "./phantomRules";
import {tricksterDistracted,tricksterAdvantage} from "./arcaneTricksterRules";
import {insightfulMark,insightfulAttack,inquisitiveSneakBonus} from "./inquisitiveRules";
import {redemptionCapstone,redemptionBetrayal} from "./redemptionPaladin";
import {conquestInvincible,conquestGuidedStrike} from "./conquestPaladin";
import {vowAdvantage,angelAdvantage,sacredWeaponBonus,soulVengeanceAttack} from "./paladinOathRules";
import {grappleContest,grapplerAdvantage,grapplerPinned,mountedAdvantage,grappleTalent} from "./grappleMountFeats";
import {elvenAccuracy} from "./racialTalentRules";
import {damageTalentType,damageTalentCritical,crusherAdvantage} from "./damageTalentRules";
import {orcFuryDamage,orcFuryReactionAvailable} from "./orcishFury";
import {fadeAwayInvisible,endFadeAway} from "./fadeAwayRules";
import {frenzyAvailable,retaliationAttack} from "./berserkerRules";
import {beastForm} from "./beastBarbarian";
import {ancestralAttack} from "./ancestralBarbarian";
import {mistyInvisible,endMistyEscape} from "./archfeyRules";
import {sunSoul,sunBoltFacts} from "./sunSoul";
import {drunkenMonk,validateDrunkenTarget,cancelDrunkenDisadvantage} from "./drunkenMonk";
import {shadowStepAdvantage,shadowCloakAdvantage,endShadowCloak,validateShadowOpportunist} from "./shadowMonk";
import {kensei,kenseiWeapon,agileParryOnAttack,kenseiShotDamage,kenseiReroll} from "./kensei";
import {endTranquility} from "./openHand";
import {valorMagicPending} from "./bardInspiration";
import {hunterContext,hunterChoice,hunterColossusDamage,validateHorde,hunterGiantTarget,validateHunterMulti} from "./hunterRules";
import {scoutRogue,scoutFirstRound,scoutAmbush,scoutAmbushAdvantage,scoutAmbushHit} from "./scoutRogue";
import {pendingConcentration} from "./characterPlay";
import {monsterSlayer,slayerPrey,slayerDamage} from "./monsterSlayer";
import {horizonWalker,planarMark,planarHit,distantTeleport} from "./horizonWalker";
import {hawkReaction} from "./shepherd";
import {gloomStalker,gloomFirstTurn,gloomAmbushDamage} from "./gloomStalker";
import {entropicAdvantage,consumeEntropic} from "./greatOldOne";
import {hexCurseMatches} from "./hexblade";
import {endBladesong,bladesinger,bladesingerCantripAvailable} from "./bladesinger";
import {activePolymorph} from "./shapechanger";
import {spendPortent} from "./portent";
import {assassinAttackFacts,assassinateOutcome,deathStrikeEvent,validAssassinAttack} from "./assassinRules";
import {activeWildForm} from "./wildShapeRules";
import {masterDuelistAttack} from "./masterDuelist";
import {resolveDivineFury} from "./zealotMechanics";
import {validDivineFuryEvent} from "./zealotRules";
import {swashbuckler,avoidMeleeRetaliation,rakishDuel} from "./swashbuckler";
import {combatArmorClass} from "./warMagic";
import {favoredGodsAttack} from "./favoredGods";
import {luckyDie,validLuckyRay} from "./luckyRules";
import {battleAttackEffect,pendingBattleFeint,battleFeintMatches,battleManeuverAvailable,battleCommanderEffect} from "./battleMaster";
import {weaponAttackProfile,attackAbility,recklessAdvantage,resolveWeaponDice,resolveSavageWeaponDice,resolveImprovedSmite,validImprovedSmiteEvent} from "./weaponAttackRules";
import {pactBlade,hasThirstingBlade,pactBladeCanUseGrip,pactBladeAttackBonus} from "./warlockPacts";
import {combatFeatBonusOptions,combatFeatReactionOptions,combatFeatAttackFacts,sentinelStops,savageAttackerAvailable,chargerDamage,mageSlayerWithin,mageSlayerConcentration,weaponLoadingApplies} from "./combatFeats";
import {equipmentState} from "./characterEquipment";
import {hasAdvanceFeat} from "./abilityAdvance";
import {criticalThreshold} from "./advancedClassRules";
// The imported 2014 class progressions establish unlock levels. Weapon facts
// come from the user's verified equipment table; physical roll/target facts
// are recorded once, not as player attestations of rule eligibility.
import {turnState,consumeTurnAction,actionBlock} from "./turnActions";
import {normalizeRuleName as norm} from "./transformationState";
import {gameClassContexts,classState,sustainRage,classFeatures,featurePool,adjustClassPool,classIncapacitated} from "./classFeatures";
import {ownedWeapons,importedFeature,catalogClass,canonicalClassName,canUseMartialArts,isWeaponMelee,isWeaponRanged} from "./classPlayCatalog";
const extraAttackClasses=["fighter","barbarian","paladin","ranger","monk"];
const textOathTarget=v=>typeof v==="string"&&v.trim()&&v.length<=100;
const attackKinds=["melee","ranged"];
const rollModes=["advantage","normal","disadvantage"];
const outcomes=["miss","hit","critical"];
const targetKinds=["other","fiend","undead"];
export function attackLedger(a){
 const entries=turnState(a).attacks??[];
 if(!Array.isArray(entries)||entries.length>100||entries.some(r=>!r||typeof r.weapon!=="string"||!attackKinds.includes(r.mode)||!rollModes.includes(r.roll)||!outcomes.includes(r.outcome)||!targetKinds.includes(r.target)||typeof r.finesse!=="boolean"||typeof r.rangedWeapon!=="boolean"||typeof r.meleeWeapon!=="boolean"||typeof r.monkWeapon!=="boolean"||typeof r.nearbyEnemy!=="boolean"||typeof r.smite!=="boolean"||(r.pactWeapon!==undefined&&typeof r.pactWeapon!=="boolean")||(r.magicalAttack!==undefined&&typeof r.magicalAttack!=="boolean")||(r.oneHanded!==undefined&&typeof r.oneHanded!=="boolean")||(r.targetCreature!==undefined&&typeof r.targetCreature!=="boolean")||(r.hostileTarget!==undefined&&typeof r.hostileTarget!=="boolean")||(r.targetCreature===false&&r.hostileTarget===true)||(r.targetDropped!==undefined&&typeof r.targetDropped!=="boolean")||(r.formAttack!==undefined&&(r.formAttack!==true||typeof r.formName!=="string"||!r.formName||r.formName.length>100||typeof r.formTarget!=="string"||!r.formTarget||r.formTarget.length>100||typeof r.formManualRider!=="boolean"))||(r.formDistance!==undefined&&(!Number.isFinite(r.formDistance)||r.formDistance<0||r.formDistance>600))||(r.formRider!==undefined&&(!["prone","poison"].includes(r.formRider?.kind)||!["for","des","cos"].includes(r.formRider.ability)||!Number.isInteger(r.formRider.dc)||r.formRider.dc<1||r.formRider.dc>30||!["success","failure","immune"].includes(r.formRider.save)||r.formRider.kind==="prone"&&typeof r.formRider.prone!=="boolean"||r.formRider.kind==="poison"&&(!Number.isInteger(r.formRider.total)||r.formRider.total<0||r.formRider.total>420)))||(r.formImprovedSmite!==undefined&&(![1,2].includes(r.formImprovedSmite?.dice)||r.formImprovedSmite.total!==undefined&&(!Number.isInteger(r.formImprovedSmite.total)||r.formImprovedSmite.total<r.formImprovedSmite.dice||r.formImprovedSmite.total>r.formImprovedSmite.dice*8)))||(r.masterDuelist!==undefined&&r.masterDuelist!==true)||(r.luckyUsed!==undefined&&typeof r.luckyUsed!=="boolean")||(r.luckyOpposing!==undefined&&(r.luckyOpposing!==true||r.luckyUsed!==true))||(r.favoredBonus!==undefined&&(!Number.isInteger(r.favoredBonus)||r.favoredBonus<2||r.favoredBonus>8))||(r.rakishDuel!==undefined&&typeof r.rakishDuel!=="boolean")||(r.mobileTarget!==undefined&&(typeof r.mobileTarget!=="string"||!r.mobileTarget.trim()||r.mobileTarget.length>100||r.mode!=="melee"||r.channel==="reaction"&&r.reactionOutside===true))||(r.attackActionIndex!==undefined&&(!Number.isInteger(r.attackActionIndex)||r.attackActionIndex<1||r.attackActionIndex>2))||((r.rapidStrike===true||r.rapidExtra===true)&&(r.channel!=="action"||typeof r.rapidTarget!=="string"||!r.rapidTarget||r.rapidTarget.length>100||r.rapidStrike&&r.rapidExtra))||(r.reactionTrigger!==undefined&&!["leave","enter","disengage","ally-attacked","riposte","mage-slayer","brace","slayer-counter","giant-slayer","shadow-opportunist","retaliation","soul-vengeance","cavalier-move","glory-counter","echo-leave","orc-fury-reaction"].includes(r.reactionTrigger))||(r.powerAttack!==undefined&&!["great-weapon-master","sharpshooter"].includes(r.powerAttack))||(r.mageSlayerConcentration!==undefined&&(!Number.isInteger(r.mageSlayerConcentration?.dc)||r.mageSlayerConcentration.dc<10||r.mageSlayerConcentration.dc>4999||r.mageSlayerConcentration.mode!=="disadvantage"||r.outcome==="miss"))||(r.divineFury!==undefined&&!validDivineFuryEvent(r))||(r.featNotes!==undefined&&(!Array.isArray(r.featNotes)||r.featNotes.some(v=>typeof v!=="string")))))throw Error("Attacchi del turno non riconosciuti.");
 if(entries.some(r=>r.absorbElements!==undefined&&(r.mode!=="melee"||r.channel==="reaction"&&r.reactionOutside===true||!validAbsorbRiderEvent(r.absorbElements,r.outcome))))throw Error("Registro Assorbire Elementi non riconosciuto.");
 if(entries.some(r=>r.dragonClaws!==undefined&&(r.dragonClaws!==true||r.mode!=="melee"||r.weapon!=="Colpo senz’armi")||r.orcFuryReaction!==undefined&&(r.orcFuryReaction!==true||r.channel!=="reaction"||r.reactionTrigger!=="orc-fury-reaction"||r.weapon==="Colpo senz’armi")||r.orcFury!==undefined&&(!r.orcFury||r.outcome==="miss"||r.weapon==="Colpo senz’armi"||!Number.isInteger(r.orcFury.die)||r.orcFury.die<2||r.orcFury.die>100||!Array.isArray(r.orcFury.rolls)||r.orcFury.rolls.length!==(r.outcome==="critical"?2:1)||r.orcFury.rolls.some(v=>!Number.isInteger(v)||v<1||v>r.orcFury.die)||r.orcFury.total!==r.orcFury.rolls.reduce((x,y)=>x+y,0)||typeof r.orcFury.type!=="string"||!r.orcFury.type)))throw Error("Registro talenti razziali non riconosciuto.");
 if(entries.some(r=>r.formUnseen!==undefined&&(r.formAttack!==true||r.formUnseen!==true||typeof r.feralUnseen!=="boolean"||r.channel==="reaction"&&!r.formSight||r.feralUnseen&&r.targetCreature!==true)||r.feralUnseen!==undefined&&r.formUnseen!==true||r.formSight!==undefined&&(r.formUnseen!==true||!["devil","ghost","borrowed"].includes(r.formSight))))throw Error("Registro visibilità attacco della forma non riconosciuto.");
 if(entries.some(r=>r.heldMonsterTarget!==undefined&&(typeof r.heldMonsterTarget!=="string"||!r.heldMonsterTarget.trim()||r.heldMonsterTarget.length>100||!Number.isFinite(r.heldMonsterDistance)||r.heldMonsterDistance<0||r.heldMonsterDistance>1000||r.targetCreature===false||r.heldMonsterDistance<=1.5&&r.outcome==="hit")))throw Error("Registro attacco contro creatura paralizzata non riconosciuto.");
 if(entries.some(r=>r.omenModifier!==undefined&&(!Number.isInteger(r.omenModifier)||!r.omenModifier||Math.abs(r.omenModifier)>6||typeof r.omenTarget!=="string"||!r.omenTarget.trim()||r.omenTarget.length>100||!Number.isInteger(r.omenAC)||r.omenAC<1||r.omenAC>104)))throw Error("Registro attacco Presagio Cosmico non riconosciuto.");
 if(entries.some(r=>r.sunLucky!==undefined&&(r.sunBolt!==true||r.luckyUsed!==true||!validLuckyRay({lucky:r.sunLucky,natural:r.naturalRoll}))))throw Error("Registro Fortunato del Dardo Solare non riconosciuto.");
 if(entries.some(r=>r.formLucky!==undefined&&(r.formAttack!==true||r.luckyUsed!==true||!validLuckyRay({lucky:r.formLucky,natural:r.naturalRoll}))))throw Error("Registro Fortunato della forma non riconosciuto.");
 if(entries.some(r=>r.strokeLuck!==undefined&&!validStrokeLuckAttack(r)))throw Error("Registro Colpo di Fortuna non riconosciuto.");
 if(entries.some(r=>r.improvedSmite!==undefined&&!validImprovedSmiteEvent(r)))throw Error("Registro Punizione Divina Migliorata non riconosciuto.");
 if(entries.some(r=>r.eldritchSmite!==undefined&&(!r.pactWeapon||r.outcome==="miss"||r.targetCreature===false||typeof r.eldritchSmite.owner!=="string"||!r.eldritchSmite.owner.trim()||r.eldritchSmite.owner.length>100||!Number.isInteger(r.eldritchSmite.dice)||r.eldritchSmite.dice<2||r.eldritchSmite.dice>12||!Number.isInteger(r.eldritchSmite.damage)||r.eldritchSmite.damage<r.eldritchSmite.dice||r.eldritchSmite.damage>r.eldritchSmite.dice*8||r.eldritchSmite.type!=="forza"||typeof r.eldritchSmite.prone!=="boolean")))throw Error("Registro Punizione Occulta non riconosciuto.");
 if(entries.some(r=>r.lifedrinkerDamage!==undefined&&(!r.pactWeapon||r.outcome==="miss"||r.targetCreature===false||!Number.isInteger(r.lifedrinkerDamage)||r.lifedrinkerDamage<1||r.lifedrinkerDamage>10)))throw Error("Registro Succhiavita non riconosciuto.");
 if(entries.some(r=>r.elementalFangs!==undefined&&(r.elementalFangs!==true||r.mode!=="melee"||r.weapon!=="Colpo senz’armi")||r.elementalFangsDamage!==undefined&&(!r.elementalFangs||r.outcome==="miss"||![1,2].includes(r.elementalFangsDamage.dice)||!Number.isInteger(r.elementalFangsDamage.total)||r.elementalFangsDamage.total<r.elementalFangsDamage.dice||r.elementalFangsDamage.total>r.elementalFangsDamage.dice*10||r.elementalFangsDamage.type!=="fuoco")))throw Error("Registro Zanne del Serpente di Fuoco non riconosciuto.");
 if(entries.some(r=>r.mercyHarm!==undefined&&(!r.mercyHarm||r.mode!=="melee"||r.weapon!=="Colpo senz’armi"||r.outcome==="miss"||!textOathTarget(r.mercyHarm.name)||r.mercyHarm.type!=="necrotico"||r.mercyHarm.dice!==(r.outcome==="critical"?2:1)||![4,6,8,10].includes(r.mercyHarm.die)||!Number.isInteger(r.mercyHarm.total)||r.mercyHarm.total<0||r.mercyHarm.total>r.mercyHarm.dice*r.mercyHarm.die+10||r.mercyHarm.poisonedUntil!==null&&(!Number.isInteger(r.mercyHarm.poisonedUntil)||r.mercyHarm.poisonedUntil<2))||r.dragonBreath!==undefined&&(r.dragonBreath!==true||r.channel!=="action"||r.foregone!==true||r.targetCreature!==false||r.outcome!=="miss")))throw Error("Registro Monaco avanzato non riconosciuto.");
 if(entries.some(r=>r.astralArms!==undefined&&(r.astralArms!==true||r.mode!=="melee"||r.weapon!=="Colpo senz’armi")||r.astralEmpowered!==undefined&&(!r.astralArms||r.outcome==="miss"||![1,2].includes(r.astralEmpowered.dice)||![4,6,8,10].includes(r.astralEmpowered.die)||!Number.isInteger(r.astralEmpowered.total)||r.astralEmpowered.total<r.astralEmpowered.dice||r.astralEmpowered.total>r.astralEmpowered.die*r.astralEmpowered.dice||r.astralEmpowered.type!=="forza")))throw Error("Registro Braccia Astrali non riconosciuto.");
 if(entries.some(r=>r.totemTarget!==undefined&&(!r.totemTarget?.name||typeof r.totemTarget.name!=="string"||r.totemTarget.name.length>100||!["tiny","small","medium","large"].includes(r.totemTarget.size)||!Number.isFinite(r.totemTarget.straight)||r.totemTarget.straight<0||r.totemTarget.straight>1000||r.mode!=="melee"||r.targetCreature===false)))throw Error("Registro Sintonia Totemica non riconosciuto.");
 if(entries.some(r=>r.giantCleave!==undefined&&(![1,2,4].includes(r.giantCleave.dice)||!Number.isInteger(r.giantCleave.total)||r.giantCleave.total<r.giantCleave.dice||r.giantCleave.total>r.giantCleave.dice*6||!["acido","freddo","fuoco","tuono","fulmine","forza"].includes(r.giantCleave.type)||r.outcome==="miss")))throw Error("Registro Mannaia Elementale non riconosciuto.");
 if(entries.some(r=>r.pactFamiliarAttack!==undefined&&(r.pactFamiliarAttack!==true||r.channel!=="action"||r.foregone!==true||r.outcome!=="miss"||r.targetCreature!==false)))throw Error("Registro attacchi del famiglio non valido.");
 if(entries.some(r=>r.companionAttack!==undefined&&(!["classic","primal"].includes(r.companionAttack)||r.channel!=="action"||r.foregone!==true||r.outcome!=="miss"||r.targetCreature!==false)))throw Error("Registro attacco ceduto al compagno non riconosciuto.");
 if(entries.some(r=>r.kiEmpowered!==undefined&&(r.kiEmpowered!==true||r.magicalAttack!==true||r.weapon!=="Colpo senz’armi"||r.mode!=="melee")))throw Error("Registro Colpi Potenziati dal Ki non riconosciuto.");
 if(entries.some(r=>r.foeSlayer!==undefined&&(!validFoeSlayerEvent(r.foeSlayer)||r.foeSlayer.outcome!==r.outcome||r.targetCreature===false||r.reactionOutside===true)))throw Error("Registro Sterminatore di Nemici non riconosciuto.");
 if(entries.some(r=>r.focusedAim!==undefined&&(!validFocusedAim(r.focusedAim)||r.focusedAim.outcome!==r.outcome)))throw Error("Registro Mira Focalizzata non riconosciuto.");
 if(entries.some(r=>r.favoredFoe!==undefined&&(!validFoeEvent(r.favoredFoe)||r.outcome==="miss"||r.targetCreature===false)))throw Error("Registro Avversario Prescelto non riconosciuto.");
 if(entries.some(r=>r.feyStrike!==undefined&&(!r.feyStrike.target||!r.feyStrike.owner||![4,6].includes(r.feyStrike.size)||r.feyStrike.dice!==(r.outcome==="critical"?2:1)||!Number.isInteger(r.feyStrike.total)||r.feyStrike.total<r.feyStrike.dice||r.feyStrike.total>r.feyStrike.size*r.feyStrike.dice||r.feyStrike.type!=="psichico"||r.outcome==="miss")||r.gatheredSwarm!==undefined&&(!r.gatheredSwarm.target||!["damage","push","self"].includes(r.gatheredSwarm.kind)||r.outcome==="miss"||r.reactionOutside===true)))throw Error("Registro Ranger di Tasha non riconosciuto.");
 if(entries.some(r=>r.sporeDamage!==undefined&&(![1,2].includes(r.sporeDamage?.dice)||!Number.isInteger(r.sporeDamage.total)||r.sporeDamage.total<r.sporeDamage.dice||r.sporeDamage.total>6*r.sporeDamage.dice||r.sporeDamage.type!=="necrotico"||r.mode!=="melee"||r.outcome==="miss")))throw Error("Registro Entità Simbiotica non riconosciuto.");
 if(entries.some(r=>r.clericDivineStrike!==undefined&&(!Number.isInteger(r.clericDivineStrike.damage)||!Number.isInteger(r.clericDivineStrike.dice)||![1,2,4].includes(r.clericDivineStrike.dice)||r.clericDivineStrike.damage<r.clericDivineStrike.dice||r.clericDivineStrike.damage>8*r.clericDivineStrike.dice||typeof r.clericDivineStrike.type!=="string")))throw Error("Registro Colpo Divino non riconosciuto.");
 if(entries.some(r=>r.psychicBlades!==undefined&&(!Number.isInteger(r.psychicBlades?.dice)||r.psychicBlades.dice<2||r.psychicBlades.dice>16||!Number.isInteger(r.psychicBlades.total)||r.psychicBlades.total<r.psychicBlades.dice||r.psychicBlades.total>r.psychicBlades.dice*6||r.psychicBlades.type!=="psichico")))throw Error("Registro Lame Psichiche non riconosciuto.");
 if(entries.some(r=>r.hunterTarget!==undefined&&(typeof r.hunterTarget!=="string"||!r.hunterTarget.trim()||r.hunterTarget.length>100)||r.hordeExtra!==undefined&&r.hordeExtra!==true||r.hunterMulti!==undefined&&r.hunterMulti!==true||r.colossusDamage!==undefined&&(![1,2].includes(r.colossusDamage?.dice)||!Number.isInteger(r.colossusDamage?.total)||r.colossusDamage.total<r.colossusDamage.dice||r.colossusDamage.total>r.colossusDamage.dice*8)))throw Error("Registro Cacciatore non riconosciuto.");
 if(entries.some(r=>r.clericDivineStrike!==undefined&&(!Number.isInteger(r.clericDivineStrike.damage)||!Number.isInteger(r.clericDivineStrike.dice)||![1,2,4].includes(r.clericDivineStrike.dice)||r.clericDivineStrike.damage<r.clericDivineStrike.dice||r.clericDivineStrike.damage>8*r.clericDivineStrike.dice||typeof r.clericDivineStrike.type!=="string")))throw Error("Registro Colpo Divino non riconosciuto.");
 if(entries.some(r=>r.psychicBlade!==undefined&&(r.psychicBlade!==true||!["main","off"].includes(r.psychicHand)||r.targetCreature!==false&&(typeof r.psychicTarget!=="string"||!r.psychicTarget.trim()||r.psychicTarget.length>100))||r.rendMind!==undefined&&r.rendMind!==true))throw Error("Registro Lama Psichica non riconosciuto.");
 if(entries.some(r=>r.phantomTarget!==undefined&&(typeof r.phantomTarget!=="string"||!r.phantomTarget.trim()||r.phantomTarget.length>100)||r.phantomWails!==undefined&&r.phantomWails!==true))throw Error("Registro Lamenti dalla Tomba non riconosciuto.");
 if(entries.some(r=>r.insightfulAttack!==undefined&&(typeof r.insightfulAttack!=="boolean"||typeof r.inquisitiveTarget!=="string"||!r.inquisitiveTarget.trim()||r.inquisitiveTarget.length>100)))throw Error("Registro Combattimento Intuitivo non riconosciuto.");
 if(entries.some(r=>r.scoutTarget!==undefined&&(typeof r.scoutTarget!=="string"||!r.scoutTarget.trim()||r.scoutTarget.length>100)||r.sneakApplied!==undefined&&!["sneak","sneak-reaction","sneak-scout"].includes(r.sneakApplied)))throw Error("Registro Attacco Furtivo non riconosciuto.");
 if(entries.some(r=>r.gloomFlurry!==undefined&&r.gloomFlurry!==true||r.gloomAmbush!==undefined&&(!r.gloomAmbush||![0,1,2].includes(r.gloomAmbush.dice)||!Number.isInteger(r.gloomAmbush.total)||r.gloomAmbush.total<r.gloomAmbush.dice||r.gloomAmbush.total>8*r.gloomAmbush.dice)))throw Error("Registro Imboscata non riconosciuto.");
 if(entries.some(r=>r.portent!==undefined&&(!Number.isInteger(r.portent)||r.portent<1||r.portent>20||r.naturalRoll!==r.portent)))throw Error("Portento dell’attacco non riconosciuto.");
 if(entries.some(r=>(r.assassinAttack!==undefined||r.deathStrike!==undefined)&&!validAssassinAttack(r)))throw Error("Attacco di Assassinare o Colpo Mortale non riconosciuto.");
 if(entries.some(r=>r.echoOrigin!==undefined&&(!Number.isInteger(r.echoOrigin)||r.echoOrigin<1||!textOathTarget(r.echoTarget)||!Number.isFinite(r.echoDistance)||r.echoDistance<0||r.echoExtra!==undefined&&(r.echoExtra!==true||r.mode!=="melee"||r.channel!=="action")||r.channel!=="action"&&r.reactionTrigger!=="echo-leave")||r.echoExtra===true&&!r.echoOrigin))throw Error("Registro attacchi dell’Eco non riconosciuto.");
 if(entries.some(r=>r.battleragerSpikes!==undefined&&(r.battleragerSpikes!==true||r.channel!=="bonus"||r.bonusFeature!=="battlerager-spikes"||r.mode!=="melee"||!Number.isFinite(r.battleragerDistance)||r.battleragerDistance<0||r.battleragerDistance>1.5)||r.grappleAttack?.spikesDamage!==undefined&&(r.grappleAttack.spikesDamage!==3||!r.grappleAttack.success||r.grappleAttack.type!=="perforante")))throw Error("Registro Furia Combattente non riconosciuto.");
 return entries;
}
export function ordinaryAttackCapacity(a,context,catalog){
 if(context?.edition!=="2014"||!catalogClass(catalog,context))return 0;
 const contexts=gameClassContexts(a),relevant=contexts.length?contexts:[context];
 let capacity=1;
 for(const c of relevant){
  if(c.level>=5&&extraAttackClasses.includes(c.id)&&importedFeature(catalog,c,"Attacco Extra"))capacity=Math.max(capacity,c.id==="fighter"?(c.level>=20?4:c.level>=11?3:2):2);
  // Some subclasses grant their own Extra Attack; only use an actual
  // imported subclass progression, never total level or a guessed invocation.
  const sub=(catalog?.subclasses||[]).find(r=>r.source?.edition===c.edition&&canonicalClassName(r.parent)===canonicalClassName(c.name)&&norm(r.name)===c.sub);
  if(c.sub&&!subclassEligibilityError(a,c.name,c.sub)&&sub?.progression?.some(r=>r.level<=c.level&&norm(r.label).includes("attacco extra")))capacity=Math.max(capacity,2);
 }
 return capacity+(conquestInvincible(a)?1:0);
}
export function attackCapacity(a,context,catalog){const base=ordinaryAttackCapacity(a,context,catalog);return base?(hasThirstingBlade(a,catalog)?Math.max(base,2):base)+(astralAwakened(a)&&base===2?1:0)+(gloomFirstTurn(a)?1:0):0;}
function currentAttackGroup(a,context,catalog){
 const turn=turnState(a),taken=turn.attackActions??(turn.attackAction?1:0),entries=attackLedger(a).filter(r=>(!r.channel||r.channel==="action")&&(r.attackActionIndex??1)===taken),base=ordinaryAttackCapacity(a,context,catalog);
 const restricted=base===1&&hasThirstingBlade(a,catalog),ordinary=restricted&&(!entries.length||(entries[0].pactWeapon===true||entries[0].foregone===true))?2:base,ordinaryCapacity=entries.some(r=>r.bladesongCantrip)?2:ordinary+(turn.rapidStrike?.group===taken?1:0)+(astralAwakened(a)&&ordinary===2&&entries.length>0&&entries.every(r=>r.astralArms===true)?1:0),clawExtra=beastForm(a)==="claws"&&entries.some(r=>r.beastWeapon==="claws")&&!attackLedger(a).some(r=>r.beastClawExtra),capacity=ordinaryCapacity+(gloomFirstTurn(a)?1:0)+(clawExtra?1:0),normalEntries=entries.filter(r=>!r.gloomFlurry&&!r.horizonExtra&&!r.echoExtra);
 return {taken,entries,normalEntries,base,restricted,ordinaryCapacity,capacity,clawExtra,left:taken?Math.max(0,capacity-normalEntries.length):0};
}
export function loadingAttackBlock(a,context,catalog,weapon,mode,channel,extra=false,refs=[]){
 if(channel!=="action"||mode!=="ranged"||!weaponLoadingApplies(a,weapon,refs))return "";
 const g=currentAttackGroup(a,context,catalog);
 return (g.left>0||extra)&&g.entries.some(r=>r.mode==="ranged"&&norm(r.weapon)===norm(weapon.name))?"La proprietà Ricarica consente un solo attacco con questa arma nell’azione.":"";
}
export function echoExtraAvailable(a,context,catalog){const g=currentAttackGroup(a,context,catalog);return echoAttackAvailable(a,g.taken,g.entries);}
export function canStartAttackAction(a,context,catalog){const t=turnState(a),g=currentAttackGroup(a,context,catalog);return g.left===0&&Boolean(!t.action||t.extraAction||t.wildExtraAction);}
export function horizonExtraAvailable(a,context,catalog){
 const g=currentAttackGroup(a,context,catalog);
 const distinct=new Set(g.entries.filter(r=>!r.foregone&&!r.horizonExtra&&r.horizonTarget).map(r=>norm(r.horizonTarget)));
 return horizonWalker(a)?.level>=11&&g.taken&&distinct.size>=2&&!g.entries.some(r=>r.horizonExtra)?[...distinct]:[];
}
export function gloomExtraAttack(a,context,catalog){
 const g=currentAttackGroup(a,context,catalog);
 return Boolean(gloomFirstTurn(a)&&g.taken&&g.left&&g.normalEntries.length>=g.ordinaryCapacity&&!g.entries.some(r=>r.gloomAmbush));
}
export function gloomFlurryAvailable(a,context,catalog){
 const g=currentAttackGroup(a,context,catalog);
 return Boolean(gloomStalker(a)?.level>=11&&g.taken&&g.entries.some(r=>!r.foregone&&(r.meleeWeapon||r.rangedWeapon)&&r.outcome==="miss")&&!attackLedger(a).some(r=>r.gloomFlurry)&&!classIncapacitated(a));
}
export function rapidStrikeAvailable(a,context,catalog){
 return Boolean(gameClassContexts(a).some(c=>c.id==="fighter"&&c.edition==="2014"&&c.sub==="samurai"&&c.level>=15)&&!classIncapacitated(a)&&!turnState(a).rapidStrike&&attackRemaining(a,context,catalog)>0);
}
export function rapidStrikePending(a,context,catalog){
 const group=currentAttackGroup(a,context,catalog),rapid=turnState(a).rapidStrike;
 return rapid&&!rapid.used&&rapid.group===group.taken&&group.left>0?{target:rapid.target,required:group.left===(gloomFirstTurn(a)&&!group.entries.some(r=>r.gloomAmbush)?2:1)}:null;
}
export function attackRemaining(a,context,catalog){
 const turn=turnState(a),forced=confusionSelfMelee(a);if(selfSlowed(a))return slowSelfAttackAvailable(a)&&!slowActionBlock(a,"action")&&ordinaryAttackCapacity(a,context,catalog)>0?1:0;if(forced)return !turn.action&&attackCapacity(a,context,catalog)>0?1:0;if(confusionActionBlock(a,"action"))return 0;
 const group=currentAttackGroup(a,context,catalog);
 if(group.left)return group.left;
 return !turn.action||turn.extraAction||turn.wildExtraAction?attackCapacity(a,context,catalog):0;
}
// Tasha's Extra Attack replaces one attack, not the entire action, with
// one known cantrip. If another class provides 3–4 attacks, choose the
// Bladesinger's two-attack feature instead of stacking both progressions.
export function bladesingerCantripAttack(a,card,options={}){
 const {catalog,sourceRefs,time,level}=options,context=gameClassContexts(a,sourceRefs)[0],c=bladesinger(a,sourceRefs);
 if(!c||!bladesingerCantripAvailable(a,sourceRefs)||!context||catalog?.edition!=="2014"||!catalogClass(catalog,context)||classIncapacitated(a)||activeWildForm(a)||activePolymorph(a)||level!==0||time?.kind!=="action"||options.ritual||options.invocation||options.arcanum||options.specialCast)throw Error("Sostituzione disponibile dal livello 6 del Canto della Lama con un trucchetto da un’azione.");
 const verified=[...(catalog.baseSpells??[]),...(catalog.subclassSpells??[])].some(r=>norm(r.name)===norm(card?.name)&&["0","trucchetto"].includes(norm(String(r.attributes?.livello)))&&r.attributes?.tempo_lancio&&r.attributes?.durata);
 if(!verified)throw Error("Serve un trucchetto verificato del grimorio.");
 if(ordinaryAttackCapacity(a,context,catalog)<2)throw Error("Progressione Attacco Extra del Canto della Lama non disponibile.");
 const group=currentAttackGroup(a,context,catalog),turn=turnState(a),continuing=group.left>0;
 if(continuing&&(group.entries.length>=2||group.entries.some(r=>r.bladesongCantrip||r.companionAttack==="classic")))throw Error("Puoi sostituire un solo attacco su due con un trucchetto per azione Attacco.");
 const action=continuing?{turno_gioco:{...turn}}:consumeTurnAction(a,"action",{spell:true,cantrip:true,ruleset:"2014"});
 const taken=continuing?group.taken:group.taken+1;
 const row={weapon:String(card.name).slice(0,200),mode:"ranged",roll:"normal",outcome:"miss",target:"other",targetCreature:false,nearbyEnemy:false,finesse:false,rangedWeapon:false,meleeWeapon:false,monkWeapon:false,smite:false,channel:"action",attackActionIndex:taken,foregone:true,bladesongCantrip:true};
 return {turno_gioco:{...action.turno_gioco,attackAction:true,attackActions:taken,attacks:[...attackLedger(a),row]}};
}
// Both weapons must be actually held. The imported property is used; a
// player cannot check a box to manufacture light-weapon eligibility.
export function pairedWeapons(a,context,catalog){
 if(context?.edition!=="2014")return [];
 const held=equipmentState(a),blade=pactBlade(a,catalog);
 const weapons=ownedWeapons(a,catalog,context);
 const pair=["main","off"].map(slot=>blade?.pactSlot===slot?blade:held[slot]?.type==="weapon"?weapons.find(w=>!w.pactWeapon&&norm(w.name)===norm(held[slot].name)):null);
 if(pair.some(w=>!isWeaponMelee(w)||w.twoHanded||w.heavy))return [];
 const light=w=>w.light===true||norm(w.properties).split(/\W+/).some(p=>["leggera","leggero"].includes(p));
 return pair.every(light)||hasAdvanceFeat(a,"dual-wielder")?pair:[];
}
export function bonusAttackOptions(a,context,catalog){
 const turn=turnState(a),all=gameClassContexts(a),entries=attackLedger(a).filter(r=>!r.channel||r.channel==="action");
 if(turn.bonusAttack?.key==="sun-bolts")return [];
 if(turn.bonusAttack&&all.some(c=>c.id==="monk"&&c.edition==="2014"))return [{key:turn.bonusAttack.key,label:turn.bonusAttack.key==="flurry"?"Raffica di Colpi":"Arti Marziali",weaponIds:["unarmed"],remaining:turn.bonusAttack.remaining}];
 const opts=combatFeatBonusOptions(a,context,catalog,attackLedger(a),turn);
 if(kiFueledAvailable(a)){const weaponIds=ownedWeapons(a,catalog,context).filter(w=>monkWeapon(a,w)).map(r=>r.id);opts.push({key:"ki-fueled",label:"Attacco Infuso di Ki",weaponIds:["unarmed",...weaponIds]});}
 if(!turn.bonus&&battleragerWeapon(a))opts.push({key:"battlerager-spikes",label:"Spuntoni dell’armatura · azione bonus",weaponIds:["tf:battlerager-spikes"],mode:"melee",weaponRequired:true});
 if(totemTigerTrigger(a).length){const weaponIds=ownedWeapons(a,catalog,context).filter(isWeaponMelee).map(w=>w.id);if(weaponIds.length)opts.push({key:"totem-tiger",label:"Sintonia della Tigre · attacco bonus",weaponIds,mode:"melee"});}
 if(!turn.bonus&&battleManeuverAvailable(a,catalog,"quick-toss")){const weaponIds=ownedWeapons(a,catalog,context).filter(w=>w.thrown).map(w=>w.id);if(weaponIds.length)opts.push({key:"quick-toss",label:"Lancio Rapido · 1 dado di superiorità",weaponIds,mode:"ranged"});}
 if(psiMasterPending(a)){const weaponIds=ownedWeapons(a,catalog,context).map(w=>w.id);if(weaponIds.length)opts.push({key:"psi-master",label:"Maestro della Telecinesi",weaponIds});}
 if(markAttackTargets(a).length){const weaponIds=ownedWeapons(a,catalog,context).filter(isWeaponMelee).map(w=>w.id);if(weaponIds.length)opts.push({key:"cavalier-mark",label:"Marchio Incrollabile · attacco bonus",weaponIds,mode:"melee"});}
 if(eldritchWarMagicPending(a)){const weaponIds=ownedWeapons(a,catalog,context).map(w=>w.id);if(weaponIds.length)opts.push({key:"eldritch-war-magic",label:"Magia di Guerra",weaponIds});}
 if(valorMagicPending(a)){const weaponIds=ownedWeapons(a,catalog,context).map(w=>w.id);if(weaponIds.length)opts.push({key:"battle-magic",label:"Magia da Battaglia",weaponIds});}
 if(frenzyAvailable(a)){const weaponIds=ownedWeapons(a,catalog,context).filter(isWeaponMelee).map(w=>w.id);opts.push({key:"frenzy",label:"Frenesia · attacco in mischia",weaponIds:[...weaponIds,"unarmed"],mode:"melee"});}
 if(!turn.attackAction||turn.bonus||!entries.length)return opts;
 if(psychicBonusAvailable(a,catalog))opts.push({key:"psychic-blade",label:"Seconda Lama Psichica · azione bonus",weaponIds:["tf:psychic-blade"]});
 if(scoutRogue(a)?.level>=17){const weaponIds=ownedWeapons(a,catalog,context).map(w=>w.id);opts.push({key:"sudden-strike",label:"Colpo Improvviso",weaponIds:[...weaponIds,"unarmed"]});}
 const war=classFeatures(a).find(f=>f.id==="war-priest");
 if(war&&featurePool(a,war).available>0)opts.push({key:"war-priest",label:"Sacerdote di Guerra"});
 if(all.some(c=>c.id==="monk"&&c.edition==="2014")&&entries.some(r=>r.monkWeapon)&&canUseMartialArts(a,null,"melee",catalog))opts.push({key:"martial-arts",label:"Arti Marziali",weaponIds:["unarmed"]});
 const ki=classFeatures(a).find(f=>f.id==="ki");
 if(ki&&all.some(c=>c.id==="monk"&&c.edition==="2014")&&featurePool(a,ki).available>0)opts.push({key:"flurry",label:"Raffica di Colpi · 1 Ki",weaponIds:["unarmed"],remaining:2});
 const pair=pairedWeapons(a,context,catalog);
 if(pair.length){
  const valid=pair.flatMap((w,i)=>entries.some(r=>norm(r.weapon)===norm(w.name)&&(r.mode==="melee"||w.thrown))?[pair[1-i].id]:[]);
  if(valid.length)opts.push({key:"two-weapon",label:"Seconda arma",weaponIds:[...new Set(valid)]});
 }
 return opts;
}
export function mobileTargets(a){
 if(!avoidMeleeRetaliation(a))return [];
 const byName=new Map();
 for(const row of attackLedger(a))if(row.mobileTarget&&row.mode==="melee"&&!(row.channel==="reaction"&&row.reactionOutside===true))byName.set(norm(row.mobileTarget),row.mobileTarget);
 for(const name of turnState(a).mobileSpellTargets??[])byName.set(norm(name),name);
 return [...byName.values()];
}
// A real weapon attack with a self Omen uses the verified weapon attack
// modifier and the actual chosen d20, plus the precommitted d6. The CA is
// the effective CA of the real target (including cover). Natural 1/20
// and extended critical thresholds are not changed by the modifier.
export function cosmicOmenWeaponPlan(a,{natural,ac,target,attackModifier,critical=20}={},refs=[]){
 const omen=cosmicOmenAttackPending(a,refs);if(!omen)return null;
 const n=Number(natural),armor=Number(ac),name=typeof target==="string"?target.trim():"";
 if(String(natural??"").trim()===""||!Number.isInteger(n)||n<1||n>20||String(ac??"").trim()===""||!Number.isInteger(armor)||armor<1||armor>104||!name||name.length>100||!Number.isInteger(attackModifier)||!Number.isInteger(critical)||critical<18||critical>20)throw Error("Presagio Cosmico: indica l’arma verificata, il d20 effettivo, il bersaglio e la CA effettiva.");
 const total=n+attackModifier+omen.modifier,outcome=n===1?"miss":n>=critical?"critical":total>=armor?"hit":"miss";
 return {target:name,ac:armor,total,outcome,modifier:omen.modifier};
}
export function recordClassAttack(a,context,catalog,input,dynamic){
 if(!slowSelfAttackAvailable(a))throw Error("Lentezza: un solo attacco per turno.");
 if(activePolymorph(a)||activeWildForm(a))throw Error("Usa gli attacchi verificati della forma assunta. Le armi personali richiedono una verifica fisica al tavolo.");
 if(classIncapacitated(a))throw Error("Personaggio incapacitato o a 0 PF.");
 const forcedConfusion=confusionSelfMelee(a);
 const channel=input.channel??"action",bonus=input.bonusFeature??"",hexTarget=input.hexTarget??"",critical=Math.min(criticalThreshold(a,[],input.mode),hexCurseMatches(a,hexTarget)?19:20);
 if(forcedConfusion){
  if(channel!=="action"||input.mode!=="melee"||input.targetCreature===false||norm(input.confusionTarget)!==norm(forcedConfusion.target)||turnState(a).action||input.echoExtra||input.gloomFlurry||input.horizonExtra||input.rapidStrike||input.rapidExtra)throw Error("Confusione: un solo attacco in mischia contro la creatura estratta.");
  const named=[input.heldTarget,input.monkStunnedTarget,input.hexTarget,input.hunterTarget,input.scoutTarget,input.horizonTarget,input.slayerTarget,input.mobileTarget,input.damageFeatTarget,input.foeSlayer?.target,input.favoredFoe?.target].filter(Boolean);if(named.some(n=>norm(n)!==norm(forcedConfusion.target)))throw Error("Indica il bersaglio casuale effettivo.");
 }else if(input.confusionTarget||confusionActionBlock(a,channel==="feature"?"action":channel))throw Error("Confusione: questo attacco non è disponibile.");
 const pendingOmen=cosmicOmenAttackPending(a);
 if(!pendingOmen&&(input.omenAC!==undefined||input.omenTarget!==undefined))throw Error("Presagio Cosmico: il modificatore non è più disponibile per questo attacco.");
 if(pendingOmen&&(channel==="reaction"||input.portent||(input.luckyRoll!==undefined&&input.luckyRoll!==""||input.luckyOpposing===true)||input.favoredDice!==undefined||input.duelistDice!==undefined||input.psychicHoming||input.conquestGuided||input.elfAccuracy||input.drunkLuck||input.kenseiReroll||input.focusedAim||input.foeSlayer||input.tides||input.clockBalance||input.highSorceryBalance||input.rapidStrike||input.legendHit||input.strokeLuck||input.battleManeuver==="precision"||input.peaceRoll||String(input.elixirDie??"").trim()!==''))throw Error("Presagio Cosmico: per altri ritiri/correzioni registra il tiro reale al tavolo prima di questo attacco.");
 if(hexTarget&&(!hexCurseMatches(a,hexTarget)||input.targetCreature===false))throw Error("Il bersaglio deve essere la creatura effettivamente maledetta.");
 if(input.targetCreature!==undefined&&typeof input.targetCreature!=="boolean"||input.hostileTarget!==undefined&&typeof input.hostileTarget!=="boolean"||input.targetCreature===false&&input.hostileTarget===true)throw Error("Tipo di bersaglio non valido.");
 const redemptionPatch=redemptionCapstone(a)&&input.targetCreature!==false?redemptionBetrayal(a,{targets:[input.redemptionTarget],kind:"attack"}):{};
 const phantomTarget=String(input.phantomTarget??"").trim();
 if(phantom(a)&&input.targetCreature!==false&&(!phantomTarget||phantomTarget.length>100))throw Error("Registra la creatura effettiva per Lamenti dalla Tomba.");
 const tricksterTarget=String(input.tricksterTarget??"").trim();
 if(tricksterDistracted(a)&&input.targetCreature!==false&&(!tricksterTarget||tricksterTarget.length>100))throw Error("Registra la creatura effettiva per Ingannatore Versatile.");
 const inquisitiveTarget=String(input.inquisitiveTarget??"").trim();
 if(insightfulMark(a)&&input.targetCreature!==false&&(!inquisitiveTarget||inquisitiveTarget.length>100))throw Error("Registra la creatura effettiva contro cui attacchi per Combattimento Intuitivo.");
 const mobileTarget=String(input.mobileTarget??"").trim();
 if(mobileTarget&&(input.targetCreature===false||!avoidMeleeRetaliation(a)||input.mode!=="melee"||channel==="reaction"&&input.reactionOutside===true||mobileTarget.length>100))throw Error("Mobilità o Gioco di Gambe richiede un bersaglio dell’attacco in mischia nel tuo turno.");
 const duel=input.targetCreature!==false&&rakishDuel(a,{distance:input.rakishDistance,otherCreatures:input.rakishOtherCreatures});
 const hordeExtra=input.hordeExtra===true,hunterMulti=input.hunterMulti===true,featureAttack=channel==="feature";
 if(featureAttack!==Boolean(hordeExtra||hunterMulti)||hordeExtra&&hunterMulti)throw Error("Attacco del privilegio non riconosciuto.");
 if(!["action","bonus","reaction","feature"].includes(channel))throw Error("Tipo di attacco non riconosciuto.");
 const echoExtra=input.echoExtra===true,flurry=input.gloomFlurry===true,horizonExtra=input.horizonExtra===true,horizonTargets=horizonExtra?horizonExtraAvailable(a,context,catalog):[];
 if(horizonExtra&&(flurry||channel!=="action"||!horizonTargets.length||!String(input.horizonTarget??"").trim()||horizonTargets.includes(norm(input.horizonTarget))))throw Error("Colpo Distante richiede una terza creatura distinta nella stessa azione Attacco.");
 if(flurry&&(channel!=="action"||!gloomFlurryAvailable(a,context,catalog)))throw Error("Raffica del Cacciatore richiede un mancato con arma nella stessa azione e un utilizzo per turno.");
 if(echoExtra&&(flurry||horizonExtra||channel!=="action"||!echoExtraAvailable(a,context,catalog)))throw Error("Incarnazione Scatenata non disponibile per questa azione Attaccare.");
 if(channel==="action"&&!flurry&&!horizonExtra&&!echoExtra&&!attackRemaining(a,context,catalog))throw Error("Nessun attacco rimanente nell’azione.");
 const bonusOption=channel==="bonus"?bonusAttackOptions(a,context,catalog).find(r=>r.key===bonus):null;
 if(channel==="bonus"&&(!bonusOption||bonusOption.weaponIds&&!bonusOption.weaponIds.includes(input.weaponId)||bonusOption.mode&&bonusOption.mode!==input.mode))throw Error("Attacco bonus o arma non disponibile.");
 if(channel==="reaction"&&(typeof input.reactionOutside!=="boolean"||input.mode!=="melee"&&!["slayer-counter","giant-slayer","glory-counter","orc-fury-reaction"].includes(input.reactionTrigger)))throw Error("Un attacco di opportunità richiede un colpo in mischia e il turno in cui avviene.");
 if(catalog?.edition!==context.edition)throw Error("Biblioteca delle armi non disponibile.");
 const weapon=input.weaponId==="unarmed"?null:ownedWeapons(a,catalog,context).find(w=>w.id===input.weaponId);
 if(input.weaponId!=="unarmed"&&!weapon)throw Error("Arma non presente nell’equipaggiamento e nel manuale.");
 if(weapon?.battleragerSpikes&&(channel!=="bonus"||bonus!=="battlerager-spikes"||input.mode!=="melee"||String(input.battleragerDistance??"").trim()===""||!Number.isFinite(Number(input.battleragerDistance))||Number(input.battleragerDistance)<0||Number(input.battleragerDistance)>1.5))throw Error("Spuntoni: azione bonus in Ira, armatura chiodata e bersaglio entro 1,5 m.");
 if(channel==="action"&&!weapon&&currentAttackGroup(a,context,catalog).left>0&&currentAttackGroup(a,context,catalog).entries.some(r=>r.companionAttack==="classic"))throw Error("Compagno del Ranger: l’attacco rimanente deve essere con arma.");
 const astral=astralAttackAvailable(a,weapon,input.mode,input.astralArms);if(input.astralArms===true&&!astral)throw Error("Braccia Astrali non disponibili per questo attacco.");
 input={...input,armorTrainingDisadvantage:armorAbilityDisadvantage(a,attackAbility(a,weapon,input.mode,catalog,dynamic,input.ability,input.sourceRefs,astral),dynamic,input.sourceRefs)};
 const totemTarget=totemAttackFacts(a,input);if(bonus==="totem-tiger"&&(!totemTarget||!totemTigerTrigger(a).some(x=>norm(x)===norm(totemTarget.name))))throw Error("Sintonia della Tigre: attacco bonus contro lo stesso bersaglio della carica.");
 const archerTarget=String(input.archerTarget??"").trim();if(arcaneArcher(a)&&archerBow(weapon)&&input.targetCreature!==false&&(!archerTarget||archerTarget.length>100))throw Error("Arciere Arcano: identifica il bersaglio effettivo della freccia.");
 const hunter=hunterContext(a),hunterTarget=String(input.hunterTarget??"").trim();
 if(hunterTarget&&(!hunter||hunterTarget.length>100||input.targetCreature===false)||hunter&&hunterChoice(a,"horde")&&weapon&&input.targetCreature!==false&&!hunterTarget)throw Error("Indica la creatura effettivamente attaccata per il privilegio Cacciatore.");
 const horde=hordeExtra?validateHorde(a,attackLedger(a),{trigger:input.hordeTrigger,target:hunterTarget,distance:input.hordeDistance,weapon,inRange:input.hordeInRange}):null;
 const multi=hunterMulti?validateHunterMulti(a,{weaponId:input.weaponId,target:hunterTarget,mode:input.mode,rangeBand:input.rangeBand??"normal"}):null;
 const reactionTrigger=input.reactionTrigger??"leave",gloryPrepaid=channel==="reaction"&&reactionTrigger==="glory-counter";
 if(channel==="reaction"&&reactionTrigger==="orc-fury-reaction"&&(!orcFuryReactionAvailable(a)||!weapon))throw Error("Furia Orchesca: reazione immediatamente dopo Resistenza Implacabile, con arma.");
 const gloryPatch=gloryPrepaid?consumeGloryCounter(a,{name:input.gloryCounterTarget,distance:input.gloryCounterDistance,weapon,mode:input.mode,rangeBand:input.rangeBand}):{};
 if(gloryPrepaid&&(!gloryCounter(a)||!turnState(a).reaction||input.targetCreature===false))throw Error("Contrattacco di Difesa Gloriosa non disponibile.");
 if(reactionTrigger==="cavalier-move"&&channel==="reaction"&&(cavalier(a)?.level<10||Number(input.cavalierMove)<1.5||!Number.isFinite(Number(input.cavalierMove))||input.cavalierWithin!==true))throw Error("Mantenere la Posizione: movimento effettivo almeno 1,5 m entro portata.");
 if(reactionTrigger==="shadow-opportunist"&&channel==="reaction")validateShadowOpportunist(a,{target:input.shadowTarget,distance:input.shadowDistance,hitByOther:input.shadowHitByOther});
 if(reactionTrigger==="giant-slayer"&&channel==="reaction"){hunterGiantTarget(a,{target:hunterTarget,size:input.giantSize,visible:input.giantVisible,distance:input.giantDistance,attacked:input.giantAttacked,weapon});if(input.mode==="ranged"&&input.hostileTarget!==false)input={...input,adjacentThreat:true};}
 if(channel==="reaction"){
  const option=combatFeatReactionOptions(a,context,catalog).find(r=>r.key===reactionTrigger);
  if(!option||option.weaponRequired&&!weapon||option.weaponIds&&!option.weaponIds.includes(input.weaponId)||reactionTrigger==="mage-slayer"&&!mageSlayerWithin(a,input.reactionDistance))throw Error("Reazione o arma non disponibile per questo evento.");
 }
 if(!attackKinds.includes(input.mode)||!rollModes.includes(input.roll)||!outcomes.includes(input.outcome)||!targetKinds.includes(input.target)||typeof input.nearbyEnemy!=="boolean")throw Error("Dati dell’attacco incompleti.");
 if((weapon?.giantInfused||weapon?.wildBarbInfused||weapon?.propulsionGauntlet)&&input.mode==="ranged"){const distance=Number(input.giantThrowDistance);if(String(input.giantThrowDistance??"").trim()===""||!Number.isFinite(distance)||distance<0||distance>18||input.rangeBand!==(distance>6?"long":"normal"))throw Error("Arma infusa: registra la distanza effettiva del lancio, entro 18 m.");}
 if(input.mode==="melee"&&weapon&&!isWeaponMelee(weapon)||input.mode==="ranged"&&(!weapon||!isWeaponRanged(weapon)&&!weapon.thrown))throw Error("Modalità di attacco non prevista per questa arma.");
 const aquatic=underwaterAttackFacts(a,weapon,input,input.sourceRefs);if(aquatic.autoMiss&&(input.outcome!=="miss"||String(input.naturalRoll??"").trim()||input.portent||input.luckyRoll||input.favoredDice||input.duelistDice||input.tides||input.strokeLuck||input.legendHit||input.foeSlayer||input.focusedAim||input.psychicHoming||input.kenseiReroll||input.highSorceryBalance||input.conquestGuided||input.battleManeuver==="precision"||pendingOmen))throw Error("Attacco subacqueo oltre gittata normale: registra un mancato automatico senza effettuare un tiro.");
 const assassination=assassinAttackFacts(a,input.assassinAttack);
 if(assassination&&input.targetCreature===false)throw Error("Assassinare richiede una creatura.");
 if(input.portent&&(String(input.naturalRoll??"").trim()||(input.luckyRoll!==undefined&&input.luckyRoll!==""||input.luckyOpposing===true)||input.favoredDice!==undefined||input.duelistDice!==undefined||Boolean(input.portent.outside)!==(channel==="reaction"&&input.reactionOutside===true)))throw Error("Portento sostituisce il tiro prima dei d20 e deve corrispondere al turno dell’attacco.");
 const replacement=input.portent?spendPortent(a,{...input.portent,self:true,kind:"attack"}):null;
 let natural=replacement?replacement.value:input.naturalRoll===undefined||input.naturalRoll===""?null:Number(input.naturalRoll);
 if(planarKnown(a,"planar-chaotic")&&natural===null)throw Error("Compagno del Caos: registra il d20 effettivo.");
 if(wildBarbBolsterDie(a,"attack",input.wildBarbDie)&&natural===null)throw Error("Magia Corroborante: registra anche il d20 effettivo.");
 if(natural!==null&&(!Number.isInteger(natural)||natural<1||natural>20))throw Error("Risultato del d20 non valido.");
 if(tranceActive(a)&&natural===null)throw Error("Trance dell’Ordine: indica il d20 effettivo.");
 if(natural!==null)natural=tranceDie(a,natural);
 let highBalance=null;if(input.highSorceryBalance===true){if(replacement||input.elfAccuracy||(input.luckyRoll!==undefined&&input.luckyRoll!==""||input.luckyOpposing===true)||input.duelistDice||input.favoredDice||input.kenseiReroll||input.focusedAim||input.foeSlayer||input.tides)throw Error("Equilibrio Magico: registra separatamente il d20 effettivo senza altri ritiri o correzioni.");highBalance=highSorceryBalance(a,{kind:"attack",natural,rolled:true});natural=highBalance.natural;}
 let outcome=assassinateOutcome(assassination,natural===1?"miss":natural!==null&&natural>=critical?"critical":input.outcome);
 const legendHit=input.legendHit===true;
 if(legendHit){if(!weapon||outcome!=="miss"||!legendHitAvailable(a,channel==="reaction"&&input.reactionOutside===true)||input.luckyRoll||input.luckyOpposing===true||input.favoredDice||input.duelistDice||input.kenseiReroll||input.psychicHoming||input.rapidStrike||input.battleManeuver==="precision")throw Error("Leggenda Vivente: un attacco con arma mancato per turno, senza altre correzioni.");outcome="hit";}

 const turn=turnState(a);
 const taken=turn.attackActions??(turn.attackAction?1:0);
 if(channel==="bonus"&&["war-priest","eldritch-war-magic"].includes(bonus)&&!weapon)throw Error("Sacerdote di Guerra richiede un’arma.");
 if(channel==="bonus"&&bonus==="martial-arts"&&weapon)throw Error("Arti Marziali richiede un colpo senz’armi.");
 const group=currentAttackGroup(a,context,catalog);
 const echo=echoAttackPlan(a,{...input.echoAttack,id:input.echoAttack?.id,extra:echoExtra,channel,trigger:reactionTrigger,mode:input.mode,reactionOutside:input.reactionOutside,group:group.taken,entries:group.entries});
 if(echo&&channel==="action"&&input.mode==="melee"){const reach=1.5+(/portata|reach/i.test(weapon?.properties??"")?1.5:0)+giantReach(a)+astralReach(a,{...input,channel});if(echo.row.echoDistance>reach)throw Error("Bersaglio oltre la portata in mischia dall’Eco.");}
 const continuing=channel==="action"&&(group.left>0||flurry||horizonExtra||echoExtra),beastClawExtra=channel==="action"&&group.clawExtra&&group.normalEntries.length>=group.capacity-1&&!flurry&&!horizonExtra&&!echoExtra;
 if(channel==="action"&&continuing&&!echoExtra&&astralAwakened(a)&&group.ordinaryCapacity===3&&group.normalEntries.length>=2&&!astral)throw Error("Raffica Astrale: il terzo attacco deve usare le braccia astrali.");
 const psychicFacts=weapon?.psychicBlade?validatePsychicBlade(a,input,{channel,bonus,continuing,group,catalog}):null;
 if(beastClawExtra&&weapon?.beastWeapon!=="claws")throw Error("L’attacco aggiuntivo della Bestia deve usare gli Artigli.");
 if(weapon?.beastWeapon==="claws"){const hands=equipmentState(a);if(hands.main&&hands.off)throw Error("Gli artigli richiedono una mano libera.");}
 const horizonTarget=String(input.horizonTarget??"").trim();if(horizonTarget&&(horizonTarget.length>100||!horizonWalker(a)||input.targetCreature===false))throw Error("Indica la creatura effettivamente attaccata.");
 const tele=input.horizonTeleport?distantTeleport(a,input.horizonTeleport):null;if(tele!==null&&channel!=="action")throw Error("Colpo Distante si applica all’azione Attaccare.");
 const ambush=channel==="action"&&!flurry&&!echoExtra&&gloomExtraAttack(a,context,catalog);
 if((ambush||flurry)&&!weapon)throw Error("L’attacco aggiuntivo richiede un’arma.");
 const loadingBlock=loadingAttackBlock(a,context,catalog,weapon,input.mode,channel,flurry||horizonExtra||echoExtra,input.sourceRefs??[]);if(loadingBlock)throw Error(loadingBlock);
 if(continuing&&!ambush&&!flurry&&!horizonExtra&&!echoExtra&&group.restricted&&(group.entries[0]?.pactWeapon||group.entries[0]?.foregone)&&!weapon?.pactWeapon)throw Error("Lama Assetata consente il secondo attacco solo con l’arma del patto.");
 if(!pactBladeCanUseGrip(a,weapon,input.grip))throw Error("Serve una seconda mano libera per impugnare l’arma del patto a due mani.");
 const reserved=channel==="bonus"&&turn.bonusAttack?.key===bonus;
 const drunkenTarget=reserved&&turn.bonusAttack.drunkenFrenzy===true?validateDrunkenTarget(a,input.drunkenTarget):null;if(drunkenTarget&&input.targetCreature===false)throw Error("Frenesia Intossicata richiede creature distinte.");
 const feintPending=pendingBattleFeint(a,{channel,reactionOutside:input.reactionOutside});
 if(feintPending&&(!input.battleTarget||input.battleTarget!=="__other"&&!battleFeintMatches(a,{...input,channel})))throw Error("Indica il bersaglio effettivo dopo la Finta.");
 const feintHit=battleFeintMatches(a,{...input,channel});
 const hawk=input.hawkTarget?hawkReaction(a,{attacker:"Te stesso",target:input.hawkTarget,targetDistance:input.hawkDistance}):null;
 if(hawk&&channel==="reaction")throw Error("Non puoi usare il Totem del Falco e un attacco di reazione nello stesso momento.");
 const entropic=input.entropicTarget?entropicAdvantage(a,input.entropicTarget):false;
 if(input.entropicTarget&&(!entropic||input.targetCreature===false))throw Error("Serve la stessa creatura dell’Interdizione Entropica.");
 const scout=scoutRogue(a),scoutTarget=String(input.scoutTarget??"").trim(),scoutNamed=scout&&(scout.level>=17||scoutFirstRound(a)||scoutAmbush(a));
 if(scoutTarget&&(!scout||scoutTarget.length>100||input.targetCreature===false)||scoutNamed&&input.targetCreature!==false&&!scoutTarget)throw Error("Indica la creatura effettivamente attaccata per i privilegi dell’Esploratore.");
 if(scoutTarget&&hunterTarget&&norm(scoutTarget)!==norm(hunterTarget))throw Error("Il bersaglio dell’attacco deve coincidere per entrambi i privilegi.");
 const shadowAdv=shadowStepAdvantage(a,input.mode,channel,input.reactionOutside),cloakAdv=shadowCloakAdvantage(a,input.shadowSeen)||(mistyInvisible(a)||fadeAwayInvisible(a)||giantCloudInvisible(a))&&input.shadowSeen!==true;
 if(input.trickeryDuplicate&&input.targetCreature===false)throw Error("Il vantaggio del duplicato richiede una creatura.");
 const specialMark=channel==="bonus"&&bonus==="cavalier-mark"?specialMarkAttack(a,{target:input.cavalierTarget,weapon,mode:input.mode}):null;
 const automaticAdvantage=steadyAimPending(a,channel==="reaction"&&input.reactionOutside===true)||Boolean(oneShadowsActive(a)&&input.shadowSeen!==true)||Boolean(spiritGhostActive(a)&&input.shadowSeen!==true)||Boolean(lunarInvisible(a)&&input.shadowSeen!==true)||Boolean((natureVeilActive(a)||emptyBodyActive(a))&&input.shadowSeen!==true)||Boolean(mortalBulwark(a)&&bulwarkKinds.includes(input.bulwarkTargetKind)&&input.targetCreature!==false)||Boolean(specialMark)||duplicateAdvantage(a,input.trickeryDuplicate)||trickeryInvisible(a)&&input.shadowSeen!==true||psychicVeilActive(a)&&input.shadowSeen!==true||tricksterAdvantage(a,tricksterTarget)||vowAdvantage(a,input.oathTarget)||angelAdvantage(a,input.oathTarget)||grapplerAdvantage(a,input.grappleFeatTarget)||mountedAdvantage(a,{mode:input.mode,targetSize:input.mountedTargetSize,unmounted:input.mountedTargetUnmounted})||crusherAdvantage(a,input.damageFeatTarget)||shadowAdv||cloakAdv||scoutAmbushAdvantage(a,scoutTarget)||Boolean(hawk)||entropic||Boolean(assassination?.advantage)||feintHit||Boolean(classState(a).active["fighting-spirit"])||recklessAdvantage(a,weapon,input,catalog,dynamic);
 const effectiveRoll=grapplerPinned(a)?"disadvantage":input.roll;
 const strokeDrop=input.strokeLuck===true&&input.targetDropped===true;if(strokeDrop)input={...input,targetDropped:false};
 if(input.solamniaPrecise&&!preciseStrikeAvailable(a,{weapon,creature:input.targetCreature!==false,outside:channel==="reaction"&&input.reactionOutside===true}))throw Error("Colpo Preciso non disponibile.");
 const initialInput=input.favoredDice!==undefined||input.duelistDice!==undefined||input.foeSlayer?.mode==="attack"?{...input,targetDropped:false}:input;
 let featFacts=combatFeatAttackFacts(a,weapon,initialInput,outcome,effectiveRoll,automaticAdvantage);
 let tidesPatch={},clockPatch={};
 if(input.tides===true){
  if(!tidesAvailable(a)||natural===null||replacement||input.elfAccuracy||(input.luckyRoll!==undefined&&input.luckyRoll!==""||input.luckyOpposing===true)||input.duelistDice!==undefined||input.kenseiReroll||input.rapidStrike===true||input.drunkLuck===true)throw Error("Onde di Caos: registra il tiro effettivo senza altri ritiri/correzioni del d20.");
  const second=Number(input.tidesSecond);
  if(featFacts.roll==="advantage"&&(!Number.isInteger(second)||second<1||second>20))throw Error("Onde di Caos richiede entrambi i d20 reali.");
  if(featFacts.roll==="advantage")natural=Math.max(natural,second);
  outcome=assassinateOutcome(assassination,natural===1?"miss":natural>=critical?"critical":input.outcome);
  featFacts=combatFeatAttackFacts(a,weapon,initialInput,outcome,effectiveRoll,automaticAdvantage);
  tidesPatch=spendTides(a);
 }
 if(input.clockBalance===true){
  if(channel==="reaction"||replacement||natural===null||input.rapidStrike===true||input.drunkLuck===true)throw Error("Ripristino dell’Equilibrio: reazione distinta prima del tiro effettivo.");
  clockPatch=restoreBalance(a,{self:true,mode:featFacts.balanceOriginal,beforeRoll:true});
 }
 let guided=null;
 if(input.conquestGuided===true){
  if(input.elfAccuracy||(input.luckyRoll!==undefined&&input.luckyRoll!==""||input.luckyOpposing===true)||input.favoredDice!==undefined||input.duelistDice!==undefined||input.kenseiReroll||input.battleManeuver==="precision"||input.rapidStrike===true)throw Error("Registra Colpo Guidato separatamente da altre correzioni del tiro.");
  if(natural===null)throw Error("Colpo Guidato: registra il d20 effettivo e l’esito dopo il +10.");
  guided=conquestGuidedStrike(a,{actualRoll:true,beforeOutcome:input.conquestBeforeOutcome});
  featFacts.attackModifier=(featFacts.attackModifier??0)+10;featFacts.featNotes=[...(featFacts.featNotes??[]),"Colpo Guidato: +10"];
 }
 let homing=null;
 if(input.psychicHoming){
  if(!weapon?.psychicBlade||input.conquestGuided===true||input.drunkLuck===true||input.elfAccuracy||(input.luckyRoll!==undefined&&input.luckyRoll!==""||input.luckyOpposing===true)||input.favoredDice!==undefined||input.duelistDice!==undefined||input.kenseiReroll||input.battleManeuver==="precision"||input.rapidStrike===true||replacement)throw Error("Registra Colpi a Ricerca separatamente dagli altri ritiri/correzioni del tiro.");
  const base=weaponAttackProfile(a,weapon,{wildBarbDie:input.wildBarbDie,...input,bonusFeature:channel==="bonus"?bonus:"",outcome,attackExtra:featFacts.attackModifier??0},catalog,dynamic);
  homing=homingStrike(a,{...input.psychicHoming,natural,modifier:base?.attackModifier,initialOutcome:outcome});
  if(homing.success){outcome="hit";featFacts=combatFeatAttackFacts(a,weapon,input,outcome,effectiveRoll,automaticAdvantage);featFacts.attackModifier=(featFacts.attackModifier??0)+homing.bonus;featFacts.featNotes=[...(featFacts.featNotes??[]),"Colpi a Ricerca: +"+homing.bonus];}
 }
 const drunkLuck=input.drunkLuck===true;if(drunkLuck){if(replacement||input.rapidStrike===true)throw Error("Fortuna dell’Ubriacone richiede un tiro effettivo con svantaggio.");cancelDrunkenDisadvantage(a,featFacts.roll);featFacts={...featFacts,roll:"normal",featNotes:[...(featFacts.featNotes??[]),"Fortuna dell’Ubriacone: svantaggio annullato"]};}
 let elf=null;
 if(input.elfAccuracy){
  if(replacement||input.rapidStrike===true||(input.luckyRoll!==undefined&&input.luckyRoll!==""||input.luckyOpposing===true)||input.duelistDice!==undefined||input.kenseiReroll)throw Error("Registra Precisione Elfica separatamente dagli altri ritiri del tiro.");
  const base=weaponAttackProfile(a,weapon,{wildBarbDie:input.wildBarbDie,...input,bonusFeature:channel==="bonus"?bonus:"",outcome},catalog,dynamic);
  elf=elvenAccuracy(a,{...input.elfAccuracy,ability:base?.ability,mode:featFacts.roll});
  if(natural!==null&&natural!==elf.initial)throw Error("Il d20 iniziale non corrisponde al vantaggio registrato.");
  natural=tranceDie(a,elf.selected);outcome=assassinateOutcome(assassination,natural===1?"miss":natural>=critical?"critical":input.outcome);
  featFacts=combatFeatAttackFacts(a,weapon,initialInput,outcome,effectiveRoll,automaticAdvantage);
  featFacts.featNotes=[...(featFacts.featNotes??[]),"Precisione Elfica: d20 ritirato"];
 }
 const luckyRequested=(input.luckyRoll!==undefined&&input.luckyRoll!==""||input.luckyOpposing===true);
 const luckyFeature=luckyRequested?classFeatures(a).find(f=>f.id==="lucky"):null;
 if(luckyRequested){
  if(!luckyFeature||featurePool(a,luckyFeature).available<1)throw Error("Punto fortuna non disponibile.");
  natural=tranceDie(a,luckyDie({first:natural,second:input.luckySecond,extra:input.luckyRoll,mode:input.rapidStrike===true?"normal":featFacts.roll,choice:input.luckyChoice??"extra",opposingLuck:input.luckyOpposing===true}));
  outcome=assassinateOutcome(assassination,natural===1?"miss":natural>=critical?"critical":input.outcome);
  featFacts=combatFeatAttackFacts(a,weapon,initialInput,outcome,effectiveRoll,automaticAdvantage);
  if(drunkLuck)featFacts.roll="normal";
  featFacts.featNotes=[...(featFacts.featNotes??[]),input.luckyOpposing===true?"Fortunato: punti annullati, tiro originale":"Fortunato: 1 punto fortuna"];
 }
 let favored=null;
 if(input.favoredDice!==undefined){
  const precision=input.battleManeuver==="precision"?battleAttackEffect(a,catalog,{id:"precision",dice:input.battleDice,channel,reactionTrigger,reactionOutside:input.reactionOutside,mode:input.mode,outcome,natural,battleTarget:input.battleTarget,bonusFeature:bonus,targetCreature:input.targetCreature})?.row.attackBonus:0;
  const base=weaponAttackProfile(a,weapon,{wildBarbDie:input.wildBarbDie,...input,bonusFeature:channel==="bonus"?bonus:"",outcome,attackExtra:(featFacts.attackModifier??0)+precision},catalog,dynamic);
  favored=favoredGodsAttack(a,{natural,modifier:base?.attackModifier,dice:input.favoredDice,ac:input.favoredAC,initialOutcome:outcome,finalOutcome:input.favoredOutcome,critical});
  outcome=assassinateOutcome(assassination,favored.outcome);
  featFacts=combatFeatAttackFacts(a,weapon,input,outcome,effectiveRoll,automaticAdvantage);
  if(drunkLuck)featFacts.roll="normal";
  featFacts.attackModifier=(featFacts.attackModifier??0)+favored.bonus;
  featFacts.featNotes=[...(featFacts.featNotes??[]),...(luckyFeature?["Fortunato: 1 punto fortuna"]:[]),"Prescelto dagli Dèi: +"+favored.bonus+" al tiro"];
 }
 let master=null;
 if(input.duelistDice!==undefined){
  if(luckyRequested||favored||input.battleManeuver==="precision"||input.rapidStrike===true)throw Error("Registra Maestro Duellante separatamente dagli altri ritiri o correzioni di questo tiro.");
  const base=weaponAttackProfile(a,weapon,{wildBarbDie:input.wildBarbDie,...input,bonusFeature:channel==="bonus"?bonus:"",outcome,attackExtra:featFacts.attackModifier??0},catalog,dynamic);
  if(featFacts.roll==="disadvantage"&&input.duelistDisadvantage!==true&&!exhaustionAttackDisadvantage(a,input.sourceRefs))throw Error("Lo svantaggio ancora presente annulla il nuovo vantaggio.");
  master=masterDuelistAttack(a,{natural,modifier:base?.attackModifier,dice:input.duelistDice,disadvantage:input.duelistDisadvantage===true||exhaustionAttackDisadvantage(a,input.sourceRefs),ac:input.duelistAC,initialOutcome:outcome,finalOutcome:input.duelistOutcome,critical});
  natural=master.natural;outcome=assassinateOutcome(assassination,master.outcome);
  featFacts=combatFeatAttackFacts(a,weapon,input,outcome,effectiveRoll,automaticAdvantage);
  featFacts.roll=master.roll;featFacts.featNotes=[...(featFacts.featNotes??[]),"Maestro Duellante: nuovo tiro"];
 }
 let accuracy=null;
 if(input.kenseiReroll){
  if(outcome!=="miss"||luckyRequested||favored||master||replacement||input.battleManeuver==="precision"||input.rapidStrike===true)throw Error("Precisione Infallibile richiede un mancato colpo; registra separatamente eventuali altre correzioni del tiro.");
  const base=weaponAttackProfile(a,weapon,{wildBarbDie:input.wildBarbDie,...input,bonusFeature:channel==="bonus"?bonus:"",outcome,attackExtra:featFacts.attackModifier??0},catalog,dynamic);
  accuracy=kenseiReroll(a,weapon,{...input.kenseiReroll,mode:featFacts.roll,modifier:base?.attackModifier,channel,reactionOutside:input.reactionOutside,attackMode:input.mode,critical},catalog);
  if(natural!==null&&natural!==accuracy.original)throw Error("Il tiro iniziale non coincide con il d20 registrato.");
  natural=accuracy.natural;outcome=assassinateOutcome(assassination,accuracy.outcome);
  featFacts=combatFeatAttackFacts(a,weapon,input,outcome,effectiveRoll,automaticAdvantage);
  featFacts.featNotes=[...(featFacts.featNotes??[]),"Precisione Infallibile: nuovo tiro"];
 }
 if(elixirSelf(a,"boldness")){const bonus=elixirBoldness(a,input.elixirDie);if(!bonus||natural===null)throw Error("Audacia: registra il d20 effettivo e il d4 aggiuntivo.");featFacts.attackModifier=(featFacts.attackModifier??0)+bonus;featFacts.featNotes=[...(featFacts.featNotes??[]),"Elisir di Audacia: +"+bonus];}else if(input.elixirDie!=null&&String(input.elixirDie).trim()!=="")throw Error("Elisir di Audacia non attivo.");
 const peace=input.peaceRoll?peaceSelfRoll(a,{...input.peaceRoll,outside:channel==="reaction"&&input.reactionOutside===true},"attack"):null;
 if(peace){if(natural===null)throw Error("Legame Incoraggiante: registra il d20 effettivo prima del d4.");featFacts.attackModifier=(featFacts.attackModifier??0)+peace.bonus;featFacts.featNotes=[...(featFacts.featNotes??[]),"Legame Incoraggiante: +"+peace.bonus];}
 let focus=null;
 if(input.focusedAim){
  if(luckyRequested||favored||master||accuracy||homing||guided||elf||replacement||input.battleManeuver==="precision"||input.tides||input.rapidStrike||peace||elixirSelf(a,"boldness"))throw Error("Mira Focalizzata: registra separatamente questo tiro con le altre correzioni già risolte.");
  const base=weaponAttackProfile(a,weapon,{wildBarbDie:input.wildBarbDie,...input,bonusFeature:channel==="bonus"?bonus:"",outcome,attackExtra:featFacts.attackModifier??0},catalog,dynamic);
  focus=focusedAimPlan(a,{...input.focusedAim,natural,modifier:base?.attackModifier,initialOutcome:outcome});outcome=focus.outcome;
  featFacts=combatFeatAttackFacts(a,weapon,input,outcome,effectiveRoll,automaticAdvantage);featFacts.attackModifier=(featFacts.attackModifier??0)+focus.bonus;featFacts.featNotes=[...(featFacts.featNotes??[]),"Mira Focalizzata: +"+focus.bonus];
 }
 let foeSlayer=null;
 if(input.foeSlayer){
  if(luckyRequested||favored||master||accuracy||homing||guided||elf||replacement||focus||input.battleManeuver==="precision"||input.tides||input.rapidStrike||peace||elixirSelf(a,"boldness"))throw Error("Sterminatore di Nemici: registra questo tiro separatamente dalle altre modifiche del d20.");
  const base=weaponAttackProfile(a,weapon,{wildBarbDie:input.wildBarbDie,...input,bonusFeature:channel==="bonus"?bonus:"",outcome,attackExtra:featFacts.attackModifier??0},catalog,dynamic);
  if(!base)throw Error("Sterminatore di Nemici: arma e caratteristiche effettive.");
  const named=[input.favoredFoe?.target,input.rangerRider?.target,hunterTarget,scoutTarget,horizonTarget,input.slayerTarget,input.mobileTarget,input.damageFeatTarget].filter(Boolean);
  if(named.some(target=>norm(target)!==norm(input.foeSlayer.target)))throw Error("I privilegi devono riferirsi alla stessa creatura effettivamente attaccata.");
  foeSlayer=foeSlayerPlan(a,input.foeSlayer,{natural,modifier:base.attackModifier,outcome,critical,creature:input.targetCreature!==false,outside:channel==="reaction"&&input.reactionOutside===true},[],dynamic);
  outcome=foeSlayer.outcome;
  if(foeSlayer.mode==="attack"){featFacts=combatFeatAttackFacts(a,weapon,input,outcome,effectiveRoll,automaticAdvantage);featFacts.attackModifier=(featFacts.attackModifier??0)+foeSlayer.bonus;}
  else featFacts.damageBonus=(featFacts.damageBonus??0)+foeSlayer.bonus;
  featFacts.featNotes=[...(featFacts.featNotes??[]),"Sterminatore di Nemici: "+(foeSlayer.bonus>=0?"+":"")+foeSlayer.bonus+(foeSlayer.mode==="attack"?" al tiro per colpire":" ai danni")];
 }
 let omenWeapon=null;
 if(pendingOmen){
  const base=weaponAttackProfile(a,weapon,{...input,channel,bonusFeature:channel==="bonus"?bonus:"",outcome,attackExtra:featFacts.attackModifier??0},catalog,dynamic);
  omenWeapon=cosmicOmenWeaponPlan(a,{natural,ac:input.omenAC,target:input.omenTarget,attackModifier:base?.attackModifier,critical});
  if(assassinateOutcome(assassination,omenWeapon.outcome)!==outcome)throw Error("L’esito reale non corrisponde al Presagio Cosmico applicato.");
  featFacts.attackModifier=(featFacts.attackModifier??0)+omenWeapon.modifier;featFacts.featNotes=[...(featFacts.featNotes??[]),"Presagio Cosmico "+(omenWeapon.modifier>0?"+":"")+omenWeapon.modifier];
 }
 let stroke=null;
 if(input.strokeLuck===true){
  if(legendHit)throw Error("Un solo privilegio per trasformare il mancato in colpo.");
  stroke=strokeLuckAttackPlan(a,{outcome,withinRange:input.strokeLuckInRange});
  const previous=featFacts,missFacts=combatFeatAttackFacts(a,weapon,{...input,targetDropped:false},"miss",effectiveRoll,automaticAdvantage);
  outcome=assassinateOutcome(assassination,"hit");if(strokeDrop)input={...input,targetDropped:true};
  const hitFacts=combatFeatAttackFacts(a,weapon,input,outcome,effectiveRoll,automaticAdvantage);
  featFacts={...previous,...hitFacts,roll:previous.roll,attackModifier:(previous.attackModifier??0)+(hitFacts.attackModifier??0)-(missFacts.attackModifier??0),damageBonus:(previous.damageBonus??0)+(hitFacts.damageBonus??0)-(missFacts.damageBonus??0),featNotes:[...new Set([...(previous.featNotes??[]),...(hitFacts.featNotes??[]),"Colpo di Fortuna: mancato trasformato in colpo"])]};
 }
 const held=heldWeaponTarget(a,input);if(held)outcome=heldMonsterCritical(a,held.target,held.distance,outcome);
 const deathStrike=deathStrikeEvent(a,assassination,outcome,input.deathStrike,[],dynamic);
 const pendingRapid=channel==="action"?rapidStrikePending(a,context,catalog):null,rapidChoice=input.rapidStrike===true,rapidExtra=input.rapidExtra===true,targetName=String(input.rapidTarget??"").trim();
 if(rapidChoice&&(channel!=="action"||!rapidStrikeAvailable(a,context,catalog)||featFacts.roll!=="advantage"||!targetName||targetName.length>100||rapidExtra))throw Error("Colpo Rapido richiede vantaggio su un attacco dell’azione Attacco, una creatura precisa e non può essere usato due volte nello stesso turno.");
 if(rapidExtra&&(flurry||ambush||!pendingRapid||norm(targetName)!==norm(pendingRapid.target))||pendingRapid?.required&&!rapidExtra&&!flurry)throw Error("L’attacco aggiuntivo di Colpo Rapido deve essere diretto alla stessa creatura.");
 if(rapidChoice){featFacts.roll="normal";featFacts.featNotes=[...(featFacts.featNotes??[]),"Colpo Rapido: vantaggio rinunciato, un attacco aggiuntivo"];}
 if(channel==="bonus"&&bonus==="charger"){
  const extra=chargerDamage(input.chargerDistance,outcome);
  featFacts.damageBonus=(featFacts.damageBonus??0)+extra;
  if(extra)featFacts.featNotes=[...(featFacts.featNotes||[]),"Carica: +5 danni"];
 }
 // If the player used the polearm bonus before finishing that Attack action,
 // the remaining strikes in it must still use that polearm.
 if(continuing){const pole=attackLedger(a).find(r=>r.channel==="bonus"&&r.bonusFeature==="polearm-master"&&r.triggerActionIndex===taken);if(pole&&(norm(pole.weapon)!==norm(weapon?.name)||input.mode!=="melee"))throw Error("Completa l’azione Attacco soltanto con l’arma su asta che ha attivato il talento.");}
 if(specialMark&&outcome!=="miss"){featFacts.damageBonus=(featFacts.damageBonus??0)+specialMark.extra;featFacts.featNotes=[...(featFacts.featNotes??[]),"Marchio Incrollabile: +"+specialMark.extra+" danni"]; }
 const patch={...(highBalance?.patch??{}),...(echo?.patch??{}),...gloryPatch,...redemptionPatch,...tidesPatch,...clockPatch,...(specialMark?.patch??{}),...(peace?.patch??{}),...(homing?.patch??{}),...(guided??{}),...endTranquility(a),...endShadowCloak(a),...endTrickeryCloak(a),...endMistyEscape(a),...endFadeAway(a),...endGiantCloud(a),...(hawk??{}),...(entropic?consumeEntropic(a,input.entropicTarget):{}),...(weapon&&(weapon.twoHanded||input.grip==="two")?endBladesong(a):{}),...(continuing||reserved||featureAttack||gloryPrepaid?{turno_gioco:{...turn,...(hawk?{reaction:true}:{})}}:consumeTurnAction({...a,...hawk},channel,{confusionMelee:Boolean(forcedConfusion)})),...(replacement?.patch??{})};
 if(input.elementalFangsStart===true)Object.assign(patch,elementalFangsStart({...a,...patch},{channel,weapon,mode:input.mode,continuing}));
 const fangsStrike=elementalFangsStrike({...a,...patch},weapon,{...input,channel}),fangsDamage=elementalFangsDamage({...a,...patch},{active:fangsStrike,rolls:input.elementalFangsRolls,outcome,weapon,mode:input.mode});if(fangsDamage)Object.assign(patch,fangsDamage.patch);
 if(input.clockBalance===true)patch.turno_gioco={...patch.turno_gioco,reaction:true};
 Object.assign(patch,endWildInvisibility({...a,...patch}),endLunarInvisible({...a,...patch}),endOneShadows({...a,...patch}),endRangerCamouflage({...a,...patch}),endSelfShroud({...a,...patch}));
 if(reserved){
  const remaining=turn.bonusAttack.remaining-1;
  if(remaining)patch.turno_gioco.bonusAttack={...turn.bonusAttack,key:bonus,remaining};
  else delete patch.turno_gioco.bonusAttack;
 }else if(channel==="bonus"&&bonus==="flurry"){
  Object.assign(patch,adjustClassPool(a,classFeatures(a).find(f=>f.id==="ki"),1));
  patch.turno_gioco.bonusAttack={key:"flurry",remaining:1};if(drunkenMonk(a))patch.turno_gioco.drunkenTechnique=true;
 }
 const battle=battleAttackEffect({...a,...patch},catalog,{id:input.battleManeuver,dice:input.battleDice,channel,reactionTrigger,reactionOutside:input.reactionOutside,mode:input.mode,outcome,natural,battleTarget:input.battleTarget,bonusFeature:bonus,targetCreature:input.targetCreature});
 if(battle){if(battle.feature)Object.assign(patch,adjustClassPool({...a,...patch},battle.feature,1));else if(battle.row.id==="feint")patch.turno_gioco={...patch.turno_gioco,battleFeint:{...patch.turno_gioco.battleFeint,used:true}};if(battle.row.attackBonus)featFacts.attackModifier=(featFacts.attackModifier??0)+battle.row.attackBonus;}
 const attackActions=channel!=="action"||continuing?taken:taken+1;
 if(shadowAdv)patch.turno_gioco={...patch.turno_gioco,shadowStep:false};
 const parry=channel==="action"&&!weapon?agileParryOnAttack(a,catalog):null;
 if(parry)patch.turno_gioco={...patch.turno_gioco,kenseiParry:parry};
 if(accuracy)patch.turno_gioco={...patch.turno_gioco,kenseiReroll:true};
 const kenseiShot=kenseiShotDamage(a,weapon,input.mode,outcome,input.kenseiShotDice);
 const rangerRider=rangerAttackRider(a,{...input.rangerRider,weapon,outcome,creature:input.targetCreature!==false,external:channel==="reaction"&&input.reactionOutside===true});if(rangerRider)Object.assign(patch,rangerRider.patch);
 const mercy=mercyHarm(a,{...a,...patch},{weapon,mode:input.mode,outcome,channel,bonus,rolls:input.mercyRolls,poison:input.mercyPoison,target:input.targetCreature===false?null:input.mercyTarget,outside:channel==="reaction"&&input.reactionOutside===true},[],dynamic);if(mercy)Object.assign(patch,mercy.patch);
 const astralEmpowered=astralEmpoweredDamage(a,{...input,channel},outcome);
 const giantCleave=giantCleaveDamage(a,weapon,outcome,input.giantRolls);
 const spores=sporeMeleeDamage(a,{weapon,mode:input.mode,outcome,sporeRolls:input.sporeRolls});
 const kenseiSelected=kenseiWeapon(a,weapon),kenseiMagic=kenseiSelected&&kensei(a)?.level>=6;
 if(multi)patch.turno_gioco={...patch.turno_gioco,hunterMultiattack:multi};
 const colossus=hunterColossusDamage(a,{weapon,outcome,wounded:input.targetCreature!==false&&input.hunterWounded,outside:channel==="reaction"&&input.reactionOutside===true,rolls:input.colossusDice});if(colossus)Object.assign(patch,colossus.patch);
 if(rapidChoice)patch.turno_gioco.rapidStrike={group:attackActions,target:targetName,used:false};
 else if(rapidExtra)patch.turno_gioco.rapidStrike={...turn.rapidStrike,used:true};
 const triggerActionIndex=bonus==="polearm-master"?bonusOption.groups[weapon.id]:undefined;
 const pactMagic=weapon?.pactWeapon?pactBladeAttackBonus(a,weapon,dynamic):null;
 const pactFacts=pactMagic?{pactWeapon:true,magicalAttack:true,...(pactMagic.bonus?{attackModifier:(featFacts.attackModifier||0)+pactMagic.bonus,damageBonus:outcome==="miss"?0:(featFacts.damageBonus||0)+pactMagic.bonus,featNotes:[...(featFacts.featNotes||[]),pactMagic.improved?"Arma del Patto Migliorata: +1 al tiro e ai danni":"Arma magica vincolata: +"+pactMagic.bonus+" al tiro e ai danni"]}:{})}:{};
 if(weapon&&planarMark(a)&&input.targetCreature!==false&&!horizonTarget)throw Error("Indica la creatura effettivamente attaccata per risolvere Combattente Planare.");
 if(scoutNamed)Object.assign(patch,scoutAmbushHit(a,{target:scoutTarget,outcome,creature:input.targetCreature!==false}));
 const slayerTarget=String(input.slayerTarget??"").trim(),prey=slayerPrey(a);if(weapon&&prey&&input.targetCreature!==false&&!slayerTarget)throw Error("Indica la creatura effettivamente attaccata per risolvere Preda dell’Uccisore.");if(slayerTarget&&(!monsterSlayer(a)||!weapon||input.targetCreature===false||slayerTarget.length>100))throw Error("Indica il bersaglio reale della Preda dell’Uccisore.");
 const counter=channel==="reaction"&&reactionTrigger==="slayer-counter";if(counter&&(!prey||norm(slayerTarget)!==norm(prey.target)||input.slayerSavePending!==true||!weapon))throw Error("Contrattacco dell’Uccisore: attacca la preda prima del tiro salvezza che ti impone.");
 if(input.slayerCounterConcentration===true){const rows=pendingConcentration(a);if(!counter||!rows.length)throw Error("Non c’è un tiro di concentrazione in attesa per questo contrattacco.");if(outcome!=="miss")patch.prove_concentrazione=rows.slice(1);}
 const slayer=slayerDamage(a,{target:slayerTarget,weapon,outcome,outside:channel==="reaction"&&input.reactionOutside===true,rolls:input.slayerDice});if(slayer)Object.assign(patch,slayer.patch);
 const planar=horizonTarget&&planarMark(a)&&norm(planarMark(a).target)===norm(horizonTarget)&&weapon?planarHit(a,horizonTarget,weapon,outcome,input.planarDice):null;if(planar)Object.assign(patch,planar.patch);
 const ambushDamage=ambush?gloomAmbushDamage(a,weapon,outcome,input.gloomDice):null;
 const profile=weaponAttackProfile(a,weapon,{wildBarbDie:input.wildBarbDie,...input,channel,...(planar?{damageTypeOverride:"forza"}:{}),bonusFeature:channel==="bonus"?bonus:"",outcome,attackExtra:featFacts.attackModifier??0,damageExtra:featFacts.damageBonus??0},catalog,dynamic);
 const bane=banePenalty(a,"attack",input.baneDie);if(bane){const ac=Number(input.baneAC);if(!profile||natural===null||String(input.baneAC??"").trim()===""||!Number.isInteger(ac)||ac<1||ac>100)throw Error("Anatema: registra d20 effettivo e CA del bersaglio.");const hit=natural>=critical||natural!==1&&natural+profile.attackModifier>=ac+(featFacts.coverBonus??0);if(!stroke&&!legendHit&&hit!==(outcome!=="miss"))throw Error("Anatema: esito effettivo dopo il d4, verificare totale e CA.");}

 const slowTargets=slowExternalTargets(a);if(slowTargets.length&&input.targetCreature!==false&&(!input.slowAttackTarget||input.slowAttackTarget!=="__other"&&!slowTargets.includes(input.slowAttackTarget)))throw Error("Lentezza: indica la creatura effettivamente attaccata.");let slowHit=null;if(slowedTarget(a,input.slowAttackTarget)){const ac=Number(input.slowAttackAC);if(!profile||natural===null||String(input.slowAttackAC??"").trim()===""||!Number.isInteger(ac)||ac<1||ac>100)throw Error("Lentezza: registra d20 effettivo e CA base della creatura.");const effectiveAC=ac-2+(featFacts.coverBonus??0),hit=natural>=critical||natural!==1&&natural+profile.attackModifier>=effectiveAC;if(!stroke&&!legendHit&&hit!==(outcome!=="miss"))throw Error("Lentezza: verifica esito contro CA ridotta di 2.");slowHit={target:input.slowAttackTarget,baseAC:ac,effectiveAC};}
 const curseTargets=signCurseDamageTargets(a);if(curseTargets.length&&input.targetCreature!==false&&(!input.signCurseTarget||input.signCurseTarget!=="__other"&&!curseTargets.includes(input.signCurseTarget)))throw Error("Presagio di Sventura: indica la creatura effettivamente attaccata.");const curseDamage=signCurseDamage(a,{target:input.signCurseTarget,hit:outcome!=="miss",rolls:input.signCurseRolls,die:input.signCurseDie,critical:outcome==="critical",defense:input.signCurseDefense});
 const orcFury=input.orcFuryRolls===undefined?null:orcFuryDamage({...a,...patch},weapon,profile,outcome,input.orcFuryRolls);if(orcFury)Object.assign(patch,orcFury.patch);
 const rerollRequested=input.savageRolls!==undefined||input.savageChoice!==undefined||input.savageRerolls!==undefined;
 if(rerollRequested&&(!profile?.diceCount||!savageAttackerAvailable(a,weapon,input.mode,outcome,channel,input.reactionOutside,attackLedger(a))))throw Error("Aggressore Selvaggio non disponibile per questo colpo o già utilizzato in questo turno.");
 const calculated=rerollRequested?resolveSavageWeaponDice(profile,input.damageRolls,input.damageRerolls,input.savageRolls,input.savageRerolls,input.savageChoice):profile&&input.damageRolls!==undefined&&outcome!=="miss"?resolveWeaponDice(profile,input.damageRolls,input.damageRerolls):null;
 const improvedSmite=resolveImprovedSmite(profile,input.improvedSmiteRolls,outcome);
 if(input.mortalBanish){if(!calculated?.total||outcome==="miss"||input.targetCreature===false)throw Error("Baluardo: registra i danni effettivi del colpo prima dell’esilio.");Object.assign(patch,mortalBanish({...a,...patch},{...input.mortalBanish,hit:true,damage:calculated.total},[],dynamic));}
 let spiritGhost=null;
 if(spiritGhostActive(a)&&input.targetCreature!==false&&outcome!=="miss"){spiritGhost=spiritGhostHit(a,{...input.spiritGhost,outcome,self:true});Object.assign(patch,spiritGhost.patch);}
 else if(input.spiritGhost)throw Error("Il Fantasma si applica soltanto al colpo riuscito contro una creatura.");
 const profileFacts=profile?{...(improvedSmite?{improvedSmite}:{}),...(orcFury?{orcFury:orcFury.event}:{}),...(channel==="reaction"&&reactionTrigger==="orc-fury-reaction"?{orcFuryReaction:true}:{}),...(profile.dragonClaws?{dragonClaws:true}:{}),attackAbility:profile.ability,attackProficiency:profile.proficiency,attackTotalModifier:profile.attackModifier,...(outcome!=="miss"?{damageTotalModifier:profile.damageModifier,damageFormula:profile.damageFormula}:{}),...(profile.rageBonus?{rageBonus:profile.rageBonus}:{}),...(profile.lifedrinker?{lifedrinkerDamage:profile.lifedrinker}:{}),...(calculated?{resolvedWeaponDamage:calculated.total,...(damageTalentType(a,planar?"forza":profile.damageType)==="piercer"?{weaponDamageRolls:{values:calculated.values,die:profile.die,modifier:profile.damageModifier,flat:profile.flat??0}}:{}),...(calculated.savageAttacker?{savageAttacker:calculated.savageAttacker}:{})}:{}),...(profile.styleNotes.length?{styleNotes:profile.styleNotes}:{})}:{};
 if(battle?.row.id==="precision"&&!profile)throw Error("Completa le caratteristiche per calcolare il tiro per colpire.");
 const fury=resolveDivineFury(a,{...input,channel,outcome,targetCreature:input.targetCreature!==false},attackLedger(a));if(fury)Object.assign(patch,fury.patch);
 const concentration=input.targetConcentrating===true&&outcome!=="miss"?mageSlayerConcentration(a,input.targetDamage):null;
 if(input.targetCreature===false&&(input.targetDropped===true||input.targetConcentrating===true||input.target!=="other"))throw Error("Un oggetto non ha i privilegi o le proprietà di una creatura bersaglio.");
 if(input.targetConcentrating===true&&(!hasAdvanceFeat(a,"mage-slayer")||outcome==="miss"||!concentration&&Number(input.targetDamage)!==0||String(input.targetDamage??"").trim()===""))throw Error("Registra i danni effettivi inflitti alla creatura concentrata.");
 if(channel==="reaction"&&reactionTrigger==="soul-vengeance")soulVengeanceAttack(a,{target:input.oathTarget,distance:input.oathDistance,reach:1.5+(norm(weapon?.properties).includes("portata")||norm(weapon?.properties).includes("reach")?1.5:0),attacked:input.oathAttacked});
 if(channel==="reaction"&&reactionTrigger==="retaliation")Object.assign(patch,retaliationAttack(a,{target:input.retaliationTarget,distance:input.retaliationDistance,sourceOfDamage:input.retaliationDamage}));
 Object.assign(patch,cavalierMark({...a,...patch},{target:input.cavalierMarkTarget,outcome,weapon,mode:input.mode,creature:input.targetCreature!==false}));
 Object.assign(patch,eldritchStrikeHit(a,{target:input.eldritchTarget,outcome,weapon,creature:input.targetCreature!==false}));
 Object.assign(patch,ancestralAttack(a,{target:input.ancestralTarget,outcome,creature:input.targetCreature!==false,outside:channel==="reaction"&&input.reactionOutside===true}));
 if(psychicVeilActive(a)&&input.targetCreature!==false&&outcome!=="miss"&&input.veilDamageDealt===true)Object.assign(patch,endPsychicVeil({...a,...patch},{damageDealt:true}));
 if(profile?.graveTouch)patch.turno_gioco={...patch.turno_gioco,graveTouchUsed:true};
 const undeadTarget=undeadPatron(a)&&input.targetCreature!==false&&["hit","critical"].includes(outcome)?String(input.undeadHitTarget??"").trim():"";
 if(undeadTarget.length>100)throw Error("Nome bersaglio troppo lungo.");
 if(undyingPatron(a)&&input.target==="undead"&&input.targetCreature!==false){const name=String(input.undyingTarget??"").trim();if(!name||name.length>100)throw Error("In Mezzo ai Morti: identifica il non morto bersagliato.");Object.assign(patch,undyingAggression({...a,...patch},name));}
 const smithMagic=weapon&&smithMagicWeapon(a,weapon,[],dynamic),smithTarget=smithMagic&&["hit","critical"].includes(outcome)&&input.targetCreature!==false?String(input.smithTarget??"").trim():"";
 if(smithMagic&&["hit","critical"].includes(outcome)&&input.targetCreature!==false&&(!smithTarget||smithTarget.length>100))throw Error("Pronto alla Battaglia: identifica la creatura colpita dall’arma magica.");
 const armorResult=armorHit(a,weapon,{target:input.armorTarget,outcome,creature:input.targetCreature!==false,extraRoll:input.armorExtraRoll,turnOwner:channel==="reaction"&&input.reactionOutside?"reaction":""});
 if(armorResult.patch){Object.assign(patch,armorResult.patch);patch.turno_gioco={...patch.turno_gioco,armorLightningUses:armorResult.lightningUses};}
 const wrath=genieWrath(a,{outcome,outside:channel==="reaction"&&input.reactionOutside===true,decline:input.genieWrathDecline===true});if(wrath)patch.turno_gioco={...patch.turno_gioco,genieWrath:true};
 const foeEvent=favoredFoeHit({...a,...patch},{input:input.favoredFoe,outcome,creature:input.targetCreature!==false,outside:channel==="reaction"&&input.reactionOutside===true});if(foeEvent)Object.assign(patch,foeEvent.patch);
 if(foeSlayer)patch.turno_gioco={...patch.turno_gioco,lastFoeSlayer:foeSlayer};
 if(focus){const k=classFeatures({...a,...patch}).find(r=>r.id==="ki");Object.assign(patch,adjustClassPool({...a,...patch},k,focus.points));}
 const row={...(slowHit?{slowHit}:{}),...(curseDamage?{signCurseDamage:curseDamage}:{}),...(bane?{baneDie:-bane,baneAC:Number(input.baneAC)}:{}),...(!weapon&&input.mode==="melee"&&alterSelfNatural(a)?{magicalAttack:true}:{}),...(!weapon&&input.mode==="melee"&&monkLevel2014(a)>=6?{kiEmpowered:true,magicalAttack:true}:{}),...(foeSlayer?{foeSlayer}:{}),...(focus?{focusedAim:focus}:{}),...(foeEvent?{favoredFoe:foeEvent.event}:{}),...(weapon?.battleragerSpikes?{battleragerSpikes:true,battleragerDistance:Number(input.battleragerDistance)}:{}),...(echo?.row??{}),...(spiritGhost?{spiritGhost:spiritGhost.event}:{}),...(legendHit?{legendHit:true}:{}),...(stroke?{strokeLuck:stroke.event}:{}),...(omenWeapon?{omenModifier:omenWeapon.modifier,omenTarget:omenWeapon.target,omenAC:omenWeapon.ac}:{}),...(gloryPrepaid?{gloryCounter:true}:{}),...(input.mortalBanish?{mortalBanish:patch.giuramenti_tasha_gioco.last}:{}),...(mercy?{mercyHarm:mercy.row}:{}),...(fangsStrike?{elementalFangs:true}:{}),...(fangsDamage?{elementalFangsDamage:{dice:fangsDamage.dice,total:fangsDamage.total,type:"fuoco"}}:{}),...(astral?{astralArms:true}:{}),...(astralEmpowered?{astralEmpowered}:{}),...(totemTarget?{totemTarget}:{}),...(giantCleave?{giantCleave:planar?{...giantCleave,type:"forza"}:giantCleave}:{}),...(rangerRider?.fey?{feyStrike:rangerRider.fey}:{}),...(rangerRider?.swarm?{gatheredSwarm:rangerRider.swarm}:{}),...(spores?{sporeDamage:{dice:spores.count,total:spores.damage,type:"necrotico"}}:{}),...(profile?.graveTouch?{graveTouch:profile.graveTouch}:{}),...(undeadTarget?{undeadHitTarget:undeadTarget}:{}),...(wrath?{genieWrath:wrath}:{}),...(smithTarget?{smithTarget}:{}),...(armorResult.bonus?{armorLightning:{dice:armorResult.dice,total:armorResult.bonus}}:{}),...(weapon?.armorWeapon?{armorWeapon:weapon.armorWeapon}:{}),...(archerTarget?{archerTarget}:{}),...(psychicFacts??{}),...(psychicFacts||smithMagic||weapon?.armorWeapon||weapon?.propulsionGauntlet||weapon?.wildBarbInfused||profile?.forgeBlessed||magicArrow(a,weapon)?{magicalAttack:true}:{}),...(weapon?.propulsionGauntlet?{propulsionGauntlet:true,...(input.mode==="ranged"?{returnedToHand:true,throwDistance:Number(input.giantThrowDistance)}:{})}:{}),...(homing?{psychicHoming:{rolled:homing.rolled,success:homing.success,total:homing.total}}:{}),...(input.targetCreature!==false&&phantomTarget?{phantomTarget}:{}),...(input.targetCreature!==false&&inquisitiveTarget?{inquisitiveTarget,insightfulAttack:insightfulAttack(a,inquisitiveTarget)}:{}),...(sacredWeaponBonus(a,weapon)?{magicalAttack:true,sacredWeapon:true}:{}),...(input.oathTarget&&textOathTarget(input.oathTarget)?{oathTarget:String(input.oathTarget).trim()}:{}),...(weapon?.improvised?{improvisedWeapon:true}:{}),...(input.grappleFeatTarget&&input.targetCreature!==false?{grappleFeatTarget:String(input.grappleFeatTarget).trim().slice(0,100)}:{}),...(elf?{elvenAccuracy:elf}:{}),...(weapon?.beastWeapon?{beastWeapon:weapon.beastWeapon,...(weapon.magical?{magicalAttack:true}:{}),...(beastClawExtra?{beastClawExtra:true}:{})}:{}),...(drunkenTarget?{drunkenTarget}:{}),...(drunkLuck?{drunkLuck:true}:{}),...(shadowAdv?{shadowStep:true}:{}),...(cloakAdv?{shadowCloak:true}:{}),...(reactionTrigger==="shadow-opportunist"&&channel==="reaction"?{shadowTarget:input.shadowTarget}:{}),...(kenseiSelected?{kenseiWeapon:true}:{}),...(kenseiMagic?{magicalAttack:true}:{}),...(kenseiShot?{kenseiShot}:{}),...(accuracy?{kenseiAccuracy:accuracy}:{}),...(hunterTarget?{hunterTarget}:{}),...(horde?{hordeExtra:true}:{}),...(multi?{hunterMulti:true}:{}),...(colossus?{colossusDamage:{dice:colossus.dice,total:colossus.total}}:{}),...(scoutTarget?{scoutTarget}:{}),...(counter?{slayerCounter:{target:prey.target,saveSuccess:outcome!=="miss"}}:{}),...(slayerTarget?{slayerTarget}:{}),...(slayer?{slayerDamage:{dice:slayer.dice,total:slayer.total}}:{}),...(horizonTarget?{horizonTarget}:{}),...(horizonExtra?{horizonExtra:true}:{}),...(tele!==null?{horizonTeleport:tele}:{}),...(planar?{planarDamage:{dice:planar.dice,total:planar.total,type:planar.type}}:{}),...(hawk?{hawkTarget:input.hawkTarget}:{}),...(flurry?{gloomFlurry:true}:{}),...(ambush?{gloomAmbush:ambushDamage}:{}),...(entropic?{entropicTarget:input.entropicTarget}:{}),...(hexTarget?{hexTarget}:{}),...(replacement?{portent:replacement.value}:{}),...(assassination?{assassinAttack:assassination}:{}),...(deathStrike?{deathStrike}:{}),...(master?{masterDuelist:true}:{}),...(fury?{divineFury:fury.row}:{}),...(duel?{rakishDuel:true}:{}),...(mobileTarget?{mobileTarget}:{}),...(luckyFeature?{luckyUsed:true,...(input.luckyOpposing===true?{luckyOpposing:true}:{})}:{}),...(favored?{favoredBonus:favored.bonus}:{}),...(rapidChoice?{rapidStrike:true,rapidTarget:targetName}:rapidExtra?{rapidExtra:true,rapidTarget:targetName}:{}),...(concentration?{mageSlayerConcentration:concentration}:{}),...(battle?{maneuver:battle.row}:{}),...(natural!==null?{naturalRoll:natural,...(profile?{attackTotal:natural+profile.attackModifier}: {})}:{}),weapon:weapon?.name??"Colpo senz’armi",mode:input.mode,weaponReach:1.5+(norm(weapon?.properties).includes("portata")||norm(weapon?.properties).includes("reach")?1.5:0)+(battle?.row.reachBonus??0)+giantReach(a)+astralReach(a,{...input,channel})+(fangsStrike?3:0)+(runeKnight(a)?.level>=18&&runeGiantActive(a)&&runeState(a).giant.room?1.5:0),...(profile?.damageType?{weaponDamageType:planar?"forza":profile.damageType}:{}),...featFacts,...pactFacts,...profileFacts,...(planar?{weaponDamageType:"forza"}:{}),outcome,target:input.target,...(input.targetCreature!==undefined?{targetCreature:input.targetCreature}:{}),...(input.hostileTarget!==undefined?{hostileTarget:input.hostileTarget}:{}),nearbyEnemy:input.nearbyEnemy,channel,...(channel==="action"?{attackActionIndex:attackActions}:{}),...(channel==="bonus"?{bonusFeature:bonus,...(bonus==="polearm-master"?{damageDice:outcome==="critical"?"2d4":"1d4",damageType:"contundente",triggerActionIndex}: {})}:{}),...(channel==="reaction"?{reactionOutside:input.reactionOutside,reactionTrigger,...(sentinelStops(a,reactionTrigger,outcome)?{targetSpeedZero:true}: {})}:{}),
  finesse:Boolean(weapon?.finesse),rangedWeapon:Boolean(isWeaponRanged(weapon)),meleeWeapon:Boolean(isWeaponMelee(weapon)),monkWeapon:canUseMartialArts(a,weapon,input.mode,catalog),smite:false};
 const poison=poisonerAttack(a,{...a,...patch},weapon,{outcome,creature:input.targetCreature!==false,input:input.poisonerHit});if(poison){Object.assign(patch,poison.patch);row.poisoner=poison.event;}
 if(input.longDeathDrop){
  if(!longDeathMonk(a,input.sourceRefs)||input.targetCreature===false||input.targetDropped!==true||outcome==="miss"||String(input.longDeathDrop.distance??"").trim()===""||!Number.isFinite(Number(input.longDeathDrop.distance))||Number(input.longDeathDrop.distance)<0)throw Error("Tocco della Morte: registra un colpo reale che riduce una creatura a 0 PF e la distanza.");
  if(Number(input.longDeathDrop.distance)<=1.5){const drop=longDeathDrop({...a,...patch},{...input.longDeathDrop,dropped:true,selfDamage:true,eventId:"attack:"+turn.round+":"+attackLedger(a).length},input.sourceRefs,dynamic);Object.assign(patch,drop);row.longDeathDrop={target:input.longDeathDrop.target.trim(),temporary:drop.lunga_morte_gioco.lastDrop.amount};}
 }
 if(input.damageFeatTarget&&damageTalentType(a,row.weaponDamageType)&&row.targetCreature!==false)row.damageTalentTarget=String(input.damageFeatTarget).trim().slice(0,100);
 const skulker=skulkerAttackEvent(a,{target:input.skulkerTarget,hidden:input.skulkerHidden,weapon:weapon&&isWeaponRanged(weapon)?weapon:null,mode:input.mode,outcome,creature:input.targetCreature});if(skulker){row.skulker=skulker;patch.appostato_gioco={version:1,last:skulker};}
 const giantFeat=giantStrikeUse(a,{...a,...patch},{weapon,mode:input.mode,outcome,outside:channel==="reaction"&&input.reactionOutside===true,creature:input.targetCreature!==false,input:input.giantStrike,weaponDamageType:row.weaponDamageType});if(giantFeat){Object.assign(patch,giantFeat.patch);row.giantStrike=giantFeat.event;}
 const precise=preciseStrikeUse(a,{...a,...patch},{weapon,creature:input.targetCreature!==false,outside:channel==="reaction"&&input.reactionOutside===true,outcome,rolls:input.solamniaPrecise?input.solamniaPreciseRolls??[]:null});if(precise){Object.assign(patch,precise.patch);row.solamniaPrecise=precise.event;}
 const sword=swordStrikeUse(a,{...a,...patch},{weapon,creature:input.targetCreature!==false,outside:channel==="reaction"&&input.reactionOutside===true,outcome,input:input.solamniaSword});if(sword){Object.assign(patch,sword.patch);row.solamniaSword=sword.event;}
 const talentCritical=damageTalentCritical(a,row,input.damageFeatTarget);
 if(talentCritical)patch.turno_gioco={...patch.turno_gioco,damageTalentCritical:[...(turn.damageTalentCritical??[]).filter(r=>r.key!==talentCritical.key||norm(r.target)!==norm(talentCritical.target)),talentCritical]};
 if(channel==="bonus"&&bonus==="war-priest")Object.assign(patch,adjustClassPool({...a,...patch},classFeatures(a).find(f=>f.id==="war-priest"),1));
 if(drunkLuck)Object.assign(patch,cancelDrunkenDisadvantage({...a,...patch},"disadvantage"));
 if(luckyFeature)Object.assign(patch,adjustClassPool({...a,...patch},luckyFeature,1));
 if(favored)Object.assign(patch,adjustClassPool({...a,...patch},favored.feature,1));
 if(master)Object.assign(patch,adjustClassPool({...a,...patch},master.feature,1));
 if(stroke)Object.assign(patch,adjustClassPool({...a,...patch},stroke.feature,1));
 if(omenWeapon)Object.assign(patch,recordCosmicOmenAttack(a,omenWeapon.total));
 Object.assign(patch,wildBarbThrow({...a,...patch},weapon,input.mode));
 if(patch.turno_gioco?.orcFuryReaction){patch.turno_gioco={...patch.turno_gioco};delete patch.turno_gioco.orcFuryReaction;}
 Object.assign(patch,planarTrigger(a,{...a,...patch},{kind:"attack",natural,rolled:!replacement}));
 const absorbRider=resolveAbsorbRider(a,{mode:input.mode,outcome,outside:channel==="reaction"&&input.reactionOutside===true},input.absorbRolls,{...a,...patch});if(absorbRider){Object.assign(patch,absorbRider.patch);row.absorbElements=absorbRider.event;}
 const complete={...patch,...(classState(a).active.rage&&input.targetCreature!==false&&input.hostileTarget!==false?sustainRage({...a,...patch}):{}),turno_gioco:{...patch.turno_gioco,attackAction:channel==="action"||Boolean(turn.attackAction),...(attackActions?{attackActions}:{}),unarmedAttack:Boolean(turn.unarmedAttack)||channel==="action"&&!weapon,attacks:[...attackLedger(a),row]}};
 const forcedPatch=forcedConfusion?confusionEvent({...a,...complete},forcedConfusion.id,{kind:"resolve",target:forcedConfusion.name,confirmBehavior:true,outcome}):{};return consumeSteadyAim(a,{...complete,...forcedPatch,...kiActionPatch(a,complete,channel)},channel==="reaction"&&input.reactionOutside===true);
}
// The opposing attack belongs to the table: use its already resolved d20
// or the player's new d20, without rolling for the enemy or spending a reaction.
export function resolveIncomingLucky(a,{original,extra,choice="extra",attackBonus="",opposingLuck=false}={},refs=[],dynamic){
 if(classIncapacitated(a))throw Error("Personaggio incapacitato o a 0 PF.");
 const f=classFeatures(a,refs).find(row=>row.id==="lucky");
 if(!f||featurePool(a,f).available<1)throw Error("Punto fortuna non disponibile.");
 const selected=opposingLuck===true?luckyDie({first:original,extra:"",choice:"original",mode:"normal",opposingLuck:true}):luckyDie({first:original,extra,choice,mode:"normal"});
 const bonus=String(attackBonus??"").trim();
 if(bonus&&!/^[+-]?\d+$/.test(bonus)||bonus&&Math.abs(Number(bonus))>99)throw Error("Bonus al tiro non valido.");
 const ac=combatArmorClass(a,refs,dynamic);
 const total=bonus?selected+Number(bonus):null;
 const outcome=opposingLuck===true?null:selected===1?"miss":selected===20?"hit":total!==null&&/^\d+$/.test(String(ac??"").trim())&&Number(ac)>0?total>=Number(ac)?"hit":"miss":null;
 return {selected,total,outcome,opposingLuck:opposingLuck===true,patch:adjustClassPool(a,f,1)};
}
export function stunningStrikeOptions(a,refs=[]){
 const monk=gameClassContexts(a,refs).find(c=>c.id==="monk"&&c.edition==="2014"&&c.level>=5),ki=classFeatures(a,refs).find(f=>f.id==="ki");
 if(!monk||!ki||classIncapacitated(a)||featurePool(a,ki).available<1)return [];
 return attackLedger(a).map((r,index)=>({...r,index})).filter(r=>r.targetCreature!==false&&r.mode==="melee"&&(r.meleeWeapon||r.weapon==="Colpo senz’armi")&&r.outcome!=="miss"&&!r.stunning);
}
export function stunningStrikeDC(a,refs=[],dynamic){
 const monk=gameClassContexts(a,refs).find(c=>c.id==="monk"&&c.edition==="2014"&&c.level>=5);
 const wis=Number(liveCheckScore(a,"sag",dynamic)),total=Number(a.livello);
 return monk&&Number.isInteger(wis)&&wis>=1&&wis<=30&&Number.isInteger(total)&&total>=1&&total<=20?10+Math.floor((total-1)/4)+Math.floor((wis-10)/2):null;
}
export function monkStunnedTargets(a){return turnState(a).monkStuns??[];}
export function stunningStrike(a,index,save,refs=[],{dynamic,target}={}){
 const hit=stunningStrikeOptions(a,refs).find(r=>r.index===Number(index));
 if(!["success","failure"].includes(save)||!hit)throw Error("Colpo Stordente non disponibile per questo attacco.");
 const ki=classFeatures(a,refs).find(f=>f.id==="ki"),dc=stunningStrikeDC(a,refs,dynamic),t=turnState(a);
 if(dc===null)throw Error("CD del Ki non valida.");
 const known=knownStunnedHitTarget(hit),name=typeof target==="string"?target.trim():known;
 if(target!==undefined&&(!name||name.length>100)||known&&name&&norm(known)!==norm(name))throw Error("Indica la creatura effettivamente colpita.");
 const until=Math.min(999999,t.round+1),active=monkStunnedTargets(a);
 const stuns=save==="failure"&&name?[...active.filter(r=>norm(r.target)!==norm(name)),{target:name,expiresRound:until}]:active;
 if(stuns.length>50)throw Error("Troppi bersagli storditi nel registro di turno.");
 const event={save,dc,...(name?{target:name}:{}),...(save==="failure"&&name?{expiresRound:until}:{})};
 const patch={...adjustClassPool(a,ki,1),turno_gioco:{...t,...(stuns.length?{monkStuns:stuns}:{}),attacks:attackLedger(a).map((r,i)=>i===Number(index)?{...r,stunning:event}:r)}};
 return {dc,patch:{...patch,...kiActionPatch(a,patch,hit.channel==="multiattack"?"action":hit.channel??"action",refs)}};
}
const sneakEligible=(a,r)=>r.targetCreature!==false&&r.outcome!=="miss"&&(r.finesse||r.rangedWeapon)&&r.roll!=="disadvantage"&&(r.roll==="advantage"||r.nearbyEnemy||r.rakishDuel&&swashbuckler(a)||r.insightfulAttack===true);
const sneakKey=(a,r)=>r.channel==="reaction"&&r.reactionOutside?"sneak-reaction":scoutRogue(a)?.level>=17&&r.bonusFeature==="sudden-strike"?"sneak-scout":"sneak";
export function eligibleSneak(a){return attackLedger(a).some(r=>sneakEligible(a,r));}
export function sneakCandidates(a){
 const marks=classState(a).marks,round=turnState(a).round;
 const entries=attackLedger(a),scout=scoutRogue(a)?.level>=17;
 return entries.map((r,index)=>({...r,index,key:sneakKey(a,r)})).filter(r=>{
  if(!sneakEligible(a,r)||marks[r.key]===round||r.sneakApplied)return false;
  if(!scout||r.key==="sneak-reaction")return true;
  if(!r.scoutTarget)return r.key==="sneak"&&marks["sneak-scout"]!==round;
  const other=r.key==="sneak"?"sneak-scout":"sneak";
  if(marks[other]!==round)return true;
  const prev=entries.find(x=>x.sneakApplied===other);
  return Boolean(prev?.scoutTarget&&norm(prev.scoutTarget)!==norm(r.scoutTarget));
 });
}
export function eligibleSmite(a){
 return attackLedger(a).map((r,index)=>({...r,index})).filter(r=>r.targetCreature!==false&&r.outcome!=="miss"&&r.meleeWeapon&&r.mode==="melee"&&!r.smite);
}
export function smitePatch(a,index){
 const entries=attackLedger(a);
 if(!eligibleSmite(a).some(r=>r.index===Number(index)))throw Error("Nessun colpo in mischia valido disponibile.");
 return {turno_gioco:{...turnState(a),attacks:entries.map((r,i)=>i===Number(index)?{...r,smite:true}:r)}};
}
export function smiteDice(hit,slotLevel){
 return (Math.min(5,slotLevel+1)+(["fiend","undead"].includes(hit.target)?1:0))*(hit.outcome==="critical"?2:1);
}
export function sneakDice(a,level,index){
 const r=index===undefined?attackLedger(a).find(r=>sneakEligible(a,r)):attackLedger(a)[Number(index)];
 return (Math.ceil(level/2)+inquisitiveSneakBonus(a,r))*(r?.outcome==="critical"?2:1);
}

export function reserveArcaneArrow(a,context,catalog,weapon,event){
 if(!arcaneArcher(a)||!archerBow(weapon)||classIncapacitated(a)||activePolymorph(a)||!attackRemaining(a,context,catalog)||turnState(a).arcaneShotUsed)throw Error("Serve un attacco con arco disponibile.");
 const group=currentAttackGroup(a,context,catalog),t=turnState(a),continuing=group.left>0,action=continuing?{turno_gioco:{...t}}:consumeTurnAction(a,"action"),taken=continuing?group.taken:group.taken+1;
 const row={weapon:weapon.name,mode:"ranged",roll:"normal",outcome:"miss",target:"other",targetCreature:false,finesse:false,rangedWeapon:true,meleeWeapon:false,monkWeapon:false,nearbyEnemy:false,smite:false,channel:"action",attackActionIndex:taken,foregone:true,arcaneSaveArrow:event};
 return {turno_gioco:{...action.turno_gioco,attackAction:true,attackActions:taken,arcaneShotUsed:true,attacks:[...attackLedger(a),row]}};
}
export function recordGiantFireBurst(a,context,catalog,input,refs=[]){
 const group=currentAttackGroup(a,context,catalog),t=turnState(a),cont=group.left>0;
 if(!context||context.edition!=="2014"||catalog?.edition!=="2014"||!attackRemaining(a,context,catalog)||cont&&group.entries.some(r=>r.companionAttack==="classic"))throw Error("Innesco Ustionante: sostituisci un attacco disponibile nella tua azione Attaccare.");
 const effect=giantFireBurst(a,input,refs),action=cont?{turno_gioco:{...t}}:consumeTurnAction(a,"action"),taken=cont?group.taken:group.taken+1;
 const row={weapon:"Innesco Ustionante",mode:"ranged",roll:"normal",outcome:"miss",target:"other",targetCreature:false,nearbyEnemy:false,finesse:false,rangedWeapon:false,meleeWeapon:false,monkWeapon:false,smite:false,channel:"action",attackActionIndex:taken,foregone:true,giantFireBurst:true};
 return {...effect,turno_gioco:{...action.turno_gioco,attackAction:true,attackActions:taken,attacks:[...attackLedger(a),row]}};
}
export function recordDragonBreath(a,context,catalog,input,refs=[],dynamic){
 const group=currentAttackGroup(a,context,catalog),t=turnState(a),cont=group.left>0;
 if(!context||context.edition!=="2014"||catalog?.edition!=="2014"||!attackRemaining(a,context,catalog)||cont&&group.entries.some(r=>r.dragonBreath||r.companionAttack==="classic"))throw Error("Soffio: sostituisci un solo attacco per azione Attaccare.");
 const effect=dragonBreath(a,input,refs,dynamic),action=cont?{turno_gioco:{...t}}:consumeTurnAction(a,"action"),taken=cont?group.taken:group.taken+1;
 const row={weapon:"Soffio del Drago",mode:"ranged",roll:"normal",outcome:"miss",target:"other",targetCreature:false,nearbyEnemy:false,finesse:false,rangedWeapon:false,meleeWeapon:false,monkWeapon:false,smite:false,channel:"action",attackActionIndex:taken,foregone:true,dragonBreath:true};
 return {...effect,turno_gioco:{...action.turno_gioco,attackAction:true,attackActions:taken,attacks:[...attackLedger(a),row]}};
}
// A Beast Master trades attacks, not a second independent action. The
// original PHB command leaves at most one weapon attack; the optional
// Primal Companion trades exactly one available attack.
export function reserveCompanionAttack(a,context,catalog,classic=false){
 if(!context||context.edition!=="2014"||classIncapacitated(a)||activeWildForm(a)||activePolymorph(a)||catalog?.edition!=="2014")throw Error("Attacco del compagno non disponibile.");
 const group=currentAttackGroup(a,context,catalog),t=turnState(a),remaining=attackRemaining(a,context,catalog),continuing=group.left>0;
 if(!remaining||classic&&ordinaryAttackCapacity(a,context,catalog)<2)throw Error("Serve un attacco da cedere; per la bestia classica è necessario Attacco Extra.");
 const used=continuing?group.normalEntries:[],real=used.filter(r=>!r.foregone);
 if(classic&&(used.some(r=>r.foregone||!r.meleeWeapon&&!r.rangedWeapon)||real.length>1))throw Error("Compagno del Ranger: puoi effettuare al massimo un attacco con arma mentre ordini Attacco.");
 const count=classic?Math.max(1,remaining-(real.length===0?1:0)):1;
 if(count>remaining)throw Error("Non rimangono attacchi da cedere.");
 const action=continuing?{turno_gioco:{...t}}:consumeTurnAction(a,"action"),taken=continuing?group.taken:group.taken+1;
 const rows=Array.from({length:count},()=>({weapon:"Attacco ceduto al compagno",mode:"melee",roll:"normal",outcome:"miss",target:"other",targetCreature:false,nearbyEnemy:false,finesse:false,rangedWeapon:false,meleeWeapon:false,monkWeapon:false,smite:false,channel:"action",attackActionIndex:taken,foregone:true,companionAttack:classic?"classic":"primal"}));
 return {turno_gioco:{...action.turno_gioco,attackAction:true,attackActions:taken,attacks:[...attackLedger(a),...rows]}};
}
export function battleCommandAvailable(a,context,catalog,refs=[]){
 return battleManeuverAvailable(a,catalog,"command",refs)&&!actionBlock(a,"bonus")&&attackRemaining(a,context,catalog)>0;
}
export function recordBattleCommand(a,context,catalog,input,refs=[]){
 if(currentAttackGroup(a,context,catalog).left>0&&currentAttackGroup(a,context,catalog).entries.some(r=>r.companionAttack==="classic"))throw Error("L’attacco rimanente è riservato a un’arma.");
 if(!battleCommandAvailable(a,context,catalog,refs))throw Error("Serve almeno un attacco da cedere e un’azione bonus disponibile.");
 const effect=battleCommanderEffect(a,catalog,input,refs),turn=turnState(a),group=currentAttackGroup(a,context,catalog),continuing=group.left>0;
 const action=continuing?{turno_gioco:{...turn}}:consumeTurnAction(a,"action");
 const bonus=consumeTurnAction({...a,...action},"bonus"),attackActions=continuing?group.taken:group.taken+1;
 const row={weapon:"Attacco ceduto",mode:"melee",roll:"normal",outcome:"miss",target:"other",nearbyEnemy:false,finesse:false,rangedWeapon:false,meleeWeapon:false,monkWeapon:false,smite:false,channel:"action",attackActionIndex:attackActions,foregone:true,maneuver:effect.row};
 return {...adjustClassPool({...a,...bonus},effect.feature,1),turno_gioco:{...bonus.turno_gioco,attackAction:true,attackActions,attacks:[...attackLedger(a),row]}};
}

export function recordSunBolt(a,context,catalog,input={},dynamic,refs=[]){
 if((input.channel??"action")==="action"&&currentAttackGroup(a,context,catalog).left>0&&currentAttackGroup(a,context,catalog).entries.some(r=>r.companionAttack==="classic"))throw Error("L’attacco rimanente è riservato a un’arma.");
 if(!sunSoul(a,refs)||classIncapacitated(a)||activePolymorph(a)||activeWildForm(a)||catalog?.edition!=="2014")throw Error("Dardo del Sole Radioso non disponibile.");
 const t=turnState(a),channel=input.channel??"action",group=currentAttackGroup(a,context,catalog),continuing=channel==="action"&&group.left>0;
 if(!["action","bonus"].includes(channel)||channel==="action"&&!attackRemaining(a,context,catalog)||channel==="bonus"&&t.bonusAttack?.key!=="sun-bolts"||continuing&&group.restricted&&(group.entries[0]?.pactWeapon||group.entries[0]?.foregone))throw Error("Nessun attacco di Dardo disponibile.");
 const fact=sunBoltFacts(a,input,refs,dynamic),p=channel==="bonus"||continuing?{turno_gioco:{...t}}:consumeTurnAction(a,"action"),taken=channel==="action"?(continuing?group.taken:group.taken+1):group.taken;
 if(channel==="bonus"){const remaining=t.bonusAttack.remaining-1;if(remaining)p.turno_gioco.bonusAttack={key:"sun-bolts",remaining};else delete p.turno_gioco.bonusAttack;}
 const row={weapon:"Dardo del Sole Radioso",mode:"ranged",roll:fact.mode,outcome:fact.outcome,target:"other",targetCreature:true,nearbyEnemy:false,finesse:false,rangedWeapon:false,meleeWeapon:false,monkWeapon:false,smite:false,sunBolt:true,sunTarget:fact.target,sunDamage:fact.damage,...(fact.lucky?{sunLucky:fact.lucky,luckyUsed:true,...(fact.lucky.opposingLuck?{luckyOpposing:true}:{})}:{}),...(fact.omenModifier?{omenModifier:fact.omenModifier,omenAC:fact.omenAC,omenTarget:fact.target}:{}),weaponDamageType:"radioso",naturalRoll:fact.selected,attackTotal:fact.total,channel,...(channel==="action"?{attackActionIndex:taken}:{bonusFeature:"sun-bolts"})};
 const state={...endSelfShroud(a),...endTranquility(a,refs),...endShadowCloak(a,refs),...endTrickeryCloak(a,refs),...endMistyEscape(a,refs),...endFadeAway(a),...endGiantCloud(a),...scoutAmbushHit(a,{target:fact.target,outcome:fact.outcome,creature:true},refs)};
 if(classState(a).active.rage)Object.assign(state,sustainRage(a));
 if(fact.omenModifier)Object.assign(state,recordCosmicOmenAttack(a,fact.total,refs));
 if(fact.lucky)Object.assign(state,adjustClassPool({...a,...state,...p},classFeatures(a,refs).find(r=>r.id==="lucky"),1));
 return consumeSteadyAim(a,{...state,...p,turno_gioco:{...p.turno_gioco,attackAction:channel==="action"||Boolean(t.attackAction),...(taken?{attackActions:taken}:{}),attacks:[...attackLedger(a),row]}},false,refs);
}

export function recordGrappleAttack(a,context,catalog,input,refs=[],dynamic){
 if(currentAttackGroup(a,context,catalog).left>0&&currentAttackGroup(a,context,catalog).entries.some(r=>r.companionAttack==="classic"))throw Error("L’attacco rimanente è riservato a un’arma.");
 if(!grappleTalent(a,"grappler",refs)&&!battleragerArmor(a,refs)||classIncapacitated(a)||!attackRemaining(a,context,catalog))throw Error("Presa: attacco disponibile nell’azione Attaccare.");
 const group=currentAttackGroup(a,context,catalog),continuing=group.left>0;
 if(continuing&&group.normalEntries.length>=group.ordinaryCapacity)throw Error("L’attacco aggiuntivo specifico del privilegio non può essere sostituito con una presa.");
 const result=grappleContest(a,input,refs,dynamic),turn=continuing?{turno_gioco:{...turnState(a)}}:consumeTurnAction(a,"action");
 const taken=continuing?group.taken:group.taken+1,record={weapon:"Presa",mode:"melee",roll:"normal",outcome:"miss",target:"other",targetCreature:true,nearbyEnemy:false,finesse:false,rangedWeapon:false,meleeWeapon:false,monkWeapon:false,smite:false,channel:"action",attackActionIndex:taken,foregone:true,grappleAttack:{target:result.target,success:result.success,...(result.success&&battleragerArmor(a,refs)?{spikesDamage:3,type:"perforante"}:{})}};
 return {...result.patch,...endSelfShroud(a),...(classState(a).active.rage?sustainRage(a):{}),turno_gioco:{...turn.turno_gioco,attackAction:true,attackActions:taken,attacks:[...attackLedger(a),record]}};
}

export function reservePactFamiliarAttack(a,context,catalog,input={},refs=[]){
 if(!context||context.edition!=="2014"||classIncapacitated(a)||activeWildForm(a)||activePolymorph(a)||catalog?.edition!=="2014"||!pactFamiliarReactionReady(a,refs)||input.attackConfirmed!==true)throw Error("Patto della Catena: famiglio presente, attacco effettivo e sua reazione disponibile.");
 const group=currentAttackGroup(a,context,catalog),t=turnState(a),remaining=attackRemaining(a,context,catalog),continuing=group.left>0;if(!remaining||continuing&&(group.normalEntries.length>=group.ordinaryCapacity||group.entries.some(r=>r.pactFamiliarAttack||r.companionAttack==="classic")))throw Error("Serve un attacco ordinario da cedere, una sola volta per azione Attaccare.");
 const f=invocationFeatureInfo(a,refs).familiar;if(f?.grappledTarget&&norm(f.grappledTarget)!==norm(input.target))throw Error("La Piovra non può attaccare un altro bersaglio finché tiene la presa.");const result=pactFamiliarAttackResult(a,f?.form,input.attack??{},refs),action=continuing?{turno_gioco:{...t}}:consumeTurnAction(a,"action"),taken=continuing?group.taken:group.taken+1,companion=pactFamiliarUseReaction({...a,...action},{kind:"attack",target:input.target,result},refs);
 const row={weapon:"Attacco ceduto al famiglio",mode:"melee",roll:"normal",outcome:"miss",target:"other",targetCreature:false,nearbyEnemy:false,finesse:false,rangedWeapon:false,meleeWeapon:false,monkWeapon:false,smite:false,channel:"action",attackActionIndex:taken,foregone:true,pactFamiliarAttack:true};
 return {...action,...companion,turno_gioco:{...action.turno_gioco,attackAction:true,attackActions:taken,attacks:[...attackLedger(a),row]}};
}
export function reserveStrixhavenAttack(a,context,catalog,input,refs=[]){
 if(!context||context.edition!=="2014"||classIncapacitated(a)||activeWildForm(a)||activePolymorph(a)||catalog?.edition!=="2014")throw Error("Attacco della mascotte non disponibile.");
 const group=currentAttackGroup(a,context,catalog),t=turnState(a),remaining=attackRemaining(a,context,catalog),continuing=group.left>0;if(!remaining)throw Error("Nessun attacco dell’azione Attaccare da cedere.");
 const effect=strixhavenMascotAttack(a,input,catalog,refs),action=continuing?{turno_gioco:{...t}}:consumeTurnAction(a,"action"),taken=continuing?group.taken:group.taken+1;
 const row={weapon:"Attacco ceduto alla mascotte",mode:"melee",roll:"normal",outcome:"miss",target:"other",targetCreature:false,nearbyEnemy:false,finesse:false,rangedWeapon:false,meleeWeapon:false,monkWeapon:false,smite:false,channel:"action",attackActionIndex:taken,foregone:true,strixhavenMascotAttack:true};
 return {...effect,turno_gioco:{...action.turno_gioco,attackAction:true,attackActions:taken,attacks:[...attackLedger(a),row]}};
}
