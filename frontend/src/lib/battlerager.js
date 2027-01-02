import {clearVigorTemp} from "./vigorTempHp";
import {gameClassContexts,classIncapacitated} from "./classFeatures";
import {subclassEligibilityError} from "./subclassEligibility";
import {equipmentState} from "./characterEquipment";
import {normalizeRuleName as norm} from "./transformationState";
import {consumeTurnAction,turnState} from "./turnActions";
// Sword Coast Adventurer's Guide, Italian owner edition, p.121.
// The armor must actually occupy the character's armor slot; owning it is not wearing it.
const validInt=(v,min,max)=>["string","number"].includes(typeof v)&&String(v).trim()!==""&&Number.isInteger(Number(v))&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const meters=v=>["string","number"].includes(typeof v)&&String(v).trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0?Number(v):null;
export const battlerager=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="barbarian"&&c.edition==="2014"&&c.level>=3&&["cammino della furia combattente","path of the battlerager"].includes(c.sub)&&!subclassEligibilityError(a,c.name,c.sub))??null;
export function battleragerArmor(a,refs=[]){
 if(!battlerager(a,refs))return false;
 try{const item=equipmentState(a).armor;return item?.type==="armor"&&["armatura chiodata","spiked armor"].includes(norm(item.name));}catch{return false;}
}
export const battleragerRage=(a,refs=[])=>Boolean(battlerager(a,refs)&&a.privilegi_classe_gioco?.active?.rage&&!classIncapacitated(a));
export function battleragerWeapon(a,refs=[]){
 return battleragerArmor(a,refs)&&battleragerRage(a,refs)?{id:"tf:battlerager-spikes",name:"Spuntoni dell’armatura",source:{title:"Guida degli Avventurieri alla Costa della Spada",page:121,edition:"2014"},category:"guerra_mischia",damageDice:"1d4",damageType:"perforante",properties:"",battleragerSpikes:true}:null;
}
export function battleragerState(a){
 const s=a.furia_combattente_gioco;if(s==null)return {version:1,temporary:0,lastRetaliation:null};
 if(s.version!==1||!Number.isInteger(s.temporary)||s.temporary<0||s.temporary>10)throw Error("Registro Furia Combattente non riconosciuto.");
 return s;
}
const patch=s=>({furia_combattente_gioco:s});
export function battleragerReckless(a,choice,refs=[]){
 const c=battlerager(a,refs);if(!c||c.level<6||!battleragerRage(a,refs))return {};
 const con=validInt(a.cos,1,30),current=validInt(a.pf_temporanei??0,0,9999);if(con===null||current===null)throw Error("Costituzione o PF temporanei non validi.");
 const hp=Math.max(1,Math.floor((con-10)/2));
 if(current>0&&!["keep","replace"].includes(choice))throw Error("Trasporto Irruento: scegli se conservare i PF temporanei o sostituirli.");
 if(current>0&&choice==="keep")return {};
 return {pf_temporanei:String(hp),...clearVigorTemp(a),...patch({...battleragerState(a),temporary:hp})};
}
export function battleragerTempDamage(a,remaining){
 if(a.furia_combattente_gioco==null)return {};
 const s=battleragerState(a);return s.temporary>0?patch({...s,temporary:Math.min(s.temporary,Math.max(0,Number(remaining)))}):{};
}
export function clearBattleragerTemp(a){
 if(a.furia_combattente_gioco==null)return {};
 const s=battleragerState(a);return s.temporary?patch({...s,temporary:0}):{};
}
export function endBattleragerRage(a){
 if(a.furia_combattente_gioco==null)return {};
 const s=battleragerState(a);if(!s.temporary)return {};
 return {...clearBattleragerTemp(a),...(Number(a.pf_temporanei)===s.temporary?{pf_temporanei:"0"}:{})};
}
// Other actual sources may replace a temporary-HP pool; never clear another
// source at rage end. Normal damage has its own explicit provenance patch.
export function reconcileBattleragerTemp(a,p){
 if(!p||a.furia_combattente_gioco==null||!Object.hasOwn(p,"pf_temporanei")||Object.hasOwn(p,"furia_combattente_gioco"))return p;
 return {...p,...clearBattleragerTemp(a)};
}
export function battleragerDash(a,refs=[]){
 if(!(battlerager(a,refs)?.level>=10)||!battleragerRage(a,refs))throw Error("Carica della Furia Combattente richiede Ira attiva e livello 10.");
 const t=consumeTurnAction(a,"bonus");return {turno_gioco:{...t.turno_gioco,bonusDash:true}};
}
export function battleragerRetaliation(a,{target,distance,kind}={},refs=[]){
 const c=battlerager(a,refs),d=meters(distance);
 if(!c||c.level<14||!battleragerArmor(a,refs)||!battleragerRage(a,refs)||!["melee-hit","melee-hit-unseen"].includes(kind)||typeof target!=="string"||!target.trim()||target.trim().length>100||d===null||d>1.5)throw Error("Castigo Chiodato: in Ira, armatura chiodata indossata, creatura entro 1,5 m che colpisce in mischia.");
 return {target:target.trim(),distance:d,damage:3,type:"perforante",round:turnState(a).round};
}
export function battleragerRetaliationPatch(a,event){return event?patch({...battleragerState(a),lastRetaliation:event}):{};}
