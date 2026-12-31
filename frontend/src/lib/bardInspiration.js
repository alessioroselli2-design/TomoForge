import {gameClassContexts,classIncapacitated,classFeatures,featurePool,adjustClassPool,spellClassCandidates} from "./classFeatures";
import {turnState,actionBlock,consumeTurnAction} from "./turnActions";
import {normalizeRuleName as norm} from "./transformationState";
import {activePolymorph} from "./shapechanger";
import {reviewedSpellCandidates} from "./verifiedSpellMechanics";
export const bardContext=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="bard"&&c.edition==="2014")??null;
export const valorBard=(a,refs=[])=>{const c=bardContext(a,refs);return c?.level>=3&&["collegio del valore","college of valor"].includes(c.sub)?c:null;};
const text=v=>typeof v==="string"&&v.trim().length>0&&v.length<=100;
const meters=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const int=(v,min,max)=>/^-?\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
export const bardDie=l=>l>=15?12:l>=10?10:l>=5?8:6;
export function inspirationState(a){
 const s=a.ispirazione_bardica_gioco;
 if(s==null)return {version:1,grants:[],last:null};
 if(s.version!==1||!Array.isArray(s.grants)||s.grants.length>100||s.grants.some(r=>!text(r.target)||![6,8,10,12].includes(r.die)||!Number.isInteger(r.rounds)||r.rounds<1||r.rounds>100||typeof r.combat!=="boolean")||new Set(s.grants.map(r=>norm(r.target))).size!==s.grants.length)throw Error("Registro Ispirazione Bardica non riconosciuto.");
 return s;
}
export function inspirationInfo(a,refs=[]){
 const c=bardContext(a,refs);if(!c)return null;
 const feature=classFeatures(a,refs).find(f=>f.id==="inspiration"),pool=featurePool(a,feature);
 return {c,feature,pool,die:bardDie(c.level),combat:Boolean(valorBard(a,refs)),state:inspirationState(a)};
}
export function grantBardInspiration(a,{target,distance,hears,otherCreature,noExistingDie}={},refs=[]){
 const info=inspirationInfo(a,refs);
 if(!info?.pool.available||classIncapacitated(a)||activePolymorph(a)||actionBlock(a,"bonus")||!text(target)||!meters(distance,18)||hears!==true||otherCreature!==true||noExistingDie!==true||info.state.grants.length>=100||info.state.grants.some(r=>norm(r.target)===norm(target)))throw Error("Ispirazione Bardica: altra creatura che ti sente entro 18 m, senza un dado di Ispirazione già attivo, azione bonus.");
 return {...consumeTurnAction(a,"bonus"),...adjustClassPool(a,info.feature,1),ispirazione_bardica_gioco:{...info.state,grants:[...info.state.grants,{target:target.trim(),die:info.die,rounds:100,combat:info.combat}]}};
}
export function useBardInspiration(a,{target,kind,roll,baseTotal,dc="",beforeOutcome=false,allyReaction=false,weaponDamage=false,naturalRoll=""}={},refs=[]){
 const s=inspirationState(a),grant=s.grants.find(r=>norm(r.target)===norm(target)),die=int(roll,1,grant?.die??0),base=int(baseTotal,-30,9999),difficulty=dc===""?null:int(dc,1,9999);
 if(!grant||!bardContext(a,refs)||die===null||base===null||!["check","save","attack","damage","ac"].includes(kind)||["damage","ac"].includes(kind)&&!grant.combat||kind==="damage"&&(weaponDamage!==true||base<0)||kind==="ac"&&(allyReaction!==true||beforeOutcome!==true||base<1)||["check","save","attack"].includes(kind)&&beforeOutcome!==true||dc!==""&&difficulty===null)throw Error("Registra l’utilizzo reale del dado ricevuto; per il Valore valgono anche danno dell’arma e CA con la reazione del destinatario.");
 const natural=int(naturalRoll,1,20);if(["attack","ac"].includes(kind)&&natural===null)throw Error("Registra anche il d20 naturale del tiro per colpire.");
 const total=base+die,success=difficulty===null?null:kind==="ac"?natural===1||natural!==20&&total>difficulty:kind==="attack"?natural===20||natural!==1&&total>=difficulty:kind==="damage"?null:total>=difficulty;
 const last={target:grant.target,kind,die,base,total,dc:difficulty,...(natural!==null?{natural}:{}),...(success!==null?{success}:{})};
 return {ispirazione_bardica_gioco:{...s,grants:s.grants.filter(r=>r!==grant),last}};
}
export function elapseBardInspiration(a,rounds){
 if(a.ispirazione_bardica_gioco==null)return {};
 const s=inspirationState(a);
 if(!Number.isInteger(rounds)||rounds<0)throw Error("Durata Ispirazione non riconosciuta.");
 return {ispirazione_bardica_gioco:{...s,grants:s.grants.filter(r=>r.rounds>rounds).map(r=>({...r,rounds:r.rounds-rounds}))}};
}
export function dismissBardInspiration(a,target){
 const s=inspirationState(a),g=s.grants.find(r=>norm(r.target)===norm(target));if(!g)throw Error("Dado non più attivo.");
 return {ispirazione_bardica_gioco:{...s,grants:s.grants.filter(r=>r!==g)}};
}
export function valorMagicCasters(a,card,level,options={}){
 if(!(valorBard(a,options.sourceRefs)?.level>=14)||!reviewedSpellCandidates(card,options.catalog).length)return [];
 return spellClassCandidates(a,card,level,options).filter(c=>c.maxKnownLevel>=level);
}
export function valorBattleMagic(a,card,level,options={},time){
 if(!(valorBard(a,options.sourceRefs)?.level>=14)||time?.kind!=="action"||options.ritual||options.invocation||options.arcanum||options.specialCast||options.bladesingerCantrip)return null;
 const candidates=valorMagicCasters(a,card,level,options);
 if(!candidates.some(c=>c.id==="bard"))return null;
 const selected=options.valorCaster??(candidates.length===1?"bard":"");
 if(!selected)throw Error("Scegli la classe effettiva usata per lanciare questo incantesimo.");
 if(!candidates.some(c=>c.id===selected))throw Error("Scegli una classe che conosce effettivamente questo incantesimo.");
 return selected==="bard"?{name:card.name}:null;
}
export function valorMagicPending(a,refs=[]){const row=turnState(a).valorMagic;return valorBard(a,refs)?.level>=14&&row&&typeof row.name==="string"&&row.name.trim()&&row.name.length<=200&&!turnState(a).bonus?row:null;}
