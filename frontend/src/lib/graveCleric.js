import {clericDomain} from "./clericDomainRules";
import {classFeatures,featurePool,adjustClassPool,classIncapacitated} from "./classFeatures";
import {turnState,actionBlock,consumeTurnAction} from "./turnActions";
import {activePolymorph} from "./shapechanger";
import {normalizeRuleName as norm} from "./transformationState";
import {changeVitals,gameVitals} from "./characterPlay";
const int=(v,min,max)=>/^-?\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
const dist=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const empty=()=>({version:1,curse:null,keeperRound:null});
export function graveContext(a,refs=[]){const c=clericDomain(a,refs);return c?.domain==="grave"?c:null;}
export function graveState(a){
 const s=a.tomba_gioco;if(s==null)return empty();
 if(s.version!==1||s.curse!==null&&(!text(s.curse.target)||int(s.curse.rounds,1,2)===null)||s.keeperRound!==null&&int(s.keeperRound,1,999999)===null)throw Error("Registro Dominio della Tomba non riconosciuto.");
 return s;
}
export function pathToGrave(a,{target,distance,visible}={},refs=[]){
 const c=graveContext(a,refs),s=graveState(a),f=classFeatures(a,refs).find(r=>r.id==="channel");
 if(!(c?.level>=2)||classIncapacitated(a)||activePolymorph(a)||!f||!featurePool(a,f).available||actionBlock(a,"action")||!text(target)||!dist(distance,9)||visible!==true)throw Error("Verso la Tomba: creatura visibile entro 9 m, azione e Incanalare Divinità.");
 return {...consumeTurnAction(a,"action"),...adjustClassPool(a,f,1),tomba_gioco:{...s,curse:{target:target.trim(),rounds:2}}};
}
export function graveCurseHit(a,{target,attacker,hit,damages}={},refs=[]){
 const s=graveState(a);
 if(!graveContext(a,refs)||!s.curse||norm(s.curse.target)!==norm(target)||!text(attacker)||hit!==true||!Array.isArray(damages)||!damages.length||damages.length>13||damages.some(r=>!text(r.type)||!["contundente","perforante","tagliente","acido","freddo","fuoco","forza","fulmine","necrotico","veleno","psichico","radioso","tuono"].includes(norm(r.type))||int(r.amount,0,9999)===null||typeof r.resistant!=="boolean"||typeof r.immune!=="boolean")||new Set(damages.map(r=>norm(r.type))).size!==damages.length)throw Error("Verso la Tomba: il prossimo attacco effettivamente riuscito contro il bersaglio maledetto, con danni separati per tipo prima delle difese.");
 const parts=damages.map(r=>{const amount=Number(r.amount),after=r.immune?0:(r.resistant?Math.floor(amount/2):amount)*2;return {type:norm(r.type),amount,after};});
 return {tomba_gioco:{...s,curse:null,lastCurse:{target:s.curse.target,attacker:attacker.trim(),parts,total:parts.reduce((n,r)=>n+r.after,0)}}};
}
export function keeperOfSouls(a,{enemy,distance,visible,hostile,died,hitDice,target,self,targetDistance}={},refs=[]){
 const c=graveContext(a,refs),s=graveState(a),round=turnState(a).round,n=int(hitDice,1,100);
 if(!(c?.level>=17)||classIncapacitated(a)||activePolymorph(a)||s.keeperRound===round||!text(enemy)||!dist(distance,18)||visible!==true||hostile!==true||died!==true||n===null||typeof self!=="boolean"||!self&&(!text(target)||!dist(targetDistance,18)))throw Error("Custode delle Anime: un nemico visibile entro 18 m è appena morto, numero effettivo dei Dadi Vita, creatura da curare entro 18 m, una volta fino al prossimo turno.");
 const hp=gameVitals(a),actual=self?Math.min(n,Math.max(0,hp.max-hp.current)):n;
 return {...(self?changeVitals(a,"heal",n,{sourceRefs:refs}):{}),tomba_gioco:{...s,keeperRound:round,lastKeeper:{enemy:enemy.trim(),target:self?"Me stesso":target.trim(),healing:actual,hitDice:n}}};
}
export function elapseGrave(a,rounds,rest=""){
 if(a.tomba_gioco==null)return {};
 const s=graveState(a),curse=s.curse&&s.curse.rounds>rounds?{...s.curse,rounds:s.curse.rounds-rounds}:null;
 return {tomba_gioco:{...s,curse,...(rest?{keeperRound:null}:{})}};
}
