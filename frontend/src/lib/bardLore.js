import {skillAbilities,permanentSkillKeys} from "./proficiencyRules";
import {normalizeRuleName as norm} from "./transformationState";
import {classFeatures,classIncapacitated,featurePool,adjustClassPool,gameClassContexts} from "./classFeatures";
import {actionBlock,consumeTurnAction} from "./turnActions";

export const isLoreSubclass=name=>["collegio della sapienza","college of lore"].includes(norm(name));
export function loreBard(a,refs=[]){
 return gameClassContexts(a,refs).find(c=>c.id==="bard"&&c.edition==="2014"&&isLoreSubclass(c.sub)&&c.level>=3)??null;
}
export function inspirationDie(level){return level>=15?12:level>=10?10:level>=5?8:6;}
export function cuttingWordsInfo(a,refs=[]){
 const context=loreBard(a,refs);if(!context)return null;
 const feature=classFeatures(a,refs).find(f=>f.id==="inspiration");
 try{return {die:inspirationDie(context.level),available:featurePool(a,feature).available,feature,block:classIncapacitated(a)?"Personaggio incapacitato o a 0 PF.":actionBlock(a,"reaction")};}
 catch(e){return {die:inspirationDie(context.level),available:0,block:e.message};}
}
const int=(v,min,max)=>/^-?\d+$/.test(String(v??"").trim())&&Number.isInteger(Number(v))&&Number(v)>=min&&Number(v)<=max;
// 2014 Cutting Words: modify a real roll before adjudication, without
// pretending to know the opponent's hidden AC or changing another sheet.
export function cuttingWords(a,{kind,target,distance,visible,hears,charm,roll,total,natural="",dc="",criticalThreshold=20}={},refs=[]){
 const info=cuttingWordsInfo(a,refs);
 if(!info||!info.available||info.block)throw Error(info?.block||"Parole Taglienti non disponibile.");
 if(!["attack","check","damage"].includes(kind))throw Error("Parole Taglienti modifica attacchi, prove o danni, non tiri salvezza.");
 const name=String(target??"").trim();
 if(!name||name.length>100||String(distance??"").trim()===""||!Number.isFinite(Number(distance))||Number(distance)<0||Number(distance)>18||visible!==true)throw Error("Indica una creatura visibile entro 18 m.");
 if(!["yes","no"].includes(hears)||!["yes","no","unknown"].includes(charm))throw Error("Indica se la creatura può udirti e se ha immunità all’essere affascinata.");
 if(hears==="no"||charm==="yes")throw Error("La creatura non è influenzabile da Parole Taglienti.");
 if(!int(roll,1,info.die)||!int(total,kind==="damage"?0:-30,9999))throw Error("Indica il risultato del d"+info.die+" e il totale del tiro della creatura.");
 const knownDC=String(dc??"").trim()!=="",knownNatural=String(natural??"").trim()!=="";
 if(knownDC&&!int(dc,1,99)||knownNatural&&!int(natural,1,20)||!int(criticalThreshold,18,20)||kind==="damage"&&(knownDC||knownNatural))throw Error("Dati del tiro non validi.");
 const reduced=kind==="damage"?Math.max(0,Number(total)-Number(roll)):Number(total)-Number(roll);
 const outcome=kind==="attack"&&knownNatural&&Number(natural)===1?"miss":kind==="attack"&&knownNatural&&Number(natural)>=Number(criticalThreshold)?"critical":knownDC&&(kind==="check"||knownNatural)?reduced>=Number(dc)?"success":"failure":null;
 const patch={...consumeTurnAction(a,"reaction"),...adjustClassPool(a,info.feature,1)};
 return {name,kind,total:reduced,reduction:Number(roll),outcome,uncertain:charm==="unknown",patch};
}

// The level-up choice is applied once on acquiring Lore, not retroactively
// to established cards whose already-entered skills may include the grant.
export function loreSkillOptions(a){const known=permanentSkillKeys(a);return Object.keys(skillAbilities).filter(name=>!known.includes(norm(name)));}
export function loreSkillGrant(before,after,choices,refs=[]){
 if(loreBard(before,refs)||!loreBard(after,refs))return {};
 const available=loreSkillOptions(after),count=Math.min(3,available.length),selected=choices??[];
 if(!Array.isArray(selected)||selected.length!==count||new Set(selected).size!==count||selected.some(v=>!available.includes(v)))throw Error("Scegli "+count+" nuove competenze distinte del Collegio della Sapienza.");
 const previous=Array.isArray(after.competenze)?after.competenze:typeof after.competenze==="string"?after.competenze.split(/[,;\n]/).map(s=>s.trim()).filter(Boolean):[];
 return count?{competenze:[...previous,...selected]}:{};
}
