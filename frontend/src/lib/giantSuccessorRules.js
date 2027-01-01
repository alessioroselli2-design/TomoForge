import {banePenalty} from "./baneSpellRules";
import {selfShrouded,endSelfShroud} from "./shroudSpellRules";
import {normalizeRuleName as norm} from "./transformationState";
import {giantStrikeChoice,endGiantCloud,giantCloudInvisible} from "./giantFeatRules";
import {gameRuleset,actionBlock,consumeTurnAction,turnState} from "./turnActions";
import {classFeatures,featurePool,adjustClassPool,classIncapacitated,classState} from "./classFeatures";
import {exhaustionAttackDisadvantage} from "./exhaustionRules";
const int=(v,min,max)=>/^-?\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
const dist=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const talentName=t=>norm(typeof t==="string"?t:t?.nome??t?.name);
const talents=a=>Array.isArray(a.talenti)?a.talenti:typeof a.talenti==="string"?a.talenti.split(/[,;\n]/):[];
// Owner Bigby Italian p17–19. No 2024 mechanics, no additional ASI.
export const giantSuccessors={
 "giant-fire":{kind:"fire",name:"Ardore dei Giganti del Fuoco",english:"ember of the fire giant",stats:["for","cos","sag"],resource:"giant-ember",label:"Innesco Ustionante",resistance:"fuoco"},
 "giant-stone":{kind:"stone",name:"Entusiasmo dei Giganti delle Pietre",english:"keenness of the stone giant",stats:["for","cos","sag"],resource:"giant-stone-throw",label:"Tiro di Pietra"},
 "giant-frost":{kind:"frost",name:"Furia dei Giganti del Gelo",english:"fury of the frost giant",stats:["for","cos","sag"],resource:"giant-frost-vendetta",label:"Vendetta Gelida",resistance:"freddo"},
 "giant-cloud":{kind:"cloud",name:"Scaltrezza dei Giganti delle Nuvole",english:"guile of the cloud giant",stats:["for","cos","car"],resource:"giant-cloud-escape",label:"Fuga tra le Nuvole"},
 "giant-storm":{kind:"storm",name:"Spirito dei Giganti delle Tempeste",english:"soul of the storm giant",stats:["for","sag","car"],resource:"giant-storm-aura",label:"Aura del Vortice"},
 "giant-hill":{kind:"hill",name:"Vigore dei Giganti delle Colline",english:"vigor of the hill giant",stats:["for","cos","sag"]}
};
export function giantSuccessorEligible(a,key,newTotal=a.livello,refs=[]){
 const p=giantSuccessors[key];
 return Boolean(p&&gameRuleset(a,refs)==="2014"&&Number(newTotal)>=4&&Number(newTotal)<=20&&giantStrikeChoice(a,refs)===p.kind);
}
function row(a,key,refs=[]){
 const p=giantSuccessors[key];return giantSuccessorEligible(a,key,a.livello,refs)?talents(a).find(t=>[norm(p.name),p.english].includes(talentName(t)))??null:null;
}
export function giantSuccessorKnown(a,key,refs=[]){return Boolean(row(a,key,refs));}
export function giantSuccessorAbility(a,key,refs=[]){
 const t=row(a,key,refs);return t&&typeof t==="object"&&giantSuccessors[key].stats.includes(t.caratteristica)?t.caratteristica:null;
}
export function configureGiantSuccessor(a,key,ability,refs=[]){
 const t=row(a,key,refs);if(!t||giantSuccessorAbility(a,key,refs)||!giantSuccessors[key].stats.includes(ability))throw Error("Scegli la caratteristica già aumentata da questo talento.");
 return {talenti:talents(a).map(v=>v===t?{...(typeof v==="object"?v:{}),nome:typeof v==="string"?v:v.nome??v.name,automazione:key,caratteristica:ability}:v)};
}
export function giantSuccessorState(a){
 const s=a.talenti_giganti_gioco;
 if(s==null)return {version:1,fireRound:null,stormUntil:null,stormTargets:[],mealUsed:false,last:null};
 if(s.version!==1||["fireRound","stormUntil"].some(k=>s[k]!==null&&int(s[k],1,10000000)===null)||!Array.isArray(s.stormTargets)||s.stormTargets.length>50||s.stormTargets.some(r=>!text(r.target)||int(r.until,1,10000000)===null||int(r.round,1,10000000)===null)||typeof s.mealUsed!=="boolean")throw Error("Registro talenti dei giganti non riconosciuto.");
 return s;
}
export function giantSuccessorResources(a,refs=[]){
 const n=int(a.livello,1,20);if(n===null)return [];
 return Object.entries(giantSuccessors).flatMap(([key,p])=>giantSuccessorKnown(a,key,refs)&&p.resource?[{id:p.resource,label:p.label,level:4,total:2+Math.floor((n-1)/4),recovery:"lungo",mode:"attack-event"}]:[]);
}
export function giantSuccessorInfo(a,key,refs=[]){
 const p=giantSuccessors[key],t=row(a,key,refs);if(!t)return null;
 const n=int(a.livello,1,20),ability=giantSuccessorAbility(a,key,refs),score=int(a[ability],1,30);
 if(n===null)return null;
 const pb=2+Math.floor((n-1)/4),f=p.resource?classFeatures(a,refs).find(r=>r.id===p.resource):null;
 return {...p,key,ability,pb,dc:score===null?null:8+pb+Math.floor((score-10)/2),attack:score===null?null:pb+Math.floor((score-10)/2),feature:f,pool:f?featurePool(a,f):null,state:giantSuccessorState(a)};
}
function available(a,key,action,refs=[]){
 const p=giantSuccessorInfo(a,key,refs);
 if(!p||classIncapacitated(a)||p.resource&&!p.pool?.available||action&&actionBlock(a,action))throw Error("Talento dei giganti: utilizzo o azione non disponibile.");
 return p;
}
function spend(a,p,action){const turn=action?consumeTurnAction(a,action):{},resource=p.feature?adjustClassPool({...a,...turn},p.feature,1):{};return {...turn,...resource};}
export function giantSuccessorResistance(a,refs=[]){
 const out=[];if(giantSuccessorKnown(a,"giant-fire",refs))out.push("fuoco");if(giantSuccessorKnown(a,"giant-frost",refs))out.push("freddo");if(giantStormActive(a,refs))out.push("fulmine","tuono");return out;
}
export function stoneDarkvision(a,base,refs=[]){
 if(!giantSuccessorKnown(a,"giant-stone",refs)||String(base??"").trim()===""||!Number.isFinite(Number(base))||Number(base)<0||Number(base)>300)throw Error("Indica la scurovisione effettiva già posseduta, senza questo talento.");
 return Number(base)+18;
}
export function giantStoneThrow(a,{target,distance,first,second,mode="normal",ac,rolls,saveTotal,seesInvisible=false,baneDie=""}={},refs=[]){
 const p=available(a,"giant-stone","bonus",refs),d20=int(first,1,20),armor=int(ac,1,99);
 if(p.attack===null||p.dc===null||!text(target)||!dist(distance,18)||d20===null||armor===null||!["normal","advantage","disadvantage"].includes(mode))throw Error("Tiro di Pietra: bersaglio entro 18 m, CA e d20 effettivi.");
 const adv=mode==="advantage"||(selfShrouded(a)||giantCloudInvisible(a,refs))&&!seesInvisible,dis=mode==="disadvantage"||exhaustionAttackDisadvantage(a,refs);
 const resolved=adv===dis?"normal":adv?"advantage":"disadvantage",other=resolved==="normal"?null:int(second,1,20);
 if(resolved!=="normal"&&other===null)throw Error("Indica entrambi i d20.");
 const natural=resolved==="advantage"?Math.max(d20,other):resolved==="disadvantage"?Math.min(d20,other):d20,total=natural+p.attack+banePenalty(a,"attack",baneDie),outcome=natural===1?"miss":natural===20?"critical":total>=armor?"hit":"miss",count=outcome==="miss"?0:outcome==="critical"?2:1,save=count?int(saveTotal,-20,99):null;
 if(count&&(!Array.isArray(rolls)||rolls.length!==count||rolls.some(v=>int(v,1,10)===null)||save===null))throw Error("Tiro di Pietra: tutti i dadi d10 e il TS Forza effettivo.");
 const last={kind:"stone",target:target.trim(),natural,total,ac:armor,outcome,mode:resolved,damage:count?rolls.reduce((sum,v)=>sum+Number(v),0):0,type:"forza",save,dc:p.dc,prone:save!==null&&save<p.dc};
 return {...spend(a,p,"bonus"),...endGiantCloud(a),...endSelfShroud(a),talenti_giganti_gioco:{...p.state,last}};
}
export function giantFireBurst(a,{targets,roll}={},refs=[]){
 const p=available(a,"giant-fire",null,refs),r=turnState(a).round,die=int(roll,1,8);
 if(p.dc===null||p.state.fireRound===r||die===null||!Array.isArray(targets)||!targets.length||targets.length>50||targets.some(t=>!text(t.target)||!dist(t.distance,4.5)||int(t.saveTotal,-20,99)===null)||new Set(targets.map(t=>norm(t.target))).size!==targets.length)throw Error("Innesco Ustionante: una volta per turno, d8 e creature scelte entro 4,5 m con TS Destrezza.");
 const total=die+p.pb,results=targets.map(t=>({target:t.target.trim(),save:Number(t.saveTotal),dc:p.dc,success:Number(t.saveTotal)>=p.dc,damage:Number(t.saveTotal)>=p.dc?Math.floor(total/2):total,blindUntil:Number(t.saveTotal)>=p.dc?null:r+1}));
 return {...spend(a,p,null),talenti_giganti_gioco:{...p.state,fireRound:r,last:{kind:"fire",type:"fuoco",total,results,round:r}}};
}
export function giantStormActive(a,refs=[]){
 return giantSuccessorKnown(a,"giant-storm",refs)&&!classIncapacitated(a)&&giantSuccessorState(a).stormUntil>turnState(a).round;
}
export function giantStormStart(a,refs=[]){
 const p=available(a,"giant-storm","bonus",refs);
 if(p.dc===null)throw Error("Configurare la caratteristica del talento.");
 return {...spend(a,p,"bonus"),talenti_giganti_gioco:{...p.state,stormUntil:turnState(a).round+1,last:{kind:"storm",active:true}}};
}
export function giantStormTarget(a,{target,distance,beganTurn,totalCover,saveTotal}={},refs=[]){
 const p=giantSuccessorInfo(a,"giant-storm",refs),save=int(saveTotal,-20,99);
 if(!p||!giantStormActive(a,refs)||p.dc===null||!text(target)||!dist(distance,3)||beganTurn!==true||totalCover!==false||save===null||p.state.stormTargets.some(r=>norm(r.target)===norm(target)&&r.round===turnState(a).round))throw Error("Aura del Vortice: altra creatura che inizia il turno entro 3 m, nessuna copertura totale, TS Forza.");
 const success=save>=p.dc,round=turnState(a).round,event={target:target.trim(),round,until:round+2,success,save,dc:p.dc,halfSpeed:!success};
 if(p.state.stormTargets.length>=50)throw Error("Troppi bersagli dell’aura.");
 return {talenti_giganti_gioco:{...p.state,stormTargets:[...p.state.stormTargets.filter(r=>norm(r.target)!==norm(event.target)),event],last:{kind:"storm-target",...event}}};
}
export function giantStormTargetStart(a,target,refs=[]){
 const p=giantSuccessorInfo(a,"giant-storm",refs),existing=p?.state.stormTargets.find(r=>norm(r.target)===norm(target));
 if(!existing||turnState(a).round<=existing.round)throw Error("Registra l’inizio del successivo turno effettivo della creatura.");
 return {talenti_giganti_gioco:{...p.state,stormTargets:p.state.stormTargets.filter(r=>r!==existing),last:{kind:"storm-expired",target:existing.target}}};
}
export function giantFrostReaction(a,{target,distance,visible,hit,received,roll,saveTotal}={},refs=[]){
 const p=available(a,"giant-frost","reaction",refs),die=int(roll,1,8),save=int(saveTotal,-20,99);
 if(p.dc===null||!text(target)||!dist(distance,9)||visible!==true||hit!==true||int(received,1,9999)===null||die===null||save===null)throw Error("Vendetta Gelida: creatura visibile entro 9 m ti ha colpito e inflitto danni, d8 e TS Costituzione.");
 const success=save>=p.dc,last={kind:"frost",target:target.trim(),dc:p.dc,save,success,damage:success?0:die+p.pb,type:"freddo",speedZeroUntilEnd:success?null:"fine del prossimo turno del bersaglio"};
 return {...spend(a,p,"reaction"),talenti_giganti_gioco:{...p.state,last}};
}
export function giantCloudReaction(a,{target,visible,incomingAttack,destination,distance,spaceVisible,unoccupied}={},refs=[]){
 const p=available(a,"giant-cloud","reaction",refs);
 if(!text(target)||visible!==true||incomingAttack!==true||!text(destination)||!dist(distance,9)||spaceVisible!==true||unoccupied!==true)throw Error("Fuga tra le Nuvole: attacco effettivo di una creatura visibile e spazio libero visibile entro 9 m.");
 return {...spend(a,p,"reaction"),talenti_giganti_gioco:{...p.state,last:{kind:"cloud",target:target.trim(),destination:destination.trim(),distance:Number(distance),resistance:true}}};
}
export function giantHillBulwark(a,{forcedDistance,prone}={},refs=[]){
 const p=available(a,"giant-hill","reaction",refs);
 if(typeof prone!=="boolean"||!dist(forcedDistance,999)||Number(forcedDistance)<1.5&&!prone)throw Error("Baluardo: movimento forzato di almeno 1,5 m o condizione prona imposta.");
 return {...spend(a,p,"reaction"),talenti_giganti_gioco:{...p.state,last:{kind:"hill",prevented:Number(forcedDistance),pronePrevented:prone}}};
}
export function giantHillMeal(a,meal,refs=[]){
 if(meal!==true)return null;
 const p=giantSuccessorInfo(a,"giant-hill",refs),con=int(a.cos,1,30);
 if(!p||!classState(a).short||p.state.mealUsed||con===null)throw Error("Stomaco di Ferro: pasto effettivo durante il riposo breve, una volta quando spendi Dadi Vita.");
 return {healing:Math.max(0,Math.floor((con-10)/2)+p.pb),patch:{talenti_giganti_gioco:{...p.state,mealUsed:true,last:{kind:"hill-meal"}}}};
}
export function endGiantStorm(a){if(a.talenti_giganti_gioco==null||giantSuccessorState(a).stormUntil===null)return {};return {talenti_giganti_gioco:{...giantSuccessorState(a),stormUntil:null}};}
export function giantSuccessorElapsed(a,rounds=1,rest=false){
 if(a.talenti_giganti_gioco==null)return {};
 const s=giantSuccessorState(a),end=rest||s.stormUntil<=turnState(a).round+rounds;
 return {talenti_giganti_gioco:{...s,stormUntil:end?null:s.stormUntil,stormTargets:rest?[]:s.stormTargets.filter(r=>r.until>turnState(a).round+rounds),...(rest?{mealUsed:false,fireRound:null}:{})}};
}
