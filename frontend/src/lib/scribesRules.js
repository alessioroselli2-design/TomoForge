import {spellIdentityLevel} from "./spellIdentityRules";
import {wizardBookEntries,historicalWizardBookEntries,wizardBookUnderlyingEntries,wizardBookHistoryComplete,wizardPhysicalBookState,wizardAwakenedBookPresent,markWizardBookLost,wizardSignatureSpell,wizardCapstonePlan} from "./spellbookRules";
import {reviewedSpellCandidates,verifiedSpellMechanics} from "./verifiedSpellMechanics";
import {normalizeRuleName as norm} from "./transformationState";
import {gameClassContexts,classIncapacitated,spellClassCandidates} from "./classFeatures";
import {consumeTurnAction,turnState} from "./turnActions";
// Tasha, Italian owner edition pp.53–55. State is based on actual table
// events; possession, visible space and spellbook contents are not inferred.
export const scribesContext=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="wizard"&&c.edition==="2014"&&c.sub==="ordine degli scribi"&&c.level>=2)??null;
export function scribesState(a){
 const s=a.scribi_gioco;
 if(s==null)return {version:1,quill:false,ritualUsed:false,mind:null,mindUsed:false,originUses:0,scroll:null,communionUsed:false,lost:[],bookPossessed:false,quillGeneration:0,inkColor:"nero"};
 if(s.version!==1||s.quillGeneration!==undefined&&(!Number.isSafeInteger(s.quillGeneration)||s.quillGeneration<0)||s.inkColor!==undefined&&(typeof s.inkColor!=="string"||!s.inkColor.trim()||s.inkColor.length>40)||typeof s.quill!=="boolean"||typeof s.ritualUsed!=="boolean"||s.mindUsed!==undefined&&typeof s.mindUsed!=="boolean"||s.originUses!==undefined&&(!Number.isInteger(s.originUses)||s.originUses<0||s.originUses>6)||s.communionUsed!==undefined&&typeof s.communionUsed!=="boolean"||s.bookPossessed!==undefined&&typeof s.bookPossessed!=="boolean"||s.lost!==undefined&&(!Array.isArray(s.lost)||s.lost.length>100||s.lost.some(r=>!r||typeof r.name!=="string"||!r.name.trim()||r.name.length>200||!Number.isInteger(r.level)||r.level<1||r.level>9||!Number.isInteger(r.remaining)||r.remaining<1||r.remaining>6))||s.scroll!=null&&(![1,2].includes(s.scroll.level)||s.scroll.effectiveLevel!==s.scroll.level+1||typeof s.scroll.id!=="string"||!s.scroll.id||typeof s.scroll.name!=="string"||!s.scroll.name)||s.mind!=null&&(!validDistance(s.mind.distance,90)||!["tomo","testo","studioso"].includes(s.mind.form)))throw Error("Registro Ordine degli Scribi non riconosciuto.");
 return {mind:null,mindUsed:false,originUses:0,scroll:null,communionUsed:false,lost:[],bookPossessed:false,quillGeneration:0,inkColor:"nero",...s};
}
export function scribesQuillAvailable(a,refs=[]){return Boolean(scribesContext(a,refs)&&scribesState(a).quill&&a.tiri_salvezza_morte?.status!=="dead");}
export function createScribeQuill(a,freeHand,refs=[]){
 if(!scribesContext(a,refs)||classIncapacitated(a)||freeHand!==true)throw Error("Calamo Incantato: richiede una mano libera e un’azione bonus.");
 const state=scribesState(a);
 if(state.quillGeneration>=Number.MAX_SAFE_INTEGER)throw Error("Registro Calamo Incantato pieno.");
 return {...consumeTurnAction(a,"bonus"),scribi_gioco:{...state,quill:true,quillGeneration:state.quillGeneration+1}};
}
export function chooseScribeInk(a,color,refs=[]){
 if(!scribesQuillAvailable(a,refs)||classIncapacitated(a)||typeof color!=="string"||!color.trim()||color.trim().length>40)throw Error("Calamo Incantato: scegli un colore effettivo mentre utilizzi il pennino.");
 return {scribi_gioco:{...scribesState(a),inkColor:color.trim()}};

}
export function eraseScribeWriting(a,{ownWriting,distance}={},refs=[]){
 if(!scribesQuillAvailable(a,refs)||classIncapacitated(a)||ownWriting!==true||String(distance??"").trim()===""||!Number.isFinite(Number(distance))||Number(distance)<0||Number(distance)>1.5)throw Error("Puoi cancellare soltanto la scrittura del tuo calamo entro 1,5 m.");
 return {...consumeTurnAction(a,"bonus"),scribi_gioco:{...scribesState(a),lastErase:{round:turnState(a).round,distance:Number(distance)}}};
}
// Tasha physical p.55: the Awakened Spellbook is an actual Wizard
// spellcasting focus while held. It cannot replace priced/consumed
// components and never serves a different class's casting provenance.
export function scribesFocusInfo(a,card,options={}){
 const refs=options.sourceRefs,catalog=options.catalog;
 if(!scribesContext(a,refs)||!reviewedSpellCandidates(card,catalog).length)return null;
 const mechanics=verifiedSpellMechanics(card,catalog),v=mechanics?.attributes?.casting_components_verified,level=spellIdentityLevel(mechanics?.attributes?.livello);
 if(v?.material!==true||!Number.isInteger(level)||level<0||level>9)return null;
 const candidates=spellClassCandidates(a,mechanics,level,{...options,learning:false}).filter(c=>c.maxKnownLevel>=level),possible=candidates.some(c=>c.id==="wizard");
 const explicit=[...new Set([options.mentalCastSource,options.healClass,options.spellAugment?.caster,options.wildCaster,options.wildSurgeSave?.caster,options.persistentMelee?.caster,options.beamCaster,options.rayCaster,...(options.ritual?[options.ritualClass]:[])].filter(Boolean))];
 const ritualWizard=options.ritual===true&&options.ritualClass==="wizard"&&wizardBookEntries(a,options).some(r=>r.level===level&&spellKey(r.name)===spellKey(card.name));
 const capstone=options.specialCast===true&&["wizard-mastery","wizard-signature"].includes(options.freeFeature);
 const actualWizard=ritualWizard&&explicit.every(id=>id==="wizard")||capstone&&possible||possible&&(explicit.length===1?explicit[0]==="wizard":explicit.length===0&&candidates.length===1);
 const reason=!wizardAwakenedBookPresent(a)?"Il Libro Risvegliato non è fisicamente disponibile.":options.invocation||options.arcanum||options.pactFocus||options.specialCast&&!capstone?"Questo lancio ha una fonte diversa dal Mago.":!actualWizard?"Il Libro Risvegliato vale solo per un lancio effettivo da Mago.":v.materialExempt!==true?"Il focus non sostituisce componenti materiali costose, consumate o non verificate.":"";
 return {available:!reason,reason,caster:"wizard"};
}
export function scribesQuickRitualAvailable(a,ritual,selected,refs=[]){
 return Boolean(scribesContext(a,refs)&&wizardAwakenedBookPresent(a)&&!scribesState(a).ritualUsed&&ritual?.casters?.some(c=>c.id==="wizard")&&selected==="wizard"&&Number.isInteger(ritual.rounds)&&ritual.rounds>=101);
}
export function scribesQuickRitualPlan(a,ritual,options={}){
 if(!options.scribesQuickRitual)return null;
 const chosen=options.ritualClass??(ritual?.casters?.length===1?ritual.casters[0].id:"");
 if(options.ritual!==true||options.scribesBookHeld!==true||!scribesQuickRitualAvailable(a,ritual,chosen,options.sourceRefs))throw Error("Libro Risvegliato: rituale da Mago nel proprio libro, libro impugnato, una volta per riposo lungo.");
 return {rounds:ritual.rounds-100,patch:{scribi_gioco:{...scribesState(a),ritualUsed:true}}};
}
export function restScribes(a,rest,catalog,choice,refs=[]){
 if(choice?.spellId&&rest!=="lungo")throw Error("Scrivano Arcano richiede un riposo lungo.");
 if(a.scribi_gioco==null&& !choice?.spellId||rest!=="lungo")return {};
 const scroll=choice?.spellId?createScribesScroll(a,catalog,choice,refs):null;
 const state=scribesState(a);return {scribi_gioco:{...state,ritualUsed:false,mindUsed:false,originUses:0,scroll,communionUsed:false,lost:state.lost.filter(r=>r.remaining>1).map(r=>({...r,remaining:r.remaining-1}))}};
}
export function endScribesOnDeath(a){
 if(a.scribi_gioco==null)return {};
 return {scribi_gioco:{...scribesState(a),quill:false,mind:null}};
}

