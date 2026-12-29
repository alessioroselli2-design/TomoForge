import {resolveCheck,learnExpertise} from "./checkRules";
import {multiclassComposition} from "./classFeatures";
const base={for:16,des:16,cos:14,int:12,sag:16,car:18,punti_ferita:50,pf_attuali:50,competenze:["Furtività","Percezione"],regolamento:"2014"};
test("multiclass proficiency, expertise, reliable talent and bard half proficiency do not stack",()=>{
 let a={...base,...multiclassComposition([{classe:"Ladro",livello:11},{classe:"Bardo",livello:3}])};
 a={...a,...learnExpertise(a,"Furtività")};
 const check=resolveCheck(a,{kind:"skill",skill:"Furtività",roll:2});
 expect(check.die).toBe(10);expect(check.total).toBe(23); // 10 + 3 DES + 2 x 5
 expect(resolveCheck(a,{kind:"skill",skill:"Storia",roll:8}).total).toBe(11); // 8 + 1 + 2
});
test("saving throws use first class proficiency; paladin aura and monk proficiency apply once",()=>{
 const a={...base,...multiclassComposition([{classe:"Paladino",livello:6},{classe:"Monaco",livello:14}])};
 const p=resolveCheck(a,{kind:"save",ability:"des",roll:10});
 expect(p.total).toBe(23); // +3 DES, +6 competence, +4 aura
 expect(p.parts.filter(r=>r.label==="Competenza")).toHaveLength(1);
});

test("Resiliente grants only the selected saving throw and Lucky consumes one per rest",()=>{
 const a={...base,classe:"Guerriero",livello:5,talenti:[{nome:"Resiliente",caratteristica:"sag"},{nome:"Fortunato"}]};
 expect(resolveCheck(a,{kind:"save",ability:"sag",roll:10}).total).toBe(16);
 const p=resolveCheck(a,{kind:"skill",skill:"Percezione",roll:1,luckyRoll:19});
 expect(p.total).toBe(25);expect(p.patch.risorse_gioco[0]).toMatchObject({nome:"Fortunato",usati:1,totale:3,recupero:"lungo"});
});
