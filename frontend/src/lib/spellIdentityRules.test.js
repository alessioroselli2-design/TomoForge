import {knownSpell,prepareSpell,legacyAmbiguousSpell} from "./characterLivingCards";
import {spellLearningChoices} from "./spellLearningRules";
import {unprepareSpell} from "./spellbookRules";
const source={edition:"2014"};
const spell=(id,livello)=>({id,name:"Evoca Celestiale",type:"spell",source,attributes:{livello,tempo_lancio:"1 azione",durata:"1 ora",concentrazione:true,scuola:"Evocazione"}});
const five=spell("evoca5",5),seven=spell("evoca7",7);
const catalog={edition:"2014",baseSpells:[five,seven],baseSpellAccess:[{name:five.name,spellLevel:5,classes:[],optionalClasses:["cleric"],optionalIndexed:true},{name:seven.name,spellLevel:7,classes:["cleric"],coreIndexed:true}]};
const opts={catalog},a={classe:"Chierico",livello:15,regolamento:"2014",sag:18,punti_ferita:100,pf_attuali:50,privilegi_classe_gioco:{version:1,active:{},marks:{},items:{"optional-spell-lists":["tasha"]},short:false,long:false}};
test("same printed spell name at different tiers does not grant, overwrite or unprepare the other spell",()=>{
 const b={...a,incantesimi:[{nome:five.name,classe_incantatrice:"cleric",livello_incantesimo:5,card_id:five.id,preparato:true}]};
 expect(knownSpell(b,five,opts)).toBe(true);expect(knownSpell(b,seven,opts)).toBe(false);
 const c={...b,...prepareSpell(b,seven,{...opts,learningClass:"cleric"})};expect(c.incantesimi.map(x=>Number(x.livello_incantesimo))).toEqual([5,7]);
 expect(knownSpell(c,five,opts)).toBe(true);expect(knownSpell(c,seven,opts)).toBe(true);
 expect(spellLearningChoices(c,seven,7,opts)[0].used).toBe(2);
 const d={...c,...unprepareSpell(c,seven,"cleric",opts)};
 expect(knownSpell(d,five,opts)).toBe(true);expect(knownSpell(d,seven,opts)).toBe(false);
 expect(d.incantesimi.map(x=>[Number(x.livello_incantesimo),x.preparato])).toEqual([[5,true],[7,false]]);
});
test("an ambiguous legacy name requires actual level attribution and consumes no second entry",()=>{
 const b={...a,incantesimi:[five.name]};expect(knownSpell(b,five,opts)).toBe(false);expect(knownSpell(b,seven,opts)).toBe(false);expect(legacyAmbiguousSpell(b,five,opts)).toBe(true);
 const c={...b,...prepareSpell(b,five,{...opts,learningClass:"cleric"})};expect(c.incantesimi).toHaveLength(1);expect(c.incantesimi[0]).toMatchObject({livello_incantesimo:5,classe_incantatrice:"cleric",card_id:five.id});
 expect(knownSpell(c,five,opts)).toBe(true);expect(knownSpell(c,seven,opts)).toBe(false);expect(legacyAmbiguousSpell(c,seven,opts)).toBe(false);
});
