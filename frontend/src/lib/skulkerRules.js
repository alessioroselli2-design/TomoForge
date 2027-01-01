import {hasAdvanceFeat} from "./abilityAdvance";
import {classIncapacitated,gameClassContexts} from "./classFeatures";
import {actionBlock,consumeTurnAction,gameRuleset,turnState} from "./turnActions";
const validText=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
export function skulkerAvailable(a,refs=[]){
 return gameRuleset(a,refs)==="2014"&&Number(a.des)>=13&&hasAdvanceFeat(a,"skulker");
}
export function skulkerHidePlan(a,input,refs=[]){
 if(!input)return null;
 const {target,concealment,perception,bonus}=input;
 const canBonus=gameClassContexts(a,refs).some(c=>c.edition==="2014"&&(c.id==="rogue"&&c.level>=2||c.id==="ranger"&&c.level>=14));
 const action=bonus===true?"bonus":"action";
 if(!skulkerAvailable(a,refs)||classIncapacitated(a)||!validText(target)||!["light","heavy"].includes(concealment)||String(perception??"").trim()===""||!Number.isInteger(Number(perception))||Number(perception)<0||Number(perception)>60||bonus===true&&!canBonus||actionBlock(a,action))throw Error("Appostato: creatura effettiva, area almeno leggermente oscurata, Percezione opponente e azione disponibile.");
 return {target:target.trim(),concealment,perception:Number(perception),action};
}
export function skulkerHidePatch(a,plan,total){
 if(!plan)return {};
 const patch=consumeTurnAction(a,plan.action);
 return {...patch,appostato_gioco:{version:1,last:{kind:"hide",target:plan.target,concealment:plan.concealment,perception:plan.perception,total,success:total>=plan.perception,round:turnState(a).round}}};
}
// The tabletop supplies the actual target-relative hidden status; the app
// resolves the feat's exception to revelation, not the creature's vision.
export function skulkerAttackEvent(a,{target,hidden,weapon,mode,outcome,creature}={},refs=[]){
 if(!hidden)return null;
 if(!skulkerAvailable(a,refs)||!validText(target)||creature===false||!weapon||!["melee","ranged"].includes(mode)||!["hit","critical","miss"].includes(outcome))throw Error("Appostato: indica la creatura effettiva rispetto alla quale sei nascosto e un attacco con arma.");
 return {kind:"attack",target:target.trim(),outcome,hidden:true,retainsHidden:mode==="ranged"&&outcome==="miss",round:turnState(a).round};
}
