import {clericDomain} from "./clericDomainRules";
import {classFeatures,featurePool,adjustClassPool,classIncapacitated} from "./classFeatures";
import {turnState,actionBlock,consumeTurnAction} from "./turnActions";
import {activePolymorph} from "./shapechanger";
import {normalizeRuleName as norm} from "./transformationState";
import {gameVitals,changeVitals} from "./characterPlay";
const text=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
const int=(v,min,max)=>/^-?\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const dist=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const empty=()=>({version:1,remaining:0,uses:0,targets:[],spent:[]});
export function peaceContext(a,refs=[]){const c=clericDomain(a,refs);return c?.domain==="peace"?c:null;}
export function peaceState(a){
 const s=a.pace_gioco;if(s==null)return empty();
 if(s.version!==1||int(s.remaining,0,100)===null||int(s.uses,0,6)===null||!Array.isArray(s.targets)||s.targets.length>6||s.targets.some(t=>!text(t.name)||typeof t.self!=="boolean")||new Set(s.targets.map(t=>t.self?"self":norm(t.name))).size!==s.targets.length||!Array.isArray(s.spent)||s.spent.length>100||s.spent.some(t=>!text(t.key)||!text(t.member)||int(t.round,1,999999)===null||int(t.die,1,4)===null))throw Error("Registro Dominio della Pace non riconosciuto.");
 return s;
}
export function peaceInfo(a,refs=[]){
 const c=peaceContext(a,refs),level=int(a.livello,1,20);if(!c||level===null)return null;
 const s=peaceState(a),pb=2+Math.floor((level-1)/4);
 return {level:c.level,pb,maxTargets:pb,available:Math.max(0,pb-s.uses),radius:c.level>=17?18:9,remaining:s.remaining,targets:s.targets};
}
const able=a=>!classIncapacitated(a)&&!activePolymorph(a);
export function emboldeningBond(a,{targets}={},refs=[]){
 const info=peaceInfo(a,refs),s=peaceState(a);
 if(!info?.available||!able(a)||actionBlock(a,"action")||!Array.isArray(targets)||!targets.length||targets.length>info.maxTargets||targets.some(t=>!text(t.name)||typeof t.self!=="boolean"||!t.self&&(!dist(t.distance,9)||t.willing!==true))||new Set(targets.map(t=>t.self?"self":norm(t.name))).size!==targets.length)throw Error("Legame Incoraggiante: azione, creature consenzienti entro 9 m (incluso te stesso), massimo bonus competenza.");
 return {...consumeTurnAction(a,"action"),pace_gioco:{...s,remaining:100,uses:s.uses+1,targets:targets.map(t=>({name:t.self?"Me stesso":t.name.trim(),self:t.self})),spent:[]}};
}
export function peaceSelfActive(a,refs=[]){const p=peaceInfo(a,refs);return Boolean(p?.remaining&&p.targets.some(t=>t.self)&&p.targets.some(t=>!t.self));}
export function peaceBondDie(a,input,kind,refs=[]){
 if(!input)return null;
 const p=peaceInfo(a,refs),s=peaceState(a),die=int(input.die,1,4),round=turnState(a).round;
 const member=input.self?"self":norm(input.member),near=input.nearSelf?"self":norm(input.near);
 const key=kind==="initiative"?"initiative":input.outside===true?"outside:"+norm(input.turnOwner):"own";
 if(!p?.remaining||!["attack","save","ability","skill","tool","initiative"].includes(kind)||typeof input.self!=="boolean"||typeof input.nearSelf!=="boolean"||typeof input.outside!=="boolean"||input.outside&&!text(input.turnOwner)||key.length>100||die===null||member===near||!s.targets.some(t=>(t.self?"self":norm(t.name))===member)||!s.targets.some(t=>(t.self?"self":norm(t.name))===near)||!dist(input.distance,p.radius)||s.spent.some(t=>t.round===round&&t.member===member&&t.key===key)||s.spent.length>=100)throw Error("Legame Incoraggiante: d4 effettivo, almeno un altro membro del legame entro "+(p?.radius??9)+" m, una sola volta per creatura per turno.");
 const event={member,key,round,kind,die};return {bonus:die,patch:{pace_gioco:{...s,spent:[...s.spent,event],lastDie:event}}};
}
export function peaceSelfRoll(a,input,kind,refs=[]){
 if(!input)return null;
 const event=peaceBondDie(a,{...input,self:true,nearSelf:false},kind,refs);
 return event;
}
export function peaceBalm(a,{targets,movement}={},refs=[]){
 const c=peaceContext(a,refs),f=classFeatures(a,refs).find(r=>r.id==="channel"),s=peaceState(a),wis=int(a.sag,1,30),speed=String(a.velocita??"").split(/[,;]\s*(?=[a-zA-Z])/)[0].match(/^(\d+(?:[.,]\d+)?)\s*(?:m|metri)?$/i)?.[1];
 if(!(c?.level>=2)||!able(a)||!f||!featurePool(a,f).available||actionBlock(a,"action")||wis===null||!speed||!dist(movement,Number(speed.replace(",",".")))||!Array.isArray(targets)||!targets.length||targets.length>100||new Set(targets.map(t=>t.self?"self":norm(t.name))).size!==targets.length||targets.some(t=>!text(t.name)||t.self!==false||!dist(t.distance,1.5)||t.passed!==true||!Array.isArray(t.rolls)||t.rolls.length!==2||t.rolls.some(r=>int(r,1,6)===null)))throw Error("Balsamo della Pace: attraversa creature distinte entro 1,5 m, massimo il tuo movimento; due d6 effettivi per ciascuna.");
 const healed=targets.map(t=>({target:t.name.trim(),amount:Math.max(0,t.rolls.reduce((n,r)=>n+Number(r),0)+Math.floor((wis-10)/2))}));
 return {...consumeTurnAction(a,"action"),...adjustClassPool(a,f,1),pace_gioco:{...s,lastBalm:{movement:Number(movement),healed,noOpportunity:true}}};
}
export function protectiveBond(a,{target,protector,protectorSelf,targetSelf,distance,damage,received,space,alreadyResistant,immune,reactionReady}={},refs=[]){
 const p=peaceInfo(a,refs),s=peaceState(a),amount=int(damage,1,9999),t=targetSelf?"self":norm(target),r=protectorSelf?"self":norm(protector);
 if(!(p?.level>=6)||!p.remaining||typeof targetSelf!=="boolean"||typeof protectorSelf!=="boolean"||t===r||!s.targets.some(x=>(x.self?"self":norm(x.name))===t)||!s.targets.some(x=>(x.self?"self":norm(x.name))===r)||!dist(distance,p.radius)||amount===null||received!==true||space!==true||typeof alreadyResistant!=="boolean"||typeof immune!=="boolean"||!protectorSelf&&reactionReady!==true||protectorSelf&&(!able(a)||actionBlock(a,"reaction")))throw Error("Legame Protettivo: due membri distinti entro "+(p?.radius??9)+" m, danno effettivo in arrivo, spazio libero adiacente e reazione del protettore.");
 const net=immune?0:p.level>=17||alreadyResistant?Math.floor(amount/2):amount;
 const patch=protectorSelf?{...consumeTurnAction(a,"reaction"),...(net?changeVitals(a,"damage",net,{sourceRefs:refs,skipArcaneWard:true}):{})}:{};
 return {...patch,pace_gioco:{...s,lastTransfer:{target:targetSelf?"Me stesso":target.trim(),protector:protectorSelf?"Me stesso":protector.trim(),amount,net,radius:p.radius,resistance:p.level>=17||alreadyResistant}}};
}
export function elapsePeace(a,rounds,rest=""){
 if(a.pace_gioco==null)return {};
 const s=peaceState(a),remaining=Math.max(0,s.remaining-rounds);
 return {pace_gioco:{...s,remaining,targets:remaining?s.targets:[],spent:[],...(rest==="lungo"?{uses:0}:{})}};
}
