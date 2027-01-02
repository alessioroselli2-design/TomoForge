import {arcaneGrimoireBonus,arcaneRecoveryBudget} from "./arcaneGrimoireRules";
import {enhancedArcaneFocusBonus} from "./artificerInfusions";
import {effectiveAbilityScore} from "./effectiveAbility";
import {levitationLandingPatch} from "./levitationRules";
import {clearVigorIfHigher} from "./vigorTempHp";
import {cunningChoice} from "./rogueCunning";
import {countercharmSilenced} from "./bardCountercharm";
import {giftEverLiving} from "./warlockInvocationFeatures";
import {aberrantResources,aberrantSpellPlan,cartomancerPlans,cartomancerSpellPlan} from "./remainingMagicFeats";
import {strixhavenResources,strixhavenSpellPlan} from "./strixhavenFeats";
import {highSorceryResources,highSorcerySpellPlans,highSorcerySpellPlan} from "./highSorceryFeats";
import {planarResources,planarSpellPlan} from "./planarFeats";
import {solamniaResources} from "./solamniaFeats";
import {runeCarverResources,runeCarverSpellPlan} from "./runeCarver";
import {giantSuccessorResources,endGiantStorm} from "./giantSuccessorRules";
import {giantStrikeChoice} from "./giantFeatRules";
import {classicDragonborn} from "./dragonbornBreath";
import {celestialGrantedCantrip} from "./celestialPatron";
import {wildBarbRageStart,endWildBarbRage,wildBarbAwareness,wildBarbBolster,finalizeWildBarbSelf} from "./wildMagicBarbarian";
import {genieInfo} from "./geniePatron";
import {layOnHandsPlan} from "./paladinLayOnHands";
import {racialMagicPlan,racialMagicCaster,racialMagicResources} from "./racialMagicFeats";
import {exhaustionEffectiveHPMax} from "./exhaustionRules";
import {hasFightingStyle} from "./fightingStyles";
import {styleCantripKnown} from "./styleCantrips";
import {kiActionPatch} from "./optionalMonk";
import {rangerOption,rangerPrimalKnown,primalSpells} from "./optionalRanger";
import {deftExplorerEnabled} from "./deftExplorer";
import {svirfFeat,svirfResources,svirfCaster} from "./svirfneblinMagic";
import {endCrownOnIncapacity} from "./crownOathbreaker";
import {arcanaMasteryAccess} from "./arcanaCleric";
import {recordPurpleFeature} from "./purpleDragon";
import {battleragerReckless,endBattleragerRage} from "./battlerager";
import {endEchoOnIncapacity} from "./echoKnight";
import {ragePounce} from "./optionalBarbarian";
import {divinePowerEnabled,divinePowerResource} from "./optionalDivinePower";
import {starMapHeld} from "./starMapRules";
import {incapacitateInvocationFeatures} from "./warlockInvocationFeatures";
import {knownInvocations} from "./warlockInvocations";
import {invocationSpell} from "./warlockInvocations";
import {subclassEligibilityError} from "./subclassEligibility";
import {spiritSessionKnown} from "./spiritsBard";
import {lunarKnown} from "./lunarSorcery";
import {watcherPaladin,gloryPaladin} from "./tashaPaladinOaths";
import {endDragonMonk} from "./ascendantDragonMonk";
import {endElementalFangs} from "./elementalMonk";
import {endAstral} from "./astralMonk";
import {giantRageStart,endGiantRage,giantCantrip} from "./giantBarbarian";
import {endSwarmFlight} from "./tashaRanger";
import {endSymbiotic} from "./sporeDruid";
import {wildPlant} from "./wildSorcery";
import {tashaDefaultActive,tashaOriginKnown,endTelepathyOnIncapacity,psionicGrant} from "./tashaSorcery";
import {shadowDarknessKnown,endUmbralOnIncapacity} from "./shadowSorcery";
import {divineAffinityKnown,endDivineWings} from "./sorcererOrigins";
import {undyingSpareKnown} from "./undeadPatrons";
import {fathomlessEvard} from "./fathomlessPatron";
import {samuraiConscious} from "./samuraiDeath";
import {endCavalierMarks} from "./cavalier";
import {endPsiBulwark} from "./psiWarrior";
import {endTwilightAura} from "./twilightCleric";
import {clericGrantedCantrip} from "./clericDomainRules";
import {stolenSpell,arcaneMageHand} from "./arcaneTricksterRules";
import {elapseOath} from "./paladinOathRules";
import {clearGrapples} from "./grappleMountFeats";
import {magicInitiateResource,magicInitiatePlan,magicInitiateSlotAllowed,spellSniperPlan,artificerInitiateResource,artificerInitiatePlan} from "./spellTrainingFeats";
import {racialTalent} from "./racialTalentRules";
import {martialTalent} from "./martialTalentRules";
import {mentalFeatResources,mentalFeatSpellPlan} from "./mentalFeats";
import {berserker,frenzyEnding} from "./berserkerRules";
import {beastRageStart} from "./beastBarbarian";
import {stormRageBlock,stormRageStart} from "./stormBarbarian";
import {drunkenMonk,drunkenFrenzyPlan} from "./drunkenMonk";
import {shadowCantrip} from "./shadowMonk";
import {grantBardInspiration} from "./bardInspiration";
import {endTotem} from "./shepherd";
import {activePolymorph} from "./shapechanger";
import {illusionBonusCantrip} from "./illusionistRules";
import {endThirdEye} from "./divinationState";
import {zealotContext,rageBeyondDeathFromContexts,rageEndsAtZero} from "./zealotRules";
import {rangerAwarenessRange} from "./rangerExploration";
import {isTomeCantrip,isChainFamiliar,warlockPact} from "./warlockPacts";
import {isMagicalSecret} from "./magicalSecrets";
// Local, deterministic 5e class mechanics. No generated cards or network calls.
// Only features with an implemented ruleset are automated; unknown or mixed
// class levels stay editable in the existing manual controls.
import {normalizeRuleName as norm,isIncapacitating} from "./transformationState";
import {gameRuleset,actionBlock,consumeTurnAction,turnState,grantExtraAction} from "./turnActions";
import {resolveWildForm,activeWildForm} from "./wildShapeRules";
import {importedFeature,canUseMartialArts} from "./classPlayCatalog";
import {attackLedger,eligibleSneak,sneakCandidates,eligibleSmite,smitePatch} from "./combatActions";
import {extendedClassFeatures, extensionEffect, extensionBlock} from "./classExtensions";
import {isWildShapeResource} from "./wildShapeResource";

