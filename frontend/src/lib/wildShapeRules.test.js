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
