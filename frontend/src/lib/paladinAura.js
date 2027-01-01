import {gameClassContexts,rageBeyondDeathActive} from "./classFeatures";
import {samuraiConscious} from "./samuraiDeath";
import {activePolymorph} from "./shapechanger";
import {turnState} from "./turnActions";
import {normalizeRuleName as norm} from "./transformationState";
// 2014 Basic Rules, Paladin Aura of Protection / Aura of Courage:
// https://www.dndbeyond.com/sources/dnd/basic-rules-2014/classes
// Auras depend on the Paladin's own class level and consciousness; they do
// not cost an action/reaction, are not concentration, and same-named auras
// do not stack. Other creatures' state stays in the player's actual table.
const integer=(v,min,max)=>/^-?\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const name=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
const distance=v=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0?Number(v):null;
const unconscious=new Set(["incosciente","privo di sensi","priva di sensi","unconscious","morto","morta","dead"]);
export function paladinConscious(a,refs=[]){
 try{return a.tiri_salvezza_morte?.status!=="dead"&&!activePolymorph(a)&&!(a.effetti_attivi??[]).some(r=>r.kind==="condition"&&unconscious.has(norm(r.name)))&&(String(a.pf_attuali)!=="0"||rageBeyondDeathActive(a,refs)||samuraiConscious(a,refs));}catch{return false;}
}
export function paladinAuraInfo(a,refs=[],dynamic){
 const c=gameClassContexts(a,refs).find(c=>c.id==="paladin"&&c.edition==="2014"&&c.level>=6);
 if(!c)return null;
 const score=integer(dynamic?.status==="ready"?dynamic.scores?.car??a.car:a.car,1,30),conscious=paladinConscious(a,refs);
 return {level:c.level,range:c.level>=18?9:3,conscious,bonus:score===null?null:Math.max(1,Math.floor((score-10)/2)),courage:c.level>=10,devotion:c.level>=7&&["giuramento di dedizione","giuramento di devozione","oath of devotion"].includes(c.sub)};
}
export function paladinAuraBonus(a,refs=[],dynamic){const p=paladinAuraInfo(a,refs,dynamic);return p?.conscious?p.bonus??0:0;}
export function paladinCourageActive(a,refs=[]){const p=paladinAuraInfo(a,refs);return Boolean(p?.conscious&&p.courage);}
export function paladinAllySave(a,{target,meters,friendly,against="other",first,second,modifier,dc,mode="normal",otherAura=0}={},refs=[],dynamic){
 const p=paladinAuraInfo(a,refs,dynamic),d=distance(meters);
 if(!p?.conscious||!name(target)||friendly!==true||d===null||d>p.range||!["other","fear","charm"].includes(against))throw Error("Aura del Paladino: creatura amica entro la portata, mentre il Paladino è cosciente.");
 const round=turnState(a).round;
 if(against==="fear"&&p.courage||against==="charm"&&p.devotion)return {aura_paladino_gioco:{version:1,last:{target:target.trim(),distance:d,range:p.range,against,immune:true,round}}};
 const one=integer(first,1,20),two=integer(second,1,20),base=integer(modifier,-30,99),cd=integer(dc,1,99),other=integer(otherAura,0,10);
 if(p.bonus===null||one===null||base===null||cd===null||other===null||!["normal","advantage","disadvantage"].includes(mode)||mode!=="normal"&&two===null)throw Error("Registra il TS effettivo con d20, modificatore senza aura, CD e l'eventuale altra Aura di Protezione.");
 const natural=mode==="advantage"?Math.max(one,two):mode==="disadvantage"?Math.min(one,two):one,bonus=Math.max(p.bonus,other),total=natural+base+bonus;
 return {aura_paladino_gioco:{version:1,last:{target:target.trim(),distance:d,range:p.range,against,immune:false,mode,natural,modifier:base,ownBonus:p.bonus,otherBonus:other,bonus,total,dc:cd,success:total>=cd,round}}};
}
export function paladinAuraLast(a){
 const s=a.aura_paladino_gioco;if(s==null)return null;const p=s.last;
 if(s.version!==1||!p||!name(p.target)||![3,9].includes(p.range)||distance(p.distance)===null||p.distance>p.range||!["other","fear","charm"].includes(p.against)||typeof p.immune!=="boolean"||integer(p.round,1,999999)===null)throw Error("Registro Aura del Paladino non riconosciuto.");
 if(p.immune){if(!["fear","charm"].includes(p.against))throw Error("Immunità dell'aura non riconosciuta.");return p;}
 if(!["normal","advantage","disadvantage"].includes(p.mode)||integer(p.natural,1,20)===null||integer(p.modifier,-30,99)===null||integer(p.ownBonus,1,10)===null||integer(p.otherBonus,0,10)===null||p.bonus!==Math.max(p.ownBonus,p.otherBonus)||p.total!==p.natural+p.modifier+p.bonus||integer(p.dc,1,99)===null||p.success!==(p.total>=p.dc))throw Error("Tiro salvezza dell'aura non riconosciuto.");
 return p;
}
