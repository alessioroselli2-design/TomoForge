import {activePolymorph} from "./shapechanger";
import {gameClassContexts,classIncapacitated} from "./classFeatures";
import {actionBlock,consumeTurnAction} from "./turnActions";
import {normalizeRuleName as norm} from "./transformationState";
export const interventionCleric=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="cleric"&&c.edition==="2014"&&c.level>=10)??null;
export const interventionResource=r=>["intervento divino","divine intervention"].includes(norm(r?.name??r?.nome))||r?.id==="tf:divine-intervention";
const oldUsed=a=>Array.isArray(a.risorse_gioco)&&a.risorse_gioco.some(r=>interventionResource(r)&&Number(r.usati)>0);
const validText=(v,max)=>typeof v==="string"&&v.trim().length>0&&v.length<=max;
const number=(v,min,max)=>/^\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const statePatch=s=>({intervento_divino_gioco:s});
export function interventionState(a={}){
 const row=a.intervento_divino_gioco;
 if(row==null)return null;
 const last=row.last;
 if(row.version!==1||!["ready","long","days"].includes(row.cooldown)||!Number.isInteger(row.days)||row.days<0||row.days>7||(row.cooldown==="days")!==(row.days>0)||!last||typeof last.success!=="boolean"||!validText(last.request,300)||!(last.effect===""||validText(last.effect,300))||last.legacy!==undefined&&last.legacy!==true||last.legacy!==true&&(!Number.isInteger(last.level)||last.level<10||last.level>20||last.level===20&&(last.roll!==null||!last.success)||last.level<20&&(!Number.isInteger(last.roll)||last.roll<1||last.roll>100||last.success!==(last.roll<=last.level)))||row.cooldown==="long"&&last.success||row.cooldown==="days"&&!last.success)throw Error("Registro Intervento Divino non riconosciuto.");
 return row;
}
export function interventionInfo(a,refs=[]){
 const c=interventionCleric(a,refs);if(!c)return null;
 const row=interventionState(a),legacy=Boolean(!row&&oldUsed(a));
 let block=legacy?"Un utilizzo precedente è registrato manualmente: recupera il suo esito effettivo.":row?.cooldown==="long"?"Occorre completare un riposo lungo.":row?.cooldown==="days"?"Attendi i giorni effettivi rimanenti.":classIncapacitated(a)||activePolymorph(a)?"Personaggio incapacitato o in Metamorfosi.":actionBlock(a,"action");
 return {level:c.level,automatic:c.level===20,days:row?.days??0,cooldown:row?.cooldown??"ready",last:row?.last??null,legacy,block:block||""};
}
export function invokeDivineIntervention(a,{request,roll}={},refs=[]){
 const info=interventionInfo(a,refs),description=String(request??"").trim();
 if(!info||info.block)throw Error(info?.block||"Intervento Divino richiede 10 livelli da Chierico.");
 if(!validText(description,300))throw Error("Descrivi l’aiuto effettivamente richiesto alla divinità.");
 const die=info.automatic?null:number(roll,1,100);
 if(!info.automatic&&!die||info.automatic&&String(roll??"").trim()!=="")throw Error(info.automatic?"Al 20° livello da Chierico non occorre tirare.":"Registra il d100 effettivo (1–100).");
 const success=info.automatic||die<=info.level;
 const last={request:description,level:info.level,roll:die,success,effect:""};
 return {last,patch:{...consumeTurnAction(a,"action"),...statePatch({version:1,cooldown:success?"days":"long",days:success?7:0,last})}};
}
export function recordInterventionEffect(a,effect,refs=[]){
 const info=interventionInfo(a,refs),state=interventionState(a),description=String(effect??"").trim();
 if(!info||!state?.last.success||!validText(description,300))throw Error("Registra solo l’aiuto effettivamente deciso dal Master dopo un successo.");
 return statePatch({...state,last:{...state.last,effect:description}});
}
// Seven actual in-world days, not real-world clock time or seven rests.
export function elapseInterventionDays(a,days,refs=[]){
 const info=interventionInfo(a,refs),state=interventionState(a),n=number(days,1,36500);
 if(!info||state?.cooldown!=="days"||!n)throw Error("Registra i giorni di gioco effettivamente trascorsi.");
 const remaining=Math.max(0,state.days-n);
 return statePatch({...state,days:remaining,cooldown:remaining?"days":"ready"});
}
export function restDivineIntervention(a,rest){
 const state=interventionState(a);
 return rest==="lungo"&&state?.cooldown==="long"?statePatch({...state,cooldown:"ready"}):{};
}
export function reconcileIntervention(a,{outcome,daysElapsed,restCompleted=false}={},refs=[]){
 const info=interventionInfo(a,refs);
 if(!info?.legacy||!["success","failure"].includes(outcome))throw Error("Nessun utilizzo precedente da recuperare.");
 const success=outcome==="success",elapsed=success?number(daysElapsed,0,36500):0;
 if(elapsed===null||typeof restCompleted!=="boolean"||success&&restCompleted)throw Error("Indica il tempo realmente trascorso dall’utilizzo precedente.");
 const days=success?Math.max(0,7-elapsed):0;
 return statePatch({version:1,cooldown:success?days?"days":"ready":restCompleted?"ready":"long",days,last:{request:"Intervento registrato in precedenza",success,effect:"",legacy:true}});
}
