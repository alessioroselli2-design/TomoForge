import {reviewedSpellCandidates} from "./verifiedSpellMechanics";
import {verifiedAttunedSpellbooks} from "./verifiedSpellbookItems";
import {equipmentInventory,equipmentState} from "./characterEquipment";
import {elapsedActivityPatch} from "./characterLivingCards";
import {resolveCheck} from "./checkRules";
import {classIncapacitated} from "./classFeatures";
import {spellRecordMatches,spellRecordTier} from "./spellIdentityRules";
import {scribesQuillAvailable,scribesContext,scribesState,scribesLostSpell} from "./scribesRules";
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
export function historicalWizardBookEntries(a,options={}){
 const rows=identities(a,options).filter(r=>r.cls==="wizard");
 const granted=thrallWizard(a,options.sourceRefs)&&(options.catalog?.baseSpells??[]).find(c=>animateDeadReference(c,options.catalog));
 if(granted&&!rows.some(r=>animateDeadReference(r.card,options.catalog)))rows.push({name:granted.name,level:3,cls:"wizard",explicit:true,origin:"servitori-non-morti",active:false,card:granted});
 const poly=(transmuter(a,options.sourceRefs)?.level??0)>=10&&(options.catalog?.baseSpells??[]).find(c=>transmuterPolymorphReference(c,options.catalog));
 if(poly&&!rows.some(r=>transmuterPolymorphReference(r.card,options.catalog)))rows.push({name:poly.name,level:4,cls:"wizard",explicit:true,origin:"mutarforma",active:false,card:poly});
 return rows;
}
const bookEntryKey=(r)=>key(r.name)+":"+r.level;
const bookKeyArray=v=>Array.isArray(v)&&v.length<=512&&new Set(v).size===v.length&&v.every(x=>typeof x==="string"&&x.length<=200&&/^[a-z0-9 ]+:[1-9]$/.test(x));
export function wizardPhysicalBookState(a){
 const s=a.libro_mago_gioco;
 if(s==null)return {version:1,present:true,awakened:true,missing:[],backups:[],lostContents:[],last:null};
 if(s.version!==1||typeof s.present!=="boolean"||s.awakened!==undefined&&typeof s.awakened!=="boolean"||s.awakenedItem!=null&&(!s.awakenedItem||typeof s.awakenedItem.id!=="string"||!s.awakenedItem.id||s.awakenedItem.id.length>200||typeof s.awakenedItem.referenceId!=="string"||!s.awakenedItem.referenceId||s.awakenedItem.referenceId.length>200||typeof s.awakenedItem.name!=="string"||!s.awakenedItem.name.trim()||s.awakenedItem.name.length>200)||!bookKeyArray(s.missing)||!bookKeyArray(s.lostContents)||!Array.isArray(s.backups)||s.backups.length>32||s.backups.some(b=>!b||typeof b.name!=="string"||!b.name.trim()||b.name.length>100||!bookKeyArray(b.entries))||new Set(s.backups.map(b=>key(b.name))).size!==s.backups.length)throw Error("Registro dei libri del Mago non riconosciuto.");
 return {awakened:true,...s};
}
export function wizardAwakenedBookPresent(a){const s=wizardPhysicalBookState(a);return s.present&&s.awakened;}
// Underlying physical contents include formulas temporarily absent through
// Communion; preserve them when the whole book is lost or transferred.
export function wizardBookUnderlyingEntries(a,options={}){
 const state=wizardPhysicalBookState(a);
 if(!state.present)return [];
 return historicalWizardBookEntries(a,options).filter(r=>!state.missing.includes(bookEntryKey(r)));
}
export function wizardBookEntries(a,options={}){
 return wizardBookUnderlyingEntries(a,options).filter(r=>!scribesLostSpell(a,r.card,options.sourceRefs));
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
 const physical=wizardPhysicalBookState(a),rows=historicalWizardBookEntries(a,options),existing=rows.find(r=>key(r.name)===key(card?.name)&&r.level===level),temporaryLost=Boolean(scribesLostSpell(a,card,options.sourceRefs)),accessible=Boolean(physical.present&&existing&&!physical.missing.includes(bookEntryKey(existing))&&!temporaryLost);
 const verified=sources(options).find(r=>key(r.name)===key(card.name)&&cardLevel(r)===level&&r.attributes?.scuola);
 const school=key(verified?.attributes?.scuola),sub=key(wizard.sub);
 const discount=Boolean(school&&(sub==="scuola di "+school||sub==="scuola della "+school||sub==="scuola dell "+school));
 return {wizard,level,already:accessible,present:physical.present,temporaryLost,historicallyKnown:Boolean(existing),origin:existing?.origin,copyDiscount:discount,freeTotal:6+2*(wizard.level-1),freeUsed:rows.filter(r=>!["copiato","servitori-non-morti","mutarforma"].includes(r.origin)).length,canFree:physical.present&&!temporaryLost&&!existing&&fitsFreeChoices(rows,wizard.level,level),copyHours:level*(discount?1:2),copyGP:level*(discount?25:50),quillCopyMinutes:scribesQuillAvailable(a,options.sourceRefs)?level*2:null};
}
// Bulk free-learning options for a level-up list. Reuse the same verified
// book ownership and historical slot-allocation rules as wizardBookPlan,
// but resolve the existing book only once rather than once per candidate.
export function wizardBookLearningOptions(a,cards,options={}){
 const wizard=classSpellcasting(a,options.sourceRefs).find(c=>c.id==="wizard"&&c.edition==="2014");
 if(!wizard||options.catalog?.edition!=="2014"||!Array.isArray(options.catalog.baseSpellAccess))return [];
 if(!wizardPhysicalBookState(a).present)return [];
 const rows=historicalWizardBookEntries(a,options),known=new Set(rows.map(bookEntryKey)),fits=new Map();
 return cards.filter(card=>{
  const n=cardLevel(card);
  if(!n||n>wizard.maxSpellLevel||known.has(key(card.name)+":"+n))return false;
  if(!fits.has(n))fits.set(n,fitsFreeChoices(rows,wizard.level,n));
  return fits.get(n)&&spellClassCandidates(a,card,n,{...options,learning:true}).some(c=>c.id==="wizard");
 });
}
// PHB 2014 p.83: an actually available written source, normal time and
// materials; DMG 2014 p.191: a scroll requires an Intelligence (Arcana) check
// at DC 10 + spell level and is destroyed on success or failure.
const copyText=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
const emptyCopy=()=>({version:1,totalMinutes:0,totalGold:0,consumedScrolls:[],last:null});
export function wizardCopyState(a){
 const s=a.copia_libro_mago_gioco;if(s==null)return emptyCopy();
 if(s.version!==1||!Number.isSafeInteger(s.totalMinutes)||s.totalMinutes<0||!Number.isFinite(s.totalGold)||s.totalGold<0||!Array.isArray(s.consumedScrolls)||s.consumedScrolls.length>512||!s.consumedScrolls.every(v=>typeof v==="string"&&v.trim().length>0&&v.length<=200)||new Set(s.consumedScrolls).size!==s.consumedScrolls.length)throw Error("Registro delle copie del Mago non riconosciuto.");
 return s;
}
export function wizardScrollInventoryOptions(a,card){
 const spell=key(card?.name);if(!spell)return [];
 const rows=equipmentInventory(a),names=[`pergamena di ${spell}`,`pergamena magica di ${spell}`,`pergamena ${spell}`,`pergamena magica ${spell}`];
 return rows.flatMap((r,index)=>{const name=typeof r==="string"?r:r?.nome??r?.name;if(!names.includes(key(name)))return [];const cardId=typeof r==="object"&&typeof r.card_id==="string"&&r.card_id.trim()&&r.card_id.length<=160?r.card_id:null;
  const craftId=typeof r==="object"&&typeof r.crafted_scroll_id==="string"&&/^[a-zA-Z0-9:_-]{1,120}$/.test(r.crafted_scroll_id)?r.crafted_scroll_id:null;
  if(cardId&&rows.filter(x=>typeof x==="object"&&x?.card_id===cardId).length!==1)return [];
  if(craftId&&(rows.filter(x=>typeof x==="object"&&x?.crafted_scroll_id===craftId).length!==1||Number(r.scroll_spell_level)!==cardLevel(card)))return [];
  return [{id:cardId?"card:"+cardId:craftId?"craft:"+craftId:"inventory:"+index,index,name,cardId,craftId}];
 });
}
export function wizardCopyPlan(a,card,options={}){
 const plan=wizardBookPlan(a,card,options),state=wizardCopyState(a),sourceKind=options.sourceKind,sourceName=typeof options.sourceName==="string"?options.sourceName.trim():"",minutes=Number(options.minutes),gold=Number(options.cost),alreadyTracked=options.alreadyTracked??false;
 const neededMinutes=options.scribesQuill===true?plan?.quillCopyMinutes:plan?.copyHours*60;
 if(!plan||!plan.present||plan.temporaryLost||plan.already||classIncapacitated(a))throw Error("Copia di un incantesimo da Mago non disponibile.");
 if(options.scribesQuill===true&&!neededMinutes)throw Error("Calamo Incantato non disponibile per questa copia.");
 if(!["book","scroll"].includes(sourceKind)||!copyText(sourceName)||options.sourceFound!==true||options.copyCompleted!==true||typeof alreadyTracked!=="boolean"||!Number.isSafeInteger(minutes)||minutes<neededMinutes||minutes>99999||String(options.cost??"").trim()===""||!Number.isFinite(gold)||gold<plan.copyGP||gold>1e6)throw Error("Registra la copia dopo aver completato tempo e costo richiesti dal testo effettivamente disponibile.");
 const inventory=sourceKind==="scroll"&&options.scrollInventoryId?wizardScrollInventoryOptions(a,card).find(r=>r.id===options.scrollInventoryId):null;
 if(options.scrollInventoryId&&(!inventory||inventory.name!==sourceName))throw Error("Pergamena effettiva non più disponibile nell’inventario.");
 const scrollKey=inventory?(inventory.cardId?"card:"+inventory.cardId:inventory.craftId?"craft:"+inventory.craftId:null):norm(sourceName);let check=null,success=true;
 if(sourceKind==="scroll"){
  if(scrollKey&&state.consumedScrolls.includes(scrollKey))throw Error("Questa pergamena è già stata distrutta durante una copia.");
  if(scrollKey&&state.consumedScrolls.length>=512)throw Error("Registro delle pergamene pieno; conserva le copie già consumate.");
  const dc=10+plan.level;
  check=resolveCheck(a,{kind:"skill",skill:"Arcano",roll:options.roll,second:options.second,externalMode:options.externalMode??"normal",dc},options.sourceRefs,options.dynamic,options.catalog);
  success=check.total>=dc;
  check={dc,total:check.total,mode:check.rollRule?.mode??options.externalMode??"normal"};
 }
 return {plan,state,sourceKind,sourceName,minutes,gold,alreadyTracked,scrollKey,inventory,success,check};
}
export function addWizardBookSpell(a,card,options={}){
 const plan=wizardBookPlan(a,card,options);
 if(!plan)throw Error("Non è un incantesimo di livello disponibile al mago.");
 if(plan.already)return {};
 if(plan.temporaryLost)throw Error("Comunione con il Testo: attendi i riposi richiesti perché l’incantesimo riappaia nel libro.");
 if(!plan.present)throw Error("Serve un libro degli incantesimi effettivamente disponibile.");
 const mode=options.bookMode??"livello";
 if(!["livello","copiato"].includes(mode))throw Error("Origine dell’incantesimo non riconosciuta.");
 if(mode==="livello"&&!plan.canFree)throw Error("Scelte gratuite del libro esaurite per questo livello. Registra una copia solo dopo averla effettuata.");
 if(options.scribesQuill===true&&(mode!=="copiato"||!plan.quillCopyMinutes))throw Error("Calamo Incantato non disponibile per questa copia.");
 if(a.incantesimi!=null&&!Array.isArray(a.incantesimi)&&typeof a.incantesimi!=="string")throw Error("Grimorio salvato non riconosciuto.");
 let patch={},copy=null;
 if(mode==="copiato"){
  const p=wizardCopyPlan(a,card,options);const {state,sourceKind,sourceName,minutes,gold,alreadyTracked,scrollKey,inventory,success,check}=p;
  copy={name:card.name,level:plan.level,sourceKind,sourceName,minutes,mo:gold,success,scrollConsumed:sourceKind==="scroll",...(check?{check}:{}),...(options.scribesQuill===true?{quill:true}:{})};
  patch={...(!alreadyTracked?elapsedActivityPatch(a,minutes*10,{dynamic:options.dynamic}):{}),copia_libro_mago_gioco:{...state,totalMinutes:state.totalMinutes+minutes,totalGold:state.totalGold+gold,consumedScrolls:sourceKind==="scroll"&&scrollKey?[...state.consumedScrolls,scrollKey]:state.consumedScrolls,last:copy}};
  if(inventory){patch.equipaggiamento=equipmentInventory(a).filter((_,i)=>i!==inventory.index);if(inventory.cardId){const eq=equipmentState(a);if(Object.values(eq).some(r=>r.card_id===inventory.cardId))patch.equipaggiamento_attivo=Object.fromEntries(Object.entries(eq).filter(([,r])=>r.card_id!==inventory.cardId));}}
  if(!success)return patch;
 }
 if(plan.historicallyKnown){
  const book=wizardPhysicalBookState(a);
  return {...patch,libro_mago_gioco:{...book,missing:book.missing.filter(k=>k!==key(card.name)+":"+plan.level)}};
 }
 return {...patch,incantesimi:[...list(a.incantesimi),{nome:card.name,classe_incantatrice:"wizard",livello_incantesimo:plan.level,origine_libro:mode,preparato:false,prepared:false,...(copy?{copia_libro:copy}:{}),...(card.referenceOnly&&card.reference_ids?.[0]?{reference_id:card.reference_ids[0]}:{card_id:card.id})}]};
}

