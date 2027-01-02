import {darkBlessing,fiendPanelState,chooseFiendResilience,fiendResilience,hurlThroughHell,returnFromHell} from "./fiendPatron";
import {resolveDamageEvent} from "./advancedClassRules";
import {classContext} from "./classFeatures";
import {recordClassAttack} from "./combatActions";
import {nextRound} from "./characterLivingCards";
import {restGame} from "./characterPlay";
const a={classe:"Warlock",sottoclasse:"L'Immondo",livello:14,regolamento:"2014",for:8,des:12,cos:14,int:10,sag:10,car:18,classe_armatura:14,punti_ferita:60,pf_attuali:30,pf_temporanei:12,equipaggiamento:["Pugnale"]};
const source={edition:"2014"},catalog={edition:"2014",classes:[{name:"Warlock",source,progression:[]}],weapons:[{id:"p",name:"Pugnale",source,category:"semplice_mischia",finesse:true,damageDice:"1d4",damageType:"perforante"}]};
test("Dark blessing uses Warlock level and CHA, replaces temporary HP only after actual hostile creature dropped",()=>{
 expect(darkBlessing(a,{target:"Nemico",reducedHostile:true}).pf_temporanei).toBe("18");
 expect(darkBlessing(a,{target:"Nemico",reducedHostile:true,replace:false}).pf_temporanei).toBeUndefined();
 expect(()=>darkBlessing(a,{target:"Nemico",reducedHostile:false})).toThrow();
 expect(()=>darkBlessing({...a,sottoclasse:"Il Celestiale"},{target:"Nemico",reducedHostile:true})).toThrow();
});
test("Fiendish resilience is one damage type per rest except magical or silvered weapons",()=>{
 const b={...a,...chooseFiendResilience(a,"fuoco")};
 expect(fiendResilience(b)).toBe("fuoco");
 expect(resolveDamageEvent(b,{amount:19,type:"Fuoco",kind:"other",fiendOrigin:"other"}).damage).toBe(9);
 expect(resolveDamageEvent(b,{amount:19,type:"Fuoco",kind:"melee-hit",fiendOrigin:"magical"}).damage).toBe(19);
 expect(resolveDamageEvent(b,{amount:19,type:"Fuoco",kind:"melee-hit",fiendOrigin:"silvered"}).damage).toBe(19);
 expect(()=>chooseFiendResilience(b,"freddo")).toThrow();
 const c={...b,...restGame(b,"breve")};expect(fiendResilience(c)).toBe("fuoco");expect(fiendResilience({...c,...chooseFiendResilience(c,"freddo")})).toBe("freddo");
});
test("Hurl Through Hell requires actual hit, spends use, returns only at end of next turn with 10d10 unless target fiend",()=>{
 const hit={weaponId:"p",mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false,targetCreature:true};
 expect(()=>hurlThroughHell(a,{target:"Nemico",fiend:false,hit:"weapon:0"})).toThrow();
 const b={...a,...recordClassAttack(a,classContext(a),catalog,hit)},p=hurlThroughHell(b,{target:"Nemico",fiend:false,hit:"weapon:0"});
 const c={...b,...p};expect(fiendPanelState(c).pool.available).toBe(0);
 expect(()=>returnFromHell(c,55)).toThrow();
 const d={...c,...nextRound(c)};expect(()=>returnFromHell(d,55)).toThrow();
 const e={...d,...nextRound(d)};expect(returnFromHell(e,55).patrono_immondo_gioco.hell.damage).toBe(55);
 const f={...b,...hurlThroughHell(b,{target:"Demone",fiend:true,hit:"weapon:0"})};
 const g={...f,...nextRound(f)},h={...g,...nextRound(g)};expect(returnFromHell(h,"").patrono_immondo_gioco.hell.damage).toBe(0);
});
