import {wizardBookEntries} from "./spellbookRules";
import {reviewedSpellCandidates,verifiedSpellMechanics} from "./verifiedSpellMechanics";
import {normalizeRuleName as norm} from "./transformationState";
import {gameClassContexts,classIncapacitated,spellClassCandidates} from "./classFeatures";
import {consumeTurnAction,turnState} from "./turnActions";
// Tasha, Italian owner edition pp.53–55. State is based on actual table
// events; possession, visible space and spellbook contents are not inferred.
export const scribesContext=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="wizard"&&c.edition==="2014"&&c.sub==="ordine degli scribi"&&c.level>=2)??null;
export function scribesState(a){
 const s=a.scribi_gioco;
 if(s==null)return {version:1,quill:false,ritualUsed:false,mind:null,mindUsed:false,originUses:0,scroll:null,communionUsed:false,lost:[],bookPossessed:false};
 if(s.version!==1||typeof s.quill!=="boolean"||typeof s.ritualUsed!=="boolean"||s.mindUsed!==undefined&&typeof s.mindUsed!=="boolean"||s.originUses!==undefined&&(!Number.isInteger(s.originUses)||s.originUses<0||s.originUses>6)||s.communionUsed!==undefined&&typeof s.communionUsed!=="boolean"||s.bookPossessed!==undefined&&typeof s.bookPossessed!=="boolean"||s.lost!==undefined&&(!Array.isArray(s.lost)||s.lost.length>100||s.lost.some(r=>!r||typeof r.name!=="string"||!r.name.trim()||r.name.length>200||!Number.isInteger(r.level)||r.level<1||r.level>9||!Number.isInteger(r.remaining)||r.remaining<1||r.remaining>6))||s.scroll!=null&&(![1,2].includes(s.scroll.level)||s.scroll.effectiveLevel!==s.scroll.level+1||typeof s.scroll.id!=="string"||!s.scroll.id||typeof s.scroll.name!=="string"||!s.scroll.name)||s.mind!=null&&(!validDistance(s.mind.distance,90)||!["tomo","testo","studioso"].includes(s.mind.form)))throw Error("Registro Ordine degli Scribi non riconosciuto.");
 return {mind:null,mindUsed:false,originUses:0,scroll:null,communionUsed:false,lost:[],bookPossessed:false,...s};
}
export function scribesQuillAvailable(a,refs=[]){return Boolean(scribesContext(a,refs)&&scribesState(a).quill&&a.tiri_salvezza_morte?.status!=="dead");}
export function createScribeQuill(a,freeHand,refs=[]){
 if(!scribesContext(a,refs)||classIncapacitated(a)||freeHand!==true)throw Error("Calamo Incantato: richiede una mano libera e un’azione bonus.");
 return {...consumeTurnAction(a,"bonus"),scribi_gioco:{...scribesState(a),quill:true}};
}
export function eraseScribeWriting(a,{ownWriting,distance}={},refs=[]){
 if(!scribesQuillAvailable(a,refs)||classIncapacitated(a)||ownWriting!==true||String(distance??"").trim()===""||!Number.isFinite(Number(distance))||Number(distance)<0||Number(distance)>1.5)throw Error("Puoi cancellare soltanto la scrittura del tuo calamo entro 1,5 m.");
 return {...consumeTurnAction(a,"bonus"),scribi_gioco:{...scribesState(a),lastErase:{round:turnState(a).round,distance:Number(distance)}}};
}
export function scribesQuickRitualAvailable(a,ritual,selected,refs=[]){
 return Boolean(scribesContext(a,refs)&&!scribesState(a).ritualUsed&&ritual?.casters?.some(c=>c.id==="wizard")&&selected==="wizard"&&Number.isInteger(ritual.rounds)&&ritual.rounds>=101);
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
// Only direct, single-type verified profiles can currently be changed
// automatically. Multi-type or recurring spell damage remains at the table.
export function scribesDamageOptions(a,card,slotLevel,options={}){
 const c=scribesContext(a,options.sourceRefs),level=spellLevel(card),n=Number(slotLevel),catalog=options.catalog;
 if(!c||!level||!Number.isInteger(n)||n<level||n>9||catalog?.edition!=="2014")return [];
 const mechanics=verifiedSpellMechanics(card,catalog)?.attributes??{},types=reviewedTypes(card,catalog);
 if(types.length!==1||!mechanics.danno_dadi_verificati||mechanics.danno_periodico_verificato||!/^istantane[ao]/.test(norm(mechanics.durata)))return [];
 const book=wizardBookEntries(a,options),actual=book.find(r=>r.active&&r.level===level&&spellKey(r.name)===spellKey(card.name));
 if(!actual||scribesLostSpell(a,card,options.sourceRefs)||!spellClassCandidates(a,card,level,options).some(x=>x.id==="wizard"&&x.maxSpellLevel>=level))return [];
 const result=[];
 for(const donor of book.filter(r=>!scribesLostSpell(a,r.card,options.sourceRefs)&&r.level===n&&spellKey(r.name)!==spellKey(card.name)&&reviewedSpellCandidates(r.card,catalog).length)){
  const id=donor.card?.id;
  if(typeof id!=="string"||!id)continue;
  for(const type of reviewedTypes(donor.card,catalog))if(type!==types[0])result.push({id,type,spell:donor.name,from:types[0],slotLevel:n});
 }
 return result;
}
export function scribesDamagePlan(a,card,slotLevel,options={}){
 if(!options.scribesDamage)return null;
 const chosen=options.scribesDamage;
 if(chosen.bookHeld!==true||chosen.caster!=="wizard"||options.ritual||options.arcanum||options.specialCast||options.invocation||options.slot==="free"||options.metamagic==="transmuted"||options.graveTouch||options.splitEnchantment||options.deathReaper||[options.wildCaster,options.mentalCastSource,options.spellAugment?.caster,options.portentSpell?.caster,options.valorCaster,options.healClass,options.powerSurgeClass].filter(Boolean).some(id=>id!=="wizard"))throw Error("Libro Risvegliato: incantesimo da Mago lanciato con uno slot e libro impugnato; non combinare modifiche incompatibili.");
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
 if(!info||info.state.mind||classIncapacitated(a)||bookPossessed!==true||clear!==true||!validDistance(distance,18)||!["tomo","testo","studioso"].includes(form))throw Error("Mente Manifesta: libro in tuo possesso, spazio libero entro 18 m, azione bonus.");
 let slotPatch={};
 if(info.state.mindUsed){
  const i=actualInt(slotIndex,0,100),row=Array.isArray(a.slot_incantesimi)&&i!==null?a.slot_incantesimi[i]:null,level=actualInt(row?.livello,1,9),total=actualInt(row?.totale,1,99),used=actualInt(row?.usati??0,0,99);
  if(!level||!total||used===null||used>=total)throw Error("Mente Manifesta: scegli uno slot disponibile per evocarla di nuovo.");
  slotPatch={slot_incantesimi:a.slot_incantesimi.map((r,j)=>i===j?{...r,usati:used+1}:r)};
 }else if(slotIndex!==undefined&&String(slotIndex).trim()!=="")throw Error("Il primo utilizzo dopo il riposo lungo non consuma slot.");
 return {...consumeTurnAction(a,"bonus"),...slotPatch,scribi_gioco:{...info.state,mindUsed:true,mind:{form,distance:Number(distance)}}};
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
export function dismissScribesMind(a,reason,refs=[]){
 const info=scribesMindInfo(a,refs);
 if(!info?.state.mind||!["recall","dispel","book-destroyed"].includes(reason)||reason==="recall"&&classIncapacitated(a))throw Error("Mente Manifesta non disponibile.");
 return {...(reason==="recall"?consumeTurnAction(a,"bonus"):{}),scribi_gioco:{...info.state,mind:null,...(reason==="book-destroyed"?{bookPossessed:false}:{})}};
}
const knownAsWizard=(a,card,level,options)=>{
 if(scribesLostSpell(a,card,options.sourceRefs)||!reviewedSpellCandidates(card,options.catalog).length||!spellClassCandidates(a,card,level,options).some(c=>c.id==="wizard"&&c.maxKnownLevel>=level))return false;
 if(level>0)return wizardBookEntries(a,options).some(r=>r.active&&r.level===level&&spellKey(r.name)===spellKey(card.name));
 return Array.isArray(a.incantesimi)&&a.incantesimi.some(r=>typeof r==="object"&&r?.classe_incantatrice==="wizard"&&String(r.livello_incantesimo)==="0"&&r.preparato!==false&&r.prepared!==false&&spellKey(r.nome??r.name)===spellKey(card.name));
};
export function scribesMindCastAvailable(a,card,options={}){
 const info=scribesMindInfo(a,options.sourceRefs),raw=String(card?.attributes?.livello??"").trim().toLowerCase(),level=raw==="0"||raw==="trucchetto"?0:spellLevel(card);
 const mechanics=verifiedSpellMechanics(card,options.catalog)?.attributes??{},cast=norm(mechanics.tempo_lancio);
 // Own-turn direct spells with explicit book provenance. Other timing and
 // target interactions remain outside the automatic path.
 return Boolean(info?.state.mind&&info.available>0&&level!==null&&knownAsWizard(a,card,level,options)&&/azione|action/.test(cast)&&!/reazione|reaction|\d+\s*(minut|or[ae])/.test(cast));
}
export function scribesMindCastPlan(a,card,options={}){
 if(!options.scribesMind)return null;
 const chosen=options.scribesMind,info=scribesMindInfo(a,options.sourceRefs);
 if(!scribesMindCastAvailable(a,card,options)||chosen.caster!=="wizard"||!validDistance(chosen.distance,90)||chosen.sceneClear!==true||options.ritual||options.arcanum||options.specialCast||options.invocation||[options.wildCaster,options.mentalCastSource,options.spellAugment?.caster,options.healClass,options.valorCaster,options.portentSpell?.caster].filter(Boolean).some(id=>id!=="wizard"))throw Error("Mente Manifesta: lancia un incantesimo verificato da Mago nel tuo turno, dalla mente entro 90 m, con utilizzi disponibili.");
 return {distance:Number(chosen.distance),form:info.state.mind.form,spell:card.name,uses:info.state.originUses+1};
}
export function scribesMindCastPatch(a,event){
 if(!event)return {};
 const state=scribesState(a);
 return {scribi_gioco:{...state,mind:{...state.mind,distance:event.distance},originUses:event.uses,lastMindCast:{...event,round:turnState(a).round}}};
}

export function scribesScrollOptions(a,catalog,refs=[]){
 const c=scribesContext(a,refs);
 if(!c||c.level<10||!scribesQuillAvailable(a,refs)||catalog?.edition!=="2014")return [];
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
 if(!scribesScrollCastPlan(a,card,options)||options.ritual||options.invocation||options.arcanum||options.metamagic||options.scribesMind||options.scribesDamage)throw Error("Pergamena dello Scrivano non disponibile per questo lancio.");
 return {scribi_gioco:{...scribesState(a),scroll:null}};
}

export function scribesBookPossession(a,possessed,refs=[]){
 if(!scribesContext(a,refs)||typeof possessed!=="boolean")throw Error("Libro Risvegliato non disponibile.");
 return {scribi_gioco:{...scribesState(a),bookPossessed:possessed}};
}
export function scribesArcanaAdvantage(a,refs=[]){return Boolean(scribesContext(a,refs)?.level>=14&&scribesState(a).bookPossessed);}
export function scribesLostSpell(a,card,refs=[]){
 if(!scribesContext(a,refs)||!card)return false;
 return scribesState(a).lost.some(r=>r.level===spellLevel(card)&&spellKey(r.name)===spellKey(card.name));
}
export function scribesCommunionAvailable(a,refs=[]){const c=scribesContext(a,refs);if(!c||c.level<14||classIncapacitated(a))return false;const s=scribesState(a);return Boolean(s.mind&&!s.communionUsed);}
export function scribesCommunionOptions(a,catalog,refs=[]){
 if(!scribesCommunionAvailable(a,refs)||catalog?.edition!=="2014")return [];
 return wizardBookEntries(a,{catalog,sourceRefs:refs}).filter(r=>!scribesLostSpell(a,r.card,refs)&&reviewedSpellCandidates(r.card,catalog).length&&typeof r.card?.id==="string").map(r=>({id:r.card.id,name:r.name,level:r.level}));
}
export function scribesCommunion(a,{damage,roll,recovery,spells,completeBook}={},catalog,refs=[]){
 if(!scribesCommunionAvailable(a,refs)||!Number.isInteger(damage)||damage<=0)throw Error("Comunione con il Testo richiede danni effettivi e Mente Manifesta.");
 const need=actualInt(roll,3,18),wait=actualInt(recovery,1,6),choices=scribesCommunionOptions(a,catalog,refs);
 if(need===null||wait===null||!Array.isArray(spells)||new Set(spells).size!==spells.length||spells.some(id=>!choices.some(r=>r.id===id)))throw Error("Comunione: registra il totale effettivo di 3d6, il d6 dei riposi e gli incantesimi distinti del libro.");
 const possible=choices.reduce((n,r)=>n+r.level,0),selected=choices.filter(r=>spells.includes(r.id)),sum=selected.reduce((n,r)=>n+r.level,0),insufficient=possible<need;
 if(insufficient&&(completeBook!==true||catalog?.edition!=="2014"))throw Error("Per scendere a 0 PF deve essere effettivamente completo il libro registrato e insufficiente a coprire il tiro.");
 if(!insufficient&&sum<need)throw Error("I livelli totali degli incantesimi persi devono raggiungere almeno "+need+".");
 const state=scribesState(a),lost=insufficient?[]:selected.map(r=>({name:r.name,level:r.level,remaining:wait}));
 return {zero:insufficient,patch:{...consumeTurnAction(a,"reaction"),scribi_gioco:{...state,mind:null,communionUsed:true,lost:[...state.lost,...lost],lastCommunion:{prevented:damage,need,wait,zero:insufficient,lost}}}};
}
