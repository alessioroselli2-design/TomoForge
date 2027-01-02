import {verifiedSpellbookReference} from "./verifiedSpellbookItems";
import {linkedEvolutionReferences} from "./cardEvolutions";
import {effectsConfig} from "./dynamicEquipment";
import {magicItemEligibility} from "./magicItemTraining";
import {equipmentState} from "./characterEquipment";
import {normalizeRuleName as norm} from "./transformationState";

const rarityBonus=v=>{
 const text=norm(v),m=text.match(/^(.+?)\s*\(\+([123])\)$/),value=({"non comune":1,"uncommon":1,"raro":2,"rara":2,"rare":2,"molto raro":3,"molto rara":3,"very rare":3})[m?m[1]:text]??null;
 return m&&Number(m[2])!==value?null:value;
};
export function verifiedArcaneGrimoireIdentity(ref){
 const b=verifiedSpellbookReference(ref);
 return b?.source==="Tasha"&&/^grimorio arcano(?:\s*(?:\(.*\)|\+[123]))?$/.test(norm(ref.name))?{referenceId:ref.id}:null;
}
export function verifiedArcaneGrimoire(card,ref){
 if(!verifiedArcaneGrimoireIdentity(ref))return null;
 const nameBonus=Number(norm(ref.name).match(/(?:\+([123])|\(\+?([123])\))$/)?.slice(1).find(Boolean))||null;
 const sourceBonus=rarityBonus(ref.attributes?.rarita??ref.attributes?.rarity);
 const selected=rarityBonus(card?.attributes?.rarita??card?.attributes?.rarity);
 const bonus=nameBonus??sourceBonus??selected;
 if(!bonus||[nameBonus,sourceBonus,selected].some(v=>v!==null&&v!==bonus))return null;
 return {referenceId:ref.id,bonus};
}
export function heldArcaneGrimoires(a,dynamic){
 if(!["ready","partial"].includes(dynamic?.status))return [];
 const slots=equipmentState(a),attuned=a.effetti_equipaggiamento?.attuned;
 if(!Array.isArray(attuned))return [];
 return (dynamic.heldArcaneGrimoires??[]).filter(r=>["main","off"].includes(r.slot)&&slots[r.slot]?.card_id===r.card_id&&slots[r.slot]?.type==="item"&&attuned.some(t=>t?.id===r.card_id)&&typeof r.grimoireReference?.referenceId==="string");
}
export function arcaneGrimoireBonus(a,dynamic){
 return Math.max(0,...heldArcaneGrimoires(a,dynamic).map(r=>r.grimoireReference.bonus).filter(b=>[1,2,3].includes(b)));
}
export function attunedArcaneGrimoire(a,loaded={}){
 return effectsConfig(a).attuned.some(entry=>{
  const {card,reference}=loaded[entry.id]??{},refs=linkedEvolutionReferences(card??{}),requirement=reference?.attributes?.sintonia??reference?.attributes?.attunement;
  return card?.id===entry.id&&card.type==="item"&&refs.length===1&&reference?.id===refs[0]&&verifiedArcaneGrimoireIdentity(reference)&&magicItemEligibility(a,requirement)?.status!=="blocked";
 });
}
// Tasha p.127: the attack/DC paragraph requires holding the book. Its
// separate Arcane Recovery property does not impose that hand requirement.
export const arcaneRecoveryBudget=(a,c,dynamic,loaded)=>Math.ceil(c.level/2)+(c.id==="wizard"&&c.edition==="2014"&&(heldArcaneGrimoires(a,dynamic).length||attunedArcaneGrimoire(a,loaded))?1:0);
