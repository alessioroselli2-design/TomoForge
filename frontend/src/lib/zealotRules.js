// Xanathar's Guide to Everything (2017), Path of the Zealot, 2014 rules.
// This is not the different 2024 Rage of the Gods feature.
import {normalizeRuleName as norm,validTransformation} from "./transformationState";
export const isZealotContext=c=>Boolean(c?.edition==="2014"&&c.id==="barbarian"&&["zelota","cammino dello zelota","cammino del zelota","zealot","path of the zealot"].includes(c.sub));
export const zealotContext=contexts=>contexts.find(isZealotContext)??null;
export function rageBeyondDeathFromContexts(a,contexts){
 const c=zealotContext(contexts),rage=a.privilegi_classe_gioco?.active?.rage;
 return Boolean(c?.level>=14&&rage&&Number(rage.rounds)>0&&(rage.edition==="2014"||rage.edition===undefined)&&a.tiri_salvezza_morte?.status!=="dead");
}
export function rageEndsAtZero(a,contexts){
 if(String(a.pf_attuali)!=="0"||!rageBeyondDeathFromContexts(a,contexts))return {};
 const row=a.tiri_salvezza_morte,patch={};
 if(row?.status==="deferred"&&row.version===1&&row.failures===3&&row.cause==="failed"){patch.tiri_salvezza_morte={...row,status:"dead"};if(a.benedizione_forgia_gioco!=null)patch.benedizione_forgia_gioco=null;}
 if(validTransformation(a.trasformazione_attiva))patch.trasformazione_attiva=null;
 return patch;
}
export function zealotConsciousAtZero(a,contexts){
 return rageBeyondDeathFromContexts(a,contexts)&&!a.effetti_attivi?.some?.(r=>r.kind==="condition"&&["incosciente","privo di sensi","priva di sensi","unconscious"].includes(norm(r.name)));
}
export const divineFuryTypes=["radioso","necrotico"];
export const isDivineFuryType=value=>divineFuryTypes.includes(value);
export function validDivineFuryEvent(row){
 const f=row?.divineFury;
 return Boolean(f&&row.targetCreature!==false&&["hit","critical"].includes(row.outcome)&&!(row.channel==="reaction"&&row.reactionOutside===true)&&isDivineFuryType(f.type)&&Array.isArray(f.rolls)&&f.rolls.length===(row.outcome==="critical"?2:1)&&f.rolls.every(n=>Number.isInteger(n)&&n>=1&&n<=6)&&Number.isInteger(f.bonus)&&f.bonus>=1&&f.bonus<=10&&f.total===f.bonus+f.rolls.reduce((sum,n)=>sum+n,0));
}
export function validZealousTargets(rows){
 return Array.isArray(rows)&&rows.length>=1&&rows.length<=10&&rows.every(r=>r&&typeof r.name==="string"&&r.name.trim()&&r.name.length<=100&&Number.isFinite(r.distance)&&r.distance>=0&&r.distance<=18&&r.hears===true)&&new Set(rows.map(r=>norm(r.name))).size===rows.length;
}
