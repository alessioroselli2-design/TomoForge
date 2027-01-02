import {effectiveAbilityScore} from "./effectiveAbility";
import {exhaustionLevelPatch} from "./exhaustionRules";
import {gameClassContexts,classIncapacitated} from "./classFeatures";
import {turnState,actionBlock,consumeTurnAction} from "./turnActions";
import {normalizeRuleName as norm} from "./transformationState";
import {activePolymorph} from "./shapechanger";
export const berserker=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="barbarian"&&c.edition==="2014"&&["cammino del berserker","path of the berserker"].includes(c.sub)&&c.level>=3)??null;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.length<=100;
const int=(v,min,max)=>/^-?\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const meters=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
export function frenzyAvailable(a,refs=[]){const r=a.privilegi_classe_gioco?.active?.rage;return Boolean(berserker(a,refs)&&r?.frenzy===true&&r.frenzyRound<turnState(a).round&&!activePolymorph(a)&&!classIncapacitated(a)&&!actionBlock(a,"bonus"));}
export function frenzyEnding(a){
 if(!berserker(a)||a.privilegi_classe_gioco?.active?.rage?.frenzy!==true)return {};
 const base=int(a.indebolimento??a.livello_indebolimento??0,0,6);if(base===null)throw Error("Livello di indebolimento non riconosciuto.");
 const next=Math.min(6,base+1);
 return {...exhaustionLevelPatch(a,next),...(next===6?{pf_attuali:"0",pf_temporanei:"0",tiri_salvezza_morte:{version:1,status:"dead",successes:0,failures:3,lastRound:turnState(a).round,cause:"instant"},effetti_attivi:(a.effetti_attivi??[]).filter(r=>!r.concentration),prove_concentrazione:[],trasformazione_attiva:null}:{})};
}
export function mindlessRage(a,refs=[]){return Boolean(berserker(a,refs)?.level>=6&&a.privilegi_classe_gioco?.active?.rage&&!activePolymorph(a));}
export function berserkerState(a){
 const s=a.berserker_gioco;if(s==null)return {version:1,fear:null,immune:[],damage:null};
 if(s.version!==1||!Array.isArray(s.immune)||s.immune.length>100||s.immune.some(r=>!text(r.target)||int(r.rounds,1,14400)===null)||s.fear!==null&&(!text(s.fear.target)||int(s.fear.rounds,1,2)===null)||s.damage!==null&&(int(s.damage.amount,1,9999)===null||int(s.damage.round,1,999999)===null))throw Error("Registro Berserker non riconosciuto.");
 return s;
}
export function intimidationDC(a,refs=[],dynamic){const c=berserker(a,refs),cha=effectiveAbilityScore(a,"car",dynamic),level=int(a.livello,1,20);return c?.level>=10&&cha!==null&&level!==null?8+2+Math.floor((level-1)/4)+Math.floor((cha-10)/2):null;}
export function intimidatingPresence(a,{target,distance,visible,hearsOrSees,save}={},refs=[],dynamic){
 const s=berserkerState(a),dc=intimidationDC(a,refs,dynamic),n=int(save,-30,99);
 if(dc===null||classIncapacitated(a)||activePolymorph(a)||actionBlock(a,"action")||!text(target)||!meters(distance,9)||visible!==true||hearsOrSees!==true||n===null||s.immune.some(r=>norm(r.target)===norm(target)))throw Error("Presenza Intimidatoria: azione, creatura visibile entro 9 m che ti vede o sente, TS Saggezza reale; se ha già superato il TS è immune per 24 ore.");
 const success=n>=dc,immune=success?[...s.immune,{target:target.trim(),rounds:14400}]:s.immune;
 if(immune.length>100)throw Error("Troppi bersagli immuni nel registro.");
 return {...consumeTurnAction(a,"action"),berserker_gioco:{...s,fear:success?null:{target:target.trim(),rounds:2},immune,lastFear:{target:target.trim(),save:n,dc,success}}};
}
export function extendIntimidation(a,{distance,lineOfSight}={},refs=[],dynamic){
 const s=berserkerState(a);
 if(intimidationDC(a,refs,dynamic)===null||!s.fear||classIncapacitated(a)||actionBlock(a,"action")||!meters(distance,18)||lineOfSight!==true)throw Error("Prolunga Presenza Intimidatoria con un’azione se la creatura è entro 18 m e in linea di vista.");
 return {...consumeTurnAction(a,"action"),berserker_gioco:{...s,fear:{...s.fear,rounds:2}}};
}
export function endIntimidation(a,{outOfSight,beyond18}={}){
 const s=berserkerState(a);if(!s.fear||outOfSight!==true&&beyond18!==true)throw Error("Registra l’effettiva perdita della linea di vista o distanza oltre 18 m.");
 return {berserker_gioco:{...s,fear:null}};
}
export function berserkerDamage(a,amount,refs=[]){
 if(!(berserker(a,refs)?.level>=14)||int(amount,1,9999)===null)return {};
 return {berserker_gioco:{...berserkerState(a),damage:{amount:Number(amount),round:turnState(a).round}}};
}
export function retaliationAvailable(a,refs=[]){return Boolean(berserker(a,refs)?.level>=14&&berserkerState(a).damage?.round===turnState(a).round&&!classIncapacitated(a)&&!activePolymorph(a)&&!actionBlock(a,"reaction"));}
export function retaliationAttack(a,{target,distance,sourceOfDamage}={},refs=[]){
 if(!retaliationAvailable(a,refs)||!text(target)||!meters(distance,1.5)||sourceOfDamage!==true)throw Error("Ritorsione: creatura entro 1,5 m che ti ha effettivamente danneggiato in questo turno.");
 return {berserker_gioco:{...berserkerState(a),damage:null,lastRetaliation:{target:target.trim(),round:turnState(a).round}}};
}
export function elapseBerserker(a,rounds){
 if(a.berserker_gioco==null)return {};const s=berserkerState(a);
 return {berserker_gioco:{...s,fear:s.fear&&s.fear.rounds>rounds?{...s.fear,rounds:s.fear.rounds-rounds}:null,immune:s.immune.filter(r=>r.rounds>rounds).map(r=>({...r,rounds:r.rounds-rounds})),damage:rounds>0?null:s.damage}};
}
