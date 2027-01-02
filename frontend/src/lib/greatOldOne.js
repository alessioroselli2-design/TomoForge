import {banePenalty} from "./baneSpellRules";
import {exhaustionAttackDisadvantage} from "./exhaustionRules";
import {gameClassContexts,classIncapacitated,classFeatures,featurePool,adjustClassPool,spellClassCandidates} from "./classFeatures";
import {turnState,actionBlock,consumeTurnAction} from "./turnActions";
import {combatArmorClass} from "./warMagic";
import {activePolymorph} from "./shapechanger";
import {normalizeRuleName as norm} from "./transformationState";
import {reviewedSpellCandidates} from "./verifiedSpellMechanics";
export const greatOldOne=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="warlock"&&c.edition==="2014"&&["il grande antico","great old one"].includes(c.sub))??null;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.length<=100;
const int=(v,min,max)=>String(v??"").trim()!==""&&Number.isInteger(Number(v))&&Number(v)>=min&&Number(v)<=max?Number(v):null;
function state(a){
 const s=a.patrono_antico_gioco;
 if(s==null)return {version:1,ward:null,thrall:null,last:null};
 if(s.version!==1||s.ward!==null&&(!text(s.ward.target)||!Number.isInteger(s.ward.expiresRound)||s.ward.expiresRound<1||s.ward.expiresRound>999999)||s.thrall!==null&&!text(s.thrall.name)||s.last!==null&&(!text(s.last.target)||!["hit","miss","critical"].includes(s.last.outcome)))throw Error("Registro Grande Antico non riconosciuto.");
 return s;
}
export function awakenedMind(a,{target,distance,visible,understandsLanguage,samePlane=false}={},refs=[]){
 const c=greatOldOne(a,refs),s=state(a);
 if(!c||!text(target)||activePolymorph(a)||typeof samePlane!=="boolean")throw Error("Scegli una creatura reale.");
 if(s.thrall&&norm(s.thrall.name)===norm(target)&&samePlane===true)return {target,available:true,mode:"thrall"};
 const d=Number(distance);
 return {target,available:visible===true&&understandsLanguage===true&&String(distance??"").trim()!==""&&Number.isFinite(d)&&d>=0&&d<=9,mode:"awakened"};
}
export function entropicInfo(a,refs=[]){
 if(greatOldOne(a,refs)?.level<6||!greatOldOne(a,refs))return null;
 const feature=classFeatures(a,refs).find(f=>f.id==="entropic-ward"),s=state(a);
 return {feature,pool:featurePool(a,feature),last:s.last,pending:s.ward&&turnState(a).round<=s.ward.expiresRound?s.ward:null};
}
// Incoming attack, before its outcome is fixed. Existing advantage cancels
// disadvantage; no damage or target HP is manufactured from an attack roll.
export function entropicWard(a,{target,roll,second,modifier,externalMode="normal",outcome}={},refs=[],dynamic){
 const info=entropicInfo(a,refs),first=int(roll,1,20),extra=int(second,1,20),bonus=int(modifier,-20,50),ac=combatArmorClass(a,refs,dynamic),round=turnState(a).round;
 if(!info?.pool.available||!text(target)||classIncapacitated(a)||activePolymorph(a)||actionBlock(a,"reaction")||first===null||!["normal","advantage","disadvantage"].includes(externalMode)||externalMode!=="advantage"&&extra===null||bonus===null||!ac||round>=999999)throw Error("Interdizione Entropica richiede la reazione prima dell’esito, i d20 reali e il bonus avversario.");
 const mode=externalMode==="advantage"?"normal":"disadvantage",natural=mode==="disadvantage"?Math.min(first,extra):first,total=natural+bonus,actual=natural===1?"miss":natural===20?"critical":total>=ac?"hit":"miss";
 if(outcome&&actual!==outcome)throw Error("L’esito indicato è incompatibile con il tiro e la CA.");
 const s=state(a);
 return {...consumeTurnAction(a,"reaction"),...adjustClassPool(a,info.feature,1),patrono_antico_gioco:{...s,last:{target:target.trim(),natural,total,mode,outcome:actual},ward:actual==="miss"?{target:target.trim(),expiresRound:round+1}:null}};
}
export function entropicAdvantage(a,target,refs=[]){const p=entropicInfo(a,refs)?.pending;return Boolean(p&&text(target)&&norm(target)===norm(p.target)&&!activePolymorph(a));}
export function consumeEntropic(a,target,refs=[]){
 if(!entropicAdvantage(a,target,refs))throw Error("Non è il prossimo attacco contro la creatura dell’Interdizione.");
 return {patrono_antico_gioco:{...state(a),ward:null}};
}
export function createThrall(a,{name,humanoid,incapacitated,touched}={},refs=[]){
 if(!greatOldOne(a,refs)||greatOldOne(a,refs).level<14||classIncapacitated(a)||activePolymorph(a)||actionBlock(a,"action")||!text(name)||humanoid!==true||incapacitated!==true||touched!==true)throw Error("Creare Servitore richiede un umanoide incapacitato effettivamente toccato e un’azione.");
 return {...consumeTurnAction(a,"action"),patrono_antico_gioco:{...state(a),thrall:{name:name.trim()}}};
}
export function removeThrall(a,{name,reason}={},refs=[]){
 const s=state(a);if(!greatOldOne(a,refs)||!s.thrall||norm(name)!==norm(s.thrall.name)||!["remove-curse","charm-ended"].includes(reason))throw Error("Registra la rimozione effettiva della maledizione o della condizione.");
 return {patrono_antico_gioco:{...s,thrall:null}};
}
export function thrallState(a,refs=[]){return greatOldOne(a,refs)?.level>=14?state(a).thrall:null;}
export function thoughtShield(a,refs=[]){return Boolean(greatOldOne(a,refs)?.level>=10&&!activePolymorph(a));}
export function thoughtReflection(a,type,damage,target,refs=[]){
 return thoughtShield(a,refs)&&norm(type)==="psichico"&&Number.isInteger(damage)&&damage>0&&text(target)?{target:target.trim(),damage}:null;
}
export function restOldOne(a){return a.patrono_antico_gioco==null?{}:{patrono_antico_gioco:{...state(a),ward:null}};}
// For the next actual spell attack, one spell attack/ray at a time; the
// casting workflow validates knowledge, actions, slots and damage separately.
export function entropicSpellAttack(a,card,level,input={}){
 if(!input.entropicSpell)return null;
 const v=input.entropicSpell,source=reviewedSpellCandidates(card,input.catalog).find(r=>["melee","ranged"].includes(r.attributes?.attacco_incantesimo));
 const casters=spellClassCandidates(a,card,level,input),caster=v.caster?casters.find(c=>c.id===v.caster):casters.length===1?casters[0]:null;
 if(!source||!caster||!Number.isInteger(caster.attack)||!entropicAdvantage(a,v.target,input.sourceRefs)||input.luckySpell||input.portentSpell||input.assassinSpell||input.favoredSpell||input.duelistSpell||input.seeking||input.metamagic==="seeking")throw Error("Interdizione Entropica richiede il prossimo attacco verificato contro la stessa creatura, senza altri ritiri.");
 const mode=exhaustionAttackDisadvantage(a,input.sourceRefs)||v.externalMode==="disadvantage"?"normal":"advantage",first=int(v.roll,1,20),second=int(v.second,1,20),ac=int(v.ac,1,99);
 if(!["normal","advantage","disadvantage"].includes(v.externalMode)||first===null||mode==="advantage"&&second===null||ac===null&&String(v.ac??"").trim()!=="")throw Error("Registra i risultati dei d20 effettivi e la CA, se nota.");
 const natural=mode==="advantage"?Math.max(first,second):first,total=natural+caster.attack+banePenalty(a,"attack",input.baneSpellDie),outcome=natural===1?"miss":natural===20?"critical":ac!==null?total>=ac?"hit":"miss":v.outcome;
 if(!["hit","miss","critical"].includes(outcome)||natural!==20&&outcome==="critical")throw Error("Registra l’esito effettivo del tiro.");
 return {natural,total,outcome,mode,patch:consumeEntropic(a,v.target,input.sourceRefs)};
}
