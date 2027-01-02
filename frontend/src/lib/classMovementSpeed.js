import {divineFlightBase} from "./sorcererOrigins";
import {armorStrengthReduction} from "./armorStrengthRules";
import {propulsionArmor} from "./artificerInfusions";
import {selfSlowed} from "./slowSpellRules";
import {freedomActive} from "./freedomSpellRules";
import {confusionMovementBlocked} from "./confusionRules";
import {freedomSuppressesCondition,speedReductionPlan,speedReductionRows} from "./freedomSpellRules";
import {giftDepthsKnown} from "./warlockSenses";
import {deftRoving} from "./deftExplorer";
import {alterSelfAquatic} from "./alterSelfRules";
import {travelSelfBonuses} from "./travelSpellRules";
import {exhaustionLevel2014} from "./exhaustionRules";
import {gameClassContexts} from "./classFeatures";
import {equipmentState} from "./characterEquipment";
import {activeWildForm,wildDefenseTraits} from "./wildShapeRules";
import {activePolymorph} from "./shapechanger";
import {readStarryState,normalizeRuleName as norm} from "./transformationState";
import {gameRuleset,turnState} from "./turnActions";
// Owner PHB 2014 p.91 Monk, p.49 Barbarian. Store provenance instead of
// blindly adding class bonuses to legacy character speeds which may already
// contain them. The new field is metadata; velocita remains the entered base.
export const MOVEMENT_BASE_KEY="velocita_base_gioco";
const num=v=>{if(String(v??"").trim()===""||!/^\d+(?:[.,]\d+)?$/.test(String(v).trim()))return null;const n=Number(String(v).replace(",","."));return Number.isFinite(n)&&n>=0&&n<=1000?n:null;};
const round=x=>Math.round(x*100)/100;
// Owner PHB 2014 pp. 290–291: grapple/restrain and the conditions
// which prohibit movement set all speeds to zero regardless of bonuses;
// exhaustion levels 2–4 halve, level 5 reduces to zero, level 6 is death.
// Incapacitated alone does not set speed to zero. Do not mix 2024 exhaustion.
const noMovement=new Set(["afferrato","trattenuto","paralizzato","stordito","pietrificato","privo di sensi"]);
const movementConditionKey=v=>{const n=norm(v);return ({afferrata:"afferrato",grappled:"afferrato",trattenuta:"trattenuto",restrained:"trattenuto",intralciato:"trattenuto",intralciata:"trattenuto",paralizzata:"paralizzato",paralyzed:"paralizzato",stordita:"stordito",stunned:"stordito",pietrificata:"pietrificato",petrified:"pietrificato",incosciente:"privo di sensi","priva di sensi":"privo di sensi",unconscious:"privo di sensi"})[n]??n;};
export function movementRestriction(a,refs=[]){
 try{
  if(turnState(a).surprised)return {factor:0,reason:"Sorpreso"};
  if(confusionMovementBlocked(a))return {factor:0,reason:"Confusione: comportamento obbligatorio"};
  if(turnState(a).steadyAim)return {factor:0,reason:"Mira Ferma"};
  // Levistus explicitly sets all speeds to zero, unlike mere incapacitation.
  if(a?.suppliche_azioni_gioco?.tomb)return {factor:0,reason:"Tomba di Levistus"};
  const conditions=Array.isArray(a?.effetti_attivi)?a.effetti_attivi:[];
  const immune=new Set(wildDefenseTraits(a).conditions.map(movementConditionKey));
  const blocked=conditions.find(r=>r?.kind==="condition"&&!freedomSuppressesCondition(a,r)&&noMovement.has(movementConditionKey(r.name))&&!immune.has(movementConditionKey(r.name)));
  if(blocked)return {factor:0,reason:blocked.name};
  if(speedReductionRows(a).some(r=>r.movement_reduction.kind==="factor"&&r.movement_reduction.value===0))return {factor:0,reason:"Riduzione velocità"};
  if(a?.tiri_salvezza_morte?.status==="dead")return {factor:0,reason:"Morte"};
  const n=exhaustionLevel2014(a,refs);
  if(n===null)return {factor:null,reason:"Indebolimento non verificabile"};
  if(n>=5)return {factor:0,reason:"Indebolimento "+n};
  const slow=selfSlowed(a)&&!freedomActive(a);if(n>=2)return {factor:slow?0.25:0.5,reason:"Indebolimento "+n+(slow?" · Lentezza":"")};
  return {factor:slow?0.5:1,reason:slow?"Lentezza":""};
 }catch{return {factor:null,reason:"Stato di movimento non verificabile"};}
}
export function applyMovementRestriction(a,speed,refs=[]){
 const {factor}=movementRestriction(a,refs);
 if(speed===null||speed===undefined||!Number.isFinite(speed)||factor===null)return null;
 return round(speedReductionPlan(a,Math.max(0,speed))*factor);
}
const pieces=v=>String(v??"").trim().split(/[,;]\s*(?=[a-zA-Zà-ù])/i);
const walkingPart=v=>String(v??"").match(/^\s*(\d+(?:[.,]\d+)?)\s*(?:metri|m)?\s*$/i);
const otherPart=v=>String(v??"").match(/^\s*(scalare|arrampicarsi|arrampicata|nuotare|nuoto|volare|volo|scavare|scavo|climb|swim|fly|burrow)\s+(\d+(?:[.,]\d+)?)\s*(?:metri|m)?\s*$/i);
export function movementBaseKnown(a){
 const m=a?.[MOVEMENT_BASE_KEY];
 return Boolean(m?.version===1&&["entered","race"].includes(m.origin)&&(!m.reference_id||typeof m.reference_id==="string"));
}
export function rawWalkingSpeed(v){
 const match=walkingPart(pieces(v)[0]);
 return match?num(match[1]):null;
}
export function movementBaseMarker(a,refs=[],{origin="entered",reference_id}={}){
 if(gameRuleset(a,refs)!=="2014"||rawWalkingSpeed(a?.velocita)===null||!["entered","race"].includes(origin)||movementBaseKnown(a))return {};
 return {[MOVEMENT_BASE_KEY]:{version:1,origin,...(origin==="race"&&typeof reference_id==="string"&&reference_id.trim()?{reference_id}: {})}};
}
// Exact trusted source, returned by the library apply endpoint, is required
// before interpreting an imported speed as 2014 movement. A subrace is more
// specific than its parent, but a manual or legacy value is never overwritten.
export function applyRaceMovementReference(original,next,payload){
 const type=payload?.reference_type;
 if(!["race","subrace"].includes(type)||!payload?.name)return next;
 const out={...next},sourceName=norm(payload.name),subrace=norm(original?.sottorazza),race=norm(original?.razza);
 if(type==="subrace"&&!subrace)out.sottorazza=payload.name;
 if(gameRuleset(out,payload.source_refs)!=="2014"||payload.movement_base_2014!==true||typeof payload.reference_id!=="string"||!payload.reference_id.trim()){
  // Don't convert a foreign or unverified edition's imported value to a
  // new character's entered base on save. Existing values are unchanged.
  if(gameRuleset(out,payload.source_refs)==="2014"){
   if(String(original?.velocita??"").trim()==="")out.velocita=original?.velocita??"";
   if(type==="subrace"&&!subrace&&movementBaseKnown(original)&&original[MOVEMENT_BASE_KEY].origin==="race"){out.velocita="";delete out[MOVEMENT_BASE_KEY];}
  }
  return out;
 }
 const value=payload.attributes?.velocita;
 const empty=String(original?.velocita??"").trim()==="",m=original?.[MOVEMENT_BASE_KEY];
 const replaces=type==="subrace"&&(!subrace||subrace===sourceName)&&movementBaseKnown(original)&&m.origin==="race"&&m.reference_id!==payload.reference_id&&!!m.reference_id;
 const exact=type==="subrace"?(!subrace||sourceName===subrace):!subrace&&(!race||race===sourceName);
 if(rawWalkingSpeed(value)===null||!exact||(!empty&&!replaces)){
  if(empty)out.velocita=original?.velocita??"";
  // A selected subrace whose speed is not certain cannot inherit a
  // previously imported parent value by assumption.
  if(type==="subrace"&&!subrace&&movementBaseKnown(original)&&m.origin==="race"&&m.reference_id!==payload.reference_id){out.velocita="";delete out[MOVEMENT_BASE_KEY];}
  return out;
 }
 out.velocita=value;delete out[MOVEMENT_BASE_KEY];
 Object.assign(out,movementBaseMarker(out,payload.source_refs,{origin:"race",reference_id:payload.reference_id}));
 return out;
}
// Manual changes must not retain an obsolete source identity. Values chosen
// by the player remain authoritative; a changed race invalidates only a
// source-filled value, never a manually entered/legacy one.
export function editMovementField(attrs,key,value,refs=[]){
 const next={...attrs,[key]:value},marker=attrs?.[MOVEMENT_BASE_KEY];
 if(key==="velocita"&&String(attrs?.velocita??"")!==String(value??"")&&movementBaseKnown(attrs)){
  if(gameRuleset(next,refs)==="2014")next[MOVEMENT_BASE_KEY]={version:1,origin:"entered"};else delete next[MOVEMENT_BASE_KEY];
 }else if(["razza","sottorazza"].includes(key)&&norm(attrs?.[key])!==norm(value)&&movementBaseKnown(attrs)&&marker.origin==="race"){
  delete next[MOVEMENT_BASE_KEY];next.velocita="";
 }
 return next;
}
// Only worn armor and a wielded shield count. For a live verified equipment
// projection use its classified rows; with no projection, use exact imported
// gear metadata when available and keep unresolved armor types uncertain.
function armorFacts(a,dynamic,catalog){
 let equipped;try{equipped=equipmentState(a);}catch{return {worn:null,heavy:null,shield:null};}
 if(dynamic?.status==="ready"&&Array.isArray(dynamic.rows)){
  const armor=dynamic.rows.find(r=>r.kind==="armor"&&r.slot==="armor"),shield=dynamic.rows.some(r=>r.kind==="shield"&&["main","off"].includes(r.slot));
  return {worn:Boolean(armor),heavy:armor?(["heavy","medium","light"].includes(armor.armorCategory)?armor.armorCategory==="heavy":null):false,shield};
 }
 const gear=(catalog?.edition==="2014"?catalog.gear??[]:[]);
 const find=r=>{if(!r)return null;const matches=gear.filter(x=>x.source?.edition==="2014"&&norm(x.name)===norm(r.name));if(!matches.length)return null;return matches.every(x=>x.kind===matches[0].kind&&x.armorCategory===matches[0].armorCategory)?matches[0]:null;};
 const armor=equipped.armor,record=find(armor);
 const worn=armor?(record?record.kind==="armor":armor.type==="armor"?true:null):false;
 const heavy=worn===false?false:worn===true&&["heavy","medium","light"].includes(record?.armorCategory)?record.armorCategory==="heavy":null;
 const hands=["main","off"].map(slot=>equipped[slot]).filter(Boolean),possible=hands.map(r=>{const c=find(r);return c?c.kind==="shield":r.type==="weapon"?false:r.type==="armor"&&/^scudo(?:\s|$)/.test(norm(r.name))?true:null;});
 return {worn,heavy,shield:possible.includes(true)?true:possible.includes(null)?null:false};
}
export function classMovementBonuses(a,refs=[],dynamic,catalog){
 const contexts=gameClassContexts(a,refs).filter(c=>c.edition==="2014"),monk=contexts.find(c=>c.id==="monk"&&c.level>=2),barbarian=contexts.find(c=>c.id==="barbarian"&&c.level>=5);
 const propulsion=propulsionArmor(a,refs)?1.5:0,weight=armorStrengthReduction(a,refs,dynamic),penalty=weight?.reduction??0,unknownWeight=weight?.reduction===null;
 if(!monk&&!barbarian)return {monk:0,barbarian:0,...(propulsion?{propulsion}:{}),...(penalty?{armorPenalty:penalty}:{}),total:unknownWeight?null:propulsion-penalty,unknown:unknownWeight};
 // Body/equipment compatibility is not inferred for a transformed form.
 if(activeWildForm(a)||activePolymorph(a))return {monk:0,barbarian:0,total:0,unknown:false};
 const armor=armorFacts(a,dynamic,catalog),l=monk?.level??0,m=l>=18?9:l>=14?7.5:l>=10?6:l>=6?4.5:3;
 const monkBonus=monk?(armor.worn===true||armor.shield===true?0:armor.worn===false&&armor.shield===false?m:null):0;
 const barbarianBonus=barbarian?(armor.heavy===true?0:armor.heavy===false?3:null):0;
 return {monk:monkBonus,barbarian:barbarianBonus,...(propulsion?{propulsion}:{}),...(penalty?{armorPenalty:penalty}:{}),total:unknownWeight||monkBonus===null||barbarianBonus===null?null:monkBonus+barbarianBonus+propulsion-penalty,unknown:unknownWeight||monkBonus===null||barbarianBonus===null};
}
export function movementWalkingBase(a,refs=[],dynamic,catalog){
 const wild=activeWildForm(a),poly=activePolymorph(a),raw=rawWalkingSpeed(wild?.form.speed??poly?.form.speed??a?.velocita);
 if(raw===null)return null;
 if(raw===0||wild||poly||!movementBaseKnown(a))return raw;
 const b=classMovementBonuses(a,refs,dynamic,catalog);
 return b.unknown?null:round(Math.max(0,raw+b.total));
}
// The Dragon constellation gains a separate temporary flight mode at
// actual Druid level 10. Its hover is not a permanent printed statistic.
export function starryFlightInfo(a,refs=[],dynamic,catalog){
 const form=readStarryState(a),druid=gameClassContexts(a,refs).find(c=>c.id==="druid"&&c.edition==="2014"&&["circolo delle stelle","circle of stars","circle of the stars"].includes(c.sub));
 if(form?.variant!=="dragon"||!(druid?.level>=10)||activeWildForm(a)||activePolymorph(a))return null;
 const bonuses=classMovementBonuses(a,refs,dynamic,catalog),declared=bonuses.unknown?null:round(Math.max(0,6+bonuses.total+travelSelfBonuses(a,refs).speed));
 return {base:6,declared,effective:applyMovementRestriction(a,declared,refs),hover:true};
}
// A Divine Soul manifestation is a temporary flight mode, not a change
// to the stored racial base or printable movement speed. No hover grant.
export function divineFlightInfo(a,refs=[],dynamic,catalog){
 const base=divineFlightBase(a,refs);if(base===null||activeWildForm(a)||activePolymorph(a))return null;
 const bonuses=classMovementBonuses(a,refs,dynamic,catalog),declared=bonuses.unknown?null:round(Math.max(0,base+bonuses.total+travelSelfBonuses(a,refs).speed));
 return {base,declared,effective:applyMovementRestriction(a,declared,refs),hover:false};
}
export function movementDeclaredModes(a,refs=[],dynamic,catalog){
 const raw=activeWildForm(a)?.form.speed??activePolymorph(a)?.form.speed??a?.velocita;
 const mode={walk:rawWalkingSpeed(raw),climb:null,swim:null,fly:null,burrow:null};
 const labels={"scalare":"climb","arrampicarsi":"climb","arrampicata":"climb","climb":"climb","nuotare":"swim","nuoto":"swim","swim":"swim","volare":"fly","volo":"fly","fly":"fly","scavare":"burrow","scavo":"burrow","burrow":"burrow"};
 for(const p of pieces(raw).slice(1)){const m=otherPart(p);if(m)mode[labels[norm(m[1])]]=num(m[2]);}
 const travel=travelSelfBonuses(a,refs).speed;
 for(const k of Object.keys(mode))if(mode[k]!==null&&mode[k]>0)mode[k]=round(mode[k]+travel);
 const aquatic=()=>{if((alterSelfAquatic(a)||giftDepthsKnown(a,refs)||deftRoving(a,refs)&&!activeWildForm(a)&&!activePolymorph(a))&&mode.walk!==null)mode.swim=Math.max(mode.swim??0,mode.walk);if(deftRoving(a,refs)&&!activeWildForm(a)&&!activePolymorph(a)&&mode.walk!==null)mode.climb=Math.max(mode.climb??0,mode.walk);const flight=starryFlightInfo(a,refs,dynamic,catalog);if(flight?.declared!=null)mode.fly=Math.max(mode.fly??0,flight.declared);const divine=divineFlightInfo(a,refs,dynamic,catalog);if(divine?.declared!=null)mode.fly=Math.max(mode.fly??0,divine.declared);return mode;};
 if(!movementBaseKnown(a)||activeWildForm(a)||activePolymorph(a))return aquatic();
 const b=classMovementBonuses(a,refs,dynamic,catalog);
 for(const k of Object.keys(mode))if(mode[k]!==null&&mode[k]>0)mode[k]=b.unknown?null:round(Math.max(0,mode[k]+b.total));
 return aquatic();
}
// Persistent sheet/print view only, no temporary action/round modifiers.
export function movementSpeedText(a,refs=[],dynamic,catalog){
 const raw=a?.velocita;
 if(activeWildForm(a)||activePolymorph(a)||rawWalkingSpeed(raw)===null)return raw??"";
 if(!movementBaseKnown(a)){if(!giftDepthsKnown(a,refs))return raw??"";const base=rawWalkingSpeed(raw),parts=pieces(raw),swim=parts.slice(1).map(otherPart).find(m=>m&&["nuotare","nuoto","swim"].includes(norm(m[1])));return swim&&num(swim[2])>=base?raw: [parts[0],...parts.slice(1).filter(p=>{const m=otherPart(p);return !m||!["nuotare","nuoto","swim"].includes(norm(m[1]));}),"nuoto "+base.toLocaleString("it-IT")+" m"].join(", ");}
 const b=classMovementBonuses(a,refs,dynamic,catalog);
 if(b.unknown)return "— (equipaggiamento da verificare)";
 if(!b.total&&!giftDepthsKnown(a,refs))return raw;
 const segments=pieces(raw);
 const fmt=n=>round(n).toLocaleString("it-IT",{maximumFractionDigits:2,useGrouping:false});
 const add=n=>n===0?0:round(Math.max(0,n+b.total));
 const walk=add(rawWalkingSpeed(raw));let rest=segments.slice(1).map(s=>{const m=otherPart(s);return m&&num(m[2])!==null?m[1]+" "+fmt(add(num(m[2])))+" m":s;});if(giftDepthsKnown(a,refs)){const swim=rest.map(otherPart).find(m=>m&&["nuotare","nuoto","swim"].includes(norm(m[1])));if(!swim||num(swim[2])<walk){rest=rest.filter(s=>{const m=otherPart(s);return !m||!["nuotare","nuoto","swim"].includes(norm(m[1]));});rest.push("nuoto "+fmt(walk)+" m");}}return [fmt(walk)+" m",...rest].join(", ");
}
