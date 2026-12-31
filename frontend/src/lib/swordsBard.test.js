import {swordsBard,swordsFlourishInfo,flourishCandidates,swordsFlourish,swordsSpeed,defensiveFlourishBonus,mobileFlourishMove,swordsFocusWeapons} from "./swordsBard";
import {classContext} from "./classFeatures";
import {recordClassAttack,attackRemaining} from "./combatActions";
import {weaponProficient} from "./combatFeats";
import {armorProficiencies} from "./abilityAdvance";
import {combatArmorClass} from "./warMagic";
import {nextRound} from "./characterLivingCards";
const a={classe:"Bardo",sottoclasse:"Collegio delle Spade",livello:14,regolamento:"2014",for:12,des:16,cos:14,int:10,sag:12,car:18,classe_armatura:15,punti_ferita:60,pf_attuali:50,velocita:"9 m",equipaggiamento:["Scimitarra"],equipaggiamento_attivo:{main:{name:"Scimitarra",type:"weapon",card_id:"scim"}}};
const source={edition:"2014"},w={name:"Scimitarra",id:"s",source,category:"guerra_mischia",finesse:true,damageDice:"1d6",damageType:"tagliente"};
const catalog={edition:"2014",classes:[{name:"Bardo",source,progression:[]}],subclasses:[{name:"Collegio delle Spade",parent:"Bardo",source,progression:[{level:6,label:"Attacco Extra"}]}],weapons:[w]};
const hit={weaponId:"s",mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false};
const atk=(x,input={})=>({...x,...recordClassAttack(x,classContext(x),catalog,{...hit,...input})});
test("Swords bonus proficiencies, actual held weapon focus and level-based Extra Attack",()=>{
 expect(swordsBard(a)?.level).toBe(14);expect(weaponProficient(a,w)).toBe(true);
 expect(armorProficiencies(a).medium).toBe(true);expect(armorProficiencies({...a,livello:2}).medium).toBe(false);
 expect(swordsFocusWeapons(a,catalog)).toEqual([w]);expect(swordsFocusWeapons({...a,equipaggiamento_attivo:{}},catalog)).toEqual([]);
 expect(attackRemaining(a,classContext(a),catalog)).toBe(2);
 expect(swordsSpeed(atk(a))).toBe(3);
});
test("Defensive Flourish spends actual Bardic Inspiration, adds damage and AC only until next turn",()=>{
 const b=atk(a),info=swordsFlourishInfo(b);
 expect(info.pool.available).toBe(4);expect(info.die).toBe(10);
 const p=swordsFlourish(b,{index:0,kind:"defensive",target:"A",roll:8});
 const c={...b,...p};expect(swordsFlourishInfo(c).pool.available).toBe(3);
 expect(c.turno_gioco.attacks[0].bladeFlourish).toEqual({kind:"defensive",damage:8});
 expect(defensiveFlourishBonus(c)).toBe(8);expect(combatArmorClass(c)).toBe(23);expect(flourishCandidates(c)).toEqual([]);
 expect(combatArmorClass({...c,...nextRound(c)})).toBe(15);
});
test("Master Flourish uses actual d6 without spending, critical adds extra damage die only",()=>{
 const b=atk(a,{outcome:"critical"});
 expect(()=>swordsFlourish(b,{index:0,kind:"defensive",target:"A",roll:5,master:true})).toThrow(/critico/);
 const c={...b,...swordsFlourish(b,{index:0,kind:"defensive",target:"A",roll:5,criticalRoll:4,master:true})};
 expect(swordsFlourishInfo(c).pool.available).toBe(4);expect(c.turno_gioco.bladeFlourish.damage).toBe(9);expect(combatArmorClass(c)).toBe(20);
 expect(()=>swordsFlourish(atk({...a,livello:13}),{index:0,kind:"defensive",target:"A",roll:5,master:true})).toThrow();
});
test("Slashing Flourish records actual other visible creatures within 1.5m, no repeated target",()=>{
 const b=atk(a,{outcome:"critical"}),opts={index:0,kind:"slashing",target:"A",roll:5,criticalRoll:4,master:true};
 expect(()=>swordsFlourish(b,{...opts,others:[{name:"a",distance:1,visible:true}]})).toThrow();
 expect(()=>swordsFlourish(b,{...opts,others:[{name:"B",distance:2,visible:true}]})).toThrow();
 const p=swordsFlourish(b,{...opts,others:[{name:"B",distance:1,visible:true},{name:"C",distance:1.5,visible:true}]});
 expect(p.turno_gioco.bladeFlourish.damage).toBe(9);expect(p.turno_gioco.bladeFlourish.others.map(r=>r.damage)).toEqual([5,5]);
});
test("Mobile Flourish uses actual push and optional immediate reaction within walking speed",()=>{
 const b=atk(a),opts={index:0,kind:"mobile",target:"A",roll:5,master:true};
 expect(()=>swordsFlourish(b,{...opts,pushed:3.1})).toThrow();
 const c={...b,...swordsFlourish(b,{...opts,pushed:3})},move={distance:12,unoccupied:true,nearTarget:true,destinationDistance:1.5};
 expect(()=>mobileFlourishMove(c,{...move,distance:13})).toThrow();
 expect(()=>mobileFlourishMove(c,{...move,terrain:"magical"})).toThrow();
 const d=mobileFlourishMove(c,move);expect(d.turno_gioco.reaction).toBe(true);expect(d.turno_gioco.bladeFlourish.moved).toBe(true);
 expect(()=>mobileFlourishMove(atk(c),move)).toThrow();
});
