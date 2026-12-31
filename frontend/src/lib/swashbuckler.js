import {gameClassContexts,classState} from "./classFeatures";
import {turnState} from "./turnActions";
import {hasAdvanceFeat} from "./abilityAdvance";
import {normalizeRuleName as norm} from "./transformationState";

export function swashbuckler(a,refs=[]){
 return gameClassContexts(a,refs).find(c=>c.id==="rogue"&&c.edition==="2014"&&["spadaccino","swashbuckler"].includes(c.sub)&&c.level>=3)??null;
}
export function avoidMeleeRetaliation(a,refs=[]){return Boolean(swashbuckler(a,refs)||hasAdvanceFeat(a,"mobile"));}
export function rakishDuel(a,{distance,otherCreatures}={},refs=[]){
 if(distance===undefined&&otherCreatures===undefined)return false;
 if(!swashbuckler(a,refs)||String(distance??"").trim()===""||!Number.isFinite(Number(distance))||Number(distance)<0||Number(distance)>999||typeof otherCreatures!=="boolean")throw Error("Audacia del Fanfarone richiede la distanza effettiva del bersaglio e la presenza di altre creature.");
 return Number(distance)<=1.5&&!otherCreatures;
}
export function elegantManeuverPending(a,kind,skill,refs=[]){
 const rogue=swashbuckler(a,refs);
 if(!rogue||rogue.level<13||kind!=="skill"||!["acrobazia","atletica"].includes(norm(skill)))return false;
 const marks=classState(a).marks,round=turnState(a).round;
 return marks["elegant-maneuver"]===round&&marks["elegant-maneuver-used"]!==round;
}
export function consumeElegantManeuver(a){
 const s=classState(a);
 return {privilegi_classe_gioco:{...s,marks:{...s.marks,"elegant-maneuver-used":turnState(a).round}}};
}
