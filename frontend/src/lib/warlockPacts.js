import {gameClassContexts,classState,classFeatures,featurePool,adjustClassPool} from "./classFeatures";
import {normalizeRuleName as norm} from "./transformationState";
import {knownInvocations} from "./warlockInvocations";
const key=v=>norm(v).replace(/[^a-z0-9]+/g," ").trim();
const list=value=>Array.isArray(value)?value:typeof value==="string"?value.split(/[,;\n]/).map(s=>s.trim()).filter(Boolean):[];
const levelOf=card=>{const s=String(card?.attributes?.livello??card?.spellLevel??"").trim().toLowerCase();return s==="trucchetto"?0:/^\d$/.test(s)?Number(s):null;};
const nameOf=r=>typeof r==="string"?r:r?.nome??r?.name;
export const pactDefinitions=[{id:"chain",name:"Patto della Catena"},{id:"blade",name:"Patto della Lama"},{id:"tome",name:"Patto del Tomo"},{id:"talisman",name:"Patto del Talismano"}];
export function warlockPactLevel(a,refs=[]){return gameClassContexts(a,refs).find(c=>c.id==="warlock"&&c.edition==="2014")?.level??0;}
export function warlockPact(a,refs=[]){
 if(warlockPactLevel(a,refs)<3)return null;
 const saved=classState(a).items["warlock-pact"]??[];
 if(saved.length>1||saved.some(k=>!pactDefinitions.some(d=>d.id===k)))throw Error("Dono del Patto salvato non riconosciuto.");
 return saved[0]??null;
}
export function pactOptions(a,catalog,refs=[]){
 if(warlockPactLevel(a,refs)<3||catalog?.edition!=="2014")return [];
 return pactDefinitions.filter(d=>d.id!=="talisman"||(catalog.featureInventory||[]).some(r=>key(r.name)==="patto del talismano"&&r.source?.edition==="2014"));
}
export function chooseWarlockPact(a,catalog,id,refs=[]){
 if(warlockPact(a,refs)||!pactOptions(a,catalog,refs).some(d=>d.id===id))throw Error("Dono del Patto non disponibile o già scelto.");
 const s=classState(a);return {privilegi_classe_gioco:{...s,items:{...s.items,"warlock-pact":[id]}}};
}
function verifiedCantrip(card,catalog){
 return levelOf(card)===0&&catalog?.edition==="2014"&&(catalog.baseSpellAccess||[]).some(r=>key(r.name)===key(card?.name)&&r.spellLevel===0&&r.classes?.length);
}
export function tomeCantrips(a,refs=[]){
 if(warlockPact(a,refs)!=="tome")return [];
 return [...new Set(classState(a).items["warlock-tome-cantrips"]??[])].slice(0,3);
}
export function isTomeCantrip(a,card,options={}){
 return levelOf(card)===0&&tomeCantrips(a,options.sourceRefs).includes(key(card?.name))&&(options.catalog?verifiedCantrip(card,options.catalog):true);
}
export function tomeCantripAvailable(a,card,options={}){
 return warlockPact(a,options.sourceRefs)==="tome"&&verifiedCantrip(card,options.catalog)&&tomeCantrips(a,options.sourceRefs).length<3&&!tomeCantrips(a,options.sourceRefs).includes(key(card.name))&&!list(a.incantesimi).concat(list(a.trucchetti)).some(r=>key(nameOf(r))===key(card.name)&&(typeof r==="string"||!r.classe_incantatrice||r.classe_incantatrice==="warlock"));
}
export function learnTomeCantrip(a,card,options={}){
 if(!tomeCantripAvailable(a,card,options))throw Error("Trucchetto del Tomo non disponibile o scelte esaurite.");
 const s=classState(a);return {privilegi_classe_gioco:{...s,items:{...s.items,"warlock-tome-cantrips":[...tomeCantrips(a,options.sourceRefs),key(card.name)]}}};
}
const ritualReference=(card,catalog)=>{
 const level=levelOf(card);
 if(!level||catalog?.edition!=="2014")return null;
 const rows=[...(catalog.baseSpells||[]),...(catalog.subclassSpells||[])].filter(r=>key(r.name)===key(card.name)&&levelOf(r)===level);
 const yes=r=>r.attributes?.rituale===true||["si","true","yes"].includes(key(r.attributes?.rituale));
 const no=r=>r.attributes?.rituale===false||["no","false"].includes(key(r.attributes?.rituale));
 return rows.some(no)?null:rows.find(yes)??null;
};
function ritualRecords(a){
 return list(a.incantesimi).filter(r=>r&&typeof r==="object"&&r.classe_incantatrice==="warlock"&&r.preparato===false&&["ritual-free","ritual-copy"].includes(r.origine_pattoo)&&Number.isInteger(r.livello_incantesimo)&&r.livello_incantesimo>0);
}
export function tomeRitualPlan(a,card,options={}){
 if(warlockPact(a,options.sourceRefs)!=="tome"||!knownInvocations(a,options.sourceRefs).includes("ancient-secrets"))return null;
 const ref=ritualReference(card,options.catalog),level=levelOf(card),cap=Math.ceil(warlockPactLevel(a,options.sourceRefs)/2);
 if(!ref||level>cap)return null;
 const rows=ritualRecords(a),already=rows.some(r=>key(nameOf(r))===key(card.name)&&r.livello_incantesimo===level);
 const freeUsed=rows.filter(r=>r.origine_pattoo==="ritual-free"&&r.livello_incantesimo===1).length;
 return {already,canFree:level===1&&freeUsed<2,freeUsed,level,hours:2*level,gp:50*level};
}
export function learnTomeRitual(a,card,options={}){
 const plan=tomeRitualPlan(a,card,options),mode=options.ritualOrigin??"ritual-free";
 if(!plan||plan.already||!["ritual-free","ritual-copy"].includes(mode)||mode==="ritual-free"&&!plan.canFree||mode==="ritual-copy"&&options.copyCompleted!==true)throw Error("Rituale non disponibile nel Libro degli Antichi Segreti.");
 return {incantesimi:[...list(a.incantesimi),{nome:card.name,classe_incantatrice:"warlock",livello_incantesimo:plan.level,preparato:false,prepared:false,origine_pattoo:mode,...(card.referenceOnly&&card.reference_ids?.[0]?{reference_id:card.reference_ids[0]}:{card_id:card.id})}]};
}
export function pactRitualAvailable(a,card,options={}){
 if(!card||!ritualReference(card,options.catalog))return false;
 return warlockPact(a,options.sourceRefs)==="chain"&&key(card.name)==="trova famiglio"&&levelOf(card)===1||Boolean(tomeRitualPlan(a,card,options)?.already);
}

