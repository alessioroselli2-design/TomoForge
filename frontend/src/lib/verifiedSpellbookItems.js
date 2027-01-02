import {linkedEvolutionReferences} from "./cardEvolutions";
import {effectsConfig} from "./dynamicEquipment";
import {magicItemEligibility} from "./magicItemTraining";
import {normalizeRuleName as norm} from "./transformationState";
// Actual owner's Tasha edition, printed and physical page may be stored
// separately. These objects explicitly function as Wizard spellbooks;
// some are crystal or metal rather than a conventional paper volume.
const tashaSpellbooks={
 "archivio di astromanzia":[119,120],
 "atlante degli orizzonti sconfinati":[119,120,121],
 "codice planare":[120,121],
 "compendio alchemico":[121,122],
 "cristallo della cronistoria":[121,122],
 "grimorio arcano":[127,128],
 "manoscritto ingannevole":[128,129],
 "sillabario delle emozioni":[131,132],
 "tomo di spiriti e carne":[135,136],
 "trattato fulminante":[136,137],
 "versi protettivi":[136,137],
};
const key=v=>norm(v).replace(/\s*\(\+?[123]\)\s*$/,"").replace(/\s*\+[123]\s*$/,"").replace(/[^a-z0-9 ]/g," ").replace(/\s+/g," ").trim();
const textOf=r=>[r?.description,r?.descrizione,r?.attributes?.description,r?.attributes?.descrizione,r?.attributes?.proprieta_e_effetti&&JSON.stringify(r.attributes.proprieta_e_effetti)].filter(v=>typeof v==="string").join(" ");
const sourceName=r=>[r?.filename,r?.file_name,r?.title,r?.manual_title,r?.source_title,r?.manual].filter(v=>typeof v==="string").join(" ");
const sourcePage=r=>[r?.page,r?.physicalPage,r?.physical_page].map(Number).filter(n=>Number.isSafeInteger(n)&&n>0);
export function verifiedSpellbookReference(reference){
 if(!reference||reference.is_trusted!==true||reference.review_status&&reference.review_status!=="verified"||typeof reference.id!=="string"||!reference.id||typeof reference.name!=="string"||reference.reference_type!=="item")return null;
 const a=reference.attributes??{},rarity=norm(a.rarita??a.rarity),attunement=a.sintonia??a.attunement;
 if(!rarity||!/(comune|rar[oa]|leggendari[oa]|common|rare|legendary)/.test(rarity)||attunement!==true&&(!norm(attunement)||/^(no|nessuna|non richiesta|non necessario|false)$/.test(norm(attunement))))return null;
 const refs=Array.isArray(reference.source_refs)?reference.source_refs:[],source=refs.find(r=>sourceName(r)&&sourcePage(r).length);
 if(!source)return null;
 const n=key(reference.name),identity=/^grimorio arcano(?: (?:o |e )?[123]){1,3}$/.test(n)?"grimorio arcano":n,pages=tashaSpellbooks[identity],exact=Boolean(pages&&refs.some(r=>/tasha/i.test(sourceName(r))&&sourcePage(r).some(p=>pages.includes(p))));
 // A different trusted book can qualify only with explicit source text
 // stating it functions as a spellbook, not merely mentioning spells,
 // the word book, or containing magical writing.
 const text=norm(textOf(reference)).replace(/[\s\n]+/g," ");
 const explicit=/(?:funziona|funge|ha la funzione|puo usare|puoi usare|puo essere usato|puo essere utilizzato|functions|serves|can use|can be used)[^.]{0,100}(?:come (?:un |il )?libro (?:degli|di) incantesimi|as (?:a |your )?spellbook)/.test(text);
 if(!exact&&!explicit)return null;
 return {referenceId:reference.id,name:reference.name,edition:"2014",source:exact?"Tasha":sourceName(source)};
}
export function verifiedAttunedSpellbooks(a,loaded={}){
 const rows=effectsConfig(a).attuned;
 return rows.flatMap(entry=>{
  const {card,reference}=loaded[entry.id]??{},refs=linkedEvolutionReferences(card??{});
  if(card?.id!==entry.id||card.type!=="item"||refs.length!==1||reference?.id!==refs[0])return [];
  const book=verifiedSpellbookReference(reference),attunement=reference?.attributes?.sintonia??reference?.attributes?.attunement;
  if(!book||typeof attunement==="string"&&magicItemEligibility(a,attunement)?.status==="blocked")return [];
  return [{id:card.id,name:card.name??reference.name,referenceId:book.referenceId,source:book.source}];
 });
}
