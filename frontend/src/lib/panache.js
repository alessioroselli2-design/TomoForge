import {swashbuckler} from "./swashbuckler";
import {classIncapacitated} from "./classFeatures";
import {actionBlock,consumeTurnAction,turnState} from "./turnActions";
import {resolveCheck} from "./checkRules";
import {normalizeRuleName as norm} from "./transformationState";

export function panacheAvailable(a,refs=[]){
 try{return Boolean(swashbuckler(a,refs)?.level>=9&&!classIncapacitated(a)&&!actionBlock(a,"action"));}catch{return false;}
}
const integer=(v,min,max)=>/^-?\d+$/.test(String(v??"").trim())&&Number.isInteger(Number(v))&&Number(v)>=min&&Number(v)<=max;
// The opponent's Insight, hearing, language and allegiance are actual
// table facts. Do not invent its score or mutate another combatant's sheet.
export function resolvePanache(a,input={},refs=[],dynamic,catalog){
 if(!panacheAvailable(a,refs))throw Error("Spavalderia non disponibile: serve un’azione libera e Ladro Spadaccino 9.");
 const {name,heard,sharedLanguage,hostile,distance,enemyTotal,charmImmune}=input,target=String(name??"").trim();
 if(!target||target.length>100||heard!==true||sharedLanguage!==true||typeof hostile!=="boolean")throw Error("Indica una creatura che ti sente, con cui condividi una lingua, e se è ostile.");
 if(!integer(enemyTotal,-30,99))throw Error("Indica il risultato effettivo della prova di Intuizione del bersaglio.");
 if(hostile&&(String(distance??"").trim()===""||!Number.isFinite(Number(distance))||Number(distance)<0))throw Error("Indica la distanza dalla creatura ostile.");
 if(!hostile&&![true,false,"unknown"].includes(charmImmune))throw Error("Indica se il bersaglio è immune all’essere affascinato, o se non è noto.");
 const check=resolveCheck(a,{...input,kind:"skill",skill:"Persuasione",dc:Number(enemyTotal)+1},refs,dynamic,catalog),success=check.total>Number(enemyTotal);
 const patch={...check.patch,...consumeTurnAction({...a,...check.patch},"action")};
 const effect=success?(hostile?Number(distance)<=18?"hostile":"out-of-range":charmImmune===true?"immune":charmImmune==="unknown"?"conditional":"friendly"):"none";
 if(["hostile","friendly","conditional"].includes(effect)){
  const turn=patch.turno_gioco,previous=(turn.panacheTargets??[]).filter(r=>norm(r.name)!==norm(target));
  if(previous.length>=20)throw Error("Troppi effetti Spavalderia attivi.");
  patch.turno_gioco={...turn,panacheTargets:[...previous,{name:target,kind:effect,expiresRound:Math.min(999999,turn.round+10)}]};
 }
 return {target,total:check.total,enemyTotal:Number(enemyTotal),success,effect,patch};
}
export function endPanache(a,name,refs=[]){
 const turn=turnState(a),targets=turn.panacheTargets??[];
 if(!swashbuckler(a,refs)||!targets.some(t=>norm(t.name)===norm(name)))throw Error("Nessuna Spavalderia attiva per questa creatura.");
 return {turno_gioco:{...turn,panacheTargets:targets.filter(t=>norm(t.name)!==norm(name))}};
}
