import {chooseTotem,totemChoice,totemBarbarianState,totemEagleDash,totemEagleOpportunity,totemElkSpeed,totemFlight,totemWolfProne,totemElkTrample,totemAllyAttackMode,totemRitualGrant,totemTigerTrigger} from "./totemBarbarian";
import {classContext,applyClassFeature,classEndActive,multiclassComposition,sustainRage} from "./classFeatures";
import {recordClassAttack,bonusAttackOptions,attackLedger} from "./combatActions";
import {nextRound,ritualCastPlan,knownSpell,activateSpell} from "./characterLivingCards";
import {resolveDamageEvent} from "./advancedClassRules";
import {checkRollMode,resolveCheck} from "./checkRules";
import {trainingGroups} from "./proficiencyRules";
import {jumpPlan} from "./movementRules";
const source={edition:"2014"},a={classe:"Barbaro",sottoclasse:"Cammino del Combattente Totemico",livello:14,regolamento:"2014",for:18,des:13,cos:14,int:10,sag:14,car:10,punti_ferita:100,pf_attuali:80,classe_armatura:15,equipaggiamento:["Ascia"],equipaggiamento_attivo:{main:{card_id:"axe-card",name:"Ascia",type:"weapon"}}};
const s=(name,livello,tempo_lancio="1 azione",durata="10 minuti")=>({id:name,type:"spell",name,attributes:{livello,tempo_lancio,durata,concentrazione:"No",rituale:true}});
const beasts=s("Percezione delle Bestie",2),animals=s("Parlare con gli Animali",1),nature=s("Comunione con la Natura",5,"1 minuto","Istantanea");
const c={edition:"2014",classes:[{name:"Barbaro",source,progression:[{level:5,label:"Attacco Extra"}]}],weapons:[{id:"axe",name:"Ascia",source,category:"guerra_mischia",damageDice:"1d8",damageType:"tagliente",properties:""}],baseSpells:[beasts,animals,nature],baseSpellAccess:[]};
const merge=(a,p)=>({...a,...p}),choose=(a,stage,animal,skills)=>merge(a,chooseTotem(a,{stage,animal,skills})),round=a=>{const b=merge(a,sustainRage(a));return merge(b,nextRound(b));};
const rage=a=>merge(a,applyClassFeature(a,"rage"));
const attack={weaponId:"axe",mode:"melee",ability:"for",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false,totemTarget:{name:"Orco",size:"large",straight:6},damageRolls:[4]};
test("independent totem choices gated by barbarian level and tiger training persists",()=>{
 let b=choose(a,"spirit","bear");b=choose(b,"aspect","tiger",["Atletica","Furtività"]);b=choose(b,"attunement","eagle");
 expect(totemBarbarianState(b)).toMatchObject({spirit:"bear",aspect:"tiger",attunement:"eagle"});expect(trainingGroups(b).find(g=>g.label==="Abilità").values).toEqual(expect.arrayContaining(["Atletica","Furtività"]));
 expect(resolveCheck(b,{kind:"skill",skill:"Atletica",roll:10}).total).toBe(19);
 expect(()=>choose(b,"spirit","wolf")).toThrow();expect(()=>choose({...a,livello:6,competenze:["Atletica"]},"aspect","tiger",["Atletica","Furtività"])).toThrow();
 const m={...a,...multiclassComposition([{classe:"Barbaro",livello:3,sottoclasse:a.sottoclasse},{classe:"Guerriero",livello:11}])};expect(()=>choose(m,"attunement","bear")).toThrow();
});
test("bear resistance real damage excludes psychic, aspect check applies outside rage only to appropriate checks",()=>{
 let b=choose(choose(a,"spirit","bear"),"aspect","bear");
 expect(checkRollMode(b,{kind:"ability",ability:"for",totemPurpose:"lift"}).mode).toBe("advantage");
 expect(checkRollMode(b,{kind:"save",ability:"for",totemPurpose:"lift"}).mode).toBe("normal");
 b=rage(b);expect(resolveDamageEvent(b,{amount:11,type:"Fuoco"}).damage).toBe(5);expect(resolveDamageEvent(b,{amount:11,type:"Psichico"}).damage).toBe(11);
 b=round(b);b=merge(b,classEndActive(b,"rage"));expect(resolveDamageEvent(b,{amount:11,type:"Fuoco"}).damage).toBe(11);
});
test("eagle bonus dash consumes only bonus, eagle perception excludes dim disadvantage, elk speed and tiger jump",()=>{
 let b=round(rage(choose(choose(a,"spirit","eagle"),"aspect","eagle")));expect(totemEagleOpportunity(b,c)).toBe(true);
 b=merge(b,totemEagleDash(b,c));expect(b.turno_gioco).toMatchObject({bonus:true,bonusDash:true,action:false});expect(()=>totemEagleDash(b,c)).toThrow();
 expect(checkRollMode(b,{kind:"skill",skill:"Percezione",dimLight:true}).mode).toBe("normal");
 expect(checkRollMode(a,{kind:"skill",skill:"Percezione",dimLight:true}).mode).toBe("disadvantage");
 expect(totemElkSpeed(rage(choose(a,"spirit","elk")),c)).toBe(4.5);
 expect(jumpPlan(rage(choose(a,"spirit","tiger")),{kind:"long",runUp:3,remaining:12}).maximum).toBe(8.4);
 expect(totemFlight(rage(choose(a,"attunement","eagle")))).toBe(true);
});
test("verified rituals are available at class level, not normal spell knowledge or arbitrary edited cards",()=>{
 const b={...a,livello:3};expect(totemRitualGrant(b,beasts,{catalog:c})).toBeTruthy();expect(ritualCastPlan(b,nature,{catalog:c})).toBeNull();expect(knownSpell(b,animals,{catalog:c})).toBe(false);
 expect(ritualCastPlan(b,animals,{catalog:c})).toMatchObject({rounds:101,casters:[{id:"barbarian-totem"}]});
 const p=activateSpell(b,animals,{catalog:c,ritual:true,ritualClass:"barbarian-totem",completedLongCast:true,id:"ritual"});expect(p.turno_gioco.round).toBe(102);expect(p.slot_incantesimi).toBeUndefined();
 expect(()=>activateSpell(b,animals,{catalog:c,id:"invalid"})).toThrow();
 expect(ritualCastPlan(a,nature,{catalog:c})).toMatchObject({rounds:110});expect(totemRitualGrant(a,{...nature,attributes:{...nature.attributes,livello:4}},{catalog:c})).toBeNull();
});
test("wolf prone follows actual melee hit, tiger bonus attack follows actual 6 m straight approach even on a miss",()=>{
 const b=round(rage(choose(a,"attunement","wolf"))),hit=merge(b,recordClassAttack(b,classContext(b),c,attack));expect(attackLedger(hit)[0].totemTarget.name).toBe("Orco");
 expect(()=>totemWolfProne(hit,{index:0,target:"Drago",size:"large"})).toThrow();
 expect(totemWolfProne(hit,{index:0,target:"Orco",size:"large"}).totem_barbaro_gioco.last.prone).toBe(true);
 const t=round(rage(choose(a,"attunement","tiger"))),miss=merge(t,recordClassAttack(t,classContext(t),c,{...attack,outcome:"miss",damageRolls:[]}));
 expect(totemTigerTrigger(miss)).toEqual(["Orco"]);expect(bonusAttackOptions(miss,classContext(miss),c).map(x=>x.key)).toContain("totem-tiger");
 const bonus={...attack,channel:"bonus",bonusFeature:"totem-tiger",totemTarget:{name:"Orco",size:"large"}};
 expect(()=>recordClassAttack(miss,classContext(miss),c,{...bonus,totemTarget:{name:"Goblin",size:"small"}})).toThrow();
 expect(recordClassAttack(miss,classContext(miss),c,bonus).turno_gioco.bonus).toBe(true);
});
test("elk trample rolls actual save and dice, wolf and bear external attack rules cancel appropriately",()=>{
 const b=round(rage(choose(a,"attunement","elk"))),v={target:"Orco",size:"large",passedThrough:true,d1:6,modifier:2,damage:8};
 expect(totemElkTrample(b,v).totem_barbaro_gioco.last).toMatchObject({dc:17,damage:12,prone:true});
 expect(totemElkTrample(b,{...v,d1:20,damage:""}).totem_barbaro_gioco.last).toMatchObject({damage:0,prone:false});
 expect(()=>totemElkTrample(b,{...v,size:"huge"})).toThrow();
 const w=rage(choose(choose(a,"spirit","wolf"),"attunement","bear"));expect(totemAllyAttackMode(w,{targetDistance:1.5,melee:true,ally:true})).toBe("advantage");expect(totemAllyAttackMode(w,{targetDistance:1.5,targetOther:true,attackerSeesOrHears:true})).toBe("disadvantage");expect(totemAllyAttackMode(w,{targetDistance:1.5,targetOther:true,attackerSeesOrHears:true,fearImmune:true})).toBe("normal");
});
test("an unsupported eagle flight blocks turn progression, exact fall damage uses standard reductions and applies prone",()=>{
 const {totemFlightPosition,totemFlightPending,totemFallPlan,finishTotemFall}=require("./totemBarbarian");
 let b=round(rage(choose(choose(a,"spirit","bear"),"attunement","eagle")));b=merge(b,totemFlightPosition(b,{supported:false,height:6}));expect(totemFlightPending(b)).toBe(true);expect(()=>nextRound(b)).toThrow(/caduta/);
 expect(totemFallPlan(b,[4,5])).toMatchObject({damage:9,count:2});expect(()=>totemFallPlan(b,[4])).toThrow();
 const result=resolveDamageEvent(b,{amount:9,kind:"fall",type:"Contundente"});expect(result.damage).toBe(4);
 b=merge(b,finishTotemFall(b,{rolls:[4,5],damage:result.damage,damagePatch:result.patch}));expect(b.pf_attuali).toBe("76");expect(b.effetti_attivi.some(x=>x.name==="Prono")).toBe(true);expect(totemFlightPending(b)).toBe(false);expect(()=>nextRound(b)).not.toThrow();
});
