import {gameRuleset} from "./turnActions";
import {combatArmorClass} from "./warMagic";
import {reviewedSpellCandidates,verifiedSpellMechanics} from "./verifiedSpellMechanics";
import {normalizeRuleName as norm} from "./transformationState";
const integer=(v,min,max)=>["number","string"].includes(typeof v)&&String(v).trim()!==""&&Number.isInteger(Number(v))&&Number(v)>=min&&Number(v)<=max;
const actualAC=v=>v===null||typeof v==="number"&&Number.isInteger(v)&&v>0&&v<=100;
export function verifiedShieldSpell(card,catalog){
 const c=verifiedSpellMechanics(card,catalog),v=c?.attributes,p=v?.shield_spell_verified;
 return reviewedSpellCandidates(card,catalog).length>0&&["scudo","shield"].includes(norm(c?.name))&&Number(v?.livello)===1&&p?.armorBonus===5&&p?.magicMissileImmunity===true&&p?.duration==="next-turn"&&/^(?:1\s+|una\s+)?(?:reazione|reaction)\b/.test(norm(v.tempo_lancio))&&/^(?:1|one|un)\s+(?:round|turno)$/.test(norm(v.durata))?c:null;
}
// PHB 2014 p.275: reaction to an actual hit or Magic Missile targeting;
// +5 AC (including the triggering hit) and missile immunity until your next turn.
export function shieldSpellAvailable(a,card,options={}){
 return Boolean(gameRuleset(a,options.sourceRefs)==="2014"&&verifiedShieldSpell(card,options.catalog));
}
export function validShieldSpellEvent(v){
 if(!v||v.version!==1||!["attack","missile"].includes(v.trigger)||!Number.isInteger(v.round)||v.round<1||v.round>999999||!actualAC(v.beforeAC)||!actualAC(v.afterAC)||v.afterAC!==(v.beforeAC===null?null:v.beforeAC+5)||typeof v.prevented!=="boolean")return false;
 if(v.trigger==="missile")return v.prevented===true&&v.attackTotal===null&&v.natural20===false;
 return v.beforeAC!==null&&integer(v.attackTotal,1,100)&&typeof v.attackTotal==="number"&&typeof v.natural20==="boolean"&&(v.natural20||v.attackTotal>=v.beforeAC)&&v.prevented===(!v.natural20&&v.attackTotal<v.afterAC);
}
export function validShieldSpellEffect(row){
 return Boolean(row?.kind==="spell"&&["scudo","shield"].includes(norm(row.name))&&row.source_card_id&&row.concentration===false&&row.mode==="rounds"&&row.remaining_rounds===1&&validShieldSpellEvent(row.shield_spell));
}
export function shieldSpellActive(a){return (a?.effetti_attivi??[]).some?.(validShieldSpellEffect)===true;}
export const shieldSpellAC=a=>shieldSpellActive(a)?5:0;
export function shieldSpellPlan(a,card,options={}){
 const input=options.shieldSpell;
 if(!shieldSpellAvailable(a,card,options)){if(input)throw Error("Scudo: serve la fonte verificata 2014.");return null;}
 if(shieldSpellActive(a))throw Error("Scudo è già attivo fino all’inizio del prossimo turno.");
 if(!input||typeof input!=="object"||!["attack","missile"].includes(input.trigger)||input.targeted!==true||options.ritual||options.invocation||options.arcanum||options.warCaster||options.metamagic==="quickened"||options.metamagic==="twinned")throw Error("Scudo: indica l’attacco che ti ha effettivamente colpito o Dardo Incantato che ti bersaglia.");
 const beforeAC=combatArmorClass(a,options.sourceRefs,options.dynamic),afterAC=beforeAC===null?null:beforeAC+5,round=a.turno_gioco?.round??1;
 if(input.trigger==="missile")return {version:1,trigger:"missile",round,beforeAC,afterAC,attackTotal:null,natural20:false,prevented:true};
 if(beforeAC===null||!integer(input.attackTotal,1,100)||typeof input.natural20!=="boolean"||!input.natural20&&Number(input.attackTotal)<beforeAC)throw Error("Scudo: indica il totale effettivo del tiro che ti ha colpito (o 20 naturale) e attendi la CA effettiva.");
 return {version:1,trigger:"attack",round,beforeAC,afterAC,attackTotal:Number(input.attackTotal),natural20:input.natural20,prevented:!input.natural20&&Number(input.attackTotal)<afterAC};
}
