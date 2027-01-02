import {wildLimits,wildOptions,activeWildForm} from "./wildShapeRules";
import {classContext,applyClassFeature,classEndActive,classState} from "./classFeatures";
import {changeVitals,gameVitals,restGame} from "./characterPlay";
import {activateStarryForm,sharedWildShape} from "./starryForm";
import {nextRound} from "./characterLivingCards";
import {catalog} from "./wildShapeFixtures";
const attrs=(livello=6,sottoclasse="Circolo delle Stelle")=>({classe:"Druido",livello,sottoclasse,regolamento:"2014",punti_ferita:38,pf_attuali:"28",sag:18,int:12,car:12});
const names=(level,sub)=>wildOptions(classContext(attrs(level,sub)),catalog).map(r=>r.name);
const use=(a,id="Lupo")=>({...a,...applyClassFeature(a,"wild-shape",{catalog,recordId:id})});
const vital=(a,kind,n)=>({...a,...changeVitals(a,kind,n)});
test("source table filters all movement and CR thresholds; Moon uses separate verified rule",()=>{
 expect(names(2)).toEqual(["Lupo"]);expect(names(4)).toEqual(["Lupo","Coccodrillo"]);expect(names(6)).toEqual(["Lupo","Coccodrillo"]);
 expect(names(8)).toEqual(["Lupo","Coccodrillo","Aquila","Orso bruno"]);
 expect(names(2,"Circolo della Luna")).toEqual(["Lupo","Orso bruno"]);
 expect(names(6,"Circolo della Luna")).toEqual(["Lupo","Coccodrillo","Orso bruno","Bestia GS 2"]);
 expect(()=>wildLimits(classContext({...attrs(),regolamento:"2024"}),catalog)).toThrow(/edizione/);
 expect(()=>wildLimits(classContext(attrs(6,"Circolo della Luna")),{...catalog,rules:{...catalog.rules,moon:null}})).toThrow(/Luna/);
});
test("no manual approval accepted, selection rechecked against source and level",()=>{
 expect(()=>applyClassFeature(attrs(),"wild-shape",{name:"Lupo",confirm:true})).toThrow(/verificate/);
 expect(()=>use(attrs(),"Aquila")).toThrow(/consentita/);
 expect(()=>use(attrs(),"Orso bruno")).toThrow(/consentita/);
 expect(()=>use(attrs(),"Incompleta")).toThrow(/incompleti/);
 expect(()=>use(attrs(),"Fonte 2024")).toThrow(/consentita/);
 const wolf=use(attrs());expect(activeWildForm(wolf)).toMatchObject({name:"Lupo",hp:11,rounds:1800});
 expect(wolf.turno_gioco.action).toBe(true);
 expect(sharedWildShape(wolf).available).toBe(1);
 expect(()=>activateStarryForm(wolf,"archer")).toThrow(/Selvatica/);
 const moon=use(attrs(6,"Circolo della Luna"),"Orso bruno");expect(moon.turno_gioco.bonus).toBe(true);
});
test("form HP is separate; healing capped, excess damage transfers automatically",()=>{
 let wolf=use(attrs());expect(gameVitals(wolf)).toMatchObject({current:11,max:11,base:{current:28,max:38}});
 wolf=vital(wolf,"damage",4);expect(gameVitals(wolf).current).toBe(7);expect(wolf.pf_attuali).toBe("28");
 wolf=vital(wolf,"heal",99);expect(gameVitals(wolf).current).toBe(11);
 wolf=vital(wolf,"temporary",3);wolf=vital(wolf,"damage",17);
 expect(activeWildForm(wolf)).toBeNull();expect(gameVitals(wolf)).toMatchObject({current:25,max:38,temporary:0});expect(wolf.turno_gioco.bonus).toBe(false);
});
test("exact zero reverts without damaging base, long rest restores base rather than form",()=>{
 const wolf=use(attrs());const normal=vital(wolf,"damage",11);expect(gameVitals(normal).current).toBe(28);
 const rest={...wolf,...restGame(wolf,"lungo")};expect(gameVitals(rest)).toMatchObject({max:38,current:38});expect(activeWildForm(rest)).toBeNull();
 const ended={...wolf,...classEndActive(wolf,"wild")};expect(gameVitals(ended).current).toBe(28);
 const last={...wolf,privilegi_classe_gioco:{...classState(wolf),active:{wild:{...activeWildForm(wolf),rounds:1}}}};
 expect(activeWildForm({...last,...nextRound(last)})).toBeNull();
});

