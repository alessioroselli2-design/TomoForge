import {gameClassContexts,classFeatures,classState,featurePool,adjustClassPool,classIncapacitated} from "./classFeatures";
import {ownedWeapons} from "./classPlayCatalog";
import {weaponProficient} from "./combatFeats";
import {consumeTurnAction,actionBlock} from "./turnActions";
import {gameVitals,changeVitals} from "./characterPlay";
import {activePolymorph} from "./shapechanger";
import {normalizeRuleName as norm} from "./transformationState";
export const hexblade=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="warlock"&&c.edition==="2014"&&["lama del sortilegio","hexblade"].includes(c.sub))??null;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.length<=100;
const visibleTarget=(name,distance,visible)=>text(name)&&String(distance??"").trim()!==""&&Number.isFinite(Number(distance))&&Number(distance)>=0&&Number(distance)<=9&&visible===true;
const modifier=(a,dynamic)=>{const s=Number(dynamic?.status==="ready"?dynamic.scores?.car??a.car:a.car);return Number.isInteger(s)&&s>=1&&s<=30?Math.floor((s-10)/2):null;};
export function hexWeaponOptions(a,catalog,refs=[]){
 const c=hexblade(a,refs);if(!c||catalog?.edition!=="2014")return [];
 return ownedWeapons(a,catalog,c).filter(w=>!w.pactWeapon&&!w.twoHanded&&weaponProficient(a,w,refs));
}
export function chooseHexWeapon(a,id,catalog,refs=[]){
 if(a.arma_sortilegio_gioco)throw Error("Arma già scelta: potrai sceglierla di nuovo dopo il prossimo riposo lungo.");
 const w=hexWeaponOptions(a,catalog,refs).find(w=>w.id===id);if(!w)throw Error("Scegli un’arma posseduta, senza proprietà a due mani, in cui sei competente.");
 return {arma_sortilegio_gioco:{id:w.id,name:w.name}};
}
export function hexWeaponCharisma(a,w,refs=[]){
 const c=hexblade(a,refs);if(!c||!w||activePolymorph(a))return false;
 if(w.pactWeapon&&c.level>=3)return true;
 const chosen=a.arma_sortilegio_gioco;
 return Boolean(chosen&&text(chosen.name)&&chosen.id===w.id&&norm(chosen.name)===norm(w.name)&&!w.twoHanded);
}
export function activeHexCurse(a,refs=[]){
 const c=hexblade(a,refs);if(!c||classIncapacitated(a)||activePolymorph(a))return null;
 const r=classState(a).active["hexblade-curse"];
 return r&&text(r.target)?r:null;
}
export function hexCurseMatches(a,target,refs=[]){const r=activeHexCurse(a,refs);return Boolean(r&&text(target)&&norm(target)===norm(r.target));}
export function hexCurseBonus(a,target,refs=[]){const l=Number(a.livello);return hexCurseMatches(a,target,refs)&&Number.isInteger(l)&&l>=1&&l<=20?2+Math.floor((l-1)/4):0;}
export function curseInfo(a,refs=[]){
 if(!hexblade(a,refs))return null;
 const feature=classFeatures(a,refs).find(f=>f.id==="hexblade-curse"),pool=featurePool(a,feature);
 return {feature,pool,active:activeHexCurse(a,refs),block:classIncapacitated(a)||activePolymorph(a)?"Personaggio incapacitato o in forma incompatibile.":actionBlock(a,"bonus")||(!pool.available?"Uso esaurito.":"")};
}
export function startHexCurse(a,{name,distance,visible}={},refs=[]){
 const info=curseInfo(a,refs);
 if(!info||info.block||info.active||!visibleTarget(name,distance,visible))throw Error(info?.block||"Serve una creatura visibile entro 9 m e una Maledizione disponibile.");
 const s=classState(a);return {...consumeTurnAction(a,"bonus"),...adjustClassPool(a,info.feature,1),privilegi_classe_gioco:{...s,active:{...s.active,"hexblade-curse":{name:"Maledizione della Lama del Sortilegio",target:name.trim(),rounds:10}}}};
}
export function hexCurseDeath(a,{target,transferName="",distance,visible}={},refs=[],dynamic){
 const r=activeHexCurse(a,refs),c=hexblade(a,refs);
 if(!r||!hexCurseMatches(a,target,refs))throw Error("Registra la morte della creatura effettivamente maledetta.");
 const s=classState(a),active={...s.active};delete active["hexblade-curse"];
 if(transferName){
  if(c.level<14||!visibleTarget(transferName,distance,visible)||norm(transferName)===norm(target))throw Error("Maestro dei Sortilegi richiede un’altra creatura visibile entro 9 m.");
  active["hexblade-curse"]={...r,target:transferName.trim()};
  return {privilegi_classe_gioco:{...s,active}};
 }
 const mod=modifier(a,dynamic),hp=gameVitals(a);if(mod===null||hp.max===null)throw Error("Completa Carisma e PF massimi.");
 return {...changeVitals(a,"heal",Math.max(1,c.level+mod),{sourceRefs:refs}),privilegi_classe_gioco:{...s,active}};
}
export function hexArmorAvailable(a,refs=[]){return Boolean(hexblade(a,refs)?.level>=10&&activeHexCurse(a,refs)&&!actionBlock(a,"reaction"));}
export function hexArmorReaction(a,{target,roll},refs=[]){
 const n=Number(roll);
 if(!hexArmorAvailable(a,refs)||!hexCurseMatches(a,target,refs)||!Number.isInteger(n)||n<1||n>6)throw Error("Armatura dei Sortilegi richiede il d6 effettivo contro un attacco colpito della creatura maledetta.");
 return {miss:n>=4,patch:consumeTurnAction(a,"reaction")};
}
export function restHexblade(a,rest){
 return rest==="lungo"&&a.arma_sortilegio_gioco?{arma_sortilegio_gioco:null}:{};
}
