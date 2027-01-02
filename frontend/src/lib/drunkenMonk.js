import {gameClassContexts,classIncapacitated,classFeatures,featurePool,adjustClassPool} from "./classFeatures";
import {turnState,actionBlock,consumeTurnAction} from "./turnActions";
import {normalizeRuleName as norm} from "./transformationState";
import {activePolymorph} from "./shapechanger";
import {reviewedSpellCandidates} from "./verifiedSpellMechanics";
import {attackLedger} from "./combatActions";
export const drunkenMonk=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="monk"&&c.edition==="2014"&&["via del maestro ubriaco","way of the drunken master"].includes(c.sub)&&c.level>=3)??null;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.length<=100;
const meters=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const able=(a,refs)=>Boolean(drunkenMonk(a,refs)&&!classIncapacitated(a)&&!activePolymorph(a));
const ki=(a,refs=[])=>{const f=classFeatures(a,refs).find(r=>r.id==="ki");return f?{feature:f,pool:featurePool(a,f)}:null;};
export const drunkenTechnique=(a,refs=[])=>Boolean(drunkenMonk(a,refs)&&turnState(a).drunkenTechnique===true);
export const drunkenSpeed=(a,refs=[])=>drunkenTechnique(a,refs)?3:0;
export const drunkenSkill=(a,refs=[])=>drunkenMonk(a,refs)?["intrattenere"]:[];
export const drunkenTool=(a,refs=[])=>drunkenMonk(a,refs)?["scorte da mescitore"]:[];
export const tipsyStand=(a,refs=[])=>Boolean(drunkenMonk(a,refs)?.level>=6);
export function redirectAttack(a,{attacker,target,distance,meleeMiss,visible}={},refs=[]){
 const info=ki(a,refs);
 if(!able(a,refs)||drunkenMonk(a,refs).level<6||!info?.pool.available||actionBlock(a,"reaction")||!text(attacker)||!text(target)||norm(attacker)===norm(target)||!meters(distance,1.5)||meleeMiss!==true||visible!==true)throw Error("Andatura Ondeggiante: reazione e 1 Ki dopo un colpo in mischia mancato; altra creatura entro 1,5 m da te, diversa dall’attaccante.");
 const patch=consumeTurnAction(a,"reaction");
 return {...patch,...adjustClassPool(a,info.feature,1),maestro_ubriaco_gioco:{lastRedirect:{attacker:attacker.trim(),target:target.trim(),distance:Number(distance),hit:true}}};
}
export function drunkenLuckAvailable(a,refs=[]){return Boolean(able(a,refs)&&drunkenMonk(a,refs).level>=11&&ki(a,refs)?.pool.available>=2);}
export function cancelDrunkenDisadvantage(a,mode,refs=[]){
 const info=ki(a,refs);
 if(mode!=="disadvantage"||!drunkenLuckAvailable(a,refs)||!info)throw Error("Fortuna dell’Ubriacone richiede svantaggio effettivo e 2 Ki, prima di tirare.");
 return adjustClassPool(a,info.feature,2);
}
export function drunkenFrenzyPlan(a,count,refs=[]){
 if(!able(a,refs)||drunkenMonk(a,refs).level<17||![3,4,5].includes(Number(count))||!turnState(a).attackAction||actionBlock(a,"bonus")||!ki(a,refs)?.pool.available)throw Error("Frenesia Intossicata: dopo l’azione Attaccare, bonus e 1 Ki, 3–5 colpi della Raffica contro creature distinte.");
 return Number(count);
}
export function validateDrunkenTarget(a,target,refs=[]){
 const t=turnState(a);
 if(!drunkenMonk(a,refs)||drunkenMonk(a,refs).level<17||t.bonusAttack?.key!=="flurry"||t.bonusAttack?.drunkenFrenzy!==true||!text(target)||attackLedger(a).some(r=>r.bonusFeature==="flurry"&&norm(r.drunkenTarget)===norm(target)))throw Error("Ogni colpo di Frenesia Intossicata deve avere una creatura distinta effettivamente attaccata.");
 return target.trim();
}

export function drunkenSpellLuck(a,card,options={}){
 if(!options.drunkSpellLuck)return {};
 const refs=options.sourceRefs;
 if(options.drunkSpellDisadvantage!==true||!["melee","ranged"].includes(card?.attributes?.attacco_incantesimo)||!reviewedSpellCandidates(card,options.catalog).some(r=>r.attributes?.attacco_incantesimo===card.attributes.attacco_incantesimo)||options.portentSpell||options.luckySpell||options.favoredSpell||options.duelistSpell)throw Error("Fortuna dell’Ubriacone richiede un tiro per colpire verificato con svantaggio effettivo, prima del tiro.");
 return cancelDrunkenDisadvantage(a,"disadvantage",refs);
}
