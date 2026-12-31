import {assassin} from "./assassinRules";
import {classIncapacitated} from "./classFeatures";
import {activeWildForm} from "./wildShapeRules";
import {normalizeRuleName as norm} from "./transformationState";
const text=(v,max=200)=>typeof v==="string"&&v.trim().length>0&&v===v.trim()&&v.length<=max;
const key=(kind,name)=>kind+":"+norm(name);
const validIdentity=r=>r&&text(r.name,100)&&r.key===key("identity",r.name)&&text(r.history)&&text(r.profession,100)&&text(r.affiliations,150)&&Number.isInteger(r.days)&&r.days>=7&&r.days<=36500&&r.cost===25;
const validStudy=r=>r&&text(r.name,100)&&r.key===key("study",r.name)&&Number.isFinite(r.hours)&&r.hours>=3&&r.hours<=87600&&text(r.speech)&&text(r.writing)&&text(r.mannerisms);
export function assassinPersonaState(a={}){
 const s=a.identita_assassino_gioco;
 if(s==null)return {version:1,identities:[],studies:[],active:null};
 if(s.version!==1||!Array.isArray(s.identities)||s.identities.length>20||s.identities.some(r=>!validIdentity(r))||!Array.isArray(s.studies)||s.studies.length>20||s.studies.some(r=>!validStudy(r))||new Set([...s.identities,...s.studies].map(r=>r.key)).size!==s.identities.length+s.studies.length||s.active!==null&&!([...s.identities,...s.studies].some(r=>r.key===s.active)))throw Error("Registro identità dell’Assassino non riconosciuto.");
 return s;
}
const patch=s=>({identita_assassino_gioco:s});
const clean=v=>String(v??"").trim();
const amount=v=>/^\d+(?:\.\d+)?$/.test(clean(v))?Number(v):NaN;
// Completed historical table events, not invented expenses or skipped
// days in the current combat. No currency balance or other card is altered.
export function createInfiltrationIdentity(a,input={},refs=[]){
 if(!(assassin(a,refs)?.level>=9))throw Error("Maestro Infiltrato richiede 9 livelli da Ladro Assassino.");
 const s=assassinPersonaState(a),name=clean(input.name);
 const record={key:key("identity",name),name,history:clean(input.history),profession:clean(input.profession),affiliations:clean(input.affiliations),days:amount(input.days),cost:amount(input.cost)};
 if(input.invented!==true||!validIdentity(record))throw Error("Registra una nuova identità inventata, non una persona esistente, almeno 7 giorni effettivi e 25 mo effettivamente spese.");
 if(s.identities.length>=20||s.identities.some(r=>r.key===record.key)||s.studies.some(r=>norm(r.name)===norm(name)))throw Error("Identità già registrata o limite raggiunto.");
 return patch({...s,identities:[...s.identities,record]});
}
export function studyImpostorPersona(a,input={},refs=[]){
 if(!(assassin(a,refs)?.level>=13))throw Error("Impostore richiede 13 livelli da Ladro Assassino.");
 const s=assassinPersonaState(a),name=clean(input.name);
 const record={key:key("study",name),name,hours:amount(input.hours),speech:clean(input.speech),writing:clean(input.writing),mannerisms:clean(input.mannerisms)};
 if(!validStudy(record))throw Error("Registra almeno 3 ore effettive di studio e le osservazioni di parlata, calligrafia e modi.");
 if(s.studies.length>=20||s.studies.some(r=>r.key===record.key)||s.identities.some(r=>norm(r.name)===norm(name)))throw Error("Persona già studiata o limite raggiunto.");
 return patch({...s,studies:[...s.studies,record]});
}
export function adoptAssassinPersona(a,id,refs=[]){
 const s=assassinPersonaState(a),c=assassin(a,refs);
 if(id==null)return patch({...s,active:null});
 const match=s.identities.find(r=>r.key===id),study=s.studies.find(r=>r.key===id);
 if(!c||!((match&&c.level>=9)||(study&&c.level>=13))||classIncapacitated(a)||activeWildForm(a))throw Error("Identità o imitazione non disponibile nella forma attuale.");
 return patch({...s,active:id});
}
export function activeAssassinPersona(a,refs=[]){
 const c=assassin(a,refs);if(!c||c.level<9||classIncapacitated(a)||activeWildForm(a))return null;
 const s=assassinPersonaState(a);
 const identity=s.identities.find(r=>r.key===s.active),study=c.level>=13?s.studies.find(r=>r.key===s.active):null;
 return identity?{...identity,kind:"identity"}:study?{...study,kind:"study"}:null;
}
export function impostorAdvantage(a,{kind,skill,impostorDetection}={},refs=[]){
 return Boolean(impostorDetection===true&&kind==="skill"&&norm(skill)==="inganno"&&activeAssassinPersona(a,refs)?.kind==="study");
}
