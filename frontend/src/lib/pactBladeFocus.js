import {knownInvocations} from "./warlockInvocations";
import {pactBlade,pactBladeIsHeld,pactBladeAttackBonus,pactRitualAvailable} from "./warlockPacts";
import {spellClassCandidates} from "./classFeatures";
import {verifiedSpellMechanics} from "./verifiedSpellMechanics";
const levelOf=c=>{const s=String(c?.attributes?.livello??"").trim().toLowerCase();return s==="trucchetto"?0:/^[0-9]$/.test(s)?Number(s):null;};
// XGtE p.59: Improved Pact Weapon is an actual held spellcasting focus
// for Warlock spells, not a component substitute for costly/consumed ink.
export function pactBladeFocusInfo(a,card,options={}){
 const refs=options.sourceRefs,catalog=options.catalog;
 if(!knownInvocations(a,refs).includes("improved-pact-weapon")||!card)return null;
 const mechanics=verifiedSpellMechanics(card,catalog),level=levelOf(mechanics),components=mechanics?.attributes?.casting_components_verified;
 if(level===null||components?.material!==true)return null;
 const w=pactBlade(a,catalog,refs),held=Boolean(w&&pactBladeIsHeld(a,w,refs));
 let liveError="";if(held&&w.pactBoundCardId){try{pactBladeAttackBonus(a,w,options.dynamic,refs);}catch(e){liveError=e.message;}}
 const explicit=[options.mentalCastSource,options.healClass,options.spellAugment?.caster,options.wildCaster,options.wildSurgeSave?.caster,options.ritualClass].filter(Boolean);
 const candidate=options.ritual===true?pactRitualAvailable(a,card,options):spellClassCandidates(a,mechanics,level,{...options,learning:false}).some(c=>c.id==="warlock"&&c.maxKnownLevel>=level);
 const reason=options.specialCast||options.invocation?"Questo lancio speciale ha una propria fonte di componenti.":!candidate||explicit.some(id=>id!=="warlock")?"Il focus del Patto vale soltanto per un incantesimo da Warlock.":!held?"Impugna effettivamente l’arma del Patto.":liveError?liveError:components.materialExempt!==true?"Il focus non sostituisce componenti materiali costose, consumate o non verificate.":"";
 return {available:!reason,reason,weapon:w?.name??null,weaponId:w?.id??null,caster:"warlock"};
}
