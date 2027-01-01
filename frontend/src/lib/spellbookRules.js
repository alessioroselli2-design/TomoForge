import {spellRecordMatches,spellRecordTier} from "./spellIdentityRules";
import {scribesQuillAvailable} from "./scribesRules";
import {transmuter,transmuterPolymorphReference} from "./transmuterRules";
// The 2014 Wizard's book is independent of the prepared list. Legacy spell
// records stay intact; new book entries use the existing spell-list storage.
import {classSpellcasting,spellClassCandidates,classState,subclassSpellAccess} from "./classFeatures";
import {thrallWizard,animateDeadReference} from "./undeadThralls";
import {turnState} from "./turnActions";
import {normalizeRuleName as norm} from "./transformationState";

const key=v=>norm(v).replace(/[^a-z0-9]+/g," ").trim();
const list=value=>Array.isArray(value)?value:typeof value==="string"?value.split(/[\n;,]+/).map(x=>x.trim()).filter(Boolean):[];
const levelOf=value=>{const s=String(value??"").trim().toLowerCase();if(s==="trucchetto")return 0;const m=s.match(/^([0-9])(?:\s*°)?(?:\s*livello)?$/);return m?Number(m[1]):null;};
const cardLevel=c=>levelOf(c?.attributes?.livello??c?.attributes?.level??c?.attributes?.livello_incantesimo??c?.spellLevel);
const isActive=r=>typeof r!=="object"||r.preparato!==false&&r.prepared!==false;
const preparedIds=new Set(["cleric","druid","wizard","paladin","artificer"]);
const recordName=r=>typeof r==="string"?r:r?.nome??r?.name;
const recordClass=r=>typeof r==="object"?r?.classe_incantatrice:null;
function sources(options){
 const c=options.catalog;
 return [...(c?.baseSpells||[]),...(c?.subclassSpells||[]),...(c?.baseSpellAccess||[]),...(c?.spellAccess||[])];
}
function identities(a,options){
 const pool=sources(options),result=new Map();
 for(const r of [...list(a.incantesimi),...list(a.incantesimi_preparati)]){
  if(!r||!recordName(r))continue;
  const name=recordName(r),matches=pool.filter(x=>key(x.name)===key(name));
  const level=spellRecordTier(r,options.catalog);
  if(!level||level>9)continue;
  const card=matches.find(x=>cardLevel(x)===level&&x.attributes)||{name,attributes:{livello:level}};
  const explicit=recordClass(r),possible=explicit?[]:spellClassCandidates(a,card,level,{...options,learning:true}).filter(c=>c.maxKnownLevel>=level);
  const cls=explicit|| (possible.length===1?possible[0].id:null);
  if(!cls)continue;
  const id=key(name)+":"+level+":"+cls,old=result.get(id);
  const origin=typeof r==="object"&&["livello","copiato","storico","servitori-non-morti","mutarforma"].includes(r.origine_libro)?r.origine_libro:"storico";
  if(!old||explicit&&!old.explicit)result.set(id,{name,level,cls,explicit:Boolean(explicit),origin,active:isActive(r),card});
  else if(old&&isActive(r))result.set(id,{...old,active:true});
 }
 return [...result.values()];
}
export function preparationWindow(a){
 try{
  // A short rest resets actions but never opens a new daily preparation
  // window, even on round one or an older sheet without a turn ledger.
  const state=classState(a);
  if(state.short)return false;
  if(a.turno_gioco==null)return true;
  const t=turnState(a);
  if(t.action||t.bonus||t.reaction)return false;
  return t.round===1||state.long;
 }catch{return false;}
}
export function needsDailyPreparation(c,level){return Boolean(level>0&&preparedIds.has(c?.id));}
export function wizardBookEntries(a,options={}){
 const rows=identities(a,options).filter(r=>r.cls==="wizard");
 const granted=thrallWizard(a,options.sourceRefs)&&(options.catalog?.baseSpells??[]).find(c=>animateDeadReference(c,options.catalog));
 if(granted&&!rows.some(r=>animateDeadReference(r.card,options.catalog)))rows.push({name:granted.name,level:3,cls:"wizard",explicit:true,origin:"servitori-non-morti",active:false,card:granted});
 const poly=(transmuter(a,options.sourceRefs)?.level??0)>=10&&(options.catalog?.baseSpells??[]).find(c=>transmuterPolymorphReference(c,options.catalog));
 if(poly&&!rows.some(r=>transmuterPolymorphReference(r.card,options.catalog)))rows.push({name:poly.name,level:4,cls:"wizard",explicit:true,origin:"mutarforma",active:false,card:poly});
 return rows;
}
export function wizardBookContains(a,card,options={}){
 return wizardBookEntries(a,options).some(r=>key(r.name)===key(card?.name)&&r.level===cardLevel(card));
}
// The initial six choices cannot be reassigned to high-level spells.
// Allocate the strictly higher-level choices first against compatible
// historical Wizard level slots; copied spells do not spend these choices.
function fitsFreeChoices(rows,wizardLevel,extraLevel){
 const capacity=Array.from({length:wizardLevel},(_,i)=>({tier:Math.min(9,Math.ceil((i+1)/2)),count:i===0?6:2}));
 const spells=[...rows.filter(r=>!["copiato","servitori-non-morti","mutarforma"].includes(r.origin)).map(r=>r.level),...(extraLevel?[extraLevel]:[])].sort((a,b)=>b-a);
 for(const level of spells){
  const pos=capacity.find(c=>c.count>0&&c.tier>=level);
  if(!pos)return false;
  pos.count--;
 }
 return true;
}
export function wizardBookPlan(a,card,options={}){
 const level=cardLevel(card),wizard=classSpellcasting(a,options.sourceRefs).find(c=>c.id==="wizard"&&c.edition==="2014");
 if(!wizard||!level||level>wizard.maxSpellLevel||options.catalog?.edition!=="2014"||!Array.isArray(options.catalog.baseSpellAccess))return null;
 if(!spellClassCandidates(a,card,level,{...options,learning:true}).some(c=>c.id==="wizard"))return null;
 const rows=wizardBookEntries(a,options),existing=rows.find(r=>key(r.name)===key(card?.name)&&r.level===level);
 const verified=sources(options).find(r=>key(r.name)===key(card.name)&&cardLevel(r)===level&&r.attributes?.scuola);
 const school=key(verified?.attributes?.scuola),sub=key(wizard.sub);
 const discount=Boolean(school&&(sub==="scuola di "+school||sub==="scuola della "+school||sub==="scuola dell "+school));
 return {wizard,level,already:Boolean(existing),origin:existing?.origin,freeTotal:6+2*(wizard.level-1),freeUsed:rows.filter(r=>!["copiato","servitori-non-morti","mutarforma"].includes(r.origin)).length,canFree:fitsFreeChoices(rows,wizard.level,level),copyHours:level*(discount?1:2),copyGP:level*(discount?25:50),quillCopyMinutes:scribesQuillAvailable(a,options.sourceRefs)?level*2:null};
}
// Bulk free-learning options for a level-up list. Reuse the same verified
// book ownership and historical slot-allocation rules as wizardBookPlan,
// but resolve the existing book only once rather than once per candidate.
export function wizardBookLearningOptions(a,cards,options={}){
 const wizard=classSpellcasting(a,options.sourceRefs).find(c=>c.id==="wizard"&&c.edition==="2014");
 if(!wizard||options.catalog?.edition!=="2014"||!Array.isArray(options.catalog.baseSpellAccess))return [];
 const rows=wizardBookEntries(a,options),known=new Set(rows.map(r=>key(r.name)+":"+r.level)),fits=new Map();
 return cards.filter(card=>{
  const n=cardLevel(card);
  if(!n||n>wizard.maxSpellLevel||known.has(key(card.name)+":"+n))return false;
  if(!fits.has(n))fits.set(n,fitsFreeChoices(rows,wizard.level,n));
  return fits.get(n)&&spellClassCandidates(a,card,n,{...options,learning:true}).some(c=>c.id==="wizard");
 });
}
export function addWizardBookSpell(a,card,options={}){
 const plan=wizardBookPlan(a,card,options);
 if(!plan)throw Error("Non è un incantesimo di livello disponibile al mago.");
 if(plan.already)return {};
 const mode=options.bookMode??"livello";
 if(!["livello","copiato"].includes(mode))throw Error("Origine dell’incantesimo non riconosciuta.");
 if(mode==="livello"&&!plan.canFree)throw Error("Scelte gratuite del libro esaurite per questo livello. Registra una copia solo dopo averla effettuata.");
 if(options.scribesQuill===true&&(mode!=="copiato"||!plan.quillCopyMinutes))throw Error("Calamo Incantato non disponibile per questa copia.");
 if(mode==="copiato"&&options.copyCompleted!==true)throw Error("Registra la copia dopo aver completato tempo e costo richiesti.");
 if(a.incantesimi!=null&&!Array.isArray(a.incantesimi)&&typeof a.incantesimi!=="string")throw Error("Grimorio salvato non riconosciuto.");
 return {incantesimi:[...list(a.incantesimi),{nome:card.name,classe_incantatrice:"wizard",livello_incantesimo:plan.level,origine_libro:mode,preparato:false,prepared:false,...(card.referenceOnly&&card.reference_ids?.[0]?{reference_id:card.reference_ids[0]}:{card_id:card.id})}]};
}
export function unprepareChoices(a,card,options={}){
 const level=cardLevel(card);
 if(!level||options.catalog?.edition!=="2014"||!Array.isArray(options.catalog.baseSpellAccess))return [];
 const rows=identities(a,options).filter(r=>r.active&&r.level===level&&key(r.name)===key(card?.name));
 return classSpellcasting(a,options.sourceRefs).filter(c=>c.edition==="2014"&&needsDailyPreparation(c,level)&&!(c.id==="wizard"&&wizardSignatureSpell(a,card,options))&&rows.some(r=>r.cls===c.id)&&!subclassSpellAccess(a,card,level,options).some(r=>r.mode==="prepared"&&key(r.parent)===key(c.name)&&key(r.subclass)===key(c.sub)));
}
export function unprepareSpell(a,card,classId,options={}){
 const level=cardLevel(card),choice=unprepareChoices(a,card,options).find(c=>c.id===classId);
 if(!choice)throw Error("Questo incantesimo non può essere rimosso dalla lista preparata della classe.");
 if(!preparationWindow(a))throw Error("Modifica la preparazione alla creazione o dopo un riposo lungo.");
 const matching=r=>spellRecordMatches(r,card,options.catalog)&&(!recordClass(r)||recordClass(r)===classId);
 const metadata={classe_incantatrice:classId,livello_incantesimo:level,preparato:false,prepared:false};
 const mark=r=>({...((typeof r==="object"&&r)||{nome:card.name}),...metadata});
 const spells=list(a.incantesimi),prepared=list(a.incantesimi_preparati);
 // Preserve a Wizard's book entry and the selected class, regardless of
 // which legacy list stored the original prepared choice.
 const next=spells.some(matching)?spells.map(r=>matching(r)?mark(r):r):[...spells,mark(prepared.find(matching)??{nome:card.name})];
 return {incantesimi:next,...(prepared.some(matching)?{incantesimi_preparati:prepared.filter(r=>!matching(r))}:{})};
}

