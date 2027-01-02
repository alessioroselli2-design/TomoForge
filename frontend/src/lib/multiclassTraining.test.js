import {entryTrainingOptions,entryTrainingPatch,creationTrainingPlan} from "./multiclassTraining";
import {armorProficiencies} from "./abilityAdvance";
import {multiclassComposition,CLASS_NAMES} from "./classFeatures";
import {weaponProficient} from "./combatFeats";
import {knownToolKeys} from "./proficiencyRules";
const source={edition:"2014",title:"Manuale"};
const catalog={edition:"2014",tools:[{id:"f",name:"Flauto",source,key:"flauto"},{id:"s",name:"Strumenti da fabbro",source,key:"strumenti da fabbro"}]};
test("2014 entry training grants only the multiclass table, not full starting weapons or saving throws",()=>{
 for(const cls of CLASS_NAMES)expect(entryTrainingOptions({},cls,catalog)).not.toBeNull();
 const b=entryTrainingOptions({competenze:["Percezione"],strumenti:"Flauto"},"Bardo",catalog);
 expect(b).toMatchObject({armor:["Armature leggere"],needsSkill:true,needsInstrument:true});
 expect(b.skills).not.toContain("Percezione");expect(b.instruments).not.toContain("Flauto");expect(b.instruments).not.toContain("Strumenti da fabbro");
 expect(entryTrainingPatch({competenze:["Percezione"],strumenti:"Flauto"},"Bardo",{skill:"Arcano",instrument:"Liuto"},catalog)).toEqual({competenze_armature:["Armature leggere"],competenze:["Percezione","Arcano"],strumenti:"Flauto, Liuto"});
 expect(()=>entryTrainingPatch({competenze:["Percezione"]},"Bardo",{skill:"Percezione",instrument:"Liuto"},catalog)).toThrow(/competenza/);
 expect(()=>entryTrainingPatch({},"Bardo",{skill:"Arcano",instrument:"Strumenti da fabbro"},catalog)).toThrow(/musicale/);
 expect(entryTrainingPatch({},"Barbaro",{},catalog)).toEqual({competenze_armature:["Scudi"],competenze_armi:["Armi semplici","Armi da guerra"]});
 expect(entryTrainingPatch({},"Druido",{},catalog)).toEqual({competenze_armature:["Armature leggere","Armature medie","Scudi"]});
 expect(entryTrainingPatch({},"Artefice",{},catalog)).toEqual({competenze_armature:["Armature leggere","Armature medie","Scudi"],strumenti:"Arnesi da scasso, Strumenti da inventore"});
 expect(entryTrainingPatch({},"Stregone",{},catalog)).toEqual({});expect(entryTrainingPatch({},"Mago",{},catalog)).toEqual({});
 expect(entryTrainingPatch({},"Monaco",{},catalog)).toEqual({competenze_armi:["Armi semplici","Spade corte"]});
});
test("Ranger/Rogue require class list, not arbitrary skill, and preserve already acquired tools",()=>{
 expect(entryTrainingOptions({},"Ranger").skills).toContain("Sopravvivenza");
 expect(entryTrainingOptions({},"Ranger").skills).not.toContain("Arcano");
 expect(entryTrainingOptions({},"Ladro").skills).toContain("Rapidità di Mano");
 expect(entryTrainingOptions({},"Ladro").skills).not.toContain("Medicina");
 expect(()=>entryTrainingPatch({},"Ladro",{skill:"Medicina"})).toThrow();
 expect(entryTrainingPatch({strumenti:"Arnesi da scasso"},"Ladro",{skill:"Furtività"})).toEqual({competenze_armature:["Armature leggere"],competenze:["Furtività"]});
});
test("wizard multiclass into Barbarian gains weapons and shield, no light or medium armor unless already proficient",()=>{
 const a=multiclassComposition([{classe:"Mago",livello:3},{classe:"Barbaro",livello:1}]);
 expect(armorProficiencies(a)).toEqual({light:false,medium:false,heavy:false});
 expect(armorProficiencies({...a,competenze_armature:["Scudi","Armature leggere"]})).toEqual({light:true,medium:false,heavy:false});
 expect(armorProficiencies(multiclassComposition([{classe:"Barbaro",livello:1},{classe:"Mago",livello:3}]))).toEqual({light:true,medium:true,heavy:false});
 expect(weaponProficient(a,{name:"Spada Lunga",category:"guerra_mischia"})).toBe(true);
 expect(knownToolKeys(multiclassComposition([{classe:"Mago",livello:2},{classe:"Artefice",livello:1}]))).toEqual(["arnesi da scasso","strumenti da inventore"]);
});

test("if all Ranger class skills are already known, offer an unlearned skill without duplicating any proficiency",()=>{
 const a={competenze:entryTrainingOptions({},"Ranger").skills,competenze_armature:["Leggere","Medie","Scudi"],competenze_armi:["Armi semplici","Armi marziali"]};
 expect(entryTrainingOptions(a,"Ranger").skills).toContain("Arcano");
 const p=entryTrainingPatch(a,"Ranger",{skill:"Arcano"});
 expect(p).toEqual({competenze:[...a.competenze,"Arcano"]});
});

test("fresh composition plans successive distinct entry choices, all fixed grants, Lore skills, and strips old classes from the draft",()=>{
 const a={...multiclassComposition([{classe:"Mago",livello:2},{classe:"Bardo",livello:3,sottoclasse:"Collegio della Sapienza"},{classe:"Ladro",livello:1}]),competenze:["Arcano"],strumenti:"Flauto"};
 const draft={byClass:{bard:{skill:"Persuasione",instrument:"Liuto"},rogue:{skill:"Furtività"},fighter:{skill:"Atletica"}},loreSkills:["Storia","Natura","Medicina"]};
 const r=creationTrainingPlan(a,draft,catalog);expect(r.errors).toEqual([]);
 expect(r.patch).toMatchObject({competenze:["Arcano","Persuasione","Furtività","Storia","Natura","Medicina"],strumenti:"Flauto, Liuto, Arnesi da scasso",competenze_armature:["Armature leggere"]});
 expect(r.steps.map(s=>s.id)).toEqual(["bard","rogue"]);
 expect(creationTrainingPlan(a,{...draft,byClass:{...draft.byClass,rogue:{skill:"Persuasione"}}},catalog).errors).toContain("Scegli una nuova competenza consentita per Ladro.");
 expect(a.competenze).toEqual(["Arcano"]);
});

test('new single-class Lore Bard receives three distinct subclass skills after starting training, never the Bard multiclass grant',()=>{
 const bard={classe:'Bardo',sottoclasse:'Collegio della Sapienza',livello:3,regolamento:'2014',car:16,competenze:['Acrobazia','Percezione','Persuasione']};
 const bad=creationTrainingPlan(bard,{loreSkills:['Arcano','Acrobazia','Storia']});expect(bad.errors).toHaveLength(1);expect(bad.working.competenze).toEqual(bard.competenze);
 const good=creationTrainingPlan(bard,{loreSkills:['Arcano','Natura','Storia']});expect(good.errors).toEqual([]);expect(good.steps).toEqual([]);expect(good.lore).toBe(true);expect(good.patch.competenze).toEqual([...bard.competenze,'Arcano','Natura','Storia']);expect(good.patch.competenze_armature).toBeUndefined();
 expect(creationTrainingPlan({...bard,livello:2,sottoclasse:''},{loreSkills:['Arcano','Natura','Storia']}).patch).toEqual({});
});
