import {sandboxMultiCharacter,sandboxCharacter} from "./classSandbox";
import {resolveDamageEvent,canResolveDamage} from "./advancedClassRules";
import {restGame} from "./characterPlay";
import {deathSaveState} from "./deathSaves";
import {classFeatures,featurePool,applyClassFeature,classState} from "./classFeatures";
const merge=(a,p)=>({...a,...p});
const base=(classes,more={})=>({...sandboxMultiCharacter(classes),punti_ferita:50,pf_attuali:5,pf_temporanei:2,...more});
const pool=(a,id)=>featurePool(a,classFeatures(a).find(f=>f.id===id)).available;
const damage=(a,amount,more={})=>resolveDamageEvent(a,{kind:"other",type:"Fuoco",amount,...more});
test("Half-orc and Ancients 15 choose one replacement after real damage, never stack, never spend on nonlethal or massive damage",()=>{
 let a=base([{classe:"Paladino",livello:15,sottoclasse:"Giuramento degli Antichi"},{classe:"Ladro",livello:2}],{razza:"Mezzorco"});expect(canResolveDamage(a)).toBe(true);
 expect(damage(a,6).survivalOffer.options).toEqual([]);expect(damage(a,57).survivalOffer.options).toEqual([]);
 expect(()=>damage(a,57,{survivalChoice:"relentless-endurance"})).toThrow(/non disponibile/);
 const options=damage(a,7).survivalOffer.options.map(f=>f.id);expect(options.sort()).toEqual(["relentless-endurance","undying-sentinel"]);
 expect(damage(a,7).patch.pf_attuali).toBe("0");expect(pool(a,"relentless-endurance")).toBe(1);
 const r=damage(a,7,{survivalChoice:"relentless-endurance"});expect(r.patch.pf_attuali).toBe("1");expect(r.patch.pf_temporanei).toBe("0");expect(r.patch).not.toHaveProperty("turno_gioco");a=merge(a,r.patch);expect(pool(a,"relentless-endurance")).toBe(0);expect(pool(a,"undying-sentinel")).toBe(1);expect(deathSaveState(a)).toBeNull();
 a=merge(a,damage(a,2,{survivalChoice:"undying-sentinel"}).patch);expect(a.pf_attuali).toBe("1");expect(pool(a,"undying-sentinel")).toBe(0);expect(pool(merge(a,restGame(a,"breve")),"undying-sentinel")).toBe(0);expect(pool(merge(a,restGame(a,"lungo")),"relentless-endurance")).toBe(1);
});
test("Long Death 11 spends only one Ki to replace even massive damage, no action required, but not a hit while already at zero",()=>{
 const a=base([{classe:"Monaco",livello:11,sottoclasse:"Via della Lunga Morte"},{classe:"Guerriero",livello:2}]);
 const r=damage(a,100,{survivalChoice:"mastery-of-death"});expect(r.patch.pf_attuali).toBe("1");expect(pool(merge(a,r.patch),"ki")).toBe(10);expect(r.patch).not.toHaveProperty("turno_gioco");expect(r.patch.tiri_salvezza_morte).toBeUndefined();
 expect(damage({...a,pf_attuali:0},1).survivalOffer.options).toEqual([]);
 const low=base([{classe:"Monaco",livello:10,sottoclasse:"Via della Lunga Morte"},{classe:"Guerriero",livello:5}]);expect(damage(low,7).survivalOffer.options).toEqual([]);
});
test("Shadow Magic uses actual Charisma save DC after reductions; critical/radiant blocked, fail does not spend, other real option can follow failure",()=>{
 let a=base([{classe:"Stregone",livello:1,sottoclasse:"Magia delle Ombre"},{classe:"Guerriero",livello:3}],{razza:"Mezzorco",car:18});
 expect(damage(a,7,{type:""}).survivalOffer.needsType).toBe(true);
 expect(damage(a,7,{type:"Radioso"}).survivalOffer.options.map(f=>f.id)).toEqual(["relentless-endurance"]);
 expect(damage(a,7,{kind:"melee-hit",critical:true}).survivalOffer.options.map(f=>f.id)).toEqual(["relentless-endurance"]);
 const failed=damage(a,7,{survivalChoice:"strength-of-grave",survivalRoll:1});expect(failed.survivalResult).toMatchObject({dc:12,success:false});expect(failed.patch.pf_attuali).toBe("0");expect(pool(merge(a,failed.patch),"strength-of-grave")).toBe(1);
 const fallback=damage(a,7,{survivalChoice:"strength-of-grave",survivalRoll:1,survivalFallback:"relentless-endurance"});a=merge(a,fallback.patch);expect(a.pf_attuali).toBe("1");expect(pool(a,"strength-of-grave")).toBe(1);expect(pool(a,"relentless-endurance")).toBe(0);
 const success=damage(a,5,{survivalChoice:"strength-of-grave",survivalRoll:20});expect(success.patch.pf_attuali).toBe("1");expect(pool(merge(a,success.patch),"strength-of-grave")).toBe(0);
 expect(damage({...a,pf_attuali:5,resistenze:["fuoco"]},14).survivalOffer.options.find(f=>f.id==="strength-of-grave").dc).toBe(12);
 const huge=damage({...a,pf_attuali:5},100,{survivalChoice:"strength-of-grave",survivalRoll:20});expect(huge.survivalResult.success).toBe(false);expect(deathSaveState(merge(a,huge.patch)).status).toBe("dead");
});

