import {heldMonster} from "./holdMonsterRules";
import {cosmicOmenLast,recordCosmicOmenTableResult} from './starryForm';
import {gameClassContexts,spellClassCandidates} from './classFeatures';
import {turnState} from './turnActions';
import {reviewedSpellCandidates,verifiedSpellMechanics} from './verifiedSpellMechanics';
import {normalizeRuleName as norm} from './transformationState';
import {monkStunAdvantage} from './monkStunRules';

// Only link a real, previously declared creature's actual save to a
// reviewed instantaneous single-creature spell. Never infer a DM's roll,
// transfer damage to another sheet, or apply the reaction to an area.
export function cosmicOmenSavingSpellPlan(attrs,card,level,options={}){
 let p,turn;try{p=cosmicOmenLast(attrs);turn=turnState(attrs);}catch{return null;}
 if(!p||p.target!=='visible'||p.event!=='save'||p.applied||p.expired||p.round!==turn.round||!turn.reaction||!gameClassContexts(attrs,options.sourceRefs).some(c=>c.id==='druid'&&c.edition==='2014'&&c.level>=6&&c.sub==='circolo delle stelle'))return null;
 const mechanics=verifiedSpellMechanics(card,options.catalog),v=mechanics?.attributes;
 if(!reviewedSpellCandidates(card,options.catalog).length||!['istantanea','instantaneous'].includes(norm(v?.durata))||v?.bersagli_massimi!==1||v.bersagli_solo_creature!==true||v.danno_dadi_verificati?.mode!=='save'||v.danno_dadi_verificati?.per)return null;
 if(level>0&&v.bersagli_aumento_slot!==false)return null;
 const range=norm(v.gittata).match(/^(\d+(?:[.,]\d+)?)\s*(?:m|metri)(?:\s|$)/);
 if(!range||p.distance>Number(range[1].replace(',','.')))return null;
 if(['forza','strength','destrezza','dexterity'].includes(norm(v.tiro_salvezza))&&(monkStunAdvantage(attrs,p.name)||Boolean(p.name&&heldMonster(attrs,p.name))))return null;
 const casters=spellClassCandidates(attrs,mechanics,level,options).filter(c=>Number.isInteger(c.dc)&&c.dc>0&&c.maxKnownLevel>=level);
 return casters.length?{name:p.name,modifier:p.modifier,casters}:null;
}
export function cosmicOmenSavingSpell(attrs,card,level,options={}){
 const input=options.cosmicOmenSave;
 if(!input)return null;
 const plan=cosmicOmenSavingSpellPlan(attrs,card,level,options);
 if(!plan||input.name!==plan.name)throw Error('Presagio Cosmico: il tiro dichiarato non corrisponde al bersaglio o è già stato registrato.');
 if(['wildSurgeSave','houndSave','eldritchSave','coronaSave','monkStunnedSave','magicalAmbush','metamagicSave','splitEnchantment','deathReaper','twinnedSaveDamage','portentSpell','damageOutcome','ritual','scribeMind','moonFire','bladesingerCantrip','trickeryOrigin','spiritGhost','eldritchBeams'].some(k=>Boolean(options[k]))||['twinned','heightened','careful','distant'].includes(options.metamagic))throw Error('Presagio Cosmico: non combinare altre risoluzioni del tiro o diversi bersagli; registra il tiro al tavolo.');
 const caster=input.caster?plan.casters.find(c=>c.id===input.caster):plan.casters.length===1?plan.casters[0]:null;
 if(!caster||[options.wildCaster,options.mentalCastSource,options.healClass,options.clericPotentCaster,options.evocationCaster,options.deathNecroticCaster,options.artificerFocusCaster].filter(Boolean).some(id=>id!==caster.id))throw Error('Presagio Cosmico: seleziona la classe effettiva del lancio.');
 const patch=recordCosmicOmenTableResult(attrs,input.before),total=patch.presagio_cosmico_gioco.last.applied.total,success=total>=caster.dc;
 if(input.legendary===true&&success)throw Error('La Resistenza Leggendaria si usa soltanto dopo un tiro fallito.');
 return {name:plan.name,before:Number(input.before),total,dc:caster.dc,caster:caster.id,outcome:success||input.legendary===true?'success':'failure',patch};
}

export function cosmicOmenSavingDamageOptions(event,options){return event?{...options,damageOutcome:event.outcome,clericPotentCaster:event.caster,evocationCaster:event.caster,deathNecroticCaster:event.caster}:options;}
