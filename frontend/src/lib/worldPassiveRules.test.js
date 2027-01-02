import {druidTimelessBody,druidNaturalAge,zealotWarriorOfGods,zealotMaterialWaiverOptions} from "./worldPassiveRules";
import {multiclassComposition} from "./classFeatures";
const make=(name,n,sub,fighter)=>({...multiclassComposition([{classe:name,livello:n,sottoclasse:sub},{classe:"Guerriero",livello:fighter}]),for:16,des:16,cos:14,sag:16});
test("Druid natural aging uses actual class 18 and explicit elapsed world time, not character level or magical effects",()=>{
 const below=make("Druido",17,"Circolo delle Stelle",3),a=make("Druido",18,"Circolo delle Stelle",2);
 expect(druidTimelessBody(below)).toBe(false);expect(druidNaturalAge(below,{current:30,elapsed:20})).toBeNull();
 expect(druidNaturalAge(a,{current:30,elapsed:20})).toEqual({elapsed:20,before:30,aged:2,after:32});
 expect(druidNaturalAge(a,{current:"30,5",elapsed:"0,5"})).toEqual({elapsed:.5,before:30.5,aged:.05,after:30.55});
 expect(druidNaturalAge(a,{current:30,elapsed:-1})).toBeNull();expect(druidNaturalAge({...a,regolamento:"2024"},{current:30,elapsed:20})).toBeNull();
 expect(a.eta).toBeUndefined();
});
const card={id:"ref:rinascita",name:"Rinascita",type:"spell",reference_ids:["ref_4022de29bed750cfbf7fb59b499a8197"],source:{edition:"2014",page:271,title:"Manuale del Giocatore"},attributes:{livello:3,tempo_lancio:"1 azione",durata:"Istantanea",casting_components_verified:{verbal:true,somatic:true,material:true,materialExempt:false}}};
test("Zealot class 3 waives only the actual external restoration spell's material requirement, no HP or other slot mutation",()=>{
 const before=make("Barbaro",3,"Cammino dello Zelota",1),other=make("Barbaro",3,"Cammino del Berserker",1),catalog={edition:"2014",baseSpells:[card]};
 const a={...before,pf_attuali:0,tiri_salvezza_morte:{version:1,status:"dead",failures:3,successes:0,lastRound:1,cause:"failed"}};
 expect(zealotWarriorOfGods(a)).toBe(true);expect(zealotWarriorOfGods(other)).toBe(false);
 expect(zealotMaterialWaiverOptions(a,catalog)).toEqual([{id:card.id,name:card.name,level:3,minimumGold:300,materialRequired:false}]);
 expect(a.pf_attuali).toBe(0);
 expect(zealotMaterialWaiverOptions(other,catalog)).toEqual([]);
 const forged={...card,reference_ids:["fake"]},undead={...card,name:"Animare Morti"},source={...card,source:{...card.source,page:270}},notMaterial={...card,attributes:{...card.attributes,casting_components_verified:{material:false,materialExempt:true}}};
 for(const c of [forged,undead,source,notMaterial])expect(zealotMaterialWaiverOptions(a,{...catalog,baseSpells:[c]})).toEqual([]);
});
