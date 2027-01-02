import {abjurer,reviewedAbjuration} from "./abjuration";
import {spellClassCandidates} from "./classFeatures";
import {verifiedSpellMechanics} from "./verifiedSpellMechanics";
import {normalizeRuleName as norm} from "./transformationState";
import {resolveCheck} from "./checkRules";
const key=v=>norm(v).replace(/[^a-z0-9]+/g," ").trim();
const integer=(v,min,max)=>/^\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
export function dispelCheckPlan(a,card,slotLevel,options={}){
 const checked=verifiedSpellMechanics(card,options.catalog),name=key(checked?.name);
 if(!/^3(?:\s*°)?(?:\s*livello)?$/.test(String(checked?.attributes?.livello??"").trim().toLowerCase())||!reviewedAbjuration(card,options.catalog))return null;
 const kind=["controincantesimo","contro incantesimo","counterspell"].includes(name)?"counter":["dissolvi magie","dissolvi magia","dispel magic"].includes(name)?"dispel":null;
 if(!kind||!Number.isInteger(slotLevel)||slotLevel<3||slotLevel>9||options.ritual||options.invocation||options.arcanum)return null;
 const casters=spellClassCandidates(a,checked,3,options).filter(c=>c.edition==="2014"&&c.maxKnownLevel>=3&&c.attack!==null);
 if(!casters.length)return null;
 return {kind,casters,slotLevel,improved:Boolean(abjurer(a,options.sourceRefs)?.level>=10)};
}
// These are real ability checks in the course of this cast, not a subsequent
// roll that could be repeated until success. A separate spell on the same
// target needs its own roll if its actual level exceeds the slot.
export function resolveDispelChecks(a,card,slotLevel,options={}){
 const v=options.dispelResolution;
 if(v==null)return null;
 const plan=dispelCheckPlan(a,card,slotLevel,options);
 if(!plan||!v||typeof v!=="object")throw Error("Regole di dissolvimento non verificate per questo lancio.");
 const caster=v.caster?plan.casters.find(c=>c.id===v.caster):plan.casters.length===1?plan.casters[0]:null;
 const target=String(v.target??"").trim(),type=v.targetType;
 if(!caster||!target||target.length>100||!(plan.kind==="counter"?type==="creature"&&v.visibleCasting===true:["creature","object","effect"].includes(type)))throw Error("Indica la classe incantatrice e il bersaglio effettivo.");
 if(!Array.isArray(v.spells)||v.spells.length<(plan.kind==="counter"?1:0)||v.spells.length>(plan.kind==="counter"?1:12))throw Error("Indica gli incantesimi effettivi sul bersaglio.");
 const entries=v.spells.map(r=>{
  if(!r||typeof r!=="object")throw Error("Incantesimo non riconosciuto.");
  const name=String(r.name??"").trim(),level=integer(r.level,0,9);
  if(!name||name.length>100||level===null)throw Error("Indica nome e livello effettivo di ogni incantesimo.");
  if(level<=slotLevel)return {name,level,automatic:true,total:null,dc:null,success:true};
  const bonusRaw=String(r.bonus??"").trim();
  const bonus=bonusRaw===""?0:/^[+-]?\d+$/.test(bonusRaw)?Number(bonusRaw):NaN;
  if(!Number.isInteger(bonus)||bonus<-20||bonus>30)throw Error("Bonus o malus esterno non valido.");
  const result=resolveCheck(a,{kind:"ability",ability:caster.ability,roll:r.roll,second:r.second??"",externalMode:r.externalMode??"normal",abjurationCheck:plan.improved},options.sourceRefs,options.dynamic,options.catalog);
  const total=result.total+bonus,dc=10+level;
  return {name,level,automatic:false,total,dc,success:total>=dc,die:result.die,parts:result.parts.map(p=>({label:p.label,value:p.value})),externalBonus:bonus};
 });
 return {kind:plan.kind,slotLevel,target,targetType:type,caster:caster.name,improved:plan.improved,entries,ended:entries.filter(r=>r.success).length};
}
export function dispelSummary(result){
 if(!result)return null;
 const {kind,slotLevel,target,targetType,caster,improved,entries,ended}=result;
 return {kind,slotLevel,target,targetType,caster,improved,ended,entries:entries.map(({name,level,automatic,total,dc,success})=>({name,level,automatic,total,dc,success}))};
}
