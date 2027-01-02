import {classSpellcasting} from "./classFeatures";
import {familiarInvestmentActive} from "./pactFamiliarInvestment";
import {normalizeRuleName as norm} from "./transformationState";
// Owner 2014 PHB pp.309–310; Quasit Scare and Sprite Heart Sight are
// independent creature actions, not attacks or the Warlock's action.
// X/Day monster usage is regained on the monster's long rest.
const text=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
const int=(v,min,max)=>/^-?\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const dist=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
export function familiarSpecialStateValid(f){
 return f&&
  (f.specialActionRound==null||Number.isInteger(f.specialActionRound)&&f.specialActionRound>=1&&f.specialActionRound<=999999)&&
  (f.scareUsed===undefined||typeof f.scareUsed==="boolean")&&
  (f.scareSourceId==null||Number.isInteger(f.scareSourceId)&&f.scareSourceId>=1&&f.scareSourceId<=999999);
}
export function familiarScareRecordValid(e,serial){
 return e&&Number.isInteger(e.id)&&e.id>=1&&e.id<=serial&&text(e.sourceName)&&text(e.target)&&Number.isInteger(e.dc)&&e.dc>=1&&e.dc<=99&&Number.isInteger(e.remaining)&&e.remaining>=1&&e.remaining<=10&&(e.lastSaveRound==null||Number.isInteger(e.lastSaveRound)&&e.lastSaveRound>=1&&e.lastSaveRound<=999999);
}
export function familiarSpecialInfo(a,f,round,refs=[]){
 if(!f||!familiarSpecialStateValid(f))return null;
 const form=norm(f.form),kind=form==="quasit"?"scare":form==="spiritello"?"heart":null,dc=familiarInvestmentActive(a,refs)?classSpellcasting(a,refs).find(c=>c.id==="warlock")?.dc??null:10;
 if(!kind)return null;
 return {kind,dc,ready:f.lastTurnRound===round&&f.specialActionRound!==round&&f.attackActionRound!==round&&!f.pendingAttack&&(kind!=="scare"||!f.scareUsed)&&dc!==null};
}
function actualSave(input,dc,forcedDisadvantage=false){
 const mode=input.saveMode??"normal",first=int(input.first,1,20),second=int(input.second,1,20),mod=int(input.mod,-30,30);
 if(!["normal","advantage","disadvantage"].includes(mode)||first===null||mod===null)throw Error("Registra i d20 e il modificatore effettivo del tiro salvezza.");
 const adv=mode==="advantage",dis=mode==="disadvantage"||forcedDisadvantage,actual=adv===dis?"normal":adv?"advantage":"disadvantage";
 if(actual!=="normal"&&second===null)throw Error("Registra entrambi i d20 effettivi del tiro salvezza.");
 const natural=actual==="advantage"?Math.max(first,second):actual==="disadvantage"?Math.min(first,second):first,total=natural+mod;
 return {dc,natural,total,mode:actual,success:total>=dc};
}
export function resolveFamiliarSpecial(a,f,round,input={},refs=[]){
 const p=familiarSpecialInfo(a,f,round,refs);
 if(!p?.ready||!text(input.target))throw Error("Registra il turno effettivo e l’azione ancora libera del famiglio.");
 const target=input.target.trim();
 if(p.kind==="scare"){
  if(!dist(input.distance,6)||typeof (input.frightenedImmune??false)!=="boolean")throw Error("Spaventare: creatura effettiva entro 6 m.");
  const save=actualSave(input,p.dc),frightened=!save.success&&!input.frightenedImmune;
  return {familiar:{...f,specialActionRound:round,scareUsed:true},effect:frightened?{target,dc:p.dc,remaining:10,lastSaveRound:null}:null,result:{kind:"scare",target,...save,frightened,duration:frightened?10:0}};
 }
 if(!dist(input.distance,1.5)||input.touch!==true||!["other","celestial","fiend","undead"].includes(input.targetType))throw Error("Vista del Cuore: creatura effettivamente toccata entro 1,5 m e tipo reale.");
 const auto=input.targetType!=="other",save=auto?{dc:p.dc,natural:null,total:null,mode:"automatic",success:false}:actualSave(input,p.dc);
 return {familiar:{...f,specialActionRound:round},result:{kind:"heart",target,...save,emotionKnown:true,alignmentKnown:!save.success,automaticFailure:auto}};
}
export function resolveFamiliarScareSave(e,round,input={},sourcePresent=false){
 if(!e||!text(input.target)||norm(input.target)!==norm(e.target)||e.lastSaveRound===round||typeof input.lineOfSight!=="boolean"||input.lineOfSight&&!sourcePresent)throw Error("Spaventare: registra una volta il tiro alla fine del turno effettivo della creatura impaurita; il Quasit deve essere presente per la linea di vista.");
 const save=actualSave(input,e.dc,input.lineOfSight),remaining=save.success?0:e.remaining;
 return {effect:save.success?null:{...e,lastSaveRound:round},result:{kind:"scare-save",target:e.target,...save,frightened:!save.success,duration:remaining}};
}
