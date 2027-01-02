import {giantHillMeal} from "./giantSuccessorRules";
import {giftEverLiving} from "./warlockInvocationFeatures";
import {sanctuaryHitDieBonus} from "./geniePatron";
// D&D 2014 hit dice belong to the classes that contributed levels.
// When recovering only some dice at a long rest the player chooses the pools.
import {classHitDie,gameClassContexts,classState,classIncapacitated} from "./classFeatures";
import {gameNumber,changeVitals,gameVitals} from "./characterPlay";
import {normalizeRuleName as norm} from "./transformationState";
import {hasAdvanceFeat} from "./abilityAdvance";
export function hitDicePools(a,refs=[]){
 const contexts=gameClassContexts(a,refs).filter(c=>c.edition==="2014");
 const saved=a.dadi_vita_spesi??{};
 if(typeof saved!=="object"||Array.isArray(saved)||Object.values(saved).some(v=>gameNumber(v,20)===null))throw Error("Dadi Vita salvati non riconosciuti.");
 return contexts.map(c=>({id:c.id,name:c.name,die:classHitDie(c.name),total:c.level,used:Math.min(c.level,Number(saved[c.id]??0))}));
}
export function hitDiceRecoveryPlan(a,refs=[]){
 const pools=hitDicePools(a,refs),used=pools.filter(r=>r.used>0);
 const total=pools.reduce((n,r)=>n+r.total,0),budget=Math.min(used.reduce((n,r)=>n+r.used,0),Math.max(1,Math.floor(total/2)));
 return {pools:used,budget,needsChoice:used.length>1&&used.reduce((n,r)=>n+r.used,0)>budget};
}
export function recoverHitDice(a,refs=[],selection){
 const {pools,budget,needsChoice}=hitDiceRecoveryPlan(a,refs);
 if(!budget)return {};
 if(needsChoice&&!selection)throw Error("Scegli quali Dadi Vita recuperare con il riposo lungo.");
 const saved={...a.dadi_vita_spesi};let count=0;
 for(const pool of pools){const value=needsChoice?gameNumber(selection[pool.id]??0,pool.used):Math.min(pool.used,budget-count);
  if(value===null||count+value>budget)throw Error("Troppi Dadi Vita selezionati per il recupero.");
  count+=value;saved[pool.id]=pool.used-value;
 }
 if(count!==budget)throw Error("Distribuisci tutti i "+budget+" Dadi Vita recuperabili.");
 return {dadi_vita_spesi:saved};
}
export function songOfRestDie(a,refs=[]){const level=gameClassContexts(a,refs).find(c=>c.id==="bard"&&c.edition==="2014")?.level??0;return level>=17?12:level>=13?10:level>=9?8:level>=2?6:0;}
// PHB 2014 p.54: every friendly creature that actually hears the song
// and spends at least one Hit Die can recover one extra die per short rest.
// Record the ally's real result without editing another character sheet.
const songName=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
function songOfRestState(a){
 const s=a.canto_riposo_gioco;
 if(s==null)return {version:1,allies:[],selfEligible:false};
 if(s.version!==1||typeof s.selfEligible!=="boolean"||!Array.isArray(s.allies)||s.allies.length>100||s.allies.some(r=>!songName(r?.name)||![6,8,10,12].includes(r.die)||!Number.isInteger(r.heal)||r.heal<1||r.heal>r.die)||new Set(s.allies.map(r=>norm(r.name))).size!==s.allies.length)throw Error("Registro Canto di Riposo non riconosciuto.");
 return s;
}
export function songOfRestAllies(a){return songOfRestState(a).allies;}
export function songOfRestSelfAvailable(a,refs=[]){
 const hp=gameVitals(a);return Boolean(classState(a).short&&songOfRestDie(a,refs)&&songOfRestState(a).selfEligible&&a.canto_riposo_usato!==true&&hp.current!==null&&hp.max!==null&&hp.current<hp.max);
}
export function songOfRestSelf(a,{roll}={},refs=[]){
 const sides=songOfRestDie(a,refs),n=giftEverLiving(a,refs)?sides:gameNumber(roll,sides);
 if(!songOfRestSelfAvailable(a,refs)||!n)throw Error("Canto di Riposo: recupera prima PF spendendo almeno un Dado Vita, poi registra il dado aggiuntivo una sola volta.");
 return {healing:n,patch:{...changeVitals(a,"heal",n),canto_riposo_usato:true}};
}
export function songOfRestAlly(a,{name,heard,spent,recovered,roll}={},refs=[]){
 const die=songOfRestDie(a,refs),s=songOfRestState(a),allies=s.allies,n=gameNumber(roll,die);
 if(!classState(a).short||!die||classIncapacitated(a)||!songName(name)||heard!==true||spent!==true||recovered!==true||!n||allies.length>=100||allies.some(r=>norm(r.name)===norm(name)))throw Error("Canto di Riposo: riposo breve, creatura amica distinta che ha sentito l'esibizione e recuperato PF spendendo almeno un Dado Vita; registra il dado effettivo.");
 return {canto_riposo_gioco:{...s,allies:[...allies,{name:name.trim(),die,heal:n}]}};
}
export function resetSongOfRest(a){
 if(a.canto_riposo_gioco!=null)songOfRestState(a);
 return {...(a.canto_riposo_usato===true?{canto_riposo_usato:false}:{}),...(a.canto_riposo_gioco!=null?{canto_riposo_gioco:{version:1,allies:[],selfEligible:false}}:{})};
}
export function spendHitDie(a,{classId,roll,songRoll="",hillMeal=false},refs=[]){
 if(!classState(a).short)throw Error("Completa prima un riposo breve.");
 const pool=hitDicePools(a,refs).find(p=>p.id===classId),hp=gameVitals(a);
 if(!pool||pool.used>=pool.total)throw Error("Nessun Dado Vita di questa classe disponibile.");
 const maximized=giftEverLiving(a,refs),die=maximized?pool.die:gameNumber(roll,pool.die),cos=gameNumber(a.cos,30);
 if(!die||!cos)throw Error("Risultato del Dado Vita o Costituzione non validi.");
 if(hp.current===null||hp.max===null||hp.current>=hp.max)throw Error("PF già al massimo o non compilati.");
 const con=Math.floor((cos-10)/2),normal=Math.max(0,die+con),floor=hasAdvanceFeat(a,"durable")?Math.max(2,2*con):0;
 const baseHealing=Math.max(normal,floor)+sanctuaryHitDieBonus(a,refs),song=songOfRestDie(a,refs),songState=song?songOfRestState(a):null;
 let healing=baseHealing,extra=song&&baseHealing>0?{canto_riposo_gioco:{...songState,selfEligible:true}}:{};
 const meal=giantHillMeal(a,hillMeal,refs);if(meal){healing+=meal.healing;Object.assign(extra,meal.patch);}
 if(songRoll!==""){
  const rolled=maximized?song:gameNumber(songRoll,song);
  if(!song||!rolled||a.canto_riposo_usato===true||!(baseHealing>0||songState.selfEligible))throw Error("Canto di Riposo non disponibile o risultato non valido.");
  healing+=rolled;extra={...extra,canto_riposo_usato:true};
 }
 return {healing,patch:{...changeVitals(a,"heal",healing),dadi_vita_spesi:{...a.dadi_vita_spesi,[pool.id]:pool.used+1},...extra}};
}
