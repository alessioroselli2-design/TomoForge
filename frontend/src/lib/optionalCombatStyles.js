import {hasFightingStyle,actualShield} from './fightingStyles';
import {equipmentState} from './characterEquipment';
import {classIncapacitated} from './classFeatures';
import {turnState,actionBlock,consumeTurnAction} from './turnActions';
import {grappleState} from './grappleMountFeats';
import {normalizeRuleName as norm} from './transformationState';
import {activePolymorph} from './shapechanger';
import {activeWildForm} from './wildShapeRules';
// Owner Tasha IT physical p43 fighter, p61 paladin, p65 ranger.
const good=(n,lo,hi)=>Number.isInteger(n)&&n>=lo&&n<=hi;
const n=(v,lo,hi)=>String(v??'').trim()!==''&&good(Number(v),lo,hi)?Number(v):null;
const text=v=>typeof v==='string'&&v.trim().length>0&&v.trim().length<=100;
export function blindFightingSees(a,input={},refs=[]){
 if(!hasFightingStyle(a,'blind-fighting',refs)||activePolymorph(a)||activeWildForm(a)||input.blindDistance==null||String(input.blindDistance).trim()==='')return false;
 const d=Number(input.blindDistance);
 if(!Number.isFinite(d)||d<0||typeof input.blindHidden!=='boolean'||typeof input.blindCover!=='boolean')throw Error('Combattere alla Cieca: distanza effettiva, nascondimento e copertura totale.');
 return d<=3&&!input.blindHidden&&!input.blindCover&&input.cover!=='full';
}
export function unarmedStyleDie(a,catalog,dynamic,refs=[]){
 if(!hasFightingStyle(a,'unarmed-fighting',refs)||activePolymorph(a)||activeWildForm(a))return 0;
 const held=equipmentState(a);
 const arm=Object.entries(held).some(([slot,r])=>['main','off'].includes(slot)&&r.type==='weapon');
 const dynamicWeapon=dynamic?.status==='ready'&&dynamic.rows?.some(r=>r.kind==='weapon'&&['main','off'].includes(r.slot));
 return arm||dynamicWeapon||actualShield(a,catalog,dynamic)?6:8;
}
export function interceptionAvailable(a,catalog,dynamic,refs=[]){
 if(!hasFightingStyle(a,'interception',refs)||classIncapacitated(a)||activePolymorph(a)||activeWildForm(a)||actionBlock(a,'reaction'))return false;
 if(actualShield(a,catalog,dynamic))return true;
 if(catalog?.edition!=='2014')return false;
 const held=equipmentState(a);
 return ['main','off'].some(slot=>held[slot]?.type==='weapon'&&(catalog.weapons??[]).some(w=>w.source?.edition==='2014'&&norm(w.name)===norm(held[slot].name)&&/^(semplice|guerra)_/.test(w.category)));
}
export function recordInterception(a,catalog,dynamic,input={},refs=[]){
 const distance=String(input.distance??'').trim()!==''?Number(input.distance):NaN,die=n(input.die,1,10),damage=n(input.damage,0,9999),level=n(a.livello,1,20);
 if(!interceptionAvailable(a,catalog,dynamic,refs)||!text(input.target)||input.other!==true||input.attackerVisible!==true||input.hit!==true||!Number.isFinite(distance)||distance<0||distance>1.5||die===null||damage===null||level===null)throw Error('Intercettazione: impugna scudo o arma, un’altra creatura entro 1,5 m è stata colpita da un aggressore visibile.');
 const prof=2+Math.floor((level-1)/4),reduced=Math.min(damage,die+prof),patch=consumeTurnAction(a,'reaction');
 return {...patch,turno_gioco:{...patch.turno_gioco,lastInterception:{target:input.target.trim(),die,prof,damage,reduced,remaining:damage-reduced,distance}}};
}
export function validInterception(r){return Boolean(r&&text(r.target)&&good(r.die,1,10)&&good(r.prof,2,6)&&good(r.damage,0,9999)&&Number.isFinite(r.distance)&&r.distance>=0&&r.distance<=1.5&&r.reduced===Math.min(r.damage,r.die+r.prof)&&r.remaining===r.damage-r.reduced);}
export function unarmedGrappleOptions(a,refs=[]){
 if(!hasFightingStyle(a,'unarmed-fighting',refs)||classIncapacitated(a)||activePolymorph(a)||activeWildForm(a))return [];
 const t=turnState(a);return t.action||t.bonus||t.lastUnarmedGrapple?[]:grappleState(a).targets.map(r=>r.name);
}
export function recordUnarmedGrappleDamage(a,{target,die}={},refs=[]){
 const name=unarmedGrappleOptions(a,refs).find(x=>norm(x)===norm(target)),damage=n(die,1,4);
 if(!name||damage===null)throw Error('Combattere Disarmato: un bersaglio afferrato e un d4 reale, solo all’inizio del tuo turno.');
 return {turno_gioco:{...turnState(a),lastUnarmedGrapple:{target:name,damage,type:'contundente'}}};
}
export function validUnarmedGrapple(r){return Boolean(r&&text(r.target)&&good(r.damage,1,4)&&r.type==='contundente');}
