import {armorAbilityDisadvantage} from "./armorTrainingRules";
import {dodgeActive} from "./dodgeRules";
import {mindSharpenerAvailable,resolveMindSharpener,armorStrengthAvailable,spendArmorStrength,awarenessHelmet,awarenessSurpriseImmune} from "./artificerInfusions";
import {selfSlowed} from "./slowSpellRules";
import {signCurseAbilityDisadvantage} from "./bestowCurseRules";
import {banePenalty} from "./baneSpellRules";
import {levitationLandingPatch} from "./levitationRules";
import {freedomSuppressesCondition} from "./freedomSpellRules";
import {cosmicOmenCheckPending,recordCosmicOmenCheck} from "./starryForm";
import {strokeLuckFeature} from "./strokeLuck";
import {cunningHidePlan,cunningHidePatch} from "./rogueCunning";
import {paladinAuraBonus} from "./paladinAura";
import {countercharmActive} from "./bardCountercharm";
import {perceptionSense,ghostDarkvisionSees,ghostDimAsBright,devilSightSees} from "./warlockSenses";
import {actorAdvantage,actorMimicResult,alertSurpriseImmune} from "./socialFeats";
import {highSorceryBalanceAvailable,highSorceryBalance} from "./highSorceryFeats";
import {planarFlareEffects,planarTrigger} from "./planarFeats";
import {skulkerAvailable,skulkerHidePlan,skulkerHidePatch} from "./skulkerRules";
import {halflingLuckyReroll} from "./bountifulLuck";
import {wildBarbBolsterDie,wildBarbSaveEvent} from "./wildMagicBarbarian";
import {supportDieUse} from "./supportDieSpells";
import {travelSelfBonuses} from "./travelSpellRules";
import {exhaustionLevel2014} from "./exhaustionRules";
import {rangerCamouflageBonus,rangerHideCheck,rangerHideOutcome} from "./rangerBaseRules";
import {deftExpertise} from "./deftExplorer";
import {magicalGuidanceInfo} from "./optionalSorcerer";
import {crownSteadfast,crownChampionActive} from "./crownOathbreaker";
import {royalSkills,royalPersuasion,recordPurpleIndomitable} from "./purpleDragon";
import {chronurgy,temporalAwareness,chronalShiftAvailable,convergentAvailable,chronalShift,convergentFuture} from "./chronurgyRules";
import {ownDensity} from "./gravityRules";
import {echoInitiative} from "./echoKnight";
import {scribesArcanaAdvantage} from "./scribesRules";
import {expertiseOriginPlan,expertiseGrantClasses} from "./expertiseOrigins";
import {cloakActive} from "./warlockInvocationFeatures";
import {knownInvocations,invocationSkills} from "./warlockInvocations";
import {spiritCheckBonus} from "./spiritsBard";
import {lunarCheckAdvantage} from "./lunarSorcery";
import {watcherSaveAdvantage,watcherInitiative,peerlessAthlete,livingLegend} from "./tashaPaladinOaths";
import {dragonMonk,dragonPool} from "./ascendantDragonMonk";
import {mercySkills} from "./mercyMonk";
import {astralCheckAbility,astralSpiritAdvantage} from "./astralMonk";
import {totemSkills,totemBearCheck,totemEagleDim} from "./totemBarbarian";
import {otherworldlyBonus,feySkill,beguilingAdvantage,swarmCover} from "./tashaRanger";
import {tidesAvailable,spendTides,wildSurgeActive,wildPoisoned} from "./wildSorcery";
import {psychicDefense,tranceDie,restoreBalance} from "./tashaSorcery";
import {sorcererOrigin} from "./sorcererOrigins";
import {undyingPatron} from "./undeadPatrons";
import {soulArtificeSave} from "./artificerBase";
import {armorStealth} from "./artificerArmorSmith";
import {elixirSelf,elixirBoldness} from "./artificerSpecialties";
import {samuraiTraining} from "./samuraiDeath";
import {cavalier,cavalierSkill} from "./cavalier";
import {psiWarriorCover} from "./psiWarrior";
import {runeSkillAdvantage,runeToolExpertise,runeFrostBonus,runeCarried,runeGiantActive} from "./runeKnight";
import {archerSkill,archerInitiative} from "./arcaneArcher";
import {clericSkillTraining} from "./clericDomainRules";
import {peaceSelfRoll} from "./peaceCleric";
import {vigilAdvantage,consumeVigil,twilightCover} from "./twilightCleric";
import {psiKnack} from "./soulknifeRules";
import {phantomTraining,phantomTokenAdvantage} from "./phantomRules";
import {fastHandsCheck,supremeSneak,thiefInitiative} from "./thiefRules";
import {earForDeceit,eyeForDetail,steadyEye} from "./inquisitiveRules";
import {redemptionPersuasion} from "./redemptionPaladin";
import {holyNimbusSaveAdvantage} from "./paladinOathRules";
import {racialTalent} from "./racialTalentRules";
import {skillExpertise} from "./skillChefFeats";
import {mindlessRage} from "./berserkerRules";
import {silverTongue} from "./eloquenceBard";
import {drunkenSkill,cancelDrunkenDisadvantage} from "./drunkenMonk";
import {whisperDisguiseBonus} from "./whispersBard";
import {hunterChoice} from "./hunterRules";
import {scoutRogue,scoutSkills,scoutExpertise} from "./scoutRogue";
import {supernaturalDefense} from "./monsterSlayer";
import {landStride} from "./landDruid";
import {hearthCheckBonus} from "./dreamDruid";
import {spiritCheckAdvantage} from "./shepherd";
import {gloomStalker} from "./gloomStalker";
import {bladesinger,bladesongBonus} from "./bladesinger";
import {activePolymorph} from "./shapechanger";
import {stoneConSave} from "./transmuterRules";
import {spendPortent} from "./portent";
import {impostorAdvantage} from "./assassinPersonas";
import {spellResistance,abjurer} from "./abjuration";
import {activeWildForm,wildCombatTraits} from "./wildShapeRules";
import {liveCheckScore,mergedWildCheckBonus} from "./wildChecks";
import {swashbuckler,elegantManeuverPending,consumeElegantManeuver} from "./swashbuckler";
import {arcaneDeflectionAvailable,arcaneDeflectionPatch,durableMagicBonus,warMage} from "./warMagic";
import {loreBard,inspirationDie} from "./bardLore";
import {rangerFavoredEnemy,rangerTerrainExpertise} from "./rangerExploration";
import {luckyDie} from "./luckyRules";
import {beginBattleInitiative,battleCombatActive,battleCheckOptions} from "./battleMaster";
import {talismanWearer} from "./warlockPacts";
import {gameClassContexts,classFeatures,featurePool,applyClassFeature,classIncapacitated,adjustClassPool,classState,fanaticalFocusAvailable,spendFanaticalFocus} from "./classFeatures";
import {gameNumber,pendingConcentration} from "./characterPlay";
import {readStarryState,normalizeRuleName as norm} from "./transformationState";
import {classLevel} from "./advancedClassRules";
import {hasAdvanceFeat,resilientAbility} from "./abilityAdvance";
import {actionBlock,consumeTurnAction,turnState} from "./turnActions";
import {shieldMasterBonus,mageSlayerWithin} from "./combatFeats";
// D20 is the actual result read at the table. The calculation never rolls
// for the player, decides a hidden DC, or takes a saving throw for another PC.
export {skillAbilities} from "./proficiencyRules";
import {skillAbilities,knownToolKeys,permanentSkillKeys} from "./proficiencyRules";
const classSaves={barbarian:["for","cos"],bard:["des","car"],cleric:["sag","car"],druid:["int","sag"],fighter:["for","cos"],monk:["for","des"],paladin:["sag","car"],ranger:["for","des"],rogue:["des","int"],sorcerer:["cos","car"],warlock:["sag","car"],wizard:["int","sag"],artificer:["cos","int"]};
const samurai=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="fighter"&&c.edition==="2014"&&c.sub==="samurai"&&c.level>=7);
const independentSave=(a,key,refs=[])=>Boolean(classSaves[gameClassContexts(a,refs)[0]?.id]?.includes(key)||resilientAbility(a)===key||classLevel(a,"monk",refs)>=14||key==="sag"&&classLevel(a,"rogue",refs)>=15);
export const initiativeSurpriseImmune=(a,refs=[])=>alertSurpriseImmune(a,refs)||awarenessSurpriseImmune(a,refs);
export function samuraiSaveOptions(a,refs=[]){
 if(!samurai(a,refs)||!independentSave(a,"sag",refs)||classState(a).items["samurai-save"]?.length)return [];
 return ["int","car"].filter(k=>!independentSave(a,k,refs));
}
export function learnSamuraiSave(a,key,refs=[]){
 if(!samuraiSaveOptions(a,refs).includes(key))throw Error("Scegli un tiro salvezza consentito da Cortigiano Elegante.");
 const s=classState(a);
 return {privilegi_classe_gioco:{...s,items:{...s.items,"samurai-save":[key]}}};
}
export function ironMindOptions(a,refs=[]){if(gloomStalker(a,refs)?.level<7||!gloomStalker(a,refs)||!independentSave(a,"sag",refs)||classState(a).items["iron-mind"]?.length)return [];return ["int","car"].filter(k=>!independentSave(a,k,refs));}
export function learnIronMind(a,key,refs=[]){if(!ironMindOptions(a,refs).includes(key))throw Error("Scegli una nuova competenza consentita da Mente di Ferro.");const s=classState(a);return {privilegi_classe_gioco:{...s,items:{...s.items,"iron-mind":[key]}}};}
const ironMindSave=(a,key,refs=[])=>Boolean(gloomStalker(a,refs)?.level>=7&&(key==="sag"||classState(a).items["iron-mind"]?.includes(key)));
const samuraiSave=(a,key,refs=[])=>Boolean(samurai(a,refs)&&(classState(a).items["samurai-save"]?.includes(key)||key==="sag"&&!independentSave(a,"sag",refs)));
const aliases={for:"forza",des:"destrezza",cos:"costituzione",int:"intelligenza",sag:"saggezza",car:"carisma"};
const readList=v=>Array.isArray(v)?v:typeof v==="string"?v.split(/[,;\n]/):[];
const names=v=>readList(v).map(r=>norm(typeof r==="string"?r:r?.nome||r?.name)).filter(Boolean);
const mod=s=>Math.floor((s-10)/2);
// Base inherited save modifier (without conditions or situational bonuses).
// Separate creatures such as an Echo use this numeric modifier without
// performing the owning character's save or spending its resources.
function savingThrowProficient(a,key,refs=[]){
 const list=names(a.tiri_salvezza);
 return Boolean(key==="cos"&&stoneConSave(a,refs)||independentSave(a,key,refs)||samuraiSave(a,key,refs)||ironMindSave(a,key,refs)||list.includes(key)||list.includes(aliases[key]));
}
export function baseSavingThrowBonus(a,key,refs=[],dynamic){
 if(!Object.hasOwn(aliases,key)||!gameClassContexts(a,refs).length||gameClassContexts(a,refs).some(c=>c.edition!=="2014"))return null;
 const level=gameNumber(a.livello,20),score=gameNumber(liveCheckScore(a,key,dynamic),30);if(!level||!score)return null;
 const proficiency=2+Math.floor((level-1)/4),own=savingThrowProficient(a,key,refs),ability=mod(score);
 const merged=mergedWildCheckBonus(a,"save",key,null,{own,ownBonus:own?proficiency:0,abilityModifier:ability});
 return {ability,proficiency:merged.bonus,total:ability+merged.bonus};
}
const has=(list,key)=>list.includes(norm(key));
const checkProfs=(a,refs=[])=>[...royalSkills(a,refs).map(norm),...invocationSkills(a,refs).map(norm),...totemSkills(a,refs).map(norm),...(feySkill(a,refs)?[feySkill(a,refs)]:[]),...(samuraiTraining(a,refs)?.kind==="skill"?[norm(samuraiTraining(a,refs).name)]:[]),...(cavalierSkill(a,refs)?[norm(cavalierSkill(a,refs))]:[]),...(archerSkill(a,refs)?[norm(archerSkill(a,refs))]:[]),...(phantomTraining(a,refs)?.kind==="skill"?[phantomTraining(a,refs).key]:[]),...scoutSkills(a,refs),...clericSkillTraining(a,refs).skills.map(norm),...drunkenSkill(a,refs),...mercySkills(a,refs),...names(a.competenze),...names(a.abilita),...names(a.competenze_abilita),...(bladesinger(a)?["intrattenere"]:[]),...(Array.isArray(a.effetti_attivi)?a.effetti_attivi.filter(r=>r.id==="tf:knowledge-skill").map(r=>norm(r.note)):[])];
export function expertiseLimit(a,refs=[]){
 const rogue=classLevel(a,"rogue",refs),bard=classLevel(a,"bard",refs);
 return (rogue>=6?4:rogue>=1?2:0)+(bard>=10?4:bard>=3?2:0);
}
function rawExpertiseOptions(a,refs=[]){
 const prof=checkProfs(a,refs);
 return [...Object.keys(skillAbilities).filter(s=>has(prof,s)),...(classLevel(a,"rogue",refs)>=1&&knownToolKeys(a,refs).includes("arnesi da scasso")?["Arnesi da Scasso"]:[])];
}
export function expertiseOptions(a,refs=[]){
 const standard=gameClassContexts(a,refs).some(c=>c.edition==="2014");
 return rawExpertiseOptions(a,refs).filter(s=>!scoutExpertise(a,s,refs)&&!clericSkillTraining(a,refs).expertise.some(k=>norm(k)===norm(s))&&!skillExpertise(a).some(k=>norm(k)===norm(s))&&(!standard||norm(s)==="arnesi da scasso"||permanentSkillKeys(a,refs).includes(norm(s))));
}
export function learnedExpertise(a,refs=[]){
 const values=names(a.maestria_abilita);
 return [...new Set(values)].filter(s=>rawExpertiseOptions(a,refs).some(k=>norm(k)===s)).slice(0,expertiseLimit(a,refs));
}
export function learnExpertise(a,skill,refs=[],origin){
 const current=learnedExpertise(a,refs),k=norm(skill);
 if(current.length>=expertiseLimit(a,refs)||!expertiseOptions(a,refs).some(s=>norm(s)===k)||current.includes(k))throw Error("La Maestria richiede una competenza già posseduta e una scelta disponibile.");
 if(!gameClassContexts(a,refs).some(c=>c.edition==="2014"))return {maestria_abilita:[...current,k]};
 const p=expertiseOriginPlan(a,undefined,refs),grants=expertiseGrantClasses(a,k,refs),selected=origin|| (grants.length===1?grants[0].id:"");
 if(!grants.some(c=>c.id===selected))throw Error(grants.length>1?"Scegli da quale classe acquisisci questa Maestria.":"Nessuna scelta di Maestria disponibile per questa classe.");
 return {maestria_abilita:[...p.keys,k],maestria_origini:{...p.certain,[k]:selected}};
}
export function flashAvailable(a,refs=[]){
 const f=classFeatures(a,refs).find(r=>r.id==="flash");
 try{return Boolean(f&&!classIncapacitated(a)&&!actionBlock(a,"reaction")&&featurePool(a,f).available>0);}catch{return false;}
}
export function luckyAvailable(a,refs=[]){const f=classFeatures(a,refs).find(r=>r.id==="lucky");try{return Boolean(f&&!classIncapacitated(a)&&featurePool(a,f).available>0);}catch{return false;}}
// Derive advantage sources from rules and actual table events, then select
// the correct natural die. Opposite sources cancel; multiple sources do not stack.
const conditionNames=a=>names((Array.isArray(a.effetti_attivi)?a.effetti_attivi:[]).filter(r=>r.kind==="condition"&&!freedomSuppressesCondition(a,r)).map(r=>r.name));
export function checkRollMode(a,{kind,ability,skill,externalMode="normal",visibleDanger=false,fearSourceVisible=false,against="",concentration=false,againstSpell=false,spellCasterType="",impostorDetection=false,actorImpersonation=false,actorMimic=null,spellCasterDistance="",secretDoor=false,trap=false,rangerPurpose="",rangerEnemyType="",rangerEnemyRace="",magicalPlants=false,formSense="",borrowedSense=false,darknessOnly=false,darknessNonmagical=false,darknessDistance="",detectCreature=false,grappleEscape=false,passive=false,inquisitiveMovement=null,thiefMovement=null,tides=false,clockBalance=false,wildSight=false,totemPurpose="",dimLight=false}={},refs=[],dynamic){
 const key=kind==="skill"?skillAbilities[skill]:kind==="initiative"?"des":ability;
 if(!["normal","advantage","disadvantage"].includes(externalMode))throw Error("Circostanze del tiro non riconosciute.");
 let automaticFailure="";
 const advantage=[],disadvantage=[],conditions=conditionNames(a),hasCondition=(...values)=>values.some(s=>conditions.includes(s));
 if(armorAbilityDisadvantage(a,key,dynamic,refs))disadvantage.push("Armatura o scudo senza competenza");
 if(signCurseAbilityDisadvantage(a,kind,kind==="skill"?skillAbilities[skill]:kind==="initiative"?"des":ability))disadvantage.push("Presagio di Sventura");
 const flare=planarFlareEffects(a,refs);if(kind!=="save"&&flare.checkDisadvantage)disadvantage.push("Furia del Bagliore Caotico");if(kind==="save"&&key==="sag"&&flare.wisdomSaveDisadvantage)disadvantage.push("Venti Urlanti");
 if(kind==="save"&&key==="cos"&&phantomTokenAdvantage(a,refs))advantage.push("Pegni dei Defunti");
 if(kind==="skill"&&norm(skill)==="arcano"&&scribesArcanaAdvantage(a,refs))advantage.push("Comunione con il Testo");
 if(supremeSneak(a,{kind,skill,thiefMovement},refs))advantage.push("Furtività Suprema");
 if(steadyEye(a,{kind,skill,inquisitiveMovement},refs))advantage.push("Occhio di Lince");
 if(formSense&&!["hearing","smell","sight"].includes(formSense))throw Error("Senso della prova non riconosciuto.");
 if(kind==="skill"&&["percezione","indagare"].includes(norm(skill)))automaticFailure=perceptionSense(a,{formSense,borrowedSense,darknessOnly,darknessNonmagical,darknessDistance},refs);
 if(kind==="skill"&&norm(skill)==="percezione"&&wildCombatTraits(a).acuteSenses.includes(formSense)){
  const blockedSense=formSense==="hearing"&&hasCondition("assordato","assordata","deafened")||formSense==="sight"&&hasCondition("accecato","accecata","blinded");
  if(blockedSense)automaticFailure="La prova fallisce automaticamente: il senso richiesto non è disponibile.";
  else advantage.push("Sensi acuti della forma");
 }
 if(key==="for"&&kind!=="initiative"){const density=ownDensity(a,refs);if(density==="light")disadvantage.push("Regolare Densità");if(density==="heavy")advantage.push("Regolare Densità");}
 if(kind==="save"&&crownSteadfast(a,against,refs))advantage.push("Spirito Incrollabile");
 if(kind==="save"&&key==="sag"&&crownChampionActive(a,refs))advantage.push("Campione Esemplare");
 if(watcherSaveAdvantage(a,kind,key,refs))advantage.push("Volontà delle Sentinelle");
 if(peerlessAthlete(a,refs)&&kind==="skill"&&["atletica","acrobazia"].includes(norm(skill)))advantage.push("Atleta Impareggiabile");
 if(livingLegend(a,refs)&&kind!=="save"&&kind!=="initiative"&&key==="car")advantage.push("Leggenda Vivente");
 if(lunarCheckAdvantage(a,kind,skill,refs))advantage.push("Potenziamento Lunare");
 if(astralSpiritAdvantage(a,kind,skill,refs))advantage.push("Saggezza dello Spirito");
 if(kind==="skill"&&norm(skill)==="acrobazia"&&bladesongBonus(a,refs,dynamic))advantage.push("Melodia della Lama");
 const spiritAdvantage=spiritCheckAdvantage(a,{kind,ability:key,skill,detectCreature},refs);if(spiritAdvantage)advantage.push(spiritAdvantage);
 if(wildSight===true&&kind==="skill"&&norm(skill)==="percezione"&&wildSurgeActive(a,"thirdEye",refs))advantage.push("Terzo occhio dell’impulso");
 if(!passive&&tides===true){if(!tidesAvailable(a,refs))throw Error("Onde di Caos non disponibile.");advantage.push("Onde di Caos");}
 if(kind==="save"&&["charm","fear"].includes(against)&&beguilingAdvantage(a,refs))advantage.push("Scambio Seducente");
 if(kind==="save"&&["charm","fear"].includes(against)&&psychicDefense(a,refs))advantage.push("Difese Psichiche");
 if(totemBearCheck(a,kind,key,totemPurpose,refs))advantage.push("Aspetto dell’Orso");
 const ghostLight={formSense,borrowedSense,dimLight,darknessOnly,darknessNonmagical,darknessDistance};
 if(kind==="skill"&&norm(skill)==="percezione"&&((dimLight===true&&!ghostDimAsBright(a,ghostLight,refs))||(formSense==="sight"&&!borrowedSense&&ghostDarkvisionSees(a,ghostLight,refs)&&!devilSightSees(a,ghostLight,refs)))&&!totemEagleDim(a,kind,skill,refs)&&!skulkerAvailable(a,refs))disadvantage.push("Luce fioca");
 if(externalMode==="advantage")advantage.push("Circostanze al tavolo");
 if(externalMode==="disadvantage")disadvantage.push("Circostanze al tavolo");
 const heavy=!activeWildForm(a)&&dynamic?.status==="ready"&&dynamic.rows?.some(r=>r.kind==="armor"&&r.armorCategory==="heavy");
 const barb=classLevel(a,"barbarian",refs),active=classState(a).active;
 if(barb&&active.rage&&!heavy&&key==="for"&&kind!=="initiative")advantage.push("Ira");
 if(!passive&&elegantManeuverPending(a,kind,skill,refs))advantage.push("Manovra Elegante");
 if(kind==="save"&&against==="fall-from-mount"&&cavalier(a,refs))advantage.push("Nato in Sella");
 if(kind==="skill"&&norm(skill)==="furtivita"){if(armorStealth(a,refs))advantage.push("Armatura Infiltratore");if(!activeWildForm(a)&&dynamic?.status==="ready"&&dynamic.rows?.some(r=>r.kind==="armor"&&r.stealthDisadvantage===true))disadvantage.push("Armatura indossata");}
 if(kind==="skill"&&runeSkillAdvantage(a,skill,refs))advantage.push("Runa del Gigante");
 if(kind==="save"&&against==="disease"&&undyingPatron(a,refs))advantage.push("In Mezzo ai Morti");
 if(kind==="save"&&against==="poison"&&runeCarried(a,"hill",refs))advantage.push("Runa della Collina");
 if(kind!=="initiative"&&key==="for"&&runeGiantActive(a,refs))advantage.push("Potenza del Gigante");
 if(kind==="initiative"&&vigilAdvantage(a,refs))advantage.push("Benedizione Vigile");
 if(kind==="initiative"&&awarenessHelmet(a,refs))advantage.push("Elmo della Consapevolezza");
 if(barb>=7&&kind==="initiative")advantage.push("Istinto Ferino");
 if(kind==="initiative"&&scoutRogue(a,refs)?.level>=13)advantage.push("Maestro di Imboscate");
 if(kind==="save"&&against==="poison"&&racialTalent(a,"infernal-constitution",refs))advantage.push("Costituzione Infernale");
 if(kind==="skill"&&grappleEscape&&["atletica","acrobazia"].includes(norm(skill))&&racialTalent(a,"squat-nimbleness",refs))advantage.push("Agilità Tarchiata");
 if(kind==="save"&&against==="fear"&&hunterChoice(a,"steel",refs))advantage.push("Volontà d’Acciaio");
 if(barb>=2&&kind==="save"&&key==="des"&&visibleDanger&&!classIncapacitated(a)&&!hasCondition("accecato","accecata","assordato","assordata","blinded","deafened"))advantage.push("Percezione del Pericolo");
 if(kind==="save"&&["charm","fear"].includes(against)&&countercharmActive(a,refs)&&!hasCondition("assordato","assordata","deafened"))advantage.push("Controfascino");
 if(actorAdvantage(a,{kind,skill,actorImpersonation,actorMimic},refs))advantage.push("Attore");
 if(impostorAdvantage(a,{kind,skill,impostorDetection},refs))advantage.push("Impostore");
 if(kind==="save"&&againstSpell===true&&holyNimbusSaveAdvantage(a,spellCasterType,refs))advantage.push("Nube Sacra");
 if(kind==="save"&&againstSpell===true&&!concentration&&spellResistance(a,refs))advantage.push("Resistenza agli Incantesimi");
 if(kind==="save"&&mageSlayerWithin(a,spellCasterDistance))advantage.push("Sterminatore di Maghi");
 if(gameClassContexts(a,refs).some(c=>c.edition==="2014")&&hasAdvanceFeat(a,"dungeon-delver")&&(kind==="save"&&trap===true||kind==="skill"&&secretDoor===true&&["percezione","indagare"].includes(norm(skill))))advantage.push("Esperto di Dungeon");
 if(rangerFavoredEnemy(a,{kind,key,skill,rangerPurpose,rangerEnemyType,rangerEnemyRace},refs))advantage.push("Nemico Prescelto");
 if(kind==="save"&&magicalPlants===true&&landStride(a,refs))advantage.push("Andatura sul Territorio");
 if(kind==="save"&&concentration&&hasAdvanceFeat(a,"war-caster"))advantage.push("Incantatore da Guerra");
 if(kind!=="save"&&key==="car"&&cloakActive(a,refs)){if(kind==="skill"&&norm(skill)==="intimidire")advantage.push("Mantello di Mosche");else disadvantage.push("Mantello di Mosche");}
 if(kind==="save"&&key==="cos"&&concentration&&knownInvocations(a,refs).includes("eldritch-mind"))advantage.push("Mente Occulta");
 if(kind==="save"&&key==="des"&&dodgeActive(a,refs,dynamic))advantage.push("Schivare");
 if(kind==="save"&&key==="des"&&hasCondition("trattenuto","trattenuta","restrained"))disadvantage.push("Trattenuto");
 if(kind!=="save"&&(hasCondition("avvelenato","avvelenata","poisoned")||wildPoisoned(a,refs)))disadvantage.push("Avvelenato");
 if(!mindlessRage(a,refs)&&kind!=="save"&&fearSourceVisible&&hasCondition("spaventato","spaventata","frightened"))disadvantage.push("Spaventato");
 const exhaustion=exhaustionLevel2014(a,refs);
 if(exhaustion!==null&&(kind==="save"?exhaustion>=3:exhaustion>=1))disadvantage.push("Indebolimento");
 const mode=advantage.length&&disadvantage.length?"normal":advantage.length?"advantage":disadvantage.length?"disadvantage":"normal";
 if(clockBalance===true&&!passive){restoreBalance(a,{self:true,mode,beforeRoll:true},refs);return {mode:"normal",advantage,disadvantage,balanceOriginal:mode,...(automaticFailure?{automaticFailure}:{})};}
 return {mode,advantage,disadvantage,...(automaticFailure?{automaticFailure}:{})};
}
export function checkFeatureOptions(a,kind,refs=[],catalog,skill){
 if(classIncapacitated(a))return [];
 const allowed=classFeatures(a,refs).filter(f=>f.id==="dark-luck"||f.id==="favored-gods"&&kind==="save"||f.id==="stroke-luck"&&kind!=="save"&&kind!=="initiative"&&Boolean(strokeLuckFeature(a,refs))||f.id==="indomitable"&&kind==="save"||f.id==="talisman"&&["ability","skill","tool"].includes(kind)&&talismanWearer(a,refs)==="self"||f.id==="invocation-talisman-protection"&&kind==="save"&&talismanWearer(a,refs)==="self");
 const result=allowed.filter(f=>{try{return featurePool(a,f).available>0;}catch{return false;}}).map(f=>({...f,die:f.id==="dark-luck"?10:f.id==="favored-gods"?8:f.id==="indomitable"?20:["talisman","invocation-talisman-protection"].includes(f.id)?4:0,needsFailure:f.id!=="dark-luck"}));
 if(kind!=="save"&&highSorceryBalanceAvailable(a,refs))result.push({id:"sorcery-balance",label:"Equilibrio Magico · d20 fino a 9 diventa 10",die:0,needsFailure:false});
 if(["ability","skill","tool"].includes(kind)&&magicalGuidanceInfo(a,refs)?.available)result.push({id:"magical-guidance",label:"Guida Magica",resourceId:"sorcery",die:20,needsFailure:true});
 if(kind!=="initiative"&&chronalShiftAvailable(a,refs))result.push({id:"chrono-shift",label:"Deviazione Cronale",die:20,needsDC:true});
 if(kind!=="initiative"&&convergentAvailable(a,refs))result.push({id:"chrono-success",label:"Futuro Convergente · successo",die:0,needsDC:true},{id:"chrono-failure",label:"Futuro Convergente · fallimento",die:0,needsDC:true});
 if(kind==="save"&&livingLegend(a,refs)&&!actionBlock(a,"reaction"))result.push({id:"legend-reroll",label:"Leggenda Vivente",die:20,needsFailure:true});
 if(kind==="skill"&&["persuasione","intimidire"].includes(norm(skill))&&dragonMonk(a,refs)&&dragonPool(a,"dragon-presence",refs)?.pool.available&&!actionBlock(a,"reaction"))result.push({id:"dragon-presence",label:"Presenza Draconica",die:20,needsFailure:true});
 if(kind==="save"&&fanaticalFocusAvailable(a,refs))result.push({id:"fanatical-focus",label:"Concentrazione Fanatica",die:20,needsFailure:true});
 if(kind==="save"&&arcaneDeflectionAvailable(a,refs))result.push({id:"arcane-deflection",label:"Deviazione Arcana",die:0,needsFailure:true});
 const lore=loreBard(a,refs),inspiration=classFeatures(a,refs).find(f=>f.id==="inspiration");
 if(lore?.level>=14&&["skill","ability","tool","initiative"].includes(kind)&&inspiration){try{if(featurePool(a,inspiration).available>0)result.push({id:"peerless-skill",label:"Abilità Impareggiabile",resourceId:"inspiration",die:inspirationDie(lore.level),needsFailure:false});}catch{}}
 const ki=classFeatures(a,refs).find(f=>f.id==="ki");
 if(kind==="save"&&classLevel(a,"monk",refs)>=14&&ki){try{if(featurePool(a,ki).available>0)result.push({id:"diamond-soul",label:"Anima Adamantina",resourceId:"ki",die:20,needsFailure:true});}catch{/* conflicting ki resource remains blocked */}}
 return [...result,...battleCheckOptions(a,kind,skill,catalog,refs)];
}
// Passive checks use the same skills and proficiency bonus as active checks,
// but never roll, spend a resource or set combat state. Observant applies to
// the two named passive checks, not their rolled equivalents.
export function passiveSkillCheck(a,skill,options={},refs=[],dynamic){
 const contexts=gameClassContexts(a,refs),key=skillAbilities[skill];
 const level=gameNumber(a.livello,20),score=gameNumber(liveCheckScore(a,key,dynamic),30);
 if(!key||!level||!score||!contexts.length||contexts.some(c=>c.edition!=="2014"))return null;
 const prof=2+Math.floor((level-1)/4),own=has(checkProfs(a,refs),skill),expert=own&&(royalPersuasion(a,skill,refs)||deftExpertise(a,skill,refs)||scoutExpertise(a,skill,refs)||clericSkillTraining(a,refs).expertise.some(s=>norm(s)===norm(skill))||skillExpertise(a).some(s=>norm(s)===norm(skill))||learnedExpertise(a,refs).includes(norm(skill)));
 const terrain=own&&rangerTerrainExpertise(a,{kind:"skill",key,rangerTerrain:options.rangerTerrain},refs);
 const parts=[{label:aliases[key],value:mod(score)}];
 const trace=norm(skill)==="furtivita"?travelSelfBonuses(a,refs).stealth:0;if(trace)parts.push({label:"Passare Senza Tracce",value:trace});
 const camouflage=rangerCamouflageBonus(a,"skill",skill,refs);if(camouflage)parts.push({label:"Nascondersi in Piena Vista",value:camouflage});
 if(key==="car"&&otherworldlyBonus(a,refs))parts.push({label:"Fascino Ultraterreno",value:otherworldlyBonus(a,refs)});
 const merged=mergedWildCheckBonus(a,"skill",key,skill,{own,ownBonus:own?prof*(expert||terrain?2:1):0,abilityModifier:mod(score)});
 if(merged.proficient)parts.push({label:merged.form?"Competenza della forma":expert?"Maestria":terrain?"Esploratore Nato":"Competenza",value:merged.bonus});
 else {
  const champion=contexts.some(c=>c.id==="fighter"&&c.level>=7&&["campione","champion"].includes(c.sub))&&["for","des","cos"].includes(key);
  if(champion||classLevel(a,"bard",refs)>=2)parts.push({label:champion?"Atleta Straordinario":"Factotum",value:champion?Math.ceil(prof/2):Math.floor(prof/2)});
 }
 if(norm(skill)==="persuasione"&&samurai(a,refs)){
  const wis=gameNumber(liveCheckScore(a,"sag",dynamic),30);
  if(wis)parts.push({label:"Cortigiano Elegante",value:mod(wis)});
 }
 if(hasAdvanceFeat(a,"observant")&&["percezione","indagare"].includes(norm(skill)))parts.push({label:"Osservatore",value:5});
 const peace=redemptionPersuasion(a,"skill",skill,refs);if(peace)parts.push({label:"Emissario di Pace",value:peace});
 const hearth=hearthCheckBonus(a,"skill",skill,refs);if(hearth)parts.push({label:"Focolare",value:hearth});
 const rule=checkRollMode(a,{...options,kind:"skill",skill,passive:true},refs,dynamic);
 if(rule.automaticFailure)return null;
 if(rule.mode!=="normal")parts.push({label:rule.mode==="advantage"?"Vantaggio":"Svantaggio",value:rule.mode==="advantage"?5:-5});
 return {total:10+parts.reduce((sum,r)=>sum+r.value,0),parts,rule};
}
export function resolveCheck(a,{kind,ability,skill,tool,halflingReroll,wildBarbDie="",supportDieRoll="",baneDie="",spiritCheckRoll="",roll,second="",externalMode="normal",visibleDanger=false,fearSourceVisible=false,against="",concentration=false,againstSpell=false,spellCasterType="",abjurationCheck=false,impostorDetection=false,actorImpersonation=false,actorMimic=null,flash=false,luckyRoll="",keepOriginal=false,luckyChoice,checkFeature="",featureRoll="",featureRerollDie="selected",dc="",saveTargets="",spellCasterDistance="",secretDoor=false,trap=false,rangerPurpose="",rangerEnemyType="",rangerEnemyRace="",rangerTerrain="",magicalPlants=false,formSense="",borrowedSense=false,darknessOnly=false,darknessNonmagical=false,darknessDistance="",detectCreature=false,shroudTargets=[],portent=null,slayerDefenseTarget="",slayerDefenseDie="",slayerGrappleEscape=false,grappleEscape=false,whisperDetection=false,drunkLuck=false,lieDetection=false,detailPurpose="",inquisitiveMovement=null,thiefMovement=null,fastHandsPurpose="",thiefSurprised,psychicKnack=null,peaceRoll=null,elixirDie="",dragonInteraction=false,tides=false,clockBalance=false,wildSight=false,totemPurpose="",dimLight=false,astralWisdom=false,rangerHide=null,skulkerHide=null,cunningHide=null,armorStrength=false},refs=[],dynamic,catalog){
 if(activePolymorph(a))throw Error("Usa le prove della forma di Metamorfosi.");
 const contexts=gameClassContexts(a,refs);
 if(!Array.isArray(shroudTargets)||shroudTargets.length&&checkFeature!=="arcane-deflection")throw Error("Sudario di Deviazione richiede Deviazione Arcana.");
 if(!contexts.length||contexts.some(c=>c.edition!=="2014"))throw Error("Regole della scheda non riconosciute.");
 if(!["skill","save","ability","initiative","tool"].includes(kind))throw Error("Tipo di tiro non valido.");
 const key=kind==="skill"?skillAbilities[skill]:kind==="initiative"?"des":ability;
 if(!Object.hasOwn(aliases,key))throw Error("Scegli una caratteristica.");
 const strengthArmor=armorStrength===true?armorStrengthAvailable(a,{kind,key},refs,dynamic):null;if(typeof armorStrength!=="boolean"||armorStrength&&!strengthArmor)throw Error("Armatura della Forza Magica non disponibile per questa prova.");
 if(portent&&(String(roll??"").trim()||String(second??"").trim()||luckyRoll!==""||checkFeature||tides||clockBalance))throw Error("Scegli Portento prima di tirare, senza altri ritiri o correzioni del d20.");
 const replacement=portent?spendPortent(a,{...portent,self:true,kind:kind==="save"?"save":"ability"},refs):null;
 if(rangerHide&&(kind!=="skill"||norm(skill)!=="furtivita"))throw Error("Nascondersi richiede una prova di Furtività.");
 const hiding=rangerHideCheck(a,rangerHide??{},refs);
 if(skulkerHide&&(rangerHide||kind!=="skill"||norm(skill)!=="furtivita"))throw Error("Appostato richiede una singola prova di Furtività.");
 const skulker=skulkerHidePlan(a,skulkerHide,refs);
 if(cunningHide&&(rangerHide||skulkerHide||kind!=="skill"||norm(skill)!=="furtivita"))throw Error("Azione Scaltra: registra una sola prova di Furtività per nasconderti.");
 const cunning=cunningHidePlan(a,cunningHide,refs);
 const fast=fastHandsCheck(a,{kind,skill,tool,purpose:fastHandsPurpose},refs,catalog);
 const ear=earForDeceit(a,{kind,skill,lieDetection},refs),detail=eyeForDetail(a,{kind,skill,detailPurpose},refs);
 let d20=replacement?replacement.value:gameNumber(roll,20);const s=gameNumber(liveCheckScore(a,astralCheckAbility(a,kind,key,astralWisdom,refs),dynamic),30);
 if(!d20||!s)throw Error("Inserisci il d20 e verifica la caratteristica in scheda.");
 const level=gameNumber(a.livello,20);if(!level)throw Error("Livello non valido.");
 const prof=2+Math.floor((level-1)/4),parts=[{label:astralCheckAbility(a,kind,key,astralWisdom,refs)!==key?"Saggezza (Braccia Astrali)":aliases[key],value:mod(s)}];
 if(strengthArmor)parts.push({label:"Armatura della Forza Magica",value:strengthArmor.bonus});
 const cosmicOmen=cosmicOmenCheckPending(a,kind,refs);if(cosmicOmen)parts.push({label:"Presagio Cosmico",value:cosmicOmen.modifier});
 if(kind==="initiative"&&watcherInitiative(a,refs))parts.push({label:"Aura della Sentinella",value:watcherInitiative(a,refs)});
 const wildBarbBonus=wildBarbBolsterDie(a,kind,wildBarbDie,refs);if(wildBarbBonus)parts.push({label:"Magia Corroborante",value:wildBarbBonus});
 const spiritBonus=spiritCheckBonus(a,kind,key,spiritCheckRoll,refs);if(spiritBonus)parts.push({label:"Racconto dell’animale intelligente",value:spiritBonus});
 const trace=kind==="skill"&&norm(skill)==="furtivita"?travelSelfBonuses(a,refs).stealth:0;if(trace)parts.push({label:"Passare Senza Tracce",value:trace});
 const camouflage=hiding.bonus||(!rangerHide?rangerCamouflageBonus(a,kind,skill,refs):0);if(camouflage)parts.push({label:"Nascondersi in Piena Vista",value:camouflage});
 let proficient=false,expert=false;
 if(abjurationCheck&&!(kind==="ability"&&abjurer(a,refs)?.level>=10))throw Error("Abiurazione Migliorata richiede una prova di caratteristica durante un incantesimo di Abiurazione.");
 if(kind==="save"){
  proficient=savingThrowProficient(a,key,refs);
 }else if(kind==="skill"){
  proficient=has(checkProfs(a,refs),skill);
  expert=proficient&&(royalPersuasion(a,skill,refs)||deftExpertise(a,skill,refs)||scoutExpertise(a,skill,refs)||clericSkillTraining(a,refs).expertise.some(s=>norm(s)===norm(skill))||skillExpertise(a).some(s=>norm(s)===norm(skill))||learnedExpertise(a,refs).includes(norm(skill)));
 }else if(kind==="tool"){
  const row=catalog?.edition==="2014"&&catalog.tools?.find(r=>r.id===tool&&r.source?.edition==="2014");
  if(!row)throw Error("Scegli uno strumento verificato.");
  const toolName=row.key??norm(row.name);
  proficient=knownToolKeys(a,refs).includes(toolName);
  expert=proficient&&(classLevel(a,"artificer",refs)>=6||runeToolExpertise(a,refs)||toolName==="arnesi da scasso"&&learnedExpertise(a,refs).includes(toolName));
 }
 if(abjurationCheck)proficient=true;
 const terrain=proficient&&rangerTerrainExpertise(a,{kind,key,rangerTerrain},refs);
 const merged=mergedWildCheckBonus(a,kind,key,skill,{own:proficient,ownBonus:proficient?prof*(expert||terrain?2:1):0,abilityModifier:mod(s)});
 proficient=merged.proficient;
 if(kind==="save"){const soul=soulArtificeSave(a,refs);if(soul)parts.push({label:"Anima dell’Artificio",value:soul});}
 if(dragonInteraction===true){if(!sorcererOrigin(a,"draconic",refs)||kind==="save"||key!=="car")throw Error("Antenato Draconico: prova di Carisma con un drago.");if(proficient&&!expert&&!terrain&&!merged.form)parts.push({label:"Antenato Draconico",value:prof});}
 if(proficient)parts.push({label:abjurationCheck?"Abiurazione Migliorata":merged.form?"Competenza della forma":expert?"Maestria":terrain?"Esploratore Nato":"Competenza",value:merged.bonus});
 if(!proficient&&kind!=="save"){
  const bard=classLevel(a,"bard",refs)>=2,champion=contexts.find(c=>c.id==="fighter"&&c.level>=7&&["campione","champion"].includes(c.sub))&&["for","des","cos"].includes(key);
  if(bard||champion)parts.push({label:champion?"Atleta Straordinario":"Factotum",value:champion?Math.ceil(prof/2):Math.floor(prof/2)});
 }
 if(kind==="save"){const aura=paladinAuraBonus(a,refs,dynamic);if(aura)parts.push({label:"Aura di Protezione",value:aura});}
 if(kind==="save"&&key==="cos"&&concentration&&bladesongBonus(a,refs,dynamic))parts.push({label:"Melodia della Lama",value:bladesongBonus(a,refs,dynamic)});
 if(kind!=="initiative"&&["for","cos"].includes(key)&&runeFrostBonus(a,refs))parts.push({label:"Runa del Gelo",value:2});
 if(kind==="save"&&key==="des"&&selfSlowed(a))parts.push({label:"Lentezza",value:-2});
 if(kind==="save"&&key==="des"&&Math.max(twilightCover(a,refs),psiWarriorCover(a,refs),swarmCover(a,refs)))parts.push({label:twilightCover(a,refs)?"Sudario Crepuscolare":psiWarriorCover(a,refs)?"Baluardo della Forza":"Sciame Possente",value:2});
 if(kind!=="save"&&key==="car"&&otherworldlyBonus(a,refs))parts.push({label:"Fascino Ultraterreno",value:otherworldlyBonus(a,refs)});
 if(kind==="save"&&durableMagicBonus(a,refs))parts.push({label:"Magia Durevole",value:2});
 const shield=!activeWildForm(a)&&kind==="save"&&key==="des"&&saveTargets==="self"?shieldMasterBonus(a,dynamic):null;
 if(shield!==null)parts.push({label:"Maestro degli Scudi",value:shield});
 if(kind==="skill"&&norm(skill)==="persuasione"&&samurai(a,refs)){const wis=gameNumber(liveCheckScore(a,"sag",dynamic),30);if(wis)parts.push({label:"Cortigiano Elegante",value:mod(wis)});}
 if(whisperDetection===true){const bonus=whisperDisguiseBonus(a,refs);if(!bonus||kind!=="skill"||norm(skill)!=="inganno")throw Error("Manto di Sussurri richiede una prova reale di Inganno per evitare di essere scoperti.");parts.push({label:"Manto di Sussurri",value:bonus});}
 if(slayerDefenseTarget||slayerDefenseDie!=="")parts.push({label:"Difesa Soprannaturale",value:supernaturalDefense(a,{kind,target:slayerDefenseTarget,grappleEscape:slayerGrappleEscape,die:slayerDefenseDie},refs)});
 const peace=redemptionPersuasion(a,kind,skill,refs);if(peace)parts.push({label:"Emissario di Pace",value:peace});
 const hearth=hearthCheckBonus(a,kind,skill,refs);if(hearth)parts.push({label:"Focolare",value:hearth});
 if(kind==="initiative"&&hasAdvanceFeat(a,"alert"))parts.push({label:"Allerta",value:5});
 if(kind==="initiative"){
  if(chronurgy(a,refs))parts.push({label:"Consapevolezza Temporale",value:temporalAwareness(a,refs)});
  for(const [id,sub,ability,label] of [["wizard","magia della guerra","int","Ingegno Tattico"],["rogue","spadaccino","car","Audacia del Fanfarone"],["ranger","cacciatore delle tenebre","sag","Imboscata Terrificante"]])if(id==="wizard"?Boolean(warMage(a,refs)):id==="rogue"?Boolean(swashbuckler(a,refs)):contexts.some(c=>c.id===id&&c.sub===sub&&c.level>=3)){const value=gameNumber(liveCheckScore(a,ability,dynamic),30);if(value)parts.push({label,value:mod(value)});}
 }
 let rollRule=checkRollMode(a,{kind,ability,skill,externalMode,visibleDanger,fearSourceVisible,against,concentration,againstSpell,spellCasterType,impostorDetection,actorImpersonation,actorMimic,spellCasterDistance,secretDoor,trap,rangerPurpose,rangerEnemyType,rangerEnemyRace,magicalPlants,formSense,borrowedSense,darknessOnly,darknessNonmagical,darknessDistance,detectCreature,grappleEscape,inquisitiveMovement,thiefMovement,tides,clockBalance,wildSight,totemPurpose,dimLight},refs,dynamic);
 if(rollRule.automaticFailure)throw Error(rollRule.automaticFailure);
 let patch={...detail,...fast,...(replacement?.patch??{}),...hiding.patch},selected=d20;
 if(strengthArmor)Object.assign(patch,spendArmorStrength({...a,...patch},{kind,key},refs,dynamic).patch);
 if(tides===true)Object.assign(patch,spendTides({...a,...patch},refs));
 if(clockBalance===true)Object.assign(patch,restoreBalance({...a,...patch},{self:true,mode:rollRule.balanceOriginal,beforeRoll:true},refs));
 if(drunkLuck===true){if(replacement)throw Error("Non combinare Portento e Fortuna dell’Ubriacone.");patch={...patch,...cancelDrunkenDisadvantage(a,rollRule.mode,refs)};rollRule={...rollRule,mode:"normal",drunkLuck:true};}
 if(halflingReroll){if(replacement)throw Error("Non combinare Portento e Fortunato razziale.");const r=halflingLuckyReroll(a,{first:d20,second,mode:rollRule.mode,reroll:halflingReroll},refs);d20=r.first;second=r.second??"";selected=r.selected;patch.turno_gioco={...turnState({...a,...patch}),lastHalflingLuck:r.event};}
 if(!replacement&&rollRule.mode!=="normal"){
  const extra=gameNumber(second,20);if(!extra)throw Error("Inserisci entrambi i d20: "+(rollRule.mode==="advantage"?"vantaggio":"svantaggio")+".");
  selected=rollRule.mode==="advantage"?Math.max(d20,extra):Math.min(d20,extra);
 }
 if(luckyRoll!==""){if(!luckyAvailable(a,refs))throw Error("Punto fortuna o tiro aggiuntivo non disponibile.");selected=luckyDie({first:d20,second,extra:luckyRoll,mode:rollRule.mode,choice:luckyChoice??(keepOriginal?"original":"extra")});patch={...patch,...adjustClassPool({...a,...patch},classFeatures(a,refs).find(f=>f.id==="lucky"),1)};}
 const bane=banePenalty(a,kind,baneDie);if(bane)parts.push({label:"Anatema",value:bane});
 const support=supportDieUse({...a,...patch},kind,supportDieRoll,refs);if(support){parts.push({label:support.label,value:support.value});Object.assign(patch,support.patch);}
 const reliable=kind!=="save"&&proficient&&classLevel(a,"rogue",refs)>=11;
 const dragon=readStarryState(a)?.variant==="dragon"&&(kind!=="save"&&["int","sag"].includes(key)||kind==="save"&&key==="cos"&&concentration);
 const floorDie=n=>tranceDie(a,reliable||dragon||kind==="skill"&&silverTongue(a,skill,refs)?Math.max(10,n):ear?Math.max(8,n):n,refs);
 const minimumTotal=kind!=="save"&&key==="for"&&classLevel(a,"barbarian",refs)>=18?s:0;
 const totalFor=n=>Math.max(minimumTotal,n+parts.reduce((sum,r)=>sum+r.value,0));
 let die=floorDie(selected);
 if(kind==="save"&&elixirSelf(a,"boldness",refs)){const bonus=elixirBoldness(a,elixirDie,refs);if(!bonus)throw Error("Audacia: inserisci il d4 del tiro salvezza.");parts.push({label:"Elisir di Audacia",value:bonus});}else if(String(elixirDie).trim()!=="")throw Error("Il d4 di Audacia si applica solo a un tiro salvezza con elisir attivo.");
 if(peaceRoll){const bond=peaceSelfRoll({...a,...patch},peaceRoll,kind,refs);parts.push({label:"Legame Incoraggiante",value:bond.bonus});patch={...patch,...bond.patch};}
 if(checkFeature){
  const working={...a,...patch},f=checkFeatureOptions(working,kind,refs,catalog,skill).find(r=>r.id===checkFeature);
  if(!f)throw Error("Privilegio non disponibile per questo tiro.");
  if(f.needsFailure){const target=gameNumber(dc,99);if(!target||totalFor(die)>=target)throw Error("Indica la CD della prova o del tiro fallito.");}
  if(f.id==="sorcery-balance"){const r=highSorceryBalance(working,{kind,natural:selected,rolled:!replacement},refs);die=Math.max(die,r.natural);patch={...patch,...r.patch};}
  else if(["chrono-shift","chrono-success","chrono-failure"].includes(f.id)){
   const target=gameNumber(dc,99);if(!target||replacement||luckyRoll!==""||flash||psychicKnack||rollRule.mode!=="normal"||minimumTotal>0||floorDie(1)!==1)throw Error("Cronurgia: registra la CD; per vantaggio/svantaggio, soglie minime o altri modificatori usa l’evento effettivo al tavolo nel pannello Cronurgia.");
   const input={kind:kind==="save"?"save":"ability",self:true,original:die,bonus:parts.reduce((sum,r)=>sum+r.value,0),dc:target};
   const event=f.id==="chrono-shift"?chronalShift(working,{...input,afterOutcome:true,reroll:featureRoll},refs):convergentFuture(working,{...input,choice:f.id==="chrono-success"?"success":"failure"},refs);
   die=f.id==="chrono-shift"?event.result.reroll:event.result.die;patch={...patch,...event.patch};
  }else if(f.id==="magical-guidance"){
   if(luckyRoll!==""||flash||psychicKnack)throw Error("Guida Magica: registra la prova fallita prima di applicare altri privilegi successivi al tiro.");
   const reroll=gameNumber(featureRoll,20);if(!reroll)throw Error("Inserisci il nuovo d20 obbligatorio.");
   if(!["selected","first","second"].includes(featureRerollDie)||rollRule.mode==="normal"&&featureRerollDie==="second")throw Error("Scegli un dado effettivamente tirato.");
   let applied=reroll;
   if(rollRule.mode!=="normal"){
    const other=gameNumber(second,20),replaceFirst=featureRerollDie==="first"||featureRerollDie==="selected"&&d20===selected;
    applied=rollRule.mode==="advantage"?Math.max(reroll,replaceFirst?other:d20):Math.min(reroll,replaceFirst?other:d20);
   }
   die=floorDie(applied);
  }else if(f.id==="arcane-deflection"){parts.push({label:f.label,value:4});patch={...patch,...arcaneDeflectionPatch(working,refs,shroudTargets)};}
  else if(f.id==="stroke-luck")die=20;
  else {const added=gameNumber(featureRoll,f.die);if(!added||f.id==="favored-gods"&&added<2)throw Error("Inserisci il risultato valido del dado.");if(["indomitable","diamond-soul","fanatical-focus","dragon-presence","legend-reroll"].includes(f.id))die=floorDie(added);else parts.push({label:f.label,value:added});}
  if(f.id==="indomitable")Object.assign(patch,recordPurpleIndomitable({...a,...patch},{ability:key,original:selected,reroll:die,bonus:parts.reduce((sum,r)=>sum+r.value,0),dc:gameNumber(dc,99)},refs));
  if(f.id==="legend-reroll"){patch={...patch,...consumeTurnAction(working,"reaction")};}
  else if(f.id==="dragon-presence"){
   patch={...patch,...consumeTurnAction(working,"reaction")};
   if(totalFor(die)>=gameNumber(dc,99))patch={...patch,...adjustClassPool({...working,...patch},dragonPool(working,"dragon-presence",refs).feature,1)};
  }else if(f.id==="fanatical-focus")patch={...patch,...spendFanaticalFocus(working,refs)};
  else if(!["arcane-deflection","chrono-shift","chrono-success","chrono-failure","sorcery-balance"].includes(f.id))patch={...patch,...adjustClassPool(working,f.resourceId?classFeatures(working,refs).find(r=>r.id===f.resourceId):f,1)};
 }
 if(flash){
  if(!flashAvailable(a,refs))throw Error("Lampo di Genio non disponibile.");
  const intelligence=gameNumber(a.int,30);if(!intelligence)throw Error("Intelligenza non valida.");
  parts.push({label:"Lampo di Genio",value:mod(intelligence)});
  patch={...patch,...applyClassFeature({...a,...patch},"flash",{},refs)};
 }
 if(elegantManeuverPending(a,kind,skill,refs))patch={...patch,...consumeElegantManeuver({...a,...patch})};
 if(psychicKnack){const initial=totalFor(die),result=psiKnack({...a,...patch},{...psychicKnack,kind,proficient,initial},refs);parts.push({label:result.success?"Talento Psionico":"Talento Psionico (prova ancora fallita, dado non speso)",value:result.bonus});patch={...patch,...result.patch};}
 if(kind==="initiative"){
  patch={...patch,...(vigilAdvantage(a,refs)?consumeVigil(a,{self:true},refs):{}),...thiefInitiative({...a,...patch},{total:die+parts.reduce((sum,r)=>sum+r.value,0),surprised:initiativeSurpriseImmune(a,refs)?false:thiefSurprised},refs),...initiativeRecovery({...a,...patch},catalog,refs)};
  if(!battleCombatActive(a)){if(thiefSurprised===true&&!initiativeSurpriseImmune(a,refs))patch.turno_gioco={...turnState({...a,...patch}),surprised:true};const state=classState({...a,...patch});patch.privilegi_classe_gioco={...state,items:{...state.items,"battle-combat":["active"]}};}
 }
 const rawTotal=die+parts.reduce((n,r)=>n+r.value,0);
 if(minimumTotal>rawTotal)parts.push({label:"Potenza Indomabile",value:minimumTotal-rawTotal});
 const total=die+parts.reduce((n,r)=>n+r.value,0);if(cosmicOmen)Object.assign(patch,recordCosmicOmenCheck(a,kind,total,refs));if(skulker)Object.assign(patch,skulkerHidePatch({...a,...patch},skulker,total));if(cunning)Object.assign(patch,cunningHidePatch({...a,...patch},cunning,total,refs));Object.assign(patch,rangerHideOutcome(hiding,total));Object.assign(patch,wildBarbSaveEvent(a,{...a,...patch},kind,total,dc,refs));
 Object.assign(patch,actorMimicResult({...a,...patch},{kind,skill,mimic:actorMimic,total},refs),planarTrigger(a,{...a,...patch},{kind,natural:selected,rolled:!replacement},refs));
 return {die,rolled:d20,selected,rollRule,portent:Boolean(replacement),total,parts,patch};
}

