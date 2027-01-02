import {gameClassContexts,classFeatures,featurePool,adjustClassPool,classIncapacitated} from "./classFeatures";
import {activePolymorph} from "./shapechanger";
import {turnState} from "./turnActions";
// 2014 PHB Rogue 20: a real missed attack against a target in range becomes
// a hit, not a natural 20. The same once/rest pool covers a failed ability
// check treated as 20; no action/reaction is spent merely to correct it.
// https://www.dndbeyond.com/sources/dnd/basic-rules-2014/classes
export function strokeLuckFeature(a,refs=[]){
 if(!gameClassContexts(a,refs).some(c=>c.id==="rogue"&&c.edition==="2014"&&c.level===20)||classIncapacitated(a)||activePolymorph(a))return null;
 const f=classFeatures(a,refs).find(r=>r.id==="stroke-luck");
 try{return f&&featurePool(a,f).available>0?f:null;}catch{return null;}
}
export function strokeLuckAttackPlan(a,{outcome,withinRange}={},refs=[]){
 const f=strokeLuckFeature(a,refs);
 if(!f||outcome!=="miss"||withinRange!==true)throw Error("Colpo di Fortuna: attacco effettivamente mancato, bersaglio entro portata e utilizzo disponibile.");
 return {feature:f,event:{originalOutcome:"miss",withinRange:true}};
}
export function strokeLuckAttackPatch(a,input,refs=[]){const p=strokeLuckAttackPlan(a,input,refs);return adjustClassPool(a,p.feature,1);}
export function validStrokeLuckAttack(r){return Boolean(r.strokeLuck&&r.strokeLuck.originalOutcome==="miss"&&r.strokeLuck.withinRange===true&&["hit","critical"].includes(r.outcome));}
// Fallback for an actual attack the current in-sheet attack engine cannot
// represent (such as one ray of a multi-target spell or a special table
// action). Record the real event and shared reserve, not another action,
// an invented damage roll, or a duplicate attack ledger entry.
export function recordStrokeLuckTableAttack(a,{target,attack,outcome,withinRange,notRecorded}={},refs=[]){
 if(typeof target!=="string"||!target.trim()||target.trim().length>100||typeof attack!=="string"||!attack.trim()||attack.trim().length>100||notRecorded!==true)throw Error("Registra il bersaglio e l’attacco reale non ancora registrato nella scheda.");
 const p=strokeLuckAttackPatch(a,{outcome,withinRange},refs);
 return {...p,colpo_fortuna_gioco:{version:1,last:{target:target.trim(),attack:attack.trim(),outcome:"hit",originalOutcome:"miss",withinRange:true,round:turnState(a).round}}};
}

export function strokeLuckTableLast(a){const s=a.colpo_fortuna_gioco;if(s==null)return null;const p=s.last;if(s.version!==1||!p||typeof p.target!=="string"||!p.target.trim()||p.target.length>100||typeof p.attack!=="string"||!p.attack.trim()||p.attack.length>100||p.outcome!=="hit"||p.originalOutcome!=="miss"||p.withinRange!==true||!Number.isInteger(p.round)||p.round<1||p.round>999999)throw Error("Registro Colpo di Fortuna al tavolo non riconosciuto.");return p;}
