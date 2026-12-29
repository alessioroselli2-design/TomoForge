import {classState} from "./classFeatures";
import {gameNumber,gameResources,gameVitals} from "./characterPlay";
import {reconcileWildShape} from "./wildShapeResource";
import {consumeTurnAction} from "./turnActions";
import {activeEffects} from "./characterLivingCards";
import {STARRY_ID,STARRY_ROUNDS,STARRY_VARIANTS,normalizeRuleName,readStarryState,isIncapacitating} from "./transformationState";

const classes=["druido","druida","druid"];
const subclasses=["circolo delle stelle","circle of stars","circle of the stars"];
const multi=attrs=>["multiclasse","multiclass","classi_multiple","livelli_classi"].some(k=>Boolean(attrs[k]));
export const isStarsCharacter=attrs=>classes.includes(normalizeRuleName(attrs?.classe))&&subclasses.includes(normalizeRuleName(attrs?.sottoclasse));
export const starryLevel=attrs=>gameNumber(attrs?.livello,20);
export function starryEligibility(attrs,sourceRefs=[]){
 if(!isStarsCharacter(attrs))return {ok:false,reason:"Disponibile per il Druido del Circolo delle Stelle."};
 if(multi(attrs))return {ok:false,reason:"Per il multiclasse servono i livelli effettivi da druido: gestisci la forma manualmente."};
 if((Array.isArray(sourceRefs)&&sourceRefs.some(r=>String(r?.ruleset)==="2024"))||String(attrs.regolamento||"").includes("2024"))return {ok:false,reason:"Questa automazione usa le regole 2014; per il regolamento 2024 gestisci gli utilizzi manualmente."};
 if(!(starryLevel(attrs)>=2))return {ok:false,reason:"La Forma Siderale è disponibile dal livello 2 da druido."};
 return {ok:true};
}
export function sharedWildShape(attrs){
 if(starryLevel(attrs)===20&&!multi(attrs))return {unlimited:true,available:Infinity,total:Infinity};
 const pool=reconcileWildShape(attrs),{list,index}=pool;
 if(index>=0){
  const row=gameResources({...attrs,risorse_gioco:list}).find(s=>s.index===index);
  return {...pool,row,available:pool.total-pool.used,created:false};
 }
 if(list.some(r=>r?.id==="tf:wild-shape")||list.length>=50)throw Error("Impossibile creare un contatore condiviso: verifica le risorse della scheda.");
 return {list,available:2,total:2,used:0,created:true};
}
export function adjustWildShape(attrs,delta=0){
 const pool=sharedWildShape(attrs);
 if(pool.unlimited)return {};
 const used=Math.max(0,Math.min(pool.total,pool.used+delta));
 return {risorse_gioco:pool.created?[...pool.list,{id:"tf:wild-shape",nome:"Forma Selvatica",totale:2,usati:used,recupero:"breve"}]:pool.list.map((r,i)=>i===pool.row.index?{...r,usati:used}:r)};
}

const shapeRow=variant=>({id:STARRY_ID,kind:"transformation",transformation:"starry",variant,name:"Forma Siderale",mode:"rounds",remaining_rounds:STARRY_ROUNDS,concentration:false,note:"",duration_label:"10 minuti"});
export function activateStarryForm(attrs,variant,sourceRefs=[]){
 const eligibility=starryEligibility(attrs,sourceRefs);
 if(!eligibility.ok)throw Error(eligibility.reason);
 if(!Object.hasOwn(STARRY_VARIANTS,variant))throw Error("Scegli una costellazione.");
 const rows=activeEffects(attrs);
 if(classState(attrs).active.wild)throw Error("Termina prima la Forma Selvatica.");
 if(readStarryState(attrs))throw Error("La Forma Siderale è già attiva.");
 if(rows.some(r=>r.kind==="condition"&&isIncapacitating(r.name))||gameVitals(attrs).current===0)throw Error("Il personaggio è incapacitato o a 0 PF.");
 const pool=sharedWildShape(attrs);
 if(pool.available<=0)throw Error("Non hai utilizzi di Forma Selvatica disponibili.");
 const patch={...consumeTurnAction(attrs,"bonus"),trasformazione_attiva:shapeRow(variant)};
 if(!pool.unlimited){
  const list=pool.list;
  patch.risorse_gioco=pool.created?[...list,{id:"tf:wild-shape",nome:"Forma Selvatica",totale:2,usati:1,recupero:"breve"}]:list.map((r,i)=>i===pool.row.index?{...r,usati:pool.used+1}:r);
 }
 readStarryState({...attrs,...patch});
 return patch;
}
export function performStarryArcherAttack(attrs,sourceRefs=[]){
 if(!starryEligibility(attrs,sourceRefs).ok||readStarryState(attrs)?.variant!=="archer")throw Error("Forma dell’Arciere non attiva.");
 if(gameVitals(attrs).current===0||activeEffects(attrs).some(r=>r.kind==="condition"&&isIncapacitating(r.name)))throw Error("Il personaggio è incapacitato o a 0 PF.");
 return consumeTurnAction(attrs,"bonus");
}
export function switchStarryForm(attrs,variant,sourceRefs=[]){
 if(!starryEligibility(attrs,sourceRefs).ok||starryLevel(attrs)<10)throw Error("Il cambio di costellazione è disponibile dal livello 10.");
 if(!Object.hasOwn(STARRY_VARIANTS,variant))throw Error("Scegli una costellazione.");
 const row=readStarryState(attrs);
 if(!row)throw Error("Nessuna Forma Siderale attiva.");
 if(row.variant===variant)return {};
 return {trasformazione_attiva:{...row,variant}};
}
export const starryDiceCount=attrs=>starryLevel(attrs)>=10?2:1;
export function wisdomModifier(attrs,liveScore){
 const score=gameNumber(liveScore??attrs?.sag,30);
 return score>0?Math.floor((score-10)/2):null;
}
export function starryRollTotal(attrs,variant,rolls,liveScore){
 if(variant==="dragon"){
  const roll=gameNumber(rolls?.[0],20);
  if(!roll||rolls.length!==1)throw Error("Inserisci il risultato del d20.");
  return Math.max(10,roll);
 }
 if(!["archer","chalice"].includes(variant)||rolls?.length!==starryDiceCount(attrs))throw Error("Inserisci tutti i risultati dei dadi.");
 const dice=rolls.map(v=>gameNumber(v,8)),mod=wisdomModifier(attrs,liveScore);
 if(dice.some(n=>!n)||mod===null)throw Error("Servono risultati del d8 validi e Saggezza.");
 return Math.max(0,dice.reduce((sum,n)=>sum+n,0)+mod);
}