const spellKey=v=>norm(v).replace(/[^a-z0-9]+/g," ").trim();
const spellLevel=card=>{const value=String(card?.attributes?.livello??"").trim();return /^[1-9](?:\s*°)?(?:\s*livello)?$/i.test(value)?Number(value[0]):null;};
const damageTypes=new Set(["acido","contundente","freddo","fuoco","forza","fulmine","necrotico","perforante","psichico","veleno","radioso","tagliente","tuono"]);
function reviewedTypes(card,catalog){
 if(!reviewedSpellCandidates(card,catalog).length)return [];
 const attrs=verifiedSpellMechanics(card,catalog)?.attributes??{};
 return Array.isArray(attrs.tipi_danno)?[...new Set(attrs.tipi_danno.map(norm).filter(v=>damageTypes.has(v)))]:[];
}
// Tasha p.53 says the replacement type appears in the donor spell, not
// necessarily that the donor deals it. The original owner PHB/XGE pages
// below explicitly name these types. Keep donor evidence separate from
// actual damage profiles: a defensive spell does not become an attack.
const elementalDonorTypes=["acido","freddo","fulmine","fuoco","tuono"];
const explicitDonorTypes={
 "assorbire elementi":{title:"guida onnicomprensiva di xanathar",page:151,level:1,school:"abiurazione",types:elementalDonorTypes},
 "protezione dall energia":{title:"manuale del giocatore",page:265,level:3,school:"abiurazione",types:elementalDonorTypes},
 "anatema elementale":{title:"guida onnicomprensiva di xanathar",page:151,level:4,school:"trasmutazione",types:elementalDonorTypes},
 "pelle di pietra":{title:"manuale del giocatore",page:260,level:4,school:"abiurazione",types:["contundente","perforante","tagliente"]},
 "flusso di energia negativa":{title:"guida onnicomprensiva di xanathar",page:158,level:5,school:"necromanzia",types:["necrotico"]},
};
export function reviewedScribeDonorTypes(card,catalog){
 const normal=reviewedTypes(card,catalog),fact=explicitDonorTypes[spellKey(card?.name)];
 if(!fact)return normal;
 const mechanics=verifiedSpellMechanics(card,catalog),level=spellLevel(mechanics),school=norm(mechanics?.attributes?.scuola);
 if(level!==fact.level||school!==fact.school)return normal;
 const exact=reviewedSpellCandidates(card,catalog).find(r=>r.id===card.id&&r.source?.edition==="2014"&&spellKey(r.source?.title)===fact.title&&Number(r.source?.page)===fact.page);
 return exact?[...new Set([...normal,...fact.types])]:normal;
}
// Only exact single-type direct/dart/ray profiles or supported periodic
// effects can change damage automatically. Other profiles stay at the table.
export function scribesDamageOptions(a,card,slotLevel,options={}){
 const c=scribesContext(a,options.sourceRefs),level=spellLevel(card),n=Number(slotLevel),catalog=options.catalog;
 if(!c||!wizardAwakenedBookPresent(a)||!level||!Number.isInteger(n)||n<level||n>9||catalog?.edition!=="2014")return [];
 const mechanics=verifiedSpellMechanics(card,catalog)?.attributes??{},types=reviewedTypes(card,catalog);
 const periodic=mechanics.danno_periodico_verificato,missile=mechanics.magic_missile_verified;
 const mode=periodic&&["bagliore lunare","nube di pugnali","sfera infuocata","guardiani spirituali"].includes(spellKey(card.name))&&Array.isArray(periodic.damageTypes)&&periodic.damageTypes.length&&periodic.damageTypes.every(t=>damageTypes.has(t))?"periodic":missile?.base===3&&missile?.up===1&&missile?.sides===4&&missile?.fixed===1&&missile?.rangeMeters===36&&missile?.simultaneous===true&&spellKey(card.name)==="dardo incantato"?"missile":spellKey(card.name)==="raggio rovente"&&level===2&&types.join()==="fuoco"&&mechanics.danno_dadi_verificati?.mode==="attack"&&mechanics.danno_dadi_verificati?.per==="ray"&&mechanics.danno_dadi_verificati?.count===2&&mechanics.danno_dadi_verificati?.sides===6&&/^istantane[ao]/.test(norm(mechanics.durata))?"ray":types.length===1&&mechanics.danno_dadi_verificati&&!mechanics.danno_dadi_verificati.per&&!periodic&&/^istantane[ao]/.test(norm(mechanics.durata))?"direct":null;
 const from=mode==="periodic"?(periodic.damageTypes.length===1?periodic.damageTypes[0]:options.periodicDamageType):types.length===1?types[0]:null;
 if(!mode||!damageTypes.has(from)||mode==="periodic"&&!periodic.damageTypes.includes(from)||mode==="missile"&&from!=="forza")return [];
 const book=wizardBookEntries(a,options),actual=book.find(r=>r.active&&r.level===level&&spellKey(r.name)===spellKey(card.name));
 if(!actual||scribesLostSpell(a,card,options.sourceRefs)||!spellClassCandidates(a,card,level,options).some(x=>x.id==="wizard"&&x.maxSpellLevel>=level))return [];
 const result=[];
 for(const donor of book.filter(r=>!scribesLostSpell(a,r.card,options.sourceRefs)&&r.level===n&&spellKey(r.name)!==spellKey(card.name)&&reviewedSpellCandidates(r.card,catalog).length)){
  const id=donor.card?.id;
  if(typeof id!=="string"||!id)continue;
  for(const type of reviewedScribeDonorTypes(donor.card,catalog))if(type!==from)result.push({id,type,spell:donor.name,from,slotLevel:n,mode});
 }
 return result;
}
export function validScribeDamageRecord(r,slotLevel,mode){
 return Boolean(r&&r.mode===mode&&r.slotLevel===Number(slotLevel)&&typeof r.id==="string"&&r.id.trim()&&r.id.length<=200&&typeof r.spell==="string"&&r.spell.trim()&&r.spell.length<=200&&damageTypes.has(r.from)&&damageTypes.has(r.type)&&r.from!==r.type);
}
export function verifiedScribeDamageDonor(record,catalog){
 if(!record||catalog?.edition!=="2014")return false;
 const pool=[...(catalog.baseSpells??[]),...(catalog.subclassSpells??[])];
 return pool.some(r=>r.id===record.id&&spellKey(r.name)===spellKey(record.spell)&&spellLevel(r)===record.slotLevel&&reviewedScribeDonorTypes(r,catalog).includes(record.type));
}
export function scribesDamagePlan(a,card,slotLevel,options={}){
 if(!options.scribesDamage)return null;
 const chosen=options.scribesDamage;
 if(chosen.bookHeld!==true||chosen.caster!=="wizard"||options.ritual||options.arcanum||options.specialCast||options.invocation||options.slot==="free"||options.metamagic==="transmuted"||options.graveTouch||options.splitEnchantment||options.deathReaper||[options.wildCaster,options.mentalCastSource,options.spellAugment?.caster,options.portentSpell?.caster,options.valorCaster,options.healClass,options.powerSurgeClass,options.periodicCaster,options.magicMissiles?.caster,options.rayCaster,options.beamCaster,options.persistentMelee?.caster].filter(Boolean).some(id=>id!=="wizard"))throw Error("Libro Risvegliato: incantesimo da Mago lanciato con uno slot e libro impugnato; non combinare modifiche incompatibili.");
 const entry=scribesDamageOptions(a,card,slotLevel,options).find(r=>r.id===chosen.donor&&r.type===chosen.type);
 if(!entry)throw Error("Libro Risvegliato: scegli un tipo di danno verificato in un altro incantesimo del libro dello stesso livello dello slot.");
 return entry;
}

