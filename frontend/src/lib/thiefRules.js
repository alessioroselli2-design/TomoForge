import {gameClassContexts,classIncapacitated} from "./classFeatures";
import {turnState,actionBlock,consumeTurnAction,advanceTurn} from "./turnActions";
import {normalizeRuleName as norm} from "./transformationState";
import {activePolymorph} from "./shapechanger";
import {battleCombatActive} from "./battleMaster";
import {deathSaveOptions} from "./deathSaves";
export const thief=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="rogue"&&c.edition==="2014"&&c.level>=3&&["furfante","thief"].includes(c.sub))??null;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
const int=(v,min,max)=>/^-?\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const meters=v=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=300;
const able=a=>!classIncapacitated(a)&&!activePolymorph(a);
export function thiefState(a){
 const s=a.furfante_gioco;if(s==null)return {version:1,reflex:null};
 if(s.version!==1||s.reflex!==null&&(!["pending","used","surprised"].includes(s.reflex.status)||int(s.reflex.first,-30,99)===null||s.reflex.second!==s.reflex.first-10||int(s.reflex.round,1,999999)===null))throw Error("Registro Furfante non riconosciuto.");return s;
}
export function fastHandsCheck(a,{kind,skill,tool,purpose}={},refs=[],catalog){
 if(!purpose)return {};
 const row=catalog?.edition==="2014"&&catalog.tools?.find(r=>r.id===tool&&r.source?.edition==="2014");
 if(!thief(a,refs)||!able(a)||actionBlock(a,"bonus")||!(purpose==="sleight"&&kind==="skill"&&norm(skill)==="rapidita di mano"||["unlock","disarm"].includes(purpose)&&kind==="tool"&&["arnesi da scasso","thieves tools","thieves' tools"].includes(norm(row?.key??row?.name))))throw Error("Mani Veloci: azione bonus per Rapidità di Mano o arnesi da scasso per serratura/trappola.");
 return consumeTurnAction(a,"bonus");
}
export function fastHandsObject(a,{name,mundane}={},refs=[]){
 if(!thief(a,refs)||!able(a)||!text(name)||mundane!==true||actionBlock(a,"bonus"))throw Error("Mani Veloci: azione bonus Usa un Oggetto, se non è l’attivazione di un oggetto magico.");
 return {...consumeTurnAction(a,"bonus"),furfante_gioco:{...thiefState(a),lastObject:{name:name.trim(),round:turnState(a).round}}};
}
export function thiefJumpBonus(a,kind,running,dexterity,refs=[]){return thief(a,refs)&&!activePolymorph(a)&&running&&["long","high"].includes(kind)&&Number.isInteger(dexterity)&&dexterity>=1&&dexterity<=30?Math.max(0,Math.floor((dexterity-10)/2)):0;}
export function supremeSneak(a,{kind,skill,thiefMovement}={},refs=[]){
 if(thiefMovement==null)return false;const {speed,moved}=thiefMovement;
 if(!(thief(a,refs)?.level>=9)||kind!=="skill"||norm(skill)!=="furtivita"||!meters(speed)||!meters(moved))throw Error("Furtività Suprema: inserisci la velocità e il movimento effettivo nel turno per una prova di Furtività.");return Number(moved)<=Number(speed)/2;
}
export function thiefMagicEligibility(a,{item,magic,requirements,attunementNeeded,attuned,otherRequirementsMet}={},refs=[]){
 if(!(thief(a,refs)?.level>=13)||!text(item)||magic!==true||!Array.isArray(requirements)||!requirements.every(r=>["class","race","level","other"].includes(r))||typeof attunementNeeded!=="boolean"||typeof attuned!=="boolean"||typeof otherRequirementsMet!=="boolean")throw Error("Usare Oggetti Magici: verifica i requisiti reali dell’oggetto magico.");
 const ignored=[...new Set(requirements.filter(r=>r!=="other"))],blocked=attunementNeeded&&!attuned||requirements.includes("other")&&!otherRequirementsMet;
 return {item:item.trim(),ignored,eligible:!blocked,attunementNeeded,attuned,otherRequirementsMet};
}
export function thiefInitiative(a,{total,surprised}={},refs=[]){
 if(!(thief(a,refs)?.level>=17)||battleCombatActive(a))return {};
 const first=int(total,-30,99);if(first===null||typeof surprised!=="boolean")throw Error("Riflessi da Furfante: indica se sei sorpreso all’inizio del combattimento.");
 return {furfante_gioco:{...thiefState(a),reflex:{status:surprised?"surprised":"pending",first,second:first-10,round:turnState(a).round}}};
}
export function thiefSecondPending(a,refs=[]){return Boolean(thief(a,refs)?.level>=17&&battleCombatActive(a)&&thiefState(a).reflex?.status==="pending"&&thiefState(a).reflex.round===turnState(a).round);}
export function thiefSecondTurn(a,{initiative,reached}={},refs=[]){
 const s=thiefState(a);if(!thiefSecondPending(a,refs)||reached!==true||int(initiative,-40,89)!==s.reflex.second||deathSaveOptions(a,refs)?.ready)throw Error("Riflessi da Furfante: attendi il secondo turno del primo round alla tua iniziativa −10; registra eventuali TS morte.");
 return {...advanceTurn(a),furfante_gioco:{...s,reflex:{...s.reflex,status:"used"}}};
}
export function resetThiefReflex(a){if(a.furfante_gioco==null)return {};return {furfante_gioco:{...thiefState(a),reflex:null}};}
