import {gameClassContexts,classIncapacitated,classFeatures,featurePool,adjustClassPool} from "./classFeatures";
import {turnState,actionBlock,consumeTurnAction} from "./turnActions";
import {normalizeRuleName as norm} from "./transformationState";
import {activePolymorph} from "./shapechanger";
import {activeWildForm} from "./wildShapeRules";
import {attackLedger} from "./combatActions";
import {liveCheckScore} from "./wildChecks";
// Owner Tasha SHA 3265347cd656a82ce6401ad79962b2dbbda6156a5866c488473211fb89e2f71e,
// physical 57–59 (printed 56–58).
export const astralMonk=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="monk"&&c.edition==="2014"&&c.level>=3&&["via del se astrale","way of the astral self"].includes(c.sub))??null;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
const int=(v,min,max)=>String(v??"").trim()!==""&&Number.isInteger(Number(v))&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const distance=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const empty=()=>({version:1,arms:0,face:0,awakened:0,last:null});
const patch=s=>({se_astrale_gioco:s});
export function astralState(a){const s=a.se_astrale_gioco;if(s==null)return empty();if(s.version!==1||["arms","face","awakened"].some(k=>!Number.isInteger(s[k])||s[k]<0||s[k]>999999)||s.awakened>Math.min(s.arms,s.face))throw Error("Registro Sé Astrale non riconosciuto.");return s;}
function astralAble(a,refs=[]){return Boolean(astralMonk(a,refs)&&!classIncapacitated(a)&&!activePolymorph(a)&&!activeWildForm(a));}
export const astralArms=(a,refs=[])=>astralAble(a,refs)&&astralState(a).arms>turnState(a).round;
export const astralFace=(a,refs=[])=>astralAble(a,refs)&&astralMonk(a,refs).level>=6&&astralState(a).face>turnState(a).round;
export const astralBody=(a,refs=[])=>astralMonk(a,refs)?.level>=11&&astralArms(a,refs)&&astralFace(a,refs);
export const astralAwakened=(a,refs=[])=>astralMonk(a,refs)?.level>=17&&astralBody(a,refs)&&astralState(a).awakened>turnState(a).round;
export const astralAC=(a,refs=[])=>astralAwakened(a,refs)?2:0;
export const astralDie=(a,refs=[])=>{const level=astralMonk(a,refs)?.level??0;return level>=17?10:level>=11?8:level>=5?6:4;};
export const astralKi=(a,refs=[])=>{const f=classFeatures(a,refs).find(r=>r.id==="ki");return f?{feature:f,pool:featurePool(a,f)}:null;};
export function astralDC(a,refs=[],dynamic){const wis=int(liveCheckScore(a,"sag",dynamic),1,30),level=int(a.livello,1,20);return astralMonk(a,refs)&&wis!==null&&level!==null?10+Math.floor((level-1)/4)+Math.floor((wis-10)/2):null;}
export function activateAstral(a,{kind,targets=[],rolls=[]}={},refs=[],dynamic){
 const c=astralMonk(a,refs),k=astralKi(a,refs),round=turnState(a).round,cost=({arms:1,face:1,both:2,awakened:5})[kind],min=({arms:3,face:6,both:6,awakened:17})[kind],summonArms=["arms","both","awakened"].includes(kind),summonFace=["face","both","awakened"].includes(kind);
 if(!astralAble(a,refs)||!cost||c.level<min||!k||k.pool.available<cost||actionBlock(a,"bonus")||round+100>999999||!Array.isArray(targets)||targets.length>40||!Array.isArray(rolls)||!summonArms&&(targets.length||rolls.length))throw Error("Evocazione del Sé Astrale non disponibile: livello, azione bonus e Ki.");
 const names=new Set(),dc=astralDC(a,refs,dynamic),die=astralDie(a,refs);
 const resolved=targets.map(t=>{
  const name=norm(t.name),one=int(t.d1,1,20),two=int(t.d2,1,20),modifier=int(t.modifier,-30,30),mode=t.mode??"normal";
  if(!text(t.name)||names.has(name)||!distance(t.distance,3)||t.visible!==true||one===null||modifier===null||dc===null||!["normal","advantage","disadvantage"].includes(mode)||mode!=="normal"&&two===null)throw Error("Braccia Astrali: creature distinte e visibili entro 3 m, TS Destrezza effettivo.");
  names.add(name);const total=(mode==="advantage"?Math.max(one,two):mode==="disadvantage"?Math.min(one,two):one)+modifier;return {name:t.name.trim(),total,dc,success:total>=dc};
 });
 const failures=resolved.some(t=>!t.success);if(failures&&(rolls.length!==2||rolls.some(x=>int(x,1,die)===null))||!failures&&rolls.length)throw Error("Registra i due d"+die+" effettivi se almeno un TS fallisce.");
 const damage=rolls.reduce((n,x)=>n+Number(x),0),s=astralState(a);
 return {...consumeTurnAction(a,"bonus"),...adjustClassPool(a,k.feature,cost),...patch({...s,arms:summonArms?round+100:s.arms,face:summonFace?round+100:s.face,awakened:kind==="awakened"?round+100:s.awakened,last:{kind,targets:resolved.map(t=>({...t,damage:t.success?0:damage,type:"forza"}))}})};
}
export function endAstral(a){if(a.se_astrale_gioco==null)return {};return patch({...astralState(a),arms:0,face:0,awakened:0});}
export function astralAttackAvailable(a,w,mode,use,refs=[]){return Boolean(use===true&&!w&&mode==="melee"&&astralArms(a,refs));}
export const astralReach=(a,input={},refs=[])=>input.astralArms===true&&astralArms(a,refs)&&!(input.channel==="reaction"&&input.reactionOutside===true)?1.5:0;
export function astralEmpoweredAvailable(a,{outside=false}={},refs=[]){
 return Boolean(astralBody(a,refs)&&!attackLedger(a).some(r=>r.astralEmpowered&&Boolean(r.reactionOutside)===outside));
}
export function astralEmpoweredDamage(a,input,outcome,refs=[]){
 if(input.astralRolls==null)return null;
 const n=outcome==="critical"?2:1,die=astralDie(a,refs),outside=input.channel==="reaction"&&input.reactionOutside===true;
 if(!input.astralArms||outcome==="miss"||!astralEmpoweredAvailable(a,{outside},refs)||!Array.isArray(input.astralRolls)||input.astralRolls.length!==n||input.astralRolls.some(v=>int(v,1,die)===null))throw Error("Braccia Potenziate: un colpo astrale riuscito per turno, "+n+"d"+die+" effettivi.");
 return {dice:n,die,total:input.astralRolls.reduce((x,v)=>x+Number(v),0),type:"forza"};
}
export const astralCheckAbility=(a,kind,key,use,refs=[])=>use===true&&astralArms(a,refs)&&key==="for"&&kind!=="initiative"?"sag":key;
export const astralSpiritAdvantage=(a,kind,skill,refs=[])=>astralFace(a,refs)&&kind==="skill"&&["intuizione","intimidire"].includes(norm(skill));
export const astralDeflectTypes=["acido","freddo","fuoco","forza","fulmine","tuono"];
export const astralDeflectAvailable=(a,refs=[])=>astralBody(a,refs)&&!actionBlock(a,"reaction");
export function astralDeflect(a,{type,damage,roll}={},refs=[],dynamic){
 const n=int(damage,1,9999),die=int(roll,1,10),wis=int(liveCheckScore(a,"sag",dynamic),1,30);
 if(!astralDeflectAvailable(a,refs)||!astralDeflectTypes.includes(norm(type))||n===null||die===null||wis===null)throw Error("Deviare Energia: reazione a danno ammesso e d10 effettivo.");
 const reduction=Math.max(1,die+Math.floor((wis-10)/2));return {patch:consumeTurnAction(a,"reaction"),damage:Math.max(0,n-reduction),reduction};
}
