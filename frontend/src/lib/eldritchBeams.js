import {luckyDie} from "./luckyRules";
import {foeSlayerInfo,foeSlayerPlan} from "./rangerFoeSlayer";
import {cosmicOmenAttackPending,recordCosmicOmenAttack} from "./starryForm";
import {strokeLuckFeature,strokeLuckAttackPlan,strokeLuckAttackPatch} from "./strokeLuck";
import {unseenTargetDisadvantage,feralSenses} from "./rangerBaseRules";
import {devilSightKnown,ghostGazeActive,borrowedSensesActive,ownSenseBlocked} from "./warlockSenses";
import {gunnerKnown} from "./tableCombatFeats";
import {planarFlareEffects} from "./planarFeats";
import {wildBarbBolsterActive,wildBarbBolsterDie} from "./wildMagicBarbarian";
import {exhaustionAttackDisadvantage} from "./exhaustionRules";
import {monkStunAdvantage} from "./monkStunRules";
import {steadyAimPending} from "./steadyAim";
import {hasSpellSniper} from "./spellTrainingFeats";
import {knownInvocations,agonizingBeamBonus} from "./warlockInvocations";
import {classSpellcasting,spellClassCandidates,classFeatures,featurePool,adjustClassPool} from "./classFeatures";
import {hexCurseMatches,hexCurseBonus} from "./hexblade";
import {genieWrath} from "./geniePatron";
import {turnState} from "./turnActions";
import {invocationFeatureState,oneShadowsActive} from "./warlockInvocationFeatures";
import {normalizeRuleName as norm} from "./transformationState";
const int=(v,min,max)=>String(v??"").trim()!==""&&Number.isInteger(Number(v))&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
const beamName=c=>norm(c?.name)==="deflagrazione occulta"&&Number(c?.attributes?.livello)===0;
const beamKeys=["agonizing","repelling","spear","lance-lethargy","grasp-hadar"];
export function invocationRangeCard(a,card,refs=[]){return beamName(card)&&knownInvocations(a,refs).includes("spear")?{...card,attributes:{...card.attributes,gittata:"90 m"}}:card;}
export function eldritchBeamPlan(a,card,options={}){
 const p=card?.attributes?.danno_dadi_verificati;if(!beamName(card)||p?.per!=="beam"||p.count!==1||p.sides!==10||p.mode!=="attack")return null;
 const known=knownInvocations(a,options.sourceRefs),sniper=hasSpellSniper(a,options.sourceRefs);
 const feral=feralSenses(a,options.sourceRefs),senses=feral||devilSightKnown(a,options.sourceRefs)||ghostGazeActive(a,options.sourceRefs)||borrowedSensesActive(a,options.sourceRefs)||ownSenseBlocked(a,"sight",options.sourceRefs);
 const cosmicOmen=cosmicOmenAttackPending(a,options.sourceRefs)?.modifier??0;
 const luckyFeature=classFeatures(a,options.sourceRefs).find(f=>f.id==="lucky"),luckyAvailable=luckyFeature?featurePool(a,luckyFeature).available:0;
 const foeSlayer=foeSlayerInfo(a,options.sourceRefs,options.dynamic)?.canUse===true&&options.reactionOutside!==true;
 const strokeLuck=Boolean(strokeLuckFeature(a,options.sourceRefs)),gunner=gunnerKnown(a,options.sourceRefs),wildBarbBoost=wildBarbBolsterActive(a,options.sourceRefs),steady=steadyAimPending(a,false,options.sourceRefs),stunned=Boolean(turnState(a).monkStuns?.length),exhausted=exhaustionAttackDisadvantage(a,options.sourceRefs),useSpellCandidates=luckyAvailable>0||foeSlayer||cosmicOmen||strokeLuck||wildBarbBoost||sniper||steady||gunner||senses&&!known.some(k=>beamKeys.includes(k))||(stunned||exhausted)&&!known.some(k=>beamKeys.includes(k));
 const casters=useSpellCandidates?spellClassCandidates(a,card,0,options).filter(c=>c.attack!==null):[];
 const caster=useSpellCandidates?(casters.length===1?casters[0]:null):classSpellcasting(a,options.sourceRefs).find(c=>c.id==="warlock"&&c.edition==="2014");
 if(!caster||caster.attack===null||!known.some(k=>beamKeys.includes(k))&&!wildBarbBoost&&!sniper&&!steady&&!stunned&&!exhausted&&!gunner&&!senses&&!strokeLuck&&!cosmicOmen&&!foeSlayer&&!luckyAvailable)return null;
 const n=Number(a.livello),count=1+(n>=5?1:0)+(n>=11?1:0)+(n>=17?1:0);
 const distance=(known.includes("spear")?90:36)*(options.metamagic==="distant"?2:1)*(sniper?2:1);
 return {count,distance,sniper,steady,gunner,senses,feral,strokeLuck,cosmicOmen,foeSlayer,luckyAvailable,wildBarbBoost,stunned,exhausted,attack:caster.attack,agonizing:agonizingBeamBonus(a,card,options.sourceRefs),push:known.includes("repelling"),pull:known.includes("grasp-hadar")&&!options.reactionOutside,slow:known.includes("lance-lethargy")&&!options.reactionOutside,invisible:oneShadowsActive(a,options.sourceRefs)};
}
const hexSpellTarget=(a,name)=>(a.effetti_attivi??[]).some(r=>r.kind==="spell"&&norm(r.name)==="sortilegio"&&norm(r.invocation_curse_target)===norm(name));
export function eldritchBeamRollMode(a,plan,r,options={}){
 const name=String(r?.name??"").trim(),mode=r?.mode??"normal",stunned=monkStunAdvantage(a,name),advantage=Boolean(planarFlareEffects(a,options.sourceRefs).attackAdvantage||stunned||mode==="advantage"||plan.steady&&(options.beamIndex??0)===0||plan.invisible&&r.seesInvisible!==true),disadvantage=Boolean(plan.exhausted||mode==="disadvantage"||r.adjacentThreat&&!plan.gunner||unseenTargetDisadvantage(a,{...r,darknessDistance:r.distance},options.sourceRefs));
 return advantage===disadvantage?"normal":advantage?"advantage":"disadvantage";
}
export function eldritchBeamHint(a,plan,r,options={}){
 const name=String(r?.name??"").trim(),d=Number(r?.distance),first=int(r?.first,1,20),ac=int(r?.ac,1,99),extra=int(r?.extra??0,-20,30),mode=r?.mode??"normal";
 if(r?.targetCreature===false||r?.unseenTarget!==undefined&&typeof r.unseenTarget!=="boolean"||r?.cover==="full"||plan.sniper&&!["none","half","three-quarters"].includes(r?.cover??"none"))return null;
 if(!text(name)||!Number.isFinite(d)||String(r?.distance??"").trim()===""||d<0||d>plan.distance||first===null||ac===null||extra===null||!["normal","advantage","disadvantage"].includes(mode))return null;
 const stunned=monkStunAdvantage(a,name),effective=eldritchBeamRollMode(a,plan,r,options);
 const second=effective==="normal"?null:int(r?.second,1,20);if(effective!=="normal"&&second===null)return null;
 let natural=effective==="advantage"?Math.max(first,second):effective==="disadvantage"?Math.min(first,second):first,lucky=null;
 if(r.lucky){try{if(!plan.luckyAvailable||typeof r.lucky!=="object")return null;
 const extra=int(r.lucky.extra,1,20),choice=r.lucky.choice??"extra";if(extra===null)return null;
 natural=luckyDie({first,second,extra,mode:effective,choice});lucky={first,second,extra,mode:effective,choice};
 }catch{return null;}}
 let wildBarbBonus=0;try{wildBarbBonus=wildBarbBolsterDie(a,"attack",r.wildBarbDie,options.sourceRefs);}catch{return null;}
 const cursed=hexCurseMatches(a,name,options.sourceRefs),omen=(options.beamIndex??0)===0?(plan.cosmicOmen??0):0,modifier=plan.attack+extra+wildBarbBonus+omen,originalAttack=natural+modifier,rawOutcome=natural===1?"miss":natural>=(cursed?19:20)?"critical":originalAttack>=ac?"hit":"miss";
 let foe=null;if(r.foeSlayer){try{if(!plan.foeSlayer||r.strokeLuck===true)return null;foe=foeSlayerPlan(a,{...r.foeSlayer,target:name,ac,external:0},{target:name,creature:true,outcome:rawOutcome,natural,modifier,critical:cursed?19:20,outside:options.reactionOutside===true},options.sourceRefs,options.dynamic);}catch{return null;}}
 const attack=foe?.mode==="attack"?foe.after:originalAttack;
 let stroke=null;if(r.strokeLuck===true){try{if(!plan.strokeLuck)return null;stroke=strokeLuckAttackPlan(a,{outcome:rawOutcome,withinRange:true},options.sourceRefs);}catch{return null;}}
 const outcome=stroke?"hit":foe?.outcome??rawOutcome;
 const count=outcome==="miss"?0:outcome==="critical"?2:1,hexCount=hexSpellTarget(a,name)?count:0;
 return {name,distance:d,natural,cursed,attack,outcome,rawOutcome,...(lucky?{lucky}:{}),...(foe?{foeSlayer:foe}:{}),...(omen?{omenModifier:omen}:{}),...(stroke?{strokeLuck:stroke.event}:{}),count,hexCount,...(r.unseenTarget===true?{unseenTarget:true,feralUnseen:Boolean(plan.feral),roll:effective}:{}),...(r.adjacentThreat?{adjacentThreat:true,gunnerIgnoredProximity:Boolean(plan.gunner),roll:effective}:{}),...(stunned?{monkStunnedTarget:name,roll:effective}:{}),...(plan.exhausted?{exhaustionDisadvantage:true,roll:effective}:{})};
}
export function resolveEldritchBeams(a,card,options={}){
 const rows=options.eldritchBeams;if(!rows)return null;
 const plan=eldritchBeamPlan(a,card,options),t=turnState(a);
 if(!plan||!Array.isArray(rows)||rows.length!==plan.count||options.invocation||options.ritual||options.arcanum||options.specialCast||options.damageOutcome||options.spellAugment||options.luckySpell||options.favoredSpell||options.duelistSpell||options.portentSpell||options.assassinSpell||options.graveTouch||options.spiritGhost||options.spiritFocus||options.powerSurge||options.wildBombardment||options.empowered||["empowered","seeking","transmuted","twinned"].includes(options.metamagic))throw Error("Registra tutti i raggi effettivi separatamente, senza combinare un secondo calcolo o correzione del tiro.");
 const luckyCount=rows.filter(r=>r?.lucky).length;if(luckyCount>(plan.luckyAvailable??0))throw Error("Fortunato: un punto per ogni raggio, senza superare gli utilizzi disponibili.");
 if(rows.filter(r=>r?.foeSlayer).length>1)throw Error("Sterminatore di Nemici può modificare soltanto un raggio nel tuo turno.");
 if(rows.filter(r=>r?.strokeLuck===true).length>1)throw Error("Colpo di Fortuna può trasformare un solo raggio mancato per utilizzo.");
 let pulled=t.eldritchPull===true,slowed=t.eldritchSlow===true,genie=t.genieWrath===true;
 const results=rows.map((r,beamIndex)=>{
  const hint=eldritchBeamHint(a,plan,r,{...options,beamIndex});if(!hint)throw Error("Indica nome, distanza effettiva entro "+plan.distance+" m, d20, CA e modificatori verificabili per ogni raggio, incluso un eventuale secondo d20.");
  const {name,distance:d,natural,cursed,attack,outcome}=hint;
  const hit=outcome!=="miss",count=hit?(outcome==="critical"?2:1):0,rolls=r.rolls??[],hexCount=hit&&hexSpellTarget(a,name)?count:0,hexRolls=r.hexRolls??[];
  if(!Array.isArray(rolls)||rolls.length!==count||rolls.some(d=>int(d,1,10)===null)||!Array.isArray(hexRolls)||hexRolls.length!==hexCount||hexRolls.some(d=>int(d,1,6)===null))throw Error("Registra i "+count+"d10 effettivi e "+hexCount+"d6 necrotici del raggio che colpisce.");
  const push=r.push==null||r.push===""?0:Number(r.push);if(!Number.isFinite(push)||push<0||push>3||push>0&&(!hit||!plan.push))throw Error("Deflagrazione Respingente: spinta fino a 3 m soltanto su un raggio riuscito.");
  if(r.pull===true&&(!hit||!plan.pull||pulled||options.reactionOutside===true))throw Error("Stretta di Hadar: un solo raggio riuscito nel tuo turno.");
  if(r.slow===true&&(!hit||!plan.slow||slowed||options.reactionOutside===true))throw Error("Lancia della Letargia: un solo raggio riuscito nel tuo turno.");
  if(r.pull===true)pulled=true;if(r.slow===true)slowed=true;
  const force=hit?Math.max(0,rolls.reduce((n,d)=>n+Number(d),0)+plan.agonizing+(cursed?hexCurseBonus(a,name,options.sourceRefs):0)+(hint.foeSlayer?.mode==="damage"?hint.foeSlayer.bonus:0)):0;
  const wrath=!genie&&hit?genieWrath(a,{outcome,decline:r.genieDecline===true},options.sourceRefs):null;if(wrath)genie=true;
  return {name,distance:d,natural,attack,outcome,...(hint.lucky?{lucky:hint.lucky}:{}),...(hint.foeSlayer?{foeSlayer:hint.foeSlayer}:{}),...(hint.omenModifier?{omenModifier:hint.omenModifier}:{}),...(hint.strokeLuck?{strokeLuck:hint.strokeLuck}:{}),force,...(hint.unseenTarget?{unseenTarget:true,feralUnseen:hint.feralUnseen,roll:hint.roll}:{}),...(hint.adjacentThreat?{adjacentThreat:true,gunnerIgnoredProximity:hint.gunnerIgnoredProximity,roll:hint.roll}:{}),...(hint.monkStunnedTarget?{monkStunnedTarget:hint.monkStunnedTarget,roll:hint.roll}:{}),...(hint.exhaustionDisadvantage?{exhaustionDisadvantage:true,roll:hint.roll}:{}),necrotic:hexRolls.reduce((n,d)=>n+Number(d),0),push,pull:r.pull===true?3:0,slow:r.slow===true?3:0,...(wrath?{genieWrath:wrath}:{})};
 });
 return {results,pulled,slowed,genie,luckyCount,strokeLuck:results.some(r=>r.strokeLuck),foeSlayer:results.find(r=>r.foeSlayer)?.foeSlayer??null,slowTargets:results.filter(r=>r.slow).map(r=>r.name),total:results.reduce((n,r)=>n+r.force+r.necrotic+(r.genieWrath?.amount??0),0)};
}
export function recordEldritchBeams(a,result,refs=[]){if(!result)return {};const t=turnState(a),s=invocationFeatureState(a),slow=(s.beamSlow??[]).filter(r=>r.remaining>0),newSlow=result.slowTargets.map(name=>({name,remaining:2}));const resourcePatch={...(result.strokeLuck?strokeLuckAttackPatch(a,{outcome:"miss",withinRange:true},refs):{})};if(result.luckyCount){const after={...a,...resourcePatch},lucky=classFeatures(after,refs).find(f=>f.id==="lucky");if(!lucky||featurePool(after,lucky).available<result.luckyCount)throw Error("Punti fortuna esauriti.");Object.assign(resourcePatch,adjustClassPool(after,lucky,result.luckyCount));}return {...(result.results[0]?.omenModifier?recordCosmicOmenAttack(a,result.results[0].attack,refs):{}),...resourcePatch,turno_gioco:{...t,lastEldritchBeams:result.results,...(result.foeSlayer?{lastFoeSlayer:result.foeSlayer}:{}),eldritchPull:result.pulled,eldritchSlow:result.slowed,genieWrath:result.genie},...(newSlow.length?{suppliche_azioni_gioco:{...s,beamSlow:[...slow.filter(r=>!newSlow.some(x=>norm(x.name)===norm(r.name))),...newSlow]}}:{})};}
