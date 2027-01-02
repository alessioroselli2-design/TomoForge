import {clearVigorTemp} from "./vigorTempHp";
import {currentWalkingSpeed} from "./effectiveMovement";
import {clericDomain} from "./clericDomainRules";
import {classFeatures,featurePool,adjustClassPool,classIncapacitated} from "./classFeatures";
import {activePolymorph} from "./shapechanger";
import {turnState,actionBlock,consumeTurnAction} from "./turnActions";
import {gameVitals,gameSlots} from "./characterPlay";
import {normalizeRuleName as norm} from "./transformationState";
const text=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
const int=(v,min,max)=>/^-?\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const dist=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const empty=()=>({version:1,aura:0,flight:0,flightUses:0,eyes:0,eyesUsed:false,eyeTargets:[],vigil:null,grants:[]});
export function twilightContext(a,refs=[]){const c=clericDomain(a,refs);return c?.domain==="twilight"?c:null;}
export function twilightState(a){
 const s=a.crepuscolo_gioco;if(s==null)return empty();
 if(s.version!==1||int(s.aura,0,10)===null||int(s.flight,0,10)===null||int(s.flightUses,0,6)===null||int(s.eyes,0,600)===null||typeof s.eyesUsed!=="boolean"||!Array.isArray(s.eyeTargets)||s.eyeTargets.length>10||s.eyeTargets.some(t=>!text(t))||s.vigil!==null&&(!text(s.vigil.target)||typeof s.vigil.self!=="boolean")||!Array.isArray(s.grants)||s.grants.length>100||s.grants.some(t=>!text(t.target)||int(t.round,1,999999)===null||!["temporary","condition"].includes(t.kind)))throw Error("Registro Dominio del Crepuscolo non riconosciuto.");
 return s;
}
const able=a=>!classIncapacitated(a)&&!activePolymorph(a);
export function twilightChannel(a,refs=[]){const f=classFeatures(a,refs).find(r=>r.id==="channel");return f?{feature:f,pool:featurePool(a,f)}:null;}
export function activateTwilightSanctuary(a,refs=[]){
 const c=twilightContext(a,refs),s=twilightState(a),pool=twilightChannel(a,refs);
 if(!(c?.level>=2)||!able(a)||s.aura||!pool?.pool.available||actionBlock(a,"action"))throw Error("Santuario del Crepuscolo richiede un’azione e Incanalare Divinità disponibili.");
 return {...consumeTurnAction(a,"action"),...adjustClassPool(a,pool.feature,1),crepuscolo_gioco:{...s,aura:10,grants:[]}};
}
export function twilightSanctuary(a,refs=[]){return Boolean(twilightContext(a,refs)?.level>=2&&twilightState(a).aura>0&&able(a));}
export function twilightCover(a,refs=[]){return twilightContext(a,refs)?.level>=17&&twilightSanctuary(a,refs)?2:0;}
export function twilightGrant(a,{target,self,distance,endTurn,kind,die,condition,previousTemporary,replace}={},refs=[]){
 const c=twilightContext(a,refs),s=twilightState(a),round=turnState(a).round,key=self?"self":norm(target);
 if(!twilightSanctuary(a,refs)||typeof self!=="boolean"||!self&&!text(target)||!self&&!dist(distance,9)||endTurn!==true||s.grants.some(t=>t.key===key&&t.round===round)||s.grants.length>=100||!["temporary","condition"].includes(kind))throw Error("Santuario: una creatura nell’aura alla fine del proprio turno, un beneficio per turno.");
 const row={key,target:self?"Me stesso":target.trim(),round,kind,self};let patch={};
 if(kind==="temporary"){
  const n=int(die,1,6),prior=self?gameVitals(a).temporary:int(previousTemporary,0,9999);
  if(n===null||prior===null||typeof replace!=="boolean")throw Error("Registra il d6 effettivo, i PF temporanei precedenti e quali conservare.");
  row.offered=n+c.level;row.temporary=replace?row.offered:prior;
  if(self){patch.pf_temporanei=String(row.temporary);if(replace)Object.assign(patch,clearVigorTemp(a));}
 }else{
  const names=["affascinato","affascinata","charmed","spaventato","spaventata","frightened"];
  if(!names.includes(norm(condition)))throw Error("Scegli un effetto effettivo che rende affascinato o spaventato.");
  row.condition=condition;
  if(self){
   const effects=a.effetti_attivi??[],actual=effects.find(r=>r.kind==="condition"&&norm(r.name)===norm(condition));
   if(!actual)throw Error("Condizione non registrata sulla scheda.");
   patch.effetti_attivi=effects.filter(r=>r.id!==actual.id);
  }
 }
 return {...patch,crepuscolo_gioco:{...s,grants:[...s.grants,row],lastGrant:row}};
}
export function vigilBlessing(a,{target,self,touch}={},refs=[]){
 if(!twilightContext(a,refs)||!able(a)||actionBlock(a,"action")||typeof self!=="boolean"||!self&&(!text(target)||touch!==true))throw Error("Benedizione Vigile: azione, tocca la creatura scelta.");
 const s=twilightState(a);
 return {...consumeTurnAction(a,"action"),crepuscolo_gioco:{...s,vigil:{target:self?"Me stesso":target.trim(),self}}};
}
export function vigilAdvantage(a,refs=[]){return Boolean(twilightContext(a,refs)&&twilightState(a).vigil?.self);}
export function consumeVigil(a,{target,self}={},refs=[]){
 const s=twilightState(a);if(!twilightContext(a,refs)||!s.vigil||s.vigil.self!==self||!self&&norm(target)!==norm(s.vigil.target))throw Error("Benedizione Vigile non disponibile per questa iniziativa.");
 return {crepuscolo_gioco:{...s,vigil:null}};
}
export function twilightFlightInfo(a,refs=[],dynamic,catalog){
 const c=twilightContext(a,refs),s=twilightState(a),level=int(a.livello,1,20);
 if(!(c?.level>=6)||level===null)return null;
 const walking=currentWalkingSpeed(a,refs,dynamic,catalog),total=2+Math.floor((level-1)/4);
 return {walking,active:s.flight,available:Math.max(0,total-s.flightUses),total};
}
export function twilightFlight(a,{lighting}={},refs=[],dynamic,catalog){
 const f=twilightFlightInfo(a,refs,dynamic,catalog),s=twilightState(a);
 if(!f?.available||!f.walking||!able(a)||actionBlock(a,"bonus")||!["dim","dark"].includes(lighting))throw Error("Passi nella Notte: luce fioca/oscurità, velocità verificata e azione bonus disponibile.");
 return {...consumeTurnAction(a,"bonus"),crepuscolo_gioco:{...s,flight:10,flightUses:s.flightUses+1}};
}
export function shareEyes(a,{targets,slot=""}={},refs=[]){
 const s=twilightState(a),wis=int(a.sag,1,30),limit=wis===null?0:Math.max(1,Math.floor((wis-10)/2));
 if(!twilightContext(a,refs)||!able(a)||actionBlock(a,"action")||!Array.isArray(targets)||!targets.length||targets.length>limit||new Set(targets.map(t=>norm(t.name))).size!==targets.length||targets.some(t=>!text(t.name)||!dist(t.distance,3)||t.visible!==true||t.willing!==true))throw Error("Occhi della Notte: creature visibili e consenzienti entro 3 m, fino al modificatore SAG (minimo una).");
 let patch=consumeTurnAction(a,"action");
 if(s.eyesUsed){const selected=gameSlots(a).find(r=>String(r.index)===String(slot)&&r.total>r.used);if(!selected)throw Error("Per condividere di nuovo Occhi della Notte consuma uno slot.");patch.slot_incantesimi=a.slot_incantesimi.map((r,i)=>i===selected.index?{...r,usati:selected.used+1}:r);}
 return {...patch,crepuscolo_gioco:{...s,eyes:600,eyesUsed:true,eyeTargets:targets.map(t=>t.name.trim())}};
}
export function elapseTwilight(a,rounds,rest=""){
 if(a.crepuscolo_gioco==null)return {};
 const s=twilightState(a),eyes=Math.max(0,s.eyes-rounds),aura=Math.max(0,s.aura-rounds);
 return {crepuscolo_gioco:{...s,aura,flight:Math.max(0,s.flight-rounds),eyes,eyeTargets:eyes?s.eyeTargets:[],grants:[],...(rest==="lungo"?{flightUses:0,eyesUsed:false}:{})}};
}
export function endTwilightAura(a){
 if(a.crepuscolo_gioco==null)return {};
 const s=twilightState(a);return {crepuscolo_gioco:{...s,aura:0,grants:[]}};
}
