import {enhancedArcaneFocusBonus} from "./artificerInfusions";
import {spellAttackCoverBonus} from "./spellSniperRules";
import {banePenalty} from "./baneSpellRules";
import {selfShrouded,endSelfShroud} from "./shroudSpellRules";
import {heldMonster,heldMonsterCritical} from "./holdMonsterRules";
import {luckyDie} from "./luckyRules";
import {feralSenses,unseenTargetDisadvantage} from "./rangerBaseRules";
import {gunnerKnown} from "./tableCombatFeats";
import {hasAdvanceFeat} from "./abilityAdvance";
import {activePolymorph} from "./shapechanger";
import {giantCloudInvisible,endGiantCloud} from "./giantFeatRules";
import {fadeAwayInvisible,endFadeAway} from "./fadeAwayRules";
import {exhaustionAttackDisadvantage} from "./exhaustionRules";
import {monkStunAdvantage} from "./monkStunRules";
import {favoredFoeHit,natureVeilActive} from "./optionalRanger";
import {starMapHeld} from "./starMapRules";
import {hasSpellSniper} from "./spellTrainingFeats";
import {classState,gameClassContexts,hasMulticlass,classFeatures,featurePool,adjustClassPool,classIncapacitated} from "./classFeatures";
import {gameNumber,gameResources,gameVitals} from "./characterPlay";
import {reconcileWildShape} from "./wildShapeResource";
import {consumeTurnAction,turnState,actionBlock} from "./turnActions";
import {activeEffects} from "./characterLivingCards";
import {STARRY_ID,STARRY_ROUNDS,STARRY_VARIANTS,readStarryState,isIncapacitating} from "./transformationState";

const subclasses=["circolo delle stelle","circle of stars","circle of the stars"];
const druidContext=attrs=>gameClassContexts(attrs).find(c=>c.id==="druid");
export const isStarsCharacter=attrs=>subclasses.includes(druidContext(attrs)?.sub);
export const starryLevel=attrs=>druidContext(attrs)?.level??null;
export function starryEligibility(attrs,sourceRefs=[]){
 if(!isStarsCharacter(attrs))return {ok:false,reason:"Disponibile per il Druido del Circolo delle Stelle."};
 if((Array.isArray(sourceRefs)&&sourceRefs.some(r=>String(r?.ruleset)==="2024"))||String(attrs.regolamento||"").includes("2024"))return {ok:false,reason:"Questa automazione usa le regole 2014; per il regolamento 2024 gestisci gli utilizzi manualmente."};
 if(!(starryLevel(attrs)>=2))return {ok:false,reason:"La Forma Siderale è disponibile dal livello 2 da druido."};
 if(activePolymorph(attrs))return {ok:false,reason:"La Metamorfosi sostituisce le capacità della classe: termina prima la forma."};
 return {ok:true};
}
export function sharedWildShape(attrs){
 if(starryLevel(attrs)===20&&!hasMulticlass(attrs))return {unlimited:true,available:Infinity,total:Infinity};
 const pool=reconcileWildShape(attrs),{list,index}=pool;
 if(index>=0){
  const row=gameResources({...attrs,risorse_gioco:list}).find(s=>s.index===index);
  return {...pool,row,available:pool.total-pool.used,created:false};
 }
 if(list.some(r=>r?.id==="tf:wild-shape")||list.length>=50)throw Error("Impossibile creare un contatore condiviso: verifica le risorse della scheda.");
 return {list,available:2,total:2,used:0,created:true};
}
export function adjustWildShape(attrs,delta=0){
 const pool=sharedWildShape(attrs);
 if(pool.unlimited)return {};
 const used=Math.max(0,Math.min(pool.total,pool.used+delta));
 return {risorse_gioco:pool.created?[...pool.list,{id:"tf:wild-shape",nome:"Forma Selvatica",totale:2,usati:used,recupero:"breve"}]:pool.list.map((r,i)=>i===pool.row.index?{...r,usati:used}:r)};
}

