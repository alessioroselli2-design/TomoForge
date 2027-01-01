import {movementBaseMarker,movementBaseKnown,movementWalkingBase,movementSpeedText,classMovementBonuses,movementDeclaredModes,movementRestriction,applyRaceMovementReference,editMovementField} from "./classMovementSpeed";
import {currentWalkingSpeed} from "./effectiveMovement";
import {multiclassComposition} from "./classFeatures";
import {initialCharacterRules} from "./initialCharacterRules";
import {scoutEffectiveSpeed,scoutMovementModes} from "./scoutRogue";
import {swordsWalkingSpeed} from "./swordsBard";
import {pounceInfo} from "./optionalBarbarian";
const base={...multiclassComposition([{classe:"Monaco",livello:6},{classe:"Barbaro",livello:5}]),regolamento:"2014",for:14,des:16,cos:14,int:12,sag:16,car:10,punti_ferita:"75",pf_attuali:"75",velocita:"9 m, nuotare 3 m"};
const marked={...base,...movementBaseMarker(base)};
const shield={off:{card_id:"shield",name:"Scudo",type:"armor"}};
const light={armor:{card_id:"leather",name:"Cuoio",type:"armor"}};
const heavy={armor:{card_id:"plates",name:"Piastre",type:"armor"}};
const d=(kind,category,slot="armor")=>({status:"ready",rows:[{kind,armorCategory:category,slot}],hasActive:true});
test("own Monk and Barbarian levels stack only on known base, never on a saved legacy speed",()=>{
 expect(classMovementBonuses(marked)).toMatchObject({monk:4.5,barbarian:3,total:7.5});
 expect(movementWalkingBase(marked)).toBe(16.5);expect(movementSpeedText(marked)).toBe("16,5 m, nuotare 10,5 m");
 expect(movementDeclaredModes(marked)).toMatchObject({walk:16.5,swim:10.5,climb:null,fly:null});
 expect(movementWalkingBase({...base,velocita:"16,5 m"})).toBe(16.5);
 expect(movementSpeedText({...base,velocita:"16,5 m"})).toBe("16,5 m");
 expect(movementBaseKnown({...base,...initialCharacterRules(base)})).toBe(true);
 expect(movementBaseMarker({...base,regolamento:"2024"})).toEqual({});
 expect(movementWalkingBase({...marked,velocita:"0 m"})).toBe(0);
});
test("shield disables Monk only, light armor permits Barbarian only, heavy blocks both, unresolved armor cannot invent speed",()=>{
 expect(movementWalkingBase({...marked,equipaggiamento_attivo:shield},[],d("shield",null,"off"))).toBe(12);
 expect(movementWalkingBase({...marked,equipaggiamento_attivo:light},[],d("armor","light"))).toBe(12);
 expect(movementWalkingBase({...marked,equipaggiamento_attivo:heavy},[],d("armor","heavy"))).toBe(9);
 expect(movementWalkingBase({...marked,equipaggiamento_attivo:heavy})).toBeNull();
 expect(movementWalkingBase({...marked,equipaggiamento_attivo:light},[],undefined,{edition:"2014",gear:[{name:"Cuoio",kind:"armor",armorCategory:"light",source:{edition:"2014"}}]})).toBe(12);
});
test("turn movement, subclass movement and level-specific pounce share the known base",()=>{
 expect(scoutEffectiveSpeed(marked)).toBe(16.5);expect(swordsWalkingSpeed(marked)).toBe(16.5);
 expect(scoutMovementModes(marked).swim).toBe(10.5);
 const a={...marked,...multiclassComposition([{classe:"Monaco",livello:6},{classe:"Barbaro",livello:7}]),balzo_istintivo_gioco:true};
 expect(pounceInfo(a)).toMatchObject({enabled:true,maximum:8.25});
 expect(pounceInfo({...a,equipaggiamento_attivo:shield},[],d("shield",null,"off")).maximum).toBe(6);
 const higher={...marked,...multiclassComposition([{classe:"Monaco",livello:10},{classe:"Barbaro",livello:5}])};
 expect(movementWalkingBase(higher)).toBe(18);
});

test("speed-derived powers see the actual class movement: Psi leap doubles the marked base plus both class bonuses",()=>{
 const {psiLeap}=require("./psiWarrior");
 const a={...marked,...multiclassComposition([{classe:"Guerriero",livello:7,sottoclasse:"Guerriero Psionico"},{classe:"Monaco",livello:6},{classe:"Barbaro",livello:5}])};
 expect(psiLeap(a).turno_gioco.psiWarriorLeap).toBe(33);
});

