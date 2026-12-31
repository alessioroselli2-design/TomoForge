import {clericDomain} from "./clericDomainRules";
import {classState,classIncapacitated} from "./classFeatures";
import {normalizeRuleName as norm} from "./transformationState";
import {activePolymorph} from "./shapechanger";
import {equipmentState,equipmentInventory} from "./characterEquipment";
const text=v=>typeof v==="string"&&v.trim()&&v.length<=200;
export function forgeBlessingState(a){
 const s=a.benedizione_forgia_gioco;
 if(s==null)return null;
 if(s.version!==1||!text(s.cardId)||!text(s.name)||!["weapon","armor"].includes(s.kind))throw Error("Benedizione della Forgia salvata non riconosciuta.");
 return s;
}
export function forgeTargets(a,dynamic,catalog,refs=[]){
 const c=clericDomain(a,refs);
 if(c?.domain!=="forge"||catalog?.edition!=="2014"||dynamic?.status!=="ready")return [];
 const entries=Object.values(equipmentState(a)),inventory=equipmentInventory(a),records=[...(catalog.weapons||[]).map(r=>({...r,kind:"weapon"})),...(catalog.gear||[])];
 return (dynamic.rows||[]).filter(r=>["weapon","armor"].includes(r.kind)&&r.mundaneCandidate===true&&entries.some(e=>e.card_id===r.card_id)&&records.some(m=>m.source?.edition==="2014"&&m.kind===r.kind&&(norm(m.name)===norm(r.name)||m.kind==="armor"&&norm("armatura di "+m.name)===norm(r.name)))&&!inventory.some(i=>typeof i==="object"&&(i.card_id===r.card_id||norm(i.nome??i.name)===norm(r.name))&&(i.magico===true||i.magical===true)));
}
export function blessForgeItem(a,id,dynamic,catalog,refs=[]){
 const row=forgeTargets(a,dynamic,catalog,refs).find(r=>r.card_id===id);
 if(!row||!classState(a).long||forgeBlessingState(a)||classIncapacitated(a)||activePolymorph(a))throw Error("Al termine del riposo lungo, scegli una sola arma o armatura non magica verificata.");
 return {benedizione_forgia_gioco:{version:1,cardId:row.card_id,name:row.name,kind:row.kind}};
}
export function forgeBlessedItem(a,entry,kind,refs=[]){
 const c=clericDomain(a,refs),s=forgeBlessingState(a);
 return Boolean(c?.domain==="forge"&&s&&s.kind===kind&&s.cardId===entry?.card_id&&norm(s.name)===norm(entry?.name)&&a.tiri_salvezza_morte?.status!=="dead");
}
export function forgeRest(a,rest){
 return rest==="lungo"&&a.benedizione_forgia_gioco!=null?{benedizione_forgia_gioco:null}:{};
}
export function forgeDeath(a){
 return a.benedizione_forgia_gioco!=null?{benedizione_forgia_gioco:null}:{};
}