const shapeRow=variant=>({id:STARRY_ID,kind:"transformation",transformation:"starry",variant,name:"Forma Siderale",mode:"rounds",remaining_rounds:STARRY_ROUNDS,concentration:false,note:"",duration_label:"10 minuti"});
export function activateStarryForm(attrs,variant,sourceRefs=[]){
 const eligibility=starryEligibility(attrs,sourceRefs);
 if(!eligibility.ok)throw Error(eligibility.reason);
 if(!Object.hasOwn(STARRY_VARIANTS,variant))throw Error("Scegli una costellazione.");
 const rows=activeEffects(attrs);
 if(classState(attrs).active.wild)throw Error("Termina prima la Forma Selvatica.");
 if(readStarryState(attrs))throw Error("La Forma Siderale è già attiva.");
 if(rows.some(r=>r.kind==="condition"&&isIncapacitating(r.name))||gameVitals(attrs).current===0)throw Error("Il personaggio è incapacitato o a 0 PF.");
 const pool=sharedWildShape(attrs);
 if(pool.available<=0)throw Error("Non hai utilizzi di Forma Selvatica disponibili.");
 const action=consumeTurnAction(attrs,"bonus"),patch={...action,trasformazione_attiva:shapeRow(variant)};
 if(variant==="archer")patch.turno_gioco={...action.turno_gioco,starryInitialArcher:true};
 if(!pool.unlimited){
  const list=pool.list;
  patch.risorse_gioco=pool.created?[...list,{id:"tf:wild-shape",nome:"Forma Selvatica",totale:2,usati:1,recupero:"breve"}]:list.map((r,i)=>i===pool.row.index?{...r,usati:pool.used+1}:r);
 }
 readStarryState({...attrs,...patch});
 return patch;
}
export function performStarryArcherAttack(attrs,sourceRefs=[]){
 if(!starryEligibility(attrs,sourceRefs).ok||readStarryState(attrs)?.variant!=="archer")throw Error("Forma dell’Arciere non attiva.");
 if(gameVitals(attrs).current===0||activeEffects(attrs).some(r=>r.kind==="condition"&&isIncapacitating(r.name)))throw Error("Il personaggio è incapacitato o a 0 PF.");
 return consumeTurnAction(attrs,"bonus");
}
// Arciere is a ranged spell attack, not a spell cast. On activation the
// first shot is included in that bonus action; later turns spend one bonus.
// A real target, range, d20 and base CA determine hit/crit before damage.
const number=(v,min,max)=>String(v??"").trim()!==""&&Number.isInteger(Number(v))&&Number(v)>=min&&Number(v)<=max?Number(v):null;
export function starryArcherPlan(attrs,input={},refs=[],dynamic){
 if(!starryEligibility(attrs,refs).ok||readStarryState(attrs)?.variant!=="archer"||classIncapacitated(attrs))throw Error("Forma dell’Arciere non attiva o personaggio incapacitato.");
 const t=turnState(attrs),initial=t.starryInitialArcher===true;
 if(input.unseenTarget!==undefined&&typeof input.unseenTarget!=="boolean"||input.adjacentThreat!==undefined&&typeof input.adjacentThreat!=="boolean")throw Error("Circostanze del tiro non riconosciute.");
 const unseen=input.unseenTarget===true,feralUnseen=unseen&&feralSenses(attrs,refs),adjacent=input.adjacentThreat===true,closeRangeAdapted=gunnerKnown(attrs,refs)||hasAdvanceFeat(attrs,"crossbow-expert");
 if(!initial&&actionBlock(attrs,"bonus"))throw Error(actionBlock(attrs,"bonus"));
 if(dynamic?.hasActive&&dynamic.status!=="ready")throw Error("Attendi il calcolo delle caratteristiche effettive.");
 const wis=wisdomModifier(attrs,dynamic?.status==="ready"?dynamic.scores?.sag:undefined),level=number(attrs.livello,1,20),target=String(input.target??"").trim(),distance=Number(input.distance),ac=number(input.ac,1,99),first=number(input.first,1,20),second=number(input.second,1,20),baseMode=input.mode??"normal",advantage=monkStunAdvantage(attrs,target)||Boolean(target&&heldMonster(attrs,target))||baseMode==="advantage"||(selfShrouded(attrs)||natureVeilActive(attrs,refs)||(fadeAwayInvisible(attrs,refs)||giantCloudInvisible(attrs,refs)))&&input.seesInvisible!==true,exhausted=exhaustionAttackDisadvantage(attrs,refs),disadvantage=exhausted||baseMode==="disadvantage"||unseenTargetDisadvantage(attrs,{...input,darknessDistance:input.distance,targetCreature:true},refs)||adjacent&&!closeRangeAdapted,mode=advantage&&disadvantage?"normal":advantage?"advantage":disadvantage?"disadvantage":"normal",extra=String(input.extra??"").trim()===""?0:number(input.extra,-30,30),cover=input.cover??"none";
 if(!target||target.length>100||String(input.distance??"").trim()===""||!Number.isFinite(distance)||distance<0||distance>18||wis===null||level===null||ac===null||first===null||extra===null||!["normal","advantage","disadvantage"].includes(baseMode)||mode!=="normal"&&second===null||!["none","half","three-quarters"].includes(cover))throw Error("Indica un bersaglio entro 18 m senza copertura totale, CA base, d20 e modificatori effettivi.");
 let natural=mode==="advantage"?Math.max(first,second):mode==="disadvantage"?Math.min(first,second):first,lucky=null;
 if(input.lucky){const f=classFeatures(attrs,refs).find(r=>r.id==="lucky");if(!f||featurePool(attrs,f).available<1||typeof input.lucky!=="object")throw Error("Punto fortuna non disponibile.");const opposingLuck=input.lucky.opposingLuck===true,extra=opposingLuck?null:number(input.lucky.extra,1,20),choice=opposingLuck?"original":input.lucky.choice??"extra";if(!opposingLuck&&extra===null||opposingLuck&&String(input.lucky.extra??"").trim()!=="")throw Error("Registra il d20 di fortuna, oppure l’annullamento senza dadi aggiuntivi.");natural=luckyDie({first,second:mode==="normal"?null:second,extra,mode,choice,opposingLuck});lucky={first,second:mode==="normal"?null:second,extra,mode,choice,...(opposingLuck?{opposingLuck:true}:{})};}
 const bonus=2+Math.floor((level-1)/4)+wis+enhancedArcaneFocusBonus(attrs,refs),armor=ac+spellAttackCoverBonus(attrs,cover,refs,hasSpellSniper(attrs,refs)),omen=cosmicOmenAttackPending(attrs,refs),total=natural+bonus+extra+(omen?.modifier??0)+banePenalty(attrs,"attack",input.baneDie);
 const outcome=heldMonsterCritical(attrs,target,distance,natural===1?"miss":natural===20?"critical":total>=armor?"hit":"miss");
 return {target,distance,natural,total,armor,outcome,initial,mode,...(lucky?{lucky}:{}),...(unseen?{unseenTarget:true,feralUnseen}:{}),...(adjacent?{adjacentThreat:true,closeRangeAdapted}:{}),...(omen?{omenModifier:omen.modifier}:{}),...(monkStunAdvantage(attrs,target)?{monkStunnedTarget:target}:{}),...(exhausted?{exhaustionDisadvantage:true}:{}),dice:outcome==="miss"?0:starryDiceCount(attrs)*(outcome==="critical"?2:1),wis,bonus};
}
export function resolveStarryArcherAttack(attrs,input={},refs=[],dynamic){
 const p=starryArcherPlan(attrs,input,refs,dynamic),rolls=input.rolls??[];
 if(!Array.isArray(rolls)||rolls.length!==p.dice||rolls.some(v=>number(v,1,8)===null))throw Error(`Registra ${p.dice}d8 effettivi per questo attacco.`);
 const damage=p.outcome==="miss"?0:Math.max(0,rolls.reduce((sum,v)=>sum+Number(v),0)+p.wis);
 const action=p.initial?{}:performStarryArcherAttack(attrs,refs),turn={...turnState({...attrs,...action})};delete turn.starryInitialArcher;
 const patch={...action,...endFadeAway(attrs),...endGiantCloud(attrs),turno_gioco:{...turn,lastStarryArcher:{target:p.target,distance:p.distance,natural:p.natural,total:p.total,armor:p.armor,outcome:p.outcome,damage,initial:p.initial,...(p.lucky?{lucky:p.lucky}:{}),...(p.unseenTarget?{unseenTarget:true,feralUnseen:p.feralUnseen,roll:p.mode}:{}),...(p.adjacentThreat?{adjacentThreat:true,closeRangeAdapted:p.closeRangeAdapted,roll:p.mode}:{}),...(p.omenModifier!==undefined?{omenModifier:p.omenModifier}:{}),...(p.monkStunnedTarget?{monkStunnedTarget:p.monkStunnedTarget,roll:p.mode}:{}),...(p.exhaustionDisadvantage?{exhaustionDisadvantage:true,roll:p.mode}:{})}}};
 if(p.omenModifier!==undefined)Object.assign(patch,recordCosmicOmenAttack(attrs,p.total,refs));
 const foe=favoredFoeHit({...attrs,...patch},{input:{...input.favoredFoe,target:p.target},outcome:p.outcome,creature:true,refs});if(foe)Object.assign(patch,foe.patch);
 if(p.lucky)Object.assign(patch,adjustClassPool({...attrs,...patch},classFeatures(attrs,refs).find(r=>r.id==="lucky"),1));
 Object.assign(patch,endSelfShroud({...attrs,...patch}));
 return patch;
}
// A recorded movement segment also ends the start-of-turn window.
export function starrySwitchBlocked(attrs){
 const t=turnState(attrs);
 return Boolean(t.action||t.bonus||t.reaction||classState(attrs).marks["starry-switch"]===t.round||t.walkingMovement?.cost||t.battleSwitch?.length||t.freedomEscapeSpent||t.levitationMovement?.cost||t.compulsionMovementSpent||t.confusionMovementSpent||t.instinctivePounce);
}
export function switchStarryForm(attrs,variant,sourceRefs=[]){
 if(!starryEligibility(attrs,sourceRefs).ok||starryLevel(attrs)<10)throw Error("Il cambio di costellazione è disponibile dal livello 10.");
 if(!Object.hasOwn(STARRY_VARIANTS,variant))throw Error("Scegli una costellazione.");
 const row=readStarryState(attrs);
 if(!row)throw Error("Nessuna Forma Siderale attiva.");
 if(row.variant===variant)return {};
 const turn=turnState(attrs),state=classState(attrs);
 if(starrySwitchBlocked(attrs))throw Error("Puoi cambiare costellazione una volta all’inizio del tuo turno.");
 return {trasformazione_attiva:{...row,variant},privilegi_classe_gioco:{...state,marks:{...state.marks,"starry-switch":turn.round}}};
}
export const starryDiceCount=attrs=>starryLevel(attrs)>=10?2:1;
export function wisdomModifier(attrs,liveScore){
 const score=gameNumber(liveScore??attrs?.sag,30);
 return score>0?Math.floor((score-10)/2):null;
}
export function starryRollTotal(attrs,variant,rolls,liveScore){
 if(variant==="dragon"){
  const roll=gameNumber(rolls?.[0],20);
  if(!roll||rolls.length!==1)throw Error("Inserisci il risultato del d20.");
  return Math.max(10,roll);
 }
 if(!["archer","chalice"].includes(variant)||rolls?.length!==starryDiceCount(attrs))throw Error("Inserisci tutti i risultati dei dadi.");
 const dice=rolls.map(v=>gameNumber(v,8)),mod=wisdomModifier(attrs,liveScore);
 if(dice.some(n=>!n)||mod===null)throw Error("Servono risultati del d8 validi e Saggezza.");
 return Math.max(0,dice.reduce((sum,n)=>sum+n,0)+mod);
}