export function resolveConcentrationSave(a,{roll,second="",flash=false,luckyRoll="",keepOriginal=false,luckyChoice,checkFeature="",featureRoll="",shroudTargets=[],portent=null,slayerDefenseTarget="",slayerDefenseDie="",drunkLuck=false,peaceRoll=null,elixirDie="",supportDieRoll="",baneDie="",mindSharpener=false},refs=[],dynamic){
 const rows=pendingConcentration(a),event=rows[0];if(!event)throw Error("Nessuna prova di concentrazione in attesa.");
 const first=portent?roll:gameNumber(roll,20);if(!portent&&!first)throw Error("Indica il risultato del d20.");
 const result=resolveCheck(a,{kind:"save",ability:"cos",roll:first,second,concentration:true,flash,luckyRoll,keepOriginal,luckyChoice,checkFeature,featureRoll,dc:event.dc,shroudTargets,portent,slayerDefenseTarget,slayerDefenseDie,drunkLuck,peaceRoll,elixirDie,supportDieRoll,baneDie},refs,dynamic);
 const working={...a,...result.patch},active=working.effetti_attivi,concentrationEnded=!active.some(r=>r.id===event.effect);
 const failed=result.total<event.dc,sharpenerReady=failed&&!concentrationEnded?mindSharpenerAvailable(working,refs):null;
 if(typeof mindSharpener!=="boolean"||mindSharpener&&!sharpenerReady)throw Error("Mente Acuta non disponibile dopo questo tiro.");
 const sharpener=mindSharpener?resolveMindSharpener(working,event,result.total,refs):null,success=!failed||Boolean(sharpener);
 const patch={...result.patch,...sharpener?.patch,prove_concentrazione:success&&!concentrationEnded?rows.slice(1):[],...(!success?{effetti_attivi:active.filter(r=>r.id!==event.effect)}:{})};return {...result,dc:event.dc,success,concentrationEnded,mindSharpener:sharpener?.detail??null,mindSharpenerReady:sharpenerReady?{item:sharpenerReady.row.item,remaining:sharpenerReady.remaining}:null,patch:{...patch,...levitationLandingPatch(a,patch)}};
}


