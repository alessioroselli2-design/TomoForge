import {classFeatures,classIncapacitated,featurePool} from "./classFeatures";

// This is a post-failure bonus to a real attack, not a reroll. The
// natural d20 never changes; natural 1 still misses, and a critical
// cannot be manufactured by adding 2d4 to the attack total.
export function favoredGodsAvailable(a,refs=[]){
 const f=classFeatures(a,refs).find(r=>r.id==="favored-gods");
 try{return Boolean(f&&!classIncapacitated(a)&&featurePool(a,f).available>0);}catch{return false;}
}
const integer=(v,min,max)=>/^\d+$/.test(String(v??"").trim())&&Number.isInteger(Number(v))&&Number(v)>=min&&Number(v)<=max;
export function favoredGodsAttack(a,{natural,modifier,dice,ac="",initialOutcome,finalOutcome,critical=20}={},refs=[]){
 if(!favoredGodsAvailable(a,refs))throw Error("Prescelto dagli Dèi non disponibile.");
 if(!integer(natural,1,20)||!Number.isInteger(modifier))throw Error("Indica il d20 effettivo e completa il bonus al tiro.");
 if(initialOutcome!=="miss"||Number(natural)>=critical)throw Error("Prescelto dagli Dèi richiede un attacco mancato.");
 if(!Array.isArray(dice)||dice.length!==2||dice.some(v=>!integer(v,1,4)))throw Error("Indica entrambi i d4 effettivi.");
 const known=String(ac??"").trim()!=="";
 if(known&&!integer(ac,1,99))throw Error("CA effettiva non valida.");
 const before=Number(natural)+modifier,bonus=dice.map(Number).reduce((n,v)=>n+v,0),total=before+bonus;
 if(known&&Number(natural)!==1&&before>=Number(ac))throw Error("Il tiro precedente aveva già colpito.");
 const outcome=Number(natural)===1?"miss":known?(total>=Number(ac)?"hit":"miss"):finalOutcome;
 if(!["hit","miss"].includes(outcome)||finalOutcome&&finalOutcome!==outcome)throw Error("Indica l’esito effettivo dopo i 2d4.");
 return {bonus,before,total,outcome,feature:classFeatures(a,refs).find(r=>r.id==="favored-gods")};
}
