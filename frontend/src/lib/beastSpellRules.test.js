import {druidComponentPlan} from "./beastSpellRules";
import {druidicFocusInfo} from "./druidicFocusRules";
import {somaticHandsPlan} from "./warCasterHands";
import {turnState} from "./turnActions";
import {sandboxMultiCharacter,sandboxCharacter} from "./classSandbox";
import {catalog as wildCatalog} from "./wildShapeFixtures";
import {applyClassFeature} from "./classFeatures";
import {nextRound,activateSpell,spellCastBlock} from "./characterLivingCards";
const noMaterial={verbal:true,somatic:true,material:false,materialExempt:true};
const component=(name,level,classes,profile=noMaterial)=>({id:name,name,type:"spell",attributes:{livello:level,durata:"Istantanea",tempo_lancio:"1 azione",concentrazione:"No",classi:classes,casting_components_verified:profile}});
const cure=component("Cura Ferite",1,"Druido, Chierico"),magic=component("Dardo Incantato",1,"Mago");
const moon=component("Bagliore Lunare",2,"Druido",{...noMaterial,material:true,materialExempt:true});
const awaken=component("Risveglio",5,"Druido",{...noMaterial,material:true,materialExempt:false});
const catalog={edition:"2014",baseSpells:[cure,magic,moon,awaken],baseSpellAccess:[{name:cure.name,spellLevel:1,classes:["druid","cleric"],coreIndexed:true},{name:magic.name,spellLevel:1,classes:["wizard"],coreIndexed:true},{name:moon.name,spellLevel:2,classes:["druid"],coreIndexed:true},{name:awaken.name,spellLevel:5,classes:["druid"],coreIndexed:true}]};
const merge=(a,p)=>({...a,...p});
const known=(card,caster)=>({nome:card.name,classe_incantatrice:caster,livello_incantesimo:card.attributes.livello});
const shaped=a=>{a=merge(a,applyClassFeature(a,"wild-shape",{catalog:wildCatalog,recordId:"Lupo"}));return merge(a,nextRound(a));};
const block=(a,card,extra={})=>spellCastBlock(a,card,{catalog,...extra});
test("Beast Spells uses the actual druid class level and verified components, not total level or user-entered fake flags",()=>{
 const a=shaped({...sandboxMultiCharacter([{classe:"Druido",livello:17,sottoclasse:"Circolo della Luna"},{classe:"Mago",livello:3}]),incantesimi:[known(cure,"druid"),known(magic,"wizard")]});
 expect(block(a,cure)).toMatch(/Forma Selvatica/);
 const b=shaped({...sandboxMultiCharacter([{classe:"Druido",livello:18,sottoclasse:"Circolo della Luna"},{classe:"Mago",livello:2}]),incantesimi:[known(cure,"druid"),known(magic,"wizard"),known(moon,"druid")]});
 expect(block(b,cure)).toBe("");
 expect(activateSpell(b,cure,{id:"c",catalog}).slot_incantesimi.find(r=>r.livello===1).usati).toBe(1);
 expect(block(b,magic)).toMatch(/soli incantesimi da Druido/);
 const fake={...moon,attributes:{...moon.attributes,casting_components_verified:noMaterial}};
 expect(block(b,fake)).toMatch(/componenti materiali/);
 expect(block(b,cure,{catalog:{edition:"2014",baseSpells:[]}})).toMatch(/Componenti non verificate/);
});
test("shared spells assigned to a different caster do not bypass the Druid-only rule; ambiguous legacy entries must be assigned",()=>{
 const seed=sandboxMultiCharacter([{classe:"Druido",livello:18,sottoclasse:"Circolo della Luna"},{classe:"Chierico",livello:2}]);
 const a=shaped({...seed,incantesimi:[known(cure,"cleric")]});
 expect(block(a,cure)).toMatch(/soli incantesimi da Druido/);
 const b=shaped({...seed,incantesimi:[cure.name]});expect(block(b,cure)).toMatch(/Assegna/);
 const c=shaped({...seed,incantesimi:[known(cure,"druid"),known(cure,"cleric")]});expect(block(c,cure)).toBe("");
});
test("Archdruid can ignore only noncost nonconsumed material, never unknown flags",()=>{
 const a=shaped({...sandboxCharacter("Druido",20,"Circolo della Luna"),incantesimi:[moon.name,awaken.name]});
 expect(block(a,moon)).toBe("");
 expect(activateSpell(a,moon,{id:"moon",catalog}).slot_incantesimi.find(r=>r.livello===2).usati).toBe(1);
 expect(block(a,awaken)).toMatch(/costose, consumate/);
 const unknown={...moon,attributes:{...moon.attributes,casting_components_verified:{...noMaterial,material:true,materialExempt:null}}};
 expect(block(a,unknown,{catalog:{...catalog,baseSpells:[unknown]}})).toMatch(/non verificate/);
});

