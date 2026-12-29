import { gameNumber } from "./characterPlay.js";
import {STARRY_ID,isIncapacitating,readStarryState} from "./transformationState";

// All changes are patches to the existing, versioned session draft.
// No independent writes, timers or automatic interpretation of spell rules.
export function spellLevel(value){
 const raw=String(value??"").trim().toLowerCase();
 if(raw==="trucchetto"||raw==="0")return 0;
 const match=raw.match(/^([1-9])(?:\s*°)?(?:\s*livello)?$/);
 return match?Number(match[1]):null;
}
export function availableSpellSlots(attrs,level){
 if(!Number.isInteger(level)||level<1||level>9)return [];
 return (Array.isArray(attrs.slot_incantesimi)?attrs.slot_incantesimi:[]).flatMap((row,index)=>{
  if(!row||typeof row!=="object")return [];
  const slotLevel=spellLevel(row.livello),total=gameNumber(row.totale,99);
  const used=row.usati===undefined||row.usati===""?0:gameNumber(row.usati,99);
  return slotLevel!==null&&slotLevel>=level&&total>0&&used!==null&&used<total
    ?[{index,level:slotLevel,total,used}]:[];
 }).sort((a,b)=>a.level-b.level||a.index-b.index);
}
const normalize=name=>String(name??"").trim().normalize("NFC").toLocaleLowerCase("it");
export function knownSpell(attrs,card){
 const known=Array.isArray(attrs.incantesimi)?attrs.incantesimi:[];
 const name=normalize(card?.name);
 const refs=Array.isArray(card?.reference_ids)?card.reference_ids:[];
 return known.some(k=>k&&(typeof k==="object"&&k.reference_id&&refs.includes(k.reference_id)
   ||name&&normalize(typeof k==="string"?k:k.nome||k.name)===name));
}
const validText=(v,max)=>typeof v==="string"&&v.length<=max;
export function activeEffects(attrs={}){
 const rows=attrs.effetti_attivi;
 if(rows===undefined||rows===null)return [];
 if(!Array.isArray(rows)||rows.length>50)throw Error("Effetti salvati non riconosciuti: non saranno modificati.");
 const ids=new Set();
 let concentrations=0;
 for(const row of rows){
  if(!row||!validText(row.id,160)||!row.id||ids.has(row.id)||!["spell","condition"].includes(row.kind)
   ||!validText(row.name,160)||!row.name.trim()||typeof row.concentration!=="boolean"
   ||!validText(row.note,300)||!validText(row.duration_label,160)
   ||(row.source_card_id!==undefined&&!validText(row.source_card_id,160))
   ||!["manual","rounds"].includes(row.mode)
   ||(row.mode==="manual"?row.remaining_rounds!==null:(!Number.isInteger(row.remaining_rounds)||row.remaining_rounds<1||row.remaining_rounds>999))
   ||(row.kind==="condition"&&row.concentration))throw Error("Effetti salvati non riconosciuti: non saranno modificati.");
  ids.add(row.id);
  if(row.concentration&&++concentrations>1)throw Error("Più concentrazioni salvate: controlla gli effetti.");
 }
 return rows;
}
// The display joins the timelines; the stored legacy list remains unchanged.
export function sessionEffects(attrs){
 const rows=activeEffects(attrs),starry=readStarryState(attrs);
 return starry?[...rows,starry]:rows;
}
function makeEffect({id,kind,name,source_card_id,concentration=false,mode,rounds,note="",duration_label=""}){
 if(mode==="rounds"&&!gameNumber(rounds,999))throw Error("Inserisci da 1 a 999 round.");
 const row={id,kind,name:String(name??"").trim(),concentration,mode,remaining_rounds:mode==="rounds"?gameNumber(rounds,999):null,note:String(note).trim(),duration_label:String(duration_label).slice(0,160)};
 if(source_card_id!==undefined)row.source_card_id=source_card_id;
 activeEffects({effetti_attivi:[row]});
 return row;
}
function appendEffect(rows,row){
 if(rows.some(r=>r.id===row.id))throw Error("Effetto già aggiunto");
 if(rows.length>=50)throw Error("Massimo 50 effetti attivi");
 return [...rows,row];
}
export function spellDefaults(card){
 const a=card?.attributes||{};
 const duration=typeof a.durata==="string"?a.durata.trim():"";
 const concentration=a.concentrazione===true||/^(s[iì]|true|yes|concentrazione)$/i.test(String(a.concentrazione??"").trim())||/^concentrazione\b/i.test(duration);
 const instant=!concentration&&/^istantane[ao]$/i.test(duration);
 return {duration,concentration,mode:instant?"instant":"manual"};
}
export function activateSpell(attrs,card,options){
 const level=spellLevel(card?.attributes?.livello);
 if(card?.type!=="spell"||!card.id||!card.name||level===null)throw Error("Completa il livello della carta incantesimo prima di lanciarla.");
 if(!knownSpell(attrs,card)&&options.confirmKnown!==true)throw Error("Conferma che il personaggio possa lanciare questo incantesimo.");
 if(!["instant","manual","rounds"].includes(options.mode))throw Error("Scegli come gestire la durata.");
 const rows=activeEffects(attrs);
 const concentration=options.concentration===true;
 if(concentration&&options.mode==="instant")throw Error("Un effetto in concentrazione deve restare attivo.");
 const patch={};
 if(level>0){
  if(options.slot==="free"){
   if(options.confirmFree!==true)throw Error("Conferma che le regole consentano il lancio senza slot.");
  }else{
   const index=gameNumber(options.slot);
   const slot=availableSpellSlots(attrs,level).find(s=>s.index===index);
   if(!slot)throw Error("Scegli uno slot disponibile di livello sufficiente.");
   patch.slot_incantesimi=attrs.slot_incantesimi.map((r,i)=>i===slot.index?{...r,usati:slot.used+1}:r);
  }
 }
 if(options.mode!=="instant"){
  const old=rows.find(r=>r.concentration);
  if(concentration&&old&&options.replaceConcentration!==true)throw Error("Conferma la fine della concentrazione precedente.");
  const row=makeEffect({id:options.id,kind:"spell",name:card.name,source_card_id:card.id,concentration,mode:options.mode,rounds:options.rounds,note:options.note,duration_label:spellDefaults(card).duration});
  patch.effetti_attivi=appendEffect(concentration?rows.filter(r=>!r.concentration):rows,row);
 }
 return patch;
}
export function addCondition(attrs,options){
 const rows=activeEffects(attrs);
 const row=makeEffect({...options,kind:"condition",concentration:false});
 if(rows.some(r=>r.kind==="condition"&&normalize(r.name)===normalize(row.name)))throw Error("Questa condizione è già attiva.");
 // Incapacitation ends Starry Form without refunding the consumed use.
 const patch={effetti_attivi:appendEffect(rows,row)};
 if(isIncapacitating(row.name)&&readStarryState(attrs))patch.trasformazione_attiva=null;
 return patch;
}
export function endEffect(attrs,id){
 if(id===STARRY_ID&&readStarryState(attrs))return {trasformazione_attiva:null};
 return {effetti_attivi:activeEffects(attrs).filter(r=>r.id!==id)};
}
export function nextRound(attrs){
 const patch={effetti_attivi:activeEffects(attrs).flatMap(r=>r.mode==="manual"?[r]:r.remaining_rounds===1?[]:[{...r,remaining_rounds:r.remaining_rounds-1}])};
 const starry=readStarryState(attrs);
 if(starry)patch.trasformazione_attiva=starry.remaining_rounds===1?null:{...starry,remaining_rounds:starry.remaining_rounds-1};
 return patch;
}

