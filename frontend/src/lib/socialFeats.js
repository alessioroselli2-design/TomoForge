// Reviewed owner PHB 2014 pp. 165–166, 170. Independent character facts,
// no fabricated story information or opponent rolls.
import {hasAdvanceFeat} from './abilityAdvance';
import {gameRuleset,turnState} from './turnActions';
import {rageBeyondDeathActive,classIncapacitated} from './classFeatures';
import {samuraiConscious} from './samuraiDeath';
import {trainingGroups} from './proficiencyRules';
import {normalizeRuleName as norm} from './transformationState';
const knows=(a,k,refs=[])=>gameRuleset(a,refs)==='2014'&&hasAdvanceFeat(a,k);
export const actorKnown=(a,refs=[])=>knows(a,'actor',refs);
export const observantKnown=(a,refs=[])=>knows(a,'observant',refs);
export const keenKnown=(a,refs=[])=>knows(a,'keen',refs);
export const alertKnown=(a,refs=[])=>knows(a,'alert',refs);
const text=v=>typeof v==='string'&&v.trim().length>0&&v.trim().length<=100;
const integer=(v,min,max)=>/^-?\d+$/.test(String(v??''))&&Number(v)>=min&&Number(v)<=max?Number(v):null;
export function alertSurpriseImmune(a,refs=[]){
 if(!alertKnown(a,refs))return false;
 const unconscious=(a.effetti_attivi??[]).some(r=>r.kind==='condition'&&['privo di sensi','priva di sensi','incosciente','unconscious'].includes(norm(r.name)));
 return !unconscious&&(String(a.pf_attuali)!=='0'||rageBeyondDeathActive(a,refs)||samuraiConscious(a,refs))&&a.tiri_salvezza_morte?.status!=='dead';
}
export const alertUnseenAdvantage=(a,kind,refs=[])=>alertKnown(a,refs)&&['unseen-hit','melee-hit-unseen','ranged-weapon-hit-unseen'].includes(kind);
export function actorState(a){
 const s=a.attore_gioco;if(s==null)return {version:1,voices:[],last:null};
 if(s.version!==1||!Array.isArray(s.voices)||s.voices.length>100||s.voices.some(r=>!text(r.name)||!['person','creature'].includes(r.kind))||new Set(s.voices.map(r=>norm(r.name))).size!==s.voices.length)throw Error('Registro Attore non valido.');
 return s;
}
export function actorHear(a,{name,kind,seconds}={},refs=[]){
 const s=actorState(a);
 if(!actorKnown(a,refs)||classIncapacitated(a)||!text(name)||!['person','creature'].includes(kind)||integer(seconds,60,86400)===null||s.voices.length>=100||s.voices.some(r=>norm(r.name)===norm(name)))throw Error('Registra una persona o creatura effettivamente ascoltata per almeno un minuto, senza duplicati.');
 return {attore_gioco:{...s,voices:[...s.voices,{name:name.trim(),kind}]}};
}
export function actorAdvantage(a,{kind,skill,actorImpersonation=false,actorMimic=null}={},refs=[]){
 if(!actorKnown(a,refs)||kind!=='skill'||!['inganno','intrattenere'].includes(norm(skill)))return false;
 if(actorImpersonation===true)return true;
 return Boolean(actorMimic&&actorState(a).voices.some(r=>norm(r.name)===norm(actorMimic.voice)&&r.kind==='person'));
}
export function actorMimicResult(a,{kind,skill,mimic,total}={},refs=[]){
 if(!mimic)return {};
 const s=actorState(a),voice=s.voices.find(r=>norm(r.name)===norm(mimic.voice)),listener=integer(mimic.insight,-30,99);
 if(!actorKnown(a,refs)||kind!=='skill'||norm(skill)!=='inganno'||!voice||listener===null||!text(mimic.listener)||!Number.isInteger(total))throw Error('Attore: usa una voce o verso già ascoltato, prova Inganno e totale effettivo di Intuizione dell’ascoltatore.');
 return {attore_gioco:{...s,last:{voice:voice.name,listener:mimic.listener.trim(),insight:listener,deception:total,detected:listener>total,tie:listener===total,round:turnState(a).round}}};
}
export function observantLanguages(a,refs=[]){return trainingGroups(a,refs).find(g=>g.label==='Linguaggi')?.values??[];}
export function readLips(a,{speaker,language,visibleMouth,speaking}={},refs=[]){
 if(!observantKnown(a,refs)||!text(speaker)||!observantLanguages(a,refs).some(l=>norm(l)===norm(language))||visibleMouth!==true||speaking!==true)throw Error('Osservatore: devi vedere la bocca della creatura mentre parla in una lingua conosciuta.');
 return {osservatore_gioco:{version:1,last:{speaker:speaker.trim(),language,understood:true,round:turnState(a).round}}};
}