const hands={equipaggiamento_attivo:{main:{card_id:"staff",name:"Bastone Ferrato",type:"weapon"},off:{card_id:"shield",name:"Scudo",type:"armor"}}};
test("2014 Archdruid ignores verified normal-form V/S components with both hands occupied, without War Caster or changing real equipment",()=>{
 const a={...sandboxCharacter("Druido",20,"Circolo della Luna"),...hands,incantesimi:[known(cure,"druid"),known(moon,"druid"),known(awaken,"druid")]};
 expect(druidComponentPlan(a,cure,{catalog})).toMatchObject({method:"archdruid",shape:"normal",verbalWaived:true,somaticWaived:true,materialRequired:false,materialWaived:false});
 expect(somaticHandsPlan(a,cure,{catalog})).toBeNull();expect(block(a,cure)).toBe("");
 const b=merge(a,activateSpell(a,cure,{id:"arch-cure",catalog}));expect(turnState(b).lastDruidComponentCasting).toMatchObject({spell:cure.name,method:"archdruid",shape:"normal",somaticWaived:true});expect(b.equipaggiamento_attivo).toEqual(a.equipaggiamento_attivo);
 expect(druidComponentPlan(a,moon,{catalog})).toMatchObject({materialWaived:true,materialRequired:false});expect(druidicFocusInfo(a,moon,{catalog})).toBeNull();
 expect(druidComponentPlan(a,awaken,{catalog})).toMatchObject({materialWaived:false,materialRequired:true});
 expect(block({...a,livello:19},cure)).toMatch(/Componenti somatiche/);
 const nonDruid={...a,incantesimi:[known(magic,"wizard")]};expect(druidComponentPlan(nonDruid,magic,{catalog})).toBeNull();
});
test("Druid 18 in actual beast shape can supply V/S despite old equipment, but not another class or material components",()=>{
 const a=shaped({...sandboxMultiCharacter([{classe:"Druido",livello:18,sottoclasse:"Circolo della Luna"},{classe:"Chierico",livello:2}]),...hands,incantesimi:[known(cure,"druid"),known(moon,"druid")]});
 expect(druidComponentPlan(a,cure,{catalog})).toMatchObject({method:"beast-spells",shape:"beast",verbalWaived:false,somaticWaived:false});
 expect(block(a,cure)).toBe("");expect(block(a,cure,{healClass:"cleric"})).toMatch(/soli incantesimi da Druido/);expect(block(a,moon)).toMatch(/componenti materiali/);
 const b=merge(a,activateSpell(a,cure,{id:"beast-vs",catalog}));expect(turnState(b).lastDruidComponentCasting.method).toBe("beast-spells");
});

test("Archdruid does not waive components when the actual selected source is an independent feat",()=>{
 const craft=component("Artificio Druidico",0,"Druido"),c={...catalog,baseSpells:[...catalog.baseSpells,craft],baseSpellAccess:[...catalog.baseSpellAccess,{name:craft.name,spellLevel:0,classes:["druid"],coreIndexed:true}]};
 const a={...sandboxCharacter("Druido",20,"Circolo della Luna"),...hands,incantesimi:[known(craft,"druid")],talenti:[{nome:"Iniziato Alla Magia",automazione:"magic-initiate",classe_talento:"druid",trucchetti_talento:[{id:craft.id,name:craft.name,level:0}]}]};
 expect(druidComponentPlan(a,craft,{catalog:c,mentalCastSource:"druid"})?.method).toBe("archdruid");
 expect(druidComponentPlan(a,craft,{catalog:c,mentalCastSource:"feat-magic-initiate"})).toBeNull();
 expect(somaticHandsPlan(a,craft,{catalog:c,mentalCastSource:"feat-magic-initiate"})?.block).toMatch(/Componenti somatiche/);
});
