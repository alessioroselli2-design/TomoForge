import {sanctuaryHitDieBonus} from "./geniePatron";
// D&D 2014 hit dice belong to the classes that contributed levels.
// When recovering only some dice at a long rest the player chooses the pools.
import {classHitDie,gameClassContexts,classState} from "./classFeatures";
import {gameNumber,changeVitals,gameVitals} from "./characterPlay";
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
export function spendHitDie(a,{classId,roll,songRoll=""},refs=[]){
 if(!classState(a).short)throw Error("Completa prima un riposo breve.");
 const pool=hitDicePools(a,refs).find(p=>p.id===classId),hp=gameVitals(a);
 if(!pool||pool.used>=pool.total)throw Error("Nessun Dado Vita di questa classe disponibile.");
 const die=gameNumber(roll,pool.die),cos=gameNumber(a.cos,30);
 if(!die||!cos)throw Error("Risultato del Dado Vita o Costituzione non validi.");
 if(hp.current===null||hp.max===null||hp.current>=hp.max)throw Error("PF già al massimo o non compilati.");
 const con=Math.floor((cos-10)/2),normal=Math.max(0,die+con),floor=hasAdvanceFeat(a,"durable")?Math.max(2,2*con):0;
 let healing=Math.max(normal,floor)+sanctuaryHitDieBonus(a,refs),extra={};
 if(songRoll!==""){
  const song=songOfRestDie(a,refs),rolled=gameNumber(songRoll,song);
  if(!song||!rolled||a.canto_riposo_usato===true)throw Error("Canto di Riposo non disponibile o risultato non valido.");
  healing+=rolled;extra={canto_riposo_usato:true};
 }
 return {healing,patch:{...changeVitals(a,"heal",healing),dadi_vita_spesi:{...a.dadi_vita_spesi,[pool.id]:pool.used+1},...extra}};
}