// PHB p.83: a true loss does not erase the prepared list or grant new
// level choices. Own copies use 1 hour / 10 gp per spell level.
export function wizardBookHistoryComplete(a,options={}){
 const wizard=wizardContext(a,options),rows=historicalWizardBookEntries(a,options);
 if(!wizard||options.catalog?.edition!=="2014")return false;
 const free=rows.filter(r=>!["copiato","servitori-non-morti","mutarforma"].includes(r.origin));
 if(free.length!==6+2*(wizard.level-1)||free.some(r=>r.origin!=="livello")||!fitsFreeChoices(rows,wizard.level,null))return false;
 return rows.every(r=>typeof r.card?.id==="string"&&reviewedSpellCandidates(r.card,options.catalog).length>0);
}
export function wizardBookTransferOptions(a,options={}){
 const state=wizardPhysicalBookState(a),history=historicalWizardBookEntries(a,options),actual=wizardBookEntries(a,options);
 return {state,actual:actual.map(r=>({...r,entryId:bookEntryKey(r)})),memory:history.filter(r=>state.present&&!scribesLostSpell(a,r.card,options.sourceRefs)&&state.missing.includes(bookEntryKey(r))&&(r.active||wizardSignatureSpell(a,r.card,options))).map(r=>({...r,entryId:bookEntryKey(r)}))};
}
function requireWizardBookUser(a,options){
 if(!wizardContext(a,options)||options.catalog?.edition!=="2014"||classIncapacitated(a))throw Error("Operazione del libro del Mago non disponibile.");
}
export function markWizardBookLost(a,options={}){
 requireWizardBookUser(a,options);
 const state=wizardPhysicalBookState(a);
 const reason=options.reason??"lost";
 if(!state.present||options.confirmLoss!==true||!["lost","destroyed"].includes(reason))throw Error("Registra solo la perdita o distruzione effettiva del libro.");
 const historical=historicalWizardBookEntries(a,options),actual=wizardBookUnderlyingEntries(a,options).map(bookEntryKey),lostContents=state.awakened?actual:state.lostContents;
 const scribes=scribesContext(a,options.sourceRefs);
 return {libro_mago_gioco:{...state,present:false,missing:historical.map(bookEntryKey),lostContents,last:reason==="destroyed"?"Libro distrutto":"Libro perso"},...(scribes?{scribi_gioco:{...scribesState(a),...(reason==="destroyed"&&state.awakened?{mind:null}:{}),bookPossessed:false}}:{})};
}
export function registerWizardBlankBook(a,options={}){
 requireWizardBookUser(a,options);
 const state=wizardPhysicalBookState(a);
 if(state.present||options.actualBlank!==true)throw Error("Registra un nuovo libro realmente disponibile e vuoto.");
 return {libro_mago_gioco:{...state,present:true,awakened:false,awakenedItem:null,last:"Nuovo libro vuoto"}};
}
export function restoreWizardBackup(a,options={}){
 requireWizardBookUser(a,options);
 const state=wizardPhysicalBookState(a),backup=state.backups.find(b=>b.name===options.backup);
 if(state.present||!backup||options.actualBook!==true)throw Error("Recupera fisicamente una copia di riserva mentre il libro principale manca.");
 const missing=historicalWizardBookEntries(a,options).map(bookEntryKey).filter(id=>!backup.entries.includes(id));
 return {libro_mago_gioco:{...state,present:true,awakened:false,awakenedItem:null,missing,backups:state.backups.filter(b=>b!==backup),last:"Copia di riserva recuperata: "+backup.name}};
}
// Tasha p.55: a Scribe can transfer the awakened consciousness to an
// actual blank book or a magical spellbook to which they are attuned,
// using their quill during a full short rest. The previous awakened
// book's pages become empty; independent physical backup copies remain.
export function restAwakenedWizardBook(a,rest,rounds,options={}){
 const choice=options.scribeReplacement;
 if(!choice?.destination)return {};
 requireWizardBookUser(a,options);
 const scribe=scribesContext(a,options.sourceRefs),state=wizardPhysicalBookState(a),ss=scribesState(a);
 if(!scribe||rest!=="breve"||rounds<600||!scribesQuillAvailable(a,options.sourceRefs)||choice.sigils!==true||choice.destinationAvailable!==true||!["blank","magic"].includes(choice.destination))throw Error("Libro Risvegliato: Calamo, sigilli e riposo breve completo con nuovo libro effettivo.");
 const item=choice.destination==="magic"?verifiedAttunedSpellbooks(a,options.attunedSpellbookRecords??{}).find(r=>r.id===choice.itemId):null;
 if(choice.destination==="magic"&&!item)throw Error("Il nuovo libro magico deve essere una carta di libro degli incantesimi verificata e attualmente in sintonia.");
 const all=historicalWizardBookEntries(a,options).map(bookEntryKey),present=wizardBookUnderlyingEntries(a,options).map(bookEntryKey),recovered=new Set([...state.lostContents,...(state.awakened?present:[])]);
 return {libro_mago_gioco:{...state,present:true,awakened:true,awakenedItem:item?{id:item.id,referenceId:item.referenceId,name:item.name}:null,missing:all.filter(id=>!recovered.has(id)),lostContents:[],last:"Libro Risvegliato trasferito"+(item?" · "+item.name:"")+" · le pagine del precedente libro sono vuote"},scribi_gioco:{...ss,bookPossessed:true,mind:null}};
}
export function wizardBookTransferPlan(a,options={}){
 requireWizardBookUser(a,options);
 const {state,actual,memory}=wizardBookTransferOptions(a,options),mode=options.mode,name=typeof options.name==="string"?options.name.trim():"";
 const backup=state.backups.find(b=>key(b.name)===key(name)),pool=mode==="backup"?actual:mode==="memory"?memory:[];
 if(!state.present||!pool.length||!Array.isArray(options.entryIds)||!options.entryIds.length||!bookKeyArray(options.entryIds)||options.completed!==true||options.destinationAvailable!==true||mode==="backup"&&(!copyText(name)||(!backup&&state.backups.length>=32)))throw Error("Seleziona gli incantesimi effettivamente disponibili e la destinazione della trascrizione.");
 const chosen=options.entryIds.map(id=>pool.find(r=>r.entryId===id&&!(mode==="backup"&&backup?.entries.includes(id))));
 if(chosen.some(r=>!r))throw Error("Incantesimo non disponibile per questa trascrizione o già nella copia.");
 const tiers=chosen.reduce((n,r)=>n+r.level,0),minMinutes=tiers*60,minGold=tiers*10,minutes=Number(options.minutes),gold=Number(options.cost),alreadyTracked=options.alreadyTracked??false;
 if(!Number.isSafeInteger(minutes)||minutes<minMinutes||minutes>99999||String(options.cost??"").trim()===""||!Number.isFinite(gold)||gold<minGold||gold>1e6||typeof alreadyTracked!=="boolean")throw Error("La trascrizione richiede almeno "+minMinutes+" minuti e "+minGold+" mo.");
 return {state,mode,name,backup,minutes,gold,alreadyTracked,chosen,minMinutes,minGold};
}
export function transferWizardBook(a,options={}){
 const p=wizardBookTransferPlan(a,options),{state,mode,name,backup,minutes,gold,alreadyTracked,chosen}=p,ids=chosen.map(r=>r.entryId),ledger=wizardCopyState(a);
 const next=mode==="memory"?{...state,missing:state.missing.filter(k=>!ids.includes(k)),last:"Incantesimi preparati riscritti"}:{...state,backups:[...state.backups.filter(b=>b!==backup),{name:backup?.name??name,entries:[...(backup?.entries??[]),...ids]}],last:"Copia di riserva: "+(backup?.name??name)};
 return {...(!alreadyTracked?elapsedActivityPatch(a,minutes*10,{dynamic:options.dynamic}):{}),libro_mago_gioco:next,copia_libro_mago_gioco:{...ledger,totalMinutes:ledger.totalMinutes+minutes,totalGold:ledger.totalGold+gold,last:{name:chosen.map(r=>r.name).join(", "),sourceKind:mode,sourceName:name,minutes,mo:gold,success:true,scrollConsumed:false}}};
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
 if(classId==="wizard"&&!wizardPhysicalBookState(a).present)throw Error("Serve il libro con questo incantesimo per cambiare la preparazione.");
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
 return Boolean(s.wizard?.level===20&&cardLevel(card)===3&&s.signature.includes(key(card?.name))&&historicalWizardBookEntries(a,options).some(r=>bookEntryKey(r)===key(card?.name)+":"+cardLevel(card)));
}
export function wizardCapstonePlan(a,card,options={}){
 const s=wizardSelections(a,options),n=key(card?.name),tier=cardLevel(card),previous=s.mastery.includes(tier+":"+n)||tier===3&&s.signature.includes(n),entry=selectedBookSpell(a,card,options)??(previous?historicalWizardBookEntries(a,options).find(r=>bookEntryKey(r)===n+":"+tier):null);
 if(!s.wizard||s.wizard.level<18||!entry)return null;
 const level=entry.level;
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
