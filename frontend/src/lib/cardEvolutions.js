import {isSealedMystery} from "./rewardLinks";
export const EVOLUTION_KEY="_tomeforge_evolutions";
export const MAX_EVOLUTIONS=20;
const idOk=v=>typeof v==="string"&&/^[A-Za-z0-9_-]{1,160}$/.test(v);
const textOk=(v,max,required=true)=>typeof v==="string"&&v.length<=max&&(!required||Boolean(v.trim()));
const timestamp=v=>Number.isSafeInteger(v)&&v>=0;
const validEntry=e=>e&&idOk(e.id)&&textOk(e.stage,50)&&textOk(e.power,180)&&textOk(e.event,300,false)&&timestamp(e.at);
export const evolvableCard=card=>Boolean(card&&["item","weapon","armor"].includes(card.type)&&idOk(card.id)&&textOk(card.name,300)&&!isSealedMystery(card));
export function evolutionHistory(card,strict=false){
 const history=card?.attributes?.[EVOLUTION_KEY];
 if(history===undefined)return [];
 if(!Array.isArray(history)||history.length>MAX_EVOLUTIONS||!history.every(validEntry)||new Set(history.map(e=>e.id)).size!==history.length){
  if(strict)throw Error("La cronologia evolutiva non è leggibile. Nessun dato è stato sovrascritto.");
  return [];
 }
 return history;
}
export function evolutionUnits(card){
 if(!evolvableCard(card))return [];
 return [...evolutionHistory(card)].reverse().map(e=>e.stage+": "+e.power);
}
const key=owner=>"tomeforge:card-evolutions:v1:"+encodeURIComponent(owner);
const signal="tomeforge:card-evolutions";
const validProposal=p=>p&&validEntry(p)&&idOk(p.cardId)&&idOk(p.characterId)&&textOk(p.cardName,300)&&textOk(p.characterName,300)&&["pending","applied"].includes(p.state);
export function readEvolutionProposals(owner,storage=localStorage){
 if(!owner)return [];
 let rows;
 try{rows=JSON.parse(storage.getItem(key(owner))||"[]");}catch{throw Error("Registro locale delle evoluzioni non leggibile.");}
 if(!Array.isArray(rows)||!rows.every(validProposal)||new Set(rows.map(r=>r.id)).size!==rows.length)throw Error("Registro locale delle evoluzioni non leggibile.");
 return rows;
}
function write(owner,rows,storage){
 if(!owner||!rows.every(validProposal))throw Error("Evoluzione non valida.");
 storage.setItem(key(owner),JSON.stringify(rows));window.dispatchEvent(new Event(signal));return rows;
}
export function proposeEvolution(owner,proposal,storage=localStorage){
 const rows=readEvolutionProposals(owner,storage);
 if(rows.some(r=>r.id===proposal.id))return rows;
 if(rows.some(r=>r.cardId===proposal.cardId&&r.state==="pending"))throw Error("C’è già un’evoluzione da accettare per questa carta.");
 return write(owner,[proposal,...rows],storage);
}
export function markEvolutionApplied(owner,id,storage=localStorage){
 const rows=readEvolutionProposals(owner,storage);
 return write(owner,rows.map(r=>r.id===id?{...r,state:"applied"}:r),storage);
}
export function cancelEvolutionProposal(owner,id,storage=localStorage){
 const rows=readEvolutionProposals(owner,storage);
 return write(owner,rows.filter(r=>r.id!==id||r.state!=="pending"),storage);
}
export function subscribeEvolutions(owner,callback){
 const refresh=e=>{if(e.type===signal||e.key===key(owner)||e.key===null)callback();};
 window.addEventListener(signal,refresh);window.addEventListener("storage",refresh);
 return ()=>{window.removeEventListener(signal,refresh);window.removeEventListener("storage",refresh);};
}
// Read the saved, owned card just before building a versioned update. A replay
// with the same proposal ID never appends the power twice. The caller uses the
// existing authenticated/versioned PUT, without changing any other fields.
export function evolutionPatch(card,proposal){
 if(!evolvableCard(card)||card.id!==proposal.cardId)throw Error("La carta non è disponibile o non può essere evoluta.");
 if(!validProposal(proposal))throw Error("Evoluzione non valida.");
 const history=evolutionHistory(card,true);
 if(history.some(e=>e.id===proposal.id))return null;
 if(history.length>=MAX_EVOLUTIONS)throw Error("Questa carta ha raggiunto il limite di evoluzioni.");
 if(!Number.isSafeInteger(card.version)||card.version<0)throw Error("Versione della carta non disponibile.");
 const entry={id:proposal.id,stage:proposal.stage,power:proposal.power,event:proposal.event,at:proposal.at};
 return {version:card.version,attributes:{...card.attributes,[EVOLUTION_KEY]:[...history,entry]}};
}
