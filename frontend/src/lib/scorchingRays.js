import {scribesDamagePlan,validScribeDamageRecord} from "./scribesRules";
import {enhancedArcaneFocusBonus} from "./artificerInfusions";
import {metamagicCharismaCap,effectiveAbilityModifier} from "./effectiveAbility";
import {selfSlowed} from "./slowSpellRules";
import {signCurseDamageTargets,signCurseDamage} from "./bestowCurseRules";
import {selfBaned} from "./baneSpellRules";
import {selfShrouded} from "./shroudSpellRules";
import {seekingBeamHint,eldritchBeamRollMode,recordEldritchBeams} from "./eldritchBeams";
import {reviewedSpellCandidates,verifiedSpellMechanics} from "./verifiedSpellMechanics";
import {spellClassCandidates,classFeatures,featurePool} from "./classFeatures";
import {elementalAdeptLearned,hasAdvanceFeat} from "./abilityAdvance";
import {flegestoTalent} from "./flegestoRules";
import {cosmicOmenAttackPending} from "./starryForm";
import {foeSlayerInfo} from "./rangerFoeSlayer";
import {strokeLuckFeature} from "./strokeLuck";
import {feralSenses} from "./rangerBaseRules";
import {devilSightKnown,ghostGazeActive,borrowedSensesActive,ownSenseBlocked} from "./warlockSenses";
import {gunnerKnown,poisonerKnown} from "./tableCombatFeats";
import {transmutableDamageTypes} from "./metamagicOptions";
import {wildBarbBolsterActive} from "./wildMagicBarbarian";
import {exhaustionAttackDisadvantage} from "./exhaustionRules";
import {steadyAimPending} from "./steadyAim";
import {hasSpellSniper} from "./spellTrainingFeats";
import {hexCurseBonus} from "./hexblade";
import {genieWrath,genieInfo} from "./geniePatron";
import {oneShadowsActive} from "./warlockInvocationFeatures";
import {gameRuleset,turnState} from "./turnActions";
import {normalizeRuleName as norm} from "./transformationState";
import {dragonAffinityPlan} from "./sorcererOrigins";
import {evoker,reviewedEvocation,overchannelCastingPlan} from "./evocationRules";
import {wildfireBondEvent} from "./wildfireDruid";
import {spiritFocusBonus} from "./spiritsBard";
import {alchemicalBonus,firearmBonus} from "./artificerSpecialties";
import {radiantSoulBonus} from "./celestialPatron";
import {destructiveWrathPlan} from "./tempestCleric";

const integer=(v,min,max)=>String(v??"").trim()!==""&&Number.isInteger(Number(v))&&Number(v)>=min&&Number(v)<=max;
const defenses=["normal","resistant","immune","vulnerable"];
const namedRay=card=>["raggio rovente","scorching ray"].includes(norm(card?.name));
const applyDefense=(amount,defense,ignore=false)=>defense==="immune"?0:defense==="vulnerable"?2*amount:defense==="resistant"&&!ignore?Math.floor(amount/2):amount;

