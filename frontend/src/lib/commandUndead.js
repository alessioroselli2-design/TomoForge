import {necromancer} from "./necromancyRules";
import {classSpellcasting,classIncapacitated} from "./classFeatures";
import {actionBlock,consumeTurnAction,turnState} from "./turnActions";
import {normalizeRuleName as norm} from "./transformationState";
const validName=v=>typeof v==="string"&&v.trim()&&v.length<=100;
const int=(v,min,max)=>/^[+-]?\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
export function commandUndeadState(a={}){
 const row=a.comando_non_morti_gioco;
 if(row==null)return {version:1,immune:[],active:null,last:null};
 const validTarget=r=>r&&validName(r.name)&&Number.isInteger(r.intelligence)&&r.intelligence>=1&&r.intelligence<=30&&Number.isInteger(r.dc)&&r.dc>=1&&r.dc<=40;
 if(row.version!==1||!Array.isArray(row.immune)||row.immune.length>100||row.immune.some(v=>!validName(v))||new Set(row.immune.map(norm)).size!==row.immune.length||row.active!==null&&(!validTarget(row.active)||!Number.isInteger(row.active.hours)||row.active.hours<0||row.active.hours>100000||row.immune.some(t=>norm(t)===norm(row.active.name)))||row.last!==null&&(!validTarget(row.last)||typeof row.last.success!=="boolean"||!(row.last.total===null||Number.isInteger(row.last.total)&&row.last.total>=-20&&row.last.total<=60)))throw Error("Registro Comandare Non Morti non riconosciuto.");
 return row;
}
export function commandUndeadInfo(a,refs=[],dynamic){
 if(!(necromancer(a,refs)?.level>=14))return null;
 const caster=classSpellcasting(a,refs,dynamic).find(c=>c.id==="wizard"),dc=caster?.dc==null?null:caster.dc-caster.itemBonus;
 return {dc,state:commandUndeadState(a),block:classIncapacitated(a)?"Personaggio incapacitato.":actionBlock(a,"action")||""};
}
export function commandSaveMode(intelligence,external="normal"){
 if(!["normal","advantage","disadvantage"].includes(external))throw Error("Circostanze non valide.");
 const advantage=Number(intelligence)>=8||external==="advantage",disadvantage=external==="disadvantage";
 return advantage&&disadvantage?"normal":advantage?"advantage":disadvantage?"disadvantage":"normal";
}
function actualSave(target,input){
 const mode=commandSaveMode(target.intelligence,input.externalMode),raw=String(input.roll??"").trim(),reported=input.outcome??"";
 if(reported&&!["success","failure"].includes(reported))throw Error("Esito TS non valido.");
 if(!raw){if(!reported)throw Error("Indica il TS effettivo comunicato dal Master, o i risultati dei d20.");return {...target,success:reported==="success",total:null,mode};}
 const first=int(input.roll,1,20),second=int(input.second,1,20),mod=int(input.modifier,-20,30);
 if(first===null||mod===null||mode!=="normal"&&second===null)throw Error("Registra i risultati effettivi dei d20 e il modificatore totale di Carisma della creatura.");
 const roll=mode==="advantage"?Math.max(first,second):mode==="disadvantage"?Math.min(first,second):first,total=roll+mod;
 if(reported==="failure"&&total>=target.dc)throw Error("Il totale raggiunge la CD.");
 return {...target,total,success:reported==="success"||total>=target.dc,mode,roll};
}
const patch=state=>({comando_non_morti_gioco:state});
function addImmune(state,name){
 if(state.immune.some(t=>norm(t)===norm(name)))return state.immune;
 if(state.immune.length>=100)throw Error("Registro dei non morti resistenti pieno.");
 return [...state.immune,name];
}
export function commandUndead(a,input={},refs=[],dynamic){
 const info=commandUndeadInfo(a,refs,dynamic),name=String(input.name??"").trim(),distance=Number(input.distance),intelligence=int(input.intelligence,1,30);
 if(!info||info.block||!Number.isInteger(info.dc))throw Error(info?.block||"Comandare Non Morti richiede 14 livelli da Mago Necromante e una CD valida.");
 if(!validName(name)||input.undead!==true||input.visible!==true||String(input.distance??"").trim()===""||!Number.isFinite(distance)||distance<0||distance>18||intelligence===null)throw Error("Indica il non morto reale, visibile entro 18 m, e la sua Intelligenza effettiva.");
 if(info.state.immune.some(t=>norm(t)===norm(name)))throw Error("Questo non morto ha già superato il tiro: non puoi tentare nuovamente.");
 const target={name,intelligence,dc:info.dc},result=actualSave(target,input),state=info.state;
 const next={...state,active:result.success?null:{...target,hours:0,round:turnState(a).round},immune:result.success?addImmune(state,name):state.immune,last:{...target,success:result.success,total:result.total}};
 return {...result,patch:{...consumeTurnAction(a,"action"),...patch(next)}};
}
export function repeatCommandSave(a,input={},refs=[]){
 const info=commandUndeadInfo(a,refs),state=info?.state,target=state?.active;
 if(!target||target.intelligence<12||int(input.elapsedHours,1,1)!==1)throw Error("Registra un TS effettivo al termine di ciascuna ora del controllo di un non morto intelligente.");
 const result=actualSave(target,input);
 const next={...state,active:result.success?null:{...target,hours:target.hours+1},immune:result.success?addImmune(state,target.name):state.immune,last:{name:target.name,intelligence:target.intelligence,dc:target.dc,success:result.success,total:result.total}};
 return {...result,patch:patch(next)};
}
export function endCommandUndead(a,refs=[]){
 const info=commandUndeadInfo(a,refs);if(!info?.state.active)throw Error("Nessun non morto sotto comando.");
 return patch({...info.state,active:null});
}
