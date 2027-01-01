import {purpleState,rallyingCry,inspiringSurge,royalSkills,envoyChoices,chooseRoyalSkill,purpleBulwark} from "./purpleDragon";
import {battlerager,battleragerArmor,battleragerDash,battleragerState,reconcileBattleragerTemp} from "./battlerager";
import {applyClassFeature,classContext,classEndActive} from "./classFeatures";
import {nextRound} from "./characterLivingCards";
import {restGame,changeVitals} from "./characterPlay";
import {resolveCheck,passiveSkillCheck} from "./checkRules";
import {recordClassAttack,recordGrappleAttack,bonusAttackOptions,attackLedger} from "./combatActions";
import {resolveDamageEvent} from "./advancedClassRules";
import {turnState} from "./turnActions";
const src={edition:"2014",title:"Manuale"};
const catalog={edition:"2014",classes:[{name:"Guerriero",source:src,progression:[{level:5,label:"Attacco Extra"}]},{name:"Barbaro",source:src,progression:[{level:5,label:"Attacco Extra"}]}],weapons:[]};
const a={classe:"Guerriero",sottoclasse:"Cavaliere dei Draghi Purpurei",livello:17,regolamento:"2014",for:16,des:14,cos:14,int:12,sag:12,car:16,punti_ferita:100,pf_attuali:50,competenze:["Persuasione"]};
const b={...a,classe:"Barbaro",sottoclasse:"Cammino della Furia Combattente",livello:14,razza:"Nano",taglia:"Media",pf_attuali:100,pf_temporanei:0,equipaggiamento:["Armatura Chiodata"],equipaggiamento_attivo:{armor:{name:"Armatura Chiodata",type:"armor",card_id:"armor-card"}}};
const m=(x,p)=>({...x,...p}),ally={name:"Alleato",distance:18,ally:true,sense:true};
test("Rallying Cry requires actual Second Wind, class level healing, one event and distinct allies",()=>{
 expect(()=>rallyingCry(a,[ally])).toThrow();
 let x=m(a,applyClassFeature(a,"second-wind",{amount:5,catalog}));expect(x.pf_attuali).toBe("72");
 expect(()=>rallyingCry(x,[ally,ally])).toThrow();
 x=m(x,rallyingCry(x,[ally,{...ally,name:"Altro"}]));expect(purpleState(x).rally.allies).toEqual([{name:"Alleato",healing:17},{name:"Altro",healing:17}]);expect(()=>rallyingCry(x,[ally])).toThrow();
});
test("Royal Envoy automatic double Persuasion and alternative when already proficient",()=>{
 expect(royalSkills(a)).toEqual(["Persuasione"]);expect(envoyChoices(a)).toContain("Intuizione");
 const x=m(a,chooseRoyalSkill(a,"Intuizione"));expect(royalSkills(x)).toEqual(["Persuasione","Intuizione"]);
 expect(resolveCheck(x,{kind:"skill",skill:"Persuasione",roll:10}).total).toBe(25);expect(passiveSkillCheck(x,"Persuasione").total).toBe(25);
 expect(envoyChoices({...a,competenze:[]})).toEqual([]);
});
test("Inspiring Surge and Bulwark use actual surge and failed mental save",()=>{
 let x=m(a,applyClassFeature(a,"surge",{catalog}));expect(turnState(x).extraAction).toBe(true);
 expect(()=>inspiringSurge(x,[{...ally,reaction:false,mode:"melee"}])).toThrow();
 x=m(x,inspiringSurge(x,[{...ally,reaction:true,mode:"melee"},{...ally,name:"Altro",reaction:true,mode:"ranged"}]));expect(purpleState(x).surge.allies).toHaveLength(2);
 const result=resolveCheck(x,{kind:"save",ability:"int",roll:2,dc:15,checkFeature:"indomitable",featureRoll:18});x=m(x,result.patch);expect(purpleState(x).bulwark.ability).toBe("int");
 x=m(x,purpleBulwark(x,{...ally,sameEffect:true,original:2,reroll:14,bonus:3,dc:15}));expect(purpleState(x).bulwark.ally.success).toBe(true);expect(()=>purpleBulwark(x,{...ally,sameEffect:true,original:2,reroll:14,bonus:3,dc:15})).toThrow();
});
test("Battlerager race restriction and actual worn armor gate; bonus spike uses Strength and rage damage",()=>{
 expect(battlerager({...b,razza:"Elfo"})).toBeNull();expect(battleragerArmor({...b,equipaggiamento_attivo:{}})).toBe(false);
 let x=m(b,applyClassFeature(b,"rage",{catalog}));x=m(x,changeVitals(x,"damage",1));x=m(x,nextRound(x));expect(bonusAttackOptions(x,classContext(x),catalog).some(o=>o.key==="battlerager-spikes")).toBe(true);
 const input={weaponId:"tf:battlerager-spikes",mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false,channel:"bonus",bonusFeature:"battlerager-spikes",battleragerDistance:1.5};
 expect(()=>recordClassAttack(x,classContext(x),catalog,{...input,battleragerDistance:3})).toThrow();
 expect(()=>recordClassAttack(x,classContext(x),catalog,{...input,channel:"action"})).toThrow();
 x=m(x,recordClassAttack(x,classContext(x),catalog,input));expect(attackLedger(x)[0]).toMatchObject({battleragerSpikes:true,attackAbility:"for",damageTotalModifier:6,weaponDamageType:"perforante"});expect(turnState(x).bonus).toBe(true);
});
test("reckless temporary HP ownership, damage, replacement and rage end",()=>{
 let x=m(b,applyClassFeature(b,"rage",{catalog}));x=m(x,applyClassFeature(x,"reckless",{catalog}));expect(x.pf_temporanei).toBe("2");expect(battleragerState(x).temporary).toBe(2);
 x=m(x,changeVitals(x,"damage",1));expect(battleragerState(x).temporary).toBe(1);expect(x.pf_temporanei).toBe("1");
 x=m(x,nextRound(x));expect(battleragerState(x).temporary).toBe(1);
 expect(classEndActive(x,"rage").pf_temporanei).toBe("0");
 const y=m(x,reconcileBattleragerTemp(x,{pf_temporanei:"8"}));expect(battleragerState(y).temporary).toBe(0);expect(classEndActive(y,"rage").pf_temporanei).toBeUndefined();
 expect(()=>applyClassFeature({...b,pf_temporanei:8,...applyClassFeature(b,"rage",{catalog})},"reckless",{catalog})).toThrow();
});
test("grapple damage from actual successful contest, dash and automatic retaliation on incoming melee",()=>{
 let x=m(b,applyClassFeature(b,"rage",{catalog}));x=m(x,changeVitals(x,"damage",1));x=m(x,nextRound(x));
 const p=recordGrappleAttack(x,classContext(x),catalog,{target:"Orco",distance:1.5,ownSize:"medium",targetSize:"medium",freeHand:true,roll:12,second:16,targetTotal:5},[],null);
 x=m(x,p);expect(attackLedger(x)[0].grappleAttack).toMatchObject({success:true,spikesDamage:3,type:"perforante"});
 x=m(x,battleragerDash(x));expect(turnState(x).bonusDash).toBe(true);
 const hit=resolveDamageEvent(x,{amount:5,kind:"melee-hit",type:"Tagliente",battleragerHit:{target:"Orco",distance:1.5}},[],null,catalog);
 expect(hit.patch.furia_combattente_gioco.lastRetaliation.damage).toBe(3);expect(hit.effects.join(" ")).toMatch(/Castigo Chiodato/);
});