// 2014 Wizard choices are recorded against actual book entries. Signature
// choices are permanent; mastery changes require completed study.
const masteryKey="wizard-mastery",signatureKey="wizard-signature";
const wizardContext=(a,options)=>classSpellcasting(a,options.sourceRefs).find(c=>c.id==="wizard"&&c.edition==="2014");
const selectedBookSpell=(a,card,options)=>wizardBookEntries(a,options).find(r=>key(r.name)===key(card?.name)&&r.level===cardLevel(card));
function wizardSelections(a,options={}){
 const wizard=wizardContext(a,options);
 if(!wizard||options.catalog?.edition!=="2014")return {wizard:null,mastery:[],signature:[]};
 const state=classState(a);
 return {wizard,mastery:state.items[masteryKey]||[],signature:state.items[signatureKey]||[],state};
}
export function wizardSignatureSpell(a,card,options={}){
 const s=wizardSelections(a,options);
 return Boolean(s.wizard?.level===20&&cardLevel(card)===3&&s.signature.includes(key(card?.name))&&selectedBookSpell(a,card,options));
}
export function wizardCapstonePlan(a,card,options={}){
 const s=wizardSelections(a,options),entry=selectedBookSpell(a,card,options);
 if(!s.wizard||s.wizard.level<18||!entry)return null;
 const n=key(entry.name),level=entry.level;
 if(level===1||level===2){
  const current=s.mastery.find(v=>v.startsWith(level+":")),selected=current===level+":"+n;
  return {kind:"mastery",level,selected,replace:Boolean(current&&!selected),free:selected&&entry.active,entry};
 }
 if(level===3&&s.wizard.level===20){
  const index=s.signature.indexOf(n),selected=index>=0;
  return {kind:"signature",level,selected,canChoose:!selected&&s.signature.length<2,free:selected&&!s.state.marks["wizard-signature-"+index],index,entry};
 }
 return null;
}
export function selectWizardCapstone(a,card,options={}){
 const plan=wizardCapstonePlan(a,card,options),s=wizardSelections(a,options);
 if(!plan)throw Error("Privilegio non disponibile per questo incantesimo del libro.");
 if(plan.selected)return {};
 const n=key(card.name),items={...s.state.items};
 if(n.length>95)throw Error("Nome dell’incantesimo troppo lungo.");
 if(plan.kind==="mastery"){
  if(plan.replace&&options.studyCompleted!==true)throw Error("Registra prima le 8 ore di studio.");
  items[masteryKey]=[...s.mastery.filter(v=>!v.startsWith(plan.level+":")),plan.level+":"+n];
 }else{
  if(!plan.canChoose)throw Error("I due incantesimi distintivi sono già stati scelti.");
  items[signatureKey]=[...s.signature,n];
 }
 return {privilegi_classe_gioco:{...s.state,items}};
}
export function consumeWizardFreeSpell(a,card,options={}){
 const plan=wizardCapstonePlan(a,card,options);
 if(!plan?.free)throw Error("Lancio senza slot del mago non disponibile.");
 if(plan.kind==="mastery")return {};
 const state=classState(a);
 return {privilegi_classe_gioco:{...state,marks:{...state.marks,["wizard-signature-"+plan.index]:1}}};
}
