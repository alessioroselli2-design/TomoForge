import {gameClassContexts,classIncapacitated} from "./classFeatures";
import {turnState,actionBlock,consumeTurnAction} from "./turnActions";
import {normalizeRuleName as norm} from "./transformationState";
import {activePolymorph} from "./shapechanger";
import {resolveCheck} from "./checkRules";
import {linguistLanguageOptions} from "./abilityAdvance";
import {battleCombatActive} from "./battleMaster";
export const mastermind=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="rogue"&&c.edition==="2014"&&c.level>=3&&["pianificatore","maestro degli intrighi","mastermind"].includes(c.sub))??null;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
const int=(v,min,max)=>/^-?\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const meters=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const able=a=>!classIncapacitated(a)&&!activePolymorph(a);
const list=v=>Array.isArray(v)?v:typeof v==="string"?v.split(/[,;\n]/).filter(Boolean):[];
const names=v=>list(v).map(x=>typeof x==="string"?x:x?.nome??x?.name).filter(Boolean);
const games=[
 {id:"dice",label:"Set di Dadi",aliases:["set di dadi","set da dadi","dadi","dice set"]},
 {id:"cards",label:"Carte da Gioco",aliases:["carte da gioco","mazzo di carte","mazzo di carte da gioco","set di carte da gioco","playing card set"]},
 {id:"dragonchess",label:"Scacchi del Drago",aliases:["scacchi del drago","scacchi dei draghi","dragonchess set","set di scacchi del drago"]},
 {id:"three-dragon",label:"Gioco dei Tre Draghi",aliases:["gioco dei tre draghi","set dei tre draghi","three dragon ante set","three-dragon ante set","tre draghi"]},
];
export function mastermindState(a){
 const s=a.pianificatore_gioco;if(s==null)return {version:1,training:null};
 if(s.version!==1||s.training!==null&&(!games.some(g=>g.id===s.training.game)||!text(s.training.tool)||!Array.isArray(s.training.languages)||s.training.languages.length!==2||new Set(s.training.languages.map(norm)).size!==2||s.training.languages.some(v=>!text(v))))throw Error("Registro Pianificatore non riconosciuto.");return s;
}
export function mastermindGamingOptions(a,catalog,refs=[]){
 if(!mastermind(a,refs))return [];const learned=names(a.strumenti).map(norm);
 return games.filter(g=>!g.aliases.some(n=>learned.includes(n))).map(g=>{const row=catalog?.edition==="2014"?catalog.tools?.find(r=>r.source?.edition==="2014"&&g.aliases.includes(norm(r.key??r.name))):null;return {...g,label:row?.name??g.label};});
}
export function mastermindTrainingTools(a,refs=[]){if(!mastermind(a,refs))return [];const training=mastermindState(a).training;return ["Trucchi per il Camuffamento","Arnesi da Falsario",...(training?[training.tool]:[])];}
export function chooseMastermindTraining(a,{game,languages}={},catalog,refs=[]){
 const s=mastermindState(a),tool=mastermindGamingOptions(a,catalog,refs).find(g=>g.id===game),options=linguistLanguageOptions(a);
 if(!mastermind(a,refs)||s.training||!tool||!Array.isArray(languages)||languages.length!==2||new Set(languages).size!==2||languages.some(l=>!options.includes(l)))throw Error("Maestro di Intrighi: un set da gioco e due nuove lingue distinte.");
 return {linguaggi:[...list(a.linguaggi),...languages],pianificatore_gioco:{...s,training:{game,tool:tool.label,languages}}};
}
export function mastermindMimic(a,{target,language,seconds,heard}={},refs=[]){
 if(!mastermind(a,refs)||!able(a)||!text(target)||!text(language)||!names(a.linguaggi).some(x=>norm(x)===norm(language))||int(seconds,60,86400)===null||heard!==true)throw Error("Maestro di Intrighi: ascolta realmente una creatura per almeno un minuto e conosci la lingua imitata.");
 return {pianificatore_gioco:{...mastermindState(a),lastMimic:{target:target.trim(),language:language.trim(),seconds:Number(seconds)}}};
}
export function mastermindHelp(a,{kind,ally,target,distance,seenOrHeard,canHelp,action="bonus"}={},refs=[]){
 if(!mastermind(a,refs)||!able(a)||!text(ally)||!["attack","check"].includes(kind)||!["action","bonus"].includes(action)||actionBlock(a,action))throw Error("Maestro di Tattiche: azione Aiuto o azione bonus, alleato effettivo.");
 if(kind==="attack"&&(!text(target)||norm(target)===norm(ally)||!meters(distance,9)||Number(distance)>1.5&&seenOrHeard!==true)||kind==="check"&&canHelp!==true)throw Error("Aiuto: bersaglio dell’attacco entro 9 m che ti vede o sente oltre 1,5 m, oppure aiuto effettivo nella prova.");
 const row={kind,ally:ally.trim(),...(kind==="attack"?{target:target.trim(),distance:Number(distance)}:{}),advantage:true,round:turnState(a).round};
 return {...consumeTurnAction(a,action),pianificatore_gioco:{...mastermindState(a),lastHelp:row}};
}
export const manipulatorTraits=[["int","Intelligenza"],["sag","Saggezza"],["car","Carisma"],["levels","Livelli di classe"]];
export function insightfulManipulator(a,{target,seconds,observed,first,second,firstResult,secondResult}={},refs=[]){
 const c=mastermind(a,refs),valid=new Set(manipulatorTraits.map(r=>r[0])),results=["higher","equal","lower"];
 if(!(c?.level>=9)||!able(a)||battleCombatActive(a)||!text(target)||int(seconds,60,86400)===null||observed!==true||!valid.has(first)||!valid.has(second)||first===second||!results.includes(firstResult)||!results.includes(secondResult))throw Error("Manipolatore Intuitivo: un minuto di interazione/osservazione fuori combattimento e due confronti riferiti dal DM.");
 return {pianificatore_gioco:{...mastermindState(a),lastManipulator:{target:target.trim(),comparisons:[{trait:first,result:firstResult},{trait:second,result:secondResult}]}}};
}
export function misdirectionAvailable(a,refs=[]){return Boolean(mastermind(a,refs)?.level>=13&&able(a)&&!actionBlock(a,"reaction"));}
export function mastermindMisdirection(a,{target,distance,grantingCover,targeted}={},refs=[]){
 if(!misdirectionAvailable(a,refs)||!text(target)||!meters(distance,1.5)||grantingCover!==true||targeted!==true)throw Error("Fuorviare: reazione quando sei bersaglio di un attacco e un’altra creatura entro 1,5 m ti concede copertura proprio da quell’attacco.");
 return {...consumeTurnAction(a,"reaction"),pianificatore_gioco:{...mastermindState(a),lastMisdirection:{target:target.trim(),round:turnState(a).round}}};
}
export function soulOfDeceit(a,{kind,target,opposingInsight,roll,second="",externalMode="normal",allowRead=false,appearTruthful=false}={},refs=[],dynamic){
 if(!(mastermind(a,refs)?.level>=17)||activePolymorph(a)||!["mind","false-thoughts","truth","compulsion"].includes(kind))throw Error("Anima Ingannevole non disponibile.");
 let result,patch={};
 if(kind==="false-thoughts"){
  const dc=int(opposingInsight,-30,99);if(!able(a)||!text(target)||dc===null)throw Error("Pensieri falsi: Indica lettore della mente e prova reale contrapposta di Intuizione.");
  const check=resolveCheck(a,{kind:"skill",skill:"Inganno",roll,second,externalMode},refs,dynamic);patch=check.patch;result={kind,target:target.trim(),total:check.total,opposing:dc,success:check.total>dc};
 }else if(kind==="mind")result={kind,readingAllowed:allowRead===true};
 else if(kind==="truth")result={kind,appearsTruthful:appearTruthful===true};
 else result={kind,compelled:false};
 return {...patch,pianificatore_gioco:{...mastermindState(a),lastSoul:result}};
}
