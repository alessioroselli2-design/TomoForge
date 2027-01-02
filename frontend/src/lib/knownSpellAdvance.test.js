import {knownSpellAdvanceEligible,knownSpellAdvanceOptions,replaceKnownSpellAtLevel} from "./knownSpellAdvance";
import {multiclassLevelUpPatch} from "./multiclassLevelUp";
import {buildLevelUpPatch} from "./characterLevelUp";
import {multiclassComposition,classSlots} from "./classFeatures";
const source={edition:"2014"};
const spell=(id,name,livello,scuola="Ammaliamento")=>({id,name,type:"spell",source,attributes:{livello,scuola,tempo_lancio:"1 azione",durata:"Istantanea"}});
const old=spell("old","Charme su Persone",1),new1=spell("new1","Eroismo",1),new2=spell("new2","Frantumare",2,"Invocazione"),new3=spell("new3","Lentezza",3,"Trasmutazione"),cantrip=spell("zero","Luce",0),wizardOut=spell("out","Movimenti del Ragno",2,"Trasmutazione");
const cards=[old,new1,new2,new3,cantrip,wizardOut];
const catalog={edition:"2014",baseSpells:cards,baseSpellAccess:cards.map(r=>({name:r.name,spellLevel:r.attributes.livello,classes:r===wizardOut?["wizard"]:r===old?["bard","sorcerer","wizard","cleric"]:r===new1?["bard","sorcerer"]:["bard","sorcerer","wizard"],coreIndexed:true})),classes:[{name:"Bardo",source},{name:"Chierico",source},{name:"Guerriero",source}],subclasses:[]};
const base={...multiclassComposition([{classe:"Bardo",livello:1},{classe:"Chierico",livello:7}]),for:14,des:14,cos:14,int:12,sag:16,car:16,punti_ferita:50,pf_attuali:50,incantesimi:[{nome:old.name,classe_incantatrice:"bard",livello_incantesimo:1,card_id:old.id},{nome:old.name,classe_incantatrice:"cleric",livello_incantesimo:1,card_id:old.id}]};
test("class level replacement is optional, preserves other classes, rejects shared-slot tiers and cantrips",()=>{
 const a={...base,slot_incantesimi:classSlots(base)};
 const next={...a,...multiclassComposition([{classe:"Bardo",livello:2},{classe:"Chierico",livello:7}])};
 expect(knownSpellAdvanceEligible(a,"Bardo",2)).toBe(true);
 expect(knownSpellAdvanceEligible(a,"Chierico",8)).toBe(false);
 const options=knownSpellAdvanceOptions(a,catalog,"Bardo",2);
 expect(options.from.map(r=>r.index)).toEqual(["0"]);
 expect(options.choices[0].options.map(r=>r.id)).toEqual(["new1"]);
 expect(replaceKnownSpellAtLevel(a,next,catalog,"Bardo",2,{})).toEqual({});
 expect(()=>replaceKnownSpellAtLevel(a,next,catalog,"Bardo",2,{from:"0",to:"new2"})).toThrow();
 expect(()=>replaceKnownSpellAtLevel(a,next,catalog,"Bardo",2,{from:"0",to:"zero"})).toThrow();
 const result=multiclassLevelUpPatch(a,{name:"Bardo",hpMode:"fixed",knownReplacement:{from:"0",to:"new1"}},catalog);
 expect(result.incantesimi[0]).toMatchObject({nome:new1.name,classe_incantatrice:"bard",livello_incantesimo:1});
 expect(result.incantesimi[1]).toEqual(a.incantesimi[1]);
});
test("third caster's class school restriction and actual off-school choice, not total level",()=>{
 const a={...multiclassComposition([{classe:"Guerriero",livello:7,sottoclasse:"Cavaliere Mistico"},{classe:"Mago",livello:3}]),for:14,des:14,cos:14,int:16,sag:10,car:10,
 incantesimi:[{nome:new2.name,classe_incantatrice:"fighter",livello_incantesimo:2,card_id:new2.id},{nome:old.name,classe_incantatrice:"fighter",livello_incantesimo:1,card_id:old.id}]};
 const options=knownSpellAdvanceOptions(a,catalog,"Guerriero",8);
 expect(options.from.map(r=>[r.index,r.unrestricted])).toEqual([["0",false],["1",true]]);
 expect(options.choices[0].options.some(r=>r.id==="out")).toBe(false);
 expect(options.choices[1].options.some(r=>r.id==="out")).toBe(true);
 expect(options.choices[1].options.some(r=>r.id==="new3")).toBe(false);
});
test("single-class level up applies the same verified replacement without guessing an ASI",()=>{
 const a={classe:"Bardo",livello:1,regolamento:"2014",for:14,des:14,cos:14,int:10,sag:10,car:16,punti_ferita:10,pf_attuali:10,incantesimi:[{nome:old.name,classe_incantatrice:"bard",livello_incantesimo:1,card_id:old.id}]};
 const p=buildLevelUpPatch({...a,slot_incantesimi:classSlots(a)},{hpMode:"fixed",increaseCurrent:true,catalog,knownReplacement:{from:"0",to:"new1"}},{});
 expect(p.incantesimi[0]).toMatchObject({nome:new1.name,classe_incantatrice:"bard",livello_incantesimo:1});
});
test("an automatic subclass spell and a feat grant are not ordinary replacement choices",()=>{
 const darkness=spell("darkness","Oscurità",2,"Invocazione");
 const extended={...catalog,baseSpells:[...cards,darkness],baseSpellAccess:[...catalog.baseSpellAccess,{name:darkness.name,spellLevel:2,classes:["sorcerer"],coreIndexed:true}]};
 const a={classe:"Stregone",livello:3,sottoclasse:"Magia delle Ombre",regolamento:"2014",car:16,incantesimi:[{nome:old.name,classe_incantatrice:"sorcerer",livello_incantesimo:1,card_id:old.id},{nome:darkness.name,classe_incantatrice:"sorcerer",livello_incantesimo:2,card_id:darkness.id},{nome:new2.name,classe_incantatrice:"sorcerer",livello_incantesimo:2,card_id:new2.id,origine_talento:"magic-initiate"}]};
 const opts=knownSpellAdvanceOptions(a,extended,"Stregone",4);
 expect(opts.from.map(r=>r.name)).toEqual([old.name]);
 expect(opts.choices[0].options.map(r=>r.name)).not.toContain(darkness.name);
});

