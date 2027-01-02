import {effectiveAbilityScore} from "./effectiveAbility";
import {requireFreeConcentration} from "./concentrationGuard";
import {gameClassContexts,classIncapacitated,classFeatures,featurePool,adjustClassPool} from "./classFeatures";
import {turnState,actionBlock,consumeTurnAction} from "./turnActions";
import {normalizeRuleName as norm} from "./transformationState";
import {activePolymorph} from "./shapechanger";
import {activeEffects} from "./characterLivingCards";
export const archfey=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="warlock"&&c.edition==="2014"&&["il signore fatato","archfey","the archfey"].includes(c.sub))??null;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.length<=100;
const int=(v,min,max)=>/^-?\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const meters=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const able=(a,refs)=>Boolean(archfey(a,refs)&&!classIncapacitated(a)&&!activePolymorph(a));
export function archfeyDC(a,refs=[],dynamic){const ch=effectiveAbilityScore(a,"car",dynamic),level=int(a.livello,1,20);return archfey(a,refs)&&ch!==null&&level!==null?8+2+Math.floor((level-1)/4)+Math.floor((ch-10)/2):null;}
export function archfeyInfo(a,id,refs=[]){const f=classFeatures(a,refs).find(r=>r.id===id);return f?{feature:f,pool:featurePool(a,f)}:null;}
const modes=["charm","fear"];
const DELIRIUM="tf:archfey-dark-delirium";
export function archfeyState(a){
 const s=a.signore_fatato_gioco;if(s==null)return {version:1,presence:[],reflected:[],damage:null,invisible:null,delirium:null};
 if(s.version!==1||!Array.isArray(s.presence)||!Array.isArray(s.reflected)||s.presence.length>50||s.reflected.length>50||s.presence.some(r=>!text(r.target)||!modes.includes(r.mode)||int(r.rounds,1,2)===null)||s.reflected.some(r=>!text(r.target)||int(r.rounds,1,10)===null)||s.damage!==null&&(int(s.damage.amount,1,9999)===null||int(s.damage.round,1,999999)===null)||s.invisible!==null&&int(s.invisible.round,1,999999)===null||s.delirium!==null&&(!text(s.delirium.target)||!modes.includes(s.delirium.mode)))throw Error("Registro Signore Fatato non riconosciuto.");
 return s;
}
export function feyPresence(a,{mode,targets}={},refs=[],dynamic){
 const s=archfeyState(a),info=archfeyInfo(a,"fey-presence",refs),dc=archfeyDC(a,refs,dynamic);
 if(!able(a,refs)||dc===null||!info?.pool.available||actionBlock(a,"action")||!modes.includes(mode)||!Array.isArray(targets)||!targets.length||targets.length>50||new Set(targets.map(r=>norm(r.name))).size!==targets.length||targets.some(r=>!text(r.name)||r.inCube!==true||int(r.save,-30,99)===null))throw Error("Presenza Fatata: tutte le creature effettive nel cubo di 3 m originato da te, con TS Saggezza reale.");
 const results=targets.map(r=>({target:r.name.trim(),save:Number(r.save),dc,success:Number(r.save)>=dc,mode}));
 return {...consumeTurnAction(a,"action"),...adjustClassPool(a,info.feature,1),signore_fatato_gioco:{...s,lastPresence:results,presence:results.filter(r=>!r.success).map(r=>({target:r.target,mode,rounds:2}))}};
}
export function archfeyDamageEvent(a,amount,refs=[]){
 if(!(archfey(a,refs)?.level>=6)||int(amount,1,9999)===null)return {};
 return {signore_fatato_gioco:{...archfeyState(a),damage:{amount:Number(amount),round:turnState(a).round}}};
}
export function mistyEscapeAvailable(a,refs=[]){
 const s=archfeyState(a),info=archfeyInfo(a,"misty-escape",refs);
 return able(a,refs)&&archfey(a,refs).level>=6&&info?.pool.available&&s.damage?.round===turnState(a).round&&!actionBlock(a,"reaction")?{...info,amount:s.damage.amount}:null;
}
export function mistyEscape(a,{distance,visible,unoccupied}={},refs=[]){
 const s=archfeyState(a),info=mistyEscapeAvailable(a,refs);
 if(!info||!meters(distance,18)||visible!==true||unoccupied!==true)throw Error("Fuga Nebbiosa: dopo un danno registrato, reazione e spazio libero visibile entro 18 m.");
 return {...consumeTurnAction(a,"reaction"),...adjustClassPool(a,info.feature,1),signore_fatato_gioco:{...s,damage:null,invisible:{round:turnState(a).round,distance:Number(distance)}}};
}
export function mistyInvisible(a,refs=[]){return Boolean(archfey(a,refs)?.level>=6&&archfeyState(a).invisible?.round===turnState(a).round&&!activePolymorph(a));}
export function endMistyEscape(a,refs=[]){return mistyInvisible(a,refs)?{signore_fatato_gioco:{...archfeyState(a),invisible:null}}:{};}
export function reflectCharm(a,{target,attemptedCharm,save}={},refs=[],dynamic){
 const s=archfeyState(a),dc=archfeyDC(a,refs,dynamic),n=int(save,-30,99);
 if(!able(a,refs)||archfey(a,refs).level<10||dc===null||actionBlock(a,"reaction")||!text(target)||attemptedCharm!==true||n===null)throw Error("Difese Seducenti: reazione al tentativo reale di affascinarti; TS Saggezza della creatura che lo ha tentato.");
 const success=n>=dc,reflected=s.reflected.filter(r=>norm(r.target)!==norm(target));
 if(!success)reflected.push({target:target.trim(),rounds:10});
 if(reflected.length>50)throw Error("Troppi effetti registrati.");
 return {...consumeTurnAction(a,"reaction"),signore_fatato_gioco:{...s,reflected,lastReflection:{target:target.trim(),save:n,dc,success}}};
}
export function activeDelirium(a,refs=[]){
 const s=archfeyState(a);return archfey(a,refs)?.level>=14&&s.delirium&&activeEffects(a).some(r=>r.id===DELIRIUM&&r.concentration)?s.delirium:null;
}
export function darkDelirium(a,{target,distance,visible,mode,save}={},refs=[],dynamic){
 requireFreeConcentration(a);
 const s=archfeyState(a),info=archfeyInfo(a,"dark-delirium",refs),dc=archfeyDC(a,refs,dynamic),n=int(save,-30,99);
 if(!able(a,refs)||!info?.pool.available||dc===null||actionBlock(a,"action")||!text(target)||!meters(distance,18)||visible!==true||!modes.includes(mode)||n===null)throw Error("Delirio Oscuro: azione, creatura visibile entro 18 m, TS Saggezza reale; scegli affascinare o spaventare.");
 const success=n>=dc,patch={...consumeTurnAction(a,"action"),...adjustClassPool(a,info.feature,1),signore_fatato_gioco:{...s,delirium:success?null:{target:target.trim(),mode},lastDelirium:{target:target.trim(),mode,save:n,dc,success}}};
 if(!success){
  const rows=activeEffects(a);if(rows.length>=50)throw Error("Massimo 50 effetti attivi.");
  patch.effetti_attivi=[...rows,{id:DELIRIUM,kind:"spell",name:"Delirio Oscuro",concentration:true,mode:"rounds",remaining_rounds:10,note:target.trim()+" · illusione, "+(mode==="charm"?"affascinato":"spaventato"),duration_label:"Concentrazione, fino a 1 minuto"}];patch.prove_concentrazione=[];
 }
 return patch;
}
export function deliriumDamage(a,{target,amount}={},refs=[]){
 const s=archfeyState(a),d=activeDelirium(a,refs);
 if(!d||norm(d.target)!==norm(target)||int(amount,1,9999)===null)throw Error("Registra solo danno effettivo alla creatura soggetta al Delirio.");
 return {signore_fatato_gioco:{...s,delirium:null},effetti_attivi:activeEffects(a).filter(r=>r.id!==DELIRIUM),prove_concentrazione:[]};
}
export function elapseArchfey(a,rounds){
 if(a.signore_fatato_gioco==null)return {};const s=archfeyState(a);
 return {signore_fatato_gioco:{...s,presence:s.presence.filter(r=>r.rounds>rounds).map(r=>({...r,rounds:r.rounds-rounds})),reflected:s.reflected.filter(r=>r.rounds>rounds).map(r=>({...r,rounds:r.rounds-rounds})),damage:rounds>0?null:s.damage,invisible:rounds>0?null:s.invisible}};
}
