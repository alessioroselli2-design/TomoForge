// Prefer the reviewed catalogue to editable collection-card mechanics.
// Keep the original card identity; never mix a reviewed spell's rules with
// the mutable aliases on the personal card.
import {normalizeRuleName as norm} from "./transformationState";
const key=v=>norm(v).replace(/[^a-z0-9]+/g," ").trim();
const levelOf=c=>{
 const raw=String(c?.attributes?.livello??c?.attributes?.level??c?.attributes?.livello_incantesimo??"").toLowerCase().trim();
 if(raw==="trucchetto")return 0;
 const m=raw.match(/^([0-9])(?:\s*°)?(?:\s*livello)?$/);
 return m?Number(m[1]):null;
};
const complete=c=>typeof c?.attributes?.tempo_lancio==="string"&&c.attributes.tempo_lancio.trim()&&typeof c.attributes.durata==="string"&&c.attributes.durata.trim();
const withoutDamageProfile=card=>{if(!card?.attributes?.danno_dadi_verificati&&!card?.attributes?.danno_periodico_verificato&&!Object.hasOwn(card?.attributes??{},"death_ward_verified")&&!Object.hasOwn(card?.attributes??{},"casting_components_verified"))return card;const {danno_dadi_verificati,danno_periodico_verificato,death_ward_verified,casting_components_verified,...attributes}=card.attributes;return {...card,attributes};};
export function reviewedSpellCandidates(card,catalog){
 if(!card||catalog?.edition!=="2014")return [];
 const level=levelOf(card);
 if(level===null)return [];
 return [...(catalog.baseSpells||[]),...(catalog.subclassSpells||[])].filter(r=>key(r.name)===key(card.name)&&levelOf(r)===level&&complete(r));
}
export function verifiedSpellMechanics(card,catalog){
 if(!card||catalog?.edition!=="2014")return withoutDamageProfile(card);
 const level=levelOf(card);
 if(level===null)return withoutDamageProfile(card);
 const candidates=reviewedSpellCandidates(card,catalog);
 if(!candidates.length)return withoutDamageProfile(card);
 // Both projections are drawn from the same reviewed source. If that
 // invariant fails, do not silently substitute conflicting mechanics.
 const reference=candidates[0];
 const fields=["tempo_lancio","durata","concentrazione","scuola","gittata","danno","tiro_salvezza","bersagli_massimi","bersagli_solo_creature","bersagli_aumento_slot","infligge_danno","tipi_danno","richiede_tiro_salvezza","attacco_incantesimo","danno_dadi_verificati","danno_periodico_verificato","death_ward_verified","casting_components_verified"];
 if(candidates.some(r=>fields.some(k=>["danno_dadi_verificati","danno_periodico_verificato","death_ward_verified","casting_components_verified"].includes(k)?JSON.stringify(r.attributes[k]??null)!==JSON.stringify(reference.attributes[k]??null):norm(String(r.attributes[k]??""))!==norm(String(reference.attributes[k]??"")))))return {...card,attributes:{livello:level},description:undefined};
 return {...card,attributes:{...reference.attributes},description:undefined};
}