// The owner-verified 2014 profile is two d6 per ray, three rays at tier two,
// plus one ray per higher slot. Each physical target and roll is a table fact.
export function verifiedScorchingRay(card,catalog){
 const c=verifiedSpellMechanics(card,catalog),p=c?.attributes?.danno_dadi_verificati;
 return namedRay(c)&&reviewedSpellCandidates(card,catalog).length>0&&Number(c.attributes.livello)===2&&p?.mode==="attack"&&p.per==="ray"&&p.count===2&&p.sides===6&&Array.isArray(c.attributes.tipi_danno)&&c.attributes.tipi_danno.map(norm).join()==="fuoco"?c:null;
}
export function scorchingRayPlan(a,card,slotLevel,options={}){
 const c=verifiedScorchingRay(card,options.catalog);
 if(gameRuleset(a,options.sourceRefs)!=="2014"||!c||!integer(slotLevel,2,9))return null;
 const casters=spellClassCandidates(a,c,2,options).filter(c=>c.edition==="2014"&&c.maxKnownLevel>=2&&c.attack!==null);
 const choice=options.rayCaster||options.scribesDamage?.caster,caster=choice?casters.find(c=>c.id===choice):casters.length===1?casters[0]:null;
 let scribe=null,scribeError="";
 try{scribe=scribesDamagePlan(a,card,slotLevel,options);if(scribe&&(scribe.mode!=="ray"||scribe.from!=="fuoco"||caster?.id!=="wizard"))throw Error("Libro Risvegliato: scegli il lancio da Mago per i raggi.");}catch(e){scribeError=e.message;}
 const damageType=scribe&&!scribeError?scribe.type:options.metamagic==="transmuted"?norm(options.transmuteTo):"fuoco";
 if(options.metamagic==="transmuted"&&(!transmutableDamageTypes.includes(damageType)||damageType==="fuoco"||norm(options.transmuteFrom||"fuoco")!=="fuoco"))return null;
 if(!casters.length)return null;
 const sniper=hasSpellSniper(a,options.sourceRefs),feral=feralSenses(a,options.sourceRefs),senses=feral||devilSightKnown(a,options.sourceRefs)||ghostGazeActive(a,options.sourceRefs)||borrowedSensesActive(a,options.sourceRefs)||ownSenseBlocked(a,"sight",options.sourceRefs);
 const lucky=classFeatures(a,options.sourceRefs).find(f=>f.id==="lucky");
 const f=genieInfo(a,options.sourceRefs),overchannel=overchannelCastingPlan(a,c,Number(slotLevel),options),maximized=Boolean(options.overchannel&&overchannel?.validCaster&&caster?.id==="wizard");
 return {ray:true,damageType,scribe,scribeError,overchannel,maximized,destructiveAvailable:maximized?0:destructiveWrathPlan(a,c,damageType,options)?.pool.available??0,casters,caster:caster?.id??null,attack:caster?.attack??null,count:selfSlowed(a)?1:1+Number(slotLevel),slotLevel:Number(slotLevel),distance:36*(sniper?2:1)*(options.metamagic==="distant"?2:1),sniper,focusBonus:enhancedArcaneFocusBonus(a,options.sourceRefs),feral,senses,steady:steadyAimPending(a,options.reactionOutside===true,options.sourceRefs),gunner:gunnerKnown(a,options.sourceRefs)||hasAdvanceFeat(a,"crossbow-expert"),strokeLuck:Boolean(strokeLuckFeature(a,options.sourceRefs)),cosmicOmen:cosmicOmenAttackPending(a,options.sourceRefs)?.modifier??0,foeSlayer:foeSlayerInfo(a,options.sourceRefs,options.dynamic)?.canUse===true,luckyAvailable:lucky?featurePool(a,lucky).available:0,wildBarbBoost:wildBarbBolsterActive(a,options.sourceRefs),stunned:Boolean(turnState(a).monkStuns?.length),exhausted:exhaustionAttackDisadvantage(a,options.sourceRefs),curseTargets:signCurseDamageTargets(a),bane:selfBaned(a),shroudInvisible:selfShrouded(a),invisible:oneShadowsActive(a,options.sourceRefs),adept:elementalAdeptLearned(a).includes(damageType),poisonResistance:damageType==="veleno"&&poisonerKnown(a,options.sourceRefs),flames:damageType==="fuoco"&&flegestoTalent(a,options.sourceRefs),empowered:options.metamagic==="empowered"||options.empowered===true,seeking:options.metamagic==="seeking"||options.seeking===true,closeRangeFeat:gunnerKnown(a,options.sourceRefs)?"Pistolero":hasAdvanceFeat(a,"crossbow-expert")?"Esperto di Balestre":null,genieType:f?.damageType??null,push:false,pull:false,slow:false,agonizing:0};
}
export function scorchingRayHint(a,plan,r,options={}){
 if(!plan?.caster||plan.attack===null)return null;
 const h=seekingBeamHint(a,plan,r,options);return h?{...h,count:h.count*2}:null;
}
export {eldritchBeamRollMode as scorchingRayRollMode};

