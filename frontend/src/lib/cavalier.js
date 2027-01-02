import {gameClassContexts,classIncapacitated} from "./classFeatures";
import {ownedWeapons,isWeaponMelee} from "./classPlayCatalog";
import {equipmentState} from "./characterEquipment";
import {actionBlock,consumeTurnAction,turnState} from "./turnActions";
import {activePolymorph} from "./shapechanger";
import {attackLedger} from "./combatActions";
import {weaponAttackProfile,resolveWeaponDice} from "./weaponAttackRules";
import {normalizeRuleName as norm} from "./transformationState";
const int=(v,min,max)=>/^-?\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
const dist=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const empty=()=>({version:1,training:null,marks:[],markUses:0,wardUses:0});
export const cavalierSkills=["Addestrare Animali","Storia","Intuizione","Intrattenere","Persuasione"];
export function cavalier(a,refs=[]){return gameClassContexts(a,refs).find(c=>c.id==="fighter"&&c.edition==="2014"&&c.level>=3&&["cavaliere errante","cavalier"].includes(c.sub))??null;}
export function cavalierState(a){
 const s=a.cavaliere_errante_gioco;if(s==null)return empty();
 if(s.version!==1||s.training!==null&&(!["skill","language"].includes(s.training.kind)||!text(s.training.name))||!Array.isArray(s.marks)||s.marks.length>100||s.marks.some(r=>!text(r.target)||int(r.rounds,1,2)===null||r.triggerRound!==null&&int(r.triggerRound,1,999999)===null)||int(s.markUses,0,10)===null||int(s.wardUses,0,10)===null)throw Error("Registro Cavaliere Errante non riconosciuto.");
 return s;
}
export function cavalierInfo(a,refs=[]){const c=cavalier(a,refs),str=int(a.for,1,30),con=int(a.cos,1,30),lvl=int(a.livello,1,20);if(!c||str===null||con===null||lvl===null)return null;const p=cavalierState(a),st=Math.floor((str-10)/2),co=Math.floor((con-10)/2);return {level:c.level,dc:10+Math.floor((lvl-1)/4)+st,markTotal:Math.max(1,st),markAvailable:Math.max(0,Math.max(1,st)-p.markUses),wardTotal:Math.max(1,co),wardAvailable:Math.max(0,Math.max(1,co)-p.wardUses)};}
const able=a=>!classIncapacitated(a)&&!activePolymorph(a);
export function cavalierTraining(a,{kind,name}={},refs=[]){
 const s=cavalierState(a);if(!cavalier(a,refs)||s.training||!["skill","language"].includes(kind)||!text(name)||kind==="skill"&&!cavalierSkills.includes(name))throw Error("Scegli una competenza consentita o una lingua.");
 return {cavaliere_errante_gioco:{...s,training:{kind,name:name.trim()}}};
}
export function cavalierSkill(a,refs=[]){const r=cavalier(a,refs)?cavalierState(a).training:null;return r?.kind==="skill"?r.name:null;}
export function cavalierLanguage(a,refs=[]){const r=cavalier(a,refs)?cavalierState(a).training:null;return r?.kind==="language"?r.name:null;}
export function cavalierMark(a,{target,outcome,weapon,mode,creature}={},refs=[]){
 if(!target)return {};
 if(!cavalier(a,refs)||!text(target)||!weapon||mode!=="melee"||creature===false||!["hit","critical"].includes(outcome))throw Error("Marchio Incrollabile: colpo reale con arma in mischia contro una creatura.");
 const s=cavalierState(a),marks=[...s.marks.filter(r=>norm(r.target)!==norm(target)),{target:target.trim(),rounds:2,triggerRound:null}];
 return {cavaliere_errante_gioco:{...s,marks}};
}
export function markDamageOther(a,{target,victim,damage,other}={},refs=[]){
 const s=cavalierState(a),r=s.marks.find(x=>norm(x.target)===norm(target)),amount=int(damage,1,9999);
 if(!cavalier(a,refs)||!r||!text(victim)||amount===null||other!==true)throw Error("Marchio Incrollabile: creatura marchiata ha effettivamente danneggiato un altro bersaglio.");
 return {cavaliere_errante_gioco:{...s,marks:s.marks.map(x=>x===r?{...x,triggerRound:turnState(a).round+1,lastVictim:victim.trim(),damage:amount}:x)}};
}
export function markDisadvantage(a,{target,distance,attacksOther}={},refs=[]){return Boolean(cavalier(a,refs)&&cavalierState(a).marks.some(r=>norm(r.target)===norm(target))&&dist(distance,1.5)&&attacksOther===true);}
export function markAttackTargets(a,refs=[]){const p=cavalierInfo(a,refs),round=turnState(a).round;return p?.markAvailable?cavalierState(a).marks.filter(r=>r.triggerRound===round):[];}
export function specialMarkAttack(a,{target,weapon,mode}={},refs=[]){
 const p=cavalierInfo(a,refs),s=cavalierState(a),r=markAttackTargets(a,refs).find(x=>norm(x.target)===norm(target));
 if(!r||!p||!weapon||mode!=="melee")throw Error("Marchio Incrollabile: attacco bonus con arma da mischia contro il bersaglio che ha danneggiato un altro nel turno precedente.");
 return {extra:Math.floor(p.level/2),patch:{cavaliere_errante_gioco:{...s,markUses:s.markUses+1,marks:s.marks.map(x=>x===r?{...x,triggerRound:null}:x)}}};
}
export function wardingManeuverAvailable(a,catalog,refs=[]){
 const p=cavalierInfo(a,refs);if(!(p?.level>=7)||!p.wardAvailable||!able(a)||actionBlock(a,"reaction"))return false;
 const held=Object.values(equipmentState(a)),weapons=ownedWeapons(a,catalog,cavalier(a,refs));
 return held.some(e=>/scudo/i.test(e.name)||e.type==="weapon"&&weapons.some(w=>norm(w.name)===norm(e.name)&&isWeaponMelee(w)));
}
export function wardingManeuver(a,{target,self,distance,visible,hit,critical,attackTotal,ac,die,damage}={},catalog,refs=[]){
 const r=int(die,1,8),amount=int(damage,1,9999),armor=int(ac,1,99),total=int(attackTotal,-30,99);
 if(!wardingManeuverAvailable(a,catalog,refs)||typeof self!=="boolean"||!self&&(!text(target)||!dist(distance,1.5)||visible!==true)||hit!==true||typeof critical!=="boolean"||r===null||amount===null||armor===null||!critical&&(total===null||total<armor))throw Error("Manovra Protettiva: attacco riuscito contro te o creatura visibile entro 1,5 m, arma/scudo impugnato, CA e d8 effettivi.");
 const s=cavalierState(a),still=critical||total>=armor+r,resistance=still;
 return {resistance,damage:still?amount:0,patch:{...consumeTurnAction(a,"reaction"),cavaliere_errante_gioco:{...s,wardUses:s.wardUses+1,lastWard:{target:self?"Me stesso":target.trim(),ac:armor+r,hit:still,damage:still?Math.floor(amount/2):0}}}};
}
export function holdLine(a,trigger,outcome,refs=[]){return Boolean(cavalier(a,refs)?.level>=10&&["leave","enter","disengage","cavalier-move"].includes(trigger)&&outcome!=="miss");}
export function ferociousCharge(a,{index,target,straight,distance,save,outside=false,turnOwner=""}={},refs=[]){
 const p=cavalierInfo(a,refs),t=turnState(a),r=attackLedger(a)[Number(index)],ts=int(save,-30,99),key=outside?"outside:"+norm(turnOwner):"own";
 const prior=t.cavalierCharges??[];
 if(!(p?.level>=15)||!r||!["hit","critical"].includes(r.outcome)||r.targetCreature===false||r.foregone||!text(target)||straight!==true||!dist(distance,999)||Number(distance)<3||ts===null||outside&&!text(turnOwner)||prior.some(x=>x.key===key)||prior.length>=100)throw Error("Carica Feroce: 3 m in linea retta immediatamente prima di colpire, TS Forza, una volta per turno.");
 return {turno_gioco:{...t,cavalierCharges:[...prior,{key,target:target.trim(),save:ts,dc:p.dc,prone:ts<p.dc}]}};
}
export function vigilantDefender(a,{weaponId,target,turnOwner,trigger,visible,withinReach,moved,normalReactionUsed,natural,ac,weaponRolls}={},catalog,dynamic,refs=[]){
 const p=cavalierInfo(a,refs),t=turnState(a),w=ownedWeapons(a,catalog,cavalier(a,refs)).find(r=>r.id===weaponId&&isWeaponMelee(r)),d=int(natural,1,20),armor=int(ac,1,99),prior=t.vigilantDefender??[];
 if(!(p?.level>=18)||!able(a)||!w||!text(target)||!text(turnOwner)||normalReactionUsed!==false||!["leave","move"].includes(trigger)||visible!==true||withinReach!==true||trigger==="move"&&(!dist(moved,999)||Number(moved)<1.5)||d===null||armor===null||prior.some(r=>norm(r.turnOwner)===norm(turnOwner))||prior.length>=100)throw Error("Difensore Vigile: reazione speciale per attacco di opportunità nel turno effettivo di un’altra creatura, non insieme alla reazione normale nello stesso turno.");
 const provisional=weaponAttackProfile(a,w,{mode:"melee",outcome:"hit"},catalog,dynamic,refs),total=d+provisional.attackModifier,outcome=d===1?"miss":d===20?"critical":total>=armor?"hit":"miss";
 const profile=weaponAttackProfile(a,w,{mode:"melee",outcome},catalog,dynamic,refs),damage=outcome==="miss"?0:resolveWeaponDice(profile,weaponRolls.map(Number)).total;
 return {turno_gioco:{...t,vigilantDefender:[...prior,{turnOwner:turnOwner.trim(),target:target.trim(),weapon:w.name,natural:d,total,outcome,damage,speedZero:outcome!=="miss"}]}};
}
export function saddleEvent(a,{event,speed,fall}={},refs=[]){
 if(!cavalier(a,refs)||!able(a)||!["mount","dismount","fall"].includes(event))throw Error("Nato in Sella non disponibile.");
 if(event==="fall"){if(!dist(fall,999))throw Error("Distanza caduta effettiva non valida.");return {cavaliere_errante_gioco:{...cavalierState(a),lastSaddle:{event,fall:Number(fall),landsFeet:Number(fall)<=3}}};}
 if(!dist(speed,999)||Number(speed)<1.5)throw Error("Servono 1,5 m di movimento disponibile.");
 return {cavaliere_errante_gioco:{...cavalierState(a),lastSaddle:{event,cost:1.5,remaining:Number(speed)-1.5}}};
}
export function elapseCavalier(a,rounds,rest=""){
 if(a.cavaliere_errante_gioco==null)return {};
 const s=cavalierState(a);return {cavaliere_errante_gioco:{...s,marks:s.marks.filter(r=>r.rounds>rounds).map(r=>({...r,rounds:r.rounds-rounds})),...(rest==="lungo"?{markUses:0,wardUses:0}:{})}};
}
export function endCavalierMarks(a){if(a.cavaliere_errante_gioco==null)return {};return {cavaliere_errante_gioco:{...cavalierState(a),marks:[]}};}