export function cosmicOmenAvailable(attrs,refs=[],catalog){
 const c=gameClassContexts(attrs,refs).find(c=>c.id==="druid"&&c.edition==="2014"&&c.level>=6&&c.sub==="circolo delle stelle");
 return Boolean(c&&catalog?.edition==="2014"&&catalog.subclasses?.some(r=>r.name?.toLocaleLowerCase("it")==="circolo delle stelle"&&r.source?.edition==="2014"&&r.parent?.toLocaleLowerCase("it")==="druido"));
}
const validIncomingOmenResult=(p)=>{
 const r=p?.applied?.incoming;
 if(r===undefined)return true;
 const d=r?.dodge,validDodge=d===undefined||Boolean(d&&Number.isInteger(d.first)&&d.first>=1&&d.first<=20&&Number.isInteger(d.firstTotal)&&d.firstTotal>=-50&&d.firstTotal<=210&&["normal","disadvantage"].includes(d.mode)&&(d.mode==="normal"?d.second===null&&r.natural===d.first:Number.isInteger(d.second)&&d.second>=1&&d.second<=20&&r.natural===Math.min(d.first,d.second))&&p.applied.before===d.firstTotal+r.natural-d.first);
 return Boolean(validDodge&&p.event==="attack"&&p.target==="visible"&&p.applied.via==="table"&&r&&Number.isInteger(r.natural)&&r.natural>=1&&r.natural<=20&&Number.isInteger(r.ac)&&r.ac>=1&&r.ac<=99&&Number.isInteger(r.criticalThreshold)&&r.criticalThreshold>=18&&r.criticalThreshold<=20&&r.outcome===(r.natural===1?"miss":r.natural>=r.criticalThreshold?"critical":p.applied.total>=r.ac?"hit":"miss"));
};
export function cosmicOmenState(attrs){
 const row=attrs.presagio_cosmico_gioco;
 if(row==null)return null;
 if(!row||!Number.isInteger(row.roll)||row.roll<1||row.roll>6)throw Error("Presagio salvato non riconosciuto.");
 const direction=row.roll%2===0?1:-1;if(row.last!==undefined){const p=row.last;if(!p||!["attack","check","save"].includes(p.event)||!["self","visible"].includes(p.target)||typeof p.name!=="string"||!p.name.trim()||p.name.length>100||!Number.isFinite(p.distance)||p.distance<0||p.distance>9||p.target==="self"&&(p.distance!==0||p.name!=="Me stesso")||p.beforeRoll!==true||!Number.isInteger(p.die)||p.die<1||p.die>6||p.modifier!==direction*p.die||!Number.isInteger(p.round)||p.round<1||p.round>999999||p.expired!==undefined&&p.expired!==true||p.applied!==undefined&&(!p.applied||!["sheet","table"].includes(p.applied.via)||!Number.isInteger(p.applied.total)||p.applied.total<-60||p.applied.total>220||p.applied.via==="sheet"&&p.target!=="self"||p.applied.via==="table"&&(!Number.isInteger(p.applied.before)||p.applied.total!==p.applied.before+p.modifier))||!validIncomingOmenResult(p))throw Error("Registro utilizzo Presagio Cosmico non riconosciuto.");}
 return {roll:row.roll,direction};
}
export function cosmicOmenLast(attrs){return cosmicOmenState(attrs)?attrs.presagio_cosmico_gioco.last??null:null;}
// A named self check/save is the next real matching roll in the same
// turn. The reaction and daily use were already spent before rolling.
// Never apply that modifier a second time or to a later turn.
export function cosmicOmenCheckPending(attrs,kind,refs=[]){
 if(!["save","ability","skill","tool","initiative"].includes(kind)||!gameClassContexts(attrs,refs).some(c=>c.id==="druid"&&c.edition==="2014"&&c.level>=6&&c.sub==="circolo delle stelle"))return null;
 const p=cosmicOmenLast(attrs),expected=kind==="save"?"save":"check",turn=turnState(attrs);
 return p&&!p.applied&&!p.expired&&p.target==="self"&&p.event===expected&&p.round===turn.round&&turn.reaction?p:null;
}
export function cosmicOmenAttackPending(attrs,refs=[]){
 if(!gameClassContexts(attrs,refs).some(c=>c.id==="druid"&&c.edition==="2014"&&c.level>=6&&c.sub==="circolo delle stelle"))return null;
 const p=cosmicOmenLast(attrs),turn=turnState(attrs);
 return p&&!p.applied&&!p.expired&&p.target==="self"&&p.event==="attack"&&p.round===turn.round&&turn.reaction?p:null;
}
export function recordCosmicOmenAttack(attrs,total,refs=[]){
 const p=cosmicOmenAttackPending(attrs,refs);if(!p||!Number.isInteger(total)||total<-60||total>220)throw Error("Presagio Cosmico non disponibile per questo attacco.");
 return {presagio_cosmico_gioco:{...attrs.presagio_cosmico_gioco,last:{...p,applied:{via:"sheet",total}}}};
}
export function recordCosmicOmenCheck(attrs,kind,total,refs=[]){
 const p=cosmicOmenCheckPending(attrs,kind,refs);if(!p||!Number.isInteger(total)||total<-60||total>220)throw Error("Presagio Cosmico non disponibile per questo tiro.");
 return {presagio_cosmico_gioco:{...attrs.presagio_cosmico_gioco,last:{...p,applied:{via:"sheet",total}}}};
}
export function recordCosmicOmenTableResult(attrs,before){
 const p=cosmicOmenLast(attrs),n=Number(before);
 if(!p||p.applied||String(before??"").trim()===""||!Number.isInteger(n)||n<-50||n>210)throw Error("Indica il totale reale del tiro senza il modificatore del Presagio, una sola volta.");
 return {presagio_cosmico_gioco:{...attrs.presagio_cosmico_gioco,last:{...p,applied:{via:"table",before:n,total:n+p.modifier}}}};
}
export function rollCosmicOmen(attrs,roll,refs=[],catalog){
 if(!cosmicOmenAvailable(attrs,refs,catalog)||activePolymorph(attrs)||classIncapacitated(attrs))throw Error("Presagio Cosmico non disponibile.");
 if(!starMapHeld(attrs))throw Error("Impugna la Carta Celeste per consultare il presagio.");
 if(cosmicOmenState(attrs))throw Error("Presagio già determinato: attende il prossimo riposo lungo.");
 const n=gameNumber(roll,6);if(!n)throw Error("Inserisci il risultato del d6 (1–6).");
 return {presagio_cosmico_gioco:{roll:n}};
}
export function cosmicOmenPool(attrs,refs=[]){
 const feature=classFeatures(attrs,refs).find(r=>r.id==="cosmic-omen");
 return feature?{feature,...featurePool(attrs,feature)}:null;
}
export function cosmicOmenBlock(attrs,refs=[],catalog){
 if(!cosmicOmenAvailable(attrs,refs,catalog))return "Presagio Cosmico non disponibile.";
 if(classIncapacitated(attrs)||activePolymorph(attrs))return "Personaggio non disponibile.";
 if(!cosmicOmenState(attrs))return starMapHeld(attrs)?"Determina il presagio dopo il riposo lungo.":"Impugna la Carta Celeste per consultare il presagio.";
 if(!cosmicOmenPool(attrs,refs)?.available)return "Utilizzi esauriti.";
 return actionBlock(attrs,"reaction");
}
export function applyCosmicOmen(attrs,input,refs=[],catalog){
 const block=cosmicOmenBlock(attrs,refs,catalog);if(block)throw Error(block);
 if(!["attack","check","save"].includes(input.event)||!["self","visible"].includes(input.target))throw Error("Scegli un tiro e una creatura visibile idonea.");
 if(input.target!=="self"&&(input.distance==null||String(input.distance).trim()===""||!Number.isFinite(Number(input.distance))||Number(input.distance)<0||Number(input.distance)>9))throw Error("La creatura deve trovarsi entro 9 m.");
 if(input.beforeRoll!==true)throw Error("Presagio Cosmico: si usa prima che la creatura effettui il tiro.");
 const name=input.target==="self"?"Me stesso":typeof input.name==="string"?input.name.trim():"";
 if(!name||name.length>100)throw Error("Indica la creatura effettiva visibile.");
 const die=gameNumber(input.roll,6);if(!die)throw Error("Inserisci il d6 (1–6).");
 const omen=cosmicOmenState(attrs),pool=cosmicOmenPool(attrs,refs),modifier=omen.direction*die,round=turnState(attrs).round;
 const last={event:input.event,target:input.target,name,distance:input.target==="self"?0:Number(input.distance),beforeRoll:true,die,modifier,round};
 const reaction=consumeTurnAction(attrs,"reaction");
 // This particular reaction is taken before the attack included in the
 // ongoing Archer activation. Preserve that one pending shot, not a
 // general extra bonus attack or an unrelated reaction's old opportunity.
 if(input.target==="self"&&input.event==="attack"&&turnState(attrs).starryInitialArcher===true)reaction.turno_gioco.starryInitialArcher=true;
 return {modifier,patch:{...reaction,...adjustClassPool(attrs,pool.feature,1),presagio_cosmico_gioco:{...attrs.presagio_cosmico_gioco,last}}};
}
