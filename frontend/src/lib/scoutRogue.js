import {drunkenSpeed} from "./drunkenMonk";
import {swordsSpeed} from "./swordsBard";
import {gameClassContexts,classIncapacitated} from "./classFeatures";
import {turnState,actionBlock,consumeTurnAction} from "./turnActions";
import {normalizeRuleName as norm} from "./transformationState";
import {activePolymorph} from "./shapechanger";
import {activeWildForm} from "./wildShapeRules";
import {stoneSpeedBonus} from "./transmuterRules";
import {bladesongSpeed} from "./bladesinger";
import {gloomSpeed} from "./gloomStalker";
import {terrainMovementCost} from "./movementRules";
import {reviewedSpellCandidates} from "./verifiedSpellMechanics";
export const scoutRogue=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="rogue"&&c.edition==="2014"&&["esploratore (ladro)","esploratore","scout"].includes(c.sub)&&c.level>=3)??null;
export const scoutSkills=(a,refs=[])=>scoutRogue(a,refs)?["natura","sopravvivenza"]:[];
export const scoutExpertise=(a,skill,refs=[])=>scoutSkills(a,refs).includes(norm(skill));
export const scoutSpeed=(a,refs=[])=>scoutRogue(a,refs)?.level>=9&&!activePolymorph(a)?3:0;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.length<=100;
const meters=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const normSpeed=v=>{
 const raw=String(v??"").match(/^(\d+(?:[.,]\d+)?)\s*(?:m|metri)?$/i)?.[1];
 return raw===undefined?null:Number(raw.replace(",","."));
};
export function scoutEffectiveSpeed(a,refs=[],dynamic){
 if(activePolymorph(a))return null;
 const wild=activeWildForm(a),base=normSpeed(String(wild?wild.form.speed:a.velocita??"").split(/[,;]\s*(?=[a-zA-Z])/)[0]);
 if(base===null||base<0||base>1000)return null;
 const conditions=(a.effetti_attivi??[]).filter(r=>r.kind==="condition").map(r=>norm(r.name));
 if(conditions.some(r=>["afferrato","afferrata","grappled","trattenuto","trattenuta","restrained","paralizzato","paralizzata","paralyzed","stordito","stordita","stunned","pietrificato","pietrificata","petrified"].includes(r)))return 0;
 let stone=0;try{stone=stoneSpeedBonus(a,refs);}catch{}
 return base+scoutSpeed(a,refs)+stone+bladesongSpeed(a,refs,dynamic)+gloomSpeed(a,refs)+swordsSpeed(a,refs)+drunkenSpeed(a,refs);
}
export function scoutMovementModes(a,refs=[]){
 const raw=String(activeWildForm(a)?.form.speed??a.velocita??"");
 const match=(...keys)=>{const r=raw.match(new RegExp("(?:^|[,;]\\s*)(?:"+keys.join("|")+")\\s+(\\d+(?:[.,]\\d+)?)\\s*(?:m|metri)?","i"));return r?Number(r[1].replace(",",".")):null;};
 const climb=match("scalare","arrampicarsi","arrampicata","climb"),swim=match("nuotare","nuoto","swim"),bonus=scoutSpeed(a,refs);
 return {climb:climb>0?climb+bonus:null,swim:swim>0?swim+bonus:null};
}
export function scoutState(a){
 const s=a.esploratore_ladro_gioco;
 if(s==null)return {version:1,firstRound:null,ambush:null,lastSkirmisher:null};
 if(s.version!==1||s.firstRound!==null&&(!Number.isInteger(s.firstRound)||s.firstRound<1||s.firstRound>999999)||s.ambush!==null&&(!text(s.ambush.target)||s.ambush.round!==s.firstRound)||s.lastSkirmisher!==null&&(!text(s.lastSkirmisher.target)||!meters(s.lastSkirmisher.moved,1000)))throw Error("Registro Esploratore (Ladro) non riconosciuto.");
 return s;
}
export function scoutSkirmisherMaximum(a,terrain="normal",refs=[],dynamic){
 const speed=scoutEffectiveSpeed(a,refs,dynamic);if(speed===null)return null;if(classIncapacitated(a))return 0;
 const mode=terrain==="difficult"?"magical":terrain;
 const cost=terrainMovementCost(a,{terrain:mode,distance:1},refs).cost;
 const prone=(a.effetti_attivi??[]).some(r=>r.kind==="condition"&&["prono","prona","prone"].includes(norm(r.name)));
 return speed/2/(cost+(prone?1:0));
}
export function scoutSkirmisher(a,{target,distance,enemyEndedTurn,moved,terrain="normal"}={},refs=[],dynamic){
 const speed=scoutEffectiveSpeed(a,refs,dynamic),c=scoutRogue(a,refs),maximum=scoutSkirmisherMaximum(a,terrain,refs,dynamic);
 if(!c||classIncapacitated(a)||activePolymorph(a)||actionBlock(a,"reaction")||!text(target)||enemyEndedTurn!==true||!meters(distance,1.5)||speed===null||speed<=0||!["normal","difficult","nonmagical","magical"].includes(terrain)||maximum===null||!meters(moved,maximum))throw Error("Schermagliatore: reazione alla fine del turno di un nemico entro 1,5 m, massimo metà velocità e costo del terreno.");
 return {...consumeTurnAction(a,"reaction"),esploratore_ladro_gioco:{...scoutState(a),lastSkirmisher:{target:target.trim(),moved:Number(moved),terrain,maximum,noOpportunity:true,round:turnState(a).round}}};
}
export function beginScoutCombat(a,refs=[]){
 const t=turnState(a),s=scoutState(a);
 if(!(scoutRogue(a,refs)?.level>=13)||classIncapacitated(a)||activePolymorph(a)||t.action||t.bonus||t.reaction||t.attackAction||s.firstRound===t.round)throw Error("Registra l’inizio di un combattimento prima di compiere azioni nel primo turno.");
 return {esploratore_ladro_gioco:{...s,firstRound:t.round,ambush:null}};
}
export function scoutAmbush(a,refs=[]){
 const c=scoutRogue(a,refs),s=scoutState(a);
 return c?.level>=13&&!activePolymorph(a)&&s.ambush?.round===turnState(a).round?s.ambush:null;
}
export function scoutFirstRound(a,refs=[]){
 return Boolean(scoutRogue(a,refs)?.level>=13&&!activePolymorph(a)&&scoutState(a).firstRound===turnState(a).round);
}
export const scoutAmbushAdvantage=(a,target,refs=[])=>Boolean(text(target)&&norm(scoutAmbush(a,refs)?.target)===norm(target));
export function scoutAmbushHit(a,{target,outcome,creature=true}={},refs=[]){
 if(!scoutFirstRound(a,refs)||scoutAmbush(a,refs)||outcome==="miss"||creature!==true)return {};
 if(!text(target))throw Error("Indica la prima creatura effettivamente colpita nel primo round.");
 const s=scoutState(a);return {esploratore_ladro_gioco:{...s,ambush:{target:target.trim(),round:turnState(a).round}}};
}

