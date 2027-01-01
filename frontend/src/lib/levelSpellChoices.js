import {classSpellcasting,gameClassContexts} from "./classFeatures";
import {spellSelectionCapacity,spellLearningOptionsForClass} from "./spellLearningRules";
import {addWizardBookSpell,wizardBookLearningOptions} from "./spellbookRules";
import {learnMagicalSecret,magicalSecretsGrants,magicalSecretsOptions} from "./magicalSecrets";
import {reviewedChoiceCards} from "./verifiedSpellMechanics";
import {spellIdentityLevel,spellRecordMatches,spellRecordActive,legacyAmbiguousRecord} from "./spellIdentityRules";

// Only the new class level creates new choices. Daily preparation, copies
// paid for with time/gold, optional cantrip replacements and legacy deficits
// remain separate actions in the grimoire. No automatic arbitrary spell pick.
const list=v=>Array.isArray(v)?v:typeof v==="string"?v.split(/[\n;,]+/).map(x=>x.trim()).filter(Boolean):[];
const tier=r=>spellIdentityLevel(r?.attributes?.livello??r?.attributes?.level??r?.spellLevel);
const ownRows=(a,c)=>[...list(a.incantesimi),...list(a.incantesimi_preparati),...list(a.trucchetti)].filter(r=>typeof r==="string"||!r?.classe_incantatrice||r.classe_incantatrice===c.id);
const existing=(a,c,card,catalog,includeUnprepared=false)=>ownRows(a,c).some(r=>(includeUnprepared||spellRecordActive(r))&&(spellRecordMatches(r,card,catalog)||legacyAmbiguousRecord(r,card,catalog)));
const indexedCatalog=c=>c?.edition==="2014"&&Array.isArray(c.baseSpellAccess);
const capacity=(a,c,n,kind)=>{if(!c)return 0;const p=spellSelectionCapacity(a,c,n);return p.kind===kind&&Number.isInteger(p.limit)?p.limit:0;};
export function levelSpellGrants(before,after,className,nextLevel,refs=[]){
 if(!after||Number(after.livello)!==Number(before.livello)+1)return [];
 const prior=gameClassContexts(before,refs),future=gameClassContexts(after,refs);
 const oldContext=prior.find(c=>c.name===className),next=classSpellcasting(after,refs).find(c=>c.name===className&&c.edition==="2014");
 if(future.length!==prior.length+(oldContext?0:1)||prior.some((c,i)=>future[i]?.id!==c.id||c.name!==className&&(future[i].level!==c.level||future[i].sub!==c.sub)))return [];
 if(!next||next.level!==Number(nextLevel)||(oldContext?.level??0)+1!==next.level)return [];
 const old=classSpellcasting(before,refs).find(c=>c.id===next.id&&c.edition==="2014");
 const result=[];
 const grant=(key,label,max)=>{if(max>0)result.push({key,label,max,classId:next.id});};
 let cantrips=capacity(after,next,0,"cantrip")-capacity(before,old,0,"cantrip");
 // The Arcane Trickster's first mandatory Mage Hand is not a choice.
 if(next.id==="rogue"&&!old)cantrips--;
 grant("cantrip","Nuovi trucchetti",cantrips);
 grant("known","Nuovi incantesimi conosciuti",capacity(after,next,1,"known")-capacity(before,old,1,"known"));
 if(next.id==="wizard")grant("book","Nuovi incantesimi nel libro (non preparati)",old?2:6);
 if(next.id==="warlock")for(const n of [6,7,8,9])grant("arcanum:"+n,"Arcanum Mistico di livello "+n,capacity(after,next,n,"arcanum:"+n)-capacity(before,old,n,"arcanum:"+n));
 if(next.id==="bard")for(const g of magicalSecretsGrants(after,refs))if(g.level===next.level&&!magicalSecretsGrants(before,refs).some(r=>r.level===g.level))grant("secrets:"+g.level,"Segreti Magici",2);
 return result;
}
function legalOptions(a,grant,cards,catalog,refs){
 const c=classSpellcasting(a,refs).find(r=>r.id===grant.classId),opts={catalog,sourceRefs:refs};
 if(!c)return [];
 if(grant.key==="book")return wizardBookLearningOptions(a,cards.filter(r=>tier(r)>0&&tier(r)<=c.maxSpellLevel&&!existing(a,c,r,catalog,true)),opts);
 if(grant.key.startsWith("secrets:"))return cards.filter(r=>magicalSecretsOptions(a,r,opts).some(g=>g.level===Number(grant.key.split(":")[1])));
 const ordinary=cards.filter(r=>!existing(a,c,r,catalog,true)&&spellSelectionCapacity(a,c,tier(r)).kind===grant.key);
 return spellLearningOptionsForClass(a,ordinary,c.id,opts).map(r=>r.card);
}
function addOne(a,grant,card,catalog,refs){
 const opts={catalog,sourceRefs:refs};
 if(grant.key==="book")return addWizardBookSpell(a,card,{...opts,bookMode:"livello"});
 if(grant.key.startsWith("secrets:"))return learnMagicalSecret(a,card,Number(grant.key.split(":")[1]),opts);
 if(a.incantesimi!=null&&!Array.isArray(a.incantesimi)&&typeof a.incantesimi!=="string")throw Error("Grimorio non riconosciuto.");
 const ref=card.referenceOnly&&card.reference_ids?.[0];
 return {incantesimi:[...list(a.incantesimi),{nome:card.name,classe_incantatrice:grant.classId,livello_incantesimo:tier(card),preparato:true,...(ref?{reference_id:ref}:{card_id:card.id})}]};
}
export function applyLevelSpellChoices(before,after,catalog,className,nextLevel,selection={},refs=[]){
 if(!selection||Object.keys(selection).length===0)return {};
 if(typeof selection!=="object"||Array.isArray(selection)||!indexedCatalog(catalog))throw Error("Scelte di avanzamento degli incantesimi non verificabili.");
 const grants=levelSpellGrants(before,after,className,nextLevel,refs),cards=reviewedChoiceCards(catalog),patch={};
 if(Object.keys(selection).some(key=>!grants.some(g=>g.key===key)))throw Error("Questa scelta di incantesimi non è concessa dal nuovo livello della classe.");
 for(const grant of grants){
  const ids=selection[grant.key]??[];
  if(!Array.isArray(ids)||ids.length>grant.max||new Set(ids).size!==ids.length||ids.some(id=>typeof id!=="string"))throw Error("Superato il numero di nuove scelte di "+grant.label.toLowerCase()+".");
  for(const id of ids){
   const card=cards.find(r=>r.id===id);
   if(!card||!legalOptions({...after,...patch},grant,[card],catalog,refs).length)throw Error("Incantesimo non disponibile per questa classe, livello o scelta: "+(card?.name??"selezione non verificata")+".");
   Object.assign(patch,addOne({...after,...patch},grant,card,catalog,refs));
  }
 }
 return patch;
}
export function levelSpellChoiceOptions(before,after,catalog,className,nextLevel,selection={},refs=[]){
 if(!indexedCatalog(catalog)||!after)return [];
 const grants=levelSpellGrants(before,after,className,nextLevel,refs);
 if(!grants.length)return [];
 const cards=reviewedChoiceCards(catalog),state={...after,...applyLevelSpellChoices(before,after,catalog,className,nextLevel,selection,refs)};
 return grants.map(g=>{
  const chosen=(selection[g.key]??[]).map(id=>cards.find(r=>r.id===id)).filter(Boolean);
  const options=chosen.length>=g.max?[]:legalOptions(state,g,cards,catalog,refs);
  return {...g,chosen,options:options.sort((a,b)=>tier(a)-tier(b)||a.name.localeCompare(b.name,"it"))};
 });
}
export const levelSpellChoiceLabel=card=>card.name+" · "+(tier(card)===0?"trucchetto":"liv. "+tier(card));
