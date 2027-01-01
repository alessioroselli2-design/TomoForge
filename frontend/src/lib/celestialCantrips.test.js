import {celestialGrantedCantrip} from "./celestialPatron";
import {knownSpell,activateSpell,additionalSpellClassChoices} from "./characterLivingCards";
import {spellClassCandidates} from "./classFeatures";
import {spellLearningChoices} from "./spellLearningRules";
const source={title:"Manuale del Giocatore",edition:"2014"},src={title:"Guida Onnicomprensiva di Xanathar",edition:"2014",page:58};
const card=(name,id,school="Invocazione")=>({name,id:"reference:"+id,reference_ids:[id],referenceOnly:true,type:"spell",source,attributes:{livello:0,tempo_lancio:"1 azione",durata:"1 ora",concentrazione:"No",scuola:school}});
const light=card("Luce","light"),flame=card("Fiamma Sacra","flame"),bolt=card("Dardo Mistico","bolt");
const catalog={edition:"2014",classes:[{name:"Warlock",source,progression:[]},{name:"Chierico",source,progression:[]}],subclasses:[{name:"Il Celestiale",parent:"Warlock",source:src}],baseSpells:[light,flame,bolt],baseSpellAccess:[{name:light.name,spellLevel:0,classes:["cleric","wizard"],coreIndexed:true},{name:flame.name,spellLevel:0,classes:["cleric"],coreIndexed:true},{name:bolt.name,spellLevel:0,classes:["warlock"],coreIndexed:true}]};
const a={classe:"Warlock",sottoclasse:"Il Celestiale",livello:2,regolamento:"2014",for:10,des:14,cos:14,int:12,sag:16,car:18,punti_ferita:20,pf_attuali:20,incantesimi:[]};
test("Celestial grants verified light and sacred flame automatically as CHA cantrips, no ordinary selections or slots",()=>{
 for(const spell of [light,flame]){expect(celestialGrantedCantrip(a,spell,{catalog})).toBe(true);expect(knownSpell(a,spell,{catalog})).toBe(true);expect(spellClassCandidates(a,spell,0,{catalog})).toEqual([expect.objectContaining({id:"warlock",ability:"car",dc:14})]);expect(spellLearningChoices(a,spell,0,{catalog})).toHaveLength(0);}
 expect(celestialGrantedCantrip({...a,sottoclasse:"L'Immondo"},light,{catalog})).toBe(false);expect(celestialGrantedCantrip(a,light,{catalog:{...catalog,baseSpells:[]}})).toBe(false);
 const legacy={...a,incantesimi:[{nome:"Luce",reference_id:"light",classe_incantatrice:"warlock",livello_incantesimo:0},{nome:"Fiamma Sacra",reference_id:"flame",classe_incantatrice:"warlock",livello_incantesimo:0}]};expect(spellLearningChoices(legacy,bolt,0,{catalog})[0]).toMatchObject({used:0});
 const p=activateSpell(a,light,{catalog,id:"light",slot:"auto"});expect(p.slot_incantesimi).toBeUndefined();expect(p.turno_gioco.action).toBe(true);
});
test("multiclass grants only Warlock origin; cleric can learn same spell independently with separate wisdom",()=>{
 const b={...a,livello:3,livelli_classi:[{classe:"Warlock",livello:2,sottoclasse:"Il Celestiale"},{classe:"Chierico",livello:1,sottoclasse:"Dominio della Vita"}]};
 expect(spellClassCandidates(b,light,0,{catalog}).map(x=>x.id)).toEqual(["warlock"]);expect(additionalSpellClassChoices(b,light,{catalog}).map(x=>x.id)).toEqual(["cleric"]);
 const c={...b,incantesimi:[{nome:"Luce",reference_id:"light",classe_incantatrice:"cleric",livello_incantesimo:0}]};expect(spellClassCandidates(c,light,0,{catalog}).map(x=>[x.id,x.ability])).toEqual([["warlock","car"],["cleric","sag"]]);
});

test("Light Domain and Celestial independent automatic origins coexist, without duplicating ordinary selection",()=>{const b={...a,livello:3,livelli_classi:[{classe:"Warlock",livello:2,sottoclasse:"Il Celestiale"},{classe:"Chierico",livello:1,sottoclasse:"Dominio della Luce"}]};expect(spellClassCandidates(b,light,0,{catalog}).map(x=>[x.id,x.ability])).toEqual([["warlock","car"],["cleric","sag"]]);});
