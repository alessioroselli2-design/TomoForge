import {gameClassContexts,classIncapacitated,classFeatures,featurePool,adjustClassPool,classState} from "./classFeatures";
import {consumeTurnAction,actionBlock} from "./turnActions";
import {normalizeRuleName as norm} from "./transformationState";
import {reviewedSpellCandidates} from "./verifiedSpellMechanics";
import {activePolymorph} from "./shapechanger";
export const dreamDruid=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="druid"&&c.edition==="2014"&&["circolo dei sogni","circle of dreams"].includes(c.sub)&&c.level>=2)??null;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.length<=100;
const distance=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const spells=["cerchio di teletrasporto","scrutare","sogno"];
export function dreamState(a){
 const s=a.sogni_druido_gioco;
 if(s==null)return {version:1,hearth:null,lastPath:null,lastLongRest:null,walkerReady:false,lastWalker:null};
 if(s.version!==1||typeof s.walkerReady!=="boolean"||s.hearth!==null&&(!text(s.hearth.name)||!Number.isFinite(s.hearth.selfDistance)||s.hearth.selfDistance<0||s.hearth.selfDistance>9)||s.lastLongRest!==null&&(!text(s.lastLongRest.name)||!text(s.lastLongRest.plane)))throw Error("Registro Circolo dei Sogni non riconosciuto.");
 return s;
}
export function hearthActive(a,refs=[]){return dreamDruid(a,refs)?.level>=6&&!activePolymorph(a)?dreamState(a).hearth:null;}
export function startHearth(a,{name,touched,startingRest,selfDistance}={},refs=[]){
 if(dreamDruid(a,refs)?.level<6||!dreamDruid(a,refs)||classIncapacitated(a)||activePolymorph(a)||!text(name)||touched!==true||startingRest!==true||!distance(selfDistance,9))throw Error("Il Focolare nasce all’inizio di un riposo da un punto toccato, entro una sfera di 9 m.");
 return {sogni_druido_gioco:{...dreamState(a),hearth:{name:name.trim(),selfDistance:Number(selfDistance)}}};
}
export function leaveHearth(a,refs=[]){
 if(!hearthActive(a,refs))throw Error("Nessun Focolare attivo.");
 return {sogni_druido_gioco:{...dreamState(a),hearth:null}};
}
export function hearthCheckBonus(a,kind,skill,refs=[]){return hearthActive(a,refs)&&kind==="skill"&&["furtivita","percezione"].includes(norm(skill).normalize("NFD").replace(/[\u0300-\u036f]/g,""))?5:0;}
export function hiddenPathsInfo(a,refs=[]){
 if(dreamDruid(a,refs)?.level<10||!dreamDruid(a,refs))return null;
 const feature=classFeatures(a,refs).find(f=>f.id==="hidden-paths");return {feature,pool:featurePool(a,feature)};
}
export function hiddenPath(a,{target,name,destination,meters,visible,unoccupied,touched,willing}={},refs=[]){
 const info=hiddenPathsInfo(a,refs),self=target==="self",action=self?"bonus":"action";
 if(!info?.pool.available||classIncapacitated(a)||activePolymorph(a)||actionBlock(a,action)||!["self","ally"].includes(target)||!text(destination)||!distance(meters,self?18:9)||visible!==true||unoccupied!==true||!self&&(!text(name)||touched!==true||willing!==true))throw Error("Sentieri Nascosti richiede uno spazio libero visibile, distanza consentita e, per un’altra creatura, contatto e volontà.");
 return {...consumeTurnAction(a,action),...adjustClassPool(a,info.feature,1),sogni_druido_gioco:{...dreamState(a),lastPath:{name:self?"Te stesso":name.trim(),destination:destination.trim(),meters:Number(meters)}}};
}
export function restDreams(a,rest,options={},refs=[]){
 const c=dreamDruid(a,refs);if(!c)return {};
 const s=dreamState(a),location=String(options.dreamRestLocation??"").trim(),plane=String(options.dreamRestPlane??"").trim();
 if(Boolean(location)!==Boolean(plane)||location.length>100||plane.length>100)throw Error("Indica luogo e piano del riposo lungo, oppure lascia entrambi vuoti.");
 return {sogni_druido_gioco:{...s,hearth:null,walkerReady:rest==="breve"&&c.level>=14,lastLongRest:rest==="lungo"?(location?{name:location,plane}:null):s.lastLongRest}};
}
export function dreamWalkerPlan(a,card,options={}){
 const c=dreamDruid(a,options.sourceRefs),key=norm(card?.name);
 if(!c||c.level<14||!spells.includes(key)||!reviewedSpellCandidates(card,options.catalog).some(r=>Number(r.attributes?.livello)===5))return null;
 const s=dreamState(a),feature=classFeatures(a,options.sourceRefs).find(f=>f.id==="dream-walker"),pool=featurePool(a,feature);
 return {feature,pool,available:s.walkerReady&&classState(a).short?pool.available:0,circle:key===spells[0],lastLongRest:s.lastLongRest};
}
export function dreamWalkerBlock(a,card,options={}){
 const p=dreamWalkerPlan(a,card,options);
 if(!p||!p.available)return "Viandante dei Sogni è disponibile soltanto al termine di un riposo breve, una volta per riposo lungo.";
 if(p.circle&&(!p.lastLongRest||!text(options.dreamCurrentPlane)||norm(options.dreamCurrentPlane)!==norm(p.lastLongRest.plane)))return "Il cerchio conduce esclusivamente al luogo dell’ultimo riposo lungo registrato sullo stesso piano di esistenza.";
 return "";
}
export function recordDreamWalker(a,card,options={}){
 const p=dreamWalkerPlan(a,card,options);if(!p)throw Error("Lancio di Viandante dei Sogni non riconosciuto.");
 return {sogni_druido_gioco:{...dreamState(a),walkerReady:false,lastWalker:{spell:card.name,destination:p.circle?p.lastLongRest?.name:null}}};
}
