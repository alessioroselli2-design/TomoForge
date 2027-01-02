import {dragonPool,dragonState,dragonWings,spreadDragonWings,dragonPosition,dragonFall,activateDragonAura,dragonResistance} from "./ascendantDragonMonk";
import {classContext,applyClassFeature} from "./classFeatures";
import {recordClassAttack,recordDragonBreath,attackLedger,attackRemaining} from "./combatActions";
import {nextRound} from "./characterLivingCards";
import {resolveCheck} from "./checkRules";
const a={classe:"Monaco",sottoclasse:"Via del Drago Ascendente",livello:17,regolamento:"2014",for:8,des:16,cos:14,int:10,sag:20,car:10,punti_ferita:100,pf_attuali:50,classe_armatura:17,tiri_salvezza:["for","des"]};
const c={edition:"2014",classes:[{name:"Monaco",source:{edition:"2014"},progression:[{level:5,label:"Attacco Extra"}]}],weapons:[],gear:[]};
const m=(a,p)=>({...a,...p}),target={name:"Orco",distance:4,inArea:true,d1:5,modifier:3,mode:"normal"},attack={weaponId:"unarmed",mode:"melee",ability:"des",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false,damageRolls:[5],dragonStrikeType:"freddo"};
test("breath replaces exactly one attack, actual save/dice, free pool then Ki",()=>{
 const input={type:"fuoco",shape:"cone",targets:[target,{...target,name:"Drago",d1:20}],rolls:[5,6,7]};
 let b=m(a,recordDragonBreath(a,classContext(a),c,input));expect(dragonState(b).last.targets.map(t=>t.damage)).toEqual([18,9]);expect(attackRemaining(b,classContext(b),c)).toBe(1);expect(dragonPool(b,"dragon-breath").pool.available).toBe(5);
 expect(()=>recordDragonBreath(b,classContext(b),c,input)).toThrow();
 b=m(b,recordClassAttack(b,classContext(b),c,attack));expect(attackLedger(b)[1].weaponDamageType).toBe("freddo");expect(attackRemaining(b,classContext(b),c)).toBe(0);
 b=m(b,nextRound(b));b=m(b,recordDragonBreath(b,classContext(b),c,{...input,enhanced:true,rolls:[5,6,7,8]}));expect(dragonPool(b,"ki").pool.available).toBe(16);
});
test("wings require Step of Wind and record actual position or fall before next round",()=>{
 expect(()=>spreadDragonWings(a)).toThrow();
 let b=m(a,applyClassFeature(a,"ki",{choice:"Passo del Vento",windAction:"dash"}));b=m(b,spreadDragonWings(b));expect(dragonWings(b)).toBe(true);
 b=m(b,dragonPosition(b,{supported:false,height:6}));expect(()=>nextRound(b)).toThrow();b=m(b,dragonFall(b,[4,3]));expect(Number(b.pf_attuali)).toBe(43);expect(nextRound(b).turno_gioco.round).toBe(2);
});
test("aura grants actual resistance and explosion affects only failed saves",()=>{
 const b=m(a,activateDragonAura(a,{kind:"resistance",type:"fuoco",explosionType:"freddo",explosionTargets:[{...target,distance:2},{...target,name:"Salvo",distance:2,d1:20}],explosionRolls:[2,3,4]}));
 expect(dragonResistance(b)).toBe("fuoco");expect(dragonState(b).last.targets.map(t=>t.damage)).toEqual([9,0]);expect(dragonPool(b,"dragon-aura").pool.available).toBe(0);
});
test("presence rerolls an actual failed social check, spends only after success",()=>{
 const input={kind:"skill",skill:"Persuasione",roll:2,dc:"15",checkFeature:"dragon-presence",featureRoll:17};
 const good=resolveCheck(a,input);expect(good.total).toBe(17);expect(dragonPool(m(a,good.patch),"dragon-presence").pool.available).toBe(0);expect(good.patch.turno_gioco.reaction).toBe(true);
 const bad=resolveCheck(a,{...input,featureRoll:3});expect(dragonPool(m(a,bad.patch),"dragon-presence").pool.available).toBe(1);
 expect(()=>resolveCheck(a,{...input,roll:20})).toThrow();
});