test("Divine affinity and ordinary Sorcerer spell share a single class-level replacement, with verified optional Cleric list and spell identities",()=>{
 const {chooseDivineAffinity,divineReplacementOptions,replaceDivineAffinity,divineAffinityKnown}=require('./sorcererOrigins'),{setOptionalSpellLists}=require('./classFeatures');
 const cure=spell('cure','Cura Ferite',1),heal=spell('heal','Parola Guaritrice',1),bless=spell('bless','Benedizione',1),optional=spell('optional','Aura di Vitalità',3),celestial5=spell('cel5','Evoca Celestiale',5),celestial7=spell('cel7','Evoca Celestiale',7);
 const extra=[cure,heal,bless,optional,celestial5,celestial7],cat={...catalog,classes:[...catalog.classes,{name:'Stregone',source}],subclasses:[{name:'Anima Divina',parent:'Stregone',source,progression:[]}],baseSpells:[...cards,...extra],baseSpellAccess:[...catalog.baseSpellAccess,...extra.map(s=>({name:s.name,spellLevel:s.attributes.livello,classes:s===optional||s===celestial5?[]:['cleric'],optionalClasses:s===optional||s===celestial5?['cleric']:[],coreIndexed:true,optionalIndexed:true}))]};
 const composition=(l,cl=7)=>multiclassComposition([{classe:'Stregone',livello:l,sottoclasse:'Anima Divina'},{classe:'Chierico',livello:cl}]);
 const plain={...base,...composition(1),incantesimi:[{nome:old.name,classe_incantatrice:'sorcerer',livello_incantesimo:1,card_id:old.id},{nome:heal.name,classe_incantatrice:'cleric',livello_incantesimo:1,card_id:heal.id}],regolamento:'2014'};
 const a={...plain,...chooseDivineAffinity(plain,'good',cat)};expect(divineAffinityKnown(a,cure,{catalog:cat})).toBe(true);expect(divineReplacementOptions(a,cat)).toEqual([]);
 const next={...a,...composition(2)},ordinary=replaceKnownSpellAtLevel(a,next,cat,'Stregone',2,{from:'0',to:'new1'}),after={...next,...ordinary};expect(after.anima_divina_gioco.replacedAt).toBe(2);expect(divineReplacementOptions(after,cat)).toEqual([]);expect(()=>replaceDivineAffinity(after,heal.id,cat)).toThrow();
 const nextOther={...after,...composition(2,8)};expect(divineReplacementOptions(nextOther,cat)).toEqual([]);
 const third={...after,...composition(3)};expect(divineReplacementOptions(third,cat).map(x=>x.id)).toContain(heal.id);expect(divineReplacementOptions(third,cat).map(x=>x.id)).not.toContain(optional.id);expect(divineReplacementOptions({...third,incantesimi:[...third.incantesimi,{nome:bless.name,classe_incantatrice:'sorcerer',livello_incantesimo:1,card_id:bless.id}]},cat).map(x=>x.id)).not.toContain(bless.id);
 const swapped={...third,...replaceDivineAffinity(third,heal.id,cat)};expect(swapped.anima_divina_gioco).toMatchObject({spell:heal.name,spellLevel:1,replacedAt:3});expect(swapped.incantesimi).toEqual(third.incantesimi);expect(divineAffinityKnown(swapped,cure,{catalog:cat})).toBe(false);expect(divineAffinityKnown(swapped,heal,{catalog:cat})).toBe(true);expect(divineReplacementOptions(swapped,cat)).toEqual([]);
 let ninth={...swapped,...composition(9,1)};expect(divineReplacementOptions(ninth,cat).map(x=>x.id)).not.toContain(celestial5.id);ninth={...ninth,...setOptionalSpellLists(ninth,true,[],'cleric')};expect(divineReplacementOptions(ninth,cat).map(x=>x.id)).toContain(celestial5.id);expect(divineReplacementOptions(ninth,cat).map(x=>x.id)).not.toContain(celestial7.id);
 const high={...ninth,...composition(13,1)};expect(divineReplacementOptions(high,cat).map(x=>x.id)).toEqual(expect.arrayContaining([celestial5.id,celestial7.id]));expect(()=>replaceDivineAffinity(high,celestial7.name,cat)).toThrow();expect(replaceDivineAffinity(high,celestial7.id,cat).anima_divina_gioco.spellLevel).toBe(7);
});
