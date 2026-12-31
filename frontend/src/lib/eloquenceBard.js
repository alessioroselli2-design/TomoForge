import {gameClassContexts,classIncapacitated,classFeatures,featurePool,adjustClassPool} from "./classFeatures";
import {turnState,actionBlock,consumeTurnAction} from "./turnActions";
import {normalizeRuleName as norm} from "./transformationState";
import {activePolymorph} from "./shapechanger";
import {availableSpellSlots} from "./characterLivingCards";
export const eloquenceBard=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="bard"&&c.edition==="2014"&&["collegio dell'eloquenza","collegio dell’eloquenza","college of eloquence"].includes(c.sub)&&c.level>=3)??null;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.length<=100;
const meters=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const int=(v,min,max)=>/^-?\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const able=(a,refs)=>Boolean(eloquenceBard(a,refs)&&!classIncapacitated(a)&&!activePolymorph(a));
const pool=(a,id,refs)=>{const f=classFeatures(a,refs).find(r=>r.id===id);return f?{feature:f,pool:featurePool(a,f)}:null;};
export const silverTongue=(a,skill,refs=[])=>Boolean(eloquenceBard(a,refs)&&["inganno","persuasione"].includes(norm(skill)));
export const unfailingInspiration=(a,refs=[])=>Boolean(eloquenceBard(a,refs)?.level>=6);
export function eloquenceState(a){
 const s=a.eloquenza_gioco;if(s==null)return {version:1,words:null,speech:[],lastWords:null};
 if(s.version!==1||s.words!==null&&(!text(s.words.target)||int(s.words.die,1,12)===null||!Number.isInteger(s.words.round))||!Array.isArray(s.speech)||s.speech.length>100||s.speech.some(r=>!text(r.target)||int(r.rounds,1,600)===null))throw Error("Registro Eloquenza non riconosciuto.");
 return s;
}
export function eloquenceInfo(a,id,refs=[]){return pool(a,id,refs);}
export function unsettlingWords(a,{target,distance,visible,roll}={},refs=[]){
 const c=eloquenceBard(a,refs),s=eloquenceState(a),info=pool(a,"inspiration",refs),die=c?.level>=15?12:c?.level>=10?10:c?.level>=5?8:6,n=int(roll,1,die);
 if(!able(a,refs)||!info?.pool.available||actionBlock(a,"bonus")||!text(target)||!meters(distance,18)||visible!==true||n===null)throw Error("Parole Inquietanti: azione bonus, creatura visibile entro 18 m, un utilizzo di Ispirazione e dado reale.");
 return {...consumeTurnAction(a,"bonus"),...adjustClassPool(a,info.feature,1),eloquenza_gioco:{...s,words:{target:target.trim(),die:n,round:turnState(a).round}}};
}
export function unsettlingPending(a,refs=[]){const s=eloquenceState(a);return eloquenceBard(a,refs)&&s.words?.round===turnState(a).round?s.words:null;}
export function resolveUnsettlingWords(a,{target,total,dc=""}={},refs=[]){
 const s=eloquenceState(a),w=unsettlingPending(a,refs),raw=int(total,-30,99),targetDC=dc===""?null:int(dc,1,99);
 if(!w||!text(target)||norm(target)!==norm(w.target)||raw===null||dc!==""&&targetDC===null)throw Error("Registra il prossimo TS effettivo della creatura designata prima del prossimo turno.");
 const value=raw-w.die;
 return {eloquenza_gioco:{...s,words:null,lastWords:{target:w.target,raw,penalty:w.die,total:value,dc:targetDC,...(targetDC!==null?{success:value>=targetDC}:{})}}};
}
export function universalSpeechLimit(a,refs=[]){const cha=int(a.car,1,30);return eloquenceBard(a,refs)?.level>=6&&cha!==null?Math.max(1,Math.floor((cha-10)/2)):0;}
export function universalSpeech(a,{targets,slot=""}={},refs=[]){
 const info=pool(a,"universal-speech",refs),limit=universalSpeechLimit(a,refs),s=eloquenceState(a);
 if(!able(a,refs)||!limit||!info||actionBlock(a,"action")||!Array.isArray(targets)||!targets.length||targets.length>limit||targets.some(r=>!text(r.name)||!meters(r.distance,18))||new Set(targets.map(r=>norm(r.name))).size!==targets.length)throw Error("Linguaggio Universale: azione e creature distinte entro 18 m, massimo il modificatore di Carisma (minimo una).");
 let resource;
 if(info.pool.available){if(slot!=="")throw Error("Usa prima l’utilizzo gratuito.");resource=adjustClassPool(a,info.feature,1);}
 else{
  const chosen=availableSpellSlots(a,1).find(r=>String(r.index)===String(slot));
  if(!chosen)throw Error("Dopo il primo utilizzo spendi uno slot di incantesimo disponibile.");
  resource={slot_incantesimi:a.slot_incantesimi.map((r,i)=>i===chosen.index?{...r,usati:chosen.used+1}:r)};
 }
 const names=new Set(targets.map(r=>norm(r.name))),speech=[...s.speech.filter(r=>!names.has(norm(r.target))),...targets.map(r=>({target:r.name.trim(),rounds:600}))];
 if(speech.length>100)throw Error("Troppi destinatari attivi nel registro.");
 return {...consumeTurnAction(a,"action"),...resource,eloquenza_gioco:{...s,speech}};
}
export function elapseEloquence(a,rounds,rest=false){
 if(a.eloquenza_gioco==null)return {};const s=eloquenceState(a);
 return {eloquenza_gioco:{...s,words:rounds>0||rest?null:s.words,speech:s.speech.filter(r=>r.rounds>rounds).map(r=>({...r,rounds:r.rounds-rounds}))}};
}
