import {LIVE_CASTER_ROWS} from "./castingPresentationRows";
import {liveCastingFields,mixedCasterValues} from "./classFeatures";
import {EXHAUSTION_HP_BASE,exhaustionEffectiveHPMax,exhaustionHPBaseKnown} from "./exhaustionRules";
import {movementSpeedText,movementBaseKnown} from "./classMovementSpeed";
import {activeEquipment,deriveEquipment} from "./dynamicEquipment";
import {loadEquipmentCards} from "./dynamicEquipmentData";

const PRESENTED=Symbol("character-card-presentation");
const ABILITIES=["for","des","cos","int","sag","car"];
export const isPresentedCharacter=card=>Boolean(card?.[PRESENTED]);
export function characterCardPresentation(card,dynamic){
 if(!card||card.type!=="character"||!dynamic||isPresentedCharacter(card))return card;
 const original=card.attributes||{};
 const attributes={...original,...liveCastingFields(original,card.source_refs,dynamic)};
 if(exhaustionHPBaseKnown(original)){const max=exhaustionEffectiveHPMax(original);if(max!==null){attributes.punti_ferita=String(max);if(/^\d+$/.test(String(original.pf_attuali??"")))attributes.pf_attuali=String(Math.min(max,Number(original.pf_attuali)));delete attributes[EXHAUSTION_HP_BASE];}}
 // Treat live equipment as a read-only view, never as the saved character base.
 // A missing/unverified equipment source must not silently print the original CA.
 if(dynamic.status==="ready"){
  if(movementBaseKnown(original))attributes.velocita=movementSpeedText(original,card.source_refs,dynamic);
  if(dynamic.ac!==null&&dynamic.ac!==undefined)attributes.classe_armatura=String(dynamic.ac);
  else if(dynamic.hasActive)attributes.classe_armatura="—";
  for(const key of ABILITIES){
   const value=dynamic.scores?.[key];
   if(value!==undefined&&value!==null&&Number(original[key])!==value)attributes[key]=String(value);
  }
  if(dynamic.resistances?.length){
   const raw=original.resistenze;
   const existing=Array.isArray(raw)?raw:typeof raw==="string"?raw.split(/[,;\n]/).map(s=>s.trim()).filter(Boolean):[];
   if(existing.every(s=>typeof s==="string")){
    const values=[...new Map([...existing,...dynamic.resistances].map(v=>[v.toLocaleLowerCase("it"),v])).values()];
    attributes.resistenze=Array.isArray(raw)?values:values.join(", ");
   }
  }
 }else if(dynamic.hasActive||dynamic.status==="error")attributes.classe_armatura="—";
 return {...card,attributes,[PRESENTED]:dynamic.status,[LIVE_CASTER_ROWS]:mixedCasterValues(original,card.source_refs,dynamic)};
}
export function readyCharacterPresentation(card){
 return !isPresentedCharacter(card)||card[PRESENTED]==="ready";
}

// The canvas renderer also receives cards directly from deck/collection printing,
// not necessarily from CardDetail. Resolve there as well, exactly once per export.
export async function resolveCharacterPresentation(card){
 if(!card||card.type!=="character")return card;
 if(isPresentedCharacter(card)){
  if(!readyCharacterPresentation(card))throw Error("Effetti dell’equipaggiamento non verificati. Riprova.");
  return card;
 }
 const attrs=card.attributes||{};
 const ids=activeEquipment(attrs).map(e=>e.card_id);
 const loaded=ids.length?await loadEquipmentCards(ids):{};
 const dynamic={...deriveEquipment(attrs,loaded),hasActive:ids.length>0};
 if(dynamic.status!=="ready")throw Error("Effetti dell’equipaggiamento non verificati. Riprova.");
 return characterCardPresentation(card,dynamic);
}
