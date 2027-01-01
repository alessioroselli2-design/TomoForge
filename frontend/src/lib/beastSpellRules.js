import {activeWildForm} from "./wildShapeRules";
import {classState,gameClassContexts,spellClassCandidates,subclassSpellAccess,optionalSpellListsEnabled} from "./classFeatures";
import {verifiedSpellMechanics} from "./verifiedSpellMechanics";
import {normalizeRuleName as norm} from "./transformationState";
const key=v=>norm(v).replace(/[^a-z0-9]+/g," ").trim();
export function beastSpellBlock(a,card,level,options={}){
 if(!classState(a).active.wild)return "";
 const contexts=gameClassContexts(a,options.sourceRefs),druid=contexts.find(c=>c.id==="druid"&&c.edition==="2014");
 if(!druid||druid.level<18)return "Non puoi lanciare incantesimi in Forma Selvatica.";
 if(!activeWildForm(a))return "Forma Selvatica salvata non verificata.";
 if(options.invocation||options.arcanum)return "Incantesimi Bestiali si applica ai soli incantesimi da Druido.";
 const mechanics=verifiedSpellMechanics(card,options.catalog),p=mechanics?.attributes?.casting_components_verified;
 if(!p||["verbal","somatic","material"].some(k=>typeof p[k]!=="boolean")||![true,false,null].includes(p.materialExempt))return "Componenti non verificate dal manuale: Incantesimi Bestiali non verificabile.";
 const candidates=spellClassCandidates(a,mechanics,level,options).filter(c=>c.maxKnownLevel>=level);
 const access=subclassSpellAccess(a,mechanics,level,options).filter(g=>["druido","druid"].includes(key(g.parent)));
 const granted=access.some(g=>g.mode==="prepared");
 const indexed=(options.catalog?.baseSpellAccess??[]).some(g=>key(g.name)===key(card.name)&&g.spellLevel===level&&(g.classes?.includes("druid")||g.optionalClasses?.includes("druid")&&optionalSpellListsEnabled(a,"druid")));
 const assigned=(Array.isArray(a.incantesimi)?a.incantesimi:[]).some(r=>r&&typeof r==="object"&&r.classe_incantatrice==="druid"&&key(r.nome??r.name)===key(card.name)&&Number(r.livello_incantesimo)===level&&r.preparato!==false&&r.prepared!==false);
 if(!candidates.some(c=>c.id==="druid")||options.ritual&&options.ritualClass&&options.ritualClass!=="druid")return "Incantesimi Bestiali si applica ai soli incantesimi da Druido.";
 if(!indexed&&!access.length)return "Appartenenza dell’incantesimo alla classe Druido non verificata.";
 if(contexts.length>1&&candidates.length>1&&!assigned&&!granted)return "Assegna il lancio al Druido nel grimorio per usare Incantesimi Bestiali.";
 if(p.material&&druid.level<20)return "Incantesimi Bestiali: non puoi fornire componenti materiali in Forma Selvatica.";
 if(p.material&&p.materialExempt!==true)return "Arcidruido: le componenti materiali costose, consumate o non verificate non possono essere ignorate in Forma Selvatica.";
 return "";
}