test("Moon 10 uses two actual Wild Shape uses for four elementals, including GS 5 before beast progression permits it",()=>{
 const {classFeatures,featurePool,multiclassComposition}=require("./classFeatures");
 const source=catalog.rules.source,air={...catalog.records[2],id:"air",name:"Elementale Dell'Aria",cr:5,crLabel:"5",formKind:"elemental",hp:90};
 const newCatalog={...catalog,rules:{...catalog.rules,moon:{...catalog.rules.moon,elemental:{source,level:10,cost:2}}},records:[...catalog.records,air,{...air,id:"fake",name:"Elementale del Fango"}]};
 const book=a=>wildOptions(classContext(a),newCatalog).map(r=>r.id);
 expect(book(attrs(9,"Circolo della Luna"))).not.toContain("air");
 expect(book(attrs(10,"Circolo delle Stelle"))).not.toContain("air");
 const a=attrs(10,"Circolo della Luna");
 expect(book(a)).toContain("air");expect(book(a)).not.toContain("fake");
 const feature=classFeatures(a).find(f=>f.id==="wild-shape");
 const p=applyClassFeature(a,"wild-shape",{catalog:newCatalog,recordId:"air"}),b={...a,...p};
 expect(activeWildForm(b)).toMatchObject({name:air.name,hp:90,wildUses:2});expect(featurePool(b,feature).available).toBe(0);
 expect(b.turno_gioco.bonus).toBe(true);
 const c={...attrs(20,"Circolo della Luna"),...multiclassComposition([{classe:"Druido",livello:9,sottoclasse:"Circolo della Luna"},{classe:"Guerriero",livello:11}])};
 expect(()=>applyClassFeature(c,"wild-shape",{catalog:newCatalog,recordId:"air"})).toThrow(/consentita/);
 const used={...a,risorse_gioco:[{id:"tf:wild-shape",nome:"Forma Selvatica",totale:2,usati:1,recupero:"breve"}]};
 expect(()=>applyClassFeature(used,"wild-shape",{catalog:newCatalog,recordId:"air"})).toThrow(/2 utilizzi/);
});

test("elemental forms use verified immunities, conditional nonmagical resistance, vulnerability and actual form AC",()=>{
 const {resolveDamageEvent,canResolveDamage,damageTypeRequired}=require("./advancedClassRules"),{combatArmorClass}=require("./warMagic"),{addCondition}=require("./characterLivingCards");
 const source=catalog.rules.source,form={...catalog.records[2],id:"earth",name:"Elementale Della Terra",cr:5,crLabel:"5",formKind:"elemental",hp:90,ac:17,defenses:{resistance:[],immunity:["veleno"],vulnerability:["tuono"],nonmagicalPhysicalResistance:true,conditions:["privo di sensi","avvelenato"]}};
 const c={...catalog,rules:{...catalog.rules,moon:{...catalog.rules.moon,elemental:{source,level:10,cost:2}}},records:[...catalog.records,form]};
 const a={...attrs(10,"Circolo della Luna"),classe_armatura:12};
 const b={...a,...applyClassFeature(a,"wild-shape",{catalog:c,recordId:"earth"})};
 expect(combatArmorClass(b,[],{enabled:true,status:"ready",ac:20})).toBe(17);
 expect(canResolveDamage(b)).toBe(true);expect(damageTypeRequired(b)).toBe(true);
 const damage=(type,more={})=>resolveDamageEvent(b,{amount:12,type,...more});
 expect(damage("Veleno").damage).toBe(0);
 expect(damage("Contundente",{nonmagicalAttack:true}).damage).toBe(6);
 expect(damage("Contundente").damage).toBe(12);
 const thunder=damage("Tuono");expect(thunder.damage).toBe(24);expect(gameVitals({...b,...thunder.patch}).current).toBe(66);
 const both=resolveDamageEvent({...b,resistenze:["tuono"]},{amount:11,type:"Tuono"});expect(both.damage).toBe(10);
 expect(()=>addCondition(b,{id:"condition",name:"Incosciente",mode:"manual",note:"",duration_label:""})).toThrow(/immune/);
 expect(combatArmorClass({...b,...classEndActive({...b,...nextRound(b)},"wild")})).toBe(12);
});