test("Half-orc Savage Attacks adds exactly one weapon die to a melee critical, stacking with Barbarian Brutal Critical, not ranged or unarmed",()=>{
 const {weaponAttackProfile}=require("./weaponAttackRules");const a=base([{classe:"Barbaro",livello:9},{classe:"Monaco",livello:3}],{razza:"Mezzorco"});
 const source={edition:"2014",title:"Manuale"},axe={id:"axe",name:"Ascia Bipenne",source,category:"guerra_mischia",properties:"Pesante, Due Mani",damageDice:"1d12",damageType:"tagliente"},bow={id:"bow",name:"Arco Lungo",source,category:"guerra_distanza",damageDice:"1d8",damageType:"perforante"};const cat={edition:"2014",weapons:[axe,bow]};
 const crit=weaponAttackProfile(a,axe,{mode:"melee",outcome:"critical"},cat);expect(crit.diceCount).toBe(4);expect(crit.styleNotes).toContain("Attacchi Selvaggi: +1 dado dell’arma");expect(weaponAttackProfile(a,axe,{mode:"melee",outcome:"hit"},cat).diceCount).toBe(1);expect(weaponAttackProfile(a,bow,{mode:"ranged",outcome:"critical"},cat).diceCount).toBe(2);expect(weaponAttackProfile(a,null,{mode:"melee",outcome:"critical"},cat).diceCount).toBe(2);
});

test("Barbarian 11 and Shadow Sorcerer may choose another legal prevention after a failed Relentless Rage, but never spend both after success",()=>{
 let a=base([{classe:"Barbaro",livello:11},{classe:"Stregone",livello:1,sottoclasse:"Magia delle Ombre"}],{car:16,cos:14,razza:"Mezzorco"});a=merge(a,applyClassFeature(a,"rage"));
 const r=damage(a,7,{relentlessRoll:1,survivalChoice:"strength-of-grave",survivalRoll:20});expect(r.relentless.success).toBe(false);expect(r.survivalResult.success).toBe(true);expect(r.patch.pf_attuali).toBe("1");expect(pool(merge(a,r.patch),"strength-of-grave")).toBe(0);expect(classState(merge(a,r.patch)).marks["relentless-rage-attempts"]).toBe(1);expect(classState(merge(a,r.patch)).active.rage).toBeTruthy();
 expect(()=>damage(a,7,{relentlessRoll:20,survivalChoice:"relentless-endurance"})).toThrow(/non disponibile/);
});

test('Relentless Rage actual escalating Constitution save and rest reset; persistent rage only at class 15',()=>{
 const {nextRound}=require('./characterLivingCards');
 const a=base([{classe:'Barbaro',livello:11},{classe:'Guerriero',livello:4}],{cos:14,punti_ferita:50,pf_attuali:5});let b=merge(a,applyClassFeature(a,'rage'));
 const first=damage(b,7,{relentlessRoll:15});expect(first.relentless).toMatchObject({dc:10,success:true});b=merge(b,first.patch);expect(b.pf_attuali).toBe('1');
 const second=damage(b,2,{relentlessRoll:15});expect(second.relentless).toMatchObject({dc:15,success:true});b=merge(b,second.patch);expect(classState(b).marks['relentless-rage-attempts']).toBe(2);
 const restored=merge(b,restGame(b,'breve'));expect(classState(restored).marks['relentless-rage-attempts']).toBeUndefined();
 const fourteen=base([{classe:'Barbaro',livello:14},{classe:'Guerriero',livello:1}]);let low=merge(fourteen,applyClassFeature(fourteen,'rage'));expect(classState(merge(low,nextRound(low))).active.rage).toBeUndefined();
 const fifteen=base([{classe:'Barbaro',livello:15},{classe:'Guerriero',livello:1}]);let high=merge(fifteen,applyClassFeature(fifteen,'rage'));expect(classState(merge(high,nextRound(high))).active.rage).toBeTruthy();
});
