import {conquestState,conquestPool,conqueringPresence,conquestFearSave,conquestAuraHit,scornfulRebuke,invincibleConqueror} from "./conquestPaladin";
import {recordClassAttack,attackRemaining} from "./combatActions";
import {classContext} from "./classFeatures";
import {criticalThreshold,resolveDamageEvent} from "./advancedClassRules";
import {nextRound} from "./characterLivingCards";
const a={classe:"Paladino",sottoclasse:"Giuramento Di Conquista",livello:20,regolamento:"2014",for:18,des:12,cos:14,int:12,sag:12,car:18,punti_ferita:100,pf_attuali:50,equipaggiamento:["Spada"]};
const source={edition:"2014"},w={id:"s",name:"Spada",source,category:"guerra_mischia",damageDice:"1d8",damageType:"tagliente"},catalog={edition:"2014",classes:[{name:"Paladino",source,progression:[{level:5,label:"Attacco Extra"}]}],weapons:[w]};
test("Conquering Presence actual WIS saves, shared channel and actual start turn aura",()=>{
 const b={...a,...conqueringPresence(a,{targets:[{name:"A",distance:9,visible:true,save:12,immune:false},{name:"B",distance:9,visible:true,save:18,immune:true}]})};
 expect(conquestPool(b).pool.available).toBe(0);expect(conquestState(b).fear).toEqual([{target:"A",rounds:10}]);
 const c={...b,...conquestAuraHit(b,{target:"A",distance:9,startTurn:true,turnNumber:1})};expect(conquestState(c).lastAura).toMatchObject({damage:10,speedZero:true});
 expect(()=>conquestAuraHit(c,{target:"A",distance:9,startTurn:true,turnNumber:1})).toThrow();
 expect(conquestFearSave(c,{target:"A",save:18,endTurn:true}).conquista_gioco.fear).toEqual([]);
});
test("Guided Strike actual attack uses shared channel and applies +10",()=>{
 const p=recordClassAttack(a,classContext(a),catalog,{weaponId:"s",mode:"melee",roll:"normal",outcome:"hit",naturalRoll:8,target:"other",nearbyEnemy:false,conquestGuided:true,conquestBeforeOutcome:true});
 expect(p.turno_gioco.attacks[0].attackTotal).toBe(28);expect(conquestPool({...a,...p}).pool.available).toBe(0);
});
test("Scornful Rebuke actual hit, Invincible transformation resistance, attack capacity and crit threshold",()=>{
 expect(scornfulRebuke(a,{target:"A",hit:true}).conquista_gioco.lastRebuke.damage).toBe(4);
 const b={...a,...invincibleConqueror(a)},c={...b,...nextRound(b)};
 expect(attackRemaining(c,classContext(c),catalog)).toBe(3);expect(criticalThreshold(c,[],"melee")).toBe(19);expect(criticalThreshold(c,[],"ranged")).toBe(20);
 expect(resolveDamageEvent(c,{amount:15,kind:"other",type:"Fuoco"},[],null,catalog).damage).toBe(7);
});
test('Conquering Presence and Scornful Rebuke resolve actual equipped CHA',()=>{
 const dynamic={status:'ready',hasActive:true,scores:{car:22}},target={name:'Orco',distance:9,visible:true,immune:false,save:19};
 const p=conqueringPresence(a,{targets:[target]},[],dynamic);
 expect(p.conquista_gioco.lastPresence[0]).toMatchObject({dc:20,success:false});
 expect(conquestFearSave({...a,...p},{target:'Orco',save:19,endTurn:true},[],dynamic).conquista_gioco.lastFearSave).toMatchObject({dc:20,success:false});
 expect(scornfulRebuke(a,{target:'Orco',hit:true},[],dynamic).conquista_gioco.lastRebuke.damage).toBe(6);
 expect(a.car).toBe(18);
});