test("explicit verified subrace import replaces only source-filled parent movement, not entered or legacy values",()=>{
 const race={reference_type:"race",name:"Elfo",reference_id:"elf",movement_base_2014:true,source_refs:[{ruleset:"2014",source_status:"active"}],attributes:{velocita:"9 m"}};
 const wood={...race,reference_type:"subrace",name:"Elfo Silvano",reference_id:"wood",attributes:{velocita:"10,5 m"}};
 const fresh={...base,razza:"Elfo",sottorazza:"",velocita:""};
 const imported=applyRaceMovementReference(fresh,{...fresh,...race.attributes},race);
 expect(imported.velocita_base_gioco).toEqual({version:1,origin:"race",reference_id:"elf"});
 const sub=applyRaceMovementReference(imported,imported,wood);
 expect(sub).toMatchObject({sottorazza:"Elfo Silvano",velocita:"10,5 m",velocita_base_gioco:{origin:"race",reference_id:"wood"}});
 expect(movementWalkingBase(sub)).toBe(18);
 expect(applyRaceMovementReference(sub,sub,race)).toEqual(sub);
 const manually=editMovementField(imported,"velocita","12 m");
 expect(manually.velocita_base_gioco).toEqual({version:1,origin:"entered"});
 expect(applyRaceMovementReference(manually,manually,wood).velocita).toBe("12 m");
 const legacy={...fresh,velocita:"16,5 m"};
 expect(applyRaceMovementReference(legacy,legacy,wood).velocita).toBe("16,5 m");
 const changed=editMovementField(sub,"razza","Nano");expect(changed.velocita).toBe("");expect(movementBaseKnown(changed)).toBe(false);
 expect(editMovementField(manually,"razza","Nano").velocita).toBe("12 m");
});
test("unknown or non-2014 source never makes a missing speed a known 2014 base",()=>{
 const a={...base,razza:"Elfo",sottorazza:"",velocita:""};
 const p={reference_type:"race",reference_id:"raw",name:"Elfo",attributes:{velocita:"9 m"},source_refs:[{ruleset:"2024"}],movement_base_2014:false};
 const r=applyRaceMovementReference(a,{...a,...p.attributes},p);expect(r.velocita).toBe("");expect(movementBaseKnown(r)).toBe(false);
 const confirmed=applyRaceMovementReference(a,{...a,...p.attributes},{...p,movement_base_2014:true,source_refs:[{ruleset:"2014"}]});
 const sub=applyRaceMovementReference(confirmed,confirmed,{...p,reference_type:"subrace",name:"Elfo Silvano",reference_id:"wood",movement_base_2014:true,source_refs:[{ruleset:"2014"}],attributes:{}});
 expect(sub.velocita).toBe("");expect(movementBaseKnown(sub)).toBe(false);
});

test("clearing and retyping source-filled speed preserves manual base intent in an existing character",()=>{
 const sourced={...base,velocita_base_gioco:{version:1,origin:"race",reference_id:"elf"}};
 const cleared=editMovementField(sourced,"velocita","");expect(movementWalkingBase(cleared)).toBeNull();
 expect(cleared.velocita_base_gioco).toEqual({version:1,origin:"entered"});
 const retyped=editMovementField(cleared,"velocita","12 m");expect(movementWalkingBase(retyped)).toBe(19.5);
});

