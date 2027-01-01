import {wildCompanionSensesActive} from "./wildCompanion";
// PHB 2014 pp. 118–119. Only factual scene inputs: the app never invents
// writing, true shapes, visibility, familiar location or information from DM.
import {knownInvocations} from "./warlockInvocations";
import {invocationFeatureState,invocationFeatureInfo,registerVoiceFamiliar,pactChainAccess} from "./warlockInvocationFeatures";
import {activePolymorph} from "./shapechanger";
import {normalizeRuleName as norm} from "./transformationState";
import {actionBlock,consumeTurnAction,turnState} from "./turnActions";
import {classIncapacitated} from "./classFeatures";
const known=(a,k,refs=[])=>!activePolymorph(a)&&knownInvocations(a,refs).includes(k);
const text=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
const distance=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const conditions=a=>new Set((Array.isArray(a.effetti_attivi)?a.effetti_attivi:[]).filter(r=>r.kind==="condition").map(r=>norm(r.name)));
export const devilSightKnown=(a,refs=[])=>known(a,"devil",refs);
export const gazeActive=(a,refs=[])=>known(a,"gaze-two-minds",refs)&&Boolean(invocationFeatureState(a).gaze);
export function voiceChainState(a){
 const s=a.voce_catena_gioco;
 if(s==null)return {version:1,familiar:null,senseEndRound:null,last:null};
 if(s.version!==1||s.familiar!==null&&!text(s.familiar)||s.senseEndRound!==null&&(!Number.isInteger(s.senseEndRound)||s.senseEndRound<1))throw Error("Registro Voce della Catena non valido.");
 return s;
}
export function voiceSenseActive(a,refs=[]){
 const s=voiceChainState(a);
 const voice=known(a,"voice-chain",refs);if(!pactChainAccess(a,refs)||classIncapacitated(a)||s.familiar===null||s.senseEndRound===null||turnState(a).round>=s.senseEndRound)return false;const f=invocationFeatureInfo(a,refs).familiar;return Boolean(f&&norm(f.name)===norm(s.familiar)&&(voice||distance(f.distance,30)));
}
export const borrowedSensesActive=(a,refs=[])=>gazeActive(a,refs)||voiceSenseActive(a,refs)||wildCompanionSensesActive(a);
export function ownSenseBlocked(a,sense,refs=[]){
 const c=conditions(a);
 return ["sight","hearing"].includes(sense)&&(borrowedSensesActive(a,refs)||(sense==="sight"?["accecato","accecata","blinded"].some(k=>c.has(k)):["assordato","assordata","deafened"].some(k=>c.has(k))));
}
export function devilSightSees(a,input={},refs=[]){
 if(input.darknessOnly!==true||!devilSightKnown(a,refs)||ownSenseBlocked(a,"sight",refs)||input.blindCover===true||input.blindHidden===true||input.cover==="full")return false;
 if(!distance(input.darknessDistance,1000))return false;
 return Number(input.darknessDistance)<=36;
}
// Xanathar (owner edition pp. 59–60): Ghost Gaze grants darkvision within
// 9 m while concentrating. Ordinary darkness becomes dim light, not bright;
// magical darkness remains opaque and solid total cover is never removed.
export function ghostGazeActive(a,refs=[]){return known(a,"ghost-gaze",refs)&&Boolean((a.effetti_attivi??[]).some(r=>r.id==="tf:invocation:ghost-gaze"&&r.concentration===true&&r.remaining_rounds>0));}
export function ghostDarkvisionSees(a,input={},refs=[]){return input.darknessOnly===true&&input.darknessNonmagical===true&&ghostGazeActive(a,refs)&&!ownSenseBlocked(a,"sight",refs)&&input.cover!=="full"&&input.blindCover!==true&&input.blindHidden!==true&&distance(input.darknessDistance,9);}
export function ghostDimAsBright(a,{formSense,borrowedSense,dimLight,darknessDistance}={},refs=[]){return dimLight===true&&formSense==="sight"&&!borrowedSense&&ghostGazeActive(a,refs)&&!ownSenseBlocked(a,"sight",refs)&&distance(darknessDistance,9);}
export function borrowedSightSees(a,input={},refs=[]){
 return borrowedSensesActive(a,refs)&&input.borrowedSight===true&&input.unseenTarget!==true&&input.blindCover!==true&&input.cover!=="full";
}
export const sensoryAttackUnavailable=(a,input={},refs=[])=>ownSenseBlocked(a,"sight",refs)&&!borrowedSightSees(a,input,refs);
export function perceptionSense(a,{formSense,borrowedSense=false,darknessOnly=false,darknessDistance,darknessNonmagical=false}={},refs=[]){
 if(!["sight","hearing"].includes(formSense))return "";
 if(ownSenseBlocked(a,formSense,refs)&&!(borrowedSensesActive(a,refs)&&borrowedSense===true))return "La prova fallisce automaticamente: il senso personale richiesto non è disponibile.";
 if(darknessOnly&&formSense==="sight"&&!borrowedSense&&!devilSightSees(a,{darknessOnly,darknessDistance},refs)&&!ghostDarkvisionSees(a,{darknessOnly,darknessDistance,darknessNonmagical},refs))return "La prova visiva fallisce nell’oscurità non percepita.";
 return "";
}
export function readAllWriting(a,{writing,visible},refs=[]){
 if(!known(a,"rune-eyes",refs)||!text(writing)||visible!==true)throw Error("Occhi del Custode delle Rune: indica una scrittura effettivamente leggibile alla vista.");
 return {suppliche_percezioni_gioco:{version:1,last:{kind:"rune-eyes",writing:writing.trim(),canRead:true,round:turnState(a).round}}};
}
export function seeTrueShape(a,{target,kind,meters,lineOfSight},refs=[]){
 if(!known(a,"witch-sight",refs)||!text(target)||!["shapechanger","illusion","transmutation"].includes(kind)||!distance(meters,9)||lineOfSight!==true||ownSenseBlocked(a,"sight",refs))throw Error("Vista Stregata: mutaforma o creatura celata da illusione/trasmutazione, visibile entro 9 m.");
 return {suppliche_percezioni_gioco:{version:1,last:{kind:"witch-sight",target:target.trim(),revealTrueForm:true,round:turnState(a).round}}};
}
export function voiceChainEvent(a,{kind,familiar,samePlane,present},refs=[]){
 const voice=known(a,"voice-chain",refs);if(!pactChainAccess(a,refs)||!["communicate","perceive","speak","end"].includes(kind)||kind==="speak"&&!voice)throw Error("Comunicazione del famiglio non disponibile.");
 const s=voiceChainState(a);
 if(kind==="end")return {voce_catena_gioco:{...s,senseEndRound:null,last:{kind:"end"}}};
 if(!text(familiar)||samePlane!==true||present!==true||classIncapacitated(a))throw Error("Indica il famiglio effettivamente presente sullo stesso piano.");
 const name=familiar.trim(),registration=voice?registerVoiceFamiliar(a,name,refs):{},registered=invocationFeatureInfo({...a,...registration},refs).familiar;
 if(!registered||!voice&&!distance(registered.distance,30))throw Error("Registra il famiglio effettivamente presente entro 30 m; la supplica Voce delle Catene estende il contatto allo stesso piano.");
 if(registered?.name&&norm(registered.name)!==norm(name))throw Error("Indica il famiglio effettivamente registrato.");
 if(kind==="speak"&&(!voiceSenseActive(a,refs)||norm(name)!==norm(s.familiar)))throw Error("Puoi parlare attraverso il famiglio soltanto mentre ne condividi i sensi.");
 if(kind==="perceive"){
  if(actionBlock(a,"action"))throw Error("Percepire attraverso il famiglio richiede un’azione libera.");
  const p=consumeTurnAction({...a,...registration},"action");return {...registration,...p,voce_catena_gioco:{version:1,familiar:name,senseEndRound:turnState(a).round+1,last:{kind,name}}};
 }
 return {...registration,voce_catena_gioco:{...s,familiar:name,senseEndRound:norm(name)===norm(s.familiar)?s.senseEndRound:null,last:{kind,name}}};
}

export function restVoiceChain(a){return a.voce_catena_gioco?{voce_catena_gioco:{...voiceChainState(a),senseEndRound:null}}:{};}

// Xanathar 2017, owner manual pp. 59–60.
export const giftDepthsKnown=(a,refs=[])=>!activePolymorph(a)&&known(a,"gift-depths",refs);
export const aspectMoonKnown=(a,refs=[])=>!activePolymorph(a)&&known(a,"aspect-moon",refs);
export function ghostGazeInspection(a,{target,meters,solid},refs=[]){
 if(!known(a,"ghost-gaze",refs)||!text(target)||solid!==true||!distance(meters,9)||ownSenseBlocked(a,"sight",refs)||!ghostGazeActive(a,refs))throw Error("Sguardo Fantasma: concentrazione attiva, oggetto solido entro 9 m e vista disponibile.");
 return {suppliche_percezioni_gioco:{version:1,last:{kind:"ghost-gaze",target:target.trim(),canSeeThrough:true,round:turnState(a).round}}};
}