// Initiative-gated restoration is one event, shared by every class on a
// multiclass character. Re-entering the same initiative cannot farm resources.
export function initiativeRecovery(a,catalog,refs=[]){
 if(battleCombatActive(a))return {};
 const contexts=gameClassContexts(a,refs).filter(c=>c.edition==="2014");
 const grants=[
  [racialTalent(a,"second-chance",refs),"second-chance",1],
  [contexts.some(c=>c.id==="bard"&&c.level>=20),"inspiration",1],
  [contexts.some(c=>c.id==="monk"&&c.level>=20),"ki",4],
  [contexts.some(c=>c.id==="fighter"&&c.level>=10&&c.sub==="samurai"),"fighting-spirit",1],
 ];
 let patch={...beginBattleInitiative(a,catalog,refs),...archerInitiative(a,refs),...echoInitiative(a,refs)};
 if(!grants.some(([enabled])=>enabled))return patch;
 for(const [enabled,id,amount] of grants){
  if(!enabled)continue;
  const working={...a,...patch},feature=classFeatures(working,refs).find(r=>r.id===id);
  if(!feature)continue;
  const pool=featurePool(working,feature);
  if(pool.available===0)patch={...patch,...adjustClassPool(working,feature,-Math.min(amount,pool.total))};
 }
 const s=classState({...a,...patch});
 return {...patch,privilegi_classe_gioco:{...s,items:{...s.items,"battle-combat":["active"]}}};
}
