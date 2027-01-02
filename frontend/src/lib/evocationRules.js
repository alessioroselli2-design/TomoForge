import {effectiveAbilityModifier} from "./effectiveAbility";
import {overchannelUses} from "./overchannelState";
import {gameClassContexts,spellClassCandidates} from "./classFeatures";
import {normalizeRuleName as norm} from "./transformationState";
import {verifiedSpellMechanics,reviewedSpellCandidates} from "./verifiedSpellMechanics";
export function evoker(a,refs=[]){
 return gameClassContexts(a,refs).find(c=>c.id==="wizard"&&c.edition==="2014"&&c.level>=2&&["scuola di invocazione","evocation","school of evocation"].includes(c.sub))??null;
}
export function reviewedEvocation(card,catalog){
 const checked=verifiedSpellMechanics(card,catalog);
 return reviewedSpellCandidates(card,catalog).length>0&&["invocazione","evocation"].includes(norm(checked?.attributes?.scuola));
}
const spellLevel=card=>{const s=String(card?.attributes?.livello??card?.attributes?.level??"").trim().toLowerCase(),m=s.match(/^([0-9])(?:\s*°)?(?:\s*livello)?$/);return s==="trucchetto"?0:m?Number(m[1]):null;};
const reviewedDamage=(card,catalog,row)=>{
 const checked=verifiedSpellMechanics(card,catalog);
 return reviewedSpellCandidates(card,catalog).length>0&&JSON.stringify(checked?.attributes?.danno_dadi_verificati??null)===JSON.stringify(row??null);
};
export function potentCantrip(a,card,row,options={}){
 return Boolean(evoker(a,options.sourceRefs)?.level>=6&&spellLevel(card)===0&&row?.mode==="save"&&reviewedDamage(card,options.catalog,row));
}
// One actual damage roll of a Wizard evocation spell. Do not duplicate the
// Intelligence bonus across independently resolved beams/rays/direct bursts.
export function empoweredEvocationPlan(a,card,row,perCount,options={}){
 const c=evoker(a,options.sourceRefs);
 if(!c||c.level<10||!["attack","save"].includes(row?.mode)||perCount!==1||!reviewedEvocation(card,options.catalog)||!reviewedDamage(card,options.catalog,row))return null;
 const mechanics=verifiedSpellMechanics(card,options.catalog),level=spellLevel(mechanics);
 const casters=spellClassCandidates(a,mechanics,level,options).filter(c=>c.maxKnownLevel>=level);
 if(!casters.some(c=>c.id==="wizard"))return null;
 const claimed=[options.overchannel===true&&"wizard",options.evocationCaster,options.portentSpell?.caster,options.assassinSpell?.caster,options.luckySpell&&options.luckyClass,options.favoredSpell&&options.favoredClass,(options.seeking===true||options.metamagic==="seeking")&&options.seekingClass,options.periodicCaster,options.powerSurgeSpell&&"wizard"].filter(Boolean);
 const consistent=new Set(claimed).size<=1;
 const caster=consistent?(claimed.length?casters.find(c=>c.id===claimed[0]):casters.length===1?casters[0]:null):null;
 const mod=effectiveAbilityModifier(a,"int",options.dynamic),bonus=mod===null?null:Math.max(0,mod);
 return {casters,caster:caster?.id??null,needsCaster:!caster,bonus:caster?.id==="wizard"?bonus:0,valid:consistent&&bonus!==null};
}
export function sculptSpellPlan(a,card,castLevel,options={}){
 const c=evoker(a,options.sourceRefs),mechanics=verifiedSpellMechanics(card,options.catalog),row=mechanics?.attributes?.danno_dadi_verificati;
 const fields=mechanics?.attributes??{};
 const save=row?.mode==="save"||fields.richiede_tiro_salvezza===true||/\b(forza|destrezza|costituzione|intelligenza|saggezza|carisma|strength|dexterity|constitution|intelligence|wisdom|charisma)\b/.test(norm(fields.tiro_salvezza));
 if(!c||!Number.isInteger(castLevel)||castLevel<0||castLevel>9||!reviewedEvocation(card,options.catalog)||!save)return null;
 const zeroDamage=row?.mode==="save"&&(row.saveSuccess==="half"||row.saveSuccess==="none"&&!potentCantrip(a,mechanics,row,options));
 return {maximum:1+castLevel,zeroDamage};
}
export function resolveSculptSpell(a,card,castLevel,options={}){
 const raw=String(options.sculptTargets??"").trim();if(!raw)return null;
 const plan=sculptSpellPlan(a,card,castLevel,options);
 if(!plan)throw Error("Plasmare Incantesimi richiede un incantesimo di Invocazione verificato con tiro salvezza.");
 const targets=raw.split(/[,;\n]+/).map(x=>x.trim()).filter(Boolean);
 if(!targets.length||targets.length>plan.maximum||targets.some(t=>t.length>100||["self","io","me","me stesso","me stessa","il mio personaggio"].includes(norm(t)))||new Set(targets.map(norm)).size!==targets.length)throw Error("Indica fino a "+plan.maximum+" altre creature visibili, distinte ed effettivamente coinvolte.");
 return {name:String(card.name).slice(0,200),castLevel,targets,zeroDamage:plan.zeroDamage};
}

// Verified instantaneous single damage calculation only. Independent rays
// and periodic damage require a distinct per-event ledger before maxing them.
export function overchannelCastingPlan(a,card,castLevel,options={}){
 const c=evoker(a,options.sourceRefs),mechanics=verifiedSpellMechanics(card,options.catalog),base=spellLevel(mechanics);
 if(!c||c.level<14||!Number.isInteger(castLevel)||castLevel<1||castLevel>5||!base||base>5||base>castLevel||!reviewedSpellCandidates(card,options.catalog).length||!["istantanea","istantaneo","instantaneous"].includes(norm(mechanics?.attributes?.durata))||options.ritual||options.arcanum||options.invocation)return null;
 const casters=spellClassCandidates(a,mechanics,base,options).filter(c=>c.maxKnownLevel>=base);
 if(!casters.some(c=>c.id==="wizard"))return null;
 const claimed=[options.overchannelCaster,options.evocationCaster,options.magicMissiles?.caster,options.rayCaster,options.portentSpell?.caster,options.assassinSpell?.caster,options.luckySpell&&options.luckyClass,options.favoredSpell&&options.favoredClass,options.duelistSpell&&options.duelistClass,(options.seeking===true||options.metamagic==="seeking")&&options.seekingClass].filter(Boolean);
 const caster=(claimed.length?claimed.every(v=>v==="wizard"):casters.length===1&&casters[0].id==="wizard");
 const count=overchannelUses(a);
 if(count>=100)throw Error("Limite del registro Saturazione Magica raggiunto.");
 return {castLevel,casters,validCaster:caster,uses:count,recoilDice:count===0?0:(count+1)*castLevel};
}

export function overchannelPlan(a,card,castLevel,row,perCount,options={}){
 if(perCount!==1||!reviewedDamage(card,options.catalog,row))return null;
 return overchannelCastingPlan(a,card,castLevel,options);
}
