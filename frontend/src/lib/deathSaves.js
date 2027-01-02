import {markInfusionDeathTransition} from "./infusionDeathFade";
import {homunculusOwnerDeath} from "./homunculusRules";
import {paladinAuraBonus} from "./paladinAura";
import {endPactObjectsOnDeath} from "./warlockPacts";
import {endScribesOnDeath} from "./scribesRules";
import {defyDeath,defyDeathAvailable} from "./undeadPatrons";
import {soulArtificeSave} from "./artificerBase";
import {elixirSelf,elixirBoldness} from "./artificerSpecialties";
import {phantomTokenAdvantage} from "./phantomRules";
// D&D 2014 Basic Rules, Combat: death saves, stabilization and massive damage.
// https://www.dndbeyond.com/sources/dnd/basic-rules-2014/combat
// Only explicit gameplay events write the stored state, never merely opening an
// old character or attempting to infer what happened before the app was used.
import {gameClassContexts,classFeatures,featurePool,adjustClassPool,rageBeyondDeathActive,fanaticalFocusAvailable,spendFanaticalFocus} from "./classFeatures";
import {turnState} from "./turnActions";
import {luckyDie} from "./luckyRules";
import {activeWildForm} from "./wildShapeRules";
const integer=(v,min,max)=>/^-?\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const blank=lastRound=>({version:1,status:"rolling",successes:0,failures:0,lastRound});
export const deathRulesSupported=(a,refs=[])=>{const c=gameClassContexts(a,refs);return c.length>0&&c.every(r=>r.edition==="2014");};
export function deathSaveState(a,refs=[]){
 if(!deathRulesSupported(a,refs)||integer(a.pf_attuali,0,9999)!==0||activeWildForm(a))return null;
 const row=a.tiri_salvezza_morte;
 if(row==null)return blank(0);
 if(row.version!==1||!["rolling","stable","dead","deferred"].includes(row.status)||!Number.isInteger(row.successes)||integer(row.successes,0,2)===null||!Number.isInteger(row.failures)||integer(row.failures,0,3)===null||!Number.isInteger(row.lastRound)||integer(row.lastRound,0,999999)===null||row.status==="rolling"&&row.failures===3||row.status==="stable"&&(row.successes!==0||row.failures!==0)||["dead","deferred"].includes(row.status)&&row.failures!==3||row.status==="deferred"&&row.cause!=="failed"||row.cause!==undefined&&!["massive","failed","instant"].includes(row.cause))throw Error("Tiri salvezza contro morte non riconosciuti: non saranno sovrascritti.");
 return row.status==="deferred"&&!rageBeyondDeathActive(a,refs)?dead(row,"failed"):row;
}
const dead=(row,cause)=>({...row,status:"dead",failures:3,cause});
const failedDeath=(a,row,refs)=>rageBeyondDeathActive(a,refs)?{...row,status:"deferred",failures:3,cause:"failed"}:dead(row,"failed");
export function deathDamagePatch(a,hp,damage,next,critical=false,refs=[]){
 if(!deathRulesSupported(a,refs)||!damage||next!==0)return {};
 const round=turnState(a).round,current=hp.current,net=Math.max(0,damage-hp.temporary);
 const row=current===0?deathSaveState(a,refs)??blank(round):blank(round);
 if(row.status==="dead")return {};
 if(net-current>=hp.max)return {tiri_salvezza_morte:dead(row,"massive")};
 if(current>0)return {tiri_salvezza_morte:row};
 if(row.status==="deferred")return {};
 const prior=row.status==="stable"?blank(round):row;
 // Temporary hit points absorb loss of HP, not the fact of taking damage.
 const failures=Math.min(3,prior.failures+(critical?2:1));
 return {tiri_salvezza_morte:failures===3?failedDeath(a,prior,refs):{...prior,failures}};
}
export function deathSaveOptions(a,refs=[],dynamic){
 const state=deathSaveState(a,refs),contexts=gameClassContexts(a,refs);
 if(!state||state.status!=="rolling")return null;
 const diamond=contexts.some(c=>c.id==="monk"&&c.level>=14),proficiency=diamond?2+Math.floor((Number(a.livello)-1)/4):0;
 const aura=paladinAuraBonus(a,refs,dynamic);
 const features=classFeatures(a,refs),options=[];
 for(const [id,resource,label] of [["lucky","lucky","Fortunato"],["indomitable","indomitable","Indomito"],["diamond-soul","ki","Anima Adamantina"],["favored-gods","favored-gods","Prescelto dagli Dèi"],["dark-luck","dark-luck","Fortuna dell’Oscuro"]]){
  if(id==="diamond-soul"&&!diamond)continue;
  const f=features.find(r=>r.id===resource);try{const pool=f&&featurePool(a,f);if(pool?.available>0)options.push({id,label,feature:f,available:pool.available});}catch{}
 }
 if(fanaticalFocusAvailable(a,refs))options.push({id:"fanatical-focus",label:"Concentrazione Fanatica",available:1});
 return {state,proficiency,aura,soul:soulArtificeSave(a,refs),boldness:elixirSelf(a,"boldness",refs),defyAvailable:defyDeathAvailable(a,refs),options,phantomAdvantage:phantomTokenAdvantage(a,refs),ready:state.lastRound<turnState(a).round};
}
export function resolveDeathSave(a,input={},refs=[],dynamic){
 const info=deathSaveOptions(a,refs,dynamic);if(!info?.ready)throw Error("Il tiro contro morte è disponibile solo all'inizio del prossimo turno, a 0 PF e non stabilizzato.");
 const {state,proficiency,aura,soul,boldness,options}=info,round=turnState(a).round;
 const external=input.mode??"normal",mode=info.phantomAdvantage?(external==="disadvantage"?"normal":"advantage"):external,first=integer(input.roll,1,20),second=integer(input.second,1,20),bonus=String(input.bonus??"").trim()===""?0:integer(input.bonus,-20,30);
 if(!["normal","advantage","disadvantage"].includes(external)||!["normal","advantage","disadvantage"].includes(mode)||first===null||mode!=="normal"&&second===null||bonus===null)throw Error("Registra i risultati dei d20 e gli eventuali modificatori effettivi.");
 const elixir=boldness?elixirBoldness(a,input.elixirDie,refs):0;if(boldness&&!elixir)throw Error("Elisir di Audacia: indica il d4 del tiro contro morte.");
 let die=mode==="advantage"?Math.max(first,second):mode==="disadvantage"?Math.min(first,second):first,total=die+proficiency+aura+soul+elixir+bonus,patch={};
 const option=input.feature&&options.find(o=>o.id===input.feature);
 if(input.feature&&!option)throw Error("Privilegio o risorsa non disponibile.");
 if(option){
  const failed=die===1||die!==20&&total<10;
  if(option.id==="lucky")die=luckyDie({first,second,mode,extra:input.featureRoll,choice:input.luckyChoice??"extra"});
  else if(["indomitable","diamond-soul","fanatical-focus"].includes(option.id)){if(!failed)throw Error("Il tiro iniziale non è fallito.");die=integer(input.featureRoll,1,20);if(die===null)throw Error("Registra il nuovo d20.");}
  else if(option.id==="favored-gods"){
   if(!failed)throw Error("Il tiro iniziale non è fallito.");const x=integer(input.featureRoll,1,4),y=integer(input.extraRoll,1,4);if(x===null||y===null)throw Error("Registra entrambi i d4.");total+=x+y;
  }else if(option.id==="dark-luck"){const x=integer(input.featureRoll,1,10);if(x===null)throw Error("Registra il d10.");total+=x;}
  if(["lucky","indomitable","diamond-soul","fanatical-focus"].includes(option.id))total=die+proficiency+aura+soul+elixir+bonus;
  patch=option.id==="fanatical-focus"?spendFanaticalFocus(a,refs):adjustClassPool(a,option.feature,1);
 }
 const row={...state,lastRound:round};let result;
 if(die===20){result="revived";patch.pf_attuali="1";patch.tiri_salvezza_morte=null;}
 else if(die===1||total<10){const failures=Math.min(3,row.failures+(die===1?2:1));patch.tiri_salvezza_morte=failures===3?failedDeath(a,row,refs):{...row,failures};result=failures===3?patch.tiri_salvezza_morte.status:"failure";}
 else {const successes=row.successes+1;result=successes===3?"stable":"success";patch.tiri_salvezza_morte=successes===3?{...blank(round),status:"stable"}:{...row,successes};}
 if(input.defyRoll!==undefined&&String(input.defyRoll).trim()!==""){if(!["success","stable","revived"].includes(result))throw Error("Sfidare la Morte richiede un tiro contro morte riuscito.");Object.assign(patch,defyDeath({...a,...patch},{roll:input.defyRoll,trigger:"save",successful:true},refs));result="defy";}
 if(result==="dead"){if(a.benedizione_forgia_gioco!=null)patch.benedizione_forgia_gioco=null;Object.assign(patch,endScribesOnDeath(a),homunculusOwnerDeath(a),endPactObjectsOnDeath({...a,...patch},refs));}
 return {die,total,result,patch:markInfusionDeathTransition(a,patch,refs,dynamic)};
}
export function stabilizeDeathSave(a,refs=[]){
 const state=deathSaveState(a,refs);if(!state||state.status!=="rolling")throw Error("Il personaggio non può essere stabilizzato.");
 return {tiri_salvezza_morte:{...blank(turnState(a).round),status:"stable"}};
}
export function recoverStableDeathSave(a,roll,hours,refs=[]){
 const state=deathSaveState(a,refs),needed=integer(roll,1,4),elapsed=integer(hours,1,9999);
 if(state?.status!=="stable"||rageBeyondDeathActive(a,refs)||needed===null||elapsed===null||elapsed<needed)throw Error("Registra il d4 reale e le ore effettivamente trascorse dopo la stabilizzazione.");
 return {pf_attuali:"1",tiri_salvezza_morte:null};
}