export function talismanWearer(a,refs=[]){
 if(warlockPact(a,refs)!=="talisman")return null;
 const stored=classState(a).items["warlock-talisman-wearer"]??[];
 if(stored.length>1||stored.some(k=>!["self","other","away"].includes(k)))throw Error("Portatore del talismano non riconosciuto.");
 return stored[0]??"self";
}
export function setTalismanWearer(a,wearer,refs=[]){
 if(!talismanWearer(a,refs)||!["self","other","away"].includes(wearer))throw Error("Talismano non disponibile.");
 const s=classState(a);return {privilegi_classe_gioco:{...s,items:{...s.items,"warlock-talisman-wearer":[wearer]}}};
}
export function resolveExternalTalisman(a,{total,dc,die}={},refs=[]){
 const f=classFeatures(a,refs).find(r=>r.id==="talisman"),n=Number(total),target=Number(dc),d=Number(die);
 if(talismanWearer(a,refs)!=="other"||!f||featurePool(a,f).available<1)throw Error("Talismano non disponibile per un altro portatore.");
 if(total==null||dc==null||die==null||total===""||dc===""||die===""||!Number.isInteger(n)||!Number.isInteger(target)||target<1||target>99||n>=target||!Number.isInteger(d)||d<1||d>4)throw Error("Registra una prova fallita e il d4 reale.");
 return {patch:adjustClassPool(a,f,1),total:n+d,success:n+d>=target};
}