export function restScout(a){return a.esploratore_ladro_gioco?{esploratore_ladro_gioco:{...scoutState(a),firstRound:null,ambush:null}}:{};}
export function scoutSpellAttack(a,card,options={},refs=[]){
 const first=scoutFirstRound(a,refs)&&!scoutAmbush(a,refs);
 if(!first&&!options.scoutSpellOutcome&&!options.scoutSpellTarget)return {};
 if(!["melee","ranged"].includes(card?.attributes?.attacco_incantesimo)||!reviewedSpellCandidates(card,options.catalog).some(r=>r.attributes?.attacco_incantesimo===card.attributes.attacco_incantesimo)) {
  if(options.scoutSpellOutcome||options.scoutSpellTarget)throw Error("Maestro di Imboscate richiede un tiro per colpire verificato.");
  return {};
 }
 if(!first)return {};
 const outcome=options.scoutSpellOutcome||options.damageOutcome,target=options.scoutSpellTarget;
 if(!["hit","critical","miss"].includes(outcome)||!text(target)||options.damageOutcome&&options.scoutSpellOutcome&&options.damageOutcome!==outcome)throw Error("Registra la prima creatura effettivamente colpita o il mancato colpo dell’incantesimo per Maestro di Imboscate.");
 return scoutAmbushHit(a,{target,outcome},refs);
}
