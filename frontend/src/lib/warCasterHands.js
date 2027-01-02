import {activeWildForm} from "./wildShapeRules";
import {druidComponentPlan} from "./beastSpellRules";
import {equipmentState} from "./characterEquipment";
import {hasAdvanceFeat} from "./abilityAdvance";
import {gameRuleset} from "./turnActions";
import {knownMetamagic} from "./advancedClassRules";
import {pactBlade} from "./warlockPacts";
import {reviewedSpellCandidates,verifiedSpellMechanics} from "./verifiedSpellMechanics";
import {normalizeRuleName as norm} from "./transformationState";

// PHB 2014 p.168 and p.203. Only enforce an actual verified S-without-M
// rule here. Material spells have separate focus/material and special-cast
// rules (including features that remove their components), so do not infer
// a free-hand requirement for them from spell text or from inventory alone.
export function somaticHandsPlan(a,card,options={}){
 const refs=options.sourceRefs,catalog=options.catalog;
 if(gameRuleset(a,refs)!=="2014"||!card||options.specialCast||options.invocation||!reviewedSpellCandidates(card,catalog).length)return null;
 const mechanics=verifiedSpellMechanics(card,catalog),v=mechanics?.attributes?.casting_components_verified;
 if(v?.somatic!==true||v?.material!==false)return null;
 // The beast spell gate owns casting eligibility in a verified Wild Shape.
 // A previously held weapon/shield is not an ordinary two-hand blocker in that form.
 if(activeWildForm(a)||druidComponentPlan(a,card,options))return null;
 const hands=equipmentState(a),blade=pactBlade(a,catalog,refs);
 const held={...hands,...(blade?{[blade.pactSlot]:{type:"weapon",name:blade.name,card_id:blade.pactBoundCardId??blade.id}}:{})};
 if(!held.main||!held.off)return null;
 const occupied=[held.main,held.off];
 const weaponOrShield=row=>row.type==="weapon"||row.type==="armor"&&/^(scudo|shield)(\b|\s|$)/.test(norm(row.name))||
  options.dynamic?.status==="ready"&&options.dynamic.rows?.some(r=>r.card_id===row.card_id&&["weapon","shield"].includes(r.kind));
 if(options.metamagic==="subtle"&&knownMetamagic(a,refs).includes("subtle"))return {method:"subtle",hands:occupied.map(x=>x.name)};
 if(hasAdvanceFeat(a,"war-caster")&&occupied.some(weaponOrShield))return {method:"war-caster",hands:occupied.map(x=>x.name)};
 return {method:null,hands:occupied.map(x=>x.name),block:"Componenti somatiche: libera una mano effettiva. Incantatore da Guerra permette i gesti mentre impugni armi o uno scudo."};
}
