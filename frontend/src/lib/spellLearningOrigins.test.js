import {spellLearningChoices} from "./spellLearningRules";
import {multiclassComposition} from "./classFeatures";
const spell=(id,name,livello,classes,scuola="Invocazione")=>({id,name,type:"spell",source:{edition:"2014"},attributes:{livello,tempo_lancio:"1 azione",durata:"Istantanea",scuola},classes});
const dark=spell("dark","Oscurità",2,["sorcerer","wizard"]),blast=spell("blast","Onda Tonante",1,["sorcerer","wizard"]),evard=spell("evard","Tentacoli Neri di Evard",4,["wizard"]),hex=spell("hex","Sortilegio",1,["warlock"]),zone=spell("truth","Zona di Verità",2,["cleric"]),heal=spell("heal","Cura Ferite",1,["cleric"]),five=spell("five","Evoca Celestiale",5,["cleric"]),seven=spell("seven","Evoca Celestiale",7,["cleric"]);
const cards=[dark,blast,evard,hex,zone,heal,five,seven],catalog={edition:"2014",baseSpells:cards,baseSpellAccess:cards.map(r=>({name:r.name,spellLevel:r.attributes.livello,classes:r.classes,coreIndexed:true}))};
const row=(r,c,n=r.name)=>({nome:n,classe_incantatrice:c,livello_incantesimo:r.attributes.livello,card_id:r.id});
test("Shadow Darkness is not an ordinary Sorcerer choice but separately learned Wizard Darkness counts",()=>{
 const a={...multiclassComposition([{classe:"Stregone",livello:3,sottoclasse:"Magia delle Ombre"},{classe:"Mago",livello:3}]),car:16,int:16,incantesimi:[row(dark,"sorcerer"),row(dark,"wizard"),row(blast,"sorcerer")]};
 const result=spellLearningChoices(a,blast,1,{catalog});
 expect(result.find(r=>r.id==="sorcerer")).toMatchObject({used:1,limit:4});
 expect(result.find(r=>r.id==="wizard")).toMatchObject({used:1,limit:6});
});
test("Fathomless bonus spell does not spend the ordinary Warlock quota, but Wizard book copy can be prepared",()=>{
 const a={...multiclassComposition([{classe:"Warlock",livello:10,sottoclasse:"L'Insondabile"},{classe:"Mago",livello:7}]),car:16,int:16,incantesimi:[row(evard,"warlock"),row(evard,"wizard"),row(hex,"warlock")]};
 expect(spellLearningChoices(a,hex,1,{catalog}).find(r=>r.id==="warlock")).toMatchObject({used:1,limit:10});
 expect(spellLearningChoices(a,evard,4,{catalog}).find(r=>r.id==="wizard")).toMatchObject({used:1,limit:10});
});
test("historical alias counts once and unresolved tier reserves one possible selection without guessing",()=>{
 const a={classe:"Chierico",livello:13,regolamento:"2014",sag:16,incantesimi:["Zona della Verità",row(zone,"cleric"),"Evoca Celestiale"]};
 expect(spellLearningChoices(a,heal,1,{catalog})[0]).toMatchObject({used:1,ambiguous:1});
});
