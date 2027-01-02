import {sandboxMultiCharacter} from "./classSandbox";
import {catalog} from "./wildShapeFixtures";
import {applyClassFeature,classEndActive} from "./classFeatures";
import {resolveCheck,resolveConcentrationSave,passiveSkillCheck} from "./checkRules";
import {nextRound} from "./characterLivingCards";
const merge=(a,p)=>({...a,...p});
const form={...catalog.records[0],skills:"Furtività +4, Percezione +3",saves:"Des +4"};
const source={...catalog,records:[form]};
const base=own=>({...sandboxMultiCharacter([{classe:"Druido",livello:6,sottoclasse:"Circolo delle Stelle"},{classe:"Guerriero",livello:2}]),for:8,des:10,cos:16,int:14,sag:18,car:10,competenze:own,punti_ferita:50,pf_attuali:35,tiri_salvezza:[]});
const use=a=>merge(a,applyClassFeature(a,"wild-shape",{catalog:source,recordId:form.id}));
const check=(a,kind,more,dynamic)=>resolveCheck(a,{kind,roll:10,...more},[],dynamic);
test("actual physical scores replace base and equipment, mental scores stay, shape proficiency applies without stacking",()=>{
 const a=use(base([])),equipment={enabled:true,status:"ready",scores:{for:30,des:30,cos:30,sag:30}};
 expect(check(a,"ability",{ability:"for"},equipment).total).toBe(11);
 expect(check(a,"initiative",{},equipment).total).toBe(12);
 expect(check(a,"ability",{ability:"int"},equipment).total).toBe(12);
 expect(check(a,"ability",{ability:"sag"},equipment).total).toBe(14);
 expect(check(a,"skill",{skill:"Furtività"},equipment).total).toBe(14);
 expect(check(a,"skill",{skill:"Percezione"},equipment).total).toBe(16);
 expect(passiveSkillCheck(a,"Percezione",{},[],equipment).total).toBe(16);
 expect(check(a,"save",{ability:"des"},equipment).total).toBe(14);
 expect(check(a,"save",{ability:"sag"},equipment).total).toBe(17);
 const b=merge(a,nextRound(a));const normal=merge(b,classEndActive(b,"wild"));
 expect(check(normal,"ability",{ability:"for"},equipment).total).toBe(20);
});
test("shared competence uses the higher actual bonus, not both; malformed duplicates are not guessed",()=>{
 const a=use(base(["Percezione","Furtività"]));
 expect(check(a,"skill",{skill:"Percezione"}).total).toBe(17);
 expect(check(a,"skill",{skill:"Furtività"}).total).toBe(15);
 const better={...form,skills:{"Furtività":"+7"}};
 const b=merge(base(["Furtività"]),applyClassFeature(base(["Furtività"]),"wild-shape",{catalog:{...catalog,records:[better]},recordId:form.id}));
 expect(check(b,"skill",{skill:"Furtività"})).toMatchObject({total:17});
 expect(check(b,"skill",{skill:"Furtività"}).parts).toEqual([{label:"destrezza",value:2},{label:"Competenza della forma",value:5}]);
 const conflict={...form,skills:"Furtività +4, Furtività +7"};
 const c=merge(base([]),applyClassFeature(base([]),"wild-shape",{catalog:{...catalog,records:[conflict]},recordId:form.id}));
 expect(check(c,"skill",{skill:"Furtività"}).total).toBe(12);
});
test("concentration save uses form Constitution while transforming, not the original character Constitution",()=>{
 const a=use(base([])),effect={kind:"spell",id:"bless",name:"Benedizione",concentration:true,mode:"rounds",remaining_rounds:10,note:"",duration_label:"1 minuto"};
 const b={...a,effetti_attivi:[effect],prove_concentrazione:[{effect:"bless",dc:13}]};
 const result=resolveConcentrationSave(b,{roll:10});
 expect(result.total).toBe(11);expect(result.success).toBe(false);expect(result.patch.effetti_attivi).toEqual([]);
});

test("actual keen smell/hearing perception and passive value use advantage only for the chosen sense",()=>{
 const wolf={...form,combatTraits:{packTactics:true,acuteSenses:["hearing","smell"]}};
 const a=merge(base([]),applyClassFeature(base([]),"wild-shape",{catalog:{...catalog,records:[wolf]},recordId:wolf.id}));
 const r=resolveCheck(a,{kind:"skill",skill:"Percezione",formSense:"smell",roll:2,second:15});
 expect(r).toMatchObject({die:15,total:21,rollRule:{mode:"advantage",advantage:["Sensi acuti della forma"]}});
 expect(passiveSkillCheck(a,"Percezione",{formSense:"hearing"}).total).toBe(21);
 expect(passiveSkillCheck(a,"Percezione",{formSense:"sight"}).total).toBe(16);
 expect(resolveCheck(a,{kind:"skill",skill:"Percezione",formSense:"smell",externalMode:"disadvantage",roll:10}).rollRule.mode).toBe("normal");
});

test("an explicitly hearing-based perception check automatically fails when the form is deafened",()=>{
 const wolf={...form,combatTraits:{packTactics:false,acuteSenses:["hearing"]}};
 let a=merge(base([]),applyClassFeature(base([]),"wild-shape",{catalog:{...catalog,records:[wolf]},recordId:wolf.id}));
 a={...a,effetti_attivi:[{id:"d",kind:"condition",name:"Assordato",concentration:false,mode:"manual",remaining_rounds:null,note:"",duration_label:""}]};
 expect(()=>resolveCheck(a,{kind:"skill",skill:"Percezione",formSense:"hearing",roll:20})).toThrow(/fallisce automaticamente/);
 expect(passiveSkillCheck(a,"Percezione",{formSense:"hearing"})).toBeNull();
});
