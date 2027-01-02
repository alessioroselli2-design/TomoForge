import {druidComponentPlan} from "./beastSpellRules";
import {spellIdentityLevel} from "./spellIdentityRules";
import {gameRuleset} from "./turnActions";
import {gameClassContexts,spellClassCandidates} from "./classFeatures";
import {rangerOption} from "./optionalRanger";
import {equipmentState} from "./characterEquipment";
import {reviewedSpellCandidates,verifiedSpellMechanics} from "./verifiedSpellMechanics";

// PHB 2014 druid spellcasting and Tasha physical p.66 Ranger 2 optional
// focus. Its actual use substitutes only ordinary, non-consumed materials.
export function druidicFocusCasters(a,refs=[]){
 return gameClassContexts(a,refs).filter(c=>c.edition==="2014"&&(c.id==="druid"||c.id==="ranger"&&rangerOption(a,"focus",refs))).map(c=>c.id);
}
const explicitSources=options=>[options.mentalCastSource,options.healClass,options.spellAugment?.caster,options.wildCaster,options.wildSurgeSave?.caster,options.ritualClass,options.persistentMelee?.caster,options.beamCaster,options.rayCaster].filter(Boolean);
export function druidicFocusInfo(a,card,options={}){
 const refs=options.sourceRefs,catalog=options.catalog;
 const eligible=druidicFocusCasters(a,refs);
 if(!eligible.length||gameRuleset(a,refs)!=="2014"||!reviewedSpellCandidates(card,catalog).length||options.specialCast||options.invocation||options.arcanum||options.pactFocus)return null;
 const mechanics=verifiedSpellMechanics(card,catalog),v=mechanics?.attributes?.casting_components_verified,level=spellIdentityLevel(mechanics?.attributes?.livello);
 if(v?.material!==true||!Number.isInteger(level)||level<0||level>9)return null;
 if(druidComponentPlan(a,card,options)?.materialWaived)return null;
 const candidates=spellClassCandidates(a,mechanics,level,{...options,learning:false}).filter(c=>c.maxKnownLevel>=level),possible=candidates.filter(c=>eligible.includes(c.id));
 if(!possible.length)return null;
 const explicit=[...new Set(explicitSources(options))],caster=explicit.length===1?possible.find(c=>c.id===explicit[0]):explicit.length===0&&candidates.length===1?possible[0]:null;
 const eq=equipmentState(a);
 const item=["ready","partial"].includes(options.dynamic?.status)?options.dynamic.heldDruidicFocuses?.find(row=>["main","off"].includes(row.slot)&&row.type==="item"&&eq[row.slot]?.type==="item"&&eq[row.slot]?.card_id===row.card_id&&row.druidicFocusReference?.edition==="2014"):null;
 const reason=!caster?"Il focus vale per il lancio da Druido o Ranger: occorre una fonte effettiva non ambigua.":v.materialExempt!==true?"Il focus non sostituisce componenti materiali costose, consumate o non verificate.":!item?"Impugna una carta di focus druidico collegata al manuale verificato.":"";
 return {available:!reason,reason,caster:caster?.id??null,item:item?{id:item.card_id,name:item.name,referenceId:item.druidicFocusReference.id}:null};
}
export function druidicFocusCastEvent(a,card,options={}){
 const p=druidicFocusInfo(a,card,options);
 return p?.available?{name:card.name,caster:p.caster,focus:p.item.name,cardId:p.item.id,referenceId:p.item.referenceId}:null;
}
export function validDruidicFocusEvent(r){
 const text=(v,max)=>typeof v==="string"&&v.trim().length>0&&v.length<=max;
 return Boolean(r&&["druid","ranger"].includes(r.caster)&&text(r.name,200)&&text(r.focus,300)&&text(r.cardId,200)&&text(r.referenceId,200));
}
