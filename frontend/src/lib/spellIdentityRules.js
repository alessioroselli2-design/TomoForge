import {normalizeRuleName as norm} from "./transformationState";
export const spellIdentityName=value=>{const n=norm(value).replace(/[^a-z0-9]+/g," ").trim();return n==="zona della verita"?"zona di verita":n==="forza fantasmagorica"?"allucinazione di forza":n;};
export const spellIdentityLevel=value=>{const s=String(value??"").trim().toLowerCase();if(s==="trucchetto")return 0;const m=s.match(/^([0-9])(?:\s*°)?(?:\s*livello)?$/);return m?Number(m[1]):null;};
const pool=catalog=>[...(catalog?.baseSpells??[]),...(catalog?.subclassSpells??[]),...(catalog?.invocationSpells??[]),...(catalog?.spiritSessionSpells??[]),...(catalog?.baseSpellAccess??[]),...(catalog?.spellAccess??[])];
const nameOf=r=>typeof r==="string"?r:r?.nome??r?.name;
const cardLevel=c=>spellIdentityLevel(c?.attributes?.livello??c?.attributes?.level??c?.spellLevel);
const hasId=(r,c)=>Boolean(r&&typeof r==="object"&&(r.card_id&&r.card_id===c?.id||r.reference_id&&(r.reference_id===c?.id||[...(Array.isArray(c?.reference_ids)?c.reference_ids:[]),...(Array.isArray(c?.spell_ids)?c.spell_ids:[])].includes(r.reference_id))));
export const spellRecordActive=r=>Boolean(r&&(typeof r!=="object"||r.preparato!==false&&r.prepared!==false));
export function spellRecordTier(r,catalog){
 const level=spellIdentityLevel(typeof r==="object"?r?.livello_incantesimo:null);if(level!==null)return level;
 const rows=pool(catalog).filter(c=>spellIdentityName(c.name)===spellIdentityName(nameOf(r)));
 const byId=[...new Set(rows.filter(c=>hasId(r,c)).map(cardLevel).filter(n=>n!==null))];
 if(byId.length===1)return byId[0];
 const tiers=[...new Set(rows.map(cardLevel).filter(n=>n!==null))];
 return tiers.length===1?tiers[0]:null;
}
export function legacyAmbiguousRecord(r,card,catalog){
 if(!r||!card||spellIdentityName(nameOf(r))!==spellIdentityName(card.name)||spellRecordTier(r,catalog)!==null||hasId(r,card))return false;
 const tiers=new Set(pool(catalog).filter(c=>spellIdentityName(c.name)===spellIdentityName(card.name)).map(cardLevel).filter(n=>n!==null));
 return tiers.size>1;
}
// PHB "Evoca Celestiale" at 7 and Tasha's distinct spell at 5 (etc.):
// a saved name alone cannot authorize both, and updating one cannot overwrite another.
export function spellRecordMatches(r,card,catalog){
 if(!r||!card)return false;
 const direct=hasId(r,card),same=spellIdentityName(nameOf(r))===spellIdentityName(card.name);
 // Avoid scanning the complete catalog for unrelated legacy names during
 // every grimoire render (hundreds of cards times the character's choices).
 if(!direct&&!same)return false;
 const tier=spellRecordTier(r,catalog),wanted=cardLevel(card);
 if(tier!==null&&wanted!==null&&tier!==wanted)return false;
 if(direct)return true;
 return !legacyAmbiguousRecord(r,card,catalog);
}
