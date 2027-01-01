import {clearVigorIfHigher} from "./vigorTempHp";
import {hasAdvanceFeat} from "./abilityAdvance";
import {gameClassContexts,classIncapacitated} from "./classFeatures";
import {gameNumber,pendingConcentration,gameVitals} from "./characterPlay";
import {elapsedActivityPatch} from "./characterLivingCards";
import {activeWildForm} from "./wildShapeRules";
import {liveCheckScore} from "./wildChecks";
import {turnState} from "./turnActions";
import {leaderRecipients,leaderTargetKey} from "./inspiringLeaderState";
import {normalizeRuleName as norm} from "./transformationState";
export function inspiringLeaderPlan(a,refs=[],dynamic){
 const contexts=gameClassContexts(a,refs),level=gameNumber(a.livello,20),base=gameNumber(a.car,30),charisma=gameNumber(liveCheckScore(a,"car",dynamic),30);
 if(!hasAdvanceFeat(a,"inspiring-leader")||!contexts.length||contexts.some(c=>c.edition!=="2014")||!level||!base||base<13||!charisma||charisma<13)return null;
 const blocked=classIncapacitated(a)||gameVitals(a).current===0?"Personaggio incapacitato o a 0 PF.":activeWildForm(a)?"La capacità di parlare in questa forma non è verificata.":pendingConcentration(a).length?"Registra prima i tiri di concentrazione in attesa.":"";
 return {amount:level+Math.floor((charisma-10)/2),recipients:leaderRecipients(a),blocked};
}
export function recordInspiringSpeech(a,{targets,completed}={},refs=[],dynamic){
 const plan=inspiringLeaderPlan(a,refs,dynamic);
 if(!plan||plan.blocked)throw Error(plan?.blocked||"Condottiero Ispiratore non disponibile.");
 if(completed!==true||!Array.isArray(targets)||targets.length<1||targets.length>6)throw Error("Registra un discorso effettivo di 10 minuti per una-sei creature.");
 const selfNames=new Set(["io","self","me stesso","me stessa","te stesso","te stessa",norm(a.nome),norm(a.name)].filter(Boolean));
 const newRows=targets.map(t=>{
  if(typeof t?.self!=="boolean")throw Error("Bersaglio del discorso non valido.");
  const name=t.self?"Te stesso":String(t.name??"").trim(),distance=t.self?0:Number(String(t.distance??"").replace(",","."));
  if(!name||name.length>100||!t.self&&(selfNames.has(norm(name))||String(t.distance??"").trim()===""||!Number.isFinite(distance)||distance<0||distance>9||t.friendly!==true||t.seesOrHears!==true||t.understands!==true))throw Error("Scegli creature amichevoli entro 9 m che ti vedono o sentono e comprendono.");
  return {self:t.self,name,key:leaderTargetKey(t.self,name),amount:plan.amount};
 });
 if(new Set(newRows.map(r=>r.key)).size!==newRows.length||newRows.some(r=>plan.recipients.some(old=>old.key===r.key))||plan.recipients.length+newRows.length>50)throw Error("Bersagli duplicati o già ispirati senza un successivo riposo.");
 const patch=elapsedActivityPatch(a,100),round=turnState({...a,...patch}).round;
 patch.condottiero_ispiratore_gioco={version:1,recipients:[...plan.recipients,...newRows.map(r=>({...r,round}))]};
 if(newRows.some(r=>r.self)){const elapsed={...a,...patch};patch.pf_temporanei=String(Math.max(gameVitals(elapsed).temporary,plan.amount));Object.assign(patch,clearVigorIfHigher(elapsed,plan.amount));}
 return patch;
}
// Only the ally's actual rest restores their own eligibility; the leader's
// rest is handled separately by the character-rest engine.
export function recordInspiredAllyRest(a,id){
 const rows=leaderRecipients(a);
 if(!rows.some(r=>r.key===id&&!r.self))throw Error("Creatura non presente nel registro.");
 return {condottiero_ispiratore_gioco:{version:1,recipients:rows.filter(r=>r.key!==id)}};
}
