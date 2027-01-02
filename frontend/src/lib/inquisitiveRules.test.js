import {insightfulFighting,insightfulMark,unerringEye,elapseInquisitive} from "./inquisitiveRules";
import {resolveCheck,checkRollMode} from "./checkRules";
import {recordClassAttack,sneakCandidates,sneakDice} from "./combatActions";
import {classContext,classFeatures,featurePool} from "./classFeatures";
import {nextRound} from "./characterLivingCards";
import {restGame} from "./characterPlay";
const a={classe:"Ladro",sottoclasse:"Indagatore",livello:17,regolamento:"2014",for:10,des:18,cos:14,int:12,sag:16,car:10,punti_ferita:100,pf_attuali:50,equipaggiamento:["Stocco"],competenze_abilita:["Intuizione"]};
const source={edition:"2014"},w={id:"s",name:"Stocco",source,category:"guerra_mischia",finesse:true,damageDice:"1d8",damageType:"perforante"};
const catalog={edition:"2014",classes:[{name:"Ladro",source,progression:[{level:1,label:"Attacco Furtivo"}]}],weapons:[w]};
test("Ear for Deceit floors actual low Insight die at 8, not other checks; Reliable Talent may be higher",()=>{
 const b={...a,livello:3};const input={kind:"skill",skill:"Intuizione",roll:2};
 expect(resolveCheck(b,{...input,lieDetection:true}).die).toBe(8);expect(resolveCheck(b,input).die).toBe(2);
 expect(()=>resolveCheck(b,{...input,skill:"Percezione",lieDetection:true})).toThrow();
 expect(resolveCheck(a,{...input,lieDetection:true}).die).toBeGreaterThanOrEqual(8);
});
test("Eye for Detail spends bonus action only on appropriate checks; Steady Eye uses actual movement",()=>{
 const p=resolveCheck(a,{kind:"skill",skill:"Percezione",roll:10,detailPurpose:"hidden"}).patch;
 expect(p.turno_gioco.bonus).toBe(true);
 expect(()=>resolveCheck({...a,...p},{kind:"skill",skill:"Percezione",roll:10,detailPurpose:"hidden"})).toThrow();
 expect(()=>resolveCheck(a,{kind:"skill",skill:"Percezione",roll:10,detailPurpose:"clue"})).toThrow();
 expect(checkRollMode(a,{kind:"skill",skill:"Indagare",inquisitiveMovement:{speed:9,moved:4.5}}).mode).toBe("advantage");
 expect(checkRollMode(a,{kind:"skill",skill:"Indagare",inquisitiveMovement:{speed:9,moved:5}}).mode).toBe("normal");
});
test("contested Insight marks real creature only on strict success; failed retarget leaves prior mark",()=>{
 const input={target:"A",visible:true,incapacitated:false,opposingDeception:10,roll:20};const b={...a,...insightfulFighting(a,input)};
 expect(b.turno_gioco.bonus).toBe(true);expect(insightfulMark(b)).toEqual({target:"A",rounds:10});
 const c={...b,...nextRound(b)},failed={...c,...insightfulFighting(c,{...input,target:"B",opposingDeception:99})};
 expect(insightfulMark(failed).target).toBe("A");expect(insightfulMark({...b,...elapseInquisitive(b,10)})).toBeNull();expect(()=>insightfulFighting(a,{...input,visible:false})).toThrow();
});
test("actual marked creature grants Sneak Attack without advantage, +3d6 at rogue17; crit doubles, disadvantage blocks",()=>{
 const b={...a,...insightfulFighting(a,{target:"A",visible:true,incapacitated:false,opposingDeception:10,roll:20})};
 const input={weaponId:"s",mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false,targetCreature:true,inquisitiveTarget:"A"};
 const c={...b,...recordClassAttack(b,classContext(b),catalog,input)};expect(sneakCandidates(c)).toHaveLength(1);expect(sneakDice(c,17,0)).toBe(12);
 const d={...b,...recordClassAttack(b,classContext(b),catalog,{...input,roll:"disadvantage"})};expect(sneakCandidates(d)).toHaveLength(0);
 const e={...b,...recordClassAttack(b,classContext(b),catalog,{...input,inquisitiveTarget:"B"})};expect(sneakCandidates(e)).toHaveLength(0);
 const f={...b,...recordClassAttack(b,classContext(b),catalog,{...input,outcome:"critical"})};expect(sneakDice(f,17,0)).toBe(24);
 expect(()=>recordClassAttack(b,classContext(b),catalog,{...input,inquisitiveTarget:""})).toThrow();
});
test("Unerring Eye uses actual presence, Wis uses, action, blocks blind/deaf, recovers long rest",()=>{
 const f=classFeatures(a).find(r=>r.id==="unerring-eye");expect(featurePool(a,f).total).toBe(3);
 const b={...a,...unerringEye(a,{presence:true})};expect(b.turno_gioco.action).toBe(true);expect(featurePool(b,f).available).toBe(2);expect(b.indagatore_gioco.lastEye.presence).toBe(true);
 expect(()=>unerringEye({...a,effetti_attivi:[{kind:"condition",name:"Accecato"}]},{presence:true})).toThrow();
 expect(featurePool({...b,...restGame(b,"lungo")},f).available).toBe(3);
});
