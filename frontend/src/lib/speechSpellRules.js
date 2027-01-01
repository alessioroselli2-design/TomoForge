import {gameRuleset} from "./turnActions";
import {reviewedSpellCandidates,verifiedSpellMechanics} from "./verifiedSpellMechanics";
import {normalizeRuleName as norm} from "./transformationState";
// 2014 PHB: Speak with Animals and Speak with Dead. Dialogue is supplied by
// the table; the app tracks eligibility, five questions, and the 10-day limit.
const names={beast:["parlare con gli animali","parlare con animali","speak with animals"],dead:["parlare con i morti","parlare con morti","speak with dead"]};
const text=(v,max=100)=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=max;
const days10=144000;
const spellLevel=r=>Number(String(r?.attributes?.livello??"").match(/^([1-9])(?:\s*°)?(?:\s*livello)?$/i)?.[1]);
export function speechSpellKind(a,card,options={}){
 if(gameRuleset(a,options.sourceRefs)!=="2014"||!reviewedSpellCandidates(card,options.catalog).length)return null;
 const mechanics=verifiedSpellMechanics(card,options.catalog),kind=Object.keys(names).find(k=>names[k].includes(norm(mechanics?.name??card?.name)));
 return kind&&spellLevel(mechanics)===(kind==="dead"?3:1)?kind:null;
}
export function deadSpeechHistory(a={}){
 const s=a.parlare_morti_gioco;if(s==null)return [];
 if(s.version!==1||!Array.isArray(s.rows)||s.rows.length>200||new Set(s.rows.map(r=>norm(r?.name))).size!==s.rows.length||s.rows.some(r=>!r||!text(r.name)||!Number.isInteger(r.remaining)||r.remaining<1||r.remaining>days10))throw Error("Registro Parlare con i Morti non riconosciuto.");
 return s.rows;
}
export function deadSpeechPlan(a,card,options={}){
 if(speechSpellKind(a,card,options)!=="dead")return null;
 const r=options.deadSpeech,dist=Number(r?.distance);
 if(!r||!text(r.name)||String(r.distance??"").trim()===""||!Number.isFinite(dist)||dist<0||dist>3||r.hasMouth!==true||r.undead!==false||r.recentOther!==false)throw Error("Parlare con i Morti: cadavere reale entro 3 m, con bocca, non non morto, nessun lancio nei dieci giorni precedenti.");
 if(deadSpeechHistory(a).some(x=>norm(x.name)===norm(r.name)))throw Error("Questo cadavere è già stato bersaglio nei dieci giorni precedenti.");
 return {kind:"dead",target:r.name.trim(),questions:[]};
}
export function speechCastProvenance(a,card,rules,options={}){
 const kind=speechSpellKind(a,card,options);if(!kind)return null;
 if(rules.mode!=="rounds"||rules.rounds!==100||rules.concentration)throw Error("Durata verificata di Parlare con Animali/Morti: 10 minuti senza concentrazione.");
 return kind==="dead"?deadSpeechPlan(a,card,options):{kind:"beast",questions:[]};
}
export function validSpeechEffect(row){
 const p=row?.speech_dialogue;if(!p||row.kind!=="spell"||!names[p.kind]?.includes(norm(row.name))||row.mode!=="rounds"||row.concentration||row.remaining_rounds<1||row.remaining_rounds>100||!Array.isArray(p.questions)||p.questions.length>(p.kind==="dead"?5:50))return false;
 if(p.kind==="dead"&&!text(p.target)||p.kind==="beast"&&p.target!==undefined)return false;
 return p.questions.every(q=>q&&text(q.question,300)&&typeof q.answer==="string"&&q.answer.length<=300&&(p.kind==="dead"?q.target===undefined:text(q.target)));
}
export function recordDeadSpeechCast(a,provenance){
 if(provenance?.kind!=="dead")return {};
 const rows=deadSpeechHistory(a);if(rows.some(r=>norm(r.name)===norm(provenance.target))||rows.length>=200)throw Error("Cadavere già interrogato o registro pieno.");
 return {parlare_morti_gioco:{version:1,rows:[...rows,{name:provenance.target,remaining:days10}]}};
}
export function elapseDeadSpeech(a,rounds){
 if(a.parlare_morti_gioco==null)return {};
 if(!Number.isInteger(rounds)||rounds<0)throw Error("Tempo non valido.");
 return {parlare_morti_gioco:{version:1,rows:deadSpeechHistory(a).filter(r=>r.remaining>rounds).map(r=>({...r,remaining:r.remaining-rounds}))}};
}
export function restSpeechEffects(rows,rounds){
 if(!Array.isArray(rows)||!rows.some(r=>r.speech_dialogue))return null;
 if(rows.some(r=>r.speech_dialogue!==undefined&&!validSpeechEffect(r)))throw Error("Registro dialogo degli incantesimi non riconosciuto.");
 return rows.flatMap(r=>r.speech_dialogue?(r.remaining_rounds>rounds?[{...r,remaining_rounds:r.remaining_rounds-rounds}]:[]):[r]);
}
export function recordSpeechQuestion(a,id,{target,beast,question,answer=""}={}){
 const rows=a.effetti_attivi??[],row=rows.find(r=>r.id===id);
 if(!validSpeechEffect(row)||!text(question,300)||typeof answer!=="string"||answer.length>300)throw Error("Registra una domanda effettiva durante l’effetto ancora attivo.");
 const p=row.speech_dialogue;
 if(p.questions.length>=(p.kind==="dead"?5:50))throw Error("Limite delle domande raggiunto.");
 if(p.kind==="beast"&&(!text(target)||beast!==true))throw Error("Indica la bestia effettiva con cui stai comunicando.");
 const q={question:question.trim(),answer:answer.trim(),...(p.kind==="beast"?{target:target.trim()}:{})};
 return {effetti_attivi:rows.map(r=>r===row?{...r,speech_dialogue:{...p,questions:[...p.questions,q]}}:r)};
}

export const isBeastSpeechEffect=row=>row?.kind==="spell"&&names.beast.includes(norm(row.name));
