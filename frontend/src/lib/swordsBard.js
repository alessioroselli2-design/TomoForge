import {drunkenSpeed} from "./drunkenMonk";
import {gameClassContexts,classIncapacitated,classFeatures,featurePool,adjustClassPool} from "./classFeatures";
import {turnState,actionBlock,consumeTurnAction} from "./turnActions";
import {normalizeRuleName as norm} from "./transformationState";
import {activePolymorph} from "./shapechanger";
import {activeWildForm} from "./wildShapeRules";
import {attackLedger} from "./combatActions";
import {equipmentState} from "./characterEquipment";
import {ownedWeapons,isWeaponMelee} from "./classPlayCatalog";
import {weaponProficient} from "./combatFeats";
import {stoneSpeedBonus} from "./transmuterRules";
import {bladesongSpeed} from "./bladesinger";
import {gloomSpeed} from "./gloomStalker";
import {scoutSpeed} from "./scoutRogue";
import {terrainMovementCost} from "./movementRules";
export const swordsBard=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="bard"&&c.edition==="2014"&&["collegio delle spade","college of swords"].includes(c.sub)&&c.level>=3)??null;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.length<=100;
const meters=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const int=(v,min,max)=>/^\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
export function flourishState(a){
 const r=turnState(a).bladeFlourish;
 if(r==null)return null;
 if(!["defensive","slashing","mobile"].includes(r.kind)||!text(r.target)||!Number.isInteger(r.roll)||r.roll<1||r.roll>12||!Number.isInteger(r.index)||r.index<0||r.index>99||typeof r.master!=="boolean"||r.kind==="mobile"&&(!meters(r.pushed,1.5+0.3*r.roll)||typeof r.moved!=="boolean"))throw Error("Registro Virtuosismo della Lama non riconosciuto.");
 return r;
}
export function swordsSpeed(a,refs=[]){return swordsBard(a,refs)&&!activePolymorph(a)&&turnState(a).attackAction?3:0;}
export function defensiveFlourishBonus(a,refs=[]){const r=swordsBard(a,refs)&&flourishState(a);return r?.kind==="defensive"&&!activePolymorph(a)?r.roll:0;}
export function swordsWalkingSpeed(a,refs=[],dynamic){
 const wild=activeWildForm(a),raw=String(wild?wild.form.speed:a.velocita??"").split(/[,;]\s*(?=[a-zA-Z])/)[0].match(/^(\d+(?:[.,]\d+)?)\s*(?:m|metri)?$/i)?.[1];
 if(raw===undefined)return null;
 if((a.effetti_attivi??[]).some(r=>r.kind==="condition"&&["afferrato","afferrata","grappled","trattenuto","trattenuta","restrained","paralizzato","paralizzata","paralyzed","stordito","stordita","stunned"].includes(norm(r.name))))return 0;
 let stone=0;try{stone=stoneSpeedBonus(a,refs);}catch{}
 return Number(raw.replace(",", "."))+swordsSpeed(a,refs)+stone+bladesongSpeed(a,refs,dynamic)+gloomSpeed(a,refs)+scoutSpeed(a,refs)+drunkenSpeed(a,refs);
}
export function swordsFocusWeapons(a,catalog,refs=[]){
 const c=swordsBard(a,refs);if(!c||!catalog)return [];
 const held=Object.values(equipmentState(a)).filter(e=>e.type==="weapon");
 return ownedWeapons(a,catalog,c).filter(w=>isWeaponMelee(w)&&weaponProficient(a,w,refs)&&held.some(r=>norm(r.name)===norm(w.name)));
}
export function swordsFlourishInfo(a,refs=[]){
 const c=swordsBard(a,refs);if(!c)return null;
 const feature=classFeatures(a,refs).find(f=>f.id==="inspiration"),pool=featurePool(a,feature);
 return {c,feature,pool,die:c.level>=15?12:c.level>=10?10:c.level>=5?8:6,master:c.level>=14,used:flourishState(a)};
}
export function flourishCandidates(a,refs=[]){
 if(!swordsBard(a,refs)||classIncapacitated(a)||activePolymorph(a)||flourishState(a))return [];
 return attackLedger(a).map((r,index)=>({...r,index})).filter(r=>r.channel==="action"&&!r.foregone&&r.targetCreature!==false&&r.outcome!=="miss"&&(r.meleeWeapon||r.rangedWeapon));
}
export function swordsFlourish(a,{index,kind,roll,criticalRoll="",master=false,target,others=[],pushed=""}={},refs=[]){
 const info=swordsFlourishInfo(a,refs),hit=flourishCandidates(a,refs).find(r=>r.index===Number(index)),die=master?6:info?.die,n=int(roll,1,die??0);
 if(!info||!hit||!["defensive","slashing","mobile"].includes(kind)||typeof master!=="boolean"||master&&!info.master||!master&&!info.pool.available||n===null||!text(target))throw Error("Virtuosismo della Lama: scegli un colpo con arma dell’azione Attaccare, una manovra e il dado effettivo.");
 const crit=hit.outcome==="critical"?int(criticalRoll,1,die):0;if(crit===null)throw Error("Registra anche il dado di danno aggiuntivo del critico.");
 const known=[hit.hunterTarget,hit.scoutTarget,hit.horizonTarget,hit.slayerTarget,hit.mobileTarget,hit.hexTarget,hit.assassinAttack?.target].filter(text);
 if(known.some(t=>norm(t)!==norm(target)))throw Error("Il bersaglio deve coincidere con la creatura effettivamente colpita.");
 if(!Array.isArray(others)||others.length>30||kind!=="slashing"&&others.length||others.some(r=>!text(r.name)||norm(r.name)===norm(target)||!meters(r.distance,1.5)||r.visible!==true)||new Set(others.map(r=>norm(r.name))).size!==others.length)throw Error("Virtuosismo Tagliente: solo altre creature visibili entro 1,5 m da te, una volta per creatura.");
 if(kind==="mobile"&&!meters(pushed,1.5+0.3*n))throw Error("Virtuosismo Mobile: spinta massima 1,5 m più 0,3 m per punto del dado.");
 const row={kind,target:target.trim(),roll:n,index:hit.index,master,damage:n+crit,...(crit?{criticalDamageDie:crit}:{}),...(kind==="slashing"?{others:others.map(r=>({name:r.name.trim(),distance:Number(r.distance),damage:n}))}:{}),...(kind==="mobile"?{pushed:Number(pushed),moved:false,maximumPush:1.5+0.3*n,moveAttackCount:attackLedger(a).length,moveBonusUsed:turnState(a).bonus}:{})};
 return {...(master?{}:adjustClassPool(a,info.feature,1)),turno_gioco:{...turnState(a),bladeFlourish:row,attacks:attackLedger(a).map((r,i)=>i===hit.index?{...r,bladeFlourish:{kind,damage:n+crit}}:r)}};
}
export function mobileFlourishMove(a,{distance,unoccupied,nearTarget,destinationDistance,terrain="normal"}={},refs=[],dynamic){
 const r=flourishState(a),speed=swordsWalkingSpeed(a,refs,dynamic),terrainCost=terrainMovementCost(a,{terrain,distance},refs).cost,prone=(a.effetti_attivi??[]).some(e=>e.kind==="condition"&&["prono","prona","prone"].includes(norm(e.name))),cost=terrainCost+(prone?Number(distance):0);
 if(!swordsBard(a,refs)||classIncapacitated(a)||activePolymorph(a)||r?.kind!=="mobile"||r.moved||r.moveAttackCount!==attackLedger(a).length||r.moveBonusUsed!==turnState(a).bonus||actionBlock(a,"reaction")||speed===null||!meters(distance,speed)||cost>speed||unoccupied!==true||nearTarget!==true||!meters(destinationDistance,1.5))throw Error("Virtuosismo Mobile: reazione, movimento fino alla velocità in spazio libero entro 1,5 m dal bersaglio.");
 const p=consumeTurnAction(a,"reaction");return {turno_gioco:{...p.turno_gioco,bladeFlourish:{...r,moved:true,distance:Number(distance),destinationDistance:Number(destinationDistance),terrain,cost}}};
}
