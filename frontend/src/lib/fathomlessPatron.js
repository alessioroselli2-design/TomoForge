import {gameClassContexts,classIncapacitated} from "./classFeatures";
import {turnState,actionBlock,consumeTurnAction} from "./turnActions";
import {activePolymorph} from "./shapechanger";
import {normalizeRuleName as norm} from "./transformationState";
import {reviewedSpellCandidates} from "./verifiedSpellMechanics";
const int=(v,min,max)=>String(v??"").trim()!==""&&Number.isInteger(Number(v))&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
const dist=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const able=a=>!classIncapacitated(a)&&!activePolymorph(a);
const pb=a=>2+Math.floor((Number(a.livello)-1)/4);
export const fathomlessPatron=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="warlock"&&c.edition==="2014"&&["l'insondabile","l’insondabile","fathomless","the fathomless"].includes(c.sub))??null;
const empty=()=>({version:1,used:0,tentacle:null,plungeUsed:false,last:null});
export function fathomlessState(a){
 const s=a.patrono_insondabile_gioco;if(s==null)return empty();
 if(s.version!==1||int(s.used,0,6)===null||typeof s.plungeUsed!=="boolean"||s.tentacle!==null&&(!text(s.tentacle.position)||int(s.tentacle.remaining,1,10)===null))throw Error("Registro Patrono Insondabile non riconosciuto.");return s;
}
export function fathomlessInfo(a,refs=[]){
 const c=fathomlessPatron(a,refs);if(!c)return null;const s=fathomlessState(a),cha=int(a.car,1,30);
 return {level:c.level,state:s,available:Math.max(0,pb(a)-s.used),dice:c.level>=10?2:1,attack:cha===null?null:pb(a)+Math.floor((cha-10)/2),swim:12};
}
export function tentacleAttack(a,{create,position,distance,visible,move=0,target,targetDistance,natural,ac,roll,advantage="normal",second}={},refs=[]){
 const p=fathomlessInfo(a,refs),s=p?.state,first=int(natural,1,20),extra=int(second,1,20),ca=int(ac,1,60),attacks=String(target??"").trim()!=="";
 if(!p||!able(a)||p.attack===null||actionBlock(a,"bonus")||typeof create!=="boolean"||create&&(!p.available||!text(position)||!dist(distance,18)||visible!==true)||!create&&(!s.tentacle||!dist(move,9)||Number(move)>0&&!text(position))||attacks&&(!text(target)||!dist(targetDistance,3)||first===null||ca===null||!["normal","advantage","disadvantage"].includes(advantage)||advantage!=="normal"&&extra===null))throw Error("Tentacolo: azione bonus, spazio visibile entro 18 m alla creazione, oppure movimento fino a 9 m; creatura entro 3 m, d20 e CA.");
 const d20=!attacks?0:advantage==="advantage"?Math.max(first,extra):advantage==="disadvantage"?Math.min(first,extra):first,total=d20+p.attack,hit=attacks&&(d20===20||d20!==1&&total>=ca),dice=p.dice*(d20===20?2:1),damage=hit?int(roll,dice,dice*8):0;
 if(damage===null)throw Error("Registra "+dice+"d8 effettivi.");
 const tentacle=create?{position:position.trim(),remaining:10}:{...s.tentacle,position:Number(move)>0?position.trim():s.tentacle.position};
 return {...consumeTurnAction(a,"bonus"),patrono_insondabile_gioco:{...s,used:s.used+(create?1:0),tentacle,last:attacks?{kind:"attack",target:target.trim(),natural:d20,total,hit,damage,type:"freddo",speedPenalty:hit?3:0}:{kind:"move",position:tentacle.position}}};
}
export function guardianCoilAvailable(a,refs=[]){const p=fathomlessInfo(a,refs);return Boolean(p?.level>=6&&p.state.tentacle&&able(a)&&!actionBlock(a,"reaction"));}
export function guardianCoil(a,{target,self,distance,visible,received,damage,roll}={},refs=[]){
 const p=fathomlessInfo(a,refs),amount=int(damage,1,9999),die=p?int(roll,p.dice,p.dice*8):null;
 if(!guardianCoilAvailable(a,refs)||!text(target)||typeof self!=="boolean"||!dist(distance,3)||!self&&visible!==true||received!==true||amount===null||die===null)throw Error("Spirale Guardiana: danno effettivo a te o creatura visibile entro 3 m dal tentacolo; reazione e dadi validi.");
 const reduced=Math.max(0,amount-die);
 return {damage:reduced,patch:{...consumeTurnAction(a,"reaction"),patrono_insondabile_gioco:{...p.state,lastCoil:{target:target.trim(),amount,roll:die,reduced}}}};
}
export function fathomlessPlunge(a,{destination,miles,known,waterSize,guests=[]}={},refs=[]){
 const p=fathomlessInfo(a,refs);
 if(!p||p.level<14||p.state.plungeUsed||!able(a)||actionBlock(a,"action")||!text(destination)||!dist(miles,1)||known!==true||waterSize!==true||!Array.isArray(guests)||guests.length>5||new Set(guests.map(r=>norm(r.name))).size!==guests.length||guests.some(r=>!text(r.name)||!dist(r.distance,9)||r.willing!==true))throw Error("Immersione Insondabile: azione, luogo acquatico conosciuto entro 1 miglio (pozza almeno 1,5 m quadrati), fino a cinque creature consenzienti entro 9 m.");
 return {...consumeTurnAction(a,"action"),patrono_insondabile_gioco:{...p.state,plungeUsed:true,lastPlunge:{destination:destination.trim(),miles:Number(miles),guests:guests.map(r=>r.name.trim())}}};
}
export function fathomlessEvard(a,card,options={}){
 const c=fathomlessPatron(a,options.sourceRefs);
 return Boolean(c?.level>=10&&["tentacoli neri di evard","evard s black tentacles","evards black tentacles"].includes(norm(card?.name).replace(/[’']/g," "))&&/^4(?:\s*°)?(?:\s*livello)?$/.test(String(card?.attributes?.livello??"").trim())&&reviewedSpellCandidates(card,options.catalog).length);
}
export function elapseFathomless(a,rounds,rest=""){
 if(a.patrono_insondabile_gioco==null)return {};const s=fathomlessState(a);
 return {patrono_insondabile_gioco:{...s,last:s.last?.kind==="attack"?{...s.last,speedPenalty:0}:s.last,used:rest==="lungo"?0:s.used,plungeUsed:rest?false:s.plungeUsed,tentacle:s.tentacle?.remaining>rounds?{...s.tentacle,remaining:s.tentacle.remaining-rounds}:null}};
}
