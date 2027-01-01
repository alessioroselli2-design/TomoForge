import {crownInfo,crownState,championChallenge,breakCrownChallenge,turnTheTide,divineAllegiance,crownActivateChampion,crownAllySave,oathbreakerInfo,oathbreakerState,controlUndead,dreadfulAspect,dreadfulRepeat,auraHateEvent,dreadLord,dreadEnemyStart,dreadShadowDefense,dreadShadowAttack} from "./crownOathbreaker";
import {classContext,classFeatures,featurePool} from "./classFeatures";
import {applyDomainChannel,channelOptions} from "./domainChannelRules";
import {recordClassAttack,attackLedger} from "./combatActions";
import {weaponAttackProfile} from "./weaponAttackRules";
import {classDefenseTraits} from "./classExtensions";
import {nextRound,addCondition} from "./characterLivingCards";
import {checkRollMode} from "./checkRules";
import {resolveDamageEvent,canResolveDamage} from "./advancedClassRules";
import {restGame} from "./characterPlay";
import {turnState} from "./turnActions";
const source={title:"Manuale",edition:"2014",page:100},sword={id:"sword",name:"Spada Lunga",source,category:"guerra_mischia",damageDice:"1d8",damageType:"tagliente",properties:"Versatile"};
const catalog={edition:"2014",classes:[{name:"Paladino",source,progression:[{level:5,label:"Attacco Extra"}]}],subclasses:[{name:"Giuramento della Corona",parent:"Paladino",source,progression:[{level:3,label:"Sfida del Campione; Sovvertire l’Andamento"}]},{name:"Paladino Apostata",parent:"Paladino",source,progression:[{level:3,label:"Controllare Non Morti; Aspetto Terrificante"}]}],weapons:[sword]};
const a={classe:"Paladino",sottoclasse:"Giuramento della Corona",livello:20,regolamento:"2014",for:18,des:12,cos:14,int:12,sag:12,car:18,punti_ferita:100,pf_attuali:50,pf_temporanei:0,equipaggiamento:["Spada Lunga"]};
const b={...a,sottoclasse:"Paladino Apostata",allineamento:"Caotico Malvagio",apostata_permesso_dm:true};
const m=(a,p)=>({...a,...p}),pool=a=>featurePool(a,classFeatures(a).find(f=>f.id==="channel")).available;
test("Crown Challenge real shared channel, actual target and forced movement, incapacity ends",()=>{
 const target={target:"Orco",visible:true,distance:9,saveTotal:12};
 expect(channelOptions(a,catalog).map(r=>r.key)).toEqual(expect.arrayContaining(["crown-challenge","crown-tide"]));
 let x=m(a,applyDomainChannel(a,catalog,"crown-challenge",{targets:[target]},[]).patch);expect(pool(x)).toBe(0);expect(turnState(x).action).toBe(true);
 expect(crownState(x).challenges).toEqual([{target:"Orco"}]);
 expect(()=>breakCrownChallenge(x,{target:"Orco",distance:12,forced:false})).toThrow();
 expect(crownState(m(x,breakCrownChallenge(x,{target:"Orco",distance:12,forced:true}))).challenges).toEqual([]);
 x=m(x,addCondition(x,{id:"stun",name:"Stordito",mode:"manual",note:"",duration_label:""}));expect(crownState(x).challenges).toEqual([]);
});
test("Turn the Tide uses actual common d6+CHA and half HP threshold, self actual heal",()=>{
 const targets=[{target:"Te stesso",self:true},{target:"Alleato",self:false,distance:6,hears:true,current:5,max:20}];
 const x=m(a,turnTheTide(a,{targets,roll:3}));expect(x.pf_attuali).toBe("57");expect(pool(x)).toBe(0);expect(turnState(x).bonus).toBe(true);expect(crownState(x).lastTide.events[1].amount).toBe(7);
 expect(()=>turnTheTide(a,{targets:[{...targets[1],current:11}],roll:3})).toThrow();
});
test("Divine Allegiance takes full real damage in reaction, not resistances/ward",()=>{
 const x=m({...a,resistenze:["tagliente"]},divineAllegiance({...a,resistenze:["tagliente"]},{target:"Alleato",other:true,distance:1.5,damage:12}));
 expect(x.pf_attuali).toBe("38");expect(turnState(x).reaction).toBe(true);expect(crownState(x).lastAllegiance.damage).toBe(12);
 expect(()=>divineAllegiance(a,{target:"Alleato",other:true,distance:3,damage:12})).toThrow();
});
test("Crown champion and steadfast save advantages, nonmagical weapon only, real ally death roll, rest",()=>{
 expect(checkRollMode(a,{kind:"save",ability:"cos",against:"stun"}).mode).toBe("advantage");
 expect(checkRollMode({...a,livello:14},{kind:"save",ability:"cos",against:"paralysis"}).mode).toBe("normal");
 let x=m(a,crownActivateChampion(a));expect(crownState(x).champion.remaining).toBe(600);expect(checkRollMode(x,{kind:"save",ability:"sag"}).mode).toBe("advantage");
 expect(resolveDamageEvent(x,{kind:"melee-hit",amount:10,type:"Tagliente",nonmagicalAttack:true,weaponAttack:true}).damage).toBe(5);
 expect(resolveDamageEvent(x,{kind:"melee-hit",amount:10,type:"Tagliente",nonmagicalAttack:true,weaponAttack:false}).damage).toBe(10);
 expect(resolveDamageEvent(x,{kind:"fall",amount:10,type:"Contundente"}).damage).toBe(10);
 x=m(x,crownAllySave(x,{target:"Alleato",ally:true,distance:9,kind:"death",roll:1,second:20,otherDisadvantage:false,bonus:0}));
 expect(crownState(x).lastAllySave.outcome).toBe("one-hp");expect(crownState(m(x,restGame(x,"breve"))).championUsed).toBe(true);
 expect(crownState(m(x,restGame(x,"lungo"))).championUsed).toBe(false);
});
test("Oathbreaker exact DM and alignment gate, control undead real CR, channel and 24 hours",()=>{
 expect(oathbreakerInfo({...b,apostata_permesso_dm:false})).toBeNull();expect(oathbreakerInfo({...b,allineamento:"Legale Buono"})).toBeNull();
 const x=m(b,controlUndead(b,{target:"Mummia",kind:"undead",distance:9,visible:true,cr:3,saveTotal:14}));expect(oathbreakerState(x).controlled).toMatchObject({target:"Mummia",remaining:14400});expect(pool(x)).toBe(0);
 expect(oathbreakerState(m(x,restGame(x,"breve"))).controlled.remaining).toBe(13800);
 expect(()=>controlUndead(b,{target:"Non morto",kind:"undead",distance:9,visible:true,cr:20,saveTotal:10})).toThrow();
});
test("Aspect fear repeat only after turn beyond 9m; Aura of Hate actual weapon melee including hostile undead, no extra stacking",()=>{
 let x=m(b,dreadfulAspect(b,{targets:[{target:"Orco",distance:9,sees:true,saveTotal:13}]}));expect(oathbreakerState(x).fears[0].remaining).toBe(10);expect(()=>dreadfulRepeat(x,{target:"Orco",distance:9,endTurn:true,saveTotal:18})).toThrow();
 x=m(x,dreadfulRepeat(x,{target:"Orco",distance:12,endTurn:true,saveTotal:19}));expect(oathbreakerState(x).fears).toEqual([]);
 x=m(x,auraHateEvent(x,{target:"Scheletro nemico",kind:"undead",distance:9,meleeWeapon:true,hit:true,anotherAura:false,baseDamage:5}));expect(oathbreakerState(x).lastHate.total).toBe(9);
 expect(oathbreakerState(m(x,auraHateEvent(x,{target:"Scheletro",kind:"undead",distance:9,meleeWeapon:true,hit:true,anotherAura:true,baseDamage:5}))).lastHate.bonus).toBe(0);
 const profile=weaponAttackProfile(b,sword,{mode:"melee",outcome:"hit",grip:"one"},catalog);expect(profile.damageModifier).toBe(8);
 const r=recordClassAttack(b,classContext(b),catalog,{weaponId:"sword",mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false});expect(attackLedger(m(b,r))[0].damageTotalModifier).toBe(8);
 expect(canResolveDamage(b)).toBe(true);expect(resolveDamageEvent(b,{kind:"melee-hit",amount:10,type:"Tagliente",nonmagicalAttack:true,weaponAttack:true}).damage).toBe(5);
});
test("Dread Lord actual 4d10 hostile start, shadow defense, actual bonus spell attack and rest",()=>{
 let x=m(b,dreadLord(b,{protectedTargets:[{target:"Alleato",distance:3}]}));expect(turnState(x).action).toBe(true);
 const event={target:"Orco",distance:9,enemy:true,frightenedByPaladin:true,started:true,turn:1,rolls:[1,2,3,4]};
 x=m(x,dreadEnemyStart(x,event));expect(oathbreakerState(x).lastDreadDamage.damage).toBe(10);expect(()=>dreadEnemyStart(x,event)).toThrow();
 x=m(x,dreadShadowDefense(x,{self:false,target:"Alleato",distance:3,visionRelied:true,otherAdvantage:false,roll:18,second:2,bonus:5,ac:15}));expect(oathbreakerState(x).lastDefense.outcome).toBe("miss");
 x=m(x,dreadShadowAttack(x,{target:"Orco",distance:9,roll:11,mode:"normal",ac:15,rolls:[3,4,5]}));expect(oathbreakerState(x).lastShadowAttack.damage).toBe(16);expect(turnState(x).bonus).toBe(true);
 expect(()=>dreadShadowAttack(x,{target:"Orco",distance:9,roll:11,mode:"normal",ac:15,rolls:[3,4,5]})).toThrow();
 x=m(x,nextRound(x));expect(oathbreakerState(x).dread.remaining).toBe(9);
 x=m(x,restGame(x,"lungo"));expect(oathbreakerState(x).dread).toBeNull();expect(oathbreakerState(x).dreadUsed).toBe(false);
});