test("2014 exhaustion multiplies all movement bonuses once, and zero conditions override known or unknown bases",()=>{
 const raw={...base,...multiclassComposition([{classe:"Monaco",livello:6,sottoclasse:"Via della Lunga Morte"},{classe:"Barbaro",livello:5,sottoclasse:"Cammino del Berserker"},{classe:"Ladro",livello:9,sottoclasse:"Esploratore"}]),velocita:"10,5 m, nuotare 3 m",velocita_base_gioco:{version:1,origin:"entered"}};
 const tired={...raw,indebolimento:"2"};
 expect(currentWalkingSpeed(raw)).toBe(21);
 expect(currentWalkingSpeed(tired)).toBe(10.5);expect(scoutEffectiveSpeed(tired)).toBe(10.5);expect(swordsWalkingSpeed(tired)).toBe(10.5);
 expect(scoutMovementModes(tired).swim).toBe(6.75);
 expect(currentWalkingSpeed({...tired,equipaggiamento_attivo:shield},[],d("shield",null,"off"))).toBe(8.25);
 expect(currentWalkingSpeed({...tired,equipaggiamento_attivo:heavy},[],d("armor","heavy"))).toBe(6.75);
 expect(movementRestriction({...tired,indebolimento:"5"})).toMatchObject({factor:0,reason:"Indebolimento 5"});
 expect(currentWalkingSpeed({...tired,indebolimento:"5",velocita:""})).toBe(0);
 expect(currentWalkingSpeed({...tired,effetti_attivi:[{kind:"condition",name:"Afferrato"}]})).toBe(0);
 expect(scoutMovementModes({...tired,effetti_attivi:[{kind:"condition",name:"Trattenuto"}]}).swim).toBe(0);
 expect(currentWalkingSpeed({...tired,effetti_attivi:[{kind:"condition",name:"Incapacitato"}]})).toBe(10.5);
 expect(currentWalkingSpeed({...tired,indebolimento:"1"})).toBe(21);
 expect(currentWalkingSpeed({...tired,indebolimento:"errato"})).toBeNull();
 expect(movementRestriction({...tired,regolamento:"2024"}).factor).toBe(1);
 expect(movementSpeedText(tired)).toBe("18 m, nuotare 10,5 m"); // static card base unchanged by a transient condition
});
test("speed-dependent Psi leap, Monk surface and pounce see zero/half movement exactly once",()=>{
 const {psiLeap}=require("./psiWarrior"),{jumpPlan,monkSurfaceAvailable,terrainMovementCost}=require("./movementRules");
 const a={...marked,...multiclassComposition([{classe:"Guerriero",livello:7,sottoclasse:"Guerriero Psionico"},{classe:"Monaco",livello:6},{classe:"Barbaro",livello:5}]),indebolimento:"2"};
 expect(psiLeap(a).turno_gioco.psiWarriorLeap).toBe(16.5);
 const monk={...marked,...multiclassComposition([{classe:"Monaco",livello:9},{classe:"Barbaro",livello:5}]),indebolimento:"5"};
 expect(monkSurfaceAvailable(monk)).toBe(false);expect(jumpPlan(monk,{kind:"long",runUp:"3",remaining:"9"}).maximum).toBe(0);
 expect(()=>terrainMovementCost(monk,{terrain:"normal",distance:1})).toThrow(/velocità 0/);
 expect(terrainMovementCost({...monk,indebolimento:"2"},{terrain:"magical",distance:3}).cost).toBe(6);
 const pounce={...marked,...multiclassComposition([{classe:"Monaco",livello:6},{classe:"Barbaro",livello:7}]),balzo_istintivo_gioco:true,indebolimento:"2"};
 expect(pounceInfo(pounce).maximum).toBe(4.13);
});

test("Instinctive Pounce sees the actual prospective Elk rage speed including exhaustion",()=>{
 const {chooseTotem}=require("./totemBarbarian"),{applyClassFeature}=require("./classFeatures");
 const a={...marked,...multiclassComposition([{classe:"Monaco",livello:6},{classe:"Barbaro",livello:7,sottoclasse:"Cammino del Combattente Totemico"}]),balzo_istintivo_gioco:true,indebolimento:"2"};
 const b={...a,...chooseTotem(a,{stage:"spirit",animal:"elk"})};
 expect(currentWalkingSpeed(b)).toBe(8.25);expect(pounceInfo(b).maximum).toBe(5.25);
 const rage=applyClassFeature(b,"rage",{pounceDistance:"5"});expect(rage.turno_gioco.instinctivePounce).toEqual({meters:5,maximum:5.25});
});
test("verified elemental immunity suppresses existing movement conditions while the character is in the immune body",()=>{
 const {catalog}=require("./wildShapeFixtures"),{applyClassFeature,classEndActive}=require("./classFeatures");
 const source=catalog.rules.source,form={...catalog.records[2],id:"air-immune",name:"Elementale Dell’Aria",cr:5,crLabel:"5",formKind:"elemental",hp:90,ac:17,defenses:{resistance:[],immunity:["veleno"],vulnerability:[],nonmagicalPhysicalResistance:true,conditions:["indebolimento","afferrato","trattenuto"]}};
 const c={...catalog,rules:{...catalog.rules,moon:{...catalog.rules.moon,elemental:{source,level:10,cost:2}}},records:[...catalog.records,form]};
 const a={...base,classe:"Druido",sottoclasse:"Circolo della Luna",livello:10,indebolimento:"5",effetti_attivi:[{kind:"condition",name:"Afferrato"}]};delete a.livelli_classi;
 const b={...a,...applyClassFeature(a,"wild-shape",{catalog:c,recordId:"air-immune"})};
 expect(movementRestriction(b).factor).toBe(1);expect(currentWalkingSpeed(b)).toBeGreaterThan(0);
 const next={...b,...require("./turnActions").advanceTurn(b)};const back={...next,...classEndActive(next,"wild")};expect(movementRestriction(back).factor).toBe(0);
});
