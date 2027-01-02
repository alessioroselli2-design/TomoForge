import {defensiveIncomingMode} from "./dodgeRules";
import {gameClassContexts,classIncapacitated} from "./classFeatures";
import {turnState,actionBlock,consumeTurnAction} from "./turnActions";
import {normalizeRuleName as norm} from "./transformationState";
import {activePolymorph} from "./shapechanger";
import {activeWildForm} from "./wildShapeRules";
import {combatArmorClass} from "./warMagic";
export const gloomStalker=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="ranger"&&c.edition==="2014"&&["cacciatore delle tenebre","gloom stalker"].includes(c.sub)&&c.level>=3)??null;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.length<=100;
const int=(v,min,max)=>String(v??"").trim()!==""&&Number.isInteger(Number(v))&&Number(v)>=min&&Number(v)<=max?Number(v):null;
export function gloomState(a){
 const s=a.cacciatore_tenebre_gioco;
 if(s==null)return {version:1,firstRound:null,lastDodge:null};
 if(s.version!==1||s.firstRound!==null&&(!Number.isInteger(s.firstRound)||int(s.firstRound,1,999999)===null)||s.lastDodge!==null&&(!text(s.lastDodge?.target)||!["hit","miss","critical"].includes(s.lastDodge?.outcome)))throw Error("Registro Cacciatore delle Tenebre non riconosciuto.");
 return s;
}
export function beginGloomCombat(a,refs=[]){
 const t=turnState(a),s=gloomState(a);
 if(!gloomStalker(a,refs)||classIncapacitated(a)||activePolymorph(a)||t.action||t.bonus||t.reaction||t.attackAction||s.firstRound===t.round)throw Error("Registra l’inizio di un nuovo combattimento prima di compiere azioni nel tuo primo turno.");
 return {cacciatore_tenebre_gioco:{...s,firstRound:t.round}};
}
export function gloomFirstTurn(a,refs=[]){return Boolean(gloomStalker(a,refs)&&!activePolymorph(a)&&!activeWildForm(a)&&gloomState(a).firstRound===turnState(a).round);}
export const gloomSpeed=(a,refs=[])=>gloomFirstTurn(a,refs)?3:0;
export function gloomAmbushDamage(a,weapon,outcome,rolls,refs=[]){
 if(!gloomFirstTurn(a,refs)||!weapon)throw Error("Imboscata Terrificante richiede un attacco aggiuntivo con arma nel primo turno.");
 if(outcome==="miss")return {dice:0,total:0,type:weapon.damageType??null};
 const dice=outcome==="critical"?2:1;
 if(!Array.isArray(rolls)||rolls.length!==dice||rolls.some(v=>int(v,1,8)===null)||typeof weapon.damageType!=="string"||!weapon.damageType.trim())throw Error("Registra "+dice+"d8 effettivi dell’Imboscata, con il tipo di danno dell’arma.");
 return {dice,total:rolls.reduce((n,v)=>n+Number(v),0),type:weapon.damageType};
}
export function shadowSight(a,{baseDarkvision,darkness,reliesOnDarkvision}={},refs=[]){
 const c=gloomStalker(a,refs),base=int(baseDarkvision,0,999);
 if(!c||base===null||typeof darkness!=="boolean"||typeof reliesOnDarkvision!=="boolean")throw Error("Indica la scurovisione già posseduta e le circostanze reali.");
 return {darkvision:base>0?base+9:18,invisible:darkness&&reliesOnDarkvision};
}
export function shadowDodge(a,{target,roll,second,modifier,externalMode="normal",attackerVisible}={},refs=[],dynamic){
 const c=gloomStalker(a,refs),first=int(roll,1,20),extra=int(second,1,20),bonus=int(modifier,-20,50),ac=combatArmorClass(a,refs,dynamic);
 if(!c||c.level<15||classIncapacitated(a)||activePolymorph(a)||actionBlock(a,"reaction")||!text(target)||first===null||bonus===null||!ac)throw Error("Schivata dell’Ombra richiede una reazione prima dell’esito e un attacco senza vantaggio.");
 const initial=defensiveIncomingMode(a,{attackerVisible,externalMode},refs,dynamic);
 if(initial.mode==="advantage")throw Error("Schivata dell’Ombra richiede un attacco senza vantaggio.");
 const after=defensiveIncomingMode(a,{attackerVisible,externalMode,imposedDisadvantage:true},refs,dynamic);
 if(after.mode==="disadvantage"&&extra===null)throw Error("Registra entrambi i d20 effettivi.");
 const natural=after.mode==="disadvantage"?Math.min(first,extra):first,total=natural+bonus,outcome=natural===1?"miss":natural===20?"critical":total>=ac?"hit":"miss";
 return {...consumeTurnAction(a,"reaction"),cacciatore_tenebre_gioco:{...gloomState(a),lastDodge:{target:target.trim(),natural,total,outcome,...(initial.dodge?{mode:after.mode,dodge:true}:{})}}};
}
