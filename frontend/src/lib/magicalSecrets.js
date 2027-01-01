import {spellRecordMatches,legacyAmbiguousRecord} from "./spellIdentityRules";
// Explicit, historical 2014 Bard grants, not shared multiclass caster level.
// Each grant has two choices and its own maximum tier. Lore's additional
// choices never count against the normal known-spell or cantrip columns.
import {gameClassContexts,optionalSpellListsEnabled} from "./classFeatures";
import {normalizeRuleName as norm} from "./transformationState";
const key=v=>norm(v).replace(/[^a-z0-9]+/g," ").trim();
const list=value=>Array.isArray(value)?value:typeof value==="string"?value.split(/[,;\n]/).map(s=>s.trim()).filter(Boolean):[];
const levelOf=card=>{const s=String(card?.attributes?.livello??card?.spellLevel??"").trim().toLowerCase();return s==="trucchetto"?0:/^\d$/.test(s)?Number(s):null;};
const nameOf=r=>typeof r==="string"?r:r?.nome??r?.name;
const spellMatches=(r,name,level)=>key(nameOf(r))===key(name)&&Number(r.livello_incantesimo)===level;
export function magicalSecretsGrants(a,refs=[]){
 const bard=gameClassContexts(a,refs).find(c=>c.id==="bard"&&c.edition==="2014");
 if(!bard)return [];
 return [...(bard.sub==="collegio della sapienza"&&bard.level>=6?[{level:6,max:3,additional:true}]:[]),...[10,14,18].filter(l=>bard.level>=l).map(l=>({level:l,max:l/2,additional:false}))];
}
export function magicalSecretsRecords(a,options={}){
 const grants=magicalSecretsGrants(a,options.sourceRefs);
 if(!grants.length)return [];
 const rows=list(a.incantesimi).filter(r=>r&&typeof r==="object"&&Object.hasOwn(r,"livello_segreti"));
 const used=new Map(),names=new Set(),result=[];
 for(const r of rows){
  const g=grants.find(g=>g.level===r.livello_segreti),name=key(nameOf(r)),level=r.livello_incantesimo;
  if(!g||r.classe_incantatrice!=="bard"||!name||names.has(name+":"+level)||!Number.isInteger(level)||level<0||level>g.max||r.preparato===false||r.prepared===false||(used.get(g.level)||0)>=2)continue;
  if(options.catalog?.edition==="2014"&&!verifiedSecret(a,name,level,options.catalog))continue;
  used.set(g.level,(used.get(g.level)||0)+1);names.add(name+":"+level);result.push({...r,grant:g.level});
 }
 return result;
}
function verifiedSecret(a,name,level,catalog){
 if(catalog?.edition!=="2014")return false;
 const core=(catalog.baseSpellAccess||[]).some(r=>key(r.name)===key(name)&&r.spellLevel===level&&(r.classes?.length||r.optionalClasses?.some(id=>optionalSpellListsEnabled(a,id))));
 return core;
}
export function isMagicalSecret(a,card,level,options={}){
 return magicalSecretsRecords(a,options).some(r=>spellMatches(r,card?.name,level));
}
export function magicalSecretsOptions(a,card,options={}){
 const level=levelOf(card);
 if(level===null||!card?.name||!verifiedSecret(a,card.name,level,options.catalog))return [];
 const rows=magicalSecretsRecords(a,options);
 if(list(a.incantesimi).some(r=>(spellRecordMatches(r,card,options.catalog)||legacyAmbiguousRecord(r,card,options.catalog))&&(typeof r==="string"||!r.classe_incantatrice||r.classe_incantatrice==="bard"))||list(a.incantesimi_preparati).some(r=>(spellRecordMatches(r,card,options.catalog)||legacyAmbiguousRecord(r,card,options.catalog))&&(typeof r==="string"||!r.classe_incantatrice||r.classe_incantatrice==="bard"))||list(a.trucchetti).some(r=>(spellRecordMatches(r,card,options.catalog)||legacyAmbiguousRecord(r,card,options.catalog))&&(typeof r==="string"||!r.classe_incantatrice||r.classe_incantatrice==="bard")))return [];
 return magicalSecretsGrants(a,options.sourceRefs).map(g=>({...g,used:rows.filter(r=>r.grant===g.level).length})).filter(g=>g.used<2&&level<=g.max);
}
export function learnMagicalSecret(a,card,grant,options={}){
 if(card?.type!=="spell"||!card.id||!magicalSecretsOptions(a,card,options).some(g=>g.level===grant))throw Error("Scelta di Segreti Magici non disponibile per questo livello di Bardo.");
 if(a.incantesimi!=null&&!Array.isArray(a.incantesimi)&&typeof a.incantesimi!=="string")throw Error("Grimorio non riconosciuto.");
 return {incantesimi:[...list(a.incantesimi),{nome:card.name,classe_incantatrice:"bard",livello_incantesimo:levelOf(card),livello_segreti:grant,...(card.referenceOnly&&card.reference_ids?.[0]?{reference_id:card.reference_ids[0]}:{card_id:card.id})}]};
}
