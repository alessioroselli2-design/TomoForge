import {scribesFocusInfo} from "./scribesRules";
import {markWizardBookLost} from "./spellbookRules";
import {activateSpell,spellCastBlock} from "./characterLivingCards";
import {classSlots,multiclassComposition} from "./classFeatures";
const spell={id:"ordinary",name:"Armatura Magica",type:"spell",attributes:{livello:1,tempo_lancio:"1 azione",durata:"8 ore",concentrazione:false,casting_components_verified:{verbal:true,somatic:true,material:true,materialExempt:true}}};
const ritual={id:"ritual",name:"Comprensione dei Linguaggi",type:"spell",attributes:{...spell.attributes,durata:"1 ora",rituale:true}};
const costly={...spell,id:"cost",name:"Identificare",attributes:{...spell.attributes,casting_components_verified:{verbal:true,somatic:true,material:true,materialExempt:false}}};
const catalog={edition:"2014",baseSpells:[spell,ritual,costly],baseSpellAccess:[spell,ritual,costly].map(s=>({name:s.name,spellLevel:1,classes:["wizard","cleric"],coreIndexed:true}))};
const row=(s,cls="wizard",prepared=true)=>({nome:s.name,classe_incantatrice:cls,livello_incantesimo:1,preparato:prepared,origine_libro:"livello"});
const base=()=>{const a={...multiclassComposition([{classe:"Mago",livello:3,sottoclasse:"Ordine degli Scribi"},{classe:"Chierico",livello:2}]),regolamento:"2014",int:16,sag:16,punti_ferita:30,pf_attuali:30,incantesimi:[row(spell),row(ritual,"wizard",false),row(costly)]};return {...a,slot_incantesimi:classSlots(a)};};
test("Tasha awakened book held as ordinary Wizard focus and spell source recorded once",()=>{
 const a=base();
 expect(scribesFocusInfo(a,spell,{catalog})).toMatchObject({available:true,caster:"wizard"});
 const p=activateSpell(a,spell,{catalog,id:"book",scribesFocus:true,slot:0});
 expect(p.turno_gioco.lastScribesFocus).toEqual({name:spell.name,caster:"wizard",focus:"Libro degli Incantesimi Risvegliato"});
 expect(p.slot_incantesimi[0].usati).toBe(1);
 expect(activateSpell(a,spell,{catalog,id:"without-focus",slot:0}).turno_gioco.lastScribesFocus).toBeUndefined();
});
test("not a costly component substitute, missing book, Cleric source, ambiguous source or non-Wizard cast",()=>{
 const a=base();
 expect(scribesFocusInfo(a,costly,{catalog}).available).toBe(false);
 expect(spellCastBlock(a,costly,{catalog,id:"bad",scribesFocus:true})).toMatch(/costose/);
 const lost={...a,...markWizardBookLost(a,{catalog,confirmLoss:true})};expect(spellCastBlock(lost,spell,{catalog,id:"lost",scribesFocus:true})).toMatch(/fisicamente/);
 const cleric={...a,incantesimi:[row(spell,"cleric")]};expect(spellCastBlock(cleric,spell,{catalog,id:"cleric",scribesFocus:true})).toMatch(/effettivo da Mago/);
 const both={...a,incantesimi:[...a.incantesimi,row(spell,"cleric")]};expect(scribesFocusInfo(both,spell,{catalog}).available).toBe(false);
 expect(scribesFocusInfo(both,spell,{catalog,mentalCastSource:"wizard"}).available).toBe(true);
 expect(scribesFocusInfo(a,spell,{catalog,specialCast:true,freeFeature:"racial"}).available).toBe(false);
});
test("actual Wizard ritual in the book can use focus without preparing or consuming a slot",()=>{
 const a=base(),opts={catalog,id:"ritual",ritual:true,ritualClass:"wizard",completedLongCast:true,scribesFocus:true};
 expect(scribesFocusInfo(a,ritual,opts).available).toBe(true);
 const p=activateSpell(a,ritual,opts);expect(p.turno_gioco.lastScribesFocus.name).toBe(ritual.name);expect(p.slot_incantesimi).toBeUndefined();
});
