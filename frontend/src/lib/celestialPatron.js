import {turnState} from "./turnActions";
import {gameClassContexts,classFeatures,featurePool,adjustClassPool,classState} from "./classFeatures";
import {deathSaveOptions} from "./deathSaves";
import {normalizeRuleName as norm} from "./transformationState";
import {gameVitals} from "./characterPlay";
import {activePolymorph} from "./shapechanger";
import {reviewedSpellCandidates} from "./verifiedSpellMechanics";
export const celestialPatron=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="warlock"&&c.edition==="2014"&&["il celestiale","celestial"].includes(c.sub))??null;
// Owner Xanathar 2014 p.58: these are Warlock cantrips and do not count toward ordinary selections.
export function celestialGrantedCantrip(a,card,options={}){return Boolean(celestialPatron(a,options.sourceRefs)&&["0","trucchetto"].includes(String(card?.attributes?.livello??"").trim().toLowerCase())&&["luce","light","fiamma sacra","sacred flame"].includes(norm(card?.name))&&reviewedSpellCandidates(card,options.catalog).length);}
const text=v=>typeof v==="string"&&v.trim().length>0&&v.length<=100;
const charisma=(a,dynamic)=>{const s=Number(dynamic?.status==="ready"?dynamic.scores?.car??a.car:a.car);return Number.isInteger(s)&&s>=1&&s<=30?Math.floor((s-10)/2):null;};
export function radiantSoulBonus(a,type,refs=[],dynamic){
 const c=celestialPatron(a,refs),m=charisma(a,dynamic);
 return c?.level>=6&&m!==null&&!activePolymorph(a)&&["radioso","fuoco"].includes(norm(type))?m:null;
}
export function celestialState(a){
 const s=a.patrono_celestiale_gioco;
 if(s==null)return {version:1,ready:false,recipients:[],vengeance:null};
 if(s.version!==1||typeof s.ready!=="boolean"||!Array.isArray(s.recipients)||s.recipients.length>5||s.recipients.some(r=>!text(r.name)||!Number.isInteger(r.amount)||r.amount<0||r.amount>20)||s.vengeance!==null&&(!Number.isInteger(s.vengeance.healed)||!Number.isInteger(s.vengeance.damage)||!Array.isArray(s.vengeance.targets)||s.vengeance.targets.some(t=>!text(t.name))))throw Error("Registro Patrono Celestiale non riconosciuto.");
 return s;
}
export function restCelestial(a,refs=[]){
 if(celestialPatron(a,refs)?.level<10||!celestialPatron(a,refs))return {};
 return {patrono_celestiale_gioco:{...celestialState(a),ready:true,recipients:[]}};
}
export function celestialRecipients(a,targets,refs=[],dynamic){
 const c=celestialPatron(a,refs),s=celestialState(a),rest=classState(a),mod=charisma(a,dynamic);
 if(!c||c.level<10||!s.ready||!rest.short&&!rest.long||mod===null||!Array.isArray(targets)||targets.length>5||new Set(targets.map(t=>norm(t?.name))).size!==targets.length||targets.some(t=>!text(t?.name)||t.visible!==true))throw Error("Scegli fino a cinque creature distinte visibili alla fine del riposo.");
 const amount=Math.max(0,Math.floor(c.level/2)+mod);
 return {patrono_celestiale_gioco:{...s,ready:false,recipients:targets.map(t=>({name:t.name.trim(),amount}))}};
}
export function vengeanceInfo(a,refs=[],dynamic){
 const c=celestialPatron(a,refs);if(!c||c.level<14)return null;
 const f=classFeatures(a,refs).find(r=>r.id==="searing-vengeance"),pool=featurePool(a,f),death=deathSaveOptions(a,refs,dynamic),hp=gameVitals(a),mod=charisma(a,dynamic);
 return {feature:f,pool,ready:Boolean(pool.available&&death?.ready&&hp.max>0&&!activePolymorph(a)&&mod!==null),healing:Math.floor(hp.max/2),modifier:mod};
}
export function searingVengeance(a,{roll,stand=false,targets=[]}={},refs=[],dynamic){
 const info=vengeanceInfo(a,refs,dynamic),die=Number(roll);
 if(!info?.ready||typeof stand!=="boolean"||!Array.isArray(targets)||targets.length>30||new Set(targets.map(t=>norm(t?.name))).size!==targets.length||targets.some(t=>!text(t?.name)||String(t.distance??"").trim()===""||!Number.isFinite(Number(t.distance))||Number(t.distance)<0||Number(t.distance)>9)||targets.length&&(String(roll??"").trim()===""||!Number.isInteger(die)||die<2||die>16))throw Error("Vendetta Incandescente sostituisce il tiro contro morte all’inizio del turno e colpisce solo creature scelte entro 9 m.");
 const s=celestialState(a),damage=targets.length?Math.max(0,die+info.modifier):0;
 const conditions=a.effetti_attivi;
 return {...adjustClassPool(a,info.feature,1),pf_attuali:String(Math.max(1,info.healing)),tiri_salvezza_morte:null,
 ...(Array.isArray(conditions)?{effetti_attivi:conditions.filter(r=>r.kind!=="condition"||!["incosciente","privo di sensi","unconscious"].includes(norm(r.name))&&!(stand&&["prono","prona","prone"].includes(norm(r.name))))}:{}),
 patrono_celestiale_gioco:{...s,vengeance:{round:turnState(a).round,healed:Math.max(1,info.healing),damage,targets:targets.map(t=>({name:t.name.trim(),distance:Number(t.distance),blindedUntil:"end-turn"})),stood:stand}}};
}
