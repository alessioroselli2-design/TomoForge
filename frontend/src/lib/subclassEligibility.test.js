import {subclassEligibilityError,scagBladesingerRace,subclassOptionLabel} from "./subclassEligibility";
import {verifiedLevelSubclasses} from "./characterLevelUp";
import {multiclassComposition,multiclassPrerequisiteErrors,classFeatures,featurePool} from "./classFeatures";
import {ordinaryAttackCapacity} from "./combatActions";
const source={edition:"2014"},old={name:"Cantore della Lama",parent:"Mago",variant:"scag_2015_original",source,progression:[{level:6,label:"Attacco Extra"}]},revised={name:"Canto della Lama",parent:"Mago",source,progression:[{level:6,label:"Attacco Extra"}]};
const catalog={edition:"2014",subclasses:[old,revised],classes:[{name:"Ladro",source,progression:[]},{name:"Mago",source,progression:[]}]};
test("strict SCAG race requirement filters the old option, preserves the revised option and never guesses a missing race",()=>{
 expect(verifiedLevelSubclasses(catalog,"Mago",{razza:"Umano"})).toEqual([revised]);
 expect(verifiedLevelSubclasses(catalog,"Mago",{razza:"Drow"})).toEqual([old,revised]);
 expect(scagBladesingerRace({razza:""})).toBe(false);expect(scagBladesingerRace({razza:"Eladrin"})).toBe(true);
 expect(subclassEligibilityError({razza:"Umano"},"Mago",revised.name)).toBe("");
 expect(subclassOptionLabel(old)).toContain("2015");
});
test("SCAG second-class wizard gets original attack capacity by wizard level and race, not total level",()=>{
 const a={...multiclassComposition([{classe:"Ladro",livello:8},{classe:"Mago",livello:6,sottoclasse:old.name}]),razza:"Mezzelfo",des:16,int:16};
 const c={name:"Ladro",id:"rogue",level:8,edition:"2014"};expect(multiclassPrerequisiteErrors(a)).toEqual([]);
 expect(ordinaryAttackCapacity(a,c,catalog)).toBe(2);expect(featurePool(a,classFeatures(a).find(f=>f.id==="bladesong")).total).toBe(2);
 expect(multiclassPrerequisiteErrors({...a,razza:"Umano"})).toHaveLength(1);
 expect(ordinaryAttackCapacity({...a,razza:"Umano"},c,catalog)).toBe(1);
});

test("SCAG Battlerager and DMG Oathbreaker enforce original class restrictions",()=>{
 expect(subclassEligibilityError({razza:"Nano delle Colline"},"Barbaro","Cammino della Furia Combattente")).toBe("");
 expect(subclassEligibilityError({razza:"Umano"},"Barbaro","Cammino della Furia Combattente")).toMatch(/nani/);
 expect(subclassEligibilityError({razza:"Umano",furia_combattente_eccezione_dm:true},"Barbaro","Cammino della Furia Combattente")).toBe("");
 expect(subclassEligibilityError({allineamento:"Legale Malvagio"},"Paladino","Paladino Apostata")).toMatch(/Master/);
 expect(subclassEligibilityError({allineamento:"Legale Buono",apostata_permesso_dm:true},"Paladino","Paladino Apostata")).toMatch(/malvagio/);
 expect(subclassEligibilityError({allineamento:"Caotico Malvagio",apostata_permesso_dm:true},"Paladino","Paladino Apostata")).toBe("");
});
