import {chooseHunter,hunterChoice,hunterIncoming,hunterTide,hunterMultiattack,hunterMultiPending,hunterHordeOptions,hunterWeaponRange} from "./hunterRules";
import {classContext} from "./classFeatures";
import {recordClassAttack,attackRemaining,attackLedger} from "./combatActions";
import {resolveDamageEvent} from "./advancedClassRules";
import {resolveCheck} from "./checkRules";
const a={classe:"Esploratore",sottoclasse:"Cacciatore",livello:15,regolamento:"2014",for:12,des:16,cos:14,int:10,sag:16,car:10,classe_armatura:15,punti_ferita:60,pf_attuali:50,equipaggiamento:["Spada Corta","Arco Lungo","Balestra Leggera"]};
const source={edition:"2014"},catalog={edition:"2014",classes:[{name:"Esploratore",source,progression:[{level:5,label:"Attacco Extra"}]}],weapons:[
 {name:"Spada Corta",id:"s",source,category:"guerra_mischia",finesse:true,damageDice:"1d6",damageType:"perforante"},
 {name:"Arco Lungo",id:"b",source,category:"guerra_distanza",properties:"Due mani, Munizioni (gittata 45/180 m), Pesante",damageDice:"1d8",damageType:"perforante"},
 {name:"Balestra Leggera",id:"c",source,category:"semplice_distanza",properties:"Due mani, Munizioni (gittata 24/96 m), Ricarica",damageDice:"1d8",damageType:"perforante"}]};
