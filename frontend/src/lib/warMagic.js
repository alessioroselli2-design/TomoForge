import {battleFootworkBonus,battleSwitchBonus} from "./battleMaster";
import {gameClassContexts,classIncapacitated} from "./classFeatures";
import {actionBlock,consumeTurnAction,turnState} from "./turnActions";
// XGtE war-magic subclass, 2014 rules: the bonus affects only the triggering
// attack/save and the casting restriction persists through the next turn.
export function warMage(a,refs=[]){
 return gameClassContexts(a,refs).find(c=>c.id==="wizard"&&c.edition==="2014"&&["magia della guerra","war magic"].includes(c.sub)&&c.level>=2)??null;
}
export function arcaneDeflectionAvailable(a,refs=[]){
 try{return Boolean(warMage(a,refs)&&!classIncapacitated(a)&&!actionBlock(a,"reaction"));}catch{return false;}
}
export function arcaneDeflectionPatch(a,refs=[]){
 if(!arcaneDeflectionAvailable(a,refs))throw Error("Deviazione Arcana non disponibile.");
 const patch=consumeTurnAction(a,"reaction");
 patch.turno_gioco.arcaneDeflectionUntil=Math.min(999999,patch.turno_gioco.round+1);
 return patch;
}
export function arcaneDeflectionBlocked(a,level,refs=[]){
 return Boolean(level>0&&warMage(a,refs)&&turnState(a).arcaneDeflectionUntil>=turnState(a).round);
}
export function durableMagicBonus(a,refs=[]){
 return warMage(a,refs)?.level>=10&&!classIncapacitated(a)&&a.effetti_attivi?.some?.(r=>r.kind==="spell"&&r.concentration===true)?2:0;
}
export function combatArmorClass(a,refs=[],dynamic){
 const raw=dynamic?.enabled?(dynamic.status==="ready"?dynamic.ac??(!dynamic.hasActive?a.classe_armatura:null):null):a.classe_armatura;
 const ac=Number(raw);
 return Number.isInteger(ac)&&ac>0?ac+battleFootworkBonus(a,refs)+battleSwitchBonus(a,refs)+durableMagicBonus(a,refs):null;
}
export function arcaneDeflectionDefense(a,refs=[],dynamic){
 if(!arcaneDeflectionAvailable(a,refs))return null;
 const ac=combatArmorClass(a,refs,dynamic);
 return ac!==null?{ac,bonus:2}:null;
}
