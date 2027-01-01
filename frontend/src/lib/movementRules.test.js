import {jumpPlan,standUpCost,terrainMovementCost} from "./movementRules";
import {applyClassFeature,featurePool,classFeatures,multiclassComposition} from "./classFeatures";
import {advanceTurn,recordDashAction} from "./turnActions";
const base={classe:"Guerriero",sottoclasse:"Campione",livello:7,regolamento:"2014",for:16,des:16,cos:14,punti_ferita:50,pf_attuali:50};
test("Champion adds Strength modifier in feet only to running long jumps, limited by remaining movement",()=>{
 expect(jumpPlan(base,{kind:"long",runUp:3,remaining:9})).toMatchObject({maximum:5.7,championBonus:0.9});
 expect(jumpPlan(base,{kind:"long",runUp:3,remaining:3}).maximum).toBe(3);
 expect(jumpPlan(base,{kind:"long",runUp:1.5,remaining:9}).maximum).toBe(2.4);
 expect(jumpPlan(base,{kind:"high",runUp:3,remaining:9}).maximum).toBe(1.8);
 expect(jumpPlan({...base,livello:6},{kind:"long",runUp:3,remaining:9}).maximum).toBe(4.8);
});
test("Athlete shortens running approach and standing cost but does not bypass remaining movement",()=>{
 const a={...base,talenti:["Atleta"]};
 expect(jumpPlan(a,{kind:"long",runUp:1.5,remaining:9}).maximum).toBe(5.7);
 expect(standUpCost(a,9)).toBe(1.5);expect(standUpCost(base,9)).toBe(4.5);
});
test("Step of the Wind requires choosing the actual bonus action, spends one ki and doubles jumps only that turn",()=>{
 const a={...base,classe:"Monaco",sottoclasse:"",livello:5};
 expect(()=>applyClassFeature(a,"ki",{choice:"Passo del Vento"})).toThrow();
 const c={...a,...applyClassFeature(a,"ki",{choice:"Passo del Vento",windAction:"dash"})};
 expect(c.turno_gioco).toMatchObject({bonus:true,windDash:true,stepWind:true});
 expect(featurePool(c,classFeatures(c).find(f=>f.id==="ki")).available).toBe(4);
 expect(jumpPlan(c,{kind:"long",runUp:3,remaining:12}).maximum).toBe(9.6);
 expect(jumpPlan({...c,...advanceTurn(c)},{kind:"long",runUp:3,remaining:12}).maximum).toBe(4.8);
});


test("nonmagical difficult terrain uses Ranger's own level; Mobile requires an actual Dash this turn",()=>{
 const a={...base,...multiclassComposition([{classe:"Ladro",livello:2},{classe:"Ranger",livello:8}])};
 expect(terrainMovementCost(a,{terrain:"nonmagical",distance:4.5})).toMatchObject({cost:4.5,benefit:"Andatura sul Territorio"});
 expect(terrainMovementCost(a,{terrain:"magical",distance:4.5}).cost).toBe(9);
 const lower={...base,...multiclassComposition([{classe:"Ladro",livello:8},{classe:"Ranger",livello:2}])};
 expect(terrainMovementCost(lower,{terrain:"nonmagical",distance:3}).cost).toBe(6);
 const mobile={...lower,talenti:["Mobilità"]};
 expect(terrainMovementCost(mobile,{terrain:"magical",distance:3}).cost).toBe(6);
 const dashed={...mobile,...applyClassFeature(mobile,"cunning",{choice:"Scatto"})};
 expect(dashed.turno_gioco).toMatchObject({bonus:true,bonusDash:true});
 expect(terrainMovementCost(dashed,{terrain:"magical",distance:3})).toMatchObject({cost:3,benefit:"Mobilità"});
 expect(terrainMovementCost({...dashed,...advanceTurn(dashed)},{terrain:"magical",distance:3}).cost).toBe(6);
 expect(terrainMovementCost({...mobile,...recordDashAction(mobile)},{terrain:"magical",distance:3}).cost).toBe(3);
});

test("Monk 9 moves along walls and liquids, paying difficult terrain only, at own class level",()=>{
 const {monkSurfaceAvailable,monkSurfacePlan,recordMonkSurfaceMove,settleMonkSurface,monkSurfacePending}=require("./movementRules");
 const a={...base,...multiclassComposition([{classe:"Monaco",livello:9},{classe:"Ladro",livello:3}])};
 const input={surface:"wall",terrain:"normal",distance:4.5,remaining:6,end:"unsupported"};
 expect(monkSurfaceAvailable(a)).toBe(true);
 expect(monkSurfacePlan(a,input)).toMatchObject({meters:4.5,cost:4.5,remaining:1.5,position:"wall"});
 expect(()=>monkSurfacePlan(a,{...input,terrain:"magical"})).toThrow(/supera/);
 const low={...base,...multiclassComposition([{classe:"Monaco",livello:8},{classe:"Ladro",livello:4}])};
 expect(monkSurfaceAvailable(low)).toBe(false);
 expect(monkSurfaceAvailable({...a,regolamento:"2024"})).toBe(false);
 expect(monkSurfaceAvailable({...a,equipaggiamento_attivo:{off:{card_id:"shield",name:"Scudo",type:"armor"}}})).toBe(true); // 2014 separate level-9 feature
 expect(monkSurfaceAvailable({...a,equipaggiamento_attivo:{main:{card_id:"sword",name:"Spada lunga",type:"weapon"}}})).toBe(true);
 const b={...a,...recordMonkSurfaceMove(a,input)};expect(monkSurfacePending(b)).toBe(true);
 expect(()=>advanceTurn(b)).toThrow(/punto di arrivo/);
 const c={...b,...settleMonkSurface(b,"support")};expect(monkSurfacePending(c)).toBe(false);expect(advanceTurn(c).turno_gioco.monkSurface).toBeUndefined();
 expect(()=>settleMonkSurface(b,"swim")).toThrow();
 const d={...a,...recordMonkSurfaceMove(a,{...input,surface:"liquid"})};
 expect(settleMonkSurface(d,"swim").turno_gioco.monkSurface.position).toBe("swim");
});

