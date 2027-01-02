import {effectiveAbilityScore} from "./effectiveAbility";
import {clericDomain} from "./clericDomainRules";
import {gameClassContexts,classIncapacitated,classFeatures,featurePool,adjustClassPool} from "./classFeatures";
import {turnState,actionBlock,consumeTurnAction} from "./turnActions";
import {normalizeRuleName as norm} from "./transformationState";
import {activePolymorph} from "./shapechanger";
export const conquest=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="paladin"&&c.edition==="2014"&&c.level>=3&&["giuramento di conquista","oath of conquest"].includes(c.sub))??null;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.length<=100;
const int=(v,min,max)=>/^-?\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const meters=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const able=a=>!classIncapacitated(a)&&!activePolymorph(a);
export function conquestState(a){
 const s=a.conquista_gioco;if(s==null)return {version:1,fear:[],invincible:null,auraHits:[],last:null};
 if(s.version!==1||!Array.isArray(s.fear)||s.fear.length>100||s.fear.some(r=>!text(r.target)||int(r.rounds,1,10)===null)||!Array.isArray(s.auraHits)||s.auraHits.length>100||s.invincible!==null&&int(s.invincible.rounds,1,10)===null)throw Error("Registro Giuramento di Conquista non riconosciuto.");
 return s;
}
export function conquestPool(a,id="channel",refs=[]){const f=classFeatures(a,refs).find(r=>r.id===id);return f?{feature:f,pool:featurePool(a,f)}:null;}
export function conquestDC(a,refs=[],dynamic){const c=conquest(a,refs),cha=effectiveAbilityScore(a,"car",dynamic),level=int(a.livello,1,20);return c&&cha!==null&&level!==null?8+2+Math.floor((level-1)/4)+Math.floor((cha-10)/2):null;}
export function conqueringPresence(a,{targets}={},refs=[],dynamic){
 const s=conquestState(a),pool=conquestPool(a,"channel",refs),dc=conquestDC(a,refs,dynamic);
 if(!conquest(a,refs)||!able(a)||!pool?.pool.available||actionBlock(a,"action")||dc===null||!Array.isArray(targets)||!targets.length||targets.length>100||new Set(targets.map(r=>norm(r.name))).size!==targets.length||targets.some(r=>!text(r.name)||!meters(r.distance,9)||r.visible!==true||int(r.save,-30,99)===null||typeof r.immune!=="boolean"))throw Error("Presenza Conquistatrice: creature scelte visibili entro 9 m, TS Saggezza reale.");
 const results=targets.map(r=>({target:r.name.trim(),save:Number(r.save),dc,success:Number(r.save)>=dc||r.immune,immune:r.immune})),names=new Set(results.map(r=>norm(r.target))),fear=[...s.fear.filter(r=>!names.has(norm(r.target))),...results.filter(r=>!r.success).map(r=>({target:r.target,rounds:10}))];
 return {...consumeTurnAction(a,"action"),...adjustClassPool(a,pool.feature,1),conquista_gioco:{...s,fear,lastPresence:results}};
}
export function conquestFearSave(a,{target,save,endTurn}={},refs=[],dynamic){
 const s=conquestState(a),dc=conquestDC(a,refs,dynamic),n=int(save,-30,99);
 if(!s.fear.some(r=>norm(r.target)===norm(target))||n===null||dc===null||endTurn!==true)throw Error("Presenza Conquistatrice: nuovo TS Saggezza alla fine del turno della creatura impaurita.");
 return {conquista_gioco:{...s,fear:n>=dc?s.fear.filter(r=>norm(r.target)!==norm(target)):s.fear,lastFearSave:{target:target.trim(),save:n,dc,success:n>=dc}}};
}
export function guidedStrikeAvailable(a,refs=[]){const c=clericDomain(a,refs);return Boolean((conquest(a,refs)||c?.domain==="war"&&c.level>=2)&&able(a)&&conquestPool(a,"channel",refs)?.pool.available);}
export function conquestGuidedStrike(a,{actualRoll,beforeOutcome}={},refs=[]){
 const p=conquestPool(a,"channel",refs);
 if(!guidedStrikeAvailable(a,refs)||actualRoll!==true||beforeOutcome!==true)throw Error("Colpo Guidato: tiro effettivo registrato, scegli dopo il tiro e prima dell’esito, consumo Incanalare Divinità.");
 return adjustClassPool(a,p.feature,1);
}
export function conquestAura(a,refs=[]){const c=conquest(a,refs);return c?.level>=7&&able(a)?{distance:c.level>=18?9:3,damage:Math.floor(c.level/2)}:null;}
export function conquestAuraHit(a,{target,distance,frightenedByMe,startTurn,turnNumber}={},refs=[]){
 const s=conquestState(a),p=conquestAura(a,refs),n=int(turnNumber,1,999999),fear=s.fear.some(r=>norm(r.target)===norm(target));
 if(!p||!text(target)||!meters(distance,p.distance)||!fear&&frightenedByMe!==true||startTurn!==true||n===null||s.auraHits.some(r=>norm(r.target)===norm(target)&&r.turnNumber===n)||s.auraHits.length>=100)throw Error("Aura di Conquista: creatura spaventata da te nell’aura all’inizio del proprio turno.");
 const row={target:target.trim(),turnNumber:n,damage:p.damage,speedZero:true,round:turnState(a).round};
 return {conquista_gioco:{...s,auraHits:[...s.auraHits,row],lastAura:row}};
}
export function scornfulRebuke(a,{target,hit}={},refs=[],dynamic){
 const c=conquest(a,refs),cha=effectiveAbilityScore(a,"car",dynamic),s=conquestState(a);
 if(!(c?.level>=15)||!able(a)||!text(target)||hit!==true||cha===null)throw Error("Intimorire Sprezzante: una creatura ti colpisce effettivamente con un attacco mentre non sei incapacitato.");
 const damage=Math.max(1,Math.floor((cha-10)/2));return {conquista_gioco:{...s,lastRebuke:{target:target.trim(),damage,type:"psichico"}}};
}
export function invincibleConqueror(a,refs=[]){
 const c=conquest(a,refs),s=conquestState(a),pool=conquestPool(a,"invincible-conqueror",refs);
 if(c?.level!==20||!able(a)||s.invincible||!pool?.pool.available||actionBlock(a,"action"))throw Error("Conquistatore Invincibile: azione, una volta per riposo lungo.");
 return {...consumeTurnAction(a,"action"),...adjustClassPool(a,pool.feature,1),conquista_gioco:{...s,invincible:{rounds:10}}};
}
export function conquestInvincible(a,refs=[]){return Boolean(conquest(a,refs)?.level===20&&conquestState(a).invincible&&!activePolymorph(a));}
export function elapseConquest(a,rounds){
 if(a.conquista_gioco==null)return {};const s=conquestState(a);return {conquista_gioco:{...s,fear:s.fear.filter(r=>r.rounds>rounds).map(r=>({...r,rounds:r.rounds-rounds})),invincible:s.invincible&&s.invincible.rounds>rounds?{rounds:s.invincible.rounds-rounds}:null,auraHits:rounds>0?[]:s.auraHits}};
}
