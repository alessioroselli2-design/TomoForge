import {selectSlayerPrey,slayerPrey,useSlayerSense,slayerSenseInfo,useMagicNemesis,slayerNemesisInfo} from "./monsterSlayer";
import {classContext} from "./classFeatures";
import {recordClassAttack,attackLedger} from "./combatActions";
import {resolveCheck} from "./checkRules";
import {nextRound} from "./characterLivingCards";
import {restGame} from "./characterPlay";
const a={classe:"Esploratore",sottoclasse:"Uccisore di Mostri",livello:15,regolamento:"2014",for:12,des:16,cos:14,int:10,sag:16,car:10,classe_armatura:15,punti_ferita:60,pf_attuali:50,equipaggiamento:["Spada Corta"]};
const source={edition:"2014"},catalog={edition:"2014",classes:[{name:"Esploratore",source,progression:[{level:5,label:"Attacco Extra"}]}],weapons:[{name:"Spada Corta",id:"s",source,category:"guerra_mischia",finesse:true,damageDice:"1d6",damageType:"perforante"}]};
const hit={weaponId:"s",mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false};
const atk=(x,input={})=>({...x,...recordClassAttack(x,classContext(x),catalog,{...hit,...input})});
const marked=()=>({...a,...selectSlayerPrey(a,{target:"A",distance:18,visible:true})});
test("Slayer prey is a real target, hit once per turn, critical doubles and rest clears",()=>{
 const b=marked();expect(b.turno_gioco.bonus).toBe(true);
 expect(()=>selectSlayerPrey(a,{target:"A",distance:19,visible:true})).toThrow();
 expect(()=>atk(b,{slayerTarget:"A"})).toThrow(/d6/);
 const c=atk(b,{slayerTarget:"A",outcome:"critical",slayerDice:[3,5]});expect(c.turno_gioco.attacks[0].slayerDamage.total).toBe(8);
 const d=atk(c,{slayerTarget:"A"});expect(d.turno_gioco.attacks[1].slayerDamage).toBeUndefined();
 expect(atk({...d,...nextRound(d)},{slayerTarget:"A",slayerDice:[5]}).turno_gioco.attacks[0].slayerDamage.total).toBe(5);
 expect(slayerPrey({...d,...restGame(d,"breve")})).toBeNull();
});
test("Hunter Sense records actual table outcome and uses Wisdom long-rest pool",()=>{
 const b={...a,...useSlayerSense(a,{target:"A",distance:18,visible:true,hiddenFromDivination:false,resistances:["Fuoco"]})};
 expect(b.uccisore_mostri_gioco.lastSense.resistances).toEqual(["Fuoco"]);expect(slayerSenseInfo(b).pool.available).toBe(2);
 expect(slayerSenseInfo({...b,...restGame(b,"breve")}).pool.available).toBe(2);
 expect(slayerSenseInfo({...b,...restGame(b,"lungo")}).pool.available).toBe(3);
});
test("Supernatural Defense adds real d6 to save or actual prey grapple escape",()=>{
 const b=marked(),opts={kind:"save",ability:"sag",roll:10,slayerDefenseTarget:"a",slayerDefenseDie:4};
 expect(resolveCheck(b,opts).total).toBe(17);
 expect(()=>resolveCheck(b,{...opts,slayerDefenseTarget:"B"})).toThrow();
 expect(()=>resolveCheck(b,{...opts,kind:"ability"})).toThrow();
 expect(resolveCheck(b,{...opts,kind:"ability",slayerGrappleEscape:true}).total).toBe(17);
});
test("Magic Nemesis reacts to actual visible caster and computes WIS save DC",()=>{
 const b={...a,...useMagicNemesis(a,{target:"A",distance:18,visible:true,trigger:"teleport",saveRoll:9,saveModifier:4})};
 expect(b.turno_gioco.reaction).toBe(true);expect(b.uccisore_mostri_gioco.lastNemesis).toMatchObject({dc:16,total:13,blocked:true});
 expect(slayerNemesisInfo(b).pool.available).toBe(0);
 expect(slayerNemesisInfo({...b,...restGame(b,"breve")}).pool.available).toBe(1);
});
test("Slayer Counter is actual weapon reaction before prey-imposed save, hit auto-success",()=>{
 const b=marked(),opts={channel:"reaction",reactionOutside:true,reactionTrigger:"slayer-counter",slayerTarget:"A",slayerSavePending:true,slayerDice:[4]};
 expect(()=>atk(b,{...opts,slayerSavePending:false})).toThrow(/prima del tiro/);
 const c=atk(b,opts);expect(c.turno_gioco.reaction).toBe(true);expect(c.turno_gioco.attacks[0].slayerCounter.saveSuccess).toBe(true);expect(attackLedger(c)[0].reactionTrigger).toBe("slayer-counter");
 expect(atk(b,{...opts,outcome:"miss"}).turno_gioco.attacks[0].slayerCounter.saveSuccess).toBe(false);
});
test("Counter can resolve the actual queued concentration event on a hit",()=>{
 const b={...marked(),effetti_attivi:[{id:"spell",concentration:true}],prove_concentrazione:[{effect:"spell",dc:10}]};
 const opts={channel:"reaction",reactionOutside:true,reactionTrigger:"slayer-counter",slayerTarget:"A",slayerSavePending:true,slayerDice:[4],slayerCounterConcentration:true};
 expect(atk(b,opts).prove_concentrazione).toEqual([]);
 expect(atk(b,{...opts,outcome:"miss"}).prove_concentrazione).toHaveLength(1);
});
