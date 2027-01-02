import {heldArtificerTool} from "./artificerTools";
import {activeWildForm} from "./wildShapeRules";
import {activePolymorph} from "./shapechanger";
import {effectiveAbilityModifier} from "./effectiveAbility";
import {armorParts,armorerState} from "./artificerArmorSmith";
import {forgeBlessingState} from "./clericForge";
import {actionBlock,consumeTurnAction} from "./turnActions";
import {gameNumber,pendingConcentration} from "./characterPlay";
import {classIncapacitated} from "./classFeatures";
import {gameClassContexts,classState} from "./classFeatures";
import {equipmentInventory,equipmentState} from "./characterEquipment";
import {normalizeRuleName as norm} from "./transformationState";
export const artificerLevel=(attrs,refs=[])=>gameClassContexts(attrs,refs).find(c=>c.id==="artificer"&&c.edition==="2014")?.level??0;
export function infusionLimits(attrs,refs=[]){
 const l=artificerLevel(attrs,refs);
 const base=l<2?0:l>=18?6:l>=14?5:l>=10?4:l>=6?3:2,extra=armorParts(attrs,refs).length?2:0;return {level:l,known:l<2?0:l>=18?12:l>=14?10:l>=10?8:l>=6?6:4,active:base+extra,...(extra?{base,armorExtra:extra}:{})};
}
const text=v=>typeof v==="string"&&v.trim().length>0&&v.length<=200;
export function infusionState(attrs){
 const s=attrs.infusioni_artefice;
 if(s==null)return {version:1,known:[],active:[],replacedAt:0};
 if(s.version!==1||!Array.isArray(s.known)||!Array.isArray(s.active)||s.known.length>24||s.active.length>10||new Set(s.known).size!==s.known.length||!s.known.every(text)||!Number.isInteger(s.replacedAt)||s.active.some(r=>!r||!text(r.key)||!text(r.target)||!text(r.name)||!text(r.item)||!s.known.includes(r.key))||new Set(s.active.map(r=>r.target)).size!==s.active.length||new Set(s.active.map(r=>r.key)).size!==s.active.length)throw Error("Infusioni salvate non riconosciute.");
 return s;
}
const chargeCap={"anello ricarica incantesimi":1,"arma splendente":4,"armatura della forza magica":6,"mente acuta":4,"scudo repellente":4};
const patch=s=>({infusioni_artefice:s});
// The original rule preserves mundane contents when an infusion ends. The
// sheet records the exact terminated object, not invented contents or a
// mutation of another creature's inventory.
export function infusionEndingState(state,active,reason){
 const ended=state.active.filter(old=>!active.some(r=>r.key===old.key&&r.target===old.target)).map(r=>({key:r.key,target:r.target,name:r.name,item:r.item,reason:typeof reason==="function"?reason(r):reason}));
 return {...state,active,...(ended.length?{lastEnded:ended}:{})};
}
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
 if(replica)for(const r of catalog.replicas||[])if(r.source?.edition==="2014"&&r.level<=l)options.push({...r,key:"replica:"+norm(r.name),optionKey:"replica:"+norm(r.name),target:r.target||replicaMaterial(r.name)||"unverified",name:"Replica · "+r.name});
 return Array.from(new Map(options.map(r=>[r.optionKey,r])).values());
}
export function learnInfusion(attrs,catalog,key,replace="",refs=[]){
 const limits=infusionLimits(attrs,refs),s=infusionState(attrs);
 const choice=infusionOptions(attrs,catalog,refs).find(r=>r.optionKey===key);
 if(!choice||s.known.includes(key))throw Error("Infusione non disponibile o già conosciuta.");
 if(replace){
  if(!s.known.includes(replace)||s.replacedAt>=limits.level)throw Error("Puoi sostituire una sola infusione per livello da Artefice.");
  return patch({...infusionEndingState(s,s.active.filter(r=>r.key!==replace),"knowledge"),known:s.known.map(k=>k===replace?key:k),replacedAt:limits.level});
 }
 if(s.known.length>=limits.known)throw Error("Limite infusioni conosciute raggiunto.");
 return patch({...s,known:[...s.known,key]});
}
const materials={"anello":"ring","elmo":"helmet","stivali":"boots","veste":"robe","bacchetta":"wand","verga":"rod","bastone":"staff","gemma":"gem","cristallo":"gem","bracciali":"bracelet","borsa":"bag","copricapo":"helmet","corda":"rope","giara":"jar","occhiali":"glasses","pietre":"stones","flauto":"flute","guanti":"gloves","lanterna":"lantern","lenti":"glasses","mantello":"cloak","cappello":"hat","collana":"necklace","faretra":"quiver","fascia":"headband","fermaglio":"brooch","medaglione":"necklace","pantofole":"slippers","talismano":"necklace","amuleto":"necklace","cintura":"belt","corno":"horn","manette":"manacles","abito":"robe","asta":"rod","bambola":"doll","boccale":"mug","bottiglia":"bottle","candela":"candle","chiave":"key","ciondolo":"necklace","dado":"die","fodero":"sheath","freccia":"ammunition_object","munizione":"ammunition_object","globo":"orb","libro":"book","moneta":"coin","penna":"pen","perla":"pearl","pietra":"stone","pipa":"pipe","rubino":"gem","serratura":"lock","vaso":"pot","vessillo":"banner","protesi":"prosthetic","arto protesico":"prosthetic","arto artificiale":"prosthetic","cornetto acustico":"hearing_horn","frammento del drago eberron":"eberron_shard","frammento del drago di eberron":"eberron_shard","dischetto di metallo":"metal_disk","disco di metallo":"metal_disk","dischetto metallico":"metal_disk","occhio artificiale":"prosthetic_eye","occhio finto":"prosthetic_eye","borsello":"pouch","profumo":"perfume","bottiglietta di profumo":"perfume","strumento musicale":"instrument","fodero per bacchette":"wand_sheath","fodero per bacchetta":"wand_sheath","chiave stilizzata":"key"};
const instrumentKeys=new Set(["ciaramella","cornamusa","corno","dulcimer","flauto","flauto di pan","lira","liuto","tamburo","viola"]);
export function infusionTargets(attrs,catalog,dynamic){
 const records=[...(catalog?.weapons||[]).map(r=>({...r,kind:"weapon"})),...(catalog?.gear||[])];
 const inventory=equipmentInventory(attrs),active=Object.entries(equipmentState(attrs)).map(([slot,entry])=>({...entry,slot}));
 const rawEntries=inventory.map((entry,i)=>typeof entry==="string"?{name:entry,stable:"inventory:"+i+":"+entry}:{...entry,name:entry?.nome||entry?.name,stable:entry?.card_id||"inventory:"+i+":"+(entry?.nome||entry?.name)});
 const byName=(r,rows)=>rows.filter(x=>norm(x.name)===norm(r.name));
 // Keep exact card identities distinct, even with equal printed titles. A
 // lone legacy inventory entry can still represent one equipped card; an
 // ambiguous legacy title must not stand for several distinct cards.
 const entries=rawEntries.filter(r=>!r.stable.startsWith("inventory:")||byName(r,active).length<2&&!(byName(r,active).length&&byName(r,rawEntries).filter(x=>x.stable.startsWith("inventory:")).length>1));
 for(const row of active){
  if(entries.some(x=>x.stable===row.card_id))continue;
  const legacy=byName(row,entries).filter(x=>x.stable.startsWith("inventory:"));
  if(legacy.length===1&&byName(row,active).length===1)continue;
  entries.push({name:row.name,stable:row.card_id});
 }
 const parts=armorParts(attrs),arcane=parts.length?armorerState(attrs).armor:null;
 return [...entries.flatMap(row=>{
  if(arcane&&(row.stable===arcane.id||norm(row.name)===norm(arcane.name)))return [];
  if(!text(row.name)||row.magico===true||row.magical===true||tinkeringState(attrs).some(r=>r.target===row.stable))return [];
  const matchingActive=active.filter(e=>e.card_id===row.stable||row.stable.startsWith("inventory:")&&byName(row,active).length===1&&norm(e.name)===norm(row.name));
  const projection=(dynamic?.rows??[]).find(e=>matchingActive.some(x=>x.card_id===e.card_id));
  if(projection&&(projection.magical===true||projection.requiresAttunement===true||projection.stage||projection.forgeBlessed===true||projection.weaponBonus>0||projection.armorBonus>0||projection.extraAc>0))return [];
  if(matchingActive.length&&dynamic&&["loading","error","partial"].includes(dynamic.status)&&!projection)return [];
  const n=norm(row.name),matches=records.filter(r=>r.source?.edition==="2014"&&(text(row.reference_id)&&r.id===row.reference_id||norm(r.name)===n||r.kind==="armor"&&norm("armatura di "+r.name)===n));
  const distinct=Array.from(new Map(matches.map(r=>[r.kind+":"+norm(r.name),r])).values());
  const record=distinct.length===1?distinct[0]:null;
  // Exact generic material names are ordinary objects; no inference from a
  // magic item's name. A gem must include its factual value in the inventory.
  const instrument=(catalog?.tools??[]).some(t=>t.source?.edition==="2014"&&instrumentKeys.has(norm(t.key??t.name))&&norm(t.name)===n);
  const material=record?.kind||materials[n]||(instrument?"instrument":null);
  if(!material)return [];
  const gold=Number(row.valore_mo);
  return [{id:row.stable,name:row.name,kind:material,thrown:record?.thrown===true,ammunition:record?.ammunition===true,sword:record?.kind==="weapon"&&["spada corta","spada lunga","spadone","scimitarra","stocco"].includes(norm(record.name)),oneHandMelee:record?.kind==="weapon"&&["semplice_mischia","guerra_mischia"].includes(record.category)&&record.twoHanded===false,instrument,value:Number.isFinite(gold)?gold:0,...(matchingActive.length===1?{slot:matchingActive[0].slot}:{})}];
 }),...parts];
}
export function compatibleTarget(option,target){
 if(!option||!target)return false;
 const k=target.kind;
 switch(option.target){
 case "ammunition":return k==="weapon"&&target.ammunition;
 case "sword":return k==="weapon"&&target.sword===true;
 case "one_hand_melee":return k==="weapon"&&target.oneHandMelee===true;
 case "instrument":return k==="instrument"||target.instrument===true;
 case "unverified":return false;
 case "thrown":return k==="weapon"&&target.thrown;
 case "defense":return k==="armor"||k==="shield";
 case "armor_robe":return k==="armor"||k==="robe";
 case "focus":return ["wand","staff","rod"].includes(k);
 case "gem":return k==="gem"&&target.value>=100;
 default:return option.target===k;
 }
}
export const resistanceTypes=["Acido","Freddo","Fuoco","Forza","Fulmine","Necrotico","Veleno","Psichico","Radioso","Tuono"];
export function applyInfusion(attrs,catalog,key,targetId,choice="",refs=[],dynamic){
 const s=infusionState(attrs),limits=infusionLimits(attrs,refs),option=infusionOptions(attrs,catalog,refs).find(r=>r.optionKey===key);
 if(!classState(attrs).long||classIncapacitated(attrs)||activePolymorph(attrs))throw Error("Puoi infondere oggetti al termine del riposo lungo, quando sei in grado di toccarli.");
 if(!option||!s.known.includes(key))throw Error("Infusione non conosciuta.");
 const target=infusionTargets(attrs,catalog,dynamic).find(r=>r.id===targetId);
 if(!compatibleTarget(option,target))throw Error("Oggetto non compatibile, non verificato o materiale mancante.");
 const forge=forgeBlessingState(attrs);
 if(forge&&(forge.cardId===targetId||targetId.startsWith("inventory:")&&norm(forge.name)===norm(target.name)))throw Error("Oggetto già magico per la Benedizione della Forgia.");
 const oldArmor=targetId.endsWith(":chest")?armorerState(attrs).armor:null;
 if(s.active.some(r=>r.target===targetId||oldArmor&&(r.target===oldArmor.id||r.target.startsWith("inventory:")&&norm(r.item)===norm(oldArmor.name))))throw Error("Oggetto già infuso: ogni oggetto può contenere una sola infusione.");
 if(option.key==="armatura resistente"&&!resistanceTypes.includes(choice))throw Error("Scegli il tipo di danno resistito.");
 const active=s.active.filter(r=>r.key!==key);
 // Only the two additional armor-model parts may exceed the ordinary capacity.
 const partIds=new Set(armorParts(attrs,refs).map(r=>r.id));
 if(limits.armorExtra&&!partIds.has(targetId)){const normal=()=>active.filter(r=>!partIds.has(r.target));while(normal().length>=limits.base)active.splice(active.indexOf(normal()[0]),1);}
 while(active.length>=limits.active)active.shift();
 const item={key,target:targetId,name:option.name,item:target.name,attune:option.attune===true,...(option.attunementRestriction?{attunementRestriction:option.attunementRestriction}:{}),...(chargeCap[key]?{charges:chargeCap[key]}:{}),...(option.key==="armatura resistente"?{resistance:choice}:{})};
 return {...patch(infusionEndingState(s,[...active,item],old=>old.key===key?"moved":"limit")),...(key==="servo omuncolo"?{servo_omuncolo_gioco:null}:{})};
}
export function infusionBonus(row,attrs,refs=[]){
 const l=artificerLevel(attrs,refs),enhancement=l>=10?2:1;
 return ["arma migliorata","difesa potenziata","focus arcano potenziato"].includes(row.key)?enhancement:["arma splendente","colpo ripetuto","ritorno dell arma","scudo repellente"].includes(row.key)?1:0;
}