const validDistance=(v,max)=>["string","number"].includes(typeof v)&&String(v).trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const actualInt=(v,min,max)=>/^\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
export function scribesMindInfo(a,refs=[]){
 const c=scribesContext(a,refs);if(!c||c.level<6)return null;
 const state=scribesState(a),total=actualInt(a.livello,1,20),max=total===null?0:2+Math.floor((total-1)/4);
 return {state,maximum:max,available:Math.max(0,max-state.originUses)};
}
export function manifestScribesMind(a,{bookPossessed,clear,distance,form,slotIndex}={},refs=[]){
 const info=scribesMindInfo(a,refs);
 if(!info||info.state.mind||classIncapacitated(a)||!wizardAwakenedBookPresent(a)||bookPossessed!==true||clear!==true||!validDistance(distance,18)||!["tomo","testo","studioso"].includes(form))throw Error("Mente Manifesta: libro in tuo possesso, spazio libero entro 18 m, azione bonus.");
 let slotPatch={};
 if(info.state.mindUsed){
  const i=actualInt(slotIndex,0,100),row=Array.isArray(a.slot_incantesimi)&&i!==null?a.slot_incantesimi[i]:null,level=actualInt(row?.livello,1,9),total=actualInt(row?.totale,1,99),used=actualInt(row?.usati??0,0,99);
  if(!level||!total||used===null||used>=total)throw Error("Mente Manifesta: scegli uno slot disponibile per evocarla di nuovo.");
  slotPatch={slot_incantesimi:a.slot_incantesimi.map((r,j)=>i===j?{...r,usati:used+1}:r)};
 }else if(slotIndex!==undefined&&String(slotIndex).trim()!=="")throw Error("Il primo utilizzo dopo il riposo lungo non consuma slot.");
 return {...consumeTurnAction(a,"bonus"),...slotPatch,scribi_gioco:{...info.state,mindUsed:true,bookPossessed:true,mind:{form,distance:Number(distance)}}};
}
export function moveScribesMind(a,{movement,distance,visible,clear,noObjects}={},refs=[]){
 const info=scribesMindInfo(a,refs);
 if(!info?.state.mind||classIncapacitated(a)||!validDistance(movement,9)||!validDistance(distance,9999)||visible!==true||clear!==true||noObjects!==true||Math.abs(Number(distance)-info.state.mind.distance)>Number(movement)+1e-6)throw Error("Mente Manifesta: massimo 9 m, spazio libero visibile, nessun oggetto attraversato.");
 return {...consumeTurnAction(a,"bonus"),scribi_gioco:{...info.state,mind:Number(distance)>90?null:{...info.state.mind,distance:Number(distance)}}};
}
export function updateScribesMindDistance(a,distance,refs=[]){
 const info=scribesMindInfo(a,refs);
 if(!info?.state.mind||!validDistance(distance,9999))throw Error("Registra la distanza effettiva della mente dal mago.");
 return {scribi_gioco:{...info.state,mind:Number(distance)>90?null:{...info.state.mind,distance:Number(distance)}}};
}
export function dismissScribesMind(a,reason,refs=[],catalog){
 const info=scribesMindInfo(a,refs);
 if(!info?.state.mind||!["recall","dispel","book-destroyed"].includes(reason)||reason==="recall"&&classIncapacitated(a))throw Error("Mente Manifesta non disponibile.");
 if(reason==="book-destroyed"){
  const book=wizardPhysicalBookState(a);
  if(book.present&&book.awakened)return markWizardBookLost(a,{sourceRefs:refs,catalog,confirmLoss:true,reason:"destroyed"});
  // A previously lost book can be destroyed later while its mind is still
  // present. Do not lose the saved contents again.
  return {libro_mago_gioco:{...book,last:"Libro Risvegliato distrutto"},scribi_gioco:{...info.state,mind:null,bookPossessed:false}};
 }
 return {...(reason==="recall"?consumeTurnAction(a,"bonus"):{}),scribi_gioco:{...info.state,mind:null}};
}
const knownAsWizard=(a,card,level,options)=>{
 if(scribesLostSpell(a,card,options.sourceRefs)||!reviewedSpellCandidates(card,options.catalog).length||!spellClassCandidates(a,card,level,options).some(c=>c.id==="wizard"&&c.maxKnownLevel>=level))return false;
 if(level>0)return wizardSignatureSpell(a,card,options)||historicalWizardBookEntries(a,options).some(r=>r.active&&r.level===level&&spellKey(r.name)===spellKey(card.name));
 return [a.incantesimi,a.trucchetti,a.incantesimi_preparati].filter(Array.isArray).flat().some(r=>typeof r==="object"&&r?.classe_incantatrice==="wizard"&&[0,"0","trucchetto"].includes(r.livello_incantesimo)&&r.preparato!==false&&r.prepared!==false&&spellKey(r.nome??r.name)===spellKey(card.name));
};
const mindCastSource=(a,card,level,options)=>{
 if(scribesLostSpell(a,card,options.sourceRefs))return false;
 if(options.specialCast){
  if(options.freeFeature==="scribe-scroll")return Boolean(scribesScrollCastPlan(a,card,options));
  if(["wizard-mastery","wizard-signature"].includes(options.freeFeature)){const cap=wizardCapstonePlan(a,card,options);return Boolean(cap?.free&&options.freeFeature==="wizard-"+cap.kind&&knownAsWizard(a,card,level,options));}
  return false;
 }
 if(options.ritual){
  // A normal-time accelerated Wizard ritual may fit the Wizard's own
  // turn; a prolonged ordinary ritual is not a turn-origin event.
  return options.scribesQuickRitual===true&&options.scribesBookHeld===true&&wizardAwakenedBookPresent(a)&&!scribesState(a).ritualUsed&&options.ritualClass==="wizard"&&wizardBookEntries(a,options).some(r=>r.level===level&&spellKey(r.name)===spellKey(card.name));
 }
 return knownAsWizard(a,card,level,options);
};
export function scribesMindCastAvailable(a,card,options={}){
 const info=scribesMindInfo(a,options.sourceRefs),raw=String(card?.attributes?.livello??"").trim().toLowerCase(),level=raw==="0"||raw==="trucchetto"?0:spellLevel(card);
 const mechanics=verifiedSpellMechanics(card,options.catalog)?.attributes??{},cast=norm(mechanics.tempo_lancio);
 // Own-turn direct spells with explicit book provenance. Other timing and
 // target interactions remain outside the automatic path.
 const reaction=/reazione|reaction/.test(cast),ordinary=/azione|action/.test(cast)&&!reaction&&!/\d+\s*(minut|or[ae])/.test(cast);
 return Boolean(info?.state.mind&&info.available>0&&level!==null&&!(options.warCaster&&options.reactionOutside===true)&&mindCastSource(a,card,level,options)&&(ordinary||reaction&&options.reactionOutside===false));
}
export function scribesMindCastPlan(a,card,options={}){
 if(!options.scribesMind)return null;
 const chosen=options.scribesMind,info=scribesMindInfo(a,options.sourceRefs);
 if(!scribesMindCastAvailable(a,card,options)||chosen.caster!=="wizard"||!validDistance(chosen.distance,90)||chosen.sceneClear!==true||options.arcanum||options.invocation||[options.wildCaster,options.mentalCastSource,options.spellAugment?.caster,options.healClass,options.valorCaster,options.portentSpell?.caster,options.periodicCaster,options.magicMissiles?.caster,options.rayCaster,options.beamCaster,options.persistentMelee?.caster,options.evocationCaster,options.patronSpellClass].filter(Boolean).some(id=>id!=="wizard"))throw Error("Mente Manifesta: lancia un incantesimo verificato da Mago nel tuo turno, dalla mente entro 90 m, con utilizzi disponibili.");
 return {distance:Number(chosen.distance),form:info.state.mind.form,spell:card.name,uses:info.state.originUses+1};
}
export function scribesMindCastPatch(a,event){
 if(!event)return {};
 const state=scribesState(a);
 return {scribi_gioco:{...state,mind:{...state.mind,distance:event.distance},originUses:event.uses,lastMindCast:{...event,round:turnState(a).round}}};
}

