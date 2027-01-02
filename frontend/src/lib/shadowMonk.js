import {defensiveIncomingMode} from "./dodgeRules";
import {gameClassContexts,classIncapacitated,classFeatures,featurePool} from "./classFeatures";
import {turnState,actionBlock,consumeTurnAction} from "./turnActions";
import {normalizeRuleName as norm} from "./transformationState";
import {activePolymorph} from "./shapechanger";
import {combatArmorClass} from "./warMagic";
import {reviewedSpellCandidates} from "./verifiedSpellMechanics";
export const shadowMonk=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="monk"&&c.edition==="2014"&&["via dell'ombra","via dell’ombra","way of shadow"].includes(c.sub)&&c.level>=3)??null;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.length<=100;
const meters=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const dark=v=>["dim","dark"].includes(v);
const able=(a,refs)=>Boolean(shadowMonk(a,refs)&&!classIncapacitated(a)&&!activePolymorph(a));
const names=["oscurita","scurovisione","passare senza tracce","silenzio"];
export function shadowArtsPlan(a,card,options={}){
 const c=shadowMonk(a,options.sourceRefs);
 if(!c||!names.includes(norm(card?.name))||!reviewedSpellCandidates(card,options.catalog).some(r=>Number(r.attributes?.livello)===2))return null;
 const feature=classFeatures(a,options.sourceRefs).find(f=>f.id==="ki"),pool=featurePool(a,feature);
 return {feature,pool,available:Math.floor(pool.available/2),total:Math.floor(pool.total/2),cost:2};
}
export function shadowCantrip(a,card,options={}){
 return Boolean(shadowMonk(a,options.sourceRefs)&&norm(card?.name)==="illusione minore"&&reviewedSpellCandidates(card,options.catalog).some(r=>Number(r.attributes?.livello)===0));
}
export function shadowState(a){
 const s=a.ombra_monaco_gioco;
 if(s==null)return {version:1,cloak:false,lastDestination:null,lastIncoming:null};
 if(s.version!==1||typeof s.cloak!=="boolean"||s.lastDestination!==null&&(!text(s.lastDestination.name)||!meters(s.lastDestination.distance,18)))throw Error("Registro Via dell’Ombra non riconosciuto.");
 return s;
}
export function shadowStep(a,{origin,destinationLight,destination,distance,visible,unoccupied}={},refs=[]){
 if(!able(a,refs)||shadowMonk(a,refs).level<6||actionBlock(a,"bonus")||!dark(origin)||!dark(destinationLight)||!text(destination)||!meters(distance,18)||visible!==true||unoccupied!==true)throw Error("Passo dell’Ombra: luce fioca o oscurità in origine e destinazione, spazio visibile e libero entro 18 m, azione bonus.");
 const s=shadowState(a),p=consumeTurnAction(a,"bonus");
 return {turno_gioco:{...p.turno_gioco,shadowStep:true},ombra_monaco_gioco:{...s,lastDestination:{name:destination.trim(),distance:Number(distance)}}};
}
export function shadowStepAdvantage(a,mode,channel,external,refs=[]){
 return Boolean(able(a,refs)&&shadowMonk(a,refs).level>=6&&turnState(a).shadowStep===true&&mode==="melee"&&(channel!=="reaction"||external===false));
}
export function shadowCloak(a,refs=[]){return Boolean(shadowMonk(a,refs)?.level>=11&&shadowState(a).cloak&&!activePolymorph(a));}
export function startShadowCloak(a,light,refs=[]){
 if(!able(a,refs)||shadowMonk(a,refs).level<11||shadowCloak(a,refs)||actionBlock(a,"action")||!dark(light))throw Error("Mantello d’Ombra: azione in luce fioca o oscurità.");
 return {...consumeTurnAction(a,"action"),ombra_monaco_gioco:{...shadowState(a),cloak:true}};
}
export function endShadowCloak(a,refs=[]){return shadowCloak(a,refs)?{ombra_monaco_gioco:{...shadowState(a),cloak:false}}:{};}
export function shadowCloakAdvantage(a,seen,refs=[]){return Boolean(shadowCloak(a,refs)&&seen!==true);}
export function opportunistAvailable(a,refs=[]){return Boolean(able(a,refs)&&shadowMonk(a,refs).level>=17&&!actionBlock(a,"reaction"));}
export function validateShadowOpportunist(a,{target,distance,hitByOther}={},refs=[]){
 if(!opportunistAvailable(a,refs)||!text(target)||!meters(distance,1.5)||hitByOther!==true)throw Error("Opportunista richiede una creatura entro 1,5 m appena colpita dall’attacco di un’altra creatura.");
}

export function shadowIncoming(a,{target,seen=false,roll,second="",modifier,externalMode="normal",criticalAt=20,attackerVisible}={},refs=[],dynamic){
 const dc=combatArmorClass(a,refs,dynamic),d20=Number(roll),bonus=Number(modifier),extra=Number(second);
 if(!shadowCloak(a,refs)||!text(target)||typeof seen!=="boolean"||String(roll??"").trim()===""||!Number.isInteger(d20)||d20<1||d20>20||String(modifier??"").trim()===""||!Number.isInteger(bonus)||Math.abs(bonus)>50||!dc||!["normal","advantage","disadvantage"].includes(externalMode)||![19,20].includes(criticalAt))throw Error("Registra il tiro reale contro il Mantello d’Ombra.");
 const {mode,dodge}=defensiveIncomingMode(a,{attackerVisible,externalMode,imposedDisadvantage:!seen},refs,dynamic);
 if(mode!=="normal"&&(!Number.isInteger(extra)||extra<1||extra>20))throw Error("Registra entrambi i d20 effettivi.");
 const selected=mode==="advantage"?Math.max(d20,extra):mode==="disadvantage"?Math.min(d20,extra):d20,total=selected+bonus,outcome=selected===1?"miss":selected>=criticalAt?"critical":total>=dc?"hit":"miss";
 return {ombra_monaco_gioco:{...shadowState(a),lastIncoming:{target:target.trim(),seen,mode,total,dc,outcome,...(dodge?{dodge:true}:{})}}};
}