test("Actual movement prevents Steady Aim; a vertical fall uses shared damage and Slow Fall once",()=>{
 const {recordMonkSurfaceMove,finishMonkSurfaceFall,monkSurfaceFallPlan,monkSurfacePending}=require("./movementRules");
 const {steadyAimToggle,activateSteadyAim}=require("./steadyAim");
 const {resolveDamageEvent}=require("./advancedClassRules");
 const {nextRound}=require("./characterLivingCards");
 const a={...base,...multiclassComposition([{classe:"Monaco",livello:9},{classe:"Ladro",livello:3}])};
 const ready={...a,...steadyAimToggle(a,true)};
 const input={surface:"wall",terrain:"normal",distance:6,remaining:9,end:"unsupported"};
 const b={...ready,...recordMonkSurfaceMove(ready,input)};
 expect(()=>activateSteadyAim(b,0)).toThrow(/movimento/);
 expect(()=>recordMonkSurfaceMove({...ready,...activateSteadyAim(ready,0)},input)).toThrow();
 expect(()=>nextRound(b)).toThrow(/Movimento senza Armatura/);
 expect(()=>monkSurfaceFallPlan(b,6,[4])).toThrow(/2d6/);
 const fall=monkSurfaceFallPlan(b,6,[4,5]);expect(fall.damage).toBe(9);
 const result=resolveDamageEvent(b,{amount:fall.damage,kind:"fall",type:"Contundente",reaction:"slow-fall"});
 const c={...b,...finishMonkSurfaceFall(b,{height:6,rolls:[4,5],damage:result.damage,damagePatch:result.patch})};
 expect(c.turno_gioco.reaction).toBe(true);expect(c.turno_gioco.monkSurface).toMatchObject({position:"fallen",fallDamage:0,fallHeight:6});
 expect(Number(c.pf_attuali)).toBe(50);expect(monkSurfacePending(c)).toBe(false);expect(nextRound(c).turno_gioco.round).toBe(2);
 const raw=resolveDamageEvent(b,{amount:fall.damage,kind:"fall",type:"Contundente"});
 const d={...b,...finishMonkSurfaceFall(b,{height:6,rolls:[4,5],damage:raw.damage,damagePatch:raw.patch})};
 expect(Number(d.pf_attuali)).toBe(41);expect(d.effetti_attivi.some(x=>x.name==="Prono")).toBe(true);
 expect(()=>finishMonkSurfaceFall(d,{height:6,rolls:[4,5],damage:0,damagePatch:{}})).toThrow();
});


test('Otherworldly Leap is Warlock-level gated, triples both jump modes, stacks with actual Monk Step of the Wind and expires after one minute',()=>{
 const {activateSpell,elapsedActivityPatch}=require('./characterLivingCards'),{classSlots}=require('./classFeatures');
 const spell={id:'leap',name:'Salto',type:'spell',attributes:{livello:1,tempo_lancio:'1 azione',durata:'1 minuto',concentrazione:'No'}};
 const mk=(warlock,monk)=>{const a={...base,car:16,sag:16,...multiclassComposition([{classe:'Warlock',livello:warlock},{classe:'Monaco',livello:monk}]),suppliche_conosciute:['leap']};return {...a,slot_incantesimi:classSlots(a)};};
 expect(()=>activateSpell(mk(8,3),spell,{invocation:true,id:'wrong-level'})).toThrow();
 const a=mk(9,2),cast=activateSpell(a,spell,{invocation:true,id:'jump'}),b={...a,...cast};
 expect(cast.slot_incantesimi).toBeUndefined();expect(b.effetti_attivi[0]).toMatchObject({remaining_rounds:10,concentration:false,invocation_grant:'leap'});
 expect(jumpPlan(b,{kind:'long',runUp:3,remaining:30}).maximum).toBe(14.4);expect(jumpPlan(b,{kind:'high',runUp:3,remaining:30}).maximum).toBe(5.4);expect(jumpPlan(b,{kind:'long',runUp:0,remaining:30}).maximum).toBe(7.2);
 const c={...b,...applyClassFeature(b,'ki',{choice:'Passo del Vento',windAction:'dash'})};
 expect(jumpPlan(c,{kind:'long',runUp:3,remaining:24}).maximum).toBe(24);expect(jumpPlan(c,{kind:'long',runUp:3,remaining:30}).maximum).toBe(28.8);expect(featurePool(c,classFeatures(c).find(f=>f.id==='ki')).available).toBe(1);
 const elapsed={...c,...elapsedActivityPatch(c,10)};expect(jumpPlan(elapsed,{kind:'long',runUp:3,remaining:30}).maximum).toBe(4.8);expect(elapsed.effetti_attivi).toEqual([]);
});
