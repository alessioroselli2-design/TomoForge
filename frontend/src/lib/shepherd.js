import {durableSummonState,summonStatus,summonTemporary,healTrackedSummon} from "./durableSummons";
import {gameClassContexts,classIncapacitated,classFeatures,featurePool,adjustClassPool} from "./classFeatures";
import {turnState,consumeTurnAction,actionBlock} from "./turnActions";
import {gameVitals,changeVitals} from "./characterPlay";
import {normalizeRuleName as norm} from "./transformationState";
import {activePolymorph} from "./shapechanger";
export const shepherd=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="druid"&&c.edition==="2014"&&["circolo del pastore","circle of the shepherd"].includes(c.sub)&&c.level>=2)??null;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.length<=100;
const distance=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const int=(v,min,max)=>/^\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
export function shepherdState(a){
 const s=a.pastore_gioco;
 if(s==null)return {version:1,totem:null,bear:[],hawk:null,unicorn:[]};
 if(s.version!==1||!Array.isArray(s.bear)||s.bear.length>60||!Array.isArray(s.unicorn)||s.unicorn.length>30||s.totem!==null&&(!["bear","hawk","unicorn"].includes(s.totem?.kind)||!Number.isInteger(s.totem.expiresRound)||s.totem.expiresRound<1||s.totem.expiresRound>999999||!Number.isFinite(s.totem.selfDistance)||s.totem.selfDistance<0||s.totem.selfDistance>1000)||s.unicorn.some(r=>!text(r.spell)||typeof r.id!=="string"||!Number.isInteger(r.round)||typeof r.used!=="boolean"))throw Error("Registro Circolo del Pastore non riconosciuto.");
 return s;
}
export function activeTotem(a,refs=[]){
 if(!shepherd(a,refs)||classIncapacitated(a)||activePolymorph(a))return null;
 const r=shepherdState(a).totem;
 return r&&turnState(a).round<r.expiresRound?r:null;
}
export function totemInfo(a,refs=[]){
 if(!shepherd(a,refs))return null;
 const f=classFeatures(a,refs).find(r=>r.id==="spirit-totem");
 return {feature:f,pool:featurePool(a,f),active:activeTotem(a,refs),state:shepherdState(a),level:shepherd(a,refs).level};
}
function targetsValid(rows,max=60){
 return Array.isArray(rows)&&rows.length<=max&&new Set(rows.map(r=>r.self===true?"self":norm(r?.name))).size===rows.length&&rows.every(r=>r&&typeof r.self==="boolean"&&(r.self||text(r.name))&&distance(r.distance,9));
}
export function startTotem(a,{kind,placement,recipients=[],selfBear=false,replace=true}={},refs=[]){
 const info=totemInfo(a,refs),turn=turnState(a);
 if(!info?.pool.available||info.active||classIncapacitated(a)||activePolymorph(a)||actionBlock(a,"bonus")||!["bear","hawk","unicorn"].includes(kind)||!distance(placement,18)||turn.round+10>999999||!targetsValid(recipients)||recipients.some(r=>r.self)||typeof selfBear!=="boolean"||typeof replace!=="boolean"||kind!=="bear"&&(recipients.length||selfBear)||selfBear&&!distance(placement,9))throw Error("Totem Spirituale: scegli lo spirito, un punto entro 18 m e le creature effettivamente nell’aura di 9 m.");
 const s=shepherdState(a),amount=5+info.level;let summons={};
 if(kind==="bear")for(const t of recipients){const current={...a,...summons},r=durableSummonState(current).rows.find(r=>norm(r.name)===norm(t.name)&&summonStatus(current,r)==="active");if(r&&r.temp<amount)Object.assign(summons,summonTemporary(current,r.name,amount));}
 return {...summons,...consumeTurnAction(a,"bonus"),...adjustClassPool(a,info.feature,1),...(kind==="bear"&&selfBear&&replace?changeVitals(a,"temporary",amount,{sourceRefs:refs}):{}),pastore_gioco:{...s,totem:{kind,selfDistance:Number(placement),expiresRound:turn.round+10},bear:kind==="bear"?[...(selfBear?[{name:"Te stesso",amount,replace}]:[]),...recipients.map(t=>({name:t.name.trim(),amount}))]:[],hawk:null,unicorn:[]}};
}
export function moveTotem(a,{movement,selfDistance}={},refs=[]){
 const r=activeTotem(a,refs),s=shepherdState(a);
 if(!r||!distance(movement,18)||!distance(selfDistance,1000)||actionBlock(a,"bonus"))throw Error("Sposta lo spirito fino a 18 m usando l’azione bonus, indicando la nuova distanza da te.");
 return {...consumeTurnAction(a,"bonus"),pastore_gioco:{...s,totem:{...r,selfDistance:Number(selfDistance)}}};
}
export function updateTotemDistance(a,value,refs=[]){
 const r=activeTotem(a,refs);if(!r||!distance(value,1000))throw Error("Indica la distanza reale dallo spirito.");
 return {pastore_gioco:{...shepherdState(a),totem:{...r,selfDistance:Number(value)}}};
}
export function endTotem(a){if(a.pastore_gioco==null)return {};const s=shepherdState(a);return {pastore_gioco:{...s,totem:null,unicorn:[]}};}
export function spiritCheckAdvantage(a,{kind,ability,skill,detectCreature=false}={},refs=[]){
 const r=activeTotem(a,refs);if(!r||r.selfDistance>9)return "";
 if(r.kind==="bear"&&ability==="for"&&kind!=="initiative")return "Totem dell’Orso";
 if(r.kind==="hawk"&&kind==="skill"&&norm(skill)==="percezione")return "Totem del Falco";
 if(r.kind==="unicorn"&&kind!=="save"&&kind!=="initiative"&&detectCreature===true)return "Totem dell’Unicorno";
 return "";
}
export function hawkReaction(a,{attacker,target,targetDistance}={},refs=[]){
 const r=activeTotem(a,refs);
 if(r?.kind!=="hawk"||actionBlock(a,"reaction")||!text(attacker)||!text(target)||!distance(targetDistance,9))throw Error("Totem del Falco: reazione su un attacco effettivo contro una creatura nell’aura.");
 return {...consumeTurnAction(a,"reaction"),pastore_gioco:{...shepherdState(a),hawk:{attacker:attacker.trim(),target:target.trim(),round:turnState(a).round}}};
}
// This event is created only after the actual verified healing cast spent a
// slot; no ritual, free cast or class healing feature can trigger it.
export function recordUnicornCast(a,card,castId,refs=[]){
 const r=activeTotem(a,refs);if(r?.kind!=="unicorn")return {};
 const s=shepherdState(a),round=turnState(a).round,id=String(castId??"");
 if(!id||id.length>160||!text(card?.name)||s.unicorn.some(e=>e.id===id))throw Error("Lancio di guarigione non riconosciuto.");
 return {pastore_gioco:{...s,unicorn:[...s.unicorn.filter(e=>e.round===round),{id,spell:card.name,round,used:false}]}};
}
export function applyUnicornCast(a,id,targets,refs=[]){
 const r=activeTotem(a,refs),s=shepherdState(a),c=shepherd(a,refs),cast=s.unicorn.find(e=>e.id===id&&!e.used&&e.round===turnState(a).round);
 if(r?.kind!=="unicorn"||!cast||!targetsValid(targets)||targets.some(t=>t.self&&r.selfDistance>9))throw Error("Scegli le creature effettivamente nell’aura per questo lancio non ancora registrato.");
 const self=targets.some(t=>t.self),amount=c.level;let summons={};for(const t of targets.filter(t=>!t.self))Object.assign(summons,healTrackedSummon({...a,...summons},t.name,amount));
 return {...summons,...(self?changeVitals(a,"heal",amount,{sourceRefs:refs}):{}),pastore_gioco:{...s,unicorn:s.unicorn.map(e=>e===cast?{...e,used:true,recipients:targets.map(t=>({name:t.self?"Te stesso":t.name.trim(),amount}))}:e)}};
}
