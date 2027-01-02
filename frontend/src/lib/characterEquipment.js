import {endBladesong} from "./bladesinger";
import {isSealedMystery} from "./rewardLinks";
// The visual loadout is a view of existing cards and inventory, not an automatic rule engine.
export const equipmentSlots=[
 {id:"armor",label:"Armatura",types:["armor","item"]},
 {id:"main",label:"Mano principale",types:["weapon","armor","item"]},
 {id:"off",label:"Mano secondaria",types:["weapon","armor","item"]},
 {id:"worn",label:"Oggetto indossato",types:["item","armor"]},
 {id:"ready1",label:"Oggetto pronto I",types:["item","weapon","armor"]},
 {id:"ready2",label:"Oggetto pronto II",types:["item","weapon","armor"]},
];
const types=["weapon","armor","item"];
const safeText=(v,max)=>typeof v==="string"&&v.trim().length>0&&v.length<=max;
const norm=v=>typeof v==="string"?v.trim().normalize("NFC").toLocaleLowerCase("it"):"";
// Armor of Shadows is an explicitly self-only Mage Armor effect. It ends
// when body armor is donned; holding a shield or another item is not armor.
export const isInvocationMageArmor=row=>row?.kind==="spell"&&norm(row.name)==="armatura magica"&&row.invocation_grant==="armor";
function removeInvocationMageArmor(attrs){const rows=attrs.effetti_attivi;if(!Array.isArray(rows)||!rows.some(isInvocationMageArmor))return {};return {effetti_attivi:rows.filter(r=>!isInvocationMageArmor(r))};}
export function isEquipmentCard(card){
 return Boolean(card&&types.includes(card.type)&&!isSealedMystery(card)&&safeText(card.id,160)&&safeText(card.name,300));
}
export function equipmentState(attributes={}){
 const rows=attributes.equipaggiamento_attivo;
 if(rows===null||rows===undefined)return {};
 if(typeof rows!=="object"||Array.isArray(rows))throw Error("Equipaggiamento visuale salvato non riconosciuto: nessun dato verrà sovrascritto.");
 const ids=new Set();
 for(const [id,entry] of Object.entries(rows)){
  const slot=equipmentSlots.find(s=>s.id===id);
  if(!slot||!entry||!safeText(entry.card_id,160)||!safeText(entry.name,300)||!slot.types.includes(entry.type)||ids.has(entry.card_id))
   throw Error("Equipaggiamento visuale salvato non riconosciuto: nessun dato verrà sovrascritto.");
  ids.add(entry.card_id);
 }
 return rows;
}
export function equipmentInventory(attributes={}){
 const value=attributes.equipaggiamento;
 if(Array.isArray(value))return value;
 if(typeof value==="string")return value.split(/[\n,]/).map(s=>s.trim()).filter(Boolean);
 return [];
}
export function inEquipmentInventory(attributes,card){
 const refs=Array.isArray(card?.reference_ids)?card.reference_ids:[];
 const name=norm(card?.name);
 return equipmentInventory(attributes).some(entry=>{
  if(!entry)return false;
  if(typeof entry==="string")return Boolean(name&&norm(entry)===name);
  if(typeof entry!=="object")return false;
  return Boolean(entry.card_id===card.id||entry.reference_id&&refs.includes(entry.reference_id)||name&&norm(entry.nome||entry.name)===name);
 });
}
export function canFitEquipment(slotId,card){
 return isEquipmentCard(card)&&Boolean(equipmentSlots.find(s=>s.id===slotId)?.types.includes(card.type));
}
export function assignedEquipmentSlot(attributes,cardId){
 return Object.entries(equipmentState(attributes)).find(([,entry])=>entry.card_id===cardId)?.[0]||null;
}
export function equipCard(attributes,slotId,card,{addToInventory=false,move=false}={}){
 const current=equipmentState(attributes);
 if(!canFitEquipment(slotId,card))throw Error("Questa carta non è adatta allo spazio selezionato.");
 const previous=assignedEquipmentSlot(attributes,card.id);
 if(previous===slotId)return {};
 const bound=attributes.arma_patto_legata_gioco?.card?.card_id;if(bound&&(card.id===bound||current[slotId]?.card_id===bound))throw Error("Gestisci l’arma magica vincolata dal pannello Patto della Lama.");
 if(previous&&!move)throw Error("Conferma lo spostamento della carta dallo spazio precedente.");
 const patch={};
 if(!inEquipmentInventory(attributes,card)){
  if(!addToInventory)throw Error("Conferma l’aggiunta dell’oggetto all’equipaggiamento della scheda.");
  const inventory=attributes.equipaggiamento;
  // Do not alter the type or existing contents of an older inventory.
  if(Array.isArray(inventory))patch.equipaggiamento=[...inventory,card.name];
  else if(typeof inventory==="string")patch.equipaggiamento=inventory.trim()?inventory+"\n"+card.name:card.name;
  else if(inventory===undefined||inventory===null)patch.equipaggiamento=[card.name];
  else throw Error("Formato dell’inventario non riconosciuto: modifica la scheda prima di aggiungere oggetti.");
 }
 const next={...current};
 if(previous)delete next[previous];
 next[slotId]={card_id:card.id,name:card.name,type:card.type};
 patch.equipaggiamento_attivo=next;
 if(slotId==="armor")Object.assign(patch,removeInvocationMageArmor(attributes));
 // Donning or switching armor during a one-minute song cannot preserve it;
 // equipping a shield in a hand immediately ends it.
 if(slotId==="armor"&&attributes.armaiolo_gioco?.fieldActive&&attributes.armaiolo_gioco.armor?.id!==card.id)Object.assign(patch,{pf_temporanei:"0",armaiolo_gioco:{...attributes.armaiolo_gioco,fieldActive:false}});
 if(attributes.privilegi_classe_gioco?.active?.bladesong&&card.type==="armor"&&["armor","main","off"].includes(slotId))Object.assign(patch,endBladesong(attributes));
 return patch;
}
export function unequipCard(attributes,slotId){
 const current=equipmentState(attributes);
 if(!equipmentSlots.some(s=>s.id===slotId))throw Error("Spazio equipaggiamento non valido.");
 if(!current[slotId])return {};
 if(current[slotId].card_id===attributes.arma_patto_legata_gioco?.card?.card_id)throw Error("Congeda o lascia l’arma magica dal pannello Patto della Lama.");
 const next={...current};
 delete next[slotId];
 return {equipaggiamento_attivo:next,...(slotId==="armor"?removeInvocationMageArmor(attributes):{}),...(slotId==="armor"&&attributes.armaiolo_gioco?.fieldActive&&attributes.armaiolo_gioco.armor?.id===current.armor?.card_id?{pf_temporanei:"0",armaiolo_gioco:{...attributes.armaiolo_gioco,fieldActive:false}}:{})};
}
