import {campaignFeatSetting} from "./campaignFeatSetting";
import {normalizeRuleName as norm} from "./transformationState";
import {gameRuleset,actionBlock,consumeTurnAction,turnState} from "./turnActions";
import {classFeatures,featurePool,adjustClassPool,classIncapacitated,gameClassContexts} from "./classFeatures";
import {mountState} from "./grappleMountFeats";
import {activeDrakeMount} from "./rangerCompanions";
import {movementRestriction} from "./classMovementSpeed";
import {changeVitals,gameVitals} from "./characterPlay";
const int=(v,min,max)=>/^-?\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
const dist=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const names=a=>Array.isArray(a.talenti)?a.talenti:typeof a.talenti==="string"?a.talenti.split(/[,;\n]/):[];
const key=v=>norm(typeof v==="string"?v:v?.nome??v?.name);
export const solamniaDefinitions={
 "solamnia-squire":{name:"Scudiero di Solamnia",english:"squire of solamnia",resource:"solamnia-precise",label:"Colpo Preciso"},
 "solamnia-crown":{name:"Cavaliere della Corona",english:"knight of the crown",stats:["for","des","cos"],resource:"solamnia-command",label:"Raduno di Comando"},
 "solamnia-rose":{name:"Cavaliere della Rosa",english:"knight of the rose",stats:["cos","sag","car"],resource:"solamnia-bolster",label:"Raduno Rinforzante"},
 "solamnia-sword":{name:"Cavaliere della Spada",english:"knight of the sword",stats:["int","sag","car"],resource:"solamnia-demoralize",label:"Colpo Demoralizzante"}
};
const background=a=>["cavaliere di solamnia","knight of solamnia"].includes(norm(a.background));
export function solamniaKnown(a,id,refs=[]){
 const p=solamniaDefinitions[id];return Boolean(p&&gameRuleset(a,refs)==="2014"&&campaignFeatSetting(a)==="dragonlance"&&solamniaEligible(a,id,a.livello,refs)&&(id==="solamnia-squire"&&background(a)||names(a).some(t=>[norm(p.name),p.english].includes(key(t)))));
}
export function solamniaEligible(a,id,targetTotal=a.livello,refs=[]){
 if(!solamniaDefinitions[id]||gameRuleset(a,refs)!=="2014"||campaignFeatSetting(a)!=="dragonlance")return false;
 if(id==="solamnia-squire")return background(a)||gameClassContexts(a,refs).some(c=>["fighter","paladin"].includes(c.id));
 return Number(targetTotal)>=4&&solamniaKnown(a,"solamnia-squire",refs);
}
export function solamniaState(a){
 const s=a.solamnia_gioco;
 if(s==null)return {version:1,preciseSelf:null,preciseReaction:null,swordSelf:null,swordReaction:null,last:null};
 if(s.version!==1||["preciseSelf","preciseReaction","swordSelf","swordReaction"].some(k=>s[k]!==null&&int(s[k],1,10000000)===null))throw Error("Registro Solamnia non riconosciuto.");
 return s;
}
export function solamniaResources(a,refs=[]){
 const n=int(a.livello,1,20);if(n===null)return [];
 return Object.entries(solamniaDefinitions).flatMap(([id,p])=>solamniaKnown(a,id,refs)?[{id:p.resource,label:p.label,level:id==="solamnia-squire"?1:4,total:2+Math.floor((n-1)/4),recovery:"lungo",mode:"attack-event"}]:[]);
}
export function solamniaInfo(a,id,refs=[]){
 if(!solamniaKnown(a,id,refs))return null;
 const p=solamniaDefinitions[id],pbf=int(a.livello,1,20),row=names(a).find(t=>[norm(p.name),p.english].includes(key(t))),ability=p.stats?.includes(row?.caratteristica)?row.caratteristica:null,score=int(a[ability],1,30);
 const f=classFeatures(a,refs).find(r=>r.id===p.resource);if(!f||pbf===null)return null;const pb=2+Math.floor((pbf-1)/4),modifier=score===null?null:Math.floor((score-10)/2);
 return {...p,id,feature:f,pool:featurePool(a,f),pb,ability,modifier,dc:modifier===null?null:8+pb+modifier,state:solamniaState(a)};
}
export function configureSolamniaAbility(a,id,ability,refs=[]){
 const p=solamniaInfo(a,id,refs),row=names(a).find(t=>[norm(p?.name),p?.english].includes(key(t)));
 if(!p||!row||p.ability||!p.stats?.includes(ability))throw Error("Scegli la caratteristica già aumentata da questo talento.");
 return {talenti:names(a).map(v=>v===row?{...(typeof v==="object"?v:{}),nome:typeof v==="string"?v:v.nome??v.name,automazione:id,caratteristica:ability}:v)};
}
export function squireMount(a,{name,size,mounted,remaining}={},refs=[]){
 if(!solamniaKnown(a,"solamnia-squire",refs)||classIncapacitated(a)||activeDrakeMount(a,refs)||typeof mounted!=="boolean"||!dist(remaining,1000)||Number(remaining)<1.5||!(movementRestriction(a,refs).factor>0))throw Error("Scudiero: movimento effettivo disponibile di 1,5 m e cavalcatura ordinaria.");
 const s=mountState(a);if(mounted&&(!text(name)||!["tiny","small","medium","large","huge","gargantuan"].includes(size)||s.mount)||!mounted&&!s.mount)throw Error("Indica la cavalcatura effettiva non ancora montata o da cui scendi.");
 return {cavalcatura_talento_gioco:{...s,mount:mounted?{name:name.trim(),size}:null,last:{kind:"solamnia-mount",mounted,cost:1.5,remaining:Math.round((Number(remaining)-1.5)*100)/100}},solamnia_gioco:{...solamniaState(a),last:{kind:"mount",mounted,cost:1.5,remaining:Math.round((Number(remaining)-1.5)*100)/100}}};
}
export function preciseStrikeAvailable(a,{weapon,creature=true,outside=false}={},refs=[]){
 if(!weapon||creature!==true||classIncapacitated(a))return null;
 const p=solamniaInfo(a,"solamnia-squire",refs),round=turnState(a).round;
 return p?.pool.available&&p.state[outside?"preciseReaction":"preciseSelf"]!==round?{...p,round}:null;
}
export function preciseStrikeUse(a,working,{weapon,creature=true,outside=false,outcome,rolls}={},refs=[]){
 if(!rolls)return null;
 const p=preciseStrikeAvailable(a,{weapon,creature,outside},refs),count=outcome==="miss"?0:outcome==="critical"?2:1;
 if(!p||!["miss","hit","critical"].includes(outcome)||!Array.isArray(rolls)||rolls.length!==count||rolls.some(v=>int(v,1,8)===null))throw Error("Colpo Preciso: attacco effettivo con arma contro creatura e d8 aggiuntivi solo al colpo.");
 const event={kind:"precise",outcome,damage:rolls.reduce((n,r)=>n+Number(r),0),rolls:rolls.map(Number),round:p.round,spent:count>0};
 return {event,patch:{...(count?adjustClassPool(working,p.feature,1):{}),solamnia_gioco:{...solamniaState(working),[outside?"preciseReaction":"preciseSelf"]:p.round,last:event}}};
}
export function swordStrikeAvailable(a,{weapon,creature=true,outside=false,outcome}={},refs=[]){
 if(!weapon||creature!==true||!["hit","critical"].includes(outcome)||classIncapacitated(a))return null;
 const p=solamniaInfo(a,"solamnia-sword",refs),round=turnState(a).round;
 return p?.pool.available&&p.dc!==null&&p.state[outside?"swordReaction":"swordSelf"]!==round?{...p,round}:null;
}
export function swordStrikeUse(a,working,{weapon,creature=true,outside=false,outcome,input}={},refs=[]){
 if(!input)return null;
 const p=swordStrikeAvailable(a,{weapon,creature,outside,outcome},refs),save=int(input.saveTotal,-20,99);
 if(!p||!text(input.target)||save===null)throw Error("Colpo Demoralizzante: colpo effettivo con arma contro creatura, TS Saggezza.");
 const success=save>=p.dc,event={kind:"sword",target:input.target.trim(),dc:p.dc,save,success,frightenedUntil:success?null:p.round+1,disadvantageNextAttack:success,disadvantageExpires:success?"target-next-turn-end":null,round:p.round};
 return {event,patch:{...adjustClassPool(working,p.feature,1),solamnia_gioco:{...solamniaState(working),[outside?"swordReaction":"swordSelf"]:p.round,last:event}}};
}
function ready(a,id,refs=[]){const p=solamniaInfo(a,id,refs);if(!p?.pool.available||classIncapacitated(a)||actionBlock(a,"bonus"))throw Error("Talento di Solamnia: azione bonus e utilizzo disponibili.");return p;}
function spend(a,p){const t=consumeTurnAction(a,"bonus");return {...t,...adjustClassPool({...a,...t},p.feature,1)};}
export function crownRally(a,{target,distance,sees,hears,reacts,outcome,rolls}={},refs=[]){
 const p=ready(a,"solamnia-crown",refs),count=outcome==="miss"?0:outcome==="critical"?2:1;
 if(!text(target)||!dist(distance,9)||typeof sees!=="boolean"||typeof hears!=="boolean"||!sees&&!hears||reacts!==true||!["miss","hit","critical"].includes(outcome)||!Array.isArray(rolls)||rolls.length!==count||rolls.some(v=>int(v,1,8)===null))throw Error("Raduno di Comando: alleato entro 9 m, vede o sente, reazione e attacco effettivo con arma.");
 return {...spend(a,p),solamnia_gioco:{...p.state,last:{kind:"crown",target:target.trim(),outcome,damage:rolls.reduce((n,r)=>n+Number(r),0),reactionSpent:true}}};
}
export function roseRally(a,{target,self,distance,visible,sees,hears,roll,keepExisting}={},refs=[]){
 const p=ready(a,"solamnia-rose",refs),die=int(roll,1,8);
 if(p.modifier===null||typeof self!=="boolean"||!self&&(!text(target)||!dist(distance,9)||visible!==true||typeof sees!=="boolean"||typeof hears!=="boolean"||!sees&&!hears)||die===null)throw Error("Raduno Rinforzante: te stesso o creatura visibile entro 9 m che vede o sente, d8 effettivo.");
 const amount=Math.max(0,die+p.pb+p.modifier),hp=gameVitals(a),apply=self&&amount>0&&(hp.temporary===0||keepExisting===false||keepExisting!==true&&amount>hp.temporary);
 const cost=spend(a,p);
 return {...cost,...(apply?changeVitals({...a,...cost},"temporary",amount):{}),solamnia_gioco:{...p.state,last:{kind:"rose",target:self?"Me stesso":target.trim(),temporary:amount,self,applied:apply}}};
}
export function restSolamnia(a){return a.solamnia_gioco==null?{}:{solamnia_gioco:{...solamniaState(a),preciseSelf:null,preciseReaction:null,swordSelf:null,swordReaction:null}};}
