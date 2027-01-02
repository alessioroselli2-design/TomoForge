import {startingTrainingOptions,startingTrainingPlan} from "./startingClassTraining";
import {CLASS_NAMES,multiclassComposition} from "./classFeatures";
const attrs=classe=>({classe,livello:1,regolamento:"2014"});
test("all thirteen starting classes have their own fixed training, two saves and real choice counts",()=>{
 for(const c of CLASS_NAMES){const o=startingTrainingOptions(attrs(c));expect(o).not.toBeNull();expect(o.saves).toHaveLength(2);expect(o.skills.length).toBeGreaterThanOrEqual(o.count);const p=startingTrainingPlan(attrs(c),{startingSkills:o.skills.slice(0,o.count),startingTools:o.toolChoices.slice(0,o.toolCount)});expect(p.errors).toEqual([]);expect(p.patch.tiri_salvezza).toEqual(o.saves);expect(p.patch.competenze).toHaveLength(o.count);}
});
test("only primary class grants heavy armor and saves; choice duplication and invalid class choice rejected",()=>{
 const a={...multiclassComposition([{classe:"Ladro",livello:3},{classe:"Guerriero",livello:2}]),competenze:["Percezione"]};const o=startingTrainingOptions(a);expect(o.name).toBe("Ladro");expect(o.count).toBe(4);expect(o.armor).toEqual(["Armature leggere"]);expect(o.saves).toEqual(["Destrezza","Intelligenza"]);
 expect(startingTrainingPlan(a,{startingSkills:["Percezione","Persuasione","Inganno","Furtività"]}).patch.competenze).toEqual(["Percezione","Persuasione","Inganno","Furtività"]);
 expect(startingTrainingPlan(a,{startingSkills:["Percezione","Percezione","Persuasione","Furtività"]}).errors).toHaveLength(1);
 expect(startingTrainingOptions({...a,regolamento:"2024"})).toBeNull();
});
