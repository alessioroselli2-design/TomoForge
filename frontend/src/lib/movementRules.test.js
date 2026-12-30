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
