import {gameClassContexts,classIncapacitated} from "./classFeatures";
import {turnState,actionBlock,consumeTurnAction} from "./turnActions";
import {normalizeRuleName as norm} from "./transformationState";
import {activePolymorph} from "./shapechanger";
import {activeWildForm} from "./wildShapeRules";
import {equipmentState} from "./characterEquipment";
import {ownedWeapons} from "./classPlayCatalog";
import {reviewedSpellCandidates} from "./verifiedSpellMechanics";
// Owner's Bigby original, SHA 522c574ce88a31947605e4b10b9d65fc9a3dc94643168db6f5d4830522a1a216, physical pp.12–13.
export const giantBarbarian=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="barbarian"&&c.edition==="2014"&&c.level>=3&&["via del gigante","path of the giant"].includes(c.sub))??null;
export const giantElements=["acido","freddo","fuoco","tuono","fulmine"];
const text=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
const int=(v,min,max)=>String(v??"").trim()!==""&&Number.isInteger(Number(v))&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const dist=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const empty=()=>({version:1,language:"",cantrip:"",size:"",room:false,infusion:null,last:null});
const patch=s=>({gigante_barbaro_gioco:s});
export function giantState(a){
 const s=a.gigante_barbaro_gioco;if(s==null)return empty();
 if(s.version!==1||typeof s.language!=="string"||s.language.length>100||!["","artificio druidico","taumaturgia"].includes(s.cantrip)||!["","large","huge"].includes(s.size)||typeof s.room!=="boolean"||s.infusion&&(!text(s.infusion.id)||!text(s.infusion.name)||!giantElements.includes(s.infusion.element)))throw Error("Registro Via del Gigante non riconosciuto.");
 return s;
}
export function giantRaging(a,refs=[]){return Boolean(giantBarbarian(a,refs)&&a.privilegi_classe_gioco?.active?.rage&&!activePolymorph(a)&&!activeWildForm(a));}
const able=a=>!classIncapacitated(a)&&!activePolymorph(a)&&!activeWildForm(a);
export function giantReach(a,refs=[]){return giantRaging(a,refs)?giantBarbarian(a,refs).level>=14?3:1.5:0;}
export function giantSize(a,refs=[]){return giantRaging(a,refs)&&giantState(a).room?giantState(a).size:null;}
export function giantTraining(a,{language,cantrip}={},refs=[]){
 const c=giantBarbarian(a,refs),s=giantState(a);
 if(!c||s.language||s.cantrip||!text(language)||!["artificio druidico","taumaturgia"].includes(norm(cantrip)))throw Error("Potere del Gigante: una lingua e un trucchetto tra Artificio Druidico e Taumaturgia.");
 const existing=Array.isArray(a.linguaggi)?a.linguaggi:String(a.linguaggi??"").split(/[,;\n]/);
 if(!existing.some(v=>norm(typeof v==="string"?v:v?.nome??v?.name)==="gigante")&&norm(language)!=="gigante")throw Error("Impara Gigante; un’altra lingua è consentita soltanto se lo conosci già.");
 if(existing.some(v=>norm(typeof v==="string"?v:v?.nome??v?.name)===norm(language)))throw Error("La lingua è già conosciuta.");
 return patch({...s,language:language.trim(),cantrip:norm(cantrip)});
}
export const giantLanguage=(a,refs=[])=>giantBarbarian(a,refs)?giantState(a).language:"";
export function giantCantrip(a,card,options={}){
 const c=giantBarbarian(a,options.sourceRefs),s=giantState(a);
 return Boolean(c&&s.cantrip===norm(card?.name)&&reviewedSpellCandidates(card,options.catalog).some(r=>Number(r.attributes?.livello)===0));
}
function held(a,w){
 const entries=equipmentState(a);
 return ["main","off"].some(k=>entries[k]?.type==="weapon"&&(norm(entries[k].name)===norm(w.name)||entries[k].reference_id===w.id||entries[k].card_id===w.id))||Boolean(w.pactWeapon&&["main","off"].includes(w.pactSlot));
}
export function giantHeldWeapons(a,catalog,refs=[]){const c=giantBarbarian(a,refs);return c&&catalog?.edition==="2014"?ownedWeapons(a,catalog,c).filter(w=>held(a,w)):[];}
export function giantRageStart(a,input={},refs=[]){
 const c=giantBarbarian(a,refs);if(!c)return {};
 const s=giantState(a),size=input.giantSize??(c.level>=14?"":"large"),room=input.giantRoom;
 if(typeof room!=="boolean"||room&&(!["large","huge"].includes(size)||size==="huge"&&c.level<14))throw Error("Caos del Gigante: registra lo spazio effettivo e la taglia consentita.");
 let infusion=null;
 if(input.giantWeaponId){
  const w=giantHeldWeapons(a,input.catalog,refs).find(x=>x.id===input.giantWeaponId);
  if(c.level<6||!w||!giantElements.includes(input.giantElement))throw Error("Mannaia Elementale: scegli un’arma effettivamente impugnata e un tipo di danno consentito.");
  infusion={id:w.id,name:w.name,element:input.giantElement};
 }
 return patch({...s,size:room?size:"",room,infusion,last:null});
}
export function giantInfusedWeapon(a,w,refs=[]){
 if(!w||!giantRaging(a,refs))return w;
 const i=giantState(a).infusion;if(!i||w.id!==i.id||!held(a,w))return w;
 return {...w,damageType:i.element,thrown:true,giantInfused:true,giantRangeNormal:6,giantRangeLong:18};
}
export function giantChangeElement(a,{element}={},catalog,refs=[]){
 const s=giantState(a);
 if(!giantRaging(a,refs)||!able(a)||actionBlock(a,"bonus")||!s.infusion||!giantElements.includes(element)||element===s.infusion.element||!giantHeldWeapons(a,catalog,refs).some(w=>w.id===s.infusion.id))throw Error("Mannaia Elementale: azione bonus, arma infusa impugnata e nuovo tipo.");
 return {...consumeTurnAction(a,"bonus"),...patch({...s,infusion:{...s.infusion,element}})};
}
export function giantThrownRage(a,w,input,refs=[]){return Boolean(giantRaging(a,refs)&&w?.thrown&&input.mode==="ranged"&&input.ability==="for");}
export function giantCleaveDice(a,w,outcome,refs=[]){const c=giantBarbarian(a,refs);return Boolean(c?.level>=6&&giantRaging(a,refs)&&w?.giantInfused&&held(a,w)&&["hit","critical"].includes(outcome))?(c.level>=14?2:1)*(outcome==="critical"?2:1):0;}
export function giantCleaveDamage(a,w,outcome,rolls,refs=[]){
 const count=giantCleaveDice(a,w,outcome,refs);if(!count&&rolls===undefined)return null;
 if(!count||!Array.isArray(rolls)||rolls.length!==count||rolls.some(v=>int(v,1,6)===null))throw Error("Mannaia Elementale: registra "+count+"d6 effettivi dell’arma infusa.");
 return {dice:count,total:rolls.reduce((n,x)=>n+Number(x),0),type:w.damageType};
}
export function giantForce(a,v={},refs=[]){
 const c=giantBarbarian(a,refs),s=giantState(a),str=int(a.for,1,30),level=int(a.livello,1,20),sizes=["tiny","small","medium","large"];
 if(!c||c.level<10||!giantRaging(a,refs)||!able(a)||actionBlock(a,"bonus")||!text(v.target)||!sizes.slice(0,c.level>=14?4:3).includes(v.targetSize)||!dist(v.distance,1.5+giantReach(a,refs))||!text(v.destination)||!dist(v.destinationDistance,9)||v.visible!==true||v.free!==true||typeof v.willing!=="boolean"||str===null||level===null)throw Error("Forza Motrice: azione bonus in Ira, creatura della taglia consentita entro portata, spazio libero visibile entro 9 m.");
 const dc=8+2+Math.floor((level-1)/4)+Math.floor((str-10)/2);let result=null;
 if(!v.willing){const one=int(v.d1,1,20),two=int(v.d2,1,20),m=int(v.modifier,-30,30),mode=v.mode??"normal";if(one===null||m===null||!["normal","advantage","disadvantage"].includes(mode)||mode!=="normal"&&two===null)throw Error("Creatura non consenziente: TS Forza effettivo.");const total=(mode==="advantage"?Math.max(one,two):mode==="disadvantage"?Math.min(one,two):one)+m;result={total,dc,success:total>=dc};}
 const moved=!result?.success;
 let fall=null;if(moved){if(typeof v.supported!=="boolean")throw Error("Indica se lo spazio di arrivo sorregge la creatura.");if(!v.supported){if(!dist(v.fallDistance,9999))throw Error("Registra la caduta effettiva.");const n=Math.min(20,Math.floor(Number(v.fallDistance)/3));if(!Array.isArray(v.fallRolls)||v.fallRolls.length!==n||v.fallRolls.some(x=>int(x,1,6)===null))throw Error("Registra "+n+"d6 della caduta.");fall={distance:Number(v.fallDistance),damage:v.fallRolls.reduce((t,x)=>t+Number(x),0),prone:true};}}
 return {...consumeTurnAction(a,"bonus"),...patch({...s,last:{kind:"force",target:v.target.trim(),moved,save:result,destination:moved?v.destination.trim():null,fall}})};
}
export function endGiantRage(a){if(a.gigante_barbaro_gioco==null)return {};return patch({...giantState(a),size:"",room:false,infusion:null});}