const choose=(x,level,key)=>({...x,...chooseHunter(x,level,key)});
const hit={weaponId:"s",mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false};
const atk=(x,input={})=>({...x,...recordClassAttack(x,classContext(x),catalog,{...hit,...input})});
test("four independently unlocked permanent Hunter choices, class level not total",()=>{
 const b=choose(choose(choose(choose(a,3,"colossus"),7,"steel"),11,"whirlwind"),15,"evasion");
 expect(hunterChoice(b,"colossus")).toBe(true);expect(hunterChoice(b,"horde")).toBe(false);
 expect(()=>chooseHunter(b,3,"giant")).toThrow();
 expect(()=>chooseHunter({...a,livello:7},11,"volley")).toThrow();
 expect(hunterChoice({...b,livello:6},"steel")).toBe(false);
 expect(resolveCheck(b,{kind:"save",ability:"sag",roll:3,second:12,against:"fear"}).die).toBe(12);
 expect(resolveDamageEvent(b,{amount:19,kind:"dex-success"}).damage).toBe(0);
 expect(resolveDamageEvent(b,{amount:19,kind:"dex-failure"}).damage).toBe(9);
});
test("Colossus Slayer adds actual d8 only on wounded target once per turn, critical doubles",()=>{
 const b=choose(a,3,"colossus");expect(()=>atk(b,{hunterWounded:true})).toThrow(/d8/);
 const c=atk(b,{hunterWounded:true,outcome:"critical",colossusDice:[3,7]});
 expect(c.turno_gioco.attacks[0].colossusDamage).toEqual({dice:2,total:10});
 expect(atk(c,{hunterWounded:true}).turno_gioco.attacks[1].colossusDamage).toBeUndefined();
 expect(atk(b,{hunterWounded:false}).turno_gioco.attacks[0].colossusDamage).toBeUndefined();
});
test("Giant Killer reaction verifies real Large+ creature attacking at 1.5 m, ledger stays valid",()=>{
 const b=choose(a,3,"giant"),opts={channel:"reaction",reactionOutside:true,reactionTrigger:"giant-slayer",hunterTarget:"A",giantSize:"large",giantDistance:1.5,giantVisible:true,giantAttacked:true};
 expect(()=>atk(b,{...opts,giantSize:"medium"})).toThrow();
 const c=atk(b,opts);expect(c.turno_gioco.reaction).toBe(true);expect(attackLedger(c)[0].reactionTrigger).toBe("giant-slayer");
});
test("Horde Breaker extra is separate from Attack action, same weapon, distinct nearby target once",()=>{
 const b=atk(choose(a,3,"horde"),{hunterTarget:"A"});
 expect(hunterHordeOptions(b,attackLedger(b))).toHaveLength(1);
 const opts={channel:"feature",hordeExtra:true,hordeTrigger:0,hordeDistance:1.5,hordeInRange:true,hunterTarget:"B"};
 expect(()=>atk(b,{...opts,hunterTarget:"a"})).toThrow(/Spezzaorde/);
 expect(()=>atk(b,{...opts,hordeDistance:2})).toThrow();
 const c=atk(b,opts);expect(attackLedger(c)[1].hordeExtra).toBe(true);expect(attackRemaining(c,classContext(c),catalog)).toBe(1);
 expect(()=>atk(c,opts)).toThrow();
 expect(attackRemaining(atk(c,{hunterTarget:"A"}),classContext(c),catalog)).toBe(0);
});
test("Multiattack Defense only on subsequent attack by same creature in same turn, Escape the Horde disadvantage",()=>{
 const b=choose(a,7,"multi-defense"),first={target:"A",turnOwner:"A",roll:10,modifier:5};
 const c={...b,...hunterIncoming(b,first)};expect(c.cacciatore_gioco.lastIncoming).toMatchObject({defense:15,outcome:"hit",multi:false});
 expect(hunterIncoming(c,first).cacciatore_gioco.lastIncoming).toMatchObject({defense:19,outcome:"miss",multi:true});
 expect(hunterIncoming(c,{...first,turnOwner:"B"}).cacciatore_gioco.lastIncoming.defense).toBe(15);
 const d=choose(a,7,"escape");expect(hunterIncoming(d,{...first,opportunity:true,second:3}).cacciatore_gioco.lastIncoming).toMatchObject({mode:"disadvantage",selected:3,outcome:"miss"});
});
test("Whirlwind uses one separate action with every creature at most once",()=>{
 const b=choose(a,11,"whirlwind"),targets=[{name:"A",distance:1.5},{name:"B",distance:1}];
 const c={...b,...hunterMultiattack(b,classContext(b),catalog,{weaponId:"s",targets})};
 expect(c.turno_gioco.action).toBe(true);expect(c.turno_gioco.attackAction).toBeUndefined();
 expect(attackRemaining(c,classContext(c),catalog)).toBe(0);
 expect(()=>atk(c,{channel:"feature",hunterMulti:true,hunterTarget:"C"})).toThrow();
 const d=atk(c,{channel:"feature",hunterMulti:true,hunterTarget:"A"});expect(d.turno_gioco.attackAction).toBe(false);
 expect(()=>atk(d,{channel:"feature",hunterMulti:true,hunterTarget:"A"})).toThrow();
 const e=atk(d,{channel:"feature",hunterMulti:true,hunterTarget:"B"});expect(hunterMultiPending(e)).toBeNull();expect(attackLedger(e)).toHaveLength(2);
});
test("Volley requires verified weapon range and actual missiles, one separate shot per target",()=>{
 const b=choose(a,11,"volley"),targets=[{name:"A",distance:1,selfDistance:45},{name:"B",distance:3,selfDistance:48}],input={weaponId:"b",targets,pointDistance:45,pointVisible:true,ammunition:2};
 expect(hunterWeaponRange(catalog.weapons[1])).toEqual({normal:45,max:180});
 expect(()=>hunterMultiattack(b,classContext(b),catalog,{...input,ammunition:1})).toThrow();
 expect(()=>hunterMultiattack(b,classContext(b),catalog,{...input,weaponId:"c"})).toThrow();
 const c={...b,...hunterMultiattack(b,classContext(b),catalog,input)};
 const shot={channel:"feature",hunterMulti:true,hunterTarget:"B",weaponId:"b",mode:"ranged",rangeBand:"long"};
 expect(()=>atk(c,{...shot,rangeBand:"normal"})).toThrow();
 const d=atk(c,shot);expect(d.turno_gioco.hunterMultiattack.ammoUsed).toBe(1);expect(attackLedger(d)[0].roll).toBe("disadvantage");
 const e=atk(d,{...shot,hunterTarget:"A",rangeBand:"normal"});expect(e.turno_gioco.hunterMultiattack.ammoUsed).toBe(2);expect(hunterMultiPending(e)).toBeNull();
});
test("superior defenses reuse ordinary dodge or actual missed hostile attack against other in reach",()=>{
 const b=choose(a,15,"dodge");expect(resolveDamageEvent(b,{amount:19,kind:"melee-hit",reaction:"dodge"}).damage).toBe(9);
 const c=choose(a,15,"tide"),input={attacker:"A",target:"B",hostile:true,meleeMiss:true,repeatOutcome:"hit",targetDistance:1.5,attackReach:1.5};
 expect(()=>hunterTide(c,{...input,target:"A"})).toThrow();
 expect(()=>hunterTide(c,{...input,targetDistance:2})).toThrow();
 const d=hunterTide(c,input);expect(d.turno_gioco.reaction).toBe(true);expect(d.cacciatore_gioco.lastTide.outcome).toBe("hit");
});

test("Hunter multiple-attack defense and Dodge use actual visibility, nonstacking disadvantage and the same attack ledger",()=>{
 const {recordDodgeAction}=require("./dodgeRules");
 const b=choose(a,7,"multi-defense"),c={...b,...recordDodgeAction(b)},ev={target:"A",turnOwner:"A",roll:19,second:4,modifier:5};
 expect(()=>hunterIncoming(c,ev)).toThrow(/vedere/);
 const d={...c,...hunterIncoming(c,{...ev,attackerVisible:true})};
 expect(d.cacciatore_gioco.lastIncoming).toMatchObject({dodge:true,mode:"disadvantage",selected:4,outcome:"miss",defense:15});
 expect(hunterIncoming(d,{...ev,roll:10,attackerVisible:true,externalMode:"advantage"}).cacciatore_gioco.lastIncoming).toMatchObject({dodge:true,mode:"normal",selected:10,defense:19,outcome:"miss"});
 expect(hunterIncoming(c,{...ev,attackerVisible:false}).cacciatore_gioco.lastIncoming).toMatchObject({mode:"normal",selected:19,outcome:"hit"});
});
