import {heldArcaneGrimoires} from "./arcaneGrimoireRules";
import {reviewedSpellCandidates,verifiedSpellMechanics} from "./verifiedSpellMechanics";
import {spellIdentityLevel} from "./spellIdentityRules";
import {spellClassCandidates} from "./classFeatures";
export function arcaneGrimoireFocusInfo(a,card,options={}){
 const items=heldArcaneGrimoires(a,options.dynamic);
 if(!items.length||!reviewedSpellCandidates(card,options.catalog).length||options.specialCast||options.arcanum||options.invocation||options.pactFocus||options.scribesFocus||options.scribeScrollCast)return null;
 const mechanics=verifiedSpellMechanics(card,options.catalog),v=mechanics?.attributes?.casting_components_verified,level=spellIdentityLevel(mechanics?.attributes?.livello);
 if(v?.material!==true||!Number.isInteger(level)||level<0||level>9)return null;
 const candidates=spellClassCandidates(a,mechanics,level,{...options,learning:false}).filter(c=>c.maxKnownLevel>=level),possible=candidates.some(c=>c.id==="wizard"&&c.edition==="2014");
 if(!possible)return null;
 const explicit=[...new Set([options.mentalCastSource,options.healClass,options.spellAugment?.caster,options.wildCaster,options.wildSurgeSave?.caster,options.ritualClass,options.persistentMelee?.caster,options.beamCaster,options.rayCaster,options.periodicCaster].filter(Boolean))];
 const actual=explicit.length===1?explicit[0]==="wizard":explicit.length===0&&candidates.length===1&&candidates[0].id==="wizard";
 const reason=!actual?"Il Grimorio Arcano vale solo per un lancio effettivo da Mago.":v.materialExempt!==true?"Il Grimorio Arcano non sostituisce componenti materiali costose, consumate o non verificate.":"";
 const item=items[0];
 return {available:!reason,reason,item:{name:item.name,id:item.card_id,referenceId:item.grimoireReference.referenceId}};
}
export function arcaneGrimoireFocusEvent(a,card,options){
 const p=arcaneGrimoireFocusInfo(a,card,options);
 return p?.available?{name:card.name,caster:"wizard",focus:p.item.name,cardId:p.item.id,referenceId:p.item.referenceId}:null;
}
