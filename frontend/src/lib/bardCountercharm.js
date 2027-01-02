import {classIncapacitated,classState,gameClassContexts} from "./classFeatures";
import {activePolymorph} from "./shapechanger";
import {normalizeRuleName as norm} from "./transformationState";
import {turnState} from "./turnActions";
// PHB 2014 p.54: countercharm grants advantage against charm/fear, to
// self and friendly creatures within 9 m that can hear; performance ends
// on incapacity, actual silence or voluntary termination.
export const countercharmSilenceCondition=name=>["silenzio","silence","ammutolito","ammutolita","muto","muta"].includes(norm(name));
export const countercharmSilenced=a=>(a.effetti_attivi??[]).some(r=>r.kind==="condition"&&countercharmSilenceCondition(r.name));
export function countercharmActive(a,refs=[]){
 return Boolean(gameClassContexts(a,refs).some(c=>c.id==="bard"&&c.edition==="2014"&&c.level>=6)&&classState(a).active.countercharm&&!classIncapacitated(a)&&!countercharmSilenced(a)&&!activePolymorph(a));
}
const integer=(v,lo,hi)=>/^-?\d+$/.test(String(v??"").trim())&&Number(v)>=lo&&Number(v)<=hi?Number(v):null;
export function countercharmAllySave(a,{target,distance,friendly,heard,against,first,second,modifier,dc,externalMode}={},refs=[]){
 const d=String(distance??"").trim()!==""?Number(distance):NaN,m=integer(modifier,-30,99),cd=integer(dc,1,99),one=integer(first,1,20),two=integer(second,1,20);
 if(!countercharmActive(a,refs)||typeof target!=="string"||!target.trim()||target.trim().length>100||!Number.isFinite(d)||d<0||d>9||friendly!==true||heard!==true||!["charm","fear"].includes(against)||!["normal","advantage","disadvantage"].includes(externalMode)||one===null||m===null||cd===null||externalMode!=="disadvantage"&&two===null)throw Error("Controfascino: creatura amica entro 9 m che sente l'esibizione, TS reale contro fascino o paura.");
 const mode=externalMode==="disadvantage"?"normal":"advantage",natural=mode==="normal"?one:Math.max(one,two),total=natural+m;
 return {controfascino_gioco:{version:1,last:{target:target.trim(),against,distance:d,mode,natural,total,dc:cd,success:total>=cd,round:turnState(a).round}}};
}
