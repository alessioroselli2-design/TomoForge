import {diviner} from "./divinationRules";
import {classIncapacitated} from "./classFeatures";
import {turnState} from "./turnActions";
import {normalizeRuleName as norm} from "./transformationState";
const kinds=["attack","save","ability"];
const natural=v=>/^\d+$/.test(String(v??"").trim())&&Number(v)>=1&&Number(v)<=20?Number(v):null;
const indexOf=v=>/^\d+$/.test(String(v??"").trim())?Number(v):null;
export function portentState(a={}){
 const row=a.portento_gioco;if(row==null)return null;
 if(row.version!==1||!Array.isArray(row.dice)||![2,3].includes(row.dice.length)||row.dice.some(d=>!Number.isInteger(d)||d<1||d>20)||!Array.isArray(row.spent)||row.spent.length>row.dice.length||new Set(row.spent.map(r=>r?.index)).size!==row.spent.length||new Set(row.spent.map(r=>r?.round+":"+r?.scope)).size!==row.spent.length||row.spent.some(r=>!r||!Number.isInteger(r.index)||r.index<0||r.index>=row.dice.length||r.value!==row.dice[r.index]||!Number.isInteger(r.round)||r.round<1||r.round>999999||!kinds.includes(r.kind)||typeof r.scope!=="string"||!(r.scope==="own"||r.scope.startsWith("outside:")&&r.scope.length>8&&r.scope.length<=108)||typeof r.target!=="string"||!r.target.trim()||r.target.length>100||typeof r.self!=="boolean"))throw Error("Registro Portento non riconosciuto.");
 return row;
}
export function portentInfo(a,refs=[]){
 const c=diviner(a,refs);if(!c)return null;
 const state=portentState(a),available=state?.dice.flatMap((value,index)=>state.spent.some(r=>r.index===index)?[]:[{index,value}])??[];
 return {count:c.level>=14?3:2,state,available,blocked:classIncapacitated(a)?"Personaggio incapacitato.":""};
}
export function recordPortentDice(a,dice,refs=[]){
 const info=portentInfo(a,refs);
 if(!info||info.blocked||info.state)throw Error(info?.blocked||"I dadi di Portento si registrano una sola volta dopo il riposo lungo.");
 if(!Array.isArray(dice)||dice.length!==info.count||dice.some(v=>natural(v)===null))throw Error("Registra tutti i risultati dei d20 reali del riposo lungo.");
 return {portento_gioco:{version:1,dice:dice.map(natural),spent:[]}};
}
export function resetPortent(a,rest){
 return rest==="lungo"&&a.portento_gioco!=null?{portento_gioco:null}:{};
}
// One replacement per actual turn (own or named outside actor) within
// the current personal-turn interval. No action/reaction or spell slot.
export function spendPortent(a,{index,kind,self=true,target,visible,turnOwner="",outside=false}={},refs=[]){
 const info=portentInfo(a,refs),i=indexOf(index),chosen=info?.available.find(r=>r.index===i),actor=String(turnOwner??"").trim(),name=self?"Il mio personaggio":String(target??"").trim();
 if(!info||info.blocked||!chosen)throw Error(info?.blocked||"Portento non disponibile o dado già utilizzato.");
 if(typeof self!=="boolean"||!kinds.includes(kind)||!name||name.length>100||actor.length>100||typeof outside!=="boolean"||outside&&!actor||!outside&&actor||!self&&visible!==true)throw Error("Indica il tiro effettivo e una creatura che puoi vedere.");
 const scope=actor?"outside:"+norm(actor):"own",round=turnState(a).round;
 if(info.state.spent.some(r=>r.round===round&&r.scope===scope))throw Error("Hai già usato Portento in questo turno.");
 const event={index:i,value:chosen.value,round,scope,kind,target:name,self};
 return {value:chosen.value,event,patch:{portento_gioco:{...info.state,spent:[...info.state.spent,event]}}};
}
