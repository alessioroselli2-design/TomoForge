import {requireFreeConcentration} from "./concentrationGuard";
import {gameClassContexts,classIncapacitated,classSpellcasting} from "./classFeatures";
import {turnState,consumeTurnAction,actionBlock} from "./turnActions";
// Explorer's Guide to Wildemount, printed p.185. Shared concentration,
// actual spell slots, distances and target turns, not a second initiative system.
const integer=(v,min,max)=>["string","number"].includes(typeof v)&&String(v).trim()!==""&&Number.isInteger(Number(v))&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const distance=(v,max)=>["string","number"].includes(typeof v)&&String(v).trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max?Number(v):null;
const label=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
const sizes=["tiny","small","medium","large","huge","gargantuan"];
export const graviturgy=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="wizard"&&c.edition==="2014"&&c.level>=2&&["magia della graviturgia","graviturgy magic"].includes(c.sub))??null;
export function gravityState(a){
 const s=a.graviturgo_gioco;if(s==null)return {version:1,violentUsed:0,horizonUsed:false,lastCast:null,horizonEvents:[]};
 if(s.version!==1||!Number.isInteger(s.violentUsed)||s.violentUsed<0||s.violentUsed>10||typeof s.horizonUsed!=="boolean"||!Array.isArray(s.horizonEvents)||s.horizonEvents.length>100||s.horizonEvents.some(r=>!label(r.target)||integer(r.turn,1,999999)===null)||s.lastCast!=null&&(!label(s.lastCast.name)||typeof s.lastCast.id!=="string"||!s.lastCast.id||integer(s.lastCast.round,1,999999)===null||!Array.isArray(s.lastCast.targets)||s.lastCast.targets.length>50||s.lastCast.targets.some(x=>!label(x))))throw Error("Registro Graviturgia non riconosciuto.");
 return s;
}
export function gravityInfo(a,refs=[]){
 const c=graviturgy(a,refs),cast=classSpellcasting(a,refs).find(x=>x.id==="wizard"),int=integer(a.int,1,30);if(!c||!cast||int===null)return null;
 const mod=Math.floor((int-10)/2),s=gravityState(a),maximum=Math.max(1,mod);
 return {level:c.level,mod,dc:cast.dc,maximum,state:s,violentAvailable:Math.max(0,maximum-s.violentUsed)};
}
const patch=s=>({graviturgo_gioco:s});
export function validGravityEffect(r){
 const g=r?.gravityFeature;if(!g||r.kind!=="feature"||r.concentration!==true||r.mode!=="rounds"||integer(r.remaining_rounds,1,10)===null)return false;
 if(g.kind==="density")return r.id==="tf:gravity-density"&&r.name==="Regolare Densità"&&["light","heavy"].includes(g.mode)&&["creature","object"].includes(g.type)&&typeof g.self==="boolean"&&(!g.self||g.type==="creature")&&label(g.target)&&sizes.slice(0,5).includes(g.size);
 return g.kind==="horizon"&&r.id==="tf:gravity-horizon"&&r.name==="Orizzonte degli Eventi"&&integer(g.dc,1,30)!==null;
}
export function gravityEffect(a,kind){return (a.effetti_attivi??[]).find(r=>r.gravityFeature?.kind===kind&&validGravityEffect(r))??null;}
export function ownDensity(a,refs=[]){const row=gravityEffect(a,"density");return graviturgy(a,refs)&&row?.gravityFeature.self?row.gravityFeature.mode:null;}
export function densitySpeed(a,refs=[]){const mode=ownDensity(a,refs);return mode==="light"?3:mode==="heavy"?-3:0;}
export function densityJump(a,refs=[]){return ownDensity(a,refs)==="light"?2:1;}
function concentrate(a,row){
 requireFreeConcentration(a);
 const rows=a.effetti_attivi??[];if(!Array.isArray(rows)||rows.some(r=>!r||typeof r.id!=="string"||typeof r.concentration!=="boolean")||rows.length>=50)throw Error("Registro degli effetti non valido o pieno.");
 return {effetti_attivi:[...rows,row],prove_concentrazione:[]};
}
const effect=(id,name,g,note)=>({id,name,kind:"feature",concentration:true,mode:"rounds",remaining_rounds:10,note,duration_label:"1 minuto · concentrazione",gravityFeature:g});
export function adjustDensity(a,{target,self,type,size,dist,visible,mode}={},refs=[]){
 const p=gravityInfo(a,refs);if(!p||classIncapacitated(a)||typeof self!=="boolean"||!self&&!label(target)||!["creature","object"].includes(type)||self&&type!=="creature"||!sizes.slice(0,p.level>=10?5:4).includes(size)||!self&&(distance(dist,9)===null||visible!==true)||!["light","heavy"].includes(mode))throw Error("Regolare Densità: creatura/oggetto visibile entro 9 m, taglia consentita e azione.");
 const t=self?"Te stesso":target.trim();
 const row=effect("tf:gravity-density","Regolare Densità",{kind:"density",target:t,self,type,size,mode},t+" · peso "+(mode==="light"?"dimezzato":"raddoppiato"));
 return {...consumeTurnAction(a,"action"),...concentrate(a,row)};
}
// Stamp only a completed cast by the actual game engine. The well consumes
// no slot/action and uses the physical creature and successful trigger.
export function recordGravityCast(a,{id,name,round,outcome},refs=[]){
 const p=gravityInfo(a,refs);if(!p||p.level<6||!label(name)||typeof id!=="string"||!id||integer(round,1,999999)===null)return {};
 return patch({...p.state,lastCast:{id,name:name.trim(),round,outcome:outcome??null,targets:[]}});
}
export function gravityWell(a,{target,trigger,freeSpace,actuallyTargeted}={},refs=[]){
 const p=gravityInfo(a,refs),cast=p?.state.lastCast;
 if(!p||p.level<6||!cast||cast.round!==turnState(a).round||!label(target)||!["willing","hit","failed-save"].includes(trigger)||freeSpace!==true||actuallyTargeted!==true||cast.targets.some(x=>x.toLowerCase()===target.trim().toLowerCase())||cast.targets.length>=50)throw Error("Pozzo Gravitazionale: creatura realmente interessata dall’ultimo incantesimo, consenziente, colpita o TS fallito; spazio libero.");
 if(cast.outcome&&trigger!=="willing"&&((cast.outcome==="miss"||cast.outcome==="success")||trigger==="hit"&&!["hit","critical"].includes(cast.outcome)||trigger==="failed-save"&&cast.outcome!=="failure"))throw Error("L’esito registrato non permette questo spostamento.");
 return patch({...p.state,lastCast:{...cast,targets:[...cast.targets,target.trim()]},lastWell:{target:target.trim(),trigger,meters:1.5,cast:cast.name}});
}
export function violentAttraction(a,{kind,target,dist,visible,other,hit,baseDamage,damageType,rolls}={},refs=[]){
 const p=gravityInfo(a,refs),base=integer(baseDamage,0,9999),count=kind==="weapon"?1:2;
 if(!p||p.level<10||!p.violentAvailable||classIncapacitated(a)||!["weapon","fall"].includes(kind)||!label(target)||distance(dist,18)===null||kind==="weapon"&&(visible!==true||other!==true||hit!==true||!label(damageType))||base===null||kind==="fall"&&base<1||!Array.isArray(rolls)||rolls.length!==count||rolls.some(v=>integer(v,1,10)===null))throw Error("Attrazione Violenta: colpo con arma di altra creatura visibile entro 18 m, oppure danni da caduta entro 18 m, reazione e utilizzo.");
 const extra=rolls.map(Number).reduce((x,y)=>x+y,0),event={kind,target:target.trim(),base,extra,total:base+extra,type:kind==="weapon"?damageType.trim():"contundente"};
 return {...consumeTurnAction(a,"reaction"),...patch({...p.state,violentUsed:p.state.violentUsed+1,lastViolent:event})};
}
export function eventHorizon(a,{slotIndex}={},refs=[]){
 const p=gravityInfo(a,refs);if(!p||p.level<14||classIncapacitated(a)||gravityEffect(a,"horizon"))throw Error("Orizzonte degli Eventi non disponibile.");
 let slotPatch={};
 if(p.state.horizonUsed){const i=integer(slotIndex,0,100),row=i===null?null:a.slot_incantesimi?.[i],level=integer(row?.livello,3,9),total=integer(row?.totale,1,99),used=integer(row?.usati??0,0,99);if(!level||!total||used===null||used>=total)throw Error("Scegli uno slot effettivo disponibile di 3° livello o superiore.");slotPatch={slot_incantesimi:a.slot_incantesimi.map((r,j)=>i===j?{...r,usati:used+1}:r)};}
 else if(slotIndex!==undefined&&String(slotIndex).trim()!=="")throw Error("Primo utilizzo dopo riposo lungo: nessuno slot.");
 const row=effect("tf:gravity-horizon","Orizzonte degli Eventi",{kind:"horizon",dc:p.dc},"Campo entro 9 m · TS Forza all’inizio del turno dei nemici");
 return {...consumeTurnAction(a,"action"),...slotPatch,...concentrate(a,row),...patch({...p.state,horizonUsed:true,horizonEvents:[]})};
}
export function horizonTargetStart(a,{target,hostile,dist,turn,started,saveTotal,rolls}={},refs=[]){
 const p=gravityInfo(a,refs),effect=gravityEffect(a,"horizon"),t=integer(turn,1,999999),save=integer(saveTotal,-20,99);
 if(!p||!effect||!label(target)||hostile!==true||distance(dist,9)===null||started!==true||t===null||save===null||!Array.isArray(rolls)||rolls.length!==2||rolls.some(v=>integer(v,1,10)===null)||p.state.horizonEvents.some(r=>r.target.toLowerCase()===target.trim().toLowerCase()&&r.turn>=t)||p.state.horizonEvents.length>=100)throw Error("Orizzonte degli Eventi: inizio del turno reale di nemico entro 9 m, TS Forza, 2d10.");
 const dc=effect.gravityFeature.dc,success=save>=dc,damage=rolls.map(Number).reduce((x,y)=>x+y,0),event={target:target.trim(),turn:t,dc,save,success,damage:success?Math.floor(damage/2):damage,type:"forza",movement:success?"triple-cost":"zero",untilTurn:t+1};
 return patch({...p.state,horizonEvents:[...p.state.horizonEvents,event],lastHorizon:event});
}
export function restGravity(a,rest){
 if(a.graviturgo_gioco==null)return {};const s=gravityState(a);
 return patch({...s,lastCast:null,horizonEvents:[],...(rest==="lungo"?{violentUsed:0,horizonUsed:false}:{})});
}
