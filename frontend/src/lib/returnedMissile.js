import {selfShrouded} from "./shroudSpellRules";
import {banePenalty} from "./baneSpellRules";
import {heldMonster,heldMonsterCritical} from "./holdMonsterRules";
import {exhaustionAttackDisadvantage} from "./exhaustionRules";
import {monkStunAdvantage} from "./monkStunRules";
import {gameClassContexts,classFeatures,featurePool} from './classFeatures';
import {canUseMartialArts} from './classPlayCatalog';
import {hasAdvanceFeat} from './abilityAdvance';
import {gunnerKnown} from './tableCombatFeats';
import {attackLuckyDice,validLuckyRay} from './luckyRules';
import {unseenTargetDisadvantage} from './rangerBaseRules';
// PHB 2014 Italian physical p.91: the returned missile is a proficient
// ranged monk-weapon attack in the same reaction, normal 6m / long 18m.
const int=(v,lo,hi)=>String(v??'').trim()!==''&&Number.isInteger(Number(v))&&Number(v)>=lo&&Number(v)<=hi?Number(v):null;
const text=v=>typeof v==='string'&&v.trim().length>0&&v.trim().length<=100;
const physical=['Contundente','Perforante','Tagliente'];
export function returnedMissileFacts(a,input,catalog,refs=[],dynamic){
 const monk=gameClassContexts(a,refs).find(c=>c.id==='monk'&&c.edition==='2014'&&c.level>=3);
 if(!monk||!input||!text(input.target))throw Error('Deviare Proiettili: indica il bersaglio effettivo.');
 const distance=String(input.distance??'').trim()===''?NaN:Number(input.distance),ac=int(input.ac,1,99),d20=int(input.natural,1,20),dex=int(dynamic?.status==='ready'?dynamic.scores?.des??a.des:a.des,1,30),level=int(a.livello,1,20);
 if(!Number.isFinite(distance)||distance<0||distance>18||ac===null||d20===null||dex===null||level===null)throw Error('Deviare Proiettili: distanza entro 18 m, CA effettiva e d20 reale.');
 const external=input.externalMode??'normal';
 if(!['normal','advantage','disadvantage'].includes(external)||input.hostileNearby!==undefined&&typeof input.hostileNearby!=='boolean')throw Error('Circostanze del rilancio non riconosciute.');
 const exhausted=exhaustionAttackDisadvantage(a,refs),disadvantage=exhausted||external==='disadvantage'||distance>6&&!hasAdvanceFeat(a,'sharpshooter')||input.hostileNearby===true&&!(hasAdvanceFeat(a,'crossbow-expert')||gunnerKnown(a,refs))||unseenTargetDisadvantage(a,{...input,darknessDistance:input.distance,targetCreature:true},refs),advantage=external==='advantage'||selfShrouded(a)&&input.seesInvisible!==true||monkStunAdvantage(a,input.target)||Boolean(input.target&&heldMonster(a,input.target));
 const mode=disadvantage&&advantage?'normal':disadvantage?'disadvantage':advantage?'advantage':'normal',second=int(input.second,1,20);
 if(mode!=='normal'&&second===null)throw Error('Inserisci anche il secondo d20 effettivo del rilancio.');
 let natural=mode==='advantage'?Math.max(d20,second):mode==='disadvantage'?Math.min(d20,second):d20,lucky=null;if(input.lucky){const f=classFeatures(a,refs).find(r=>r.id==='lucky');if(!f||featurePool(a,f).available<1)throw Error('Punto fortuna non disponibile.');const l=attackLuckyDice({first:d20,second,mode,lucky:input.lucky});natural=l.selected;lucky=l.event;}const proficiency=2+Math.floor((level-1)/4),ability=Math.floor((dex-10)/2),modifier=proficiency+ability+banePenalty(a,"attack",input.baneDie),total=natural+modifier,outcome=heldMonsterCritical(a,input.target,distance,natural===1?'miss':natural===20?'critical':total>=ac?'hit':'miss');
 const martial=canUseMartialArts(a,null,'melee',catalog),die=martial?monk.level>=17?10:monk.level>=11?8:monk.level>=5?6:4:null,count=outcome==='critical'?2:outcome==='hit'?1:0;
 const rolls=input.damageRolls??[];
 if(!Array.isArray(rolls))throw Error('Registro dadi del rilancio non valido.');
 let damage=null;
 if(rolls.length){
  if(!die||!count||rolls.length!==count||rolls.some(d=>int(d,1,die)===null)||!physical.includes(input.damageType))throw Error('Inserisci i dadi reali delle Arti Marziali e il tipo fisico del proiettile.');
  damage=Math.max(0,rolls.reduce((sum,d)=>sum+Number(d),0)+ability);
 }
 return {target:input.target.trim(),distance,ac,natural,modifier,total,mode,outcome,...(lucky?{lucky}:{}),range:6,longRange:18,proficiency,die,damage,...(monkStunAdvantage(a,input.target)?{monkStunnedTarget:input.target.trim()}:{}),...(heldMonster(a,input.target)?{heldMonsterTarget:input.target.trim(),heldMonsterDistance:distance}:{}),...(exhausted?{exhaustionDisadvantage:true}:{}),...(damage!==null?{damageType:input.damageType,damageRolls:rolls.map(Number)}:{})};
}
export function validReturnedMissileDetail(r){
 if(r?.target===undefined)return true; // legacy records retain their original format
 const n=r.natural;
 return validLuckyRay(r)&&text(r.target)&&Number.isFinite(r.distance)&&r.distance>=0&&r.distance<=18&&int(r.ac,1,99)!==null&&int(n,1,20)!==null&&int(r.modifier,-7,16)!==null&&r.total===n+r.modifier&&['normal','advantage','disadvantage'].includes(r.mode)&&r.outcome===(n===1?'miss':n===20?'critical':r.total>=r.ac?(r.heldMonsterTarget===r.target&&r.heldMonsterDistance===r.distance&&r.distance<=1.5?'critical':'hit'):'miss')&&(r.die===null||[4,6,8,10].includes(r.die))&&(r.damage===null||r.outcome!=='miss'&&r.die!==null&&Number.isInteger(r.damage)&&r.damage>=0&&physical.includes(r.damageType)&&Array.isArray(r.damageRolls)&&r.damageRolls.length===(r.outcome==='critical'?2:1)&&r.damageRolls.every(d=>int(d,1,r.die)!==null)&&r.damage===Math.max(0,r.damageRolls.reduce((sum,d)=>sum+d,0)+r.modifier-r.proficiency));
}
