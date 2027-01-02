import {gameClassContexts,classIncapacitated} from "./classFeatures";
import {turnState,consumeTurnAction,actionBlock} from "./turnActions";
import {activePolymorph} from "./shapechanger";

// Owner Tasha Italian p.48: optional Rogue 3. This is a genuine bonus
// action, not an unconditional advantage or a once-per-rest resource.
const context=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="rogue"&&c.edition==="2014"&&c.level>=3);
export const steadyAimEnabled=a=>a.mira_ferma_gioco===true;
export const steadyAimLocked=a=>Boolean(turnState(a).steadyAim);
export const steadyAimPending=(a,outside=false,refs=[])=>Boolean(!outside&&context(a,refs)&&steadyAimEnabled(a)&&turnState(a).steadyAim?.pending===true&&!activePolymorph(a));
export function steadyAimInfo(a,refs=[]){
 if(!context(a,refs))return null;
 const t=turnState(a);return {enabled:steadyAimEnabled(a),locked:Boolean(t.steadyAim),pending:steadyAimPending(a,false,refs),block:classIncapacitated(a)||activePolymorph(a)?"Personaggio non disponibile":t.steadyAim?"Mira Ferma già usata":actionBlock(a,"bonus"),recordedMovement:(t.instinctivePounce?.meters??0)>0||(t.monkSurface?.total??0)>0||(t.walkingMovement?.distance??0)>0};
}
export function steadyAimToggle(a,enabled,refs=[]){
 if(!context(a,refs)||typeof enabled!=="boolean"||steadyAimLocked(a))throw Error("Mira Ferma: opzione disponibile al 3° livello da Ladro e tra i turni.");
 return {mira_ferma_gioco:enabled};
}
export function activateSteadyAim(a,moved,refs=[]){
 const info=steadyAimInfo(a,refs);
 if(!info?.enabled||info.block||info.recordedMovement||String(moved??"").trim()===""||!["string","number"].includes(typeof moved)||Number(moved)!==0)throw Error("Mira Ferma richiede un'azione bonus disponibile e nessun movimento effettuato in questo turno.");
 const p=consumeTurnAction(a,"bonus");
 return {...p,turno_gioco:{...p.turno_gioco,steadyAim:{pending:true}}};
}
export function consumeSteadyAim(a,patch,outside=false,refs=[]){
 if(!steadyAimPending(a,outside,refs))return patch;
 return {...patch,turno_gioco:{...turnState({...a,...patch}),steadyAim:{pending:false}}};
}

// The app does not reconstruct unverified attacks; capture the actual roll
// performed at the table, using the same single-attack advantage ledger.
export function recordSteadyAimTableAttack(a,{first,second,circumstances}={},refs=[]){
 if(!steadyAimPending(a,false,refs)||!["normal","advantage","disadvantage"].includes(circumstances))throw Error("Non c'è un tiro di Mira Ferma da registrare.");
 const die=v=>String(v??"").trim()!==""&&Number.isInteger(Number(v))&&Number(v)>=1&&Number(v)<=20;
 const two=circumstances!=="disadvantage";
 if(!die(first)||two&&!die(second))throw Error("Inserisci i d20 effettivamente tirati.");
 const natural=two?Math.max(Number(first),Number(second)):Number(first);
 return {turno_gioco:{...turnState(a),steadyAim:{pending:false,tableRoll:natural}}};
}
