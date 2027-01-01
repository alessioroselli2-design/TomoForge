import {thief,fastHandsObject} from "./thiefRules";
import {giftEverLiving} from "./warlockInvocationFeatures";
import {hasAdvanceFeat} from "./abilityAdvance";
import {gameRuleset,actionBlock,consumeTurnAction} from "./turnActions";
import {classIncapacitated} from "./classFeatures";
import {activeWildForm} from "./wildShapeRules";
import {activePolymorph} from "./shapechanger";
import {equipmentInventory} from "./characterEquipment";
import {gameVitals,changeVitals} from "./characterPlay";
import {deathSaveState} from "./deathSaves";
import {normalizeRuleName as norm} from "./transformationState";
const integer=(v,min,max)=>/^\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.length<=100;
export const healerFeat=(a,refs=[])=>gameRuleset(a,refs)==="2014"&&hasAdvanceFeat(a,"healer");
export function healerState(a){
 const s=a.guaritore_gioco;
 if(s==null)return {version:1,charges:0,treated:[],last:null};
 if(s.version!==1||!Number.isInteger(s.charges)||integer(s.charges,0,100)===null||!Array.isArray(s.treated)||s.treated.length>100||s.treated.some(t=>!t||typeof t.id!=="string"||!t.id.trim()||t.id.length>110||!text(t.name))||new Set(s.treated.map(t=>t.id)).size!==s.treated.length||s.last!==null&&(!s.last||!text(s.last.name)||!Number.isInteger(s.last.amount)||integer(s.last.amount,1,109)===null||!["heal","stabilize"].includes(s.last.mode)))throw Error("Registro Guaritore non riconosciuto.");
 return s;
}
const kitNames=["borsa del guaritore","borsa da guaritore","kit del guaritore","healer s kit","healer’s kit","healer's kit"];
export const healerKitPossessed=a=>equipmentInventory(a).some(r=>kitNames.includes(norm(typeof r==="string"?r:r?.nome??r?.name)));
export const healerFastHands=(a,refs=[])=>Boolean(healerFeat(a,refs)&&thief(a,refs));
export function registerHealerKit(a,charges,refs=[]){
 if(!healerFeat(a,refs))throw Error("Talento Guaritore non disponibile.");
 const n=integer(charges,0,100);if(n===null)throw Error("Registra gli utilizzi effettivamente rimasti delle borse possedute (0–100).");
 const old=a.equipaggiamento,exists=healerKitPossessed(a);
 return {guaritore_gioco:{...healerState(a),charges:n},...(!exists&&n>0?{equipaggiamento:Array.isArray(old)?[...old,"Borsa del Guaritore"]:typeof old==="string"?(old.trim()?old+"\nBorsa del Guaritore":"Borsa del Guaritore"):old==null?["Borsa del Guaritore"]:(()=>{throw Error("Formato inventario non riconosciuto.");})()}: {})};
}
// 2014 PHB Thief Fast Hands, and official Sage Advice Compendium 2014
// (https://www.dndbeyond.com/sources/dnd/sac/sage-advice-compendium):
// a nonmagical healer's kit uses the Use an Object action, which the
// Thief can take with Cunning Action; never spend both channels.
export function applyHealer(a,{mode,target,name,distance,dice,hitDice,dying,channel="action"}={},refs=[]){
 if(!healerFeat(a,refs)||classIncapacitated(a)||activeWildForm(a)||activePolymorph(a)||!["action","bonus"].includes(channel)||channel==="bonus"&&!healerFastHands(a,refs)||actionBlock(a,channel))throw Error("Serve Guaritore, un’azione disponibile (o Mani Veloci del Furfante) e una forma in grado di usare la borsa.");
 const s=healerState(a),self=target==="self";
 if(s.charges<1||!healerKitPossessed(a)||!["self","other"].includes(target)||!["heal","stabilize"].includes(mode)||!self&&(!text(name)||norm(name)==="self"||norm(name)==="se stesso"||String(distance??"").trim()===""||!Number.isFinite(Number(distance))||Number(distance)<0||Number(distance)>1.5))throw Error("Serve una borsa con utilizzi disponibili e una creatura raggiungibile.");
 const label=self?"Te stesso":name.trim(),id=self?"self":"target:"+norm(label);
 const hp=gameVitals(a),death=self?deathSaveState(a,refs):null;
 if(self&&death?.status==="dead")throw Error("Il talento non resuscita i morti.");
 if(mode==="heal"&&(s.treated.length>=100||s.treated.some(t=>t.id===id)))throw Error("Questa creatura deve completare un riposo breve o lungo prima di una nuova cura.");
 let amount=1;
 if(mode==="stabilize"){
  if(self?death?.status!=="rolling":dying!==true)throw Error("La stabilizzazione richiede una creatura realmente morente a 0 PF.");
 }else{
  const die=self&&giftEverLiving(a,refs)?6:integer(dice,1,6),hd=integer(self?a.livello:hitDice,1,99);
  if(die===null||hd===null)throw Error("Registra il d6 effettivo e il numero massimo dei Dadi Vita del bersaglio.");
  amount=die+4+hd;
 }
 const patch=channel==="bonus"?fastHandsObject(a,{name:"Borsa del Guaritore",mundane:true},refs):consumeTurnAction(a,"action");
 return {...patch,...(self?changeVitals(a,"heal",amount,{sourceRefs:refs}):{}),guaritore_gioco:{...s,charges:s.charges-1,treated:mode==="heal"?[...s.treated,{id,name:label}]:s.treated,last:{name:label,amount,mode,channel}}};
}
export function resetHealerTarget(a,id){
 const s=healerState(a);if(id==="self"||!s.treated.some(t=>t.id===id))throw Error("Seleziona un altro bersaglio che ha effettivamente completato un riposo.");
 return {guaritore_gioco:{...s,treated:s.treated.filter(t=>t.id!==id)}};
}
export function restHealer(a){
 if(a.guaritore_gioco==null)return {};
 const s=healerState(a);return {guaritore_gioco:{...s,treated:s.treated.filter(t=>t.id!=="self")}};
}
