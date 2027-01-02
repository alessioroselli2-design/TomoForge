import {gameClassContexts,classIncapacitated,classFeatures,featurePool} from "./classFeatures";
import {turnState,actionBlock,consumeTurnAction} from "./turnActions";
import {normalizeRuleName as norm} from "./transformationState";
import {activePolymorph} from "./shapechanger";
import {reviewedSpellCandidates} from "./verifiedSpellMechanics";
export const ancestral=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="barbarian"&&c.edition==="2014"&&["cammino del guardiano ancestrale","path of the ancestral guardian"].includes(c.sub)&&c.level>=3)??null;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.length<=100;
const int=(v,min,max)=>/^-?\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const meters=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const raging=a=>Boolean(a.privilegi_classe_gioco?.active?.rage&&!activePolymorph(a));
export function ancestralState(a){
 const s=a.antenati_gioco;if(s==null)return {version:1,mark:null,lastShield:null};
 if(s.version!==1||s.mark!==null&&(!text(s.mark.target)||int(s.mark.round,1,999999)===null))throw Error("Registro Guardiano Ancestrale non riconosciuto.");
 return s;
}
export function ancestralMark(a,refs=[]){
 const s=ancestralState(a);return ancestral(a,refs)&&raging(a)&&s.mark?.round===turnState(a).round?s.mark:null;
}
export function ancestralAttack(a,{target,outcome,creature=true,outside=false}={},refs=[]){
 if(!ancestral(a,refs)||!raging(a)||outside||!creature||outcome==="miss"||ancestralMark(a,refs))return {};
 if(!text(target)||!["hit","critical"].includes(outcome))throw Error("Protettori Ancestrali: indica il nome della prima creatura effettivamente colpita durante la tua Ira.");
 return {antenati_gioco:{...ancestralState(a),mark:{target:target.trim(),round:turnState(a).round}}};
}
export function ancestralProtection(a,{attacker,allyTarget,attack=true,damage}={},refs=[]){
 const mark=ancestralMark(a,refs),n=int(damage,0,9999);
 if(!mark||norm(mark.target)!==norm(attacker)||!text(allyTarget)||attack!==true||n===null)throw Error("Registra un attacco effettivo della creatura designata contro un’altra creatura, non te.");
 return {attacker:mark.target,allyTarget:allyTarget.trim(),attackDisadvantage:true,damage:Math.floor(n/2),resisted:n-Math.floor(n/2)};
}
export function spiritShieldDice(a,refs=[]){const c=ancestral(a,refs);return c?.level>=14?4:c?.level>=10?3:c?.level>=6?2:0;}
export function spiritShield(a,{target,distance,visible,otherCreature,damage,dice,fromAttack,attacker}={},refs=[]){
 const c=ancestral(a,refs),count=spiritShieldDice(a,refs),s=ancestralState(a),n=int(damage,1,9999);
 if(!c||!count||!raging(a)||classIncapacitated(a)||actionBlock(a,"reaction")||!text(target)||!meters(distance,9)||visible!==true||otherCreature!==true||n===null||!Array.isArray(dice)||dice.length!==count||dice.some(v=>int(v,1,6)===null)||typeof fromAttack!=="boolean"||fromAttack&&c.level>=14&&!text(attacker))throw Error("Spiriti Protettori: Ira attiva, reazione, altra creatura visibile entro 9 m, danno reale e "+count+"d6.");
 const rolled=dice.reduce((x,v)=>x+Number(v),0),prevented=Math.min(rolled,n),row={target:target.trim(),damage:n,rolled,prevented,remaining:n-prevented,...(fromAttack&&c.level>=14?{attacker:attacker.trim(),force:prevented}:{})};
 return {...consumeTurnAction(a,"reaction"),antenati_gioco:{...s,lastShield:row}};
}
export function consultSpiritsPlan(a,card,options={}){
 const c=ancestral(a,options.sourceRefs),key=norm(card?.name),level=["presagio","augury"].includes(key)?2:["chiaroveggenza","clairvoyance"].includes(key)?3:null;
 if(c?.level<10||!c||level===null||!reviewedSpellCandidates(card,options.catalog).length||String(card?.attributes?.livello??"").match(/^([1-9])/)?.[1]!==String(level))return null;
 const feature=classFeatures(a,options.sourceRefs).find(f=>f.id==="consult-spirits");if(!feature)return null;return {feature,...featurePool(a,feature),level};
}
export function elapseAncestral(a,rounds){
 if(a.antenati_gioco==null)return {};const s=ancestralState(a);return {antenati_gioco:{...s,mark:rounds>0?null:s.mark}};
}
