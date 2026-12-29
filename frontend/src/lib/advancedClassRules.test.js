import {resolveDamageEvent,learnMetamagic,knownMetamagic,metamagicLimit,passiveClassRules,criticalThreshold} from "./advancedClassRules";
import {classFeatures,featurePool,multiclassComposition,classSlots,applyClassFeature,CLASS_NAMES} from "./classFeatures";
import {activateSpell,spellCastBlock} from "./characterLivingCards";
import {advanceTurn,turnState} from "./turnActions";
const base={for:16,des:16,cos:14,int:16,sag:16,car:16,punti_ferita:50,pf_attuali:50,regolamento:"2014"};
const character=(classe,livello,sottoclasse="")=>({...base,classe,livello,sottoclasse});
const multi=(...pairs)=>({...base,...multiclassComposition(pairs.map(([classe,livello,sottoclasse=""])=>({classe,livello,sottoclasse})))});
const spell={id:"missile",name:"Dardo Incantato",type:"spell",attributes:{livello:1,tempo_lancio:"1 azione",durata:"Istantanea",danno:"1d4+1"}};
const concentration={id:"timed",name:"Prova",type:"spell",attributes:{livello:1,tempo_lancio:"1 azione",durata:"Concentrazione, fino a 1 minuto"}};
test("uncanny dodge spends a reaction only on an actual visible hit and does not double use",()=>{
 const a=multi(["Ladro",5],["Guerriero",2]);
 const p=resolveDamageEvent(a,{amount:11,kind:"visible-hit",reaction:"dodge"});
 expect(p.damage).toBe(5);expect(p.patch.pf_attuali).toBe("45");expect(turnState({...a,...p.patch}).reaction).toBe(true);
 expect(()=>resolveDamageEvent({...a,...p.patch},{amount:11,kind:"visible-hit",reaction:"dodge"})).toThrow();
 expect(()=>resolveDamageEvent(a,{amount:11,kind:"other",reaction:"dodge"})).toThrow();
 expect(()=>resolveDamageEvent(multi(["Ladro",4],["Guerriero",3]),{amount:11,kind:"visible-hit",reaction:"dodge"})).toThrow();
});
test("evasion on the precise dexterity saving throw, resistance and slow fall stack by rule",()=>{
 const a=multi(["Ladro",7],["Monaco",7]);
 expect(resolveDamageEvent(a,{amount:11,kind:"dex-success"}).damage).toBe(0);
 expect(resolveDamageEvent(a,{amount:11,kind:"dex-failure"}).damage).toBe(5);
 expect(resolveDamageEvent({...a,resistenze:["Fuoco"]},{amount:11,kind:"dex-failure",type:"Fuoco"}).damage).toBe(2);
 expect(resolveDamageEvent(a,{amount:40,kind:"fall",reaction:"slow-fall"}).damage).toBe(5);
 expect(resolveDamageEvent(multi(["Ladro",4],["Monaco",4]),{amount:11,kind:"dex-success"}).damage).toBe(5);
});
test("sorcerer learns at own level, quickened spends bonus action and two points, no extra action checkbox",()=>{
 let a=multi(["Stregone",5],["Guerriero",2]);a={...a,incantesimi:[spell.name,concentration.name],slot_incantesimi:classSlots(a)};
 a={...a,...learnMetamagic(a,"quickened")};a={...a,...learnMetamagic(a,"extended")};
 expect(knownMetamagic(a)).toEqual(["quickened","extended"]);expect(()=>learnMetamagic(a,"subtle")).toThrow();
 const p=activateSpell(a,spell,{id:"s1",metamagic:"quickened"});
 expect(p.turno_gioco).toMatchObject({bonus:true,action:false,bonusSpell:true});
 expect(p.slot_incantesimi[0].usati).toBe(1);
 const next={...a,...p};expect(featurePool(next,classFeatures(next).find(f=>f.id==="sorcery")).available).toBe(3);
 expect(spellCastBlock(next,spell)).toContain("trucchetto");
 const extended=activateSpell(a,concentration,{id:"s2",metamagic:"extended"});
 expect(extended.effetti_attivi[0].remaining_rounds).toBe(20);
 expect(extended.risorse_gioco[0].usati).toBe(1);
 expect(()=>activateSpell(a,spell,{id:"s3",metamagic:"twinned"})).toThrow();
 expect(metamagicLimit(multi(["Stregone",2],["Guerriero",5]))).toBe(0);
});
test("all thirteen classes have class-level-derived benefits and champion threshold",()=>{
 for(const name of CLASS_NAMES){const a=character(name,20,name==="Guerriero"?"Campione":"");expect(passiveClassRules(a).length).toBeGreaterThan(0);}
 expect(criticalThreshold(multi(["Guerriero",3,"Campione"],["Ladro",12]))).toBe(19);
 expect(criticalThreshold(multi(["Guerriero",15,"Campione"],["Ladro",3]))).toBe(18);
 expect(criticalThreshold(character("Guerriero",20,"Maestro di Battaglia"))).toBe(20);
});
