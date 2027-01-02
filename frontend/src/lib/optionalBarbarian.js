import {gameClassContexts,classIncapacitated,classState} from "./classFeatures";
import {permanentSkillKeys} from "./proficiencyRules";
import {normalizeRuleName as norm} from "./transformationState";
import {scoutEffectiveSpeed} from "./scoutRogue";

// Tasha Italian p.24, PHB p.47. Optional choices depend on Barbarian
// class level, not total character level.
const skills=["Addestrare Animali","Atletica","Intimidire","Natura","Percezione","Sopravvivenza"];
const barbarian=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="barbarian"&&c.edition==="2014");
const list=v=>Array.isArray(v)?v:typeof v==="string"?v.split(/[,;\n]/).map(s=>s.trim()).filter(Boolean):[];
export function primalKnowledgeInfo(a,refs=[]){
 const c=barbarian(a,refs);if(!c||c.level<3)return null;
 const chosen=a.conoscenza_primordiale_gioco??[];
 if(!Array.isArray(chosen)||chosen.length>2||chosen.some(x=>!x||![3,10].includes(x.level)||!skills.includes(x.skill))||new Set(chosen.map(x=>x.level)).size!==chosen.length||new Set(chosen.map(x=>x.skill)).size!==chosen.length)throw Error("Registro Conoscenza Primordiale non riconosciuto.");
 const next=[3,10].find(l=>l<=c.level&&!chosen.some(x=>x.level===l));
 const owned=permanentSkillKeys(a);return {chosen,next:next??null,available:skills.filter(s=>!owned.includes(norm(s))&&!chosen.some(x=>x.skill===s))};
}
export function learnPrimalKnowledge(a,skill,refs=[]){
 const p=primalKnowledgeInfo(a,refs);
 if(!p?.next||!p.available.includes(skill))throw Error("Conoscenza Primordiale: nuova competenza consentita dal livello da Barbaro, senza duplicati.");
 return {competenze:[...list(a.competenze),skill],conoscenza_primordiale_gioco:[...p.chosen,{level:p.next,skill}]};
}
export function pounceInfo(a,refs=[],dynamic,catalog){
 const c=barbarian(a,refs);if(!c||c.level<7)return null;
 if(a.balzo_istintivo_gioco!==undefined&&typeof a.balzo_istintivo_gioco!=="boolean")throw Error("Registro Balzo Istintivo non riconosciuto.");
 const state=classState(a),entering=state.active.rage?a:{...a,privilegi_classe_gioco:{...state,active:{...state.active,rage:{name:"Ira",rounds:10,sustained:false,edition:"2014"}}}};
 const speed=scoutEffectiveSpeed(entering,refs,dynamic,catalog);return {enabled:a.balzo_istintivo_gioco===true,maximum:speed===null?null:Math.round(speed*50)/100};
}
export function togglePounce(a,enabled,refs=[]){
 if(!pounceInfo(a,refs)||typeof enabled!=="boolean")throw Error("Balzo Istintivo disponibile dal 7° livello da Barbaro.");
 return {balzo_istintivo_gioco:enabled};
}
export function ragePounce(a,distance,refs=[],dynamic,catalog){
 if(distance===undefined||distance===null||distance==="")return null;
 const p=pounceInfo(a,refs,dynamic,catalog),meters=Number(distance);
 if(!p?.enabled||p.maximum===null||classIncapacitated(a)||!["string","number"].includes(typeof distance)||String(distance).trim()===""||!Number.isFinite(meters)||meters<0||meters>p.maximum)throw Error("Balzo Istintivo: registra il movimento effettivo fino a metà velocità, solo entrando in ira.");
 return meters>0?{meters,maximum:p.maximum}:null;
}