const names={
 barbarian:["Barbaro","barbara","barbarian"],bard:["Bardo","barda","bard"],cleric:["Chierico","chierica","cleric"],
 druid:["Druido","druida","druid"],fighter:["Guerriero","guerriera","fighter"],monk:["Monaco","monaca","monk"],
 paladin:["Paladino","paladina","paladin"],ranger:["Ranger","Esploratore","esploratrice","ranger"],rogue:["Ladro","ladra","rogue"],
 sorcerer:["Stregone","stregona","sorcerer"],warlock:["Warlock"],wizard:["Mago","maga","wizard"],artificer:["Artefice","artificer"]
};
export const CLASS_NAMES=Object.values(names).map(x=>x[0]);
const integer=(v,min,max)=>/^\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
export function classContext(a={},refs=[]){
 const id=Object.keys(names).find(key=>names[key].some(n=>norm(n)===norm(a.classe)));
 const level=integer(a.livello,1,20),edition=gameRuleset(a,refs);
 if(!id||!level||["multiclasse","multiclass","classi_multiple","livelli_classi"].some(k=>Boolean(a[k])))return null;
 return {id,name:names[id][0],level,edition,sub:norm(a.sottoclasse)};
}
// The total level determines proficiency; each row independently unlocks its class features.
export const hasMulticlass=a=>["multiclasse","multiclass","classi_multiple","livelli_classi"].some(k=>Boolean(a?.[k]));
const subLevels={cleric:1,sorcerer:1,warlock:1,druid:2,wizard:2};
const dieById={barbarian:12,fighter:10,paladin:10,ranger:10,sorcerer:6,wizard:6};
export const subclassUnlock=name=>subLevels[classContext({classe:name,livello:1})?.id]??3;
export const classHitDie=name=>dieById[classContext({classe:name,livello:1})?.id]??8;
export function multiclassContexts(a={},refs=[]){
 const rows=a.livelli_classi;
 if(!Array.isArray(rows)||rows.length<2||rows.length>CLASS_NAMES.length||gameRuleset(a,refs)!=="2014")return [];
 const contexts=rows.map(r=>r&&classContext({classe:r.classe,livello:r.livello,sottoclasse:r.sottoclasse,regolamento:"2014"}));
 if(contexts.some(r=>!r)||new Set(contexts.map(r=>r.id)).size!==rows.length)return [];
 if(contexts.reduce((sum,r)=>sum+r.level,0)!==integer(a.livello,2,20)||classContext({classe:a.classe,livello:1,regolamento:"2014"})?.id!==contexts[0].id||norm(a.sottoclasse)!==contexts[0].sub)return [];
 if(contexts.some(r=>r.sub&&r.level<subclassUnlock(r.name)))return [];
 return contexts;
}
export function gameClassContexts(a={},refs=[]){
 const single=classContext(a,refs);
 return single?[single]:multiclassContexts(a,refs);
}
const requirements={barbarian:[["for"]],bard:[["car"]],cleric:[["sag"]],druid:[["sag"]],fighter:[["for","des"]],monk:[["des"],["sag"]],paladin:[["for"],["car"]],ranger:[["des"],["sag"]],rogue:[["des"]],sorcerer:[["car"]],warlock:[["car"]],wizard:[["int"]],artificer:[["int"]]};
export const subclassPrerequisiteErrors=(a={},refs=[])=>gameClassContexts(a,refs).map(c=>c.edition==="2014"?subclassEligibilityError(a,c.name,c.sub):"").filter(Boolean);
export function multiclassPrerequisiteErrors(a={},refs=[]){
 return [...multiclassContexts(a,refs).flatMap(c=>requirements[c.id].filter(group=>!group.some(k=>(integer(a[k],1,30)??0)>=13)).map(group=>c.name+": "+group.map(k=>k.toUpperCase()).join(" o ")+" almeno 13")),...subclassPrerequisiteErrors(a,refs)];
}
export function multiclassComposition(input){
 if(!Array.isArray(input)||input.length<2||input.length>CLASS_NAMES.length)throw Error("Scegli da 2 a 13 classi diverse.");
 const rows=input.map(r=>{
  const c=classContext({classe:r?.classe,livello:r?.livello,sottoclasse:r?.sottoclasse,regolamento:"2014"});
  if(!c)throw Error("Classe o livello non valido.");
  return {classe:c.name,livello:c.level,sottoclasse:String(r.sottoclasse??"")};
 });
 const total=rows.reduce((n,r)=>n+r.livello,0);
 const patch={classe:rows[0].classe,livello:total,sottoclasse:rows[0].sottoclasse,livelli_classi:rows,regolamento:"2014",bonus_competenza:2+Math.floor((total-1)/4),dadi_vita:rows.map(r=>r.livello+"d"+classHitDie(r.classe)).join(" + ")};
 if(!multiclassContexts(patch).length)throw Error("Classi diverse, sottoclassi dal livello corretto e massimo 20 livelli complessivi.");
 return patch;
}
// Compatibility with existing playtest data and callers.
export function rogueFighterPrerequisite(a={}){return (integer(a.des,1,30)??0)>=13;}
export function rogueFighterComposition(primary,firstLevel,secondLevel,firstSub="",secondSub=""){
 if(!["Ladro","Guerriero"].includes(primary))throw Error("Classe non valida.");
 return multiclassComposition([{classe:primary,livello:firstLevel,sottoclasse:firstSub},{classe:primary==="Ladro"?"Guerriero":"Ladro",livello:secondLevel,sottoclasse:secondSub}]);
}
const fullSlots=[
 [],[2],[3],[4,2],[4,3],[4,3,2],[4,3,3],[4,3,3,1],[4,3,3,2],[4,3,3,3,1],[4,3,3,3,2],
 [4,3,3,3,2,1],[4,3,3,3,2,1],[4,3,3,3,2,1,1],[4,3,3,3,2,1,1],[4,3,3,3,2,1,1,1],
 [4,3,3,3,2,1,1,1],[4,3,3,3,2,1,1,1,1],[4,3,3,3,3,1,1,1,1],[4,3,3,3,3,2,1,1,1],[4,3,3,3,3,2,2,1,1]
];
const fullCasters=["bard","cleric","druid","sorcerer","wizard"];
const halfCasters=["paladin","ranger"];
const thirdCaster=c=>c.level>=3&&(c.id==="fighter"&&["cavaliere mistico","cavaliere arcano","eldritch knight"].includes(c.sub)||c.id==="rogue"&&["mistificatore arcano","arcane trickster"].includes(c.sub));
const ordinaryCaster=c=>fullCasters.includes(c.id)||c.id==="artificer"&&c.edition==="2014"||halfCasters.includes(c.id)&&(c.level>=2||c.edition==="2024")||thirdCaster(c);
function casterLevel(c,combined=false){
 if(fullCasters.includes(c.id))return c.level;
 if(c.id==="artificer"&&c.edition==="2014")return Math.ceil(c.level/2);
 if(halfCasters.includes(c.id)&&(c.level>=2||c.edition==="2024"))return combined?Math.floor(c.level/2):Math.ceil(c.level/2);
 if(thirdCaster(c))return combined?Math.floor(c.level/3):Math.ceil(c.level/3);
 return 0;
}
const ordinarySlots=n=>(fullSlots[n]||[]).map((total,i)=>({livello:i+1,totale:total,usati:0,recupero:"lungo"}));
const pactSlots=(l,multi=false)=>[{livello:Math.min(5,Math.ceil(l/2)),totale:l===1?1:l<11?2:l<17?3:4,usati:0,recupero:"breve",...(multi?{origine:"tf:pact"}:{})}];
export function classSlots(a,refs=[]){
 const contexts=gameClassContexts(a,refs);
 const casters=contexts.filter(ordinaryCaster),warlock=contexts.find(c=>c.id==="warlock");
 // When only one class grants Spellcasting, retain its own class table.
 // Pact Magic is independent; it never increases effective caster level.
 const combined=casters.length>1;
 return [...ordinarySlots(casters.reduce((n,c)=>n+casterLevel(c,combined),0)),...(warlock?pactSlots(warlock.level,contexts.length>1):[])];
}
export function classSpellcasting(a,refs=[],dynamic){
 return gameClassContexts(a,refs).filter(c=>ordinaryCaster(c)||c.id==="warlock").map(c=>{
  const ability=({bard:"car",cleric:"sag",druid:"sag",sorcerer:"car",wizard:"int",artificer:"int",paladin:"car",ranger:"sag",warlock:"car",fighter:"int",rogue:"int"})[c.id];
  const score=effectiveAbilityScore(a,ability,dynamic),prof=2+Math.floor((Number(a.livello)-1)/4),mod=score==null?null:Math.floor((score-10)/2);
  const itemBonus=c.id==="wizard"&&c.edition==="2014"?arcaneGrimoireBonus(a,dynamic):0;
  return {...c,ability,abilityModifier:mod,itemBonus,maxSpellLevel:c.id==="warlock"?pactSlots(c.level)[0].livello:ordinarySlots(casterLevel(c)).length,maxKnownLevel:c.id==="warlock"?Math.max(pactSlots(c.level)[0].livello,c.level>=17?9:c.level>=15?8:c.level>=13?7:c.level>=11?6:0):ordinarySlots(casterLevel(c)).length,dc:mod==null?null:8+prof+mod+itemBonus,attack:mod==null?null:prof+mod+itemBonus};
 });
}
// A character with one verified casting ability has an unambiguous default.
// Fill only missing presentation/saved fields; explicit campaign overrides
// remain intact and characters of unknown editions receive no inferred data.
export function missingCastingSummary(a={},refs=[]){
 const contexts=gameClassContexts(a,refs);if(!contexts.length||contexts.some(c=>c.edition!=="2014"))return {};
 const rows=classSpellcasting(a,refs);if(!rows.length||new Set(rows.map(r=>r.ability)).size!==1||rows.some(r=>r.dc===null))return {};
 const c=rows[0],pb=2+Math.floor((Number(a.livello)-1)/4),abilityNames={for:"Forza",des:"Destrezza",cos:"Costituzione",int:"Intelligenza",sag:"Saggezza",car:"Carisma"};
 const fmt=v=>(v>=0?"+":"")+v;
 const fields={caratteristica_incantatore:abilityNames[c.ability],modificatore_incantatore:fmt(c.attack-pb),cd_incantesimi:String(c.dc),bonus_attacco_incantesimi:fmt(c.attack)};
 // A specified nonstandard casting ability is a deliberate override rather
 // than an invitation to populate other fields using a different ability.
 if(a.caratteristica_incantatore&&![norm(c.ability),norm(abilityNames[c.ability])].includes(norm(a.caratteristica_incantatore)))return {};
 return Object.fromEntries(Object.entries(fields).filter(([key])=>a[key]===null||a[key]===undefined||String(a[key]).trim()===""));
}
// Different spellcasting abilities must never inherit one class's saved CD.
// This read-only display projection does not rewrite a manual character field.
export function mixedCasterValues(a,refs=[],dynamic){
 if(!multiclassContexts(a,refs).length)return [];
 const rows=classSpellcasting(a,refs,dynamic);
 if(new Set(rows.map(r=>[r.ability,r.dc,r.attack].join(":"))).size<2)return [];
 return rows;
}
// Keep saved campaign overrides intact, but show/print the exact change
// caused by a verified equipped casting ability; never write the base.
export function liveCastingFields(a,refs=[],dynamic){
 if(!dynamic||(!dynamic.hasActive&&dynamic.status!=="ready")||gameClassContexts(a,refs).some(c=>c.edition!=="2014"))return {};
 const rows=classSpellcasting(a,refs),live=classSpellcasting(a,refs,dynamic);
 if(!rows.length||new Set(rows.map(c=>c.ability)).size!==1||rows[0].attack===null||mixedCasterValues(a,refs,dynamic).length)return {};
 const base=rows[0],current=live[0],names={for:"Forza",des:"Destrezza",cos:"Costituzione",int:"Intelligenza",sag:"Saggezza",car:"Carisma"};
 if(a.caratteristica_incantatore&&![norm(base.ability),norm(names[base.ability])].includes(norm(a.caratteristica_incantatore)))return {};
 if(current.attack===null)return {modificatore_incantatore:"—",cd_incantesimi:"—",bonus_attacco_incantesimi:"—"};
 const md=current.abilityModifier-base.abilityModifier,dd=current.dc-base.dc,ad=current.attack-base.attack;if(!md&&!dd&&!ad)return {};
 const format=(v,signed)=>(signed&&v>=0?"+":"")+v;
 const read=(key,fallback,signed,delta)=>{const x=String(a[key]??"").trim();return format(/^[+-]?\d+$/.test(x)?Number(x)+delta:fallback,signed);};
 return {caratteristica_incantatore:names[base.ability],modificatore_incantatore:read("modificatore_incantatore",current.abilityModifier,true,md),cd_incantesimi:read("cd_incantesimi",current.dc,false,dd),bonus_attacco_incantesimi:read("bonus_attacco_incantesimi",current.attack,true,ad)};
}
// Slot level is not the level of spell a class can know. A higher shared
// slot may upcast a known lower-level spell, not unlock new class spells.
// Match only the verified access for this exact subclass and class level.
// A patron's expanded list is a choice, not a prepared spell.
const accessNorm=v=>{const n=norm(v).replace(/[’']/g," ").replace(/\s+/g," ").trim();return n==="zona della verita"?"zona di verita":n==="forza fantasmagorica"?"allucinazione di forza":n;};
const accessClass=(parent,c)=>names[c.id]?.some(n=>accessNorm(n)===accessNorm(parent));
export function subclassSpellAccess(a,card,level,options={}){
 const catalog=options.catalog;
 if(catalog?.edition!=="2014"||!Number.isInteger(level)||!card?.name)return [];
 const casters=classSpellcasting(a,options.sourceRefs);
 return [...(catalog.spellAccess||[]),...arcanaMasteryAccess(a,card,level,options)].filter(r=>r.source?.edition==="2014"&&r.spellLevel===level&&accessNorm(r.name)===accessNorm(card.name)&&tashaDefaultActive(a,r,{...options,originCard:card})&&
  (!r.terrain||accessNorm(r.terrain)===accessNorm(a.terreno_circolo))&&(!r.patronKind||genieInfo(a,options.sourceRefs)?.type===r.patronKind)&&(!r.requires||r.requires==="star-map"&&starMapHeld(a))&&casters.some(c=>accessClass(r.parent,c)&&accessNorm(c.sub)===accessNorm(r.subclass)&&c.level>=r.classLevel&&(r.mode==="expanded"&&c.id==="warlock"?c.maxKnownLevel:c.maxSpellLevel)>=level));
}
// Optional campaign lists may be chosen independently, as in Tasha's
// class options. Preserve existing global "tasha" choices without rewriting.
const tashaSpellListClasses=["bard","cleric","druid","wizard","paladin","ranger","sorcerer","warlock"];
export function optionalSpellListIds(a,refs=[]){
 return [...new Set(classSpellcasting(a,refs).filter(c=>c.edition==="2014").flatMap(c=>[thirdCaster(c)?"wizard":c.id,...(c.id==="sorcerer"&&c.sub==="anima divina"?["cleric"]:[])]).filter(id=>tashaSpellListClasses.includes(id)))];
}
export function optionalSpellListsEnabled(a,listId){
 const rows=a?.privilegi_classe_gioco?.items?.["optional-spell-lists"];
 if(!Array.isArray(rows))return false;
 if(rows.includes("tasha"))return listId===undefined||tashaSpellListClasses.includes(listId);
 return listId===undefined?tashaSpellListClasses.some(id=>rows.includes("tasha:"+id)):tashaSpellListClasses.includes(listId)&&rows.includes("tasha:"+listId);
}
export function setOptionalSpellLists(a,enabled,refs=[],listId){
 if(typeof enabled!=="boolean"||!gameClassContexts(a,refs).some(c=>c.edition==="2014")||listId!==undefined&&!optionalSpellListIds(a,refs).includes(listId))throw Error("Opzione di campagna non disponibile.");
 const s=classState(a),current=s.items["optional-spell-lists"]??[];
 let next=enabled?["tasha"]:[];
 if(listId!==undefined){
  const active=new Set(tashaSpellListClasses.filter(id=>current.includes("tasha")||current.includes("tasha:"+id)));
  if(enabled)active.add(listId);else active.delete(listId);
  next=tashaSpellListClasses.filter(id=>active.has(id)).map(id=>"tasha:"+id);
 }
 return {privilegi_classe_gioco:{...s,items:{...s.items,"optional-spell-lists":next}}};
}
export function spellClassCandidates(a,card,level,options={}){
 const candidates=baseSpellClassCandidates(a,card,level,options);
 const bonus=options.learning?0:enhancedArcaneFocusBonus(a,options.sourceRefs);
 return bonus?candidates.map(c=>c.attack==null?c:{...c,attack:c.attack+bonus,enhancedFocusBonus:bonus}):candidates;
}
function baseSpellClassCandidates(a,card,level,options={}){
 const innate=svirfCaster(a,card,options)||racialMagicCaster(a,card,options);if(innate)return [innate];
 const casters=classSpellcasting(a,options.sourceRefs,options.dynamic),access=subclassSpellAccess(a,card,level,options),primal=rangerPrimalKnown(a,card,options),styleCasters=styleCantripKnown(a,card,options);
 if(primal&&options.specialCast&&primalSpells.some(r=>r.id===options.freeFeature&&r.level===level&&norm(r.name)===norm(card?.name)))return casters.filter(c=>c.id==="ranger");
 if(options.invocation===true&&invocationSpell(a,card,options.sourceRefs)){const warlock=casters.find(c=>c.id==="warlock");return warlock?[{...warlock,maxSpellLevel:Math.max(warlock.maxSpellLevel,level),maxKnownLevel:Math.max(warlock.maxKnownLevel,level)}]:casters.length===1?casters:[];}
 const listed=card?.attributes?.classi??card?.classes??card?.attributes?.classes??card?.attributes?.classe;
 const text=Array.isArray(listed)?listed.map(v=>typeof v==="string"?v:v?.nome??v?.name??"").join(","):String(listed??"");
 const tokens=norm(text).split(/[^a-z]+/).filter(Boolean);
 const listedIds=Object.entries(names).filter(([,aliases])=>aliases.some(n=>tokens.includes(norm(n)))).map(([id])=>id);
 const indexed=options.catalog?.edition==="2014"&&Array.isArray(options.catalog.baseSpellAccess);
 const key=v=>{const n=norm(v).replace(/[^a-z0-9]+/g," ").trim();return n==="zona della verita"?"zona di verita":n==="forza fantasmagorica"?"allucinazione di forza":n;};
 const row=indexed&&options.catalog.baseSpellAccess.find(r=>r.spellLevel===level&&key(r.name)===key(card?.name));
 const assigned=Array.isArray(a.incantesimi)?a.incantesimi.filter(k=>k&&typeof k==="object"&&k.classe_incantatrice&&key(k.nome??k.name)===key(card?.name)&&Number(k.livello_incantesimo)===level&&k.preparato!==false&&k.prepared!==false).map(k=>k.classe_incantatrice):[];
 const ordinary=casters.filter(c=>{
  const listId=thirdCaster(c)?"wizard":c.id;
  if(c.id==="ranger"&&primal)return true;
  if(!options.learning&&styleCasters.includes(c.id))return true;
  if(c.id==="bard"&&spiritSessionKnown(a,card,options))return true;
  if(c.id==="sorcerer"&&(divineAffinityKnown(a,card,options)||shadowDarknessKnown(a,card,options)||tashaOriginKnown(a,card,options)||lunarKnown(a,card,options)))return true;
  if(c.id==="warlock"&&(fathomlessEvard(a,card,options)||undyingSpareKnown(a,card,options)))return true;
  if(c.id==="rogue"&&!options.learning&&(stolenSpell(a,card,level,options)||arcaneMageHand(a,card,options)))return true;
  const granted=access.filter(r=>accessClass(r.parent,c)&&accessNorm(r.subclass)===accessNorm(c.sub));
  if(c.id==="warlock"&&isChainFamiliar(a,card,options))return !options.learning;
  if(c.id==="warlock"&&isTomeCantrip(a,card,options))return true;
  const clergyCantrip=level===0&&clericGrantedCantrip(a,card,options),wizardCantrip=!options.learning&&level===0&&illusionBonusCantrip(a,card,options),celestialCantrip=level===0&&celestialGrantedCantrip(a,card,options);
  if(c.id==="cleric"&&clergyCantrip)return true;
  if(c.id==="wizard"&&wizardCantrip)return true;
  if(c.id==="warlock"&&celestialCantrip)return !options.learning;
  if(!options.learning&&(clergyCantrip||wizardCantrip||celestialCantrip)&&!assigned.includes(c.id)&&!granted.length)return false;
  if(!options.learning&&assigned.length&&!assigned.includes(c.id)&&!granted.some(r=>r.mode==="prepared"))return false;
  if(granted.length)return true;
  if(primal&&!options.learning&&c.id!=="ranger"&&!assigned.includes(c.id))return false;
  if(styleCasters.length&&!options.learning&&!styleCasters.includes(c.id)&&!assigned.includes(c.id))return false;
  if(c.id==="bard"&&(spiritSessionKnown(a,card,options)||isMagicalSecret(a,card,level,options)))return true;
  if(row?.classes?.includes(listId))return true;
  if(c.id==="sorcerer"&&c.sub==="anima divina"&&row?.classes?.includes("cleric"))return true;
  const optionalForClass=row?.optionalClasses?.includes(listId),optionalDivine=c.id==="sorcerer"&&c.sub==="anima divina"&&row?.optionalClasses?.includes("cleric");
  if(optionalForClass||optionalDivine)return Boolean(optionalForClass&&optionalSpellListsEnabled(a,listId)||optionalDivine&&optionalSpellListsEnabled(a,"cleric"));
  // An editable card label cannot override a verified core or optional
  // class list, including a spell exclusive to another enabled Tasha list.
  if(indexed&&(options.learning||(row?.coreIndexed||row?.optionalIndexed)&&tashaSpellListClasses.includes(listId)))return false;
  if(listedIds.includes(listId)||c.id==="sorcerer"&&c.sub==="anima divina"&&listedIds.includes("cleric"))return true;
  if(listedIds.length)return false;
  // Preserve legacy casting of supplemental spells when membership is not
  // indexed. New selections require reviewed class membership.
  return true;
 });
 if(!options.learning&&options.specialCast&&options.freeFeature==="sorcery"&&psionicGrant(a,card,options))return ordinary.filter(c=>c.id==="sorcerer");
 const mentalBase=!options.learning?mentalFeatSpellPlan(a,card,options):null,initiateBase=!options.learning?magicInitiatePlan(a,card,options):null,sniperBase=!options.learning?spellSniperPlan(a,card,options):null;
 const racial=!options.learning?racialMagicPlan(a,card,options):null;
 const art=!options.learning?artificerInitiatePlan(a,card,options):null;
 const rune=!options.learning?runeCarverSpellPlan(a,card,options):null;
 const planar=!options.learning?planarSpellPlan(a,card,options):null;
 const plans=[mentalBase,initiateBase,sniperBase,racial,art,rune,planar,...(!options.learning?highSorcerySpellPlans(a,card,options):[]),!options.learning?strixhavenSpellPlan(a,card,options):null,!options.learning?aberrantSpellPlan(a,card,options):null,...(!options.learning?cartomancerPlans(a,card,options):[])].filter(Boolean);
 if(!plans.length)return ordinary;
 const mental=plans.find(p=>options.specialCast&&p.feature?.id===options.freeFeature)??plans[0];
 const toFeatCaster=p=>({id:"feat-"+p.row.key,name:p.row.label,level:1,edition:"2014",sub:"",ability:p.ability,maxSpellLevel:level,maxKnownLevel:level,dc:p.dc,attack:p.attack,feat:true});
 const featCaster=toFeatCaster(mental);
 // A feat grants knowledge independently; merely appearing on a class list
 // does not mean this character learned it through that class.
 const named=v=>key(typeof v==="string"?v:v?.nome??v?.name)===key(card?.name);
 const list=v=>Array.isArray(v)?v:typeof v==="string"?v.split(/[,;\n]/).filter(Boolean):[];
 const explicit=[...list(a.incantesimi),...list(a.incantesimi_preparati),...list(a.trucchetti)].filter(v=>named(v)&&(!v||typeof v!=="object"||v.preparato!==false&&v.prepared!==false));
 const classKnown=ordinary.filter(c=>c.maxKnownLevel>=level&&(explicit.some(v=>typeof v!=="object"||!v.classe_incantatrice||v.classe_incantatrice===c.id)||access.some(r=>r.mode==="prepared"&&accessClass(r.parent,c)&&accessNorm(r.subclass)===accessNorm(c.sub))||c.id==="ranger"&&primal||styleCasters.includes(c.id)||c.id==="bard"&&isMagicalSecret(a,card,level,options)||c.id==="warlock"&&(isTomeCantrip(a,card,options)||isChainFamiliar(a,card,options)||celestialGrantedCantrip(a,card,options))||c.id==="cleric"&&level===0&&clericGrantedCantrip(a,card,options)));
 if(options.specialCast&&options.freeFeature===mental.feature?.id)return [featCaster];
 if(options.specialCast)return ordinary;
 const matching=initiateBase&&!initiateBase.cantrip&&magicInitiateSlotAllowed(a,card,options)?ordinary.filter(c=>c.id===initiateBase.classId&&c.maxKnownLevel>=level):[];
 const actual=[...new Map([...classKnown,...matching].map(c=>[c.id,c])).values()];
 const available=[...actual,...plans.filter(p=>level===0?p.cantrip:!p.cantrip&&! ["magic-initiate","aberrant-mark"].includes(p.row.key)&&!p.racialMagic).map(toFeatCaster)];
 if(options.mentalCastSource)return available.filter(c=>c.id===options.mentalCastSource);
 return available;
}
// Only the patron's version has the type/appearance restriction. If the
// spell was learned independently by another class, choose the actual source.
export function patronSpellVariant(a,card,level,options={}){
 // The two restricted patron grants are unusual; ordinary spells must not
 // repeat the full multiclass context projection just to find no variant.
 if(options.catalog?.edition!=="2014"||!card?.name||!(options.catalog.spellAccess||[]).some(r=>r.spellVariant&&r.spellLevel===level&&accessNorm(r.name)===accessNorm(card.name)))return null;
 const variant=subclassSpellAccess(a,card,level,options).find(r=>r.spellVariant);
 if(!variant)return null;
 const casters=spellClassCandidates(a,card,level,options).filter(c=>c.maxKnownLevel>=level);
 if(!casters.some(c=>c.id==="warlock"))return null;
 const classes=casters.map(c=>({id:c.id,name:c.name}));
 const label=variant.spellVariant==="water-elemental"?"Insondabile: solo elementale dell’acqua":"Insondabile: la mano assume forma di tentacolo";
 return {id:variant.spellVariant,label,classes,chosen:classes.length===1?classes[0].id:options.patronSpellClass??""};
}
export function resolvedPatronSpellVariant(a,card,level,options={}){
 const p=patronSpellVariant(a,card,level,options);
 if(!p)return null;
 if(!p.classes.some(c=>c.id===p.chosen))throw Error("Scegli con quale classe lanci questo incantesimo, per applicare la variante corretta.");
 return p.chosen==="warlock"?p.label:null;
}
export function multiclassSpellBlock(a,card,level,options={}){
 if(level==null||options.specialCast||shadowCantrip(a,card,options)||giantCantrip(a,card,options)||!options.learning&&(mentalFeatSpellPlan(a,card,options)||spellSniperPlan(a,card,options)||artificerInitiatePlan(a,card,options)||runeCarverSpellPlan(a,card,options)||planarSpellPlan(a,card,options)||highSorcerySpellPlan(a,card,options)||strixhavenSpellPlan(a,card,options)||aberrantSpellPlan(a,card,options)||cartomancerSpellPlan(a,card,options)))return "";
 const contexts=gameClassContexts(a,options.sourceRefs);
 if(!hasMulticlass(a)&&(!contexts.length||contexts.some(c=>c.edition!=="2014")))return "";
 const candidates=spellClassCandidates(a,card,level,options);
 if(options.arcanum)return candidates.some(c=>c.id==="warlock"&&level>=6&&c.maxKnownLevel>=level)?"":"Arcanum non disponibile per questo incantesimo.";
 return candidates.some(c=>c.maxSpellLevel>=level)?"":"Incantesimo o livello non disponibile per le singole classi; gli slot superiori servono a potenziare gli incantesimi conosciuti.";
}
// Regenerate only rule-derived capacity when an explicit composition is edited;
// preserve consumption of compatible pools and temporary slots of a retained sorcerer.
export function recomposeSlots(previous,next,refs=[]){
 const prior=Array.isArray(previous.slot_incantesimi)?previous.slot_incantesimi:[];
 const base=classSlots(next,refs),key=r=>Number(r.livello)+":"+(r.recupero==="breve"?"pact":"ordinary");
 const used=new Map();
 for(const r of prior)if(r?.origine!=="tf:sorcery"&&r?.recupero!=="manuale")used.set(key(r),(used.get(key(r))||0)+(integer(r.usati??0,0,99)??0));
 const retained=base.map(r=>({...r,usati:Math.min(r.totale,used.get(key(r))||0)}));
 return [...retained,...(gameClassContexts(next,refs).some(c=>c.id==="sorcerer"&&c.level>=2)?prior.filter(r=>r?.origine==="tf:sorcery"):[])];
}
export function withClassSlots(a,refs=[]){
 if(a.slot_incantesimi!=null&&(!Array.isArray(a.slot_incantesimi)||a.slot_incantesimi.length))return a;
 const slots=classSlots(a,refs);
 return slots.length?{...a,slot_incantesimi:slots}:a;
}
const modifier=(a,key)=>{const n=integer(a[key],1,30);return n===null?null:Math.max(1,Math.floor((n-10)/2));};
const feature=(id,label,level,details,extra={})=>({id,label,level,details,...extra});
const resource=(id,label,level,total,recovery,details,extra={})=>feature(id,label,level,details,{total,recovery,...extra});
function featuresFor(a,c){
 const {id,level:l,edition:e,sub}=c,old=e==="2014";
 let rows=[];
 switch(id){
 case "barbarian":rows=[
  resource("rage","Ira",1,old&&l===20?Infinity:l>=17?6:l>=12?5:l>=6?4:l>=3?3:2,"lungo",(old?"10 round":"100 round")+" al massimo; resistenza ai danni fisici, bonus ai danni +"+(l>=16?4:l>=9?3:2)+". Non puoi lanciare incantesimi né concentrarti.",{action:"bonus",mode:"rage",partial:!old}),
  ...(old&&l>=3&&["cammino della magia selvaggia","path of wild magic"].includes(sub)?[resource("wild-barb-awareness","Consapevolezza Magica",3,2+Math.floor((Number(a.livello)-1)/4),"lungo","Azione: percepisci la magia entro 18 m fino alla fine del prossimo turno.",{mode:"check-event"}),feature("wild-barb-surge","Impeto Selvaggio",3,"Tira sulla tabella quando entri in Ira.",{mode:"attack-event"}),...(l>=6?[resource("wild-barb-bolster","Magia Corroborante",6,2+Math.floor((Number(a.livello)-1)/4),"lungo","Azione: un d3 per prove e attacchi, oppure recupero di uno slot consumato.",{mode:"check-event"})]:[]),...(l>=10?[feature("wild-barb-unstable","Reazione Instabile",10,"Sostituisci l’impeto dopo danno subito o TS fallito in Ira.",{mode:"attack-event"})]:[]),...(l>=14?[feature("wild-barb-controlled","Impeto Controllato",14,"Tira due d8, scegli uno dei risultati; doppio = scelta libera.",{mode:"check-event"})]:[])]:[]),
  feature("reckless","Attacco Irruento",2,(old?"Vantaggio agli attacchi in mischia basati su Forza":"Vantaggio agli attacchi basati su Forza")+"; gli attacchi contro di te hanno vantaggio fino al prossimo turno.",{mode:"once"})
 ];break;
 case "bard":rows=[resource("inspiration","Ispirazione Bardica",1,modifier(a,"car"),l>=5?"breve":"lungo","Assegna un d"+(l>=15?12:l>=10?10:l>=5?8:6)+" a un alleato.",{action:"bonus",...(old?{mode:"attack-event"}:{}),aliases:["ispirazione bardica","bardic inspiration"]})];break;
 case "cleric":rows=[resource("channel","Incanalare Divinità",2,old?(l>=18?3:l>=6?2:1):(l>=18?4:l>=6?3:2),old?"breve":"lungo",(old?"Scacciare Non Morti":"Scacciare Non Morti o Scintilla Divina")+"; le opzioni del dominio con tempi diversi restano gestite al tavolo.",{action:"action",partial:!old,aliases:["incanalare divinita","channel divinity"],mode:"choice",choices:old?["Scacciare Non Morti"]:["Scacciare Non Morti","Scintilla Divina"]})];break;
 case "druid":rows=[...(old&&l>=2&&["circolo della terra","circle of the land"].includes(sub)?[resource("natural-recovery","Recupero Naturale",2,1,"lungo","Dopo un riposo breve, recupera slot per un totale di "+Math.ceil(l/2)+" livelli da Druido (massimo 5° livello per slot).",{mode:"arcane",aliases:["natural recovery"]})]:[]),...(old&&l>=14&&["circolo della luna","circle of the moon","circle of moon"].includes(sub)?[resource("moon-alter-self","Mille Forme",14,Infinity,"lungo","Alterare Se Stesso a volontà, senza slot, dal grimorio.",{mode:"spell-event",aliases:["thousand forms"]})]:[]),resource("wild-shape","Forma Selvatica",2,old?(l===20?Infinity:2):(l>=17?4:l>=6?3:2),old?"breve":"lungo",(old?"Condivisa con Forma Siderale. ":"")+"Durata massima "+Math.floor(l/2)+" ore; scegli una bestia consentita dal livello e dal circolo.",{action:!old||["circolo della luna","circle of the moon","circle of moon"].includes(sub)?"bonus":"action",mode:"wild",partial:!old}),...(old&&sub==="circolo delle stelle"?[resource("star-bolt","Carta Celeste · Dardo Tracciante",2,2+Math.floor((Number(a.livello)-1)/4),"lungo","Lancia Dardo Tracciante senza slot dal grimorio quando hai la Carta Celeste.",{mode:"spell-event",aliases:["carta celeste"]}),resource("cosmic-omen","Presagio Cosmico",6,2+Math.floor((Number(a.livello)-1)/4),"lungo","Registra il presagio dopo il riposo lungo; applica il d6 con una reazione.",{mode:"omen-event",aliases:["cosmic omen","Profezia Cosmica"]})]:[])];break;
 case "fighter":rows=[
  resource("second-wind","Recuperare Energie",1,old?1:l>=10?4:l>=4?3:2,old?"breve":"lungo","Tira 1d10 e recupera il risultato più il livello da guerriero.",{action:"bonus",mode:"heal-d10",partial:!old,aliases:["second wind","recupero energie","recuperare energie"]}),
  resource("surge","Azione Impetuosa",2,l>=17?2:1,"breve","Ottieni un'azione in più nel turno, una sola attivazione per turno."+(old?"":" Non può essere un'azione Magica."),{mode:"surge",aliases:["action surge","azione impetuosa"]}),
  ...(old&&["maestro di battaglia","battle master"].includes(sub)?[resource("superiority","Dadi di Superiorità",3,l>=15?6:l>=7?5:4,"breve","Le manovre conosciute consumano un dado di superiorità; il dado cresce con il livello da guerriero.",{mode:"battle-event",aliases:["Superiorità in Combattimento","Combat Superiority"]})]:[]),
  ...(old?[resource("indomitable","Indomito",9,l>=17?3:l>=13?2:1,"lungo","Ritira un tiro salvezza fallito; usa il nuovo risultato.",{mode:"check-event",aliases:["indomitable"]})]:[])
 ];break;
 case "monk":rows=[feature("martial","Arti Marziali",1,old?"Colpo senz’armi come azione bonus dopo un attacco idoneo.":"Colpo senz’armi come azione bonus.",{action:"bonus",mode:"martial"}),resource("ki",old?"Punti Ki":"Punti Focalizzazione",2,l,"breve",old?"Scegli una tecnica. Raffica di Colpi richiede che tu abbia effettuato l'azione Attacco.":"Tecniche a pagamento: Raffica, Disimpegno + Schivata, Disimpegno + Scatto.",{action:"bonus",mode:"choice",choices:old?["Raffica di Colpi","Difesa Paziente","Passo del Vento"]:["Raffica di Colpi","Difesa Paziente (+ Schivata)","Passo del Vento (+ Disimpegno)"],aliases:["ki","punti ki","focus points","punti focalizzazione","punti di focalizzazione"]}),...(!old?[feature("monk-free","Tecniche senza punti",2,"Disimpegno o Scatto con l’azione bonus, senza consumare focalizzazione.",{action:"bonus",mode:"choice",choices:["Disimpegno","Scatto"]})]:[])];break;
 case "paladin":rows=[
  ...(old?[resource("divine-sense","Percezione del Divino",1,integer(a.car,1,30)===null?null:Math.max(0,1+Math.floor((Number(a.car)-10)/2)),"lungo","Fino alla fine del prossimo turno, percepisci posizione e tipo di celestiali, immondi e non morti entro 18 m che non abbiano copertura totale, non la loro identità. Percepisci inoltre luoghi e oggetti consacrati o dissacrati entro la stessa portata: il Master comunica i fatti effettivi.",{action:"action",mode:"divine-sense",activeId:"divine-sense",aliases:["divine sense","percezione del divino"]})]:[]),
  resource("lay","Imposizione delle Mani",1,5*l,"lungo",old?"Guarisci una creatura toccata o cura malattie e veleni: 5 punti per ciascuna afflizione. Non agisce su non morti e costrutti.":"Cura te stesso o un alleato usando i punti della riserva.",{action:old?"action":"bonus",mode:"lay",aliases:["lay on hands","imposizione delle mani"]}),
  ...(old?[feature("smite","Punizione Divina",2,"Dopo un colpo in mischia, consuma uno slot per aggiungere danni radiosi.",{mode:"smite"})]:[])
 ];break;
 case "ranger":rows=old?[...(rangerOption(a,"foe")?[resource("ranger-favored-foe","Avversario Prescelto",1,2+Math.floor((Number(a.livello)-1)/4),"lungo","Contrassegna una creatura colpita; concentrazione, un minuto. Danno extra al primo colpo dannoso del tuo turno.",{mode:"ranger-optional-event"})]:[]),...(rangerOption(a,"veil")?[resource("ranger-nature-veil","Velo della Natura",10,2+Math.floor((Number(a.livello)-1)/4),"lungo","Invisibile fino all’inizio del prossimo turno.",{mode:"ranger-optional-event"})]:[]),...(rangerOption(a,"primal")?primalSpells.map(r=>resource(r.id,"Consapevolezza Primitiva · "+r.name,r.at,1,"lungo","Lancio gratuito nel grimorio, incantesimo noto aggiuntivo.",{mode:"spell-event"})):[]),...(deftExplorerEnabled(a)&&l>=10?[resource("ranger-tireless","Instancabile",10,2+Math.floor((Number(a.livello)-1)/4),"lungo","Azione, 1d8 + Saggezza di PF temporanei; recupero dopo il riposo lungo.",{mode:"ranger-tireless-event"})]:[]),...(!rangerOption(a,"primal")?[feature("awareness","Consapevolezza Primordiale",3,"Consuma uno slot per percepire creature previste dal privilegio; il Master fornisce il risultato.",{action:"action",mode:"awareness"})]:[])]:[resource("hunter-mark","Marchio del Cacciatore",1,l>=17?6:l>=13?5:l>=9?4:l>=5?3:2,"lungo","Lancio gratuito di livello 1, concentrazione fino a un’ora. +1d6 danni da forza sui colpi contro la creatura marchiata.",{action:"bonus",mode:"hunter-mark"})];break;
 case "rogue":rows=[
  feature("sneak","Attacco Furtivo",1,Math.ceil(l/2)+"d6 aggiuntivi su un colpo idoneo. Una volta per turno, incluso un attacco di opportunità nel turno di un’altra creatura.",{mode:"sneak"}),
  feature("cunning","Azione Scaltra",2,"Scatto, Disimpegno o Nascondersi come azione bonus.",{action:"bonus",mode:"choice",choices:["Scatto","Disimpegno","Nascondersi"]})
 ];break;
 case "sorcerer":rows=[resource("sorcery","Punti Stregoneria",2,l,"lungo","Converti slot in punti o punti in slot. La Metamagia dipende dalle opzioni conosciute.",{action:old?"bonus":undefined,mode:"sorcery",aliases:["sorcery points","punti stregoneria"]})];break;
 case "warlock":rows=[feature("pact","Magia del Patto",1,"Gli slot del patto si recuperano con un riposo breve o lungo.",{mode:"pact"}),...(old&&l>=20?[resource("eldritch-master","Maestro dell’Occulto",20,1,"lungo","Dopo un minuto di supplica recuperi tutti gli slot di Magia del Patto consumati.",{mode:"eldritch-master",aliases:["Maestro Occulto","Eldritch Master"]})]:[]),...(old&&knownInvocations(a).includes("protection-talisman")?[resource("invocation-talisman-protection","Protezione del Talismano",7,2+Math.floor((Number(a.livello)-1)/4),"lungo","D4 dopo un tiro salvezza fallito del portatore.",{mode:"check-event"})]:[]),...(old&&knownInvocations(a).includes("bond-talisman")?[resource("invocation-talisman-bond","Legame del Talismano",12,2+Math.floor((Number(a.livello)-1)/4),"lungo","Teletrasporto presso il portatore sullo stesso piano.",{mode:"attack-event"})]:[]),...(old&&l>=3&&warlockPact(a)==="talisman"?[resource("talisman","Patto del Talismano",3,2+Math.floor((Number(a.livello)-1)/4),"lungo","Un d4 a una prova fallita del portatore; riserva condivisa.",{mode:"check-event"})]:[]),...[6,7,8,9].map(n=>resource("arcanum-"+n,"Arcanum Mistico — livello "+n,2*n-1,1,"lungo","Scegli il tuo incantesimo Arcanum conosciuto nel grimorio. Il lancio usa questo privilegio invece di uno slot.",{mode:"arcanum",spellLevel:n}))];break;
 case "wizard":rows=[resource("arcane","Recupero Arcano",1,1,"lungo","Dopo un riposo breve, recupera slot per un totale di "+Math.ceil(l/2)+" livelli, nessuno superiore al 5°.",{mode:"arcane",aliases:["arcane recovery"]})];break;
 case "artificer":if(old)rows=[
  feature("tinker","Magia Minore",1,"Registra gli oggetti dotati di un piccolo effetto magico. Massimo "+(modifier(a,"int")??"—")+".",{action:"action",mode:"items",limit:modifier(a,"int")}),
  feature("infuse","Infondere Oggetti",2,"Tieni traccia delle infusioni applicate dopo il riposo lungo; oggetti e proprietà devono rispettare le infusioni conosciute.",{mode:"items",limit:l>=18?6:l>=14?5:l>=10?4:l>=6?3:2}),
  resource("flash","Lampo di Genio",7,modifier(a,"int"),"lungo","Aggiungi il modificatore di Intelligenza a una prova o tiro salvezza di una creatura idonea.",{action:"reaction",aliases:["flash of genius","lampo di genio"]})
 ];break;
 default:break;
 }
 return [...rows,...(old?extendedClassFeatures(a,c):[])].filter(r=>r.level<=l).map(r=>({...r,classId:c.id}));
}
export function halfOrc2014(a,refs=[]){const contexts=gameClassContexts(a,refs);return contexts.length>0&&contexts.every(c=>c.edition==="2014")&&["mezzorco","halforc"].includes(norm(a.razza).replace(/[\s\-'’]/g,""));}
export function classFeatures(a,refs=[]){
 const contexts=gameClassContexts(a,refs),features=contexts.flatMap(c=>featuresFor(a,c));
 if(contexts[0]?.edition==="2014")for(const r of aberrantResources(a,refs))features.push({...r,classId:contexts[0].id});
 if(contexts[0]?.edition==="2014")for(const r of strixhavenResources(a,refs))features.push({...r,classId:contexts[0].id});
 if(contexts[0]?.edition==="2014")for(const r of highSorceryResources(a,refs))features.push({...r,classId:contexts[0].id});
 if(contexts[0]?.edition==="2014")for(const r of planarResources(a,refs))features.push({...r,classId:contexts[0].id});
 if(contexts[0]?.edition==="2014")for(const r of solamniaResources(a,refs))features.push({...r,classId:contexts[0].id});
 if(contexts[0]?.edition==="2014")for(const r of runeCarverResources(a,refs))features.push({...r,classId:contexts[0].id});
 if(contexts[0]?.edition==="2014")for(const r of giantSuccessorResources(a,refs))features.push({...r,classId:contexts[0].id});
 if(contexts[0]?.edition==="2014"&&giantStrikeChoice(a,refs))features.push({...resource("giant-strike","Colpo dei Giganti",1,2+Math.floor((Number(a.livello)-1)/4),"lungo","Una volta per turno sul colpo con arma in mischia o arma da lancio.",{mode:"attack-event"}),classId:contexts[0].id});
 if(contexts[0]?.edition==="2014"&&classicDragonborn(a,refs))features.push({...resource("dragonborn-breath","Arma a Soffio",1,1,"breve","Tratto del Dragonide: energia della discendenza o ruggito di Paura Draconica, stessa riserva.",{mode:"attack-event",aliases:["Breath Weapon"]}),classId:contexts[0].id});
 if(halfOrc2014(a,refs))features.push({...resource("relentless-endurance","Resistenza Implacabile",1,1,"lungo","Tratto del Mezzorco: quando scendi a 0 PF e non sei ucciso sul colpo, puoi restare a 1 PF.",{mode:"damage-event",aliases:["Relentless Endurance"]}),classId:contexts[0].id});
 if(contexts[0]?.edition==="2014"){for(const f of [magicInitiateResource(a,refs),artificerInitiateResource(a,refs)])if(f)features.push({...f,classId:contexts[0].id});}
 if(contexts[0]?.edition==="2014"&&racialTalent(a,"fade-away",refs))features.push({...resource("fade-away","Scomparire",1,1,"breve","Reazione dopo danni effettivi: invisibile fino alla fine del prossimo turno, salvo attacco, danno inflitto o tiro salvezza imposto.",{mode:"damage-event"}),classId:contexts[0].id});
 if(halfOrc2014(a,refs)&&racialTalent(a,"orcish-fury",refs))features.push({...resource("orcish-fury","Furia Orchesca",1,1,"breve","Dado aggiuntivo sul colpo con arma semplice o da guerra; reazione separata dopo Resistenza Implacabile.",{mode:"attack-event"}),classId:contexts[0].id});
 if(contexts[0]?.edition==="2014"&&racialTalent(a,"second-chance",refs))features.push({...resource("second-chance","Seconda Possibilità",1,1,"breve","Reazione: costringi un aggressore visibile a ritirare il colpo; recupero a iniziativa o riposo.",{mode:"attack-event"}),classId:contexts[0].id});
 if(contexts[0]?.edition==="2014"&&hasFightingStyle(a,"superior-technique",refs))features.push({...resource("superiority-technique","Dado di Tecnica Superiore",1,1,"breve","Dado d6 indipendente, una manovra appresa.",{mode:"battle-event"}),classId:(contexts.find(c=>c.id==="fighter")??contexts[0]).id});
 if(contexts[0]?.edition==="2014"&&martialTalent(a,"martial-adept"))features.push({...resource("superiority-adept","Dado di Adepto Marziale",1,1,"breve","Dado d6 per due manovre conosciute.",{mode:"battle-event"}),classId:contexts[0].id});
 if(contexts[0]?.edition==="2014")features.push(...mentalFeatResources(a,refs).map(f=>({...f,classId:contexts[0].id})));
 const talents=Array.isArray(a.talenti)?a.talenti:typeof a.talenti==="string"?a.talenti.split(/[,;\n]/):[];
 if(contexts[0]?.edition==="2014"&&talents.some(t=>["fortunato","lucky"].includes(norm(typeof t==="string"?t:t?.nome||t?.name))))features.push({...resource("lucky","Fortunato",1,3,"lungo","Spendi un punto fortuna per tirare un altro d20 e scegliere quale risultato usare.",{mode:"check-event"}),classId:contexts[0].id});
 if(contexts[0]?.edition==="2014"&&talents.some(t=>norm(typeof t==="string"?t:t?.nome||t?.name)==="adepto di metamagia"))features.push({...resource("metamagic-adept","Punti di Adepto di Metamagia",1,2,"lungo","Due punti utilizzabili esclusivamente per la Metamagia, mai per creare slot.",{mode:"spell-event"}),classId:contexts[0].id});
 if(contexts[0]?.edition==="2014")for(const r of racialMagicResources(a,refs))features.push({...resource(r.id,r.label,1,1,r.recovery??"lungo","Lancio del talento verificato, senza slot.",{mode:"spell-event"}),classId:contexts[0].id});
 if(contexts[0]?.edition==="2014"&&svirfFeat(a,refs))for(const r of svirfResources)features.push({...resource(r.id,r.label,1,1,"lungo","Lancio innato verificato dal grimorio, senza slot.",{mode:"spell-event"}),classId:contexts[0].id});
 // 2014 divine channeling is a single shared pool. Oath-specific effects
 // remain governed by their verified subclass rules; do not invent timing.
 const paladin=contexts.find(c=>c.id==="paladin"&&c.level>=3&&c.edition==="2014");
 if(paladin&&features.some(f=>f.id==="channel")){const channel=features.find(f=>f.id==="channel");channel.details+=" Riserva condivisa anche con il giuramento del paladino; le opzioni del giuramento si gestiscono al tavolo.";}
 if(paladin&&!features.some(f=>f.id==="channel"))features.push({...resource("channel","Incanalare Divinità",3,1,"breve","Riserva condivisa delle opzioni del giuramento; scegli l’opzione secondo il suo tempo di attivazione al tavolo.",{mode:"oath-channel",aliases:["channel divinity","incanalare divinita"]}),classId:"paladin"});
 const divine=divinePowerResource(a,refs);
 if(divine&&(divinePowerEnabled(a)||(Array.isArray(a.risorse_gioco)&&a.risorse_gioco.some(r=>r?.id==="tf:"+divine.id||norm(r?.nome)===norm(divine.label)))))features.push(divine);
 return features;
}
const isResource=f=>Object.hasOwn(f,"total");
export const matchesFeature=(f,row)=>row?.id==="tf:"+f.id||f.id==="wild-shape"&&isWildShapeResource(row?.nome??row?.name)||[f.label,...(f.aliases||[])].some(n=>norm(n)===norm(row?.nome??row?.name));
export function featurePool(a,f){
 if(!isResource(f))return null;
 if(f.total===null)throw Error("Completa il punteggio di caratteristica richiesto.");
 const list=a.risorse_gioco??[];
 if(!Array.isArray(list))throw Error("Risorse salvate non riconosciute.");
 const matching=list.map((r,i)=>({r,i})).filter(({r})=>matchesFeature(f,r));
 if(f.total===Infinity)return {total:Infinity,used:0,available:Infinity,list,matching};
 if(matching.some(({r})=>integer(r.totale,1,100)===null||integer(r.usati??0,0,100)===null||Number(r.usati??0)>Number(r.totale)||(r.id!=="tf:"+f.id&&(r.recupero!==f.recovery||Number(r.totale)!==f.total))))throw Error("Contatore manuale incompatibile: correggi o rimuovi il duplicato nelle risorse manuali.");
 // Impulso di Potere stores charges, rather than a full pool of uses.
 // An increase to its maximum never creates new charges by itself.
 const used=f.preserveRemaining?f.total-Math.min(f.total,matching.length?matching.reduce((n,{r})=>n+Number(r.totale)-Number(r.usati??0),0):f.initialAvailable??0):Math.min(f.total,matching.reduce((n,{r})=>n+Number(r.usati??0),0));
 return {total:f.total,used,available:f.total-used,list,matching};
}
export function managedClassResource(a,row,refs=[]){
 return classFeatures(a,refs).some(f=>isResource(f)&&matchesFeature(f,row)&&(()=>{try{featurePool(a,f);return true;}catch{return false;}})());
}
export function adjustClassPool(a,f,delta){
 const p=featurePool(a,f);
 if(!p||!Number.isInteger(delta)||p.used+delta<0||delta>p.available)throw Error("Utilizzi non disponibili.");
 if(p.total===Infinity)return {};
 if(!p.matching.length&&p.list.length>=50)throw Error("Troppe risorse salvate.");
 const canonical={id:"tf:"+f.id,nome:f.label,totale:p.total,usati:p.used+delta,recupero:f.recovery};
 const indexes=new Set(p.matching.map(x=>x.i));
 return {risorse_gioco:p.matching.length?p.list.flatMap((r,i)=>i===p.matching[0].i?[canonical]:indexes.has(i)?[]:[r]):[...p.list,canonical]};
}
const emptyState=()=>({version:1,active:{},marks:{},items:{},short:false,long:false});
export function classState(a){
 const s=a.privilegi_classe_gioco;
 if(s==null)return emptyState();
 if(s.version!==1||!s.active||typeof s.active!=="object"||Array.isArray(s.active)||!s.marks||typeof s.marks!=="object"||!s.items||typeof s.items!=="object"||typeof s.short!=="boolean"||typeof s.long!=="boolean"||
 Object.entries(s.active).some(([k,r])=>!["rage","wild","awareness","fighting-spirit","countercharm","bladesong","hexblade-curse","divine-sense"].includes(k)||!r||!integer(r.rounds,1,6000)||typeof r.name!=="string"||r.name.length>100||k==="hexblade-curse"&&(r.rounds>10||typeof r.target!=="string"||!r.target.trim()||r.target.length>100)||k==="divine-sense"&&r.rounds>2||k==="bladesong"&&(r.rounds>10||r.armorCardId!==undefined&&(typeof r.armorCardId!=="string"||r.armorCardId.length>160)))||
 Object.values(s.marks).some(n=>!integer(n,1,999999))||Object.values(s.items).some(list=>!Array.isArray(list)||list.length>20||list.some(v=>typeof v!=="string"||v.length>100)))throw Error("Stato dei privilegi non riconosciuto: nessun dato modificato.");
 return s;
}
const statePatch=s=>({privilegi_classe_gioco:s});
export function rageBeyondDeathActive(a,refs=[]){try{classState(a);return rageBeyondDeathFromContexts(a,gameClassContexts(a,refs));}catch{return false;}}
export function fanaticalFocusAvailable(a,refs=[]){try{const c=zealotContext(gameClassContexts(a,refs)),s=classState(a);return Boolean(c?.level>=6&&s.active.rage&&(s.active.rage.edition==="2014"||s.active.rage.edition===undefined)&&!s.marks["fanatical-focus"]&&!classIncapacitated(a));}catch{return false;}}
export function spendFanaticalFocus(a,refs=[]){if(!fanaticalFocusAvailable(a,refs))throw Error("Concentrazione Fanatica già utilizzata in questa ira o non disponibile.");const s=classState(a);return statePatch({...s,marks:{...s.marks,"fanatical-focus":turnState(a).round}});}
export function classIncapacitated(a){return Boolean(a.suppliche_azioni_gioco?.tomb)||wildPlant(a)||integer(a.pf_attuali,0,9999)===0&&!rageBeyondDeathActive(a)&&!samuraiConscious(a)||(Array.isArray(a.effetti_attivi)&&a.effetti_attivi.some(r=>r.kind==="condition"&&isIncapacitating(r.name)));}
export function classSpellBlock(a){
 if(activePolymorph(a))return "Metamorfosi: non puoi lanciare incantesimi né usare i privilegi della forma normale.";
 const s=classState(a),contexts=gameClassContexts(a);
 if(contexts.some(c=>c.id==="barbarian")&&s.active.rage)return "Non puoi lanciare incantesimi durante l'Ira.";
 if(contexts.some(c=>c.id==="druid"&&c.level<18)&&s.active.wild)return "Non puoi lanciare incantesimi in Forma Selvatica.";
 return "";
}
export function classEndActive(a,key){
 const s=classState(a),active={...s.active};if(!active[key])return {};
 const patch=["rage","wild"].includes(key)?consumeTurnAction(a,"bonus"):{};delete active[key];const zero=key==="rage"&&String(a.pf_attuali)==="0"&&rageBeyondDeathActive(a);return {...patch,...statePatch({...s,active:zero?{}:active}),...(key==="rage"?{...frenzyEnding(a),...endGiantRage(a),...endBattleragerRage(a),...endWildBarbRage(a)}:{}),...(zero?rageEndsAtZero(a,gameClassContexts(a)):{})};
}
export function classIncapacityPatch(a,condition){
 const eye={...levitationLandingPatch(a,{effetti_attivi:(a.effetti_attivi??[]).filter(r=>!r.concentration)}),...endGiantStorm(a),...endCrownOnIncapacity(a),...endEchoOnIncapacity(a),...incapacitateInvocationFeatures(a),...endDragonMonk(a),...endDivineWings(a),...endElementalFangs(a),...endAstral(a),...endSwarmFlight(a),...endTelepathyOnIncapacity(a),...endUmbralOnIncapacity(a),...endCavalierMarks(a),...endPsiBulwark(a),...endTwilightAura(a),...endThirdEye(a),...endTotem(a),...clearGrapples(a)};
 if(a.privilegi_classe_gioco==null)return eye;
 const s=classState(a);const wild=activeWildForm(a);
 const unconscious=!condition||["privo di sensi","priva di sensi","incosciente","unconscious"].includes(norm(condition));
 // An incapacitating condition stops the performance, but rage and a
 // beast transformation end early specifically when unconscious.
 return {...eye,...statePatch({...s,active:unconscious?{}:{...(wild?{wild}:{}),...(s.active.rage?{rage:s.active.rage}:{}),...(s.active.awareness?{awareness:s.active.awareness}:{})}}),...(unconscious?{...elapseOath(a,0,true),...frenzyEnding(a),...endBattleragerRage(a),...endWildBarbRage(a),...rageEndsAtZero(a,gameClassContexts(a))}:{})};
}
export function classDamagePatch(a,n){
 if(!n||a.privilegi_classe_gioco==null||!classState(a).active.rage||classState(a).active.rage.edition==="2024")return {};
 const s=classState(a);return statePatch({...s,active:{...s.active,rage:{...s.active.rage,sustained:true}}});
}
export function classRoundPatch(a){
 if(a.privilegi_classe_gioco==null)return {};
 const s=classState(a),active={};
 for(const [k,r] of Object.entries(s.active)){
  if(r.rounds<=1||k==="rage"&&(gameClassContexts(a).find(c=>c.id==="barbarian")?.level??0)<15&&!r.sustained)continue;
  active[k]={...r,rounds:r.rounds-1,...(k==="rage"?{sustained:false}:{})};
 }
 const zero=Boolean(s.active.rage&&!active.rage&&String(a.pf_attuali)==="0"&&rageBeyondDeathActive(a));
 return {...statePatch({...s,active:zero?{}:active,short:false,long:false}),...(s.active.rage&&!active.rage?{...frenzyEnding(a),...endGiantRage(a),...endBattleragerRage(a),...endWildBarbRage(a)}:{}),...(zero?rageEndsAtZero(a,gameClassContexts(a)):{})};
}
export function classRestPatch(a,rest,refs=[]){
 const contexts=gameClassContexts(a,refs);
 if(!contexts.length&&a.privilegi_classe_gioco==null)return {};
 const s=classState(a);
 const keptWild=rest==="breve"&&s.active.wild?.rounds>600?{...s.active.wild,rounds:s.active.wild.rounds-600}:null;
 if(keptWild)delete keptWild.specialRecharge;
 const active=keptWild?{wild:keptWild}:{};
 const items={...s.items};delete items["battle-combat"];
 const patch={...statePatch({...s,active,items,marks:{},short:rest==="breve",long:rest==="lungo"}),...frenzyEnding(a),...endBattleragerRage(a)};
 if(rest==="breve"){let working=a;for(const f of classFeatures(a,refs).filter(r=>r.partial)){try{const p=featurePool(working,f);if(p.used){const update=adjustClassPool(working,f,-1);Object.assign(patch,update);working={...working,...update};}}catch{/* conflicting resource remains manual */}}}
 const celestial=contexts.find(c=>c.id==="warlock"&&c.edition==="2014"&&c.sub==="il celestiale"&&c.level>=10);
 if(celestial){const car=integer(a.car,1,30);if(car!==null){const offered=celestial.level+Math.floor((car-10)/2);patch.pf_temporanei=String(Math.max(integer(a.pf_temporanei,0,9999)??0,offered));Object.assign(patch,clearVigorIfHigher(a,offered));}}
 if(rest==="breve"&&contexts.some(c=>c.id==="sorcerer"&&c.edition==="2014"&&c.level>=20)){
  const working={...a,...patch},f=classFeatures(working,refs).find(r=>r.id==="sorcery");
  if(f){try{const p=featurePool(working,f);if(p.used)Object.assign(patch,adjustClassPool(working,f,-Math.min(4,p.used)));}catch{/* do not destroy conflicting manual resources */}}
 }
 const surge=classFeatures({...a,...patch},refs).find(r=>r.id==="power-surge");
 if(surge){try{const working={...a,...patch},p=featurePool(working,surge);if(rest==="lungo"||p.available===0)Object.assign(patch,adjustClassPool(working,surge,p.available-1));}catch{/* preserve conflicting saved resources */}}
 if(rest==="lungo"&&contexts.some(c=>c.id==="druid"&&c.sub==="circolo delle stelle"&&c.level>=6))patch.presagio_cosmico_gioco=null;
 if(rest==="breve"&&contexts.some(c=>c.id==="druid"&&c.sub==="circolo delle stelle"&&c.level>=6)&&a.presagio_cosmico_gioco?.last&&!a.presagio_cosmico_gioco.last.applied)patch.presagio_cosmico_gioco={...a.presagio_cosmico_gioco,last:{...a.presagio_cosmico_gioco.last,expired:true}};
 if(rest==="lungo"&&Array.isArray(a.slot_incantesimi)&&a.slot_incantesimi.some(r=>r.origine==="tf:sorcery"))patch.slot_incantesimi=a.slot_incantesimi.filter(r=>r.origine!=="tf:sorcery");
 return patch;
}
export function normalizeClassResources(a,refs=[]){
 let working=a,patch={};
 for(const f of classFeatures(a,refs).filter(isResource)){
  try{const p=featurePool(working,f);if(p.matching.length&&p.total!==Infinity&&(p.matching.length>1||p.matching[0].r.id==="tf:"+f.id)){const next=adjustClassPool(working,f,0);patch={...patch,...next};working={...working,...next};}}catch{/* retain conflicting manual values */}
 }
 return patch;
}
function slotRows(a){return (Array.isArray(a.slot_incantesimi)?a.slot_incantesimi:[]).flatMap((r,i)=>{const level=integer(r?.livello,1,9),total=integer(r?.totale,1,99),used=integer(r?.usati??0,0,99);return level&&total&&used!==null&&used<=total?[{i,level,total,used,recovery:r.recupero||"lungo",origin:r.origine}]:[];});}
export const classSlotRows=slotRows;
function alterSlot(a,index,delta){
 const r=slotRows(a).find(row=>row.i===integer(index,0,99));
 if(!r||r.used+delta<0||r.used+delta>r.total)throw Error("Slot non disponibile.");
 return {slot_incantesimi:a.slot_incantesimi.map((v,i)=>i===r.i?{...v,usati:r.used+delta}:v)};
}
const heal=(a,n)=>{const wild=activeWildForm(a);if(wild){const max=exhaustionEffectiveHPMax(a,wild.form.hp,true),current=Math.min(max,wild.hp);if(current>=max)throw Error("I PF sono già al massimo.");const s=classState(a);return statePatch({...s,active:{...s.active,wild:{...wild,hp:Math.min(max,current+n)}}});}const max=exhaustionEffectiveHPMax(a),current=integer(a.pf_attuali,0,9999)??max;if(!max||current===null)throw Error("Imposta prima i PF massimi.");if(current>=max)throw Error("I PF sono già al massimo.");return {pf_attuali:String(Math.min(max,current+n)),...(a.tiri_salvezza_morte!=null?{tiri_salvezza_morte:null}:{})};};
const shortText=v=>String(v??"").trim().slice(0,100);
export function featureBlock(a,f,refs=[],catalog=null){
 try{
  if(classIncapacitated(a))return "Personaggio incapacitato o a 0 PF.";
  const s=classState(a),t=turnState(a),c=gameClassContexts(a,refs).find(r=>r.id===f.classId)??classContext(a,refs);
  if(!c||!classFeatures(a,refs).some(r=>r.id===f.id))return "Privilegio non disponibile.";
  if(f.id==="countercharm"&&countercharmSilenced(a))return "Controfascino: non puoi esibirti nel Silenzio.";
  if(f.mode==="pact")return "";
  const extension=extensionBlock(a,c,f,t,s);if(extension)return extension;
  if(f.id==="master-duelist")return "Disponibile dopo un tiro per colpire mancato nel pannello Attacchi o nel grimorio.";
 if(f.mode==="ranger-optional-event")return "Disponibile nei pannelli Opzioni Ranger o Attacchi.";
 if(f.mode==="ranger-tireless-event")return "Disponibile nel pannello Esploratore Esperto.";
 if(f.mode==="damage-event")return "Disponibile nel pannello Registra danni quando scendi a 0 PF.";
  if(f.mode==="battle-event")return "Scegli una manovra nel suo pannello, collegata a un evento di combattimento.";
  if(f.mode==="check-event")return f.id==="fanatical-focus"?"Una volta per ira, nel pannello dei tiri salvezza falliti, anche contro morte.":f.id==="favored-gods"?"Disponibile negli attacchi, nel grimorio e nei tiri salvezza falliti.":f.id==="lucky"?"Disponibile negli attacchi, prove e tiri salvezza.":"Disponibile nel pannello Prove e tiri salvezza.";
  if(f.mode==="spell-event")return "Disponibile nel grimorio.";
  if(f.mode==="omen-event")return "Disponibile nel pannello Presagio Cosmico.";
  if(f.mode==="optional-divine-power")return "Disponibile nel pannello Imbrigliare il Potere Divino.";
  if(f.mode==="items")return "Automazione in attesa dei dati verificati di equipaggiamento e infusioni.";
  if(f.mode==="oath-channel")return watcherPaladin(a,refs)||gloryPaladin(a,refs)?"Disponibile nel pannello Giuramenti di Tasha.":"Opzioni del giuramento non ancora automatizzate: usa il contatore condiviso in Correggi utilizzi."
  if(["sneak","smite"].includes(f.mode)||f.mode==="martial"&&c.edition==="2014"){
   if(c.edition!=="2014"||!importedFeature(catalog,c,f.label))return "Automazione in attesa dei dati verificati del manuale.";
   if(f.mode==="sneak"&&!eligibleSneak(a))return "Nessun colpo idoneo registrato: registra l’attacco nel turno.";
   if(f.mode==="sneak"&&!sneakCandidates(a).length)return "Già utilizzato in questo turno.";
   if(f.mode==="smite"&&!eligibleSmite(a).length)return "Nessun colpo con arma in mischia disponibile.";
   if(f.mode==="martial"&&(!canUseMartialArts(a,null,"melee",catalog)||!attackLedger(a).some(r=>r.monkWeapon&&(!r.channel||r.channel==="action"))))return "Serve un attacco senz’armi o con arma da monaco; senza armatura e scudo.";
  }
  if(f.mode==="hunter-mark"&&Array.isArray(a.effetti_attivi)&&a.effetti_attivi.some(r=>r.concentration))return "Termina prima la concentrazione attiva.";
  if(f.mode==="eldritch-master"&&!slotRows(a).some(r=>r.recovery==="breve"&&r.level===5&&r.used>0&&(!r.origin||r.origin==="tf:pact")))return "Nessuno slot di Magia del Patto consumato.";
  if(f.mode==="arcane"&&!s.short)return "Disponibile dopo un riposo breve.";
  if(f.id==="infuse"&&!s.long)return "Disponibile dopo un riposo lungo.";
  if(f.mode==="rage"){const storm=stormRageBlock(a,refs);if(storm)return storm;}
  if(f.mode==="rage"&&s.active.rage||f.mode==="wild"&&(s.active.wild||a.trasformazione_attiva))return "Trasformazione già attiva.";
  if(f.id==="reckless"&&(t.attackAction||attackLedger(a).some(r=>r.channel!=="reaction"||r.reactionOutside===false)))return "Scegli Attacco Irruento prima del primo attacco del tuo turno.";
  if(f.mode==="surge"&&t.surgeUsed||f.mode==="once"&&s.marks[f.id]===t.round)return "Già utilizzato in questo turno.";
  const pool=featurePool(a,f);
  if(pool&&pool.available<=0&&f.mode!=="sorcery")return "Utilizzi esauriti.";
  return f.action?actionBlock(a,f.action,{surpriseRage:f.mode==="rage"&&c.edition==="2014"&&c.level>=7}):"";
 }catch(e){return e.message;}
}
export function applyClassFeature(a,id,input={},refs=[]){
 if(activePolymorph(a))throw Error("I privilegi della forma normale non sono disponibili durante Metamorfosi.");
 const f=classFeatures(a,refs).find(r=>r.id===id),c=gameClassContexts(a,refs).find(r=>r.id===f?.classId);
 if(!c||!f)throw Error("Privilegio non disponibile.");
 if(f.id==="inspiration"&&c.edition==="2014")return grantBardInspiration(a,input,refs);
 if(f.id==="wild-barb-awareness")return wildBarbAwareness(a,refs);
 if(f.id==="wild-barb-bolster")return wildBarbBolster(a,input,refs);
 const s=classState(a),t=turnState(a),l=c.level,mode=f.mode;
 const blocked=featureBlock(a,f,refs,input.catalog);if(blocked)throw Error(blocked);
 let patch={},next={...s},cost=1;
 const pool=isResource(f)?featurePool(a,f):null;
 if(f.action)Object.assign(patch,consumeTurnAction(a,f.action,mode==="hunter-mark"?{spell:true,ruleset:c.edition}:{surpriseRage:mode==="rage"&&c.edition==="2014"&&c.level>=7}));
 if(mode==="rage"){
  Object.assign(patch,stormRageStart(a,refs),beastRageStart(a,input.beastForm,refs),giantRageStart(a,input,refs),wildBarbRageStart(a,{...input.wildBarb,catalog:input.catalog},refs));
  const pounce=ragePounce({...a,...patch},input.pounceDistance,refs,input.dynamic,input.catalog);if(pounce)patch.turno_gioco={...patch.turno_gioco,instinctivePounce:pounce};
  next.active={...s.active,rage:{name:f.label,rounds:c.edition==="2024"?100:10,sustained:c.edition==="2024",edition:c.edition,...(berserker(a,refs)&&input.frenzy===true?{frenzy:true,frenzyRound:t.round}:{})}};
  if(zealotContext([c])){next.marks={...s.marks};delete next.marks["fanatical-focus"];}
  if(Array.isArray(a.effetti_attivi))patch.effetti_attivi=a.effetti_attivi.filter(r=>!r.concentration);
 }else if(mode==="wild"){
  const form=resolveWildForm(c,input.catalog,input.recordId);cost=form.wildUses??1;
  if(pool&&pool.available<cost)throw Error("La Forma Selvatica Elementale richiede 2 utilizzi disponibili.");
  next.active={...s.active,wild:form};Object.assign(patch,endSymbiotic(a));
 }else if(mode==="surge")Object.assign(patch,grantExtraAction(a,c.edition==="2024"));
 else if(mode==="heal-d10"){
  const roll=giftEverLiving(a,refs)?10:integer(input.amount,1,10);if(!roll)throw Error("Inserisci il risultato del d10 (1–10).");Object.assign(patch,heal(a,roll+l));
 }else if(mode==="lay"){
  if(c.edition==="2014"){const plan=layOnHandsPlan(a,input);cost=plan.cost;Object.assign(patch,plan.patch);if(plan.healSelf){Object.assign(patch,heal(a,cost));next=patch.privilegi_classe_gioco??next;}}
  else{cost=integer(input.amount,1,100);if(!cost)throw Error("Indica i punti da spendere.");if(input.target!=="ally")Object.assign(patch,heal(a,cost));}
 }else if(mode==="divine-sense"){
  next.active={...s.active,"divine-sense":{name:f.label,rounds:2}};
 }else if(mode==="choice"){
  if(!f.choices.includes(input.choice))throw Error("Scegli un'opzione.");
  if(c.edition==="2014"&&id==="cunning")patch.turno_gioco=cunningChoice(a,patch.turno_gioco,input.choice,refs);
  if(c.edition==="2014"&&id==="ki"&&input.choice==="Difesa Paziente"){
   patch.turno_gioco={...patch.turno_gioco,patientDefense:true,dodge:true};
  }
  if(c.edition==="2014"&&id==="ki"&&input.choice==="Passo del Vento"){
   if(!["dash","disengage"].includes(input.windAction))throw Error("Scegli Scatto o Disimpegno per Passo del Vento.");
   patch.turno_gioco={...patch.turno_gioco,stepWind:true,...(input.windAction==="dash"?{windDash:true}:{windDisengage:true})};
  }
  if(c.edition==="2014"&&id==="ki"&&input.choice==="Raffica di Colpi"){
   if(!t.attackAction)throw Error("Prima registra l’azione Attacco nel turno.");
   const frenzy=input.drunkenFrenzy===undefined?null:drunkenFrenzyPlan(a,input.drunkenFrenzy,refs);
   patch.turno_gioco={...patch.turno_gioco,...(drunkenMonk(a,refs)?{drunkenTechnique:true}:{}),bonusAttack:{key:"flurry",remaining:frenzy??2,...(frenzy?{drunkenFrenzy:true}:{})}};
  }
 }else if(mode==="martial"){
  if(c.edition==="2014"&&!attackLedger(a).some(r=>r.monkWeapon&&(!r.channel||r.channel==="action")))throw Error("Registra prima un attacco con arma da monaco o senz’armi.");
  if(c.edition==="2014")patch.turno_gioco={...patch.turno_gioco,bonusAttack:{key:"martial-arts",remaining:1}};
 }else if(mode==="hunter-mark"){
  const rows=a.effetti_attivi??[];
  if(!Array.isArray(rows)||rows.length>=50||rows.some(r=>!r||typeof r.id!=="string"||typeof r.concentration!=="boolean"||r.concentration))throw Error("Effetti o concentrazione non disponibili.");
  const name=shortText(input.name);if(!name)throw Error("Indica il bersaglio.");
  patch.effetti_attivi=[...rows,{id:"tf:hunter-mark:"+t.round,kind:"spell",name:"Marchio del Cacciatore",concentration:true,mode:"rounds",remaining_rounds:600,note:name,duration_label:"Concentrazione, fino a 1 ora"}];
 }else if(mode==="sneak"){
  const hit=sneakCandidates(a).find(r=>r.index===Number(input.attack??sneakCandidates(a)[0]?.index));if(!hit)throw Error("Nessun colpo idoneo disponibile.");next.marks={...s.marks,[hit.key]:t.round};patch.turno_gioco={...t,attacks:attackLedger(a).map((r,i)=>i===hit.index?{...r,sneakApplied:hit.key}:r)};
 }else if(mode==="once"){
  next.marks={...s.marks,[id]:t.round};if(id==="reckless")Object.assign(patch,battleragerReckless(a,input.battleragerTempChoice,refs));
 }else if(mode==="smite"||mode==="awareness"){
  const slot=slotRows(a).find(r=>r.i===integer(input.slot,0,99)&&r.used<r.total&&(mode!=="awareness"||r.recovery==="lungo"||r.origin==="tf:sorcery"));
  if(!slot)throw Error("Scegli uno slot disponibile.");
  if(mode==="smite")Object.assign(patch,smitePatch(a,input.attack??eligibleSmite(a)[0]?.index));
  Object.assign(patch,alterSlot(a,slot.i,1));
  if(mode==="awareness"){const miles=rangerAwarenessRange(a,input.terrain,refs);next.active={...s.active,awareness:{name:f.label+" · "+miles+(miles===1?" miglio":" miglia"),rounds:slot.level*10}};}
 }else if(mode==="sorcery"){
  if(input.direction==="points"){
   const slot=slotRows(a).find(r=>r.i===integer(input.slot,0,99)&&r.used<r.total);
   if(!slot||pool.used<slot.level)throw Error("Slot non disponibile o troppi punti rispetto al massimo.");
   cost=-slot.level;Object.assign(patch,alterSlot(a,slot.i,1));
  }else if(input.direction==="slot"){
   const level=integer(input.level,1,5);if(!level)throw Error("Scegli il livello dello slot.");
   if(c.edition==="2024"&&l<[0,2,3,5,7,9][level])throw Error("Non hai ancora il livello da stregone necessario.");
   if(c.edition==="2024")Object.assign(patch,consumeTurnAction(a,"bonus"));
   cost=[0,2,3,5,6,7][level];
   if(cost>pool.available)throw Error("Punti Stregoneria insufficienti.");
   const list=a.slot_incantesimi??[];if(!Array.isArray(list)||list.length>=50)throw Error("Troppi slot.");
   patch.slot_incantesimi=[...list,{livello:level,totale:1,usati:0,recupero:"manuale",origine:"tf:sorcery"}];
  }else throw Error("Scegli una conversione.");
 }else if(mode==="eldritch-master"){
  if(!integer(input.seconds,60,86400))throw Error("Registra almeno un minuto effettivo di supplica.");
  const eligible=new Set(slotRows(a).filter(r=>r.recovery==="breve"&&r.level===5&&r.used>0&&(!r.origin||r.origin==="tf:pact")).map(r=>r.i));
  if(!eligible.size)throw Error("Nessuno slot di Magia del Patto da recuperare.");
  patch.slot_incantesimi=a.slot_incantesimi.map((r,i)=>eligible.has(i)?{...r,usati:0}:r);
 }else if(mode==="arcane"){
  const picks=input.recover??{};let sum=0;
  let slots=a.slot_incantesimi??[];
  for(const [i,n] of Object.entries(picks)){
   if(!Number(n))continue;
   const row=slotRows(a).find(r=>r.i===integer(i,0,99)&&r.level<=5&&r.recovery==="lungo"&&!r.origin);
   const count=integer(n,1,99);if(!row||!count||count>row.used)throw Error("Slot da recuperare non valido.");
   sum+=row.level*count;slots=slots.map((r,j)=>j===row.i?{...r,usati:row.used-count}:r);
  }
  if(!sum||sum>arcaneRecoveryBudget(a,c,input.dynamic,input.attunedSpellbooks))throw Error("Superato il budget di "+f.label+", oppure nessuno slot scelto.");
  patch.slot_incantesimi=slots;
 }else if(mode==="extension"){const result=extensionEffect({...a,...patch},c,f,input,s,t,{heal,integer,refs});Object.assign(patch,result.patch);if(result.state)next=result.state;if(result.cost!==undefined)cost=result.cost;}
 else if(mode==="items")throw Error("Infusione o oggetto non verificabili automaticamente.");
 else if(mode==="arcanum")throw Error("Lancia l’Arcanum dal grimorio.");
 else if(mode==="pact")return {};
 if(pool)Object.assign(patch,adjustClassPool(a,f,cost));
 if(!["pact"].includes(mode))Object.assign(patch,statePatch(next));
 if(mode==="rage"&&patch.magia_selvaggia_barbaro_gioco?.last?.pendingSelf)Object.assign(patch,finalizeWildBarbSelf({...a,...patch},refs,input.dynamic,input.catalog));
 Object.assign(patch,recordPurpleFeature({...a,...patch},id,refs));
 Object.assign(patch,kiActionPatch(a,patch,f.action,refs));
 return patch;
}
export function removeClassItem(a,id,index){
 const s=classState(a);
 if(!["tinker","infuse"].includes(id))throw Error("Oggetto non valido.");
 return statePatch({...s,items:{...s.items,[id]:(s.items[id]??[]).filter((_,i)=>i!==index)}});
}
export function sustainRage(a,bonus=false){
 const s=classState(a);if(!s.active.rage)throw Error("Ira non attiva.");
 return {...(bonus?consumeTurnAction(a,"bonus"):{}),...statePatch({...s,active:{...s.active,rage:{...s.active.rage,sustained:true}}})};
}

export function arcanumFeature(a,level,refs=[]){return classFeatures(a,refs).find(f=>f.mode==="arcanum"&&f.spellLevel===level);}
export function arcanumBlock(a,card,level,refs=[]){
 const f=arcanumFeature(a,level,refs);if(!f)return "Arcanum non disponibile.";
 const chosen=classState(a).items[f.id]?.[0];if(chosen&&norm(chosen)!==norm(card.name))return "Hai già scelto "+chosen+" come Arcanum di questo livello.";
 return featurePool(a,f).available>0?"":"Arcanum già utilizzato: serve un riposo lungo.";
}
export function castArcanum(a,card,level,refs=[]){
 const blocked=arcanumBlock(a,card,level,refs);if(blocked)throw Error(blocked);
 const f=arcanumFeature(a,level,refs),s=classState(a);return {...adjustClassPool(a,f,1),...statePatch({...s,items:{...s.items,[f.id]:[shortText(card.name)]}})};
}

