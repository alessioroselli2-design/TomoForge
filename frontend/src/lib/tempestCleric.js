import {currentWalkingSpeed} from "./effectiveMovement";
import {reviewedSpellCandidates} from "./verifiedSpellMechanics";
import {clericDomain} from "./clericDomainRules";
import {clericReactionState} from "./clericReactions";
import {attackLedger} from "./combatActions";
import {turnState} from "./turnActions";
import {classIncapacitated,classFeatures,featurePool,adjustClassPool} from "./classFeatures";
import {activePolymorph} from "./shapechanger";
import {normalizeRuleName as norm} from "./transformationState";
const text=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
export function tempestContext(a,refs=[]){const c=clericDomain(a,refs);return c?.domain==="tempest"?c:null;}
export function tempestLightningEvents(a,refs=[]){
 const c=tempestContext(a,refs);if(!(c?.level>=6))return [];
 const t=turnState(a),wrath=clericReactionState(a).last;
 const events=attackLedger(a).map((r,i)=>({...r,key:"weapon:"+i})).filter(r=>r.weaponDamageType==="fulmine"&&r.resolvedWeaponDamage>0&&r.outcome!=="miss"&&r.targetCreature!==false).map(r=>({key:r.key,label:r.weapon,damage:r.resolvedWeaponDamage}));
 const rayCast=t.lastScorchingCastId&&t.lastSpellDamage?.castId===t.lastScorchingCastId&&Array.isArray(t.lastScorchingRays);
 if(rayCast)for(const [i,r] of t.lastScorchingRays.entries()){
  const damage=(r.damageType==="fulmine"?r.fire:0)+(r.genieWrath?.type==="fulmine"?(r.genieDamage??0):0);if(damage>0&&r.outcome!=="miss")events.push({key:"ray:"+t.lastScorchingCastId+":"+i,label:t.lastSpellDamage.name+" · raggio "+(i+1),damage,target:r.name});
 }
 else if(t.lastSpellDamage?.damageType==="fulmine"&&t.lastSpellDamage.total>0)events.push({key:"spell:"+(t.lastSpellDamage.castId??t.lastSpellDamage.name),label:t.lastSpellDamage.name,damage:t.lastSpellDamage.total});
 if(wrath?.kind==="wrath"&&wrath.round===t.round&&wrath.type==="fulmine"&&wrath.damage>0)events.push({key:"wrath:"+wrath.round,label:"Ira della Tempesta",damage:wrath.damage,target:wrath.target});
 return events;
}
export function thunderboltStrike(a,{event,target,size,push}={},refs=[]){
 const t=turnState(a),e=tempestLightningEvents(a,refs).find(r=>r.key===event),n=Number(push),previous=t.thunderboltStrikes??[];
 if(!e||!text(target)||e.target&&norm(e.target)!==norm(target)||!["tiny","small","medium","large"].includes(size)||String(push??"").trim()===""||!Number.isFinite(n)||n<0||n>3||previous.some(r=>r.event===event&&norm(r.target)===norm(target))||previous.length>=100)throw Error("Colpo del Tuono e del Fulmine: danno da fulmine effettivo, creatura Grande o inferiore, spinta fino a 3 m lontano da te.");
 return {turno_gioco:{...t,thunderboltStrikes:[...previous,{event,target:target.trim(),size,push:n}]}};
}
export function stormbornFlight(a,{outdoors}={},refs=[],dynamic,catalog){
 const c=tempestContext(a,refs),speed=currentWalkingSpeed(a,refs,dynamic,catalog);
 if(!(c?.level>=17)||activePolymorph(a)||classIncapacitated(a)||outdoors!==true||speed===null)return null;
 return speed;
}
export function destructiveWrathInfo(a,refs=[]){
 const c=tempestContext(a,refs),f=classFeatures(a,refs).find(r=>r.id==="channel");
 return c?.level>=2&&f&&!classIncapacitated(a)&&!activePolymorph(a)?{feature:f,pool:featurePool(a,f)}:null;
}
export function destructiveWrathPlan(a,card,type,options={}){
 const row=card?.attributes?.danno_dadi_verificati,p=destructiveWrathInfo(a,options.sourceRefs);
 if(!p||!row||!["fulmine","tuono"].includes(type)||!reviewedSpellCandidates(card,options.catalog).length)return null;
 return p;
}
export function spendDestructiveWrath(a,refs=[]){
 const p=destructiveWrathInfo(a,refs);if(!p?.pool.available)throw Error("Ira Distruttiva: Incanalare Divinità esaurito.");
 return adjustClassPool(a,p.feature,1);
}
