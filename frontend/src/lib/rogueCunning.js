import {gameClassContexts,classIncapacitated} from "./classFeatures";
import {activePolymorph} from "./shapechanger";
import {turnState,actionBlock,consumeTurnAction} from "./turnActions";
// 2014 PHB Cunning Action is its own bonus action, not Sneak Attack.
// A hide attempt still requires the actual Stealth check and a real
// opportunity to hide; it never creates unconditional invisible status.
export const cunningAvailable=(a,refs=[])=>gameClassContexts(a,refs).some(c=>c.id==="rogue"&&c.edition==="2014"&&c.level>=2)&&!activePolymorph(a);
const choices={Scatto:"dash",Disimpegno:"disengage",Nascondersi:"hide"};
export function cunningChoice(a,after,choice,refs=[]){
 if(!cunningAvailable(a,refs)||!Object.hasOwn(choices,choice)||actionBlock(a,"bonus")||!after?.bonus||turnState(a).cunning)throw Error("Azione Scaltra non disponibile.");
 const kind=choices[choice];return {...after,cunning:{kind,pending:kind==="hide"},...(kind==="dash"?{bonusDash:true}:{})};
}
export function cunningHidePending(a){return turnState(a).cunning?.kind==="hide"&&turnState(a).cunning.pending===true;}
export function cunningHidePlan(a,input,refs=[]){
 if(!input)return null;const t=turnState(a),pending=cunningHidePending(a),target=String(input.target??"").trim(),dc=String(input.perception??"").trim()!==""?Number(input.perception):NaN;
 if(!cunningAvailable(a,refs)||classIncapacitated(a)||typeof input.target!=="string"||!target||target.length>100||input.hideAllowed!==true||!Number.isInteger(dc)||dc<0||dc>99||!pending&&(t.cunning||actionBlock(a,"bonus")))throw Error("Azione Scaltra: serve un’occasione effettiva per nascondersi, una creatura e la Percezione/CD confermata dal Master, con azione bonus disponibile o già impegnata per Nascondersi.");
 return {target,perception:dc,pending};
}
export function cunningHidePatch(a,plan,total,refs=[]){
 if(!plan)return {};
 if(!Number.isInteger(total)||total<-30||total>199||!cunningAvailable(a,refs))throw Error("Prova di Furtività non valida.");
 const t=turnState(a);if(plan.pending!==cunningHidePending(a))throw Error("L’azione bonus è cambiata.");
 const turn=plan.pending?t:cunningChoice(a,consumeTurnAction(a,"bonus").turno_gioco,"Nascondersi",refs);
 const result={target:plan.target,perception:plan.perception,total,success:total>=plan.perception,round:t.round};
 return {turno_gioco:{...turn,cunning:{kind:"hide",pending:false,result}},azione_scaltra_gioco:{version:1,last:result}};
}
export function cunningLast(a){const s=a.azione_scaltra_gioco;if(s==null)return null;if(s.version!==1||!validCunningResult(s.last))throw Error("Registro Azione Scaltra non riconosciuto.");return s.last;}
export function validCunningResult(r){return Boolean(r&&typeof r.target==="string"&&r.target.trim().length>0&&r.target.length<=100&&Number.isInteger(r.perception)&&r.perception>=0&&r.perception<=99&&Number.isInteger(r.total)&&r.total>=-30&&r.total<=199&&r.success===(r.total>=r.perception)&&Number.isInteger(r.round)&&r.round>=1&&r.round<=999999);}
