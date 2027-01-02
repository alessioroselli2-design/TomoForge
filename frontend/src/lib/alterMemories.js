import {enchanter} from "./enchantmentRules";
import {classSpellcasting,classIncapacitated} from "./classFeatures";
import {reviewedSpellCandidates,verifiedSpellMechanics} from "./verifiedSpellMechanics";
import {normalizeRuleName as norm} from "./transformationState";
import {actionBlock,consumeTurnAction} from "./turnActions";
const names={
 "amicizia con gli animali":1,"animal friendship":1,
 "charme su persone":1,"charm person":1,
 "charme sui mostri":4,"charm monster":4,
 "corona di follia":2,"crown of madness":2,
 "dominare bestie":4,"dominate beast":4,
 "dominare persone":5,"dominate person":5,
 "dominare mostri":8,"dominate monster":8,
 "modificare memoria":5,"modify memory":5,
 "costrizione":5,"geas":5
};
const validName=v=>typeof v==="string"&&v.trim()&&v.length<=100;
const int=(v,min,max)=>/^[+-]?\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const levelOf=c=>{const m=String(c?.attributes?.livello??"").trim().toLowerCase().match(/^([1-9])(?:\s*°)?(?:\s*livello)?$/);return m?Number(m[1]):null;};
const maxClock=5256000;
function charmSpell(card,catalog){
 const mechanics=verifiedSpellMechanics(card,catalog),name=norm(card?.name);
 if(!Object.hasOwn(names,name)||levelOf(mechanics)!==names[name]||!reviewedSpellCandidates(card,catalog).length||!["ammaliamento","enchantment"].includes(norm(mechanics.attributes?.scuola)))return null;
 return {name,level:names[name],mechanics};
}
// Verified upcast durations; no inference from editable card descriptions.
export function charmDurationOverride(card,slotLevel,catalog,rules){
 const profile=charmSpell(card,catalog);
 if(!profile||!Number.isInteger(slotLevel)||slotLevel<=profile.level||slotLevel>9||rules?.mode!=="rounds")return rules;
 const name=profile.name;
 let rounds=null;
 if(["dominare bestie","dominate beast"].includes(name))rounds=slotLevel===5?100:slotLevel===6?600:4800;
 if(["dominare persone","dominate person"].includes(name))rounds=slotLevel===6?100:slotLevel===7?600:4800;
 if(["dominare mostri","dominate monster"].includes(name)&&slotLevel===9)rounds=4800;
 if(["costrizione","geas"].includes(name)){
  if(slotLevel===9)return {...rules,mode:"manual",rounds:null,duration:"Fino a termine per magia appropriata"};
  if(slotLevel>=7)rounds=maxClock;
 }
 if(rounds===null)return rules;
 const label=rounds===100?"10 minuti":rounds===600?"1 ora":rounds===4800?"8 ore":"1 anno";
 return {...rules,rounds,duration:(rules.concentration?"Concentrazione, fino a ":"")+label+" · livello "+slotLevel};
}
export function memoryPlan(a,card,slotLevel,rules,options={}){
 const c=enchanter(a,options.sourceRefs),profile=charmSpell(card,options.catalog),dc=classSpellcasting(a,options.sourceRefs).find(c=>c.id==="wizard")?.dc;
 if(!c||c.level<14||!profile||!Number.isInteger(slotLevel)||slotLevel<profile.level||slotLevel>9||!["rounds","manual"].includes(rules?.mode)||!Number.isInteger(dc))return null;
 return {dc,name:card.name,rounds:rules.mode==="rounds"?rules.rounds:null};
}
export function memoryProvenance(a,card,slotLevel,rules,options={},split=null){
 const input=options.memoryCharm;if(!input)return null;
 const plan=memoryPlan(a,card,slotLevel,rules,options),target=String(input.target??"").trim();
 if(!plan||!validName(target)||input.charmed!==true||split&&!split.state.targets.some(t=>norm(t.name)===norm(target)&&t.outcome==="failure"))throw Error("Alterare Ricordi richiede una creatura realmente affascinata dal lancio verificato; se condiviso, il bersaglio deve aver fallito il TS.");
 return {version:1,target,dc:plan.dc,originalRounds:plan.rounds,elapsed:0,used:false,ended:false,last:null};
}
export function validMemoryEffect(row){
 const r=row?.alter_memory;
 return row?.kind==="spell"&&Object.hasOwn(names,norm(row.name))&&r?.version===1&&validName(r.target)&&Number.isInteger(r.dc)&&r.dc>=1&&r.dc<=40&&(r.originalRounds===null||Number.isInteger(r.originalRounds)&&r.originalRounds>=1&&r.originalRounds<=maxClock)&&Number.isInteger(r.elapsed)&&r.elapsed>=0&&r.elapsed<=maxClock&&typeof r.used==="boolean"&&typeof r.ended==="boolean"&&(r.originalRounds===null?row.mode==="manual"&&row.remaining_rounds===null:row.mode==="rounds"&&r.elapsed<=r.originalRounds&&Number.isInteger(row.remaining_rounds)&&row.remaining_rounds>=1&&row.remaining_rounds<=r.originalRounds)&&(r.used?validMemoryResult(r.last)&&r.last.target===r.target&&r.last.spell===row.name&&r.last.requested<=r.elapsed:r.last===null);
}
function validMemoryResult(r){return Boolean(r&&validName(r.target)&&validName(r.spell)&&Number.isInteger(r.dc)&&r.dc>=1&&r.dc<=40&&Number.isInteger(r.requested)&&r.requested>=1&&r.requested<=6600&&typeof r.success==="boolean"&&(r.total===null||Number.isInteger(r.total)&&r.total>=-30&&r.total<=80)&&r.forgotten===(r.success?0:r.requested));}
export function elapseMemoryClock(row,rounds){
 if(!row.alter_memory)return row;
 if(!validMemoryEffect(row))throw Error("Registro Alterare Ricordi non riconosciuto.");
 return {...row,alter_memory:{...row.alter_memory,elapsed:Math.min(row.alter_memory.originalRounds??maxClock,row.alter_memory.elapsed+rounds)}};
}
export function restMemoryEffects(rows,rounds){
 if(!Array.isArray(rows)||!rows.some(r=>r.alter_memory))return null;
 return rows.flatMap(r=>!r.alter_memory?[r]:r.mode==="rounds"&&r.remaining_rounds<=rounds?[]:[elapseMemoryClock(r.mode==="rounds"?{...r,remaining_rounds:r.remaining_rounds-rounds}:r,rounds)]);
}
export function memoryActionPlan(a,row,refs=[]){
 if(!(enchanter(a,refs)?.level>=14)||!validMemoryEffect(row)||row.alter_memory.used||row.alter_memory.ended)return null;
 const cha=int(a.car,1,30);
 if(cha===null)return null;
 const max=Math.min(Math.max(1,1+Math.floor((cha-10)/2))*600,row.alter_memory.originalRounds??maxClock,row.alter_memory.elapsed);
 return {max,dc:classSpellcasting(a,refs).find(c=>c.id==="wizard")?.dc,block:classIncapacitated(a)?"Personaggio incapacitato.":actionBlock(a,"action")};
}
export function alterMemories(a,id,input={},refs=[]){
 const rows=a.effetti_attivi??[],row=rows.find(r=>r.id===id),plan=memoryActionPlan(a,row,refs);
 if(!plan||plan.block||!Number.isInteger(plan.dc))throw Error(plan?.block||"Alterare Ricordi non è più disponibile per questo lancio.");
 const requested=int(input.rounds,1,plan.max);
 if(requested===null||input.stillCharmed!==true)throw Error("Scegli un intervallo realmente trascorso e non superiore al limite, prima che l’affascinamento termini.");
 const mode=input.mode??"normal",reported=input.reported??"",raw=String(input.roll??"").trim();
 if(!["normal","advantage","disadvantage"].includes(mode)||reported&&!["success","failure"].includes(reported))throw Error("Esito TS Intelligenza non valido.");
 let total=null,success;
 if(!raw){if(!reported)throw Error("Indica il TS effettivo comunicato dal Master, o tira i dadi.");success=reported==="success";}
 else{const roll=int(input.roll,1,20),second=int(input.second,1,20),modifier=int(input.modifier,-30,60);if(roll===null||mode!=="normal"&&second===null||modifier===null)throw Error("Registra i d20 e il modificatore totale di Intelligenza.");total=(mode==="advantage"?Math.max(roll,second):mode==="disadvantage"?Math.min(roll,second):roll)+modifier;success=total>=plan.dc;if(reported&&reported!==(success?"success":"failure"))throw Error("Esito e totale non coincidono.");}
 const result={target:row.alter_memory.target,spell:row.name,dc:plan.dc,requested,success,total,forgotten:success?0:requested};
 return {...result,patch:{...consumeTurnAction(a,"action"),effetti_attivi:rows.map(r=>r===row?{...r,alter_memory:{...r.alter_memory,used:true,last:result}}:r),alter_ricordi_gioco:{version:1,...result}}};
}
export function endMemoryTarget(a,id){
 const rows=a.effetti_attivi??[],row=rows.find(r=>r.id===id);
 if(!validMemoryEffect(row)||row.alter_memory.ended)throw Error("Nessuna creatura ancora affascinata per Alterare Ricordi.");
 return {effetti_attivi:rows.map(r=>r===row?{...r,alter_memory:{...r.alter_memory,ended:true}}:r)};
}
export function lastMemoryResult(a){
 const r=a.alter_ricordi_gioco;
 return r?.version===1&&validMemoryResult(r)?r:null;
}
