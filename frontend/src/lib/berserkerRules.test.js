import {frenzyAvailable,mindlessRage,berserkerState,intimidatingPresence,extendIntimidation,endIntimidation,retaliationAvailable} from "./berserkerRules";
import {classContext,applyClassFeature,classEndActive} from "./classFeatures";
import {nextRound,addCondition} from "./characterLivingCards";
import {restGame,changeVitals} from "./characterPlay";
import {recordClassAttack,bonusAttackOptions} from "./combatActions";
import {checkRollMode} from "./checkRules";
const a={classe:"Barbaro",sottoclasse:"Cammino del Berserker",livello:15,regolamento:"2014",for:18,des:16,cos:16,int:12,sag:12,car:14,punti_ferita:60,pf_attuali:50,equipaggiamento:["Ascia"]};
const source={edition:"2014"},catalog={edition:"2014",classes:[{name:"Barbaro",source,progression:[{level:5,label:"Attacco Extra"}]}],weapons:[{name:"Ascia",id:"a",source,category:"guerra_mischia",damageDice:"1d8",damageType:"tagliente"}]};
const next=x=>({...x,...nextRound(x)});
test("Frenzy starts with rage, melee bonus from following turn even without Attack action, one exhaustion when ended",()=>{
 const b={...a,...applyClassFeature(a,"rage",{frenzy:true})};
 expect(frenzyAvailable(b)).toBe(false);const c=next(b);expect(frenzyAvailable(c)).toBe(true);
 expect(bonusAttackOptions(c,classContext(c),catalog).some(r=>r.key==="frenzy")).toBe(true);
 const d={...c,...recordClassAttack(c,classContext(c),catalog,{weaponId:"a",mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false,channel:"bonus",bonusFeature:"frenzy"})};
 expect(d.turno_gioco.bonus).toBe(true);expect(frenzyAvailable(d)).toBe(false);
 const e={...next(d),...classEndActive(next(d),"rage")};expect(e.indebolimento).toBe("1");
 expect(classEndActive(e,"rage")).toEqual({});
 expect(restGame(e,"lungo",[],{foodAndWater:true}).indebolimento).toBe("0");
 expect(restGame(b,"breve").indebolimento).toBe("1");
 const low={...a,livello:5};const f={...low,...applyClassFeature(low,"rage",{frenzy:true})};expect(next(f).indebolimento).toBe("1");
});
test("Mindless Rage automatically blocks new fear and suppresses existing fear check disadvantage",()=>{
 const condition=addCondition(a,{id:"fear",name:"Spaventato",mode:"rounds",rounds:5,note:"",duration_label:"5 round"});
 const b={...a,...condition};expect(checkRollMode(b,{kind:"ability",ability:"des",fearSourceVisible:true}).disadvantage).toContain("Spaventato");
 const c={...b,...applyClassFeature(b,"rage")};expect(mindlessRage(c)).toBe(true);expect(checkRollMode(c,{kind:"ability",ability:"des",fearSourceVisible:true}).disadvantage).not.toContain("Spaventato");
 expect(()=>addCondition(c,{id:"charm",name:"Affascinato",mode:"rounds",rounds:5,note:"",duration_label:"5 round"})).toThrow(/immune/);
});
test("Intimidating Presence real WIS save, extension and immunity after success",()=>{
 const b={...a,...intimidatingPresence(a,{target:"A",distance:9,visible:true,hearsOrSees:true,save:12})};
 expect(berserkerState(b).fear).toMatchObject({target:"A",rounds:2});const c=next(b);
 expect(extendIntimidation(c,{distance:18,lineOfSight:true}).berserker_gioco.fear.rounds).toBe(2);
 expect(endIntimidation(c,{beyond18:true}).berserker_gioco.fear).toBeNull();
 const d={...a,...intimidatingPresence(a,{target:"B",distance:9,visible:true,hearsOrSees:true,save:15})};
 expect(berserkerState(d).immune[0]).toMatchObject({target:"B",rounds:14400});
 expect(()=>intimidatingPresence(next(d),{target:"B",distance:9,visible:true,hearsOrSees:true,save:1})).toThrow();
});
test("Retaliation requires actual damage event and actual attacker within 1.5m",()=>{
 expect(retaliationAvailable(a)).toBe(false);const b={...a,...changeVitals(a,"damage",4)};expect(retaliationAvailable(b)).toBe(true);
 const input={weaponId:"a",mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false,channel:"reaction",reactionOutside:true,reactionTrigger:"retaliation",retaliationTarget:"A",retaliationDistance:1.5,retaliationDamage:true};
 expect(()=>recordClassAttack(b,classContext(b),catalog,{...input,retaliationDistance:2})).toThrow();
 const c={...b,...recordClassAttack(b,classContext(b),catalog,input)};expect(c.turno_gioco.reaction).toBe(true);expect(retaliationAvailable(c)).toBe(false);
});
test('Intimidating Presence calculates save from effective equipped CHA',()=>{
 const dynamic={status:'ready',hasActive:true,scores:{car:22}};
 const p=intimidatingPresence(a,{target:'Orco',distance:9,visible:true,hearsOrSees:true,save:18},[],dynamic);
 expect(p.berserker_gioco.lastFear).toMatchObject({dc:19,save:18,success:false});
 expect(a.car).toBe(14);
});
