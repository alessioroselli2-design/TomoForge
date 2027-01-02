import {racialTalent} from "./racialTalentRules";
import {halfOrc2014,classFeatures,featurePool,adjustClassPool,classIncapacitated} from "./classFeatures";
import {turnState,actionBlock} from "./turnActions";
// Owner's Xanathar 2014, p.75: extra damage die on a successful simple or
// martial weapon attack, plus the independent reaction after Relentless Endurance.
export function orcishFuryInfo(a,refs=[]){
 if(!halfOrc2014(a,refs)||!racialTalent(a,"orcish-fury",refs))return null;
 const feature=classFeatures(a,refs).find(r=>r.id==="orcish-fury");return feature?{feature,pool:featurePool(a,feature)}:null;
}
export function orcFuryReactionAvailable(a,refs=[]){
 return Boolean(halfOrc2014(a,refs)&&racialTalent(a,"orcish-fury",refs)&&turnState(a).orcFuryReaction===true&&!classIncapacitated(a)&&!actionBlock(a,"reaction"));
}
export function orcFuryDamagePlan(a,weapon,profile,outcome,refs=[]){
 const info=orcishFuryInfo(a,refs);
 if(!info?.pool.available||classIncapacitated(a)||!["hit","critical"].includes(outcome)||!weapon||!/^(semplice|guerra)_(mischia|distanza)$/.test(weapon.category??"")||!Number.isInteger(profile?.die)||profile.die<2||profile.die>100||typeof profile.damageType!=="string"||!profile.damageType)return null;
 return {...info,die:profile.die,count:outcome==="critical"?2:1,type:profile.damageType};
}
export function orcFuryDamage(a,weapon,profile,outcome,rolls,refs=[]){
 const info=orcFuryDamagePlan(a,weapon,profile,outcome,refs);
 if(!info||!Array.isArray(rolls)||rolls.length!==info.count||rolls.some(r=>!Number.isInteger(r)||r<1||r>info.die))throw Error("Furia Orchesca: un dado dell’arma aggiuntivo dopo un colpo riuscito; raddoppia i dadi al critico. Serve un utilizzo disponibile.");
 return {patch:adjustClassPool(a,info.feature,1),event:{die:info.die,rolls:[...rolls],total:rolls.reduce((x,y)=>x+y,0),type:info.type}};
}
