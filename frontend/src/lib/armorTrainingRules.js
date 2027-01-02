import {gameClassContexts} from "./classFeatures";
import {armorProficiencies,hasAdvanceFeat} from "./abilityAdvance";
import {trainingGroups} from "./proficiencyRules";
import {equipmentState} from "./characterEquipment";
import {normalizeRuleName as norm} from "./transformationState";
// PHB 2014 p.144: actual armor without proficiency retains its armor class,
// but blocks spellcasting and disadvantages Strength/Dexterity rolls.
const labels={light:"armature leggere",medium:"armature medie",heavy:"armature pesanti",shield:"scudi"};
export function currentArmorTraining(a,refs=[]){
 const contexts=gameClassContexts(a,refs);if(!contexts.length||contexts.some(c=>c.edition!=="2014"))return null;
 const trained=armorProficiencies(a,refs),values=(trainingGroups(a,refs).find(r=>r.label==="Armature")?.values??[]).map(norm);
 return {light:trained.light||values.some(v=>/legger|light|tutt/.test(v)),medium:trained.medium||values.some(v=>/medi|medium|tutt/.test(v)),heavy:trained.heavy||values.some(v=>/pesant|heavy|tutt/.test(v)),shield:contexts.some(c=>["barbarian","cleric","druid","fighter","paladin","ranger","artificer"].includes(c.id))||values.some(v=>/scud|shield/.test(v))||hasAdvanceFeat(a,"medium-armor")};
}
export function armorTrainingPenalty(a,dynamic,refs=[]){
 if(!["ready","partial"].includes(dynamic?.status)||!Array.isArray(dynamic?.rows)||!dynamic.rows.some(r=>r?.kind==="armor"||r?.kind==="shield"))return {active:false,items:[]};
 const training=currentArmorTraining(a,refs);if(!training)return {active:false,items:[]};
 const slots=equipmentState(a);
 const items=dynamic.rows.flatMap(r=>{
  if(!r||!["armor","shield"].includes(r.kind)||!["armor","main","off"].includes(r.slot)||slots[r.slot]?.card_id!==r.card_id||!["armor","item"].includes(slots[r.slot]?.type))return [];
  if(r.kind==="shield"&&r.shield==null)return [];
  const category=r.kind==="shield"?"shield":r.armorCategory;
  if(!Object.hasOwn(labels,category)||training[category])return [];
  return [{id:r.card_id,name:r.name,category,label:labels[category]}];
 });
 return {active:items.length>0,items};
}
export function armorSpellBlock(a,dynamic,refs=[]){
 const p=armorTrainingPenalty(a,dynamic,refs);
 return p.active?"Non puoi lanciare incantesimi indossando armature o scudi senza competenza: "+p.items.map(r=>r.name).join(", ")+".":null;
}
export function armorAbilityDisadvantage(a,ability,dynamic,refs=[]){
 return ["for","des"].includes(ability)&&armorTrainingPenalty(a,dynamic,refs).active;
}
