import {canonicalClassName} from "./classPlayCatalog";
import {classKnownInvocations,knownFeatInvocation} from "./warlockInvocations";
import {classSpellcasting,spellClassCandidates,subclassSpellAccess,optionalSpellListsEnabled} from "./classFeatures";
import {reviewedChoiceCards,verifiedSpellMechanics} from "./verifiedSpellMechanics";
import {spellIdentityName as key,spellIdentityLevel,spellRecordTier,spellRecordMatches,spellRecordActive,legacyAmbiguousRecord} from "./spellIdentityRules";
import {rangerPrimalKnown} from "./optionalRanger";
import {tashaOriginKnown} from "./tashaSorcery";
import {lunarKnown} from "./lunarSorcery";
import {undyingSpareKnown} from "./undeadPatrons";
import {divineAffinityKnown,markDivineOrdinaryReplacement} from "./sorcererOrigins";
import {shadowDarknessKnown} from "./shadowSorcery";
import {fathomlessEvard} from "./fathomlessPatron";
import {spiritSessionKnown} from "./spiritsBard";
import {stolenSpell} from "./arcaneTricksterRules";
// PHB 2014 Spellcasting/Pact Magic: on gaining a level *in that class*, one
// ordinary known spell can be replaced. Cantrips use separate optional rules.
// Verified spell membership and the new individual class tier, never pooled
// multiclass slots, determine the legal replacements.
const knownClasses=new Set(["bard","ranger","sorcerer","warlock","fighter","rogue"]);
const schoolNames={fighter:["abiurazione","invocazione","abjuration","evocation"],rogue:["ammaliamento","illusione","enchantment","illusion"]};
const spellLevel=card=>spellIdentityLevel(card?.attributes?.livello??card?.spellLevel);
const nameOf=r=>typeof r==="string"?r:r?.nome??r?.name;
const allLists=a=>[...(Array.isArray(a.incantesimi)?a.incantesimi:[]),...(Array.isArray(a.incantesimi_preparati)?a.incantesimi_preparati:[]),...(Array.isArray(a.trucchetti)?a.trucchetti:[])];
const actualList=(c,card,catalog,a,refs)=>{const listId=schoolNames[c.id]?"wizard":c.id,n=spellLevel(card),row=(catalog?.baseSpellAccess??[]).find(r=>key(r.name)===key(card.name)&&r.spellLevel===n),divine=c.id==="sorcerer"&&c.sub==="anima divina";
 const positive=Boolean(row?.classes?.includes(listId)||row?.optionalClasses?.includes(listId)&&optionalSpellListsEnabled(a,listId)||divine&&(row?.classes?.includes("cleric")||row?.optionalClasses?.includes("cleric")&&optionalSpellListsEnabled(a,"cleric")));
 return positive||c.id==="warlock"&&subclassSpellAccess(a,card,n,{catalog,sourceRefs:refs}).some(r=>r.mode==="expanded"&&key(r.parent)===key(c.name)&&key(r.subclass)===key(c.sub));
};
const ownAutomatic=(a,c,card,catalog,refs)=>{
 const o={catalog,sourceRefs:refs};
 return subclassSpellAccess(a,card,spellLevel(card),o).some(r=>r.mode==="prepared"&&key(r.parent)===key(c.name))
 ||c.id==="ranger"&&rangerPrimalKnown(a,card,o)
 ||c.id==="bard"&&spiritSessionKnown(a,card,o)
 ||c.id==="sorcerer"&&(tashaOriginKnown(a,card,o)||lunarKnown(a,card,o)||divineAffinityKnown(a,card,o)||shadowDarknessKnown(a,card,o))
 ||c.id==="warlock"&&(undyingSpareKnown(a,card,o)||fathomlessEvard(a,card,o))
 ||c.id==="rogue"&&stolenSpell(a,card,spellLevel(card),o);
};
const school=(r,catalog)=>key(verifiedSpellMechanics(r,catalog)?.attributes?.scuola);
export function knownSpellAdvanceEligible(a,className,nextLevel,refs=[]){
 return classSpellcasting(a,refs).some(c=>c.name===className&&c.edition==="2014"&&knownClasses.has(c.id)&&c.level+1===Number(nextLevel)&&c.maxSpellLevel>0);
}
function future(a,className,nextLevel,subclass){
 if(Array.isArray(a.livelli_classi))return {...a,livello:Number(a.livello)+1,livelli_classi:a.livelli_classi.map(r=>canonicalClassName(r.classe)===canonicalClassName(className)?{...r,livello:Number(nextLevel),...(subclass?{sottoclasse:subclass}:{})}:r),...(canonicalClassName(a.classe)===canonicalClassName(className)&&subclass?{sottoclasse:subclass}:{})};
 return {...a,livello:Number(nextLevel),...(subclass?{sottoclasse:subclass}:{})};
}
export function knownSpellAdvanceOptions(a,catalog,className,nextLevel,refs=[],subclass,after){
 if(!knownSpellAdvanceEligible(a,className,nextLevel,refs)||catalog?.edition!=="2014"||!Array.isArray(a.incantesimi))return {from:[],choices:[]};
 const old=classSpellcasting(a,refs).find(c=>c.name===className),next=after||future(a,className,nextLevel,subclass);
 const c=classSpellcasting(next,refs).find(c=>c.id===old.id);
 if(!c||c.level!==Number(nextLevel)||Number(next.livello)!==Number(a.livello)+1)return {from:[],choices:[]};
 const cards=reviewedChoiceCards(catalog);
 const exactOwn=a.incantesimi.flatMap((r,i)=>{
  if(typeof r!=="object"||r?.classe_incantatrice!==c.id||!spellRecordActive(r)||r.livello_segreti!=null||r.origine_pattoo||r.origine_talento||r.origine_arcanum||r.origine_sottoclasse)return [];
  const n=spellRecordTier(r,catalog),card=cards.find(x=>spellLevel(x)===n&&spellRecordMatches(r,x,catalog));
  if(!n||n>old.maxSpellLevel||!card||ownAutomatic(a,old,card,catalog,refs)||!actualList(old,card,catalog,a,refs))return [];
  const duplicate=allLists(a).filter(x=>spellRecordActive(x)&&(typeof x==="string"||!x.classe_incantatrice||x.classe_incantatrice===c.id)&&spellRecordMatches(x,card,catalog)).length!==1;
  if(duplicate)return [];
  // The explicitly recorded off-school spell is an unrestricted choice.
  // An old in-school entry without grant provenance cannot imply one.
  return [{index:String(i),name:card.name,level:n,card,unrestricted:Boolean(schoolNames[c.id]&&school(card,catalog)&&!schoolNames[c.id].includes(school(card,catalog)))}];
 });
 const options=cards.filter(card=>{
  const n=spellLevel(card);
  if(!n||n>c.maxSpellLevel||!actualList(c,card,catalog,next,refs)||ownAutomatic(next,c,card,catalog,refs)||!spellClassCandidates(next,card,n,{catalog,sourceRefs:refs,learning:true}).some(x=>x.id===c.id&&x.maxSpellLevel>=n))return false;
  return !allLists(a).some(r=>spellRecordActive(r)&&(typeof r==="string"||!r.classe_incantatrice||r.classe_incantatrice===c.id)&&(spellRecordMatches(r,card,catalog)||legacyAmbiguousRecord(r,card,catalog)));
 });
 const choices=exactOwn.map(from=>({from,options:options.filter(r=>!schoolNames[c.id]||school(r,catalog)&&(from.unrestricted||schoolNames[c.id].includes(school(r,catalog)))).map(card=>({id:card.id,name:card.name,level:spellLevel(card),card}))}));
 return {from:exactOwn,choices};
}
export function replaceKnownSpellAtLevel(a,after,catalog,className,nextLevel,choice={},refs=[]){
 if(!choice.from&&!choice.to)return {};
 const opts=knownSpellAdvanceOptions(a,catalog,className,nextLevel,refs,undefined,after),group=opts.choices.find(r=>r.from.index===String(choice.from)),selected=group?.options.find(r=>r.id===choice.to);
 if(!group||!selected)throw Error("Sostituzione degli incantesimi: scegli un normale incantesimo conosciuto della classe avanzata e una nuova scelta consentita al suo livello.");
 const c=classSpellcasting(after,refs).find(x=>x.name===className),rows=after.incantesimi;
 if(!Array.isArray(rows))throw Error("Grimorio non riconosciuto.");
 const matches=rows.map((r,i)=>typeof r==="object"&&r?.classe_incantatrice===c.id&&spellRecordMatches(r,group.from.card,catalog)?i:-1).filter(i=>i>=0);
 if(matches.length!==1||rows.some(r=>spellRecordActive(r)&&(typeof r==="string"||!r.classe_incantatrice||r.classe_incantatrice===c.id)&&(spellRecordMatches(r,selected.card,catalog)||legacyAmbiguousRecord(r,selected.card,catalog))))throw Error("Le altre scelte di avanzamento hanno già modificato questi incantesimi.");
 const ref=selected.card.referenceOnly&&selected.card.reference_ids?.[0];
 const patch={...(c.id==="sorcerer"?markDivineOrdinaryReplacement(after,refs):{}),incantesimi:rows.map((r,i)=>i===matches[0]?{nome:selected.name,classe_incantatrice:c.id,livello_incantesimo:selected.level,preparato:true,...(ref?{reference_id:ref}:{card_id:selected.id})}:r)};
 if(c.id==="warlock"){
  const next={...after,...patch},known=classKnownInvocations(after,refs),remaining=classKnownInvocations(next,refs),feat=knownFeatInvocation(after,refs);
  if(known.some(id=>!remaining.includes(id))||feat&&!knownFeatInvocation(next,refs))throw Error("La sostituzione farebbe perdere il prerequisito di una supplica occulta. Scegli un altro incantesimo o correggi prima la supplica.");
 }
 return patch;
}
