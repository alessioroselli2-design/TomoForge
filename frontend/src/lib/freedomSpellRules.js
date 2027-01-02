import {normalizeRuleName as norm} from "./transformationState";
import {reviewedSpellCandidates,verifiedSpellMechanics} from "./verifiedSpellMechanics";
import {gameRuleset} from "./turnActions";
// 2014 Freedom of Movement: verified self-cast from Trickster's Escape.
// Ordinary spell targeting is deliberately not inferred from a name alone.
const names=new Set(["liberta di movimento","freedom of movement"]);
const conditionKey=v=>norm(v).trim();
const restraint=new Set(["afferrato","afferrata","grappled","trattenuto","trattenuta","restrained","intralciato","intralciata","manette"]);
const prohibited=new Set(["paralizzato","paralizzata","paralyzed","trattenuto","trattenuta","restrained","intralciato","intralciata"]);
export const isFreedomRestraint=name=>restraint.has(conditionKey(name));
export const isSpeedReduction=name=>["riduzione velocita","speed reduction"].includes(conditionKey(name));
export const freedomConditionRelevant=name=>isFreedomRestraint(name)||prohibited.has(conditionKey(name))||isSpeedReduction(name);
export function validSpeedReduction(row){const r=row?.movement_reduction;return row?.kind==="condition"&&isSpeedReduction(row.name)&&["magic","nonmagical"].includes(row.condition_origin)&&r&&((r.kind==="flat"&&Number.isFinite(r.value)&&r.value>0&&r.value<=1000)||(r.kind==="factor"&&Number.isFinite(r.value)&&r.value>=0&&r.value<1));}
export function speedReductionRows(a){return Array.isArray(a?.effetti_attivi)?a.effetti_attivi.filter(r=>validSpeedReduction(r)&&!(freedomActive(a)&&r.condition_origin==="magic")):[];}
export function speedReductionPlan(a,speed){const rows=speedReductionRows(a),flat=rows.filter(r=>r.movement_reduction.kind==="flat").reduce((n,r)=>n+r.movement_reduction.value,0),factor=rows.filter(r=>r.movement_reduction.kind==="factor").reduce((n,r)=>n*r.movement_reduction.value,1);return Math.max(0,speed-flat)*factor;}
export function freedomCastProvenance(a,card,rules,options,invocationKey){
 if(invocationKey!=="tricksters-escape")return null;
 const mechanics=verifiedSpellMechanics(card,options.catalog),p=mechanics?.attributes??{};
 if(gameRuleset(a,options.sourceRefs)!=="2014"||!reviewedSpellCandidates(card,options.catalog).length||!names.has(norm(card.name))||!/^4(?:\s*°)?(?:\s*livello)?$/.test(String(p.livello??"").trim())||rules.mode!=="rounds"||![600,1200].includes(rules.rounds)||rules.concentration)throw Error("Libertà di Movimento: incantesimo, durata ed edizione non verificati.");
 return {version:1,self:true,origin:"tricksters-escape"};
}
export function validFreedomEffect(row){
 const p=row?.freedom_movement;
 return row?.kind==="spell"&&names.has(norm(row.name))&&row.concentration===false&&row.mode==="rounds"&&Number.isInteger(row.remaining_rounds)&&row.remaining_rounds>=1&&row.remaining_rounds<=1200&&p?.version===1&&p.self===true&&p.origin==="tricksters-escape";
}
export const freedomActive=a=>Array.isArray(a?.effetti_attivi)&&a.effetti_attivi.some(validFreedomEffect);
export function freedomBlocksCondition(a,name,origin){
 return freedomActive(a)&&origin==="magic"&&prohibited.has(conditionKey(name));
}
export function freedomSuppressesCondition(a,row){
 return row?.kind==="condition"&&(freedomBlocksCondition(a,row.name,row.condition_origin)||freedomActive(a)&&isSpeedReduction(row.name)&&row.condition_origin==="magic");
}
export function freedomEscapeTargets(a){
 return freedomActive(a)&&Array.isArray(a.effetti_attivi)?a.effetti_attivi.filter(r=>r.kind==="condition"&&isFreedomRestraint(r.name)&&r.condition_origin!=="magic"):[];
}
