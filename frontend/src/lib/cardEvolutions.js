import {isSealedMystery} from "./rewardLinks";
export const EVOLUTION_KEY="_tomeforge_evolutions";
export const MAX_EVOLUTIONS=20;
const idOk=v=>typeof v==="string"&&/^[A-Za-z0-9_-]{1,160}$/.test(v);
const textOk=(v,max,required=true)=>typeof v==="string"&&v.length<=max&&(!required||Boolean(v.trim()));
const timestamp=v=>Number.isSafeInteger(v)&&v>=0;
const MAX_MANUAL_POWER=2400;
const validSources=sources=>Array.isArray(sources)&&sources.length>0&&sources.length<=50&&sources.every(s=>s&&textOk(s.filename,300)&&Number.isSafeInteger(s.page)&&s.page>0&&(s.page_end===undefined||(Number.isSafeInteger(s.page_end)&&s.page_end>=s.page)));
const validManual=m=>m&&idOk(m.referenceId)&&textOk(m.name,300)&&/^[a-f0-9]{64}$/.test(m.revision)&&validSources(m.sources)&&Number.isInteger(m.fromIndex)&&m.fromIndex>=0&&m.fromIndex<3&&m.index===m.fromIndex+1&&textOk(m.fromStage,50);
export const dynamicEvolutionKinds={ac_bonus:"Bonus CA",weapon_bonus:"Bonus attacco e danni",for_min:"Forza minima",cos_min:"Costituzione minima"};
export const validDynamicEvolution=e=>Boolean(e&&Object.hasOwn(dynamicEvolutionKinds,e.kind)&&Number.isInteger(e.value)&&(e.kind.endsWith("_min")?e.value>=1&&e.value<=30:e.value>=0&&e.value<=5));
export const dynamicEvolutionLabel=e=>validDynamicEvolution(e)?dynamicEvolutionKinds[e.kind]+": "+(e.kind.endsWith("_bonus")?"+":"")+e.value:"";
const validEntry=e=>e&&idOk(e.id)&&textOk(e.stage,50)&&textOk(e.event,300,false)&&timestamp(e.at)&&(
 e.mode==="official"?validManual(e.manual)&&textOk(e.power,MAX_MANUAL_POWER)&&e.dynamicEffect===undefined:
 (e.mode===undefined||e.mode==="custom")&&!e.manual&&textOk(e.power,180)&&(e.dynamicEffect===undefined||validDynamicEvolution(e.dynamicEffect))
);
export const evolutionModeLabel=entry=>entry?.mode==="official"?"Da manuale":"Personalizzata (Homebrew)";
export const manualSourceLabel=source=>(source?.sources||[]).map(r=>r.filename+(r.page_end>r.page?" · pp. "+r.page+"–"+r.page_end:" · p. "+r.page)).join("; ");
export const linkedEvolutionReferences=card=>[...new Set((Array.isArray(card?.reference_ids)?card.reference_ids:[]).filter(idOk))].slice(0,20);
export function validOfficialProgression(card,p){
 return Boolean(p&&linkedEvolutionReferences(card).includes(p.referenceId)&&textOk(p.name,300)&&/^[a-f0-9]{64}$/.test(p.revision)&&validSources(p.sources)&&Array.isArray(p.stages)&&[3,4].includes(p.stages.length)&&p.stages.every(s=>s&&textOk(s.stage,50)&&textOk(s.power,MAX_MANUAL_POWER))&&new Set(p.stages.map(s=>s.stage)).size===p.stages.length);
}
export function officialCurrentIndex(card,p){
 const latest=[...evolutionHistory(card,true)].reverse().find(e=>e.mode==="official");
 if(!latest)return null;
 if(!validOfficialProgression(card,p)||latest.manual.referenceId!==p.referenceId||p.stages[latest.manual.index]?.stage!==latest.stage||p.stages[latest.manual.index]?.power!==latest.power)throw Error("La fonte o la fase salvata non corrisponde più al manuale. Verifica prima di avanzare.");
 return latest.manual.index;
}
export function officialProposalFields(card,p,fromIndex){
 if(!validOfficialProgression(card,p))throw Error("Non è disponibile una progressione verificata per questa carta.");
 const current=officialCurrentIndex(card,p);
 if(current!==null&&current!==fromIndex)throw Error("Puoi avanzare soltanto dalla fase ufficiale attuale.");
 if(!Number.isInteger(fromIndex)||fromIndex<0||!p.stages[fromIndex+1])throw Error("Non esiste una fase successiva.");
 const next=p.stages[fromIndex+1];
 return {mode:"official",stage:next.stage,power:next.power,manual:{referenceId:p.referenceId,name:p.name,revision:p.revision,sources:p.sources,fromIndex,index:fromIndex+1,fromStage:p.stages[fromIndex].stage}};
}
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
 const rows=[...evolutionHistory(card)].reverse();
 const official=rows.find(e=>e.mode==="official");
 // Earlier official stages are history, not separately stackable bonuses.
 const custom=rows.filter(e=>e.mode!=="official").map(e=>"Personalizzata · "+e.stage+": "+e.power+(e.dynamicEffect?" · "+dynamicEvolutionLabel(e.dynamicEffect):""));
 return [...(official?["Fase ufficiale: "+official.stage,official.power]:[]),...custom];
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
export function evolutionPatch(card,proposal,progression){
 if(!evolvableCard(card)||card.id!==proposal.cardId)throw Error("La carta non è disponibile o non può essere evoluta.");
 if(!validProposal(proposal))throw Error("Evoluzione non valida.");
 const history=evolutionHistory(card,true);
 if(history.some(e=>e.id===proposal.id))return null;
 if(history.length>=MAX_EVOLUTIONS)throw Error("Questa carta ha raggiunto il limite di evoluzioni.");
 if(!Number.isSafeInteger(card.version)||card.version<0)throw Error("Versione della carta non disponibile.");
 let fields={mode:"custom",stage:proposal.stage,power:proposal.power,...(proposal.dynamicEffect?{dynamicEffect:proposal.dynamicEffect}:{})};
 if(proposal.mode==="official"){
  fields=officialProposalFields(card,progression,proposal.manual.fromIndex);
  if(fields.stage!==proposal.stage||fields.power!==proposal.power||JSON.stringify(fields.manual)!==JSON.stringify(proposal.manual))throw Error("La fonte della proposta non coincide più con il manuale. Chiedi al Master di inviarla di nuovo.");
 }
 const entry={id:proposal.id,...fields,event:proposal.event,at:proposal.at};
 return {version:card.version,attributes:{...card.attributes,[EVOLUTION_KEY]:[...history,entry]}};
}
