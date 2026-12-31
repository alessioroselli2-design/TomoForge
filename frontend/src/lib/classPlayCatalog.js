import {giantInfusedWeapon} from "./giantBarbarian";
import {armorWeapon} from "./artificerArmorSmith";
import {psychicBlade} from "./soulknifeRules";
import {improvisedWeapon} from "./grappleMountFeats";
import {beastWeapon} from "./beastBarbarian";
import {kenseiWeapon} from "./kensei";
import {pactBlade} from "./warlockPacts";
import {normalizeRuleName as norm} from "./transformationState";
import {equipmentInventory,equipmentState} from "./characterEquipment";

export const canonicalClassName=v=>["ranger","esploratore","esploratrice"].includes(norm(v))?"ranger":norm(v);
export function catalogClass(catalog,context){
 if(catalog?.edition!==context?.edition)return null;
 const matches=(catalog.classes||[]).filter(r=>r.source?.edition===context.edition&&canonicalClassName(r.name)===canonicalClassName(context.name));
 return matches.length===1?matches[0]:null;
}
export function importedFeature(catalog,context,label){
 const record=catalogClass(catalog,context);
 return Boolean(record?.progression?.some(r=>r.level<=context.level&&norm(r.label).includes(norm(label))));
}
export function ownedWeapons(attrs,catalog,context){
 if(catalog?.edition!==context?.edition)return [];
 const names=new Set(equipmentInventory(attrs).flatMap(e=>typeof e==="string"?[norm(e)]:e&&typeof e==="object"?[norm(e.nome||e.name)]:[]));
 const linked=new Set(equipmentInventory(attrs).flatMap(e=>e&&typeof e==="object"&&e.reference_id?[e.reference_id]:[]));
 try{for(const r of Object.values(equipmentState(attrs)))if(r.type==="weapon")names.add(norm(r.name));}catch{return [];}
 const armor=context.edition==="2014"?armorWeapon(attrs):null;
 const blade=context.edition==="2014"?pactBlade(attrs,catalog):null,beast=context.edition==="2014"?beastWeapon(attrs):null,improvised=context.edition==="2014"?improvisedWeapon(attrs):null;
 return [...(catalog.weapons||[]).filter(w=>w.source?.edition===context.edition&&(names.has(norm(w.name))||linked.has(w.id))),...(blade?[blade]:[]),...(beast?[beast]:[]),...(improvised?[improvised]:[]),...(armor?[armor]:[]),...(context.edition==="2014"&&psychicBlade(attrs)?[psychicBlade(attrs)]:[])].map(w=>giantInfusedWeapon(attrs,w));
}
const monkWeapon=(a,w)=>Boolean(w&&(w.category==="semplice_mischia"&&!w.heavy&&!w.twoHanded||norm(w.name)==="spada corta"||kenseiWeapon(a,w)));
export function canUseMartialArts(attrs,weapon,mode,catalog){
 // Active armor and shields always block the 2014 Martial Arts feature.
 let entries;try{entries=Object.entries(equipmentState(attrs));}catch{return false;}
 if(entries.some(([slot,r])=>slot==="armor"||(["main","off","worn"].includes(slot)&&r.type==="armor")))return false;
 if(catalog&&entries.some(([slot,r])=>["main","off"].includes(slot)&&(r.type!=="weapon"||!monkWeapon(attrs,(catalog.weapons||[]).find(w=>norm(w.name)===norm(r.name))))))return false;
 if(!weapon)return mode==="melee";
 return monkWeapon(attrs,weapon)&&(mode==="melee"||weapon.thrown||kenseiWeapon(attrs,weapon)&&isWeaponRanged(weapon)&&mode==="ranged");
}
export const isWeaponMelee=w=>w?.category?.endsWith("_mischia");
export const isWeaponRanged=w=>w?.category?.endsWith("_distanza");
