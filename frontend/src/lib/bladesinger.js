import {legacyBladesinger,scagBladesingerRace} from "./subclassEligibility";
import {gameClassContexts,classState,classFeatures,featurePool,adjustClassPool,classIncapacitated} from "./classFeatures";
import {equipmentState} from "./characterEquipment";
import {consumeTurnAction,actionBlock} from "./turnActions";
import {activePolymorph} from "./shapechanger";
import {activeWildForm} from "./wildShapeRules";
import {gameSlots,changeSlot} from "./characterPlay";
import {normalizeRuleName as norm} from "./transformationState";
import {weaponProficient} from "./combatFeats";

// Tasha 2020, pp. 53–54 of the reviewed Italian owner's edition.
// The SCAG 2015 original and the Tasha revision retain independent rules.
export function bladesinger(a,refs=[]){
 return gameClassContexts(a,refs).find(c=>c.id==="wizard"&&c.edition==="2014"&&(["canto della lama","bladesinging"].includes(c.sub)||legacyBladesinger(c.sub)&&scagBladesingerRace(a))&&c.level>=2)??null;
}
export const bladesingerCantripAvailable=(a,refs=[])=>{const c=bladesinger(a,refs);return Boolean(c?.level>=6&&!legacyBladesinger(c.sub));};
const armorFacts=(a,dynamic,catalog,active=null)=>{
 const slots=equipmentState(a);
 if(dynamic?.status==="ready"&&dynamic.rows?.some(r=>r.kind==="shield"||r.kind==="armor"&&["medium","heavy"].includes(r.armorCategory)))return "Armatura media/pesante o scudo impugnato.";
 for(const [slot,r] of Object.entries(slots)){
  if(!["armor","main","off","worn"].includes(slot)||r.type!=="armor")continue;
  const fact=dynamic?.status==="ready"?dynamic.rows?.find(x=>x.card_id===r.card_id):null;
  const source=(catalog?.gear??[]).find(x=>norm(x.name)===norm(r.name)&&x.source?.edition==="2014");
  if(slot!=="armor"||fact?.kind==="shield"||source?.kind==="shield")return "Scudo impugnato.";
  if((fact?.armorCategory??source?.armorCategory??(active?.armorCardId===r.card_id?"light":null))!=="light")return "Serve un’armatura leggera verificata, o nessuna armatura.";
 }
 return "";
};
export function bladesongActive(a,refs=[],dynamic){
 try{return Boolean(bladesinger(a,refs)&&!classIncapacitated(a)&&!activePolymorph(a)&&!activeWildForm(a)&&classState(a).active.bladesong&&!armorFacts(a,dynamic,null,classState(a).active.bladesong));}
 catch{return false;}
}
export function bladesongEquipmentInfo(a,dynamic,catalog){
 const slots=equipmentState(a),explicit=a.equipaggiamento_attivo!=null||dynamic?.enabled&&dynamic.status==="ready";
 if(!explicit)return null;
 if(armorFacts(a,dynamic,catalog))return null;
 return {armor:slots.armor||dynamic?.rows?.some(r=>r.kind==="armor"&&r.armorCategory==="light"&&r.slot==="armor")?"light":"none",shield:false};
}
export function bladesongInfo(a,refs=[],dynamic,catalog){
 const c=bladesinger(a,refs);if(!c)return null;
 const feature=classFeatures(a,refs).find(r=>r.id==="bladesong"),pool=featurePool(a,feature);
 let block=armorFacts(a,dynamic,catalog,classState(a).active.bladesong);
 if(!block&&(classIncapacitated(a)||activePolymorph(a)||activeWildForm(a)))block="Forma o condizione incompatibile.";
 if(!block&&actionBlock(a,"bonus"))block=actionBlock(a,"bonus");
 if(!block&&pool.available<1)block="Nessun utilizzo disponibile.";
 return {feature,pool,block,equipment:bladesongEquipmentInfo(a,dynamic,catalog),active:classState(a).active.bladesong??null};
}
export function startBladesong(a,{armor,shield}={},refs=[],dynamic,catalog){
 const info=bladesongInfo(a,refs,dynamic,catalog);
 if(info?.equipment){if(armor!==undefined&&armor!==info.equipment.armor||shield!==undefined&&shield!==info.equipment.shield)throw Error("Equipaggiamento effettivo non corrispondente alla scheda.");armor=info.equipment.armor;shield=info.equipment.shield;}
 if(!info||info.block||!["none","light"].includes(armor)||shield!==false)throw Error(info?.block||"Melodia della Lama richiede nessuna armatura o armatura leggera e nessuno scudo.");
 const s=classState(a),armorCardId=equipmentState(a).armor?.card_id;
 if(s.active.bladesong)throw Error("Melodia già attiva.");
 return {...consumeTurnAction(a,"bonus"),...adjustClassPool(a,info.feature,1),privilegi_classe_gioco:{...s,active:{...s.active,bladesong:{name:"Melodia della Lama",rounds:10,...(armorCardId?{armorCardId}:{})}}}};
}
export function endBladesong(a){
 const s=classState(a);if(!s.active.bladesong)return {};
 const active={...s.active};delete active.bladesong;return {privilegi_classe_gioco:{...s,active}};
}
export function bladesongBonus(a,refs=[],dynamic){
 const score=Number(dynamic?.status==="ready"?dynamic.scores?.int??a.int:a.int);
 return bladesongActive(a,refs,dynamic)&&Number.isInteger(score)&&score>=1&&score<=30?Math.max(1,Math.floor((score-10)/2)):0;
}
export function bladesongSpeed(a,refs=[],dynamic){return bladesongActive(a,refs,dynamic)?3:0;}
export function songOfVictory(a,w,input,refs=[],dynamic){
 return bladesinger(a,refs)?.level>=14&&w&&input.mode==="melee"&&!w.twoHanded&&input.grip!=="two"?bladesongBonus(a,refs,dynamic):0;
}
export function songDefenseSlots(a,refs=[],dynamic){
 return bladesinger(a,refs)?.level>=10&&bladesongActive(a,refs,dynamic)&&!actionBlock(a,"reaction")?gameSlots(a).filter(r=>r.total>r.used&&/^[1-9]$/.test(String(r.level))):[];
}
export function songDefense(a,index,damage,refs=[],dynamic){
 const slot=songDefenseSlots(a,refs,dynamic).find(r=>r.index===Number(index));
 if(index===""||index==null||!slot||!Number.isInteger(damage)||damage<=0)throw Error("Canzone di Difesa richiede danni subiti, una reazione e uno slot disponibile.");
 return {reduction:Math.min(damage,5*slot.level),patch:changeSlot(a,slot.index,1)};
}
export function bladesingerWeaponOptions(a,catalog,refs=[]){
 if(!bladesinger(a,refs)||catalog?.edition!=="2014")return [];
 const unique=new Set();
 return (catalog.weapons??[]).filter(w=>w.source?.edition==="2014"&&w.name&&w.category?.endsWith("_mischia")&&!w.twoHanded&&!weaponProficient(a,w,refs)&&!unique.has(norm(w.name))&&unique.add(norm(w.name)));
}
export function chooseBladesingerWeapon(a,id,catalog,refs=[]){
 if(a.addestramento_lama_arma)throw Error("Arma di Addestramento già scelta.");
 const w=bladesingerWeaponOptions(a,catalog,refs).find(r=>r.id===id);if(!w)throw Error("Scegli un’arma da mischia utilizzabile con una mano dal manuale.");
 const old=Array.isArray(a.competenze_armi)?a.competenze_armi:typeof a.competenze_armi==="string"?a.competenze_armi.split(/[,;\n]/).filter(Boolean):[];
 return {addestramento_lama_arma:w.name,competenze_armi:[...old.filter(r=>norm(typeof r==="string"?r:r?.nome??r?.name)!==norm(w.name)),w.name]};
}
