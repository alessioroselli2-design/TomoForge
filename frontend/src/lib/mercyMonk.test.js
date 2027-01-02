import {mercyKi,mercyHeal,mercyResurrect} from "./mercyMonk";
import {classContext,classFeatures,featurePool} from "./classFeatures";
import {recordClassAttack,attackLedger} from "./combatActions";
import {resolveCheck} from "./checkRules";
import {nextRound} from "./characterLivingCards";
import {restGame} from "./characterPlay";
const a={classe:"Monaco",sottoclasse:"Via della Misericordia",livello:17,regolamento:"2014",for:8,des:16,cos:14,int:10,sag:20,car:10,punti_ferita:100,pf_attuali:50,classe_armatura:17,tiri_salvezza:["for","des"]};
const c={edition:"2014",classes:[{name:"Monaco",source:{edition:"2014"},progression:[{level:5,label:"Attacco Extra"}]}],weapons:[],gear:[]};
const m=(a,p)=>({...a,...p}),attack={weaponId:"unarmed",mode:"melee",ability:"des",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false,damageRolls:[5]};
test("healing and conditions use real action shared Ki and wisdom",()=>{
 const start={...a,effetti_attivi:[{id:"poison",kind:"condition",name:"Avvelenato"}]};
 const b=m(start,mercyHeal(start,{mode:"action",target:"self",roll:7,cure:"avvelenato"}));
 expect(Number(b.pf_attuali)).toBe(62);expect(mercyKi(b).pool.available).toBe(16);expect(b.effetti_attivi).toEqual([]);expect(()=>mercyHeal(b,{mode:"action",target:"self",roll:4})).toThrow();
 expect(resolveCheck(a,{kind:"skill",skill:"Medicina",roll:10}).total).toBe(21);
});
test("harm acts only on a real unarmed hit and consumes shared Ki once",()=>{
 let b=m(a,recordClassAttack(a,classContext(a),c,{...attack,mercyRolls:[7],mercyTarget:"Orco",mercyPoison:true}));
 expect(mercyKi(b).pool.available).toBe(16);expect(attackLedger(b)[0].mercyHarm).toMatchObject({total:12,type:"necrotico",name:"Orco",poisonedUntil:2});
 expect(()=>recordClassAttack(b,classContext(b),c,{...attack,mercyRolls:[2],mercyTarget:"Orco"})).toThrow();
 expect(()=>recordClassAttack(a,classContext(a),c,{...attack,outcome:"miss",mercyRolls:[3],mercyTarget:"Orco"})).toThrow();
});
test("flurry healing consumes a reserved strike, never a further Ki",()=>{
 const p={...a,turno_gioco:{...nextRound(a).turno_gioco,bonus:true,attackAction:true,bonusAttack:{key:"flurry",remaining:2}}};
 let b=m(p,mercyHeal(p,{mode:"flurry",target:"self",roll:5}));expect(b.turno_gioco.bonusAttack.remaining).toBe(1);expect(mercyKi(b).pool.available).toBe(17);
 b=m(b,mercyHeal(b,{mode:"flurry",target:"self",roll:5}));expect(b.turno_gioco.bonusAttack).toBeUndefined();expect(()=>mercyHeal(b,{mode:"flurry",target:"self",roll:5})).toThrow();
 const l={...p,livello:6};const q=m(l,mercyHeal(l,{mode:"flurry",target:"self",roll:5}));expect(()=>mercyHeal(q,{mode:"flurry",target:"self",roll:5})).toThrow();
});
test("resurrection requires exact dice, 5 Ki, within 24 hours, once until long rest",()=>{
 const input={target:"other",name:"Alleato",distance:1,touched:true,dead:true,hours:23,rolls:[1,2,3,4]};
 const b=m(a,mercyResurrect(a,input));expect(mercyKi(b).pool.available).toBe(12);expect(b.misericordia_ultimo.heal).toBe(15);
 const f=classFeatures(b).find(f=>f.id==="mercy-resurrection");expect(featurePool(b,f).available).toBe(0);
 expect(()=>mercyResurrect(m(b,nextRound(b)),input)).toThrow();expect(()=>mercyResurrect(a,{...input,hours:25})).toThrow();
 expect(featurePool(m(b,restGame(b,"lungo")),f).available).toBe(1);
});