export function resolveScorchingRays(a,card,slotLevel,options={}){
 const rows=options.scorchingRays;if(!rows){if((options.overchannel||options.scribesDamage)&&verifiedScorchingRay(card,options.catalog))throw Error("Registra tutti i raggi effettivi per la modifica scelta.");return null;}
 const c=verifiedSpellMechanics(card,options.catalog),plan=scorchingRayPlan(a,card,slotLevel,options),t=turnState(a);
 if(!plan?.caster||!Array.isArray(rows)||rows.length!==plan.count||options.invocation||options.ritual||options.arcanum||options.specialCast||options.damageOutcome||options.eldritchBeams||options.spellAugment||options.luckySpell||options.favoredSpell||options.duelistSpell||options.portentSpell||options.assassinSpell||options.entropicSpell||options.graveTouch||options.spiritGhost||options.powerSurge||options.wildBombardment||options.harvest||options.deathReaper||options.hexNatural||options.destructiveWrath||options.metamagic==="twinned"||options.seekingOriginal||options.seekingReroll||options.seekingOther)throw Error("Raggio Rovente: scegli la classe e registra tutti i raggi separati, senza un secondo calcolo o modifica non compatibile.");
 if(plan.scribeError)throw Error(plan.scribeError);
 if(options.overchannel&&(!plan.maximized||!plan.overchannel?.validCaster||plan.caster!=="wizard"))throw Error("Saturazione Magica: Raggio Rovente da Mago con slot dal 2° al 5° livello.");
 const seekingCount=rows.filter(r=>r?.seeking).length;
 if(seekingCount!==(plan.seeking?1:0))throw Error("Incantesimo Mirato: scegli un singolo raggio effettivamente mancato, senza duplicare il tiro.");
 const destructiveCount=rows.filter(r=>r?.destructive===true).length;
 if(rows.some(r=>r?.destructive!==undefined&&typeof r.destructive!=="boolean")||destructiveCount>plan.destructiveAvailable)throw Error("Ira Distruttiva: un utilizzo di Incanalare Divinità per ogni tiro di danno da fulmine o tuono massimizzato.");
 const luckyCount=rows.filter(r=>r?.lucky).length;
 if(luckyCount>plan.luckyAvailable||rows.filter(r=>r?.foeSlayer).length>1||rows.filter(r=>r?.strokeLuck===true).length>1)throw Error("Una risorsa per ogni raggio, senza superare gli utilizzi effettivi.");
 const hints=rows.map((r,i)=>{
  const h=scorchingRayHint(a,plan,r,{...options,beamIndex:i});if(!h)throw Error("Indica bersaglio, distanza, CA, d20 e modificatori verificabili per tutti i raggi.");
  if(!defenses.includes(r.defense??"normal")||!defenses.includes(r.hexDefense??"normal")||!defenses.includes(r.genieDefense??"normal"))throw Error("Difesa del bersaglio non riconosciuta.");
  if(r.destructive===true&&(h.outcome==="miss"||!plan.destructiveAvailable))throw Error("Ira Distruttiva richiede un raggio riuscito.");
  if(!Array.isArray(r.rolls??[])||(r.rolls??[]).length!==(r.destructive===true||plan.maximized?0:h.count)||(r.rolls??[]).some(v=>!integer(v,1,6))||!Array.isArray(r.hexRolls??[])||(r.hexRolls??[]).length!==h.hexCount||(r.hexRolls??[]).some(v=>!integer(v,1,6)))throw Error("Registra "+(plan.maximized?0:h.count)+"d6 "+plan.damageType+" e "+h.hexCount+"d6 necrotici per il raggio effettivo.");
  return h;
 });
 const finalDice=rows.map((r,i)=>{
  const raw=(r.rolls??[]).map(Number),emp=r.empoweredRerolls??{},flame=r.flamesRerolls??{};
  const keys=obj=>{if(typeof obj!=="object"||Array.isArray(obj))throw Error("Registro ritiri non riconosciuto.");return Object.keys(obj).filter(k=>String(obj[k]??"").trim()!=="");};
  const ekeys=keys(emp),fkeys=keys(flame),valid=(ks,obj)=>ks.every(k=>/^\d+$/.test(k)&&String(Number(k))===k&&Number(k)<raw.length&&integer(obj[k],1,6));
  if(!valid(ekeys,emp)||ekeys.length&&!plan.empowered)throw Error("Ritiri di Incantesimo Potenziato non validi.");
  const after=raw.map((v,j)=>ekeys.includes(String(j))?Number(emp[j]):v);
  if(!valid(fkeys,flame)||fkeys.length&&(!plan.flames||fkeys.some(k=>after[Number(k)]!==1)))throw Error("Fiamme di Flegesto: ritira soltanto 1 effettivi da fuoco.");
  return {values:r.destructive===true||plan.maximized?Array(hints[i].count).fill(6):after.map((v,j)=>fkeys.includes(String(j))?Number(flame[j]):v),rerolled:ekeys.length,flamesRerolled:fkeys.length};
 });
 const rerolled=finalDice.reduce((n,r)=>n+r.rerolled,0),cap=metamagicCharismaCap(a,options.dynamic);
 if(plan.empowered&&(!rerolled||!Number.isFinite(cap)||rerolled>cap))throw Error("Incantesimo Potenziato richiede da uno a "+cap+" dadi ritirati complessivamente, anche su raggi diversi.");
 const firstHit=hints.findIndex(h=>h.outcome!=="miss"),selected=options.rayBonusIndex==null||options.rayBonusIndex===""?firstHit:Number(options.rayBonusIndex);
 if(selected===-1&&firstHit!==-1||selected!==-1&&(!integer(selected,0,hints.length-1)||hints[selected].outcome==="miss"))throw Error("Scegli un raggio riuscito per i bonus che si applicano una sola volta.");
 const selectedMax=selected>=0&&rows[selected].destructive===true;
 const affinity=dragonAffinityPlan(a,c,plan.damageType,options);
 const evocation=evoker(a,options.sourceRefs)?.level>=10&&plan.caster==="wizard"&&reviewedEvocation(c,options.catalog)?Math.max(0,effectiveAbilityModifier(a,"int",options.dynamic)??0):0;
 const wildfire=wildfireBondEvent(a,card,slotLevel,options);
 let extraFocus=0,flatFocus=0;
 if(options.spiritFocus?.kind==="damage"){if(plan.caster!=="bard"||options.artificerFocus)throw Error("Il focus spirituale richiede il lancio da Bardo.");extraFocus=spiritFocusBonus(a,c,selectedMax?{...options,spiritFocus:{...options.spiritFocus,roll:6}}:options,"damage");}
 if(options.artificerFocus==="firearm"){const p=firearmBonus(a,c,2,options);if(plan.caster!=="artificer"||p?.selected!=="artificer"||!selectedMax&&!integer(options.firearmRoll,1,8))throw Error("Usa il focus inciso e il d8 effettivo da Artefice.");extraFocus=selectedMax?8:Number(options.firearmRoll);}
 if(options.artificerFocus==="alchemist"){const p=alchemicalBonus(a,c,2,options);if(plan.caster!=="artificer"||!p?.valid||!["acido","fuoco","necrotico","veleno"].includes(plan.damageType))throw Error("Sapiente Alchemico richiede il lancio da Artefice e un tipo di danno compatibile.");flatFocus=p.bonus;}
 const radiant=options.radiantSoul===true?radiantSoulBonus(a,plan.damageType,options.sourceRefs,options.dynamic):0;
 if(options.radiantSoul===true&&(radiant==null||selected<0||norm(hints[selected].name)!==norm(options.radiantTarget)))throw Error("Anima Radiosa: indica il bersaglio del raggio scelto.");
 let genie=t.genieWrath===true;
 const die=v=>plan.adept&&Number(v)===1?2:Number(v);
 const results=hints.map((h,i)=>{
  const r=rows[i],hit=h.outcome!=="miss",once=i===selected,rolls=finalDice[i].values,hexRolls=r.hexRolls??[];
  const wrath=!genie&&hit?genieWrath(a,{outcome:h.outcome,decline:r.genieDecline===true,outside:options.reactionOutside===true},options.sourceRefs):null;
  if(wrath)genie=true;
  const rawFire=hit?rolls.reduce((n,v)=>n+die(v),0)+(h.cursed?hexCurseBonus(a,h.name,options.sourceRefs):0)+(h.foeSlayer?.mode==="damage"?h.foeSlayer.bonus:0)+(once?(affinity&&!affinity.decline?affinity.bonus:0)+evocation+flatFocus+die(extraFocus)+die(wildfire?.kind==="damage"?wildfire.die:0)+(radiant??0):0):0;
  const fire=applyDefense(Math.max(0,rawFire),r.defense??"normal",plan.adept||plan.poisonResistance);
  const necrotic=applyDefense(hexRolls.reduce((n,v)=>n+Number(v),0),r.hexDefense??"normal");
  const genieDamage=wrath?applyDefense(wrath.amount,wrath.type===plan.damageType?(r.defense??"normal"):(r.genieDefense??"normal")):0;
  const curse=signCurseDamage(a,{target:h.name,hit,critical:h.outcome==="critical",rolls:r.signCurseRolls,defense:r.signCurseDefense});
  return {...h,...(curse?{signCurseDamage:curse}:{}),fire,damageType:plan.damageType,...(plan.scribe?{scribesDamage:plan.scribe}:{}),...(r.destructive?{destructive:true}:{}),necrotic,...(wrath?{genieWrath:wrath,genieDamage}:{}),rawFire,defense:r.defense??"normal",rerolled:finalDice[i].rerolled,flamesRerolled:finalDice[i].flamesRerolled,onesAdjusted:plan.adept?rolls.filter(v=>Number(v)===1).length+(once?Number(extraFocus===1)+Number(wildfire?.kind==="damage"&&wildfire.die===1):0):0};
 });
 return {results,damageType:plan.damageType,destructiveCount,genie,luckyCount,rerolled,seekingAttack:results.find(r=>r.seeking)?.seeking??null,strokeLuck:results.some(r=>r.strokeLuck),foeSlayer:results.find(r=>r.foeSlayer)?.foeSlayer??null,pulled:t.eldritchPull===true,slowed:t.eldritchSlow===true,slowTargets:[],wildfireBonus:selected>=0&&wildfire?.kind==="damage"?die(wildfire.die):0,total:results.reduce((n,r)=>n+r.fire+r.necrotic+(r.genieDamage??0)+(r.signCurseDamage?.damage??0),0)};
}
export function recordScorchingRays(a,result,refs=[]){
 if(!result)return {};
 // The shared attack resolver has already validated each resource, including
 // a single Cosmic Omen/Foe Slayer/Stroke of Luck and one Lucky point per ray.
 // Keep the result in its own ledger, without inventing warlock movement.
 const rollPatch=recordEldritchBeams(a,result,refs),old=turnState(a),{lastEldritchBeams,...turn}=rollPatch.turno_gioco;
 return {...rollPatch,turno_gioco:{...turn,...(old.lastEldritchBeams?{lastEldritchBeams:old.lastEldritchBeams}:{}),lastScorchingRays:result.results}};
}

export function validScorchingRayDamageRecord(r,slotLevel){
 const type=r.damageType??"fuoco";
 if(r.scribesDamage!==undefined)return validScribeDamageRecord(r.scribesDamage,slotLevel,"ray")&&r.scribesDamage.from==="fuoco"&&r.scribesDamage.type===type;
 return ["fuoco","acido","freddo","fulmine","veleno","tuono"].includes(type);
}
