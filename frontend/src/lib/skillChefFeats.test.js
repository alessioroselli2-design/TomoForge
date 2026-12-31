import {skillExpertise,chefState,chefMeal,chefTreats,chefEat} from "./skillChefFeats";
import {abilityAdvancePatch,skillExpertChoices} from "./abilityAdvance";
import {resolveCheck,passiveSkillCheck} from "./checkRules";
import {trainingGroups} from "./proficiencyRules";
import {restGame} from "./characterPlay";
const a={classe:"Guerriero",livello:5,regolamento:"2014",for:16,des:16,cos:14,int:13,sag:15,car:13,punti_ferita:40,pf_attuali:30,bonus_competenza:"+3",competenze:["Atletica"]},base={livello:6,punti_ferita:"48",pf_attuali:"38",bonus_competenza:3},source={edition:"2014"},catalog={edition:"2014",feats:[{id:"s",name:"Abilità Impeccabile",source},{id:"c",name:"Cuoco",source}]};
test("Skill Expert grants independent expertise and does not double it or consume class choices",()=>{
 const p=abilityAdvancePatch(a,base,{name:"Guerriero",level:6,catalog,choice:{mode:"feat",feat:"s",ability:"sag",skillExpertNew:"Percezione",skillExpertMaestria:"Percezione"}}),b={...a,...p};
 expect(b.sag).toBe("16");expect(skillExpertise(b)).toEqual(["Percezione"]);expect(resolveCheck(b,{kind:"skill",skill:"Percezione",roll:10}).total).toBe(19);expect(passiveSkillCheck(b,"Percezione").total).toBe(19);
 expect(trainingGroups(b).find(r=>r.label==="Maestria").values).toContain("Percezione");
 expect(skillExpertChoices(b).expert).not.toContain("Percezione");
 expect(()=>abilityAdvancePatch(a,base,{name:"Guerriero",level:6,catalog,choice:{mode:"feat",feat:"s",ability:"sag",skillExpertNew:"Percezione",skillExpertMaestria:"Arcano"}})).toThrow();
});
test("Chef ability and utensil training, actual short-rest meal with spent Hit Die self and external records",()=>{
 const b={...a,...abilityAdvancePatch(a,base,{name:"Guerriero",level:6,catalog,choice:{mode:"feat",feat:"c",ability:"sag"}})};
 expect(b.strumenti).toContain("Utensili da Cuoco");const input={ingredients:true,tools:true,targets:[{name:"Io",self:true,ate:true,hitDieSpent:true,roll:6},{name:"A",self:false,ate:true,hitDieSpent:true,roll:4}]};
 expect(()=>chefMeal(b,input)).toThrow();const c={...b,...restGame(b,"breve")};expect(()=>chefMeal(c,input)).toThrow(/Dado Vita/);const spent={...c,dadi_vita_spesi:{fighter:1}},d={...spent,...chefMeal(spent,input)};
 expect(d.pf_attuali).toBe("44");expect(chefState(d).groups[1].healing).toBe(4);expect(()=>chefMeal(d,input)).toThrow();
});
test("Chef actual long-rest treats, freshness, temp HP and consume actual bonus action",()=>{
 const b={...a,...abilityAdvancePatch(a,base,{name:"Guerriero",level:6,catalog,choice:{mode:"feat",feat:"c",ability:"cos"}})},c={...b,...restGame(b,"lungo")},d={...c,...chefTreats(c,{ingredients:true,tools:true})};
 expect(chefState(d).treats[0]).toEqual({count:3,remaining:4800});
 const e={...d,...chefEat(d,{index:0,target:"Io",self:true,eats:true,usesBonus:true})};expect(e.pf_temporanei).toBe("3");expect(e.turno_gioco.bonus).toBe(true);expect(chefState(e).treats[0].count).toBe(2);
 expect(()=>chefEat(e,{index:0,target:"Io",self:true,eats:true,usesBonus:true})).toThrow();
 expect(chefState({...e,...restGame(e,"lungo")}).treats).toEqual([]);
});
