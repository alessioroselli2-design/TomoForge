import {gameClassContexts,classIncapacitated,classFeatures,featurePool,adjustClassPool} from "./classFeatures";
import {turnState,actionBlock,consumeTurnAction} from "./turnActions";
import {normalizeRuleName as norm} from "./transformationState";
import {activePolymorph} from "./shapechanger";
export const monsterSlayer=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="ranger"&&c.edition==="2014"&&["uccisore di mostri","monster slayer"].includes(c.sub)&&c.level>=3)??null;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.length<=100;
const meters=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const int=(v,min,max)=>/^\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const able=(a,refs)=>Boolean(monsterSlayer(a,refs)&&!classIncapacitated(a)&&!activePolymorph(a));
export function slayerState(a){
 const s=a.uccisore_mostri_gioco;
 if(s==null)return {version:1,prey:null,lastSense:null,lastNemesis:null};
 if(s.version!==1||s.prey!==null&&(!text(s.prey.target)||s.prey.lastRound!==null&&(!Number.isInteger(s.prey.lastRound)||s.prey.lastRound<1)||s.prey.outside!==null&&(!Number.isInteger(s.prey.outside)||s.prey.outside<1)))throw Error("Registro Uccisore di Mostri non riconosciuto.");
 return s;
}
export function slayerPrey(a,refs=[]){return monsterSlayer(a,refs)?slayerState(a).prey:null;}
export function selectSlayerPrey(a,{target,distance,visible}={},refs=[]){
 if(!able(a,refs)||actionBlock(a,"bonus")||!text(target)||!meters(distance,18)||visible!==true)throw Error("Preda dell’Uccisore: designa una creatura visibile entro 18 m con l’azione bonus.");
 return {...consumeTurnAction(a,"bonus"),uccisore_mostri_gioco:{...slayerState(a),prey:{target:target.trim(),lastRound:null,outside:null}}};
}
export function clearSlayerPrey(a){return a.uccisore_mostri_gioco?{uccisore_mostri_gioco:{...slayerState(a),prey:null}}:{};}
export function slayerDamagePlan(a,target,weapon,outcome,outside=false,refs=[]){
 const p=slayerPrey(a,refs),round=turnState(a).round;
 if(!p||!able(a,refs)||!weapon||!text(target)||norm(p.target)!==norm(target)||outcome==="miss"||(outside?p.outside:p.lastRound)===round)return null;
 return {dice:outcome==="critical"?2:1,round,outside,prey:p};
}
export function slayerDamage(a,input,refs=[]){
 const plan=slayerDamagePlan(a,input.target,input.weapon,input.outcome,input.outside,refs);if(!plan)return null;
 if(!Array.isArray(input.rolls)||input.rolls.length!==plan.dice||input.rolls.some(v=>int(v,1,6)===null))throw Error("Registra "+plan.dice+"d6 effettivi della Preda dell’Uccisore.");
 return {patch:{uccisore_mostri_gioco:{...slayerState(a),prey:{...plan.prey,[plan.outside?"outside":"lastRound"]:plan.round}}},dice:plan.dice,total:input.rolls.reduce((n,v)=>n+Number(v),0)};
}
const damageTypes=["Acido","Contundente","Forza","Freddo","Fulmine","Fuoco","Necrotico","Perforante","Psichico","Radioso","Tagliente","Tuono","Veleno"];
export const slayerDamageTypes=damageTypes;
function types(v){if(!Array.isArray(v)||v.some(t=>!damageTypes.includes(t))||new Set(v).size!==v.length)throw Error("Tipi di danno non riconosciuti.");return v;}
function pool(a,id,refs){const feature=classFeatures(a,refs).find(f=>f.id===id);return feature?{feature,pool:featurePool(a,feature)}:null;}
export const slayerSenseInfo=(a,refs=[])=>pool(a,"hunter-sense",refs);
export const slayerNemesisInfo=(a,refs=[])=>pool(a,"magic-nemesis",refs);
export function useSlayerSense(a,{target,distance,visible,hiddenFromDivination,immunities=[],resistances=[],vulnerabilities=[],qualifiers=""}={},refs=[]){
 const info=slayerSenseInfo(a,refs);
 if(!able(a,refs)||!info?.pool.available||actionBlock(a,"action")||!text(target)||!meters(distance,18)||visible!==true||typeof hiddenFromDivination!=="boolean"||typeof qualifiers!=="string"||qualifiers.length>200)throw Error("Percezione del Cacciatore richiede una creatura visibile entro 18 m e il risultato del Master.");
 const result=hiddenFromDivination?{hidden:true,immunities:[],resistances:[],vulnerabilities:[],qualifiers:""}:{hidden:false,immunities:types(immunities),resistances:types(resistances),vulnerabilities:types(vulnerabilities),qualifiers:qualifiers.trim()};
 return {...consumeTurnAction(a,"action"),...adjustClassPool(a,info.feature,1),uccisore_mostri_gioco:{...slayerState(a),lastSense:{target:target.trim(),...result}}};
}
export function supernaturalDefense(a,{kind,target,grappleEscape=false,die}={},refs=[]){
 const p=slayerPrey(a,refs),c=monsterSlayer(a,refs);
 if(!c||!p||c.level<7||!text(target)||norm(p.target)!==norm(target)||!(kind==="save"||grappleEscape===true&&(kind==="ability"||kind==="skill"))||int(die,1,6)===null)throw Error("Difesa Soprannaturale: il tiro deve essere imposto dalla preda o servire a sfuggire alla sua lotta; registra 1d6.");
 return Number(die);
}
export function useMagicNemesis(a,{target,distance,visible,trigger,save,saveRoll="",saveModifier=""}={},refs=[]){
 const info=slayerNemesisInfo(a,refs),wis=int(a.sag,1,30),level=int(a.livello,1,20);
 if(!able(a,refs)||!info?.pool.available||actionBlock(a,"reaction")||!text(target)||!meters(distance,18)||visible!==true||!["spell","teleport"].includes(trigger)||!wis||!level)throw Error("Nemesi degli Incantatori: reazione contro lancio o teletrasporto effettivo di una creatura visibile entro 18 m.");
 const dc=8+2+Math.floor((level-1)/4)+Math.floor((wis-10)/2);
 const total=String(saveRoll).trim()!==""&&String(saveModifier).trim()!==""&&int(saveRoll,1,20)!==null&&/^-?\d+$/.test(String(saveModifier))&&Math.abs(Number(saveModifier))<=30?Number(saveRoll)+Number(saveModifier):null;
 if(total===null&&!["success","failure"].includes(save))throw Error("Registra il TS Saggezza effettivo della creatura.");
 return {...consumeTurnAction(a,"reaction",{reactionOutside:true}),...adjustClassPool(a,info.feature,1),uccisore_mostri_gioco:{...slayerState(a),lastNemesis:{target:target.trim(),trigger,dc,total,blocked:total===null?save==="failure":total<dc}}};
}
