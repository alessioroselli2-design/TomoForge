import {heldMonster,heldMonsterNames} from "./holdMonsterRules";
import {turnState,gameRuleset} from "./turnActions";
import {reviewedSpellCandidates} from "./verifiedSpellMechanics";
import {normalizeRuleName as norm} from "./transformationState";
export function monkStunAdvantage(a,target){
 return typeof target==="string"&&target.trim()!==""&&(turnState(a).monkStuns??[]).some(r=>norm(r.target)===norm(target));
}

// PHB 2014, Stunned: automatically fails Strength and Dexterity saves.
// Only the named affected creature, exact verified save ability and actual
// target selected by the player qualify. Legendary Resistance changes a
// failed save to a success only when it was actually used at the table.
const saveAbility=v=>({forza:"Forza",strength:"Forza",destrezza:"Destrezza",dexterity:"Destrezza"})[norm(v)]??null;
export function monkStunnedSaveInfo(a,card,options={}){
 if(gameRuleset(a,options.sourceRefs)!=="2014"||card?.attributes?.danno_dadi_verificati?.mode!=="save")return null;
 const ability=saveAbility(card.attributes.tiro_salvezza),candidates=reviewedSpellCandidates(card,options.catalog),targets=[...new Set([...(turnState(a).monkStuns??[]).map(r=>r.target),...heldMonsterNames(a)])];
 if(!ability||!targets.length||!candidates.length||candidates.some(r=>r.attributes.danno_dadi_verificati?.mode!=="save"||saveAbility(r.attributes.tiro_salvezza)!==ability))return null;
 return {ability,targets};
}
// Shared resolution for a class feature whose save ability is already
// known from its verified rule. The actual creature is matched by name.
export function automaticStunnedSave(a,target,ability,legendaryResistance=false,refs=[]){
 const label=saveAbility(ability)??({for:"Forza",des:"Destrezza"})[ability];
 const active=gameRuleset(a,refs)==="2014"&&label&&(monkStunAdvantage(a,target)||Boolean(target&&heldMonster(a,target)));
 if(typeof legendaryResistance!=="boolean"||legendaryResistance&&!active)throw Error("Resistenza Leggendaria: registra solo la scelta effettiva del bersaglio stordito.");
 if(!active)return null;
 const name=(turnState(a).monkStuns??[]).find(r=>norm(r.target)===norm(target))?.target??heldMonster(a,target)?.hold_monster.target;
 return {target:name,ability:label,outcome:legendaryResistance?"success":"failure",legendaryResistance};
}
export function knownStunnedHitTarget(hit){
 if(hit?.targetCreature===false)return "";
 return hit?.heldMonsterTarget||hit?.curvingShot?.target||hit?.stunning?.target||hit?.monkStunnedTarget||hit?.formTarget||hit?.archerTarget||"";
}
export function monkStunnedSavePlan(a,card,options={}){
 const v=options.monkStunnedSave;if(v==null)return null;
 const info=monkStunnedSaveInfo(a,card,options);
 if(!info||!v||typeof v.target!=="string"||typeof v.legendaryResistance!=="boolean"||!(monkStunAdvantage(a,v.target)||Boolean(v.target&&heldMonster(a,v.target))))throw Error("Colpo Stordente: seleziona una creatura ancora stordita e un incantesimo verificato con TS Forza o Destrezza.");
 if(["wildSurgeSave","houndSave","eldritchSave","coronaSave","magicalAmbush","portentSpell","assassinSpell","spellAugment","splitEnchantment","deathReaper","moonFire","eldritchBeams"].some(k=>Boolean(options[k])))throw Error("Colpo Stordente: un solo calcolo del tiro salvezza per il bersaglio effettivo; non tirare dadi per un TS fallito automaticamente.");
 if(String(options.sculptTargets??"").split(/[,;\n]+/).some(n=>norm(n)===norm(v.target)))throw Error("Il bersaglio stordito è anche protetto da Plasmare Incantesimi: registra l’esito effettivo risolto al tavolo, senza sovrapporre due esiti automatici.");
 return automaticStunnedSave(a,v.target,info.ability,v.legendaryResistance,options.sourceRefs);
}
