import {racialTalent,racialFeatEligible} from "./racialTalentRules";
import {gameRuleset,actionBlock,consumeTurnAction,turnState} from "./turnActions";
import {classIncapacitated} from "./classFeatures";
// Xanathar owner edition p.75. A visible ally within 9m who rolls a
// natural one must use their replacement; no pool, one reaction budget.
// Halfling's personal Lucky trait is blocked until the end of next turn.
export function bountifulState(a){
 const s=a.fortuna_generosa_gioco;
 if(s==null)return {version:1,blockedUntil:null,last:null};
 if(s.version!==1||s.blockedUntil!==null&&(!Number.isInteger(s.blockedUntil)||s.blockedUntil<1||s.blockedUntil>1000000)||s.last!==null&&(!s.last||typeof s.last.target!=="string"||!s.last.target.trim()||s.last.target.length>100||!["attack","check","save"].includes(s.last.kind)||s.last.original!==1||!Number.isInteger(s.last.replacement)||s.last.replacement<1||s.last.replacement>20||!Number.isFinite(s.last.distance)||s.last.distance<0||s.last.distance>9))throw Error("Registro Fortuna Generosa non riconosciuto.");
 return s;
}
export function bountifulAvailable(a,refs=[]){return Boolean(racialTalent(a,"bountiful-luck",refs)&&!classIncapacitated(a)&&!actionBlock(a,"reaction"));}
export function halflingLuckyBlocked(a,refs=[]){return Boolean(racialTalent(a,"bountiful-luck",refs)&&bountifulState(a).blockedUntil!==null&&turnState(a).round<=bountifulState(a).blockedUntil);}
export function halflingLuckyAllowed(a,refs=[]){return gameRuleset(a,refs)==="2014"&&racialFeatEligible(a,"second-chance")&&!halflingLuckyBlocked(a,refs);}
const integer=(v,min,max)=>["number","string"].includes(typeof v)&&String(v).trim()!==""&&Number.isInteger(Number(v))&&Number(v)>=min&&Number(v)<=max;
export function bountifulLuck(a,{target,kind,visible,distance,original,replacement}={},refs=[]){
 if(!bountifulAvailable(a,refs)||typeof target!=="string"||!target.trim()||target.length>100||["me stesso","self","io"].includes(target.trim().toLowerCase())||!["attack","check","save"].includes(kind)||visible!==true||String(distance??"").trim()===""||!Number.isFinite(Number(distance))||Number(distance)<0||Number(distance)>9||!integer(original,1,1)||!integer(replacement,1,20))throw Error("Fortuna Generosa richiede un alleato visibile entro 9 m, un 1 naturale e una reazione; l’alleato deve usare il nuovo d20.");
 return {...consumeTurnAction(a,"reaction"),fortuna_generosa_gioco:{version:1,blockedUntil:turnState(a).round+1,last:{target:target.trim(),kind,distance:Number(distance),original:1,replacement:Number(replacement)}}};
}
export function endBountifulLuck(a){return a.fortuna_generosa_gioco!=null?{fortuna_generosa_gioco:{...bountifulState(a),blockedUntil:null}}:{};}
export function halflingLuckyReroll(a,{first,second,mode,reroll}={},refs=[]){
 if(!halflingLuckyAllowed(a,refs)||!["normal","advantage","disadvantage"].includes(mode)||!integer(first,1,20)||mode!=="normal"&&!integer(second,1,20)||!["first","second"].includes(reroll?.which)||reroll.which==="second"&&mode==="normal"||Number(reroll.which==="first"?first:second)!==1||!integer(reroll.value,1,20))throw Error("Fortunato (Halfling): ritira uno dei d20 effettivamente pari a 1 e usa il nuovo risultato; non durante il blocco di Fortuna Generosa.");
 const x=reroll.which==="first"?Number(reroll.value):Number(first),y=mode==="normal"?null:reroll.which==="second"?Number(reroll.value):Number(second);
 return {first:x,second:y,selected:mode==="normal"?x:mode==="advantage"?Math.max(x,y):Math.min(x,y),event:{which:reroll.which,original:1,replacement:Number(reroll.value)}};
}
