import {classState,gameClassContexts,hasMulticlass,classFeatures,featurePool,adjustClassPool,classIncapacitated} from "./classFeatures";
import {gameNumber,gameResources,gameVitals} from "./characterPlay";
import {reconcileWildShape} from "./wildShapeResource";
import {consumeTurnAction,turnState,actionBlock} from "./turnActions";
import {activeEffects} from "./characterLivingCards";
import {STARRY_ID,STARRY_ROUNDS,STARRY_VARIANTS,readStarryState,isIncapacitating} from "./transformationState";

const subclasses=["circolo delle stelle","circle of stars","circle of the stars"];
const druidContext=attrs=>gameClassContexts(attrs).find(c=>c.id==="druid");
export const isStarsCharacter=attrs=>subclasses.includes(druidContext(attrs)?.sub);
export const starryLevel=attrs=>druidContext(attrs)?.level??null;
export function starryEligibility(attrs,sourceRefs=[]){
 if(!isStarsCharacter(attrs))return {ok:false,reason:"Disponibile per il Druido del Circolo delle Stelle."};
 if((Array.isArray(sourceRefs)&&sourceRefs.some(r=>String(r?.ruleset)==="2024"))||String(attrs.regolamento||"").includes("2024"))return {ok:false,reason:"Questa automazione usa le regole 2014; per il regolamento 2024 gestisci gli utilizzi manualmente."};
 if(!(starryLevel(attrs)>=2))return {ok:false,reason:"La Forma Siderale è disponibile dal livello 2 da druido."};
 return {ok:true};
}
export function sharedWildShape(attrs){
 if(starryLevel(attrs)===20&&!hasMulticlass(attrs))return {unlimited:true,available:Infinity,total:Infinity};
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
 const turn=turnState(attrs),state=classState(attrs);
 if(turn.action||turn.bonus||turn.reaction||state.marks["starry-switch"]===turn.round)throw Error("Puoi cambiare costellazione una volta all’inizio del tuo turno.");
 return {trasformazione_attiva:{...row,variant},privilegi_classe_gioco:{...state,marks:{...state.marks,"starry-switch":turn.round}}};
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



export function cosmicOmenAvailable(attrs,refs=[],catalog){
 const c=gameClassContexts(attrs,refs).find(c=>c.id==="druid"&&c.edition==="2014"&&c.level>=6&&c.sub==="circolo delle stelle");
 return Boolean(c&&catalog?.edition==="2014"&&catalog.subclasses?.some(r=>r.name?.toLocaleLowerCase("it")==="circolo delle stelle"&&r.source?.edition==="2014"&&r.parent?.toLocaleLowerCase("it")==="druido"));
}
export function cosmicOmenState(attrs){
 const row=attrs.presagio_cosmico_gioco;
 if(row==null)return null;
 if(!row||!Number.isInteger(row.roll)||row.roll<1||row.roll>6)throw Error("Presagio salvato non riconosciuto.");
 return {roll:row.roll,direction:row.roll%2===0?1:-1};
}
export function rollCosmicOmen(attrs,roll,refs=[],catalog){
 if(!cosmicOmenAvailable(attrs,refs,catalog))throw Error("Presagio Cosmico non disponibile.");
 if(cosmicOmenState(attrs))throw Error("Presagio già determinato: attende il prossimo riposo lungo.");
 const n=gameNumber(roll,6);if(!n)throw Error("Inserisci il risultato del d6 (1–6).");
 return {presagio_cosmico_gioco:{roll:n}};
}
export function cosmicOmenPool(attrs,refs=[]){
 const feature=classFeatures(attrs,refs).find(r=>r.id==="cosmic-omen");
 return feature?{feature,...featurePool(attrs,feature)}:null;
}
export function cosmicOmenBlock(attrs,refs=[],catalog){
 if(!cosmicOmenAvailable(attrs,refs,catalog))return "Presagio Cosmico non disponibile.";
 if(!cosmicOmenState(attrs))return "Determina il presagio dopo il riposo lungo.";
 if(classIncapacitated(attrs))return "Personaggio incapacitato.";
 if(!cosmicOmenPool(attrs,refs)?.available)return "Utilizzi esauriti.";
 return actionBlock(attrs,"reaction");
}
export function applyCosmicOmen(attrs,input,refs=[],catalog){
 const block=cosmicOmenBlock(attrs,refs,catalog);if(block)throw Error(block);
 if(!["attack","check","save"].includes(input.event)||!["self","visible"].includes(input.target))throw Error("Scegli un tiro e una creatura visibile idonea.");
 if(input.target!=="self"&&(input.distance==null||String(input.distance).trim()===""||!Number.isFinite(Number(input.distance))||Number(input.distance)<0||Number(input.distance)>9))throw Error("La creatura deve trovarsi entro 9 m.");
 const die=gameNumber(input.roll,6);if(!die)throw Error("Inserisci il d6 (1–6).");
 const omen=cosmicOmenState(attrs),pool=cosmicOmenPool(attrs,refs);
 return {modifier:omen.direction*die,patch:{...consumeTurnAction(attrs,"reaction"),...adjustClassPool(attrs,pool.feature,1)}};
}
