// 2014-system Swashbuckler 17 (SCAG/XGtE, Maestro Duellante).
// A reroll of a missed attack is not another Attack action or reaction.
import {classFeatures,classIncapacitated,featurePool} from "./classFeatures";
const integer=(v,min,max)=>/^\d+$/.test(String(v??"").trim())&&Number.isInteger(Number(v))&&Number(v)>=min&&Number(v)<=max;
export function masterDuelistAvailable(a,refs=[]){
 const f=classFeatures(a,refs).find(r=>r.id==="master-duelist");
 try{return Boolean(f&&!classIncapacitated(a)&&featurePool(a,f).available>0);}catch{return false;}
}
export function masterDuelistAttack(a,{natural,modifier,dice,disadvantage=false,ac="",initialOutcome,finalOutcome,critical=20}={},refs=[]){
 if(!masterDuelistAvailable(a,refs))throw Error("Maestro Duellante non disponibile.");
 if(!integer(natural,1,20)||!Number.isInteger(modifier)||initialOutcome!=="miss"||Number(natural)>=critical)throw Error("Maestro Duellante richiede il d20 del tiro realmente mancato.");
 if(typeof disadvantage!=="boolean"||!Array.isArray(dice)||dice.length!==(disadvantage?1:2)||dice.some(v=>!integer(v,1,20)))throw Error(disadvantage?"Registra il nuovo d20 (vantaggio e svantaggio si annullano).":"Registra entrambi i nuovi d20 con vantaggio.");
 const known=String(ac??"").trim()!=="";
 if(known&&(!integer(ac,1,99)||Number(natural)!==1&&Number(natural)+modifier>=Number(ac)))throw Error("CA non valida o il tiro precedente aveva già colpito.");
 const chosen=Math.max(...dice.map(Number)),total=chosen+modifier;
 const outcome=chosen===1?"miss":chosen>=critical?"critical":known?(total>=Number(ac)?"hit":"miss"):finalOutcome;
 if(!["miss","hit","critical"].includes(outcome)||!known&&outcome==="critical"&&chosen<critical||finalOutcome&&finalOutcome!==outcome)throw Error("Indica l’esito reale del nuovo tiro.");
 return {natural:chosen,total,outcome,roll:disadvantage?"normal":"advantage",feature:classFeatures(a,refs).find(r=>r.id==="master-duelist")};
}
