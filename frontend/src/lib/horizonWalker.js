import {gameClassContexts,classIncapacitated,classFeatures,featurePool,adjustClassPool} from "./classFeatures";
import {turnState,actionBlock,consumeTurnAction} from "./turnActions";
import {normalizeRuleName as norm} from "./transformationState";
import {activePolymorph} from "./shapechanger";
import {activeWildForm} from "./wildShapeRules";
import {reviewedSpellCandidates} from "./verifiedSpellMechanics";
export const horizonWalker=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="ranger"&&c.edition==="2014"&&["viandante dell'orizzonte","viandante dell’orizzonte","horizon walker"].includes(c.sub)&&c.level>=3)??null;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.length<=100;
const meters=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const int=(v,min,max)=>/^\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
export function horizonState(a){
 const s=a.orizzonte_gioco;
 if(s==null)return {version:1,mark:null,portal:null};
 if(s.version!==1||s.mark!==null&&(!text(s.mark.target)||!Number.isInteger(s.mark.round)||s.mark.round<1||s.mark.round>999999)||s.portal!==null&&typeof s.portal.found!=="boolean")throw Error("Registro Viandante dell’Orizzonte non riconosciuto.");
 return s;
}
export function planarMark(a,refs=[]){
 const r=horizonState(a).mark;
 return horizonWalker(a,refs)&&!classIncapacitated(a)&&!activePolymorph(a)&&r&&turnState(a).round===r.round?r:null;
}
export function markPlanar(a,{target,distance,visible}={},refs=[]){
 if(!horizonWalker(a,refs)||classIncapacitated(a)||activePolymorph(a)||actionBlock(a,"bonus")||!text(target)||!meters(distance,9)||visible!==true)throw Error("Combattente Planare: designa una creatura visibile entro 9 m con l’azione bonus.");
 return {...consumeTurnAction(a,"bonus"),orizzonte_gioco:{...horizonState(a),mark:{target:target.trim(),round:turnState(a).round}}};
}
export function planarHit(a,target,weapon,outcome,rolls,refs=[]){
 const mark=planarMark(a,refs),c=horizonWalker(a,refs);
 if(!mark||!text(target)||norm(mark.target)!==norm(target)||!weapon)throw Error("Indica la creatura effettivamente designata e un attacco con arma.");
 if(outcome==="miss")return null;
 const dice=(c.level>=11?2:1)*(outcome==="critical"?2:1);
 if(!Array.isArray(rolls)||rolls.length!==dice||rolls.some(v=>int(v,1,8)===null))throw Error("Registra "+dice+"d8 effettivi di Combattente Planare.");
 return {patch:{orizzonte_gioco:{...horizonState(a),mark:null}},dice,total:rolls.reduce((n,v)=>n+Number(v),0),type:"forza"};
}
export function portalInfo(a,refs=[]){
 if(!horizonWalker(a,refs))return null;
 const f=classFeatures(a,refs).find(r=>r.id==="detect-portal");return {feature:f,pool:featurePool(a,f),portal:horizonState(a).portal};
}
export function detectPortal(a,{found,direction,distance}={},refs=[]){
 const info=portalInfo(a,refs);
 if(!info?.pool.available||classIncapacitated(a)||activePolymorph(a)||actionBlock(a,"action")||typeof found!=="boolean"||found&&(!text(direction)||!meters(distance,1500)))throw Error("Individuazione dei Portali richiede un’azione e il risultato reale del Master entro 1,5 km.");
 return {...consumeTurnAction(a,"action"),...adjustClassPool(a,info.feature,1),orizzonte_gioco:{...horizonState(a),portal:found?{found:true,direction:direction.trim(),distance:Number(distance)}:{found:false}}};
}
export function distantTeleport(a,{distance,visible,unoccupied}={},refs=[]){
 if(horizonWalker(a,refs)?.level<11||!horizonWalker(a,refs)||activeWildForm(a)||activePolymorph(a)||!meters(distance,3)||visible!==true||unoccupied!==true)throw Error("Colpo Distante: prima dell’attacco dell’azione Attaccare, spazio libero visibile entro 3 m.");
 return Number(distance);
}
export function spectralDefense(a,refs=[]){return Boolean(horizonWalker(a,refs)?.level>=15&&!classIncapacitated(a)&&!activePolymorph(a)&&!actionBlock(a,"reaction"));}
export function etherealStepPlan(a,card,options={}){
 const c=horizonWalker(a,options.sourceRefs);
 if(!c||c.level<7||!["forma eterea","etherealness"].includes(norm(card?.name))||!reviewedSpellCandidates(card,options.catalog).some(r=>Number(r.attributes?.livello)===7))return null;
 const feature=classFeatures(a,options.sourceRefs).find(f=>f.id==="ethereal-step"),pool=featurePool(a,feature);
 return {feature,pool,available:pool.available};
}
