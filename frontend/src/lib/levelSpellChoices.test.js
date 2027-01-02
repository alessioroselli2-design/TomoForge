import {levelSpellGrants,applyLevelSpellChoices,levelSpellChoiceOptions} from "./levelSpellChoices";
import {multiclassComposition,classSlots} from "./classFeatures";
import {multiclassLevelUpPatch} from "./multiclassLevelUp";
import {buildLevelUpPatch} from "./characterLevelUp";
import {knownSpell} from "./characterLivingCards";
const spell=(id,name,livello,classes,scuola="Invocazione")=>({id,name,type:"spell",source:{edition:"2014"},attributes:{livello,tempo_lancio:"1 azione",durata:"Istantanea",scuola},classes});
const old=spell("old","Charme su Persone",1,["bard","wizard"],"Ammaliamento"),hero=spell("hero","Eroismo",1,["bard"],"Ammaliamento"),bless=spell("bless","Benedizione",1,["cleric"],"Ammaliamento"),thunder=spell("thunder","Onda Tonante",1,["bard","wizard","sorcerer"]),higher=spell("higher","Frantumare",2,["bard","wizard"]),fire=spell("fire","Dardo di Fuoco",0,["wizard","sorcerer"]),hand=spell("hand","Mano Magica",0,["wizard","bard"],"Evocazione"),minor=spell("minor","Illusione Minore",0,["wizard","bard"],"Illusione"),bolt=spell("bolt","Dardo Mistico",0,["warlock"]),hex=spell("hex","Sortilegio",1,["warlock"]),arcanum=spell("arc6","Carne in Pietra",6,["warlock","wizard"],"Trasmutazione"),wizard3=spell("wizard3","Palla di Fuoco",3,["wizard"]);
const cards=[old,hero,bless,thunder,higher,fire,hand,minor,bolt,hex,arcanum,wizard3],catalog={edition:"2014",baseSpells:cards,baseSpellAccess:cards.map(r=>({name:r.name,spellLevel:r.attributes.livello,classes:r.classes,coreIndexed:true})),classes:[],subclasses:[]};
const row=(r,c)=>({nome:r.name,classe_incantatrice:c,livello_incantesimo:r.attributes.livello,card_id:r.id});
const attr={regolamento:"2014",for:14,des:14,cos:14,int:16,sag:16,car:16,punti_ferita:50,pf_attuali:45,incantesimi:[]};
const comp=rows=>({...attr,...multiclassComposition(rows)});
const grants=(before,after,name,n)=>levelSpellGrants(before,after,name,n).map(g=>[g.key,g.max]);
const options=(a,b,name,n)=>levelSpellChoiceOptions(a,b,catalog,name,n).flatMap(g=>g.options.map(r=>[g.key,r.id]));
test("Bard 1 -> 2 grants just one new spell, no shared-slot tier, and preserves the cleric's spell",()=>{
 const a={...comp([{classe:"Bardo",livello:1},{classe:"Chierico",livello:7}]),incantesimi:[row(old,"bard"),row(bless,"cleric")]},b={...a,...multiclassComposition([{classe:"Bardo",livello:2},{classe:"Chierico",livello:7}])};
 expect(grants(a,b,"Bardo",2)).toEqual([["known",1]]);expect(options(a,b,"Bardo",2)).toEqual([["known","hero"],["known","thunder"]]);
 expect(()=>applyLevelSpellChoices(a,b,catalog,"Bardo",2,{known:["hero","thunder"]})).toThrow();expect(()=>applyLevelSpellChoices(a,b,catalog,"Bardo",2,{known:["higher"]})).toThrow();expect(()=>applyLevelSpellChoices(a,b,catalog,"Bardo",2,{known:["bless"]})).toThrow();
 const result=multiclassLevelUpPatch({...a,slot_incantesimi:classSlots(a)},{name:"Bardo",hpMode:"fixed",newSpellChoices:{known:["hero"]}},catalog);
 expect(result.incantesimi).toEqual([...a.incantesimi,{nome:hero.name,classe_incantatrice:"bard",livello_incantesimo:1,preparato:true,card_id:hero.id}]);
 expect(applyLevelSpellChoices(a,b,catalog,"Bardo",2,{})).toEqual({});
});
test("new Wizard class gains three cantrips and six first-level book choices, book additions are not prepared",()=>{
 const a={...attr,classe:"Chierico",livello:6,sottoclasse:"Dominio della Vita",incantesimi:[row(bless,"cleric")]};
 const b={...a,...multiclassComposition([{classe:"Chierico",livello:6,sottoclasse:"Dominio della Vita"},{classe:"Mago",livello:1}])};
 expect(grants(a,b,"Mago",1)).toEqual([["cantrip",3],["book",6]]);
 const available=options(a,b,"Mago",1);expect(available).toContainEqual(["book","old"]);expect(available).not.toContainEqual(["book","higher"]);expect(available).not.toContainEqual(["book","bless"]);
 const p=applyLevelSpellChoices(a,b,catalog,"Mago",1,{cantrip:["fire"],book:["old","thunder"]});
 expect(p.incantesimi[0]).toEqual(a.incantesimi[0]);expect(p.incantesimi[1]).toMatchObject({nome:fire.name,preparato:true,classe_incantatrice:"wizard"});expect(p.incantesimi[2]).toMatchObject({nome:old.name,origine_libro:"livello",preparato:false,prepared:false,classe_incantatrice:"wizard"});expect(knownSpell({...b,...p},old,{catalog})).toBe(false);
});
test("normal Wizard advancement permits exactly two new books even with past deficits, and Cleric level grants no arbitrary prepared spells",()=>{
 const a={...attr,classe:"Mago",livello:2,sottoclasse:"Scuola di Invocazione",slot_incantesimi:[]},b={...a,livello:3};
 expect(grants(a,b,"Mago",3)).toEqual([["book",2]]);expect(()=>applyLevelSpellChoices(a,b,catalog,"Mago",3,{book:["old","thunder","higher"]})).toThrow();
 const p=buildLevelUpPatch(a,{hpMode:"fixed",increaseCurrent:true,catalog,newSpellChoices:{book:["higher","old"]}},{});expect(p.incantesimi).toHaveLength(2);expect(p.incantesimi.every(r=>r.preparato===false&&r.classe_incantatrice==="wizard")).toBe(true);
 const cleric={...a,classe:"Chierico",livello:3,sottoclasse:"Dominio della Vita"};expect(grants(cleric,{...cleric,livello:4},"Chierico",4)).toEqual([["cantrip",1]]);
});
test("Arcane Trickster newly unlocked at class level 3 gets two selected cantrips plus mandatory Mage Hand, and one off-school spell",()=>{
 const a=comp([{classe:"Ladro",livello:2},{classe:"Guerriero",livello:4,sottoclasse:"Campione"}]);
 const b={...a,...multiclassComposition([{classe:"Ladro",livello:3,sottoclasse:"Mistificatore Arcano"},{classe:"Guerriero",livello:4,sottoclasse:"Campione"}])};
 expect(grants(a,b,"Ladro",3)).toEqual([["cantrip",2],["known",3]]);expect(options(a,b,"Ladro",3)).not.toContainEqual(["cantrip","hand"]);
 expect(()=>applyLevelSpellChoices(a,b,catalog,"Ladro",3,{cantrip:["hand"]})).toThrow();expect(()=>applyLevelSpellChoices(a,b,catalog,"Ladro",3,{known:["higher"]})).toThrow();
 const p=applyLevelSpellChoices(a,b,catalog,"Ladro",3,{known:["old","thunder"],cantrip:["fire","minor"]});expect(p.incantesimi).toHaveLength(4);
});
test("Warlock 10 -> 11 gets one ordinary spell and the separate level-6 Arcanum, not a pooled slot",()=>{
 const a={...attr,classe:"Warlock",sottoclasse:"L'Immondo",livello:10},b={...a,livello:11};
 expect(grants(a,b,"Warlock",11)).toEqual([["known",1],["arcanum:6",1]]);expect(options(a,b,"Warlock",11)).toEqual([["known","hex"],["arcanum:6","arc6"]]);
 expect(()=>applyLevelSpellChoices(a,b,catalog,"Warlock",11,{known:["arc6"]})).toThrow();
 const p=applyLevelSpellChoices(a,b,catalog,"Warlock",11,{known:["hex"],"arcanum:6":["arc6"]});expect(p.incantesimi.map(r=>[r.nome,r.livello_incantesimo])).toEqual([[hex.name,1],[arcanum.name,6]]);
});
test("Bard Magical Secrets is a distinct grant and old classes never gain spells from another class advancement",()=>{
 const a={...attr,classe:"Bardo",sottoclasse:"Collegio della Sapienza",livello:5},b={...a,livello:6};
 expect(grants(a,b,"Bardo",6)).toEqual([["known",1],["secrets:6",2]]);
 expect(options(a,b,"Bardo",6)).toContainEqual(["secrets:6","wizard3"]);expect(options(a,b,"Bardo",6)).not.toContainEqual(["secrets:6","arc6"]);
 const p=applyLevelSpellChoices(a,b,catalog,"Bardo",6,{"secrets:6":["wizard3","bless"]});expect(p.incantesimi.every(r=>r.classe_incantatrice==="bard"&&r.livello_segreti===6)).toBe(true);
 const invalid=comp([{classe:"Bardo",livello:6,sottoclasse:"Collegio della Sapienza"},{classe:"Guerriero",livello:2}]);expect(grants(a,invalid,"Bardo",6)).toEqual([]);
});

test('bulk verified options do not accept incomplete rows or collapse different spell tiers',()=>{
 const {reviewedChoiceCards}=require('./verifiedSpellMechanics');
 const bad={...old,id:'bad',attributes:{...old.attributes,durata:''}};
 const a={...old,id:'tier1'},b={...old,id:'tier2',attributes:{...old.attributes,livello:2}};
 expect(reviewedChoiceCards({edition:'2014',baseSpells:[bad,a,b]}).map(r=>r.id)).toEqual(['tier1','tier2']);
});
