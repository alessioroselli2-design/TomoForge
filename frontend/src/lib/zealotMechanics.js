import {gameClassContexts,classState,classFeatures,classIncapacitated,featurePool,adjustClassPool} from "./classFeatures";
import {zealotContext,divineFuryTypes,isDivineFuryType,validZealousTargets} from "./zealotRules";
import {normalizeRuleName as norm} from "./transformationState";
import {actionBlock,consumeTurnAction,turnState} from "./turnActions";
export {divineFuryTypes,isDivineFuryType};
export const zealotAt=(a,refs=[])=>zealotContext(gameClassContexts(a,refs));
export const hasDivineFury=(a,refs=[])=>Boolean(zealotAt(a,refs)?.level>=3);
export const divineFuryType=a=>isDivineFuryType(a?.furia_divina_tipo)?a.furia_divina_tipo:"";
// A real choice made when the subclass is acquired, never inferred from an
// alignment, an editable description or a later hit. Old cards can register
// their existing choice once; correction belongs to explicit Edit Data.
export function chooseDivineFury(a,type,refs=[]){
 if(!hasDivineFury(a,refs)||!isDivineFuryType(type))throw Error("Scegli il tipo di Furia Divina: radioso o necrotico.");
 const prior=a.furia_divina_tipo;
 if(prior!=null&&String(prior).trim()!==""){if(prior===type)return {};throw Error("Il tipo di Furia Divina è una scelta permanente; usa Modifica dati solo per rettificare una scelta preesistente.");}
 return {furia_divina_tipo:type};
}
export function newZealotChoice(previous,next,type,refs=[]){
 if(hasDivineFury(previous,refs)||!hasDivineFury(next,refs))return {};
 if(!isDivineFuryType(type))throw Error("Scegli il danno permanente di Furia Divina: radioso o necrotico.");
 return {furia_divina_tipo:type};
}
export function zealotChoiceEntries(a,refs=[]){const type=divineFuryType(a);return hasDivineFury(a,refs)&&type?["Furia Divina: danni "+(type==="radioso"?"radiosi":"necrotici")]:[];}
export function divineFuryPlan(a,{outcome,channel="action",reactionOutside=false,targetCreature=true}={},entries=[],refs=[]){
 const c=zealotAt(a,refs),rage=classState(a).active.rage;
 if(!c||c.level<3||!rage||rage.edition==="2024"||classIncapacitated(a)||!["hit","critical"].includes(outcome)||channel==="reaction"&&reactionOutside||targetCreature!==true||entries.some(r=>r.divineFury))return null;
 return {type:divineFuryType(a),count:outcome==="critical"?2:1,bonus:Math.floor(c.level/2),sides:6};
}
export function resolveDivineFury(a,input,entries=[],refs=[]){
 const plan=divineFuryPlan(a,input,entries,refs),supplied=input.furyRolls!==undefined||input.furyChoice!==undefined;
 if(!plan){if(supplied)throw Error("Furia Divina si applica al primo colpo contro una creatura nel tuo turno mentre sei in ira.");return null;}
 const choice=plan.type||input.furyChoice,patch=chooseDivineFury(a,choice,refs);
 if(input.furyChoice&&input.furyChoice!==choice)throw Error("Furia Divina usa il tipo di danno già scelto.");
 const rolls=input.furyRolls;
 if(!Array.isArray(rolls)||rolls.length!==plan.count||rolls.some(n=>!/^\d+$/.test(String(n??""))||Number(n)<1||Number(n)>6))throw Error("Registra tutti i "+plan.count+"d6 di Furia Divina.");
 const numeric=rolls.map(Number);
 return {patch,row:{type:choice,rolls:numeric,bonus:plan.bonus,total:numeric.reduce((sum,n)=>sum+n,plan.bonus)}};
}
export function zealousPresenceInfo(a,refs=[]){
 const c=zealotAt(a,refs),f=classFeatures(a,refs).find(r=>r.id==="zealous-presence");
 if(!c||c.level<10||!f)return null;
 try{return {feature:f,available:featurePool(a,f).available,block:classIncapacitated(a)?"Personaggio incapacitato.":actionBlock(a,"bonus")};}catch(e){return {feature:f,available:0,block:e.message};}
}
export function activateZealousPresence(a,targets,refs=[]){
 const info=zealousPresenceInfo(a,refs);
 if(!info||!info.available||info.block)throw Error(info?.block||"Presenza Zelante non disponibile.");
 if(!Array.isArray(targets)||targets.length>10||targets.some(t=>!t||typeof t.name!=="string"||String(t.distance??"").trim()===""||t.hears!==true))throw Error("Scegli fino a 10 altre creature che ti sentono entro 18 m.");
 const actual=targets.map(t=>({name:t.name.trim(),distance:Number(t.distance),hears:true}));
 const self=new Set(["self","me","me stesso","me stessa","io",norm(a.nome),norm(a.name)].filter(Boolean));
 if(!validZealousTargets(actual)||actual.some(r=>self.has(norm(r.name))))throw Error("Indica altre creature distinte, udibili, entro 18 m.");
 const action=consumeTurnAction(a,"bonus"),pool=adjustClassPool(a,info.feature,1);
 return {...action,...pool,turno_gioco:{...action.turno_gioco,zealousPresence:actual}};
}
export function zealousPresenceTargets(a){return turnState(a).zealousPresence??[];}
