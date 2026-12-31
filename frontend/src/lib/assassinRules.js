import {gameClassContexts} from "./classFeatures";
import {liveCheckScore} from "./wildChecks";
export function assassin(a,refs=[]){
 return gameClassContexts(a,refs).find(c=>c.id==="rogue"&&c.edition==="2014"&&c.level>=3&&["assassino","assassin"].includes(c.sub))??null;
}
const states=["before","surprised","after"];
export function assassinAttackFacts(a,input,refs=[]){
 if(input==null)return null;
 const c=assassin(a,refs),target=String(input.target??"").trim(),status=input.status;
 if(!c||!target||target.length>100||!states.includes(status))throw Error("Indica una creatura e lo stato del suo primo turno per Assassinare.");
 return {target,status,advantage:status!=="after",surprised:status==="surprised"};
}
// Surprise changes a hit into a critical; it never makes a miss hit.
export const assassinateOutcome=(facts,outcome)=>facts?.surprised&&outcome==="hit"?"critical":outcome;
export function deathStrikeDC(a,refs=[],dynamic){
 if(!(assassin(a,refs)?.level>=17))return null;
 const level=Number(a.livello),dex=Number(liveCheckScore(a,"des",dynamic));
 return Number.isInteger(level)&&level>=17&&level<=20&&Number.isInteger(dex)&&dex>=1&&dex<=30?8+2+Math.floor((level-1)/4)+Math.floor((dex-10)/2):null;
}
export function deathStrikeEvent(a,facts,outcome,input,refs=[],dynamic){
 const dc=deathStrikeDC(a,refs,dynamic),eligible=Boolean(assassin(a,refs)?.level>=17&&facts?.surprised&&outcome!=="miss"&&outcome);
 if(eligible&&dc===null)throw Error("Verifica la Destrezza per la CD di Colpo Mortale.");
 const applies=eligible;
 if(!applies){
  if(input!=null&&(input.total!==undefined&&String(input.total).trim()!==""||input.outcome))throw Error("Colpo Mortale richiede un colpo contro una creatura effettivamente sorpresa.");
  return null;
 }
 const raw=String(input?.total??"").trim(),total=raw===""?null:/^[+-]?\d+$/.test(raw)?Number(raw):NaN;
 const adjudicated=input?.outcome??"";
 if(total===null&&!["success","failure"].includes(adjudicated)||total!==null&&(!Number.isInteger(total)||total<-20||total>100)||adjudicated&&!["success","failure"].includes(adjudicated))throw Error("Registra il TS Costituzione della creatura · CD "+dc+".");
 // A DM-confirmed success may reflect Legendary Resistance even when
 // the numerical check failed. A higher total cannot be a failed save.
 if(total!==null&&total>=dc&&adjudicated==="failure")throw Error("Il totale raggiunge la CD del tiro salvezza.");
 const success=adjudicated?adjudicated==="success":total>=dc;
 return {dc,total,success,multiplier:success?1:2};
}
export function validAssassinAttack(row){
 const r=row.assassinAttack;
 if(!r||typeof r.target!=="string"||!r.target.trim()||r.target.length>100||!states.includes(r.status)||r.advantage!==(r.status!=="after")||r.surprised!==(r.status==="surprised")||row.targetCreature===false||r.surprised&&row.outcome==="hit")return false;
 const d=row.deathStrike;
 return d===undefined||Boolean(r.surprised&&row.outcome==="critical"&&d&&Number.isInteger(d.dc)&&d.dc>=9&&d.dc<=24&&(d.total===null||Number.isInteger(d.total)&&d.total>=-20&&d.total<=100)&&typeof d.success==="boolean"&&d.multiplier===(d.success?1:2)&&!(d.total!==null&&d.total>=d.dc&&!d.success));
}
export const deathStrikeMultiplier=hit=>hit?.deathStrike?.multiplier===2?2:1;
