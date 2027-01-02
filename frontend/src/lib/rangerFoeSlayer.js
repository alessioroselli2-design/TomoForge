import {gameClassContexts,classIncapacitated} from './classFeatures';
import {rangerExploration,rangerEnemyTypes} from './rangerExploration';
import {rangerOption,favoredFoeActive} from './optionalRanger';
import {activePolymorph} from './shapechanger';
import {activeWildForm} from './wildShapeRules';
import {turnState} from './turnActions';
import {normalizeRuleName as norm} from './transformationState';

// PHB 2014, owner's Italian physical page 105 (printed 104). Tasha's
// Favored Foe counts the marked creature as a favored enemy for Foe Slayer.
const validInt=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
const number=(n,min,max)=>String(n??'').trim()!==''&&validInt(Number(n),min,max)?Number(n):null;
const text=v=>typeof v==='string'&&v.trim().length>0&&v.trim().length<=100;
export function foeSlayerInfo(a,refs=[],dynamic){
 const ctx=gameClassContexts(a,refs).find(c=>c.id==='ranger'&&c.edition==='2014'&&c.level===20);
 if(!ctx||activePolymorph(a)||activeWildForm(a))return null;
 const score=number(dynamic?.status==='ready'?dynamic.scores?.sag??a.sag:a.sag,1,30);
 const mark=rangerOption(a,'foe',refs)?favoredFoeActive(a,refs):null;
 const choices=rangerOption(a,'foe',refs)?[]:rangerExploration(a,refs).enemies.flatMap(r=>r.type==='humanoid'?r.races.map(race=>({type:r.type,race,label:race})): [{type:r.type,race:'',label:rangerEnemyTypes.find(([k])=>k===r.type)?.[1]??r.type}]);
 return {bonus:score===null?null:Math.floor((score-10)/2),choices,markedTarget:mark?.rangerFoeTarget??'',used:Boolean(turnState(a).lastFoeSlayer),canUse:!classIncapacitated(a)&&score!==null&&(choices.length>0||Boolean(mark?.rangerFoeTarget))&&!turnState(a).lastFoeSlayer};
}
const outcomes=['hit','miss','critical'];
function result(n,total,ac,critical){return n===1?'miss':n>=critical?'critical':total>=ac?'hit':'miss';}
export function foeSlayerPlan(a,input,attack,refs=[],dynamic){
 if(!input)return null;
 const info=foeSlayerInfo(a,refs,dynamic),{mode,target,type='',race=''}=input;
 if(!info?.canUse||attack?.outside===true||attack?.creature===false||!text(target)||!['attack','damage'].includes(mode)||!outcomes.includes(attack?.outcome))throw Error('Sterminatore di Nemici: Ranger 20, una sola volta nel tuo turno contro un nemico prescelto.');
 const name=target.trim();
 if(attack.target&&norm(attack.target)!==norm(name))throw Error('Sterminatore di Nemici: la creatura deve essere quella realmente attaccata.');
 let origin;
 if(rangerOption(a,'foe',refs)){
  if(!info.markedTarget||norm(info.markedTarget)!==norm(name))throw Error('Sterminatore di Nemici: la creatura deve essere già contrassegnata da Avversario Prescelto.');
  origin='mark';
 }else{
  if(!info.choices.some(r=>r.type===type&&(type!=='humanoid'||norm(r.race)===norm(race))))throw Error('Sterminatore di Nemici: seleziona il tipo o la razza reale tra i nemici prescelti.');
  origin='enemy';
 }
 const event={mode,target:name,origin,bonus:info.bonus,...(origin==='enemy'?{enemyType:type,enemyRace:type==='humanoid'?String(race).trim():''}:{})};
 if(mode==='damage'){
  if(attack.outcome==='miss')throw Error('Sterminatore di Nemici: il bonus ai danni richiede un colpo reale.');
  return {...event,outcome:attack.outcome};
 }
 const natural=number(attack.natural,1,20),modifier=number(attack.modifier,-60,60),ac=number(input.ac,1,99),external=String(input.external??'').trim()===''?0:number(input.external,-30,30),critical=number(attack.critical??20,19,20);
 if(natural===null||modifier===null||ac===null||external===null||critical===null)throw Error('Sterminatore di Nemici: d20 effettivo, modificatori e CA effettiva del bersaglio.');
 const before=natural+modifier+external,after=before+info.bonus;
 if(result(natural,before,ac,critical)!==attack.outcome)throw Error('Il tiro originale non è coerente con la CA e i modificatori indicati.');
 return {...event,natural,modifier,external,ac,before,after,critical,initialOutcome:attack.outcome,outcome:result(natural,after,ac,critical)};
}
export function validFoeSlayerEvent(r){
 if(!r||!text(r.target)||!['attack','damage'].includes(r.mode)||!['mark','enemy'].includes(r.origin)||!validInt(r.bonus,-5,10)||!outcomes.includes(r.outcome))return false;
 if(r.origin==='enemy'&&(!rangerEnemyTypes.some(([k])=>k===r.enemyType)||r.enemyType==='humanoid'&&!text(r.enemyRace)||r.enemyType!=='humanoid'&&r.enemyRace!==''))return false;
 return r.mode==='damage'?r.outcome!=='miss':validInt(r.natural,1,20)&&validInt(r.modifier,-60,60)&&validInt(r.external,-30,30)&&validInt(r.ac,1,99)&&validInt(r.critical,19,20)&&r.before===r.natural+r.modifier+r.external&&r.after===r.before+r.bonus&&r.initialOutcome===result(r.natural,r.before,r.ac,r.critical)&&r.outcome===result(r.natural,r.after,r.ac,r.critical);
}