export function scribesScrollOptions(a,catalog,refs=[]){
 const c=scribesContext(a,refs);
 if(!c||c.level<10||!wizardAwakenedBookPresent(a)||!scribesQuillAvailable(a,refs)||catalog?.edition!=="2014")return [];
 return wizardBookEntries(a,{catalog,sourceRefs:refs}).filter(r=>!scribesLostSpell(a,r.card,refs)&&[1,2].includes(r.level)&&reviewedSpellCandidates(r.card,catalog).length&&/^(?:1|una|un)\s+azion[ea]$/.test(norm(verifiedSpellMechanics(r.card,catalog)?.attributes?.tempo_lancio))).filter(r=>typeof r.card?.id==="string"&&r.card.id).map(r=>({id:r.card.id,name:r.name,level:r.level,effectiveLevel:r.level+1}));
}
function createScribesScroll(a,catalog,choice,refs){
 const selected=scribesScrollOptions(a,catalog,refs).find(r=>r.id===choice.spellId);
 if(!selected||choice.paper!==true||choice.quillUsed!==true||!validDistance(choice.bookDistance,1.5))throw Error("Scrivano Arcano: libro entro 1,5 m, carta/pergamena vuota, Calamo e incantesimo di 1° o 2° livello con tempo di 1 azione.");
 return selected;
}
export function scribesScrollCastPlan(a,card,options={}){
 const c=scribesContext(a,options.sourceRefs),s=scribesState(a).scroll;
 if(!c||c.level<10||!s||spellLevel(card)!==s.level||spellKey(card.name)!==spellKey(s.name)||!reviewedSpellCandidates(card,options.catalog).some(r=>r.id===s.id))return null;
 return {...s,available:1,feature:{id:"scribe-scroll"},scribeScroll:true,total:1};
}
export function spendScribesScroll(a,card,options={}){
 if(!scribesScrollCastPlan(a,card,options)||options.ritual||options.invocation||options.arcanum||options.metamagic||options.scribesDamage)throw Error("Pergamena dello Scrivano non disponibile per questo lancio.");
 return {scribi_gioco:{...scribesState(a),scroll:null}};
}

