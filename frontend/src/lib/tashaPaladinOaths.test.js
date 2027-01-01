import {watcherWill,watcherInitiative,tashaOathPool,tashaOathState,abjureExtraplanar,breakWatcherTurn,vigilantRebuke,activatePeerless,glorySpeed,inspiringSmite,gloriousDefense,tashaCapstone,livingLegend,gloryCounter} from "./tashaPaladinOaths";
import {classContext,applyClassFeature} from "./classFeatures";
import {recordClassAttack,attackLedger} from "./combatActions";
import {checkRollMode,resolveCheck} from "./checkRules";
import {jumpPlan} from "./movementRules";
import {nextRound} from "./characterLivingCards";
const a={classe:"Paladino",sottoclasse:"Giuramento delle Sentinelle",livello:20,regolamento:"2014",for:16,des:12,cos:14,int:10,sag:12,car:20,punti_ferita:120,pf_attuali:90,classe_armatura:18,velocita:"9",equipaggiamento:["Spada Lunga"],slot_incantesimi:[{livello:5,totale:2,usati:0}]};
const g={...a,sottoclasse:"Giuramento di Gloria"};
const weapon={id:"sword",name:"Spada Lunga",source:{edition:"2014"},damageDice:"1d8",damageType:"tagliente",category:"guerra_mischia",finesse:false,thrown:false,twoHanded:false,properties:"Versatile (1d10)"};
const c={edition:"2014",classes:[{name:"Paladino",source:{edition:"2014"},progression:[{level:2,label:"Punizione Divina"},{level:5,label:"Attacco Extra"}]}],weapons:[weapon],gear:[]};
const m=(a,p)=>({...a,...p}),attack={weaponId:"sword",mode:"melee",ability:"for",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false,targetCreature:true,damageRolls:[5]};
test("Watchers always grants self intelligence wisdom charisma saves and actual initiative bonus",()=>{
 const b=m(a,watcherWill(a,{targets:[{name:"Alleato",distance:8,visible:true}]}));
 expect(tashaOathPool(b,"channel").pool.available).toBe(0);
 expect(checkRollMode(b,{kind:"save",ability:"int"}).mode).toBe("advantage");
 expect(watcherInitiative(b)).toBe(6);expect(resolveCheck(b,{kind:"initiative",roll:10}).total).toBe(17);
 expect(checkRollMode(b,{kind:"save",ability:"for"}).mode).toBe("normal");
});
test("Watchers turns actual creatures, and rebuke uses reaction and damage dice",()=>{
 const input={targets:[{name:"Immondo",kind:"immondo",distance:6,hears:true,save:5},{name:"Folletto",kind:"folletto",distance:7,hears:true,save:22}]};
 const b=m(a,abjureExtraplanar(a,input));expect(tashaOathState(b).turned.map(x=>x.name)).toEqual(["Immondo"]);expect(tashaOathState(m(b,breakWatcherTurn(b,"Immondo"))).turned).toEqual([]);
 const p=m(a,vigilantRebuke(a,{victim:"Alleato",source:"Mago",distance:3,visible:true,ability:"sag",succeeded:true,rolls:[5,7]}));expect(tashaOathState(p).last.damage).toBe(17);expect(p.turno_gioco.reaction).toBe(true);
});
test("Glory athlete actual skill checks, jump, speed and temporary HP distribution after smite",()=>{
 const b=m(g,activatePeerless(g));expect(checkRollMode(b,{kind:"skill",skill:"Atletica"}).mode).toBe("advantage");expect(jumpPlan(b,{kind:"long",runUp:3,remaining:12}).theoretical).toBe(7.8);expect(glorySpeed(b)).toBe(3);
 let p=m(g,recordClassAttack(g,classContext(g),c,attack));p=m(p,applyClassFeature(p,"smite",{slot:0,attack:0,catalog:c}));
 p=m(p,inspiringSmite(p,{attack:0,rolls:[4,6],targets:[{self:true,amount:10},{self:false,name:"Alleato",distance:3,amount:20}]}));expect(Number(p.pf_temporanei)).toBe(10);expect(tashaOathPool(p,"channel").pool.available).toBe(0);
});
test("Glory defense actual AC and prepaid attack; Living Legend conversion and save reroll",()=>{
 let b=m(g,gloriousDefense(g,{self:true,attacker:"Orco",attackerDistance:1.5,attackTotal:20,decline:false}));
 expect(tashaOathState(b).last).toMatchObject({ac:18,adjusted:23,miss:true});expect(gloryCounter(b).attacker).toBe("Orco");
 b=m(b,recordClassAttack(b,classContext(b),c,{...attack,channel:"reaction",reactionOutside:true,reactionTrigger:"glory-counter",gloryCounterTarget:"Orco",gloryCounterDistance:1.5}));
 expect(attackLedger(b)[0].gloryCounter).toBe(true);expect(gloryCounter(b)).toBeNull();expect(b.turno_gioco.reaction).toBe(true);
 let p=m(g,tashaCapstone(g));expect(livingLegend(p)).toBe(true);expect(checkRollMode(p,{kind:"skill",skill:"Persuasione"}).mode).toBe("advantage");p=m(p,recordClassAttack(p,classContext(p),c,{...attack,outcome:"miss",legendHit:true}));expect(attackLedger(p)[0]).toMatchObject({outcome:"hit",legendHit:true});const save=resolveCheck(p,{kind:"save",ability:"des",roll:2,dc:"15",checkFeature:"legend-reroll",featureRoll:17});expect(save.total).toBe(23);expect(save.patch.turno_gioco.reaction).toBe(true);
});
test("Mortal Bulwark actual hit and successful save immunity",()=>{
 let b=m(a,tashaCapstone(a));b=m(b,recordClassAttack(b,classContext(b),c,{...attack,bulwarkTargetKind:"immondo",mortalBanish:{name:"Folletto",native:false,save:21}}));expect(attackLedger(b)[0].roll).toBe("advantage");expect(tashaOathState(b).last).toMatchObject({success:true,banished:false});
 expect(()=>recordClassAttack(b,classContext(b),c,{...attack,mortalBanish:{name:"Folletto",native:false,save:3}})).toThrow();
});
