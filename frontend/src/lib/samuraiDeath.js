import {gameClassContexts} from "./classFeatures";
import {actionBlock,consumeTurnAction,advanceTurn} from "./turnActions";
export function samuraiDeathEligible(a,refs=[]){return gameClassContexts(a,refs).some(c=>c.id==="fighter"&&c.edition==="2014"&&c.sub==="samurai"&&c.level>=18);}
export function samuraiDeathState(a){
 const s=a.forza_morte_gioco;if(s==null)return {version:1,used:false,active:false};
 if(s.version!==1||typeof s.used!=="boolean"||typeof s.active!=="boolean"||s.active&&!s.used)throw Error("Registro Forza di fronte alla Morte non riconosciuto.");
 return s;
}
export function samuraiDeathAvailable(a,refs=[]){const s=samuraiDeathState(a);return Boolean(samuraiDeathEligible(a,refs)&&!s.used&&!s.active&&!actionBlock(a,"reaction"));}
export function samuraiConscious(a,refs=[]){return Boolean(samuraiDeathEligible(a,refs)&&samuraiDeathState(a).active&&a.tiri_salvezza_morte?.status!=="dead");}
export function startSamuraiDeath(a,refs=[]){
 if(!samuraiDeathAvailable(a,refs))throw Error("Forza di fronte alla Morte richiede la reazione e un utilizzo disponibile.");
 return {...consumeTurnAction(a,"reaction"),forza_morte_gioco:{version:1,used:true,active:true}};
}
export function samuraiExtraTurn(a,refs=[]){
 if(!samuraiConscious(a)||String(a.pf_attuali)!=="0")throw Error("Il turno extra richiede un abbattimento non letale.");
 return advanceTurn(a);
}
export function endSamuraiDeath(a){
 if(a.forza_morte_gioco==null||!samuraiDeathState(a).active)return {};
 return {forza_morte_gioco:{...samuraiDeathState(a),active:false}};
}
export function restSamuraiDeath(a,rest){
 if(a.forza_morte_gioco==null)return {};
 return {forza_morte_gioco:{...samuraiDeathState(a),active:false,...(rest==="lungo"?{used:false}:{})}};
}
export const samuraiSkills=["Intuizione","Storia","Intrattenere","Persuasione"];
export function samuraiContext(a,refs=[]){return gameClassContexts(a,refs).find(c=>c.id==="fighter"&&c.edition==="2014"&&c.sub==="samurai"&&c.level>=3)??null;}
export function samuraiTraining(a,refs=[]){
 if(!samuraiContext(a,refs))return null;
 const s=a.samurai_competenza_gioco;if(s==null)return null;
 if(!["skill","language"].includes(s.kind)||typeof s.name!=="string"||!s.name.trim()||s.name.length>100||s.kind==="skill"&&!samuraiSkills.includes(s.name))throw Error("Competenza Samurai non riconosciuta.");
 return s;
}
export function chooseSamuraiTraining(a,{kind,name}={},refs=[]){
 if(!samuraiContext(a,refs)||samuraiTraining(a,refs)||!["skill","language"].includes(kind)||typeof name!=="string"||!name.trim()||name.length>100||kind==="skill"&&!samuraiSkills.includes(name))throw Error("Scegli una competenza consentita o una lingua.");
 return {samurai_competenza_gioco:{kind,name:name.trim()}};
}
