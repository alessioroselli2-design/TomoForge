import {astralMonk,astralKi,activateAstral,astralArms,astralFace,astralBody,astralAwakened,astralState} from "./astralMonk";
import {classContext,classIncapacityPatch,multiclassComposition} from "./classFeatures";
import {recordClassAttack,attackLedger,attackRemaining} from "./combatActions";
import {nextRound,elapsedActivityPatch} from "./characterLivingCards";
import {restGame} from "./characterPlay";
import {resolveDamageEvent} from "./advancedClassRules";
import {combatArmorClass} from "./warMagic";
import {checkRollMode,resolveCheck} from "./checkRules";
const source={edition:"2014"},a={classe:"Monaco",sottoclasse:"Via del Sé Astrale",livello:17,regolamento:"2014",for:8,des:16,cos:14,int:10,sag:20,car:10,punti_ferita:100,pf_attuali:80,classe_armatura:17,tiri_salvezza:["for","des"]};
const c={edition:"2014",classes:[{name:"Monaco",source,progression:[{level:5,label:"Attacco Extra"}]}],weapons:[],gear:[]};
const merge=(a,p)=>({...a,...p}),round=a=>merge(a,nextRound(a));
const attack={weaponId:"unarmed",astralArms:true,mode:"melee",ability:"sag",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false,damageRolls:[5]};
test("astral summons consume shared ki, resolve actual target saves and damage, body and awaken AC",()=>{
 expect(astralMonk(a).level).toBe(17);
 let b=merge(a,activateAstral(a,{kind:"awakened",targets:[{name:"Orco",distance:3,visible:true,d1:8,modifier:3},{name:"Drago",distance:2,visible:true,d1:20,modifier:3}],rolls:[5,9]}));
 expect(astralKi(b).pool.available).toBe(12);expect(astralState(b).last.targets).toMatchObject([{name:"Orco",dc:19,damage:14},{name:"Drago",damage:0}]);expect(astralArms(b)).toBe(true);expect(astralFace(b)).toBe(true);expect(astralBody(b)).toBe(true);expect(astralAwakened(b)).toBe(true);expect(combatArmorClass(b)).toBe(19);
 expect(()=>activateAstral(b,{kind:"arms"})).toThrow();expect(()=>activateAstral(a,{kind:"arms",targets:[{name:"Troppo lontano",distance:4,visible:true,d1:1,modifier:0}],rolls:[1,1]})).toThrow();
 expect(astralArms(merge(b,classIncapacityPatch(b,"stordito")))).toBe(false);expect(astralAwakened(merge(b,restGame(b,"breve")))).toBe(false);
});
test("astral strength checks use wisdom modifier but strength proficiency, face advantage",()=>{
 const b=merge(a,activateAstral(a,{kind:"both"}));expect(checkRollMode(b,{kind:"skill",skill:"Intuizione"}).mode).toBe("advantage");
 expect(resolveCheck(b,{kind:"save",ability:"for",roll:10,astralWisdom:true}).total).toBe(21);
 expect(resolveCheck(b,{kind:"save",ability:"for",roll:10}).total).toBe(15);
});
test("astral unarmed force, wisdom, empowered dice once, three attacks only with arms",()=>{
 let b=round(merge(a,activateAstral(a,{kind:"awakened"})));
 b=merge(b,recordClassAttack(b,classContext(b),c,{...attack,astralRolls:[7]}));
 expect(attackLedger(b)[0]).toMatchObject({astralArms:true,astralEmpowered:{total:7,die:10,type:"forza"},weaponDamageType:"forza",weaponReach:3,damageTotalModifier:5});expect(attackRemaining(b,classContext(b),c)).toBe(2);
 expect(()=>recordClassAttack(b,classContext(b),c,{...attack,astralRolls:[8]})).toThrow();
 b=merge(b,recordClassAttack(b,classContext(b),c,attack));expect(attackRemaining(b,classContext(b),c)).toBe(1);
 expect(()=>recordClassAttack(b,classContext(b),c,{...attack,astralArms:false,ability:"des"})).toThrow();
 b=merge(b,recordClassAttack(b,classContext(b),c,attack));expect(attackRemaining(b,classContext(b),c)).toBe(0);
 let ordinary=round(merge(a,activateAstral(a,{kind:"awakened"})));ordinary=merge(ordinary,recordClassAttack(ordinary,classContext(ordinary),c,{...attack,astralArms:false,ability:"des"}));expect(attackRemaining(ordinary,classContext(ordinary),c)).toBe(1);
});
test("Deflect Energy reaction actual die, proper allowed types and expiry",()=>{
 const b=merge(a,activateAstral(a,{kind:"both"})),p=resolveDamageEvent(b,{amount:16,type:"Fuoco",reaction:"astral-deflect",astralDeflectRoll:7});expect(p.damage).toBe(4);expect(p.patch.turno_gioco.reaction).toBe(true);
 expect(()=>resolveDamageEvent(b,{amount:16,type:"Tagliente",reaction:"astral-deflect",astralDeflectRoll:7})).toThrow();
 expect(astralArms(merge(b,elapsedActivityPatch(b,100)))).toBe(false);
 const m={...a,...multiclassComposition([{classe:"Monaco",livello:6,sottoclasse:a.sottoclasse},{classe:"Guerriero",livello:11}])};expect(()=>activateAstral(m,{kind:"awakened"})).toThrow();
});