export function attunementCapacity(attrs,refs=[]){const l=artificerLevel(attrs,refs);return l>=18?6:l>=14?5:l>=10?4:3;}
export function infusionAttunedCount(attrs){try{return infusionState(attrs).active.filter(r=>r.attune&&r.attuned===true).length;}catch{return 0;}}
// Only exact source-reviewed item-specific requirements are projected by
// the catalog. Artificer 14 ignores class, race, spell and level requirements,
// not an unrelated creature trait such as a particular Dragonmark.
export function infusionAttunementBlock(attrs,row,refs=[],catalog){
 if(!row?.attune)return "Questo oggetto non richiede sintonia.";
 if(row.attuned)return "";
 if(classIncapacitated(attrs)||activePolymorph(attrs))return "Non puoi entrare in sintonia in questa condizione.";
 const restriction=row.attunementRestriction||infusionOptions(attrs,catalog,refs).find(x=>x.optionKey===row.key)?.attunementRestriction;
 if(restriction){
  const classes=gameClassContexts(attrs,refs),savant=artificerLevel(attrs,refs)>=14,thief=classes.some(c=>c.id==="rogue"&&c.edition==="2014"&&c.sub==="furfante"&&c.level>=13);
  if(restriction==="class:wizard"||restriction==="class:warlock"){
   if(!savant&&!thief&&!classes.some(c=>c.id===restriction.split(":")[1]))return "Sintonia riservata: "+(restriction.endsWith("wizard")?"Mago":"Warlock")+".";
  }else if(restriction==="race:forgiato"){
   if(!savant&&!thief&&!["forgiato","warforged"].some(r=>norm(attrs.razza)===r||norm(attrs.razza).startsWith(r+" ")))return "Sintonia riservata a un Forgiato.";
  }else if(restriction==="spellcaster"){
   if(!savant&&artificerLevel(attrs,refs)<1)return "Sintonia riservata a un incantatore.";
  }else if(restriction==="mark:scrittura"||restriction==="mark:interdizione"){
   const names=[attrs.razza,attrs.sottorazza,...(Array.isArray(attrs.talenti)?attrs.talenti.map(r=>typeof r==="string"?r:r?.nome??r?.name):[])].map(v=>norm(v).replace(/[’']/g," "));
   const mark=restriction.endsWith("scrittura")?"marchio della scrittura":"marchio dell interdizione";
   if(!names.some(n=>n===mark||n.endsWith(" "+mark)))return "Sintonia riservata a chi possiede il "+(restriction.endsWith("scrittura")?"Marchio della Scrittura":"Marchio dell’Interdizione")+".";
  }else return "Requisito di sintonia non verificato.";
 }
 const other=Array.isArray(attrs.effetti_equipaggiamento?.attuned)?new Set(attrs.effetti_equipaggiamento.attuned.map(r=>r.id)).size:0;
 if(other+infusionAttunedCount(attrs)>=attunementCapacity(attrs,refs)||!classState(attrs).short&&!classState(attrs).long)return "Sintonia possibile dopo un riposo, entro il limite di oggetti.";
 return "";
}
export function attuneInfusion(attrs,key,enable,refs=[],catalog){
 const s=infusionState(attrs),row=s.active.find(r=>r.key===key);
 if(!row?.attune)throw Error("Questo oggetto non richiede sintonia.");
 const block=enable&&!row.attuned?infusionAttunementBlock(attrs,row,refs,catalog):"";if(block)throw Error(block);
 return patch({...s,active:s.active.map(r=>r===row?{...r,attuned:Boolean(enable)}:r)});
}

const actions={
 "anello ricarica incantesimi":[{id:"recover-slot",label:"Recupera slot fino al 3° livello",action:"action",charge:true}],
 "arma splendente":[{id:"light",label:"Accendi / spegni luce",action:"bonus"},{id:"blind",label:"Reazione quando vieni colpito: prova ad accecare",action:"reaction",charge:true}],
 "armatura della forza magica":[{id:"strength",label:"Aggiungi INT a prova / TS Forza",charge:true},{id:"prone",label:"Evita di finire prono",action:"reaction",charge:true}],
 "mente acuta":[{id:"concentration",label:"Concentrazione: trasforma TS fallito in successo",action:"reaction",charge:true}],
 "scudo repellente":[{id:"repel",label:"Dopo colpo in mischia: respingi aggressore",action:"reaction",charge:true}],
 "stivali del sentiero tortuoso":[{id:"step",label:"Teletrasporto in spazio già occupato nel turno",action:"bonus"}],
 "servo omuncolo":[{id:"command",label:"Ordina un'azione al servitore",action:"bonus"}]
};
export const infusionActions=row=>actions[row.key]||[];
export const infusionCharges=row=>chargeCap[row.key]?{max:chargeCap[row.key],remaining:row.charges??chargeCap[row.key]}:null;
export function infusionActionBlock(attrs,row,action,{actualConcentration=false,actualStrength=false,actualProne=false,actualRetaliation=false,refs=[]}={}){
 if(action.id==="command")return "Registra l’ordine effettivo dal pannello Servo Omuncolo.";
 if(action.id==="concentration"&&!actualConcentration)return "Mente Acuta: usa la reazione dopo un tiro di concentrazione effettivamente fallito.";
 if(action.id==="strength"&&!actualStrength)return "Armatura della Forza Magica: usa una carica nella prova o nel TS Forza effettivo.";
 if(action.id==="prone"&&!actualProne)return "Armatura della Forza Magica: usa la reazione quando stai per essere buttato prono.";
 if(["blind","repel"].includes(action.id)&&!actualRetaliation)return "Usa questa reazione nella registrazione dell’attacco che ti ha effettivamente colpito.";
 if(action.id==="light"&&!actualHeldInfusion(attrs,"arma splendente"))return "Impugna realmente l’arma infusa.";
 if(classIncapacitated(attrs))return "Personaggio incapacitato.";
 if(row.attune&&row.attuned!==true)return "Prima entra in sintonia con l’oggetto.";
 if(["recover-slot","step"].includes(action.id)&&!wornAttunedUtility(attrs,row.key,refs))return "Indossa realmente l’oggetto infuso nello spazio Oggetto indossato.";
 const c=infusionCharges(row);
 if(action.charge&&(!c||!Number.isInteger(c.remaining)||c.remaining<=0||c.remaining>c.max))return "Cariche esaurite o non riconosciute.";
 return action.action?actionBlock(attrs,action.action):"";
}
// Owner Tasha physical p.23: only the wearer of the infused armor/robe,
// after an actual failed Constitution save to maintain concentration.
export function actualWornInfusion(attrs,key,refs=[]){
 if(artificerLevel(attrs,refs)<2||activeWildForm(attrs)||activePolymorph(attrs))return null;
 const eq=equipmentState(attrs),entries=Object.entries(eq).filter(([slot])=>["armor","worn","main","off"].includes(slot)).map(([slot,entry])=>({...entry,slot}));
 const row=infusionState(attrs).active.find(r=>r.key===key);
 if(!row||row.attune&&row.attuned!==true)return null;
 const worn=entries.find(e=>["armor","worn"].includes(e.slot)&&equippedInfusion(attrs,e,entries)===row&&(norm(e.name)===norm(row.item)||e.slot==="armor"&&row.target==="arcane:"+e.card_id+":chest"&&norm(e.name+" · Torace")===norm(row.item)));
 return worn?{row,worn}:null;
}
// Owner Tasha physical p.21 (ring), p.24 (boots): actual wearer, not
// merely a known infusion or an attuned item in the inventory.
export function wornAttunedUtility(attrs,key,refs=[]){
 if(artificerLevel(attrs,refs)<6)return null;
 const p=actualWornInfusion(attrs,key,refs);
 return p?.worn.slot==="worn"&&p.worn.type==="item"&&p.row.attune===true&&p.row.attuned===true?p:null;
}
// Owner Tasha physical p.23: only an actual worn, attuned Helm of Awareness.
// Initiative advantage is distinct from Alert; surprise immunity requires the
// wearer not to be incapacitated (no immunity to unseen attacks).
// Owner Tasha physical p.22, worn and attuned Arcane Propulsion Armor
// grants movement and a magical returning gauntlet in an empty hand.
export function propulsionArmor(a,refs=[]){
 if(!a.infusioni_artefice||artificerLevel(a,refs)<14)return null;
 const p=actualWornInfusion(a,"armatura a propulsione arcana",refs);
 return p?.worn.slot==="armor"&&p.worn.type==="armor"&&p.row.attune===true&&p.row.attuned===true?p:null;
}
export function propulsionGauntlet(a,refs=[]){
 const p=propulsionArmor(a,refs);if(!p)return null;
 const eq=equipmentState(a);
 if(eq.main&&eq.off)return null;
 return {id:"tf:propulsion-gauntlet",name:"Guanto a Propulsione Arcana",category:"semplice_mischia",damageDice:"1d8",damageType:"forza",properties:"Lancio",thrown:true,range:6,longRange:18,magical:true,propulsionGauntlet:true,source:{edition:"2014",title:"Calderone Omnicomprensivo di Tasha",page:22}};
}
export function awarenessHelmet(a,refs=[]){
 if(!a.infusioni_artefice||artificerLevel(a,refs)<10)return null;
 return wornAttunedUtility(a,"elmo della consapevolezza",refs);
}
export function awarenessSurpriseImmune(a,refs=[]){return Boolean(awarenessHelmet(a,refs))&&!classIncapacitated(a);}
export function windingPathPlan(attrs,input={},refs=[]){
 const p=wornAttunedUtility(attrs,"stivali del sentiero tortuoso",refs);
 const action=p&&infusionActions(p.row).find(r=>r.id==="step");
 if(!p||infusionActionBlock(attrs,p.row,action,{refs}))throw Error("Stivali del Sentiero Tortuoso: indossali in sintonia e conserva un’azione bonus.");
 const destination=String(input.destination??"").trim(),distance=String(input.distance??"").trim()===""?NaN:Number(input.distance);
 if(!destination||destination.length>100||!Number.isFinite(distance)||distance<=0||distance>4.5||input.visible!==true||input.unoccupied!==true||input.previouslyOccupied!==true)throw Error("Indica uno spazio realmente occupato prima in questo turno, libero, visibile e distante fino a 4,5 m.");
 return {destination,distance,item:p.row.item};
}
export function mindSharpenerAvailable(attrs,refs=[]){
 const p=actualWornInfusion(attrs,"mente acuta",refs),act=p&&infusionActions(p.row).find(r=>r.id==="concentration");
 if(!p||!act||!pendingConcentration(attrs).length||infusionActionBlock(attrs,p.row,act,{actualConcentration:true}))return null;
 return {...p,...infusionCharges(p.row)};
}
export function resolveMindSharpener(attrs,event,total,refs=[]){
 const p=mindSharpenerAvailable(attrs,refs),pending=pendingConcentration(attrs)[0];
 if(!p||!pending||pending.effect!==event?.effect||pending.dc!==event?.dc||!Number.isInteger(total)||total>=pending.dc)throw Error("Mente Acuta: servono un tiro di concentrazione fallito, l’oggetto indossato, una carica e la reazione disponibile.");
 const s=infusionState(attrs),next={...p.row,charges:p.remaining-1},turn=consumeTurnAction(attrs,"reaction");
 const detail={effect:pending.effect,dc:pending.dc,total,item:p.row.item,remaining:next.charges};
 return {detail,patch:{...turn,...patch({...s,active:s.active.map(r=>r===p.row?next:r)}),turno_gioco:{...turn.turno_gioco,lastMindSharpener:detail}}};
}
// Owner Tasha physical p.22: the actual attuned wearer adds their own
// Intelligence modifier to a Strength check/save, without spending an action.
export function armorStrengthAvailable(attrs,{kind,key}={},refs=[],dynamic){
 if(!["ability","skill","tool","save"].includes(kind)||key!=="for")return null;
 const p=actualWornInfusion(attrs,"armatura della forza magica",refs),act=p&&infusionActions(p.row).find(r=>r.id==="strength"),bonus=effectiveAbilityModifier(attrs,"int",dynamic);
 if(!p||!act||p.row.attune!==true||p.row.attuned!==true||bonus===null||infusionActionBlock(attrs,p.row,act,{actualStrength:true}))return null;
 return {...p,...infusionCharges(p.row),bonus};
}
export function spendArmorStrength(attrs,input,refs=[],dynamic){
 const p=armorStrengthAvailable(attrs,input,refs,dynamic);if(!p)throw Error("Armatura della Forza Magica: servono una prova o TS Forza, l’armatura indossata e sintonizzata e una carica.");
 const s=infusionState(attrs),next={...p.row,charges:p.remaining-1};
 return {bonus:p.bonus,patch:patch({...s,active:s.active.map(r=>r===p.row?next:r)})};
}
export function armorProneAvailable(attrs,refs=[]){
 const p=actualWornInfusion(attrs,"armatura della forza magica",refs),act=p&&infusionActions(p.row).find(r=>r.id==="prone");
 if(!p||!act||p.row.attune!==true||p.row.attuned!==true||infusionActionBlock(attrs,p.row,act,{actualProne:true})||(attrs.effetti_attivi??[]).some(r=>r.kind==="condition"&&["prono","prone"].includes(norm(r.name))))return null;
 return {...p,...infusionCharges(p.row)};
}
export function preventArmorProne(attrs,refs=[]){
 const p=armorProneAvailable(attrs,refs);if(!p)throw Error("Armatura della Forza Magica: servono armatura indossata e sintonizzata, reazione e carica; non rimuove Prono già attivo.");
 const s=infusionState(attrs),next={...p.row,charges:p.remaining-1},turn=consumeTurnAction(attrs,"reaction");
 return {...turn,...patch({...s,active:s.active.map(r=>r===p.row?next:r)}),turno_gioco:{...turn.turno_gioco,lastArmorProne:{item:p.row.item,remaining:next.charges}}};
}
// Owner Tasha physical pp.21–22, 24. Post-hit reactions use the
// actual held, attuned item and the wielder's recorded incoming attack.
export function actualHeldInfusion(attrs,key,refs=[]){
 if(artificerLevel(attrs,refs)<6||activeWildForm(attrs)||activePolymorph(attrs))return null;
 const eq=equipmentState(attrs),entries=Object.entries(eq).filter(([slot])=>["main","off","armor","worn"].includes(slot)).map(([slot,entry])=>({...entry,slot})),row=infusionState(attrs).active.find(r=>r.key===key);
 if(!row||row.attune!==true||row.attuned!==true)return null;
 const held=entries.find(e=>["main","off"].includes(e.slot)&&equippedInfusion(attrs,e,entries)===row&&norm(e.name)===norm(row.item)&&(key==="arma splendente"?e.type==="weapon":key==="scudo repellente"&&["armor","item"].includes(e.type)));
 return held?{row,held}:null;
}
// Owner Tasha physical p.23: an actual held, attuned enhanced arcane focus
// adds its bonus to spell attack rolls (not save DC or spell ability).
export function enhancedArcaneFocus(attrs,refs=[]){
 if(!attrs.infusioni_artefice||artificerLevel(attrs,refs)<2||activeWildForm(attrs)||activePolymorph(attrs))return null;
 const row=infusionState(attrs).active.find(r=>r.key==="focus arcano potenziato"&&r.attune===true&&r.attuned===true);
 if(!row)return null;
 const entries=Object.entries(equipmentState(attrs)).filter(([slot])=>["main","off","armor","worn"].includes(slot)).map(([slot,entry])=>({...entry,slot}));
 const held=entries.find(e=>["main","off"].includes(e.slot)&&["item","weapon"].includes(e.type)&&equippedInfusion(attrs,e,entries)===row&&norm(e.name)===norm(row.item));
 return held?{row,held,bonus:infusionBonus(row,attrs,refs)}:null;
}
export function enhancedArcaneFocusBonus(a,refs=[]){return enhancedArcaneFocus(a,refs)?.bonus??0;}
export function infusionRetaliationOptions(attrs,kind,refs=[],dynamic){
 if(!String(kind).includes("hit"))return [];
 const options=[];
 for(const [key,id,label] of [["arma splendente","blind","Arma Splendente · acceca chi ti ha colpito"],["scudo repellente","repel","Scudo Repellente · spingi chi ti ha colpito"]]){
  if(id==="repel"&&!["melee-hit","melee-hit-unseen"].includes(kind))continue;
  const p=actualHeldInfusion(attrs,key,refs),act=p&&infusionActions(p.row).find(r=>r.id===id);
  if(!p||!act||infusionActionBlock(attrs,p.row,act,{actualRetaliation:true}))continue;
  const intelligence=effectiveAbilityModifier(attrs,"int",dynamic),level=gameNumber(attrs.livello,20),dc=id==="blind"&&intelligence!==null&&level?8+2+Math.floor((level-1)/4)+intelligence:null;
  if(id==="blind"&&dc===null)continue;
  options.push({...p,...infusionCharges(p.row),id:"infusion-"+id,label,dc});
 }
 return options;
}
export function resolveInfusionRetaliation(attrs,reaction,{kind,hit,input}={},refs=[],dynamic){
 const p=infusionRetaliationOptions(attrs,kind,refs,dynamic).find(r=>r.id===reaction);
 const target=String(input?.target??"").trim();if(!p||hit!==true||!target||target.length>100)throw Error("Infusione: reazione disponibile e aggressore effettivo che ti ha colpito.");
 let detail={kind:reaction==="infusion-blind"?"blind":"repel",target,item:p.row.item,remaining:p.remaining-1};
 if(detail.kind==="blind"){
  if(typeof input.immune!=="boolean")throw Error("Indica se l’aggressore è immune ad Accecato.");
  const save=String(input.save??"").trim()===""?null:Number(input.save);
  if(!input.immune&&(!Number.isInteger(save)||save<-30||save>100))throw Error("Arma Splendente: registra il TS Costituzione effettivo dell’aggressore.");
  detail={...detail,dc:p.dc,save:input.immune?null:save,immune:input.immune,blinded:!input.immune&&save<p.dc};
 }else{
  const distance=String(input.distance??"").trim()===""?null:Number(input.distance);
  if(distance===null||!Number.isFinite(distance)||distance<0||distance>4.5)throw Error("Scudo Repellente: distanza effettiva di spinta da 0 a 4,5 m.");
  detail.distance=distance;
 }
 const s=infusionState(attrs),next={...p.row,charges:detail.remaining},turn=consumeTurnAction(attrs,"reaction");
 const message=detail.kind==="blind"?"Arma Splendente: "+target+(detail.blinded?" accecato fino alla fine del suo prossimo turno":" non accecato"):"Scudo Repellente: "+target+" spinto "+detail.distance+" m.";
 return {detail,message,patch:{...turn,...patch({...s,active:s.active.map(r=>r===p.row?next:r)}),turno_gioco:{...turn.turno_gioco,lastInfusionRetaliation:detail}}};
}
export function useInfusion(attrs,key,id,{slot,step}={},refs=[]){
 const state=infusionState(attrs),row=state.active.find(r=>r.key===key),action=row&&infusionActions(row).find(r=>r.id===id);
 if(!action)throw Error("Infusione o azione non attiva.");
 const block=infusionActionBlock(attrs,row,action,{refs});if(block)throw Error(block);
 const path=id==="step"?windingPathPlan(attrs,step,refs):null;
 const result=action.action?consumeTurnAction(attrs,action.action):{};
 if(path)result.turno_gioco={...result.turno_gioco,lastInfusionStep:path};
 if(id==="recover-slot"){
  const n=gameNumber(slot,99),old=attrs.slot_incantesimi?.[n],level=gameNumber(old?.livello,3),used=gameNumber(old?.usati,99),total=gameNumber(old?.totale,99);
  if(n===null||!old||!level||!used||!total||used>total)throw Error("Scegli uno slot consumato di livello 1–3.");
  result.slot_incantesimi=attrs.slot_incantesimi.map((r,i)=>i===n?{...r,usati:used-1}:r);
 }
 const updated={...row,...(action.charge?{charges:infusionCharges(row).remaining-1}:{}),...(id==="light"?{light:!row.light}:{})};
 return {...result,...patch({...state,active:state.active.map(r=>r===row?updated:r)})};
}
// Charge refresh is a real-world game event: dawn, not a short/long rest.
export function recoverAllInfusionsAtDawn(attrs,rolls={}){
 const s=infusionState(attrs);
 const active=s.active.map(row=>{
  const c=infusionCharges(row);if(!c||c.remaining===c.max)return row;
  if(!Number.isInteger(c.remaining)||c.remaining<0||c.remaining>c.max)throw Error("Cariche salvate non riconosciute.");
  const n=c.max===1?1:gameNumber(rolls[row.key],c.max);
  if(!n)throw Error("Inserisci il tiro di recupero d"+c.max+" per "+row.name+".");
  return {...row,charges:Math.min(c.max,c.remaining+n)};
 });
 return patch({...s,active});
}
export function equippedInfusion(attrs,entry,entries=[]){
 let rows=[];try{rows=infusionState(attrs).active;}catch{return null;}
 const exact=rows.filter(r=>r.target===entry.card_id||entry.slot==="armor"&&r.target==="arcane:"+entry.card_id+":chest");
 if(exact.length===1)return exact[0];
 const byName=rows.filter(r=>r.target.startsWith("inventory:")&&norm(r.item)===norm(entry.name));
 const count=equipmentInventory(attrs).filter(r=>norm(typeof r==="string"?r:r?.nome||r?.name)===norm(entry.name)).length;
 return byName.length===1&&count===1&&entries.filter(e=>norm(e.name)===norm(entry.name)).length===1?byName[0]:null;
}

const tinyObjects=new Set(["anello","gemma","moneta","pietra","bottone","ago","dado","biglia","chiave"]);
export const tinkeringEffects=[["light","Luce (1,5 m intensa + 1,5 m fioca)"],["message","Messaggio al tocco (6 s, udibile entro 3 m)"],["sound","Suono non verbale o odore continuo (3 m)"],["image","Immagine o testo statico (max 25 parole)"]];
// Owner Tasha printed p.11 (physical 12). Save actual chosen content,
// not invented sound, text or target facts. Old effects without detail
// remain readable and are not silently assigned new content.
export function tinkeringDetail(effect,input={}){
 const clean=(v,max)=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=max?v.trim():null;
 if(effect==="light")return null;
 if(effect==="message"){
  const message=clean(input.message,500),seconds=String(input.seconds??"").trim()!==""?Number(input.seconds):NaN;
  if(!message||!Number.isFinite(seconds)||seconds<=0||seconds>6)throw Error("Registra il messaggio effettivo e la durata, al massimo 6 secondi.");
  return {message,seconds};
 }
 if(effect==="sound"){
  const content=clean(input.content,200);
  if(!["sound","odor"].includes(input.kind)||!content)throw Error("Scegli un suono non verbale o un odore e descrivilo.");
  return {kind:input.kind,content};
 }
 if(effect==="image"){
  const words=typeof input.words==="string"?input.words.trim():"",visual=typeof input.visual==="string"?input.visual.trim():"";
  if(!words&&!visual||words.length>250||visual.length>200||words&&words.split(/\s+/).length>25)throw Error("Descrivi l’immagine o inserisci un testo di massimo 25 parole.");
  return {words,visual};
 }
 throw Error("Effetto di Invenzione Magica non riconosciuto.");
}
const tinkeringObjectKey=(r,i)=>typeof r==="object"&&r.card_id?r.card_id:"inventory:"+i+":"+(typeof r==="string"?r:r?.nome||r?.name);
export function ownsTinkeringTarget(a,target){return equipmentInventory(a).some((r,i)=>tinkeringObjectKey(r,i)===target);}
export function tinkeringState(a){
 const rows=a.magia_minore_artefice??[];
 if(!Array.isArray(rows)||rows.some(r=>!r||!text(r.target)||!text(r.item)||!tinkeringEffects.some(([id])=>id===r.effect))||new Set(rows.map(r=>r.target)).size!==rows.length)throw Error("Magia Minore salvata non riconosciuta.");
 for(const r of rows)if(r.detail!==undefined&&r.detail!==null)tinkeringDetail(r.effect,r.detail);
 return rows;
}
export function tinkeringTargets(a){
 return equipmentInventory(a).flatMap((r,i)=>{
  const name=typeof r==="string"?r:r?.nome||r?.name;
  if(!tinyObjects.has(norm(name))||r?.magico===true||r?.magical===true)return [];
  const target=tinkeringObjectKey(r,i);
  if(infusionState(a).active.some(x=>x.target===target))return [];
  return [{target,name}];
 });
}
export function tinkeringLimit(a,refs=[],dynamic){const mod=effectiveAbilityModifier(a,"int",dynamic);return artificerLevel(a,refs)>0&&mod!==null?Math.max(1,mod):0;}
export function applyTinkering(a,target,effect,refs=[],dynamic,detail={}){
 const limit=tinkeringLimit(a,refs,dynamic),object=tinkeringTargets(a).find(r=>r.target===target);
 if(!heldArtificerTool(a))throw Error("Impugna arnesi da scasso o strumenti artigiani effettivi.");
 if(!limit||!object||!tinkeringEffects.some(([id])=>id===effect))throw Error("Scegli un oggetto minuscolo non magico e un effetto consentito.");
 if(classIncapacitated(a)||activePolymorph(a)||activeWildForm(a))throw Error("Non puoi usare Invenzione Magica in questa condizione o forma.");
 const content=tinkeringDetail(effect,detail);
 const rows=tinkeringState(a);
 if(rows.some(r=>r.target===target))throw Error("L’oggetto possiede già un effetto.");
 const active=[...rows];while(active.length>=limit)active.shift();
 return {...consumeTurnAction(a,"action"),magia_minore_artefice:[...active,{target,item:object.name,effect,...(content?{detail:content}:{})}]};
}
export function endTinkering(a,target,{touch=false}={}){const rows=tinkeringState(a);if(!rows.some(r=>r.target===target))throw Error("Effetto non attivo.");if(!ownsTinkeringTarget(a,target)&&touch!==true)throw Error("Devi toccare l’oggetto effettivo per terminare l’effetto.");if(classIncapacitated(a)||activePolymorph(a)||activeWildForm(a))throw Error("Non puoi terminare l’effetto in questa condizione o forma.");return {...consumeTurnAction(a,"action"),magia_minore_artefice:rows.filter(r=>r.target!==target)};}