export function scribesBookPossession(a,possessed,refs=[]){
 if(!scribesContext(a,refs)||typeof possessed!=="boolean"||possessed&&!wizardAwakenedBookPresent(a))throw Error("Libro Risvegliato non disponibile.");
 return {scribi_gioco:{...scribesState(a),bookPossessed:possessed}};
}
export function scribesArcanaAdvantage(a,refs=[]){return Boolean(scribesContext(a,refs)?.level>=14&&wizardAwakenedBookPresent(a)&&scribesState(a).bookPossessed);}
export function scribesLostSpell(a,card,refs=[]){
 if(!scribesContext(a,refs)||!card)return false;
 return scribesState(a).lost.some(r=>r.level===spellLevel(card)&&spellKey(r.name)===spellKey(card.name));
}
export function scribesCommunionAvailable(a,refs=[]){const c=scribesContext(a,refs);if(!c||c.level<14||classIncapacitated(a))return false;const s=scribesState(a);return Boolean(s.mind&&!s.communionUsed);}
export function scribesCommunionOptions(a,catalog,refs=[]){
 if(!scribesCommunionAvailable(a,refs)||catalog?.edition!=="2014")return [];
 const book=wizardPhysicalBookState(a),opts={catalog,sourceRefs:refs},rows=book.present&&book.awakened?wizardBookEntries(a,opts):historicalWizardBookEntries(a,opts).filter(r=>book.lostContents.includes(spellKey(r.name)+":"+r.level));
 return rows.filter(r=>!scribesLostSpell(a,r.card,refs)&&reviewedSpellCandidates(r.card,catalog).length&&typeof r.card?.id==="string").map(r=>({id:r.card.id,name:r.name,level:r.level}));
}
export function scribesCommunionBookComplete(a,catalog,refs=[]){
 const book=wizardPhysicalBookState(a),options={catalog,sourceRefs:refs};
 if(!wizardBookHistoryComplete(a,options))return false;
 const history=historicalWizardBookEntries(a,options),rows=book.present&&book.awakened?wizardBookUnderlyingEntries(a,options):history.filter(r=>book.lostContents.includes(spellKey(r.name)+":"+r.level));
 // The complete ledger must distinguish temporary unavailable spells
 // from genuinely missing ones and verify every usable formula.
 if(!book.present||!book.awakened){if(book.lostContents.some(id=>!history.some(r=>spellKey(r.name)+":"+r.level===id)))return false;}
 return rows.every(r=>reviewedSpellCandidates(r.card,catalog).length&&typeof r.card?.id==="string");
}
export function scribesCommunion(a,{damage,roll,recovery,spells,completeBook}={},catalog,refs=[]){
 if(!scribesCommunionAvailable(a,refs)||!Number.isInteger(damage)||damage<=0)throw Error("Comunione con il Testo richiede danni effettivi e Mente Manifesta.");
 const need=actualInt(roll,3,18),wait=actualInt(recovery,1,6),choices=scribesCommunionOptions(a,catalog,refs);
 if(need===null||wait===null||!Array.isArray(spells)||new Set(spells).size!==spells.length||spells.some(id=>!choices.some(r=>r.id===id)))throw Error("Comunione: registra il totale effettivo di 3d6, il d6 dei riposi e gli incantesimi distinti del libro.");
 const possible=choices.reduce((n,r)=>n+r.level,0),selected=choices.filter(r=>spells.includes(r.id)),sum=selected.reduce((n,r)=>n+r.level,0),insufficient=possible<need;
 if(insufficient&&(!scribesCommunionBookComplete(a,catalog,refs)&&completeBook!==true||catalog?.edition!=="2014"))throw Error("Per scendere a 0 PF deve essere effettivamente completo il libro registrato e insufficiente a coprire il tiro.");
 if(!insufficient&&sum<need)throw Error("I livelli totali degli incantesimi persi devono raggiungere almeno "+need+".");
 const state=scribesState(a),lost=insufficient?[]:selected.map(r=>({name:r.name,level:r.level,remaining:wait}));
 return {zero:insufficient,patch:{...consumeTurnAction(a,"reaction"),scribi_gioco:{...state,mind:null,communionUsed:true,lost:[...state.lost,...lost],lastCommunion:{prevented:damage,need,wait,zero:insufficient,lost}}}};
}
