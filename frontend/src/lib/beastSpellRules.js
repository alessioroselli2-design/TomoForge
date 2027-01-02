import {activeWildForm} from "./wildShapeRules";
import {classState,gameClassContexts,spellClassCandidates,subclassSpellAccess,optionalSpellListsEnabled} from "./classFeatures";
import {reviewedSpellCandidates,verifiedSpellMechanics} from "./verifiedSpellMechanics";
import {activePolymorph} from "./shapechanger";
import {spellIdentityLevel} from "./spellIdentityRules";
import {normalizeRuleName as norm} from "./transformationState";
const key=v=>norm(v).replace(/[^a-z0-9]+/g," ").trim();
const explicitSources=options=>[options.mentalCastSource,options.castClass,options.spellClass,options.healClass,options.spellAugment?.caster,options.wildCaster,options.wildSurgeSave?.caster,options.ritualClass,options.persistentMelee?.caster,options.beamCaster,options.rayCaster].filter(Boolean);
const actualDruidSource=(a,card,level,options)=>{
 const candidates=spellClassCandidates(a,card,level,options).filter(c=>c.maxKnownLevel>=level),access=subclassSpellAccess(a,card,level,options).filter(g=>["druido","druid"].includes(key(g.parent)));
 const indexed=(options.catalog?.baseSpellAccess??[]).some(g=>key(g.name)===key(card.name)&&g.spellLevel===level&&(g.classes?.includes("druid")||g.optionalClasses?.includes("druid")&&optionalSpellListsEnabled(a,"druid")));
 const direct=[...new Set(explicitSources(options))];
 const sourceOk=direct.length===1?direct[0]==="druid"&&candidates.some(c=>c.id==="druid"):direct.length===0&&candidates.length===1&&candidates[0].id==="druid";
 if(options.invocation||options.arcanum)return false;
 return sourceOk&&(indexed||access.length>0);
};
// PHB 2014 p.67: at level 18, the beast can perform V/S components;
// at level 20, Druid-origin spells waive V/S and only ordinary materials
// in both forms. Neither a feat spell nor an unknown source receives it.
export function druidComponentPlan(a,card,options={}){
 const druid=gameClassContexts(a,options.sourceRefs).find(c=>c.id==="druid"&&c.edition==="2014");
 if(!druid||druid.level<18||activePolymorph(a)||!reviewedSpellCandidates(card,options.catalog).length)return null;
 const shape=activeWildForm(a)?"beast":"normal",arch=druid.level>=20;
 if(!arch&&(druid.level<18||shape!=="beast"))return null;
 const mechanics=verifiedSpellMechanics(card,options.catalog),p=mechanics?.attributes?.casting_components_verified,level=spellIdentityLevel(mechanics?.attributes?.livello);
 if(!Number.isInteger(level)||!p||["verbal","somatic","material"].some(k=>typeof p[k]!=="boolean")||![true,false,null].includes(p.materialExempt))return null;
 // A valid beast-form cast already has the Druid-only restriction; the
 // normal form still needs an unambiguous actual class/feat origin.
 if(shape==="beast"?beastSpellBlock(a,mechanics,level,options):!actualDruidSource(a,mechanics,level,options))return null;
 const materialWaived=Boolean(arch&&p.material&&p.materialExempt===true);
 return {spell:card.name,caster:"druid",method:arch?"archdruid":"beast-spells",shape,verbalWaived:Boolean(arch&&p.verbal),somaticWaived:Boolean(arch&&p.somatic),materialWaived,materialRequired:Boolean(p.material&&!materialWaived)};
}
export function beastSpellBlock(a,card,level,options={}){
 if(!classState(a).active.wild)return "";
 const contexts=gameClassContexts(a,options.sourceRefs),druid=contexts.find(c=>c.id==="druid"&&c.edition==="2014");
 if(!druid||druid.level<18)return "Non puoi lanciare incantesimi in Forma Selvatica.";
 if(!activeWildForm(a))return "Forma Selvatica salvata non verificata.";
 if(options.invocation||options.arcanum||explicitSources(options).some(id=>id!=="druid"))return "Incantesimi Bestiali si applica ai soli incantesimi da Druido."; 
 const mechanics=verifiedSpellMechanics(card,options.catalog),p=mechanics?.attributes?.casting_components_verified;
 if(!p||["verbal","somatic","material"].some(k=>typeof p[k]!=="boolean")||![true,false,null].includes(p.materialExempt))return "Componenti non verificate dal manuale: Incantesimi Bestiali non verificabile.";
 const candidates=spellClassCandidates(a,mechanics,level,options).filter(c=>c.maxKnownLevel>=level);
 const access=subclassSpellAccess(a,mechanics,level,options).filter(g=>["druido","druid"].includes(key(g.parent)));
 const granted=access.some(g=>g.mode==="prepared");
 const indexed=(options.catalog?.baseSpellAccess??[]).some(g=>key(g.name)===key(card.name)&&g.spellLevel===level&&(g.classes?.includes("druid")||g.optionalClasses?.includes("druid")&&optionalSpellListsEnabled(a,"druid")));
 const assigned=(Array.isArray(a.incantesimi)?a.incantesimi:[]).some(r=>r&&typeof r==="object"&&r.classe_incantatrice==="druid"&&key(r.nome??r.name)===key(card.name)&&Number(r.livello_incantesimo)===level&&r.preparato!==false&&r.prepared!==false);
 if(!candidates.some(c=>c.id==="druid")||options.ritual&&options.ritualClass&&options.ritualClass!=="druid")return "Incantesimi Bestiali si applica ai soli incantesimi da Druido.";
 if(!indexed&&!access.length)return "Appartenenza dell’incantesimo alla classe Druido non verificata.";
 if(candidates.length>1&&!assigned&&!granted&&!explicitSources(options).includes("druid"))return "Assegna il lancio al Druido nel grimorio per usare Incantesimi Bestiali.";
 if(p.material&&druid.level<20)return "Incantesimi Bestiali: non puoi fornire componenti materiali in Forma Selvatica.";
 if(p.material&&p.materialExempt!==true)return "Arcidruido: le componenti materiali costose, consumate o non verificate non possono essere ignorate in Forma Selvatica.";
 return "";
}
