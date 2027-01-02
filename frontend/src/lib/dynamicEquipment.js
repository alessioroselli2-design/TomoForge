import {standardHeavyStrength} from "./armorStrengthRules";
import {verifiedArcaneGrimoire,verifiedArcaneGrimoireIdentity} from "./arcaneGrimoireRules";
import {magicItemEligibility} from "./magicItemTraining";
import {druidicFocusReference} from "./druidicFocusReference";
import {gameRuleset} from "./turnActions";
import {pactBladeBinding,pactBladePosition} from "./warlockPacts";
import {knownInvocations} from "./warlockInvocations";
import {forgeBlessedItem} from "./clericForge";
import {hasFightingStyle} from "./fightingStyles";
import {attunementCapacity,infusionAttunedCount,equippedInfusion,infusionBonus} from "./artificerInfusions";
import {gameClassContexts} from "./classFeatures";
import {hasAdvanceFeat} from "./abilityAdvance";
import {racialTalent} from "./racialTalentRules";
import {equipmentState,isEquipmentCard} from "./characterEquipment";
import {evolutionHistory,linkedEvolutionReferences} from "./cardEvolutions";

export const EFFECTS_KEY="effetti_equipaggiamento";
const activeSlots=["armor","main","off","worn"];
const norm=v=>typeof v==="string"?v.normalize("NFC").trim().toLowerCase():"";
const int=(v,min,max)=>typeof v==="number"||typeof v==="string"&&/^\s*[+-]?\d+\s*$/.test(v)?(Number.isInteger(Number(v))&&Number(v)>=min&&Number(v)<=max?Number(v):null):null;
const mod=v=>v===null?null:Math.floor((v-10)/2);
const abilityKeys=["for","des","cos","int","sag","car"];
const stages=["dormiente","risvegliato","esaltato"];
const baseWeapons={"frusta":["1d4","tagliente"],"lancia":["1d6","perforante"],"martello da guerra":["1d8","contundente"],"mazza":["1d6","contundente"],"mazza ferrata":["1d8","perforante"],"morning star":["1d8","perforante"],"piccone da guerra":["1d8","perforante"],"pugnale":["1d4","perforante"],"stocco":["1d8","perforante"]};
const baseArmors={"cuoio borchiato":"12 + modificatore di Des","armatura chiodata":"14 + modificatore di Des (max 2)","spiked armor":"14 + modificatore di Des (max 2)"};
const damageTypes=["acido","freddo","fuoco","fulmine","veleno","tuono","radioso","necrotico","psichico","forza","contundente","perforante","tagliente"];
export function effectsConfig(attrs={}){
 const c=attrs[EFFECTS_KEY];
 const savedBase=int(attrs.classe_armatura,0,50);
 if(!c||typeof c!=="object"||Array.isArray(c))return {enabled:true,baseAc:savedBase,baseAcOverride:false,attuned:[],weapons:{}};
 const attuned=Array.isArray(c.attuned)?c.attuned.filter(r=>r&&typeof r.id==="string"&&typeof r.name==="string"):[]; 
 return {enabled:true,baseAc:int(c.baseAc,0,50)??savedBase,baseAcOverride:int(c.baseAc,0,50)!==null,attuned:[...new Map(attuned.map(r=>[r.id,r])).values()].slice(0,attunementCapacity(attrs)),weapons:c.weapons&&typeof c.weapons==="object"&&!Array.isArray(c.weapons)?c.weapons:{}};
}
export function activeEquipment(attrs){
 const slots=equipmentState(attrs);return activeSlots.filter(s=>slots[s]).map(s=>({slot:s,...slots[s]}));
}
const formula=(value,dex)=>{
 const v=norm(String(value??""));
 const flat=int(v,0,30);
 if(flat!==null)return flat;
 const m=v.match(/^(\d+)\s*\+\s*(?:modificatore\s+(?:di\s+)?)?(?:des|destrezza)(?:\s*\(max\s*\+?(\d+)\))?$/i);
 if(!m||dex===null)return null;
 return Number(m[1])+Math.min(dex,m[2]===undefined?Infinity:Number(m[2]));
};
const parseShield=v=>{const m=norm(String(v??"")).match(/^\+(\d+)\s*(?:alla\s+ca|ca)?$/);return m?int(m[1],1,5):null;};
const kindOf=(card,a)=>{
 const t=norm(a.tipo),c=norm(a.categoria_armatura||a.categoria);
 if(c==="scudo"||t==="scudo"||/^scudo\b/.test(norm(card.name)))return "shield";
 if(card.type==="armor"||/^armatura\s*\(/.test(t))return "armor";
 if(card.type==="weapon"||/^arma\s*\(/.test(t))return "weapon";
 return "item";
};
const subtype=(a,prefix)=>norm(a.tipo).match(new RegExp("^"+prefix+"\\s*\\(([^)]+)\\)$"))?.[1];
// A weapon's Pact eligibility uses its linked, trusted reference, not a
// generated card title or a temporary combat bonus. Missing facts remain unknown.
const knownBool=v=>v===true||["si","sì","true","yes"].includes(norm(v))?true:v===false||["no","false"].includes(norm(v))?false:null;
function pactWeaponReference(a,reference,evolution,card){
 const rarity=norm(a.rarita??a.rarity),artifactRarity=/^(artefatto|artifact)\b/.test(rarity),knownMagicRarity=["comune","non comune","raro","rara","molto raro","molto rara","leggendario","leggendaria","common","uncommon","rare","very rare","legendary"].includes(rarity);
 const artifact=artifactRarity?true:knownBool(a.artefatto??a.artifact)??(knownMagicRarity?false:null);
 const fields=[a.descrizione,a.description,reference.description,a.proprieta_e_effetti?.descrizione].filter(v=>typeof v==="string").join(" ");
 const explicitSentient=knownBool(a.senziente??a.sentient??a.proprieta_e_effetti?.senziente);
 const sourceSentient=/\b(?:senzienza|sentience)\s*[:.]|(?:^|[\s.;:])(?:è|is)\s+(?:un[ao]?\s+|un[’']\s*)?(?:arma\s+|weapon\s+)?(?:magica\s+)?(?:senziente|sentient)\b/i.test(fields)&&!/\b(?:non\s+è|is\s+not)\s+(?:un[ao]?\s+|un[’']\s*)?(?:arma\s+|weapon\s+)?(?:magica\s+)?(?:senziente|sentient)\b/i.test(fields);
 const sentient=explicitSentient===true||sourceSentient?true:explicitSentient;
 const type=norm(a.arma_base??a.base_weapon??subtype(a,"arma")),anyWeapon=/^(qualsiasi arma|qualunque arma|qualsiasi|qualunque|any weapon|any)$/.test(type);
 const actualType=norm(card?.attributes?.arma_base??card?.attributes?.base_weapon??subtype(card?.attributes??{},"arma")),actualBaseName=actualType&&!/^(qualsiasi arma|qualunque arma|qualsiasi|qualunque|any weapon|any)$/.test(actualType)?actualType:null;
 const structured=a.proprieta_e_effetti;
 const intrinsicBonus=evolution?stageEffects(evolution.lines).weaponBonus:int(structured?.bonus_attacco_danno,1,3)??0;
 const explicitMagic=knownBool(a.magico??a.magical);
 return {id:reference.id,baseName:anyWeapon?null:type||null,actualBaseName:anyWeapon?actualBaseName:null,anyWeapon,artifact,sentient,magic:explicitMagic!==false&&(explicitMagic===true||knownMagicRarity||artifactRarity||intrinsicBonus>0||Boolean(evolution)),intrinsicBonus};
}
function staged(card,reference){
 const raw=reference?.attributes?.stadi_evolutivi;
 if(!raw){if(evolutionHistory(card,true).some(e=>e.mode==="official"))throw Error("Progressione non supportata dagli effetti automatici");return null;}
 if(Object.keys(raw).length!==3||!stages.every(k=>Array.isArray(raw[k])&&raw[k].length&&raw[k].every(v=>typeof v==="string"&&v.trim())))throw Error("Fasi del manuale non riconosciute");
 const current=[...evolutionHistory(card,true)].reverse().find(e=>e.mode==="official");
 let index=0;
 if(current){
  index=current.manual.index;
  if(current.manual.referenceId!==reference.id||!stages[index]||norm(current.stage)!==stages[index]||current.power!==raw[stages[index]].map(v=>v.trim()).join("; "))throw Error("Fase salvata non verificabile");
 }
 return {stage:stages[index],lines:stages.slice(0,index+1).flatMap(k=>raw[k])};
}
function stageEffects(lines){
 let weaponBonus=0,armorBonus=0,forMin=null;
 const scoreFloors={};
 const resistances=new Set();
 for(const line of lines.flatMap(line=>line.split(";"))){
  const t=norm(line).replace(/[.!]$/,"");
  // Deliberately match only explicit passive rules, never conditional damage or spell effects.
  let m=t.match(/^(?:arma(?: magica)?\s+\+(\d)|\+(\d)\s+attacco\s*(?:\/|e)\s*dann[oi]|bonus arma\s+\+(\d))(?=$|,|\s+(?:e CD|e danni extra|e torna|al posto di)\b)/i);
  if(m)weaponBonus=Number(m[1]||m[2]||m[3]);
  m=t.match(/^\+(\d)\s*(?:alla\s+)?ca(?:\s*(?:\(al posto di \+\d\)|al posto di \+\d))?$/);
  if(m)armorBonus=Number(m[1]);
  m=t.match(/^(forza|destrezza|costituzione|intelligenza|saggezza|carisma) diventa\s+(\d+)(?:\s*\(?se\s+(?:è\s+)?(?:più bass[ao]|inferiore)\)?)$/);
  if(m){const key={forza:"forMin",destrezza:"desMin",costituzione:"cosMin",intelligenza:"intMin",saggezza:"sagMin",carisma:"carMin"}[m[1]],floor=int(m[2],1,30);if(key==="forMin")forMin=floor;else if(floor!==null)scoreFloors[key]=floor;}
  m=t.match(/^resistenza\s+(?:ai\s+|al\s+|a\s+)?(?:danni\s+(?:da\s+)?)?([a-zàèéìòù,\s]+?)(?:\s+(?:mentre impugni l'arma|finché porti l'arma))?$/);
  if(m){
   const parts=m[1].split(/,\s*|\s+e\s+/).map(s=>s.trim());
   if(parts.every(s=>damageTypes.includes(s)))parts.forEach(s=>resistances.add(s));
  }
 }
 return {weaponBonus,armorBonus,forMin,...scoreFloors,resistances:[...resistances]};
}
// Use explicit weapon rules and saved proficiencies only; a choice always overrides automation.
const ordinaryMelee=new Set(["randello","pugnale","randello pesante","ascia da mano","giavellotto","martello leggero","mazza","bastone ferrato","falcetto","lancia","ascia da battaglia","mazzafrusto","falcione","ascia bipenne","spadone","alabarda","lancia da cavaliere","spada lunga","maglio","mazza ferrata","stocco","scimitarra","spada corta","tridente","piccone da guerra","martello da guerra","frusta","morning star"]);
const ordinaryRanged=new Set(["balestra leggera","dardo","arco corto","fionda","cerbottana","balestra a mano","balestra pesante","arco lungo","rete"]);
const weaponProperties=a=>norm(Array.isArray(a.proprieta)?a.proprieta.join(", "):a.proprieta||a.proprieta_arma);
const verifiedDoubleBlade=a=>a?.eberron2019_double_blade_original_visual_20261028?.damage_main==="2d4 tagliente"&&a?.eberron2019_double_blade_original_visual_20261028?.property==="due mani";
function weaponAbility(card,a,scores){
 const sub=subtype(a,"arma")||norm(card.name),prop=weaponProperties(a),category=norm(a.categoria_arma||a.categoria||a.tipo_arma);
 const finesse=/\b(accurata|accuratezza|finesse)\b/.test(prop)||["frusta","pugnale","stocco","scimitarra","spada corta","dardo"].includes(sub);
 if(finesse)return scores.for===null?"des":scores.des===null?"for":scores.des>=scores.for?"des":"for";
 if(/\b(distanza|ranged)\b/.test(category)||ordinaryRanged.has(sub))return "des";
 if(/\b(mischia|melee)\b/.test(category)||ordinaryMelee.has(sub))return "for";
 return null;
}
function weaponProficiency(attrs,card,a){
 const raw=attrs.competenze_armi;
 const list=Array.isArray(raw)?raw:typeof raw==="string"?raw.split(/[,;\n]/):[];
 const tokens=list.map(norm);
 const category=norm(a.categoria_arma||a.categoria||a.tipo_arma);
 const sub=subtype(a,"arma");
 if(tokens.some(t=>t===norm(card.name)||t===sub||["tutte le armi","tutte"].includes(t)))return true;
 if(tokens.some(t=>/\barmi semplici\b/.test(t))&&/\bsemplic[ei]\b/.test(category))return true;
 if(tokens.some(t=>/\barmi (?:marziali|da guerra)\b/.test(t))&&/\b(marzial[ei]|da guerra)\b/.test(category))return true;
 return null;
}
const proficiency=attrs=>int(attrs.bonus_competenza,1,9)??(int(attrs.livello,1,20)!==null?2+Math.floor((Number(attrs.livello)-1)/4):null);
export const signed=v=>v===null?"—":v>=0?"+"+v:String(v);
export function deriveEquipment(attrs={},loaded={},status="ready"){
 const config=effectsConfig(attrs);
 const scores=Object.fromEntries(abilityKeys.map(k=>[k,int(attrs[k],1,30)]));
 const result={enabled:config.enabled,config,attunementLimit:attunementCapacity(attrs),infusionAttunementCount:infusionAttunedCount(attrs),scores,ac:config.baseAc,rows:[],heldDruidicFocuses:[],heldArcaneGrimoires:[],resistances:[],notices:[],status};
 // Focus identity is not an AC/magic-effect toggle: the actual held
 // mundane item can be verified without enabling numerical equipment bonuses.
 if(status==="ready")try{
  for(const entry of activeEquipment(attrs).filter(r=>["main","off"].includes(r.slot)&&r.type==="item")){
   const {card,reference}=loaded[entry.card_id]||{},refs=linkedEvolutionReferences(card??{});
   if(!isEquipmentCard(card)||card.id!==entry.card_id||card.type!==entry.type||refs.length!==1||reference?.id!==refs[0])continue;
   const focus=druidicFocusReference(reference);
   if(focus)result.heldDruidicFocuses.push({...entry,name:card.name,druidicFocusReference:focus});
   const identity=verifiedArcaneGrimoireIdentity(reference),grimoire=verifiedArcaneGrimoire(card,reference),attunement=reference?.attributes?.sintonia??reference?.attributes?.attunement;
   if(identity&&config.attuned.some(r=>r.id===card.id)&&magicItemEligibility(attrs,attunement)?.status!=="blocked"){
    result.heldArcaneGrimoires.push({...entry,name:card.name,grimoireReference:grimoire??{...identity,bonus:null}});
    if(!grimoire)result.notices.push(card.name+": rarità non identificata; nessun bonus a CD o attacco.");
   }
  }
 }catch{/* malformed equipment remains handled by the normal projection */}
 if(!config.enabled)return result;
 if(status!=="ready")return {...result,ac:null};
 let entries;
 try{entries=activeEquipment(attrs);}catch(e){return {...result,ac:null,status:"error",notices:[e.message]};}
 const armorRows=[],shieldRows=[];
 for(const entry of entries){
  const {card,reference}=loaded[entry.card_id]||{};
  if(!isEquipmentCard(card)||card.id!==entry.card_id||card.type!==entry.type){result.notices.push(entry.name+": carta non disponibile");result.status="partial";continue;}
  const refs=linkedEvolutionReferences(card);
  const trusted=refs.length===1&&reference?.id===refs[0]&&reference.is_trusted===true;
  // Linked cards require their authoritative record, not stale or generated display text.
  if(refs.length&&!trusted){result.notices.push(card.name+": fonte non verificata");result.status="partial";continue;}
  const a=trusted?reference.attributes||{}:card.attributes||{};
  const kind=kindOf(card,a);
  if(kind==="item"&&[...result.heldDruidicFocuses,...result.heldArcaneGrimoires].some(r=>r.card_id===entry.card_id&&r.slot===entry.slot))continue;
  if((kind==="armor"&&entry.slot!=="armor")||(["weapon","shield"].includes(kind)&&!["main","off"].includes(entry.slot))||(kind==="item"&&entry.slot!=="worn")){result.notices.push(card.name+": sposta nello spazio adatto per attivare gli effetti");continue;}
  let evolution=null,custom={};
  try{if(trusted)evolution=staged(card,reference);for(const h of evolutionHistory(card,true))if(h.mode!=="official"&&h.dynamicEffect)custom[h.dynamicEffect.kind]=h.dynamicEffect.value;}catch(e){result.notices.push(card.name+": "+e.message);result.status="partial";continue;}
  const requiresAttunement=Boolean(evolution)||a.sintonia===true||Boolean(norm(a.sintonia)&&!["no","nessuna","non richiesta","non necessario","-","—"].includes(norm(a.sintonia)));
  const attuned=config.attuned.some(r=>r.id===card.id);
  const eligibility=trusted&&requiresAttunement&&typeof a.sintonia==="string"?magicItemEligibility(attrs,a.sintonia):null;
  const magicAllowed=(!requiresAttunement||attuned)&&eligibility?.status!=="blocked";
  const row={...entry,name:card.name,kind,stage:evolution?.stage,requiresAttunement,attuned,attunementEligibility:eligibility,weaponBonus:0,armorBonus:0};
  if(magicAllowed){
   if(trusted&&evolution)Object.assign(row,stageEffects(evolution.lines));
   const structured=a.proprieta_e_effetti;
   if(trusted&&structured&&typeof structured==="object"){
    // Only explicit verified minimum-score facts are applied, never text
    // inferred from a name, generated description, or unattuned item.
    for(const [key,field] of [["forMin","forza_impostata"],["desMin","destrezza_impostata"],["cosMin","costituzione_impostata"],["intMin","intelligenza_impostata"],["sagMin","saggezza_impostata"],["carMin","carisma_impostato"]]){
     const floor=int(structured[field],1,30);if(floor!==null)row[key]=Math.max(row[key]??0,floor);else if(key==="cosMin"&&row[key]===undefined)row[key]=null;
    }
    if(!evolution&&kind==="weapon")row.weaponBonus=int(structured.bonus_attacco_danno,1,3)??0;
   }
   if(custom.for_min!==undefined)row.forMin=custom.for_min;
   if(custom.cos_min!==undefined)row.cosMin=custom.cos_min;
   if(custom.weapon_bonus!==undefined&&kind==="weapon")row.weaponBonus=custom.weapon_bonus;
   if(custom.ac_bonus!==undefined){
    if(kind==="armor")row.armorBonus=custom.ac_bonus;
    else if(kind==="item"||kind==="shield")row.extraAc=custom.ac_bonus;
   }
   for(const [key,floor] of abilityKeys.map(key=>[key,row[key+"Min"]]))if(floor!=null&&scores[key]!==null)scores[key]=Math.max(scores[key],floor);
   result.resistances.push(...(row.resistances||[]));
  }
  // Infusions on a uniquely identified, equipped mundane card contribute
  // only while present and, where required, attuned.
  const infusion=equippedInfusion(attrs,entry,entries);
  if(infusion&&(!infusion.attune||infusion.attuned===true)){
   const bonus=infusionBonus(infusion,attrs);
   if(kind==="weapon"&&["arma migliorata","arma splendente","colpo ripetuto","ritorno dell arma"].includes(infusion.key))row.weaponBonus=Math.max(row.weaponBonus,bonus);
   if(kind==="armor"&&infusion.key==="difesa potenziata")row.armorBonus=Math.max(row.armorBonus,bonus);
   if(kind==="shield"&&["difesa potenziata","scudo repellente"].includes(infusion.key))row.extraAc=Math.max(row.extraAc||0,bonus);
   if(kind==="armor"&&infusion.resistance)result.resistances.push(infusion.resistance);
  }
  // Ordinary card identity must also match a verified generic manual record at selection.
  const rarity=norm(a.rarita??a.rarity);
  row.magical=Boolean(trusted&&(a.magico===true||a.magical===true||rarity&&!["non magico","non magica","nonmagical","mundane","nessuna"].includes(rarity))||infusion||row.weaponBonus>0||row.forgeBlessed);
  row.mundaneCandidate=["weapon","armor"].includes(kind)&&card.type===kind&&!evolution&&!Object.keys(custom).length&&!requiresAttunement&&!infusion&&!row.weaponBonus&&!row.armorBonus&&!row.extraAc&&a.magico!==true&&a.magical!==true&&["","non magico","non magica","nonmagical","mundane","nessuna"].includes(rarity);
  if(row.mundaneCandidate&&forgeBlessedItem(attrs,entry,kind)){if(kind==="weapon")row.weaponBonus=1;else row.armorBonus=1;row.forgeBlessed=true;row.mundaneCandidate=false;}
  if(requiresAttunement&&!attuned)row.note="Sintonia non confermata: bonus magici inattivi";
  if(eligibility?.status==="blocked")row.note="Requisito di sintonia non soddisfatto: "+eligibility.requirement.label;
  if(eligibility?.status==="waived")row.attunementNote=eligibility.reason+": il requisito "+eligibility.requirement.label+" non si applica.";
  if(eligibility?.status==="unknown")row.attunementNote="Requisito non verificabile automaticamente: "+eligibility.requirement.label;
  if(!trusted&&kind==="item"&&!Object.keys(custom).length)row.note="Nessun effetto verificato";
  if(kind==="armor"){
   const spiked=["armatura chiodata","spiked armor"].includes(norm(card.name))&&!evolution;
   const category=norm(a.categoria_armatura||a.categoria||a.tipo);
   row.stealthDisadvantage=spiked||a.svantaggio_furtivita===true||["si","sì","yes"].includes(norm(a.svantaggio_furtivita));
   row.armorCategory=/pesant|heavy/.test(category)?"heavy":/medi|medium/.test(category)?"medium":/legger|light/.test(category)?"light":spiked?"medium":null;
   const requirement=!evolution&&(trusted||card.type==="armor"&&a.magico!==true&&a.magical!==true&&!requiresAttunement)?standardHeavyStrength(trusted?reference.name:card.name,row.armorCategory):null;
   if(requirement!==null&&requirement!==false)row.strengthRequirement=requirement;
   // PHB 2014 Medium Armor Master removes only disadvantage imposed by medium armor.
   if(row.armorCategory==="medium"&&gameRuleset(attrs)==="2014"&&hasAdvanceFeat(attrs,"medium-armor-master"))row.stealthDisadvantage=false;
   row.formula=a.classe_armatura??baseArmors[subtype(a,"armatura")]??(spiked?baseArmors[norm(card.name)]:undefined);armorRows.push(row);
  }
  if(kind==="shield"){row.shield=parseShield(a.classe_armatura);shieldRows.push(row);}
  if(kind==="weapon"){
   if(trusted)row.pactReference=pactWeaponReference(a,reference,evolution,card);
   row.weaponAttributes=verifiedDoubleBlade(a)?{...a,categoria_arma:"guerra mischia",proprieta:"due mani"+(racialTalent(attrs,"revenant-blade")?" accurata":"")}:a;
   const base=baseWeapons[subtype(a,"arma")];
   const raw=a.danno??base?.[0];
   row.dice=typeof raw==="string"&&/^\d{1,2}d\d{1,2}$/i.test(raw.trim())?raw.trim():null;
   row.damageType=a.tipo_danno??base?.[1];
  }
  result.rows.push(row);
 }
 const armor=armorRows[0],contexts=gameClassContexts(attrs),old=contexts.filter(c=>c.edition==="2014");
 if(armor){let ac=formula(armor.formula,mod(scores.des));
  if(ac!==null&&armor.armorCategory==="medium"&&scores.des>=16&&hasAdvanceFeat(attrs,"medium-armor-master")&&/max\s*\+?2\)/i.test(String(armor.formula)))ac+=1;
  if(ac!==null&&armor.armorCategory==="heavy"&&old.some(c=>c.id==="cleric"&&c.level>=6&&c.sub==="dominio della forgia"))ac+=1;
  armor.ac=ac===null?null:ac+armor.armorBonus+(hasFightingStyle(attrs,"defense")?1:0);result.ac=armor.ac;if(ac===null)result.notices.push(armor.name+": formula CA da verificare");}
 const shield=shieldRows[0];
 if(!armor&&!config.baseAcOverride&&scores.des!==null){
  const first=old.find(c=>["barbarian","monk"].includes(c.id));
  const other=first?.id==="barbarian"?scores.cos:scores.sag;
  const natural=first&&other!==null&&(first.id==="barbarian"||!shield)?10+mod(scores.des)+mod(other):null;
  const draconic=old.some(c=>c.id==="sorcerer"&&c.sub==="discendenza draconica")?13+mod(scores.des):null;
  // PHB 2014: the first class granting Unarmored Defense owns that
  // formula. A shield disables Monk's, not Barbarian's. A saved legacy CA
  // matching the now-disabled Monk formula is not a permanent base AC.
  const legacyDex=int(attrs.des,1,30),legacyWis=int(attrs.sag,1,30);
  const oldMonkBase=legacyDex!==null&&legacyWis!==null?10+mod(legacyDex)+mod(legacyWis):null;
  const liveMonkBase=scores.sag!==null?10+mod(scores.des)+mod(scores.sag):null;
  const ordinary=first?.id==="monk"&&shield&&(config.baseAc===null||config.baseAc===0||[oldMonkBase,liveMonkBase].filter(v=>v!==null).includes(config.baseAc))?10+mod(scores.des):null;
  const dragonScales=racialTalent(attrs,"dragon-hide")?13+mod(scores.des):null;
  const bases=[natural,draconic,ordinary,dragonScales].filter(v=>v!==null);
  if(bases.length)result.ac=Math.max(...bases);
 }
 if(result.ac!==null&&hasAdvanceFeat(attrs,"dual-wielder")&&result.rows.filter(r=>r.kind==="weapon"&&["main","off"].includes(r.slot)&&ordinaryMelee.has(norm(r.name))&&!/due mani|two.handed/.test(weaponProperties(r.weaponAttributes||{}))).length===2)result.ac+=1;
 if(result.ac!==null&&racialTalent(attrs,"revenant-blade")&&result.rows.filter(r=>["main","off"].includes(r.slot)).length===1&&result.rows.some(r=>r.kind==="weapon"&&["main","off"].includes(r.slot)&&verifiedDoubleBlade(r.weaponAttributes)))result.ac+=1;
 if(shield){if(shield.shield===null){result.ac=null;result.notices.push(shield.name+": bonus scudo da verificare");}else if(result.ac!==null)result.ac+=shield.shield;}
 if(result.ac!==null)result.ac+=result.rows.filter(r=>r.kind!=="shield"||r===shield).reduce((sum,r)=>sum+(r.extraAc||0),0);
 if(shieldRows.length>1)result.notices.push("Un solo scudo contribuisce alla CA.");
 let bound=null,boundPosition=null;try{bound=pactBladeBinding(attrs);boundPosition=pactBladePosition(attrs);}catch{result.notices.push("Vincolo dell’arma del Patto da verificare");}
 for(const row of result.rows.filter(r=>r.kind==="weapon")){
  const boundHeld=boundPosition?.presence==="held"&&bound?.card.card_id===row.card_id&&bound.sourceId===row.pactReference?.id&&row.pactReference?.magic===true&&row.pactReference.artifact!==true&&row.pactReference.sentient!==true;
  const pactBonus=boundHeld&&!row.weaponBonus&&!row.pactReference.intrinsicBonus&&knownInvocations(attrs).includes("improved-pact-weapon")?1:0;
  const choice=config.weapons[row.card_id]||{},a=row.weaponAttributes||{};
  const ability=["for","des"].includes(choice.ability)?choice.ability:weaponAbility(row,a,scores);
  const knownProficiency=boundHeld?true:typeof choice.proficient==="boolean"?choice.proficient:weaponProficiency(attrs,row,a);
  const bonus=ability?mod(scores[ability]):null,prof=knownProficiency===true?proficiency(attrs):knownProficiency===false?0:null;
  row.ability=ability;row.proficient=knownProficiency;
  row.attack=bonus!==null&&prof!==null?bonus+prof+row.weaponBonus+pactBonus:null;
  row.damageBonus=bonus!==null?bonus+row.weaponBonus+pactBonus:null;
  delete row.weaponAttributes;
 }
 result.resistances=[...new Set(result.resistances)];
 // Never present a partially loaded loadout as an authoritative numerical total.
 if(result.status!=="ready"){result.ac=null;for(const row of result.rows){row.attack=null;row.damageBonus=null;}}
 return result;
}
