import {normalizeRuleName as norm} from "./transformationState";
import {reviewedSpellCandidates,verifiedSpellMechanics} from "./verifiedSpellMechanics";
import {gameRuleset} from "./turnActions";
import {spellClassCandidates} from "./classFeatures";
import {invocationSpell,invocationPactSlot} from "./warlockInvocations";
import {gameSlots} from "./characterPlay";
// Shared selection for verified personal/area control spells. Class owns
// the DC, actual slot owns upcast values; total multiclass level owns PB.
export function reviewedControlSpell(a,card,options,config){
 if(!config.names.has(norm(card?.name))||gameRuleset(a,options.sourceRefs)!=="2014"||!reviewedSpellCandidates(card,options.catalog).length)return null;
 const mechanics=verifiedSpellMechanics(card,options.catalog),tier=String(mechanics?.attributes?.livello??"").trim().match(/^([1-9])(?:\s*°)?(?:\s*livello)?$/);
 return tier&&Number(tier[1])===config.tier?mechanics:null;
}
export function controlSpellCasters(a,card,options,config){
 const mechanics=reviewedControlSpell(a,card,options,config);
 return mechanics?spellClassCandidates(a,mechanics,config.tier,{...options,invocation:false}).filter(c=>c.maxKnownLevel>=config.tier&&Number.isInteger(c.dc)):[];
}
export function controlSpellContext(a,card,options,config){
 const invocation=options.invocation===true&&invocationSpell(a,card,options.sourceRefs)?.key===config.invocation,mechanics=reviewedControlSpell(a,card,options,config);
 if(!invocation&&!mechanics)return null;
 if(!mechanics)throw Error(config.name+": fonte verificata richiesta.");
 const candidates=invocation?spellClassCandidates(a,mechanics,config.tier,options).filter(c=>c.id==="warlock"):controlSpellCasters(a,card,options,config);
 const caster=invocation?candidates[0]:options[config.casterField]?candidates.find(c=>c.id===options[config.casterField]):candidates.length===1?candidates[0]:null;
 if(!Number.isInteger(caster?.dc))throw Error(config.name+": scegli la classe effettiva del lancio, con CD verificata.");
 let slot;
 if(invocation)slot=invocationPactSlot(a,config.tier,options.sourceRefs);
 else if(options.specialCast===true&&options.slot==="free")slot={level:config.tier};
 else if(!options.ritual&&!options.arcanum){const available=gameSlots(a).filter(r=>Number(r.level)>=config.tier&&r.used<r.total).sort((a,b)=>Number(a.level)-Number(b.level)||a.index-b.index);slot=options.slot==null||options.slot==="auto"||options.slot===""?available[0]:available.find(r=>r.index===Number(options.slot));}
 const level=Number(slot?.level);if(!Number.isInteger(level)||level<config.tier||level>9)throw Error(config.name+(invocation?": nessuno slot di Magia del Patto disponibile.":": nessuno slot compatibile disponibile."));
 return {dc:caster.dc,slotLevel:level,...(invocation?{}:{caster:caster.id})};
}
