import {gameClassContexts,classState} from "./classFeatures";
import {equipmentInventory,equipmentState} from "./characterEquipment";
import {normalizeRuleName as norm} from "./transformationState";
export const artificerLevel=(attrs,refs=[])=>gameClassContexts(attrs,refs).find(c=>c.id==="artificer"&&c.edition==="2014")?.level??0;
export function infusionLimits(attrs,refs=[]){
 const l=artificerLevel(attrs,refs);
 return {level:l,known:l<2?0:l>=18?12:l>=14?10:l>=10?8:l>=6?6:4,active:l<2?0:l>=18?6:l>=14?5:l>=10?4:l>=6?3:2};
}
const text=v=>typeof v==="string"&&v.trim().length>0&&v.length<=200;
export function infusionState(attrs){
 const s=attrs.infusioni_artefice;
 if(s==null)return {version:1,known:[],active:[],replacedAt:0};
 if(s.version!==1||!Array.isArray(s.known)||!Array.isArray(s.active)||s.known.length>24||s.active.length>10||new Set(s.known).size!==s.known.length||!s.known.every(text)||!Number.isInteger(s.replacedAt)||s.active.some(r=>!r||!text(r.key)||!text(r.target)||!text(r.name)||!text(r.item)||!s.known.includes(r.key))||new Set(s.active.map(r=>r.target)).size!==s.active.length||new Set(s.active.map(r=>r.key)).size!==s.active.length)throw Error("Infusioni salvate non riconosciute.");
 return s;
}
const patch=s=>({infusioni_artefice:s});
function replicaMaterial(name){
 const n=norm(name);
 const starts={anello:"ring",bacchetta:"wand",bracciali:"bracelet",borsa:"bag",copricapo:"helmet",corda:"rope",giara:"jar",occhiali:"glasses",pietre:"stones",flauto:"flute",guanti:"gloves",lanterna:"lantern",lenti:"glasses",mantello:"cloak",stivali:"boots",cappello:"hat",collana:"necklace",elmo:"helmet",faretra:"quiver",fascia:"headband",fermaglio:"brooch",medaglione:"necklace",pantofole:"slippers",talismano:"necklace",amuleto:"necklace",cintura:"belt",corno:"horn",gemma:"gem",manette:"manacles"};
 return starts[n.split(" ")[0]]||null;
}
export function infusionOptions(attrs,catalog,refs=[]){
 const l=artificerLevel(attrs,refs);
 if(l<2||catalog?.edition!=="2014")return [];
 const all=(catalog.infusions||[]).filter(r=>r.source?.edition==="2014"&&r.level<=l&&r.target!=="replica");
 const replica=(catalog.infusions||[]).find(r=>r.target==="replica"&&r.source?.edition==="2014");
 const options=all.map(r=>({...r,optionKey:r.key}));
 if(replica)for(const r of catalog.replicas||[])if(r.source?.edition==="2014"&&r.level<=l)options.push({...r,key:"replica:"+norm(r.name),optionKey:"replica:"+norm(r.name),target:replicaMaterial(r.name)||"unverified",name:"Replica · "+r.name});
 return Array.from(new Map(options.map(r=>[r.optionKey,r])).values());
}
export function learnInfusion(attrs,catalog,key,replace="",refs=[]){
 const limits=infusionLimits(attrs,refs),s=infusionState(attrs);
 const choice=infusionOptions(attrs,catalog,refs).find(r=>r.optionKey===key);
 if(!choice||s.known.includes(key))throw Error("Infusione non disponibile o già conosciuta.");
 if(replace){
  if(!s.known.includes(replace)||s.replacedAt>=limits.level)throw Error("Puoi sostituire una sola infusione per livello da Artefice.");
  return patch({...s,known:s.known.map(k=>k===replace?key:k),active:s.active.filter(r=>r.key!==replace),replacedAt:limits.level});
 }
 if(s.known.length>=limits.known)throw Error("Limite infusioni conosciute raggiunto.");
 return patch({...s,known:[...s.known,key]});
}
const materials={"anello":"ring","elmo":"helmet","stivali":"boots","veste":"robe","bacchetta":"wand","verga":"rod","bastone":"staff","gemma":"gem","cristallo":"gem","bracciali":"bracelet","borsa":"bag","copricapo":"helmet","corda":"rope","giara":"jar","occhiali":"glasses","pietre":"stones","flauto":"flute","guanti":"gloves","lanterna":"lantern","lenti":"glasses","mantello":"cloak","cappello":"hat","collana":"necklace","faretra":"quiver","fascia":"headband","fermaglio":"brooch","medaglione":"necklace","pantofole":"slippers","talismano":"necklace","amuleto":"necklace","cintura":"belt","corno":"horn","manette":"manacles"};
export function infusionTargets(attrs,catalog){
 const records=[...(catalog?.weapons||[]).map(r=>({...r,kind:"weapon"})),...(catalog?.gear||[])];
 const inventory=equipmentInventory(attrs),active=Object.values(equipmentState(attrs));
 const entries=inventory.map((entry,i)=>typeof entry==="string"?{name:entry,stable:"inventory:"+i+":"+entry}:{...entry,name:entry?.nome||entry?.name,stable:entry?.card_id||"inventory:"+i+":"+(entry?.nome||entry?.name)});
 for(const row of active)if(!entries.some(x=>x.stable===row.card_id||norm(x.name)===norm(row.name)))entries.push({name:row.name,stable:row.card_id});
 return entries.flatMap(row=>{
  if(!text(row.name)||row.magico===true||row.magical===true)return [];
  const n=norm(row.name),matches=records.filter(r=>r.source?.edition==="2014"&&(r.id===row.reference_id||norm(r.name)===n||r.kind==="armor"&&norm("armatura di "+r.name)===n));
  const distinct=Array.from(new Map(matches.map(r=>[r.kind+":"+norm(r.name),r])).values());
  const record=distinct.length===1?distinct[0]:null;
  // Exact generic material names are ordinary objects; no inference from a
  // magic item's name. A gem must include its factual value in the inventory.
  const material=record?.kind||materials[n];
  if(!material)return [];
  const gold=Number(row.valore_mo);
  return [{id:row.stable,name:row.name,kind:material,thrown:record?.thrown===true,ammunition:record?.ammunition===true,value:Number.isFinite(gold)?gold:0}];
 });
}
export function compatibleTarget(option,target){
 if(!option||!target)return false;
 const k=target.kind;
 switch(option.target){
 case "ammunition":return k==="weapon"&&target.ammunition;
 case "thrown":return k==="weapon"&&target.thrown;
 case "defense":return k==="armor"||k==="shield";
 case "armor_robe":return k==="armor"||k==="robe";
 case "focus":return ["wand","staff","rod"].includes(k);
 case "gem":return k==="gem"&&target.value>=100;
 default:return option.target===k;
 }
}
export const resistanceTypes=["Acido","Freddo","Fuoco","Forza","Fulmine","Necrotico","Veleno","Psichico","Radioso","Tuono"];
export function applyInfusion(attrs,catalog,key,targetId,choice="",refs=[]){
 const s=infusionState(attrs),limits=infusionLimits(attrs,refs),option=infusionOptions(attrs,catalog,refs).find(r=>r.optionKey===key);
 if(!classState(attrs).long)throw Error("Puoi infondere oggetti al termine del riposo lungo.");
 if(!option||!s.known.includes(key))throw Error("Infusione non conosciuta.");
 const target=infusionTargets(attrs,catalog).find(r=>r.id===targetId);
 if(!compatibleTarget(option,target))throw Error("Oggetto non compatibile, non verificato o materiale mancante.");
 if(s.active.some(r=>r.target===targetId))throw Error("Oggetto già infuso: ogni oggetto può contenere una sola infusione.");
 if(option.key==="armatura resistente"&&!resistanceTypes.includes(choice))throw Error("Scegli il tipo di danno resistito.");
 const active=s.active.filter(r=>r.key!==key);
 // When the maximum is exceeded the oldest infusion ends.
 while(active.length>=limits.active)active.shift();
 const item={key,target:targetId,name:option.name,item:target.name,attune:option.attune===true,...(option.key==="armatura resistente"?{resistance:choice}:{})};
 return patch({...s,active:[...active,item]});
}
export function infusionBonus(row,attrs,refs=[]){
 const l=artificerLevel(attrs,refs),enhancement=l>=10?2:1;
 return ["arma migliorata","difesa potenziata","focus arcano potenziato"].includes(row.key)?enhancement:["arma splendente","colpo ripetuto","ritorno dell arma","scudo repellente"].includes(row.key)?1:0;
}
