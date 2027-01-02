import {gameClassContexts} from "./classFeatures";
import {activePolymorph} from "./shapechanger";
import {turnState} from "./turnActions";
import {normalizeRuleName as norm} from "./transformationState";
// 2014 Basic Rules, Rogue Blindsense, level 14. Location is not visual
// perception: it does not remove unseen-target attack disadvantage or allow
// a spell that requires a target you can see.
// https://www.dndbeyond.com/sources/dnd/basic-rules-2014/classes
export function rogueBlindsenseAvailable(a,refs=[]){try{return gameClassContexts(a,refs).some(c=>c.id==="rogue"&&c.edition==="2014"&&c.level>=14)&&!activePolymorph(a);}catch{return false;}}
const hearingLost=new Set(["assordato","assordata","sordo","sorda","deafened","incosciente","privo di sensi","priva di sensi","unconscious","pietrificato","pietrificata","petrified","silenzio","silence","morto","morta","dead"]);
const text=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
const dist=v=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=1000?Number(v):null;
export function rogueBlindsenseHearing(a){return String(a.pf_attuali)!=="0"&&a.tiri_salvezza_morte?.status!=="dead"&&!(a.effetti_attivi??[]).some(r=>r.kind==="condition"&&hearingLost.has(norm(r.name)));}
export function rogueBlindsenseLocate(a,{target,meters,hidden,invisible,canHear}={},refs=[]){
 const d=dist(meters);
 if(!rogueBlindsenseAvailable(a,refs)||!text(target)||d===null||typeof hidden!=="boolean"||typeof invisible!=="boolean"||typeof canHear!=="boolean")throw Error("Percezione Cieca: registra la creatura effettiva, la distanza, il nascondimento/invisibilità e la possibilità di udire.");
 const hearing=canHear&&rogueBlindsenseHearing(a);
 return {percezione_cieca_gioco:{version:1,last:{target:target.trim(),distance:d,hidden,invisible,hearing,located:hearing&&d<=3&&(hidden||invisible),round:turnState(a).round}}};
}
export function rogueBlindsenseLast(a){
 const s=a.percezione_cieca_gioco;if(s==null)return null;const p=s.last;
 if(s.version!==1||!p||!text(p.target)||dist(p.distance)===null||typeof p.hidden!=="boolean"||typeof p.invisible!=="boolean"||typeof p.hearing!=="boolean"||p.located!==(p.hearing&&p.distance<=3&&(p.hidden||p.invisible))||!Number.isInteger(p.round)||p.round<1||p.round>999999)throw Error("Registro Percezione Cieca non riconosciuto.");
 return p;
}
