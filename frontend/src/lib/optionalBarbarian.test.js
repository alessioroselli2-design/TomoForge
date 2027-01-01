import {primalKnowledgeInfo,learnPrimalKnowledge,pounceInfo,togglePounce} from "./optionalBarbarian";
import {applyClassFeature,classFeatures,featurePool} from "./classFeatures";
import {nextRound} from "./characterLivingCards";
import {resolveCheck} from "./checkRules";
const base=(extra={})=>({classe:"Barbaro",sottoclasse:"Cammino del Berserker",livello:10,regolamento:"2014",for:16,des:12,cos:14,int:12,sag:12,car:10,velocita:"12 m",competenze:["Atletica","Percezione"],punti_ferita:75,pf_attuali:50,...extra});
test("optional skill choices at Barbarian 3 and 10 only, no duplicate known proficiencies",()=>{
 let a=base({livello:10,livelli_classi:[{classe:"Barbaro",livello:3,sottoclasse:"Cammino del Berserker"},{classe:"Guerriero",livello:7,sottoclasse:"Campione"}]});
 expect(primalKnowledgeInfo(a)).toMatchObject({next:3,available:["Addestrare Animali","Intimidire","Natura","Sopravvivenza"]});
 expect(()=>learnPrimalKnowledge(a,"Atletica")).toThrow();expect(()=>learnPrimalKnowledge(a,"Arcano")).toThrow();
 a={...a,...learnPrimalKnowledge(a,"Natura")};expect(a.competenze).toEqual(["Atletica","Percezione","Natura"]);expect(primalKnowledgeInfo(a).next).toBeNull();expect(resolveCheck(a,{kind:"skill",skill:"Natura",roll:10}).total).toBe(15);
 let high=base();high={...high,...learnPrimalKnowledge(high,"Natura")};expect(primalKnowledgeInfo(high).next).toBe(10);high={...high,...learnPrimalKnowledge(high,"Intimidire")};expect(high.conoscenza_primordiale_gioco).toEqual([{level:3,skill:"Natura"},{level:10,skill:"Intimidire"}]);expect(primalKnowledgeInfo(high).next).toBeNull();
});
test("Pounce uses half saved speed as part of the one bonus action to Rage only",()=>{
 let a=base();expect(pounceInfo(a)).toMatchObject({enabled:false,maximum:6});expect(()=>applyClassFeature(a,"rage",{pounceDistance:1})).toThrow(/Balzo/);
 expect(()=>togglePounce(base({livello:6}),true)).toThrow(/livello/);a={...a,...togglePounce(a,true)};
 expect(()=>applyClassFeature(a,"rage",{pounceDistance:6.1})).toThrow(/Balzo/);
 const p=applyClassFeature(a,"rage",{pounceDistance:5});a={...a,...p};expect(a.turno_gioco).toMatchObject({bonus:true,action:false,instinctivePounce:{meters:5,maximum:6}});
 expect(featurePool(a,classFeatures(a).find(f=>f.id==="rage")).used).toBe(1);
 expect(()=>applyClassFeature(a,"rage",{pounceDistance:2})).toThrow();
 a={...a,...nextRound(a)};expect(a.turno_gioco.instinctivePounce).toBeUndefined();
 expect(pounceInfo(base({livello:10,livelli_classi:[{classe:"Barbaro",livello:6,sottoclasse:"Cammino del Berserker"},{classe:"Guerriero",livello:4,sottoclasse:"Campione"}]}))).toBeNull();
 expect(pounceInfo(base({velocita:"0 m"})).maximum).toBe(0);
});
