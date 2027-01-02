// PHB 2014 / SRD 5.1: Death Ward. Track the actual recipient and duration,
// not an inference from the caster's spell list or a legacy named effect.
import {normalizeRuleName as norm} from "./transformationState";
import {verifiedSpellMechanics} from "./verifiedSpellMechanics";
const NAME="interdizione alla morte",MAX=4800;
const self="self";
const nameOk=v=>typeof v==="string"&&v.trim()===v&&v.length>0&&v.length<=80&&norm(v)!==self;
export function deathWardProfile(card,catalog){
 const checked=verifiedSpellMechanics(card,catalog);
 return norm(card?.name)===NAME&&Number(checked?.attributes?.livello)===4&&checked?.attributes?.death_ward_verified===true;
}
export function validWardProvenance(row){
 const p=row?.death_ward;
 return row?.kind==="spell"&&norm(row.name)===NAME&&row.concentration===false&&row.mode==="rounds"&&Number.isInteger(row.remaining_rounds)&&row.remaining_rounds>0&&row.remaining_rounds<=9600&&p?.version===1&&typeof p.self==="boolean"&&Array.isArray(p.others)&&p.others.length<=2&&p.others.every(nameOk)&&new Set(p.others.map(norm)).size===p.others.length&&(p.self||p.others.length>0)&&p.others.length+Number(p.self)<=2;
}
export function wardCastProvenance(card,catalog,options,rules){
 if(!deathWardProfile(card,catalog))return null;
 const count=options.metamagic==="twinned"?2:1;
 if(rules.concentration||rules.mode!=="rounds"||rules.rounds!==(options.metamagic==="extended"?9600:MAX))throw Error("Durata di Interdizione alla morte non verificata.");
 const target=options.wardTarget;
 const other=String(options.wardOther??"").trim(),second=String(options.wardSecond??"").trim();
 if(!["self","other"].includes(target)||target==="other"&&!nameOk(other))throw Error("Registra il bersaglio effettivo di Interdizione alla morte.");
 const others=target==="other"?[other]:[];
 if(count===2){
  if(second===self&&target==="other")return {version:1,self:true,others};
  if(!nameOk(second)||others.some(n=>norm(n)===norm(second)))throw Error("Registra un secondo bersaglio distinto dell’incantesimo Raddoppiato.");
  others.push(second);
 }
 return {version:1,self:target==="self",others};
}
export function selfWard(a){
 const rows=a.effetti_attivi;
 if(!Array.isArray(rows))return null;
 // Equal overlapping spell effects do not combine. The latest live ward
 // applies to this event; any independently tracked older ward is untouched.
 return [...rows].reverse().find(r=>validWardProvenance(r)&&r.death_ward.self)??null;
}
export function consumeSelfWard(a){
 const row=selfWard(a);if(!row)throw Error("Nessuna Interdizione alla morte verificata attiva su di te.");
 return {effetti_attivi:a.effetti_attivi.flatMap(r=>r.id!==row.id?[r]:r.death_ward.others.length?[{...r,death_ward:{...r.death_ward,self:false}}]:[])};
}
export function negateInstantDeath(a){
 if(a.tiri_salvezza_morte?.status==="dead")throw Error("L’evento è già stato registrato: non è una risurrezione.");
 return consumeSelfWard(a);
}
export function receiveDeathWard(a,catalog,{id,rounds,caster,extended=false}={}){
 const candidates=[...(catalog?.baseSpells??[]),...(catalog?.subclassSpells??[])];
 if(!candidates.some(c=>deathWardProfile(c,catalog)))throw Error("Fonte 2014 dell’incantesimo non disponibile.");
 const duration=Number(rounds),label=String(caster??"").trim();
 if(!nameOk(label)||!Number.isInteger(duration)||duration<1||duration>(extended?9600:MAX)||typeof id!=="string"||!id)throw Error("Indica incantatore e round effettivamente rimanenti.");
 const rows=a.effetti_attivi??[];
 if(!Array.isArray(rows)||rows.length>=50||rows.some(r=>r?.id===id))throw Error("Registro effetti non disponibile.");
 if(a.tiri_salvezza_morte?.status==="dead")throw Error("Non è possibile proteggere un personaggio già morto.");
 return {effetti_attivi:[...rows,{id,kind:"spell",name:"Interdizione alla morte",concentration:false,mode:"rounds",remaining_rounds:duration,duration_label:extended?"16 ore · durata estesa":"8 ore",note:"Ricevuto da "+label,death_ward:{version:1,self:true,others:[]}}]};
}
export function elapseWards(rows,rounds){
 if(!Array.isArray(rows))return null;
 return rows.flatMap(r=>!validWardProvenance(r)?[r]:r.remaining_rounds<=rounds?[]:[{...r,remaining_rounds:r.remaining_rounds-rounds}]);
}
