import {beastForm,beastWeapon,beastState,beastInfo,beastBiteHeal,beastTailDefense,chooseBeastAdaptation,beastJump,infectiousFury,callHunt,huntDamage} from "./beastBarbarian";
import {classContext,applyClassFeature} from "./classFeatures";
import {nextRound} from "./characterLivingCards";
import {restGame} from "./characterPlay";
import {ownedWeapons} from "./classPlayCatalog";
import {recordClassAttack,attackRemaining} from "./combatActions";
const a={classe:"Barbaro",sottoclasse:"Cammino della Bestia",livello:14,regolamento:"2014",for:18,des:16,cos:16,int:12,sag:12,car:12,punti_ferita:60,pf_attuali:24,equipaggiamento:["Ascia"]};
const source={edition:"2014"},catalog={edition:"2014",classes:[{name:"Barbaro",source,progression:[{level:5,label:"Attacco Extra"}]}],weapons:[{name:"Ascia",id:"a",source,category:"guerra_mischia",damageDice:"1d8",damageType:"tagliente"}]};
const rage=mode=>({...a,...applyClassFeature(a,"rage",{beastForm:mode})});
const hit=(attrs,weaponId)=>({...attrs,...recordClassAttack(attrs,classContext(attrs),catalog,{weaponId,mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false,targetCreature:true})});
test("Rage requires form and creates only actual natural weapon, Claws adds one attack to shared Attack action",()=>{
 expect(()=>applyClassFeature(a,"rage")).toThrow(/scegli/);
 const b=rage("claws");expect(beastWeapon(b)).toMatchObject({beastWeapon:"claws",damageDice:"1d6",magical:true});
 expect(ownedWeapons(b,catalog,classContext(b)).some(r=>r.id==="tf:beast-claws")).toBe(true);
 const c=hit(b,"tf:beast-claws");expect(attackRemaining(c,classContext(c),catalog)).toBe(2);
 const d=hit(c,"a");expect(attackRemaining(d,classContext(d),catalog)).toBe(1);
 expect(()=>hit(d,"a")).toThrow(/Artigli/);
 const e=hit(d,"tf:beast-claws");expect(e.turno_gioco.attacks[2]).toMatchObject({beastClawExtra:true,magicalAttack:true});expect(attackRemaining(e,classContext(e),catalog)).toBe(0);
 expect(beastForm({...e,...restGame(e,"breve")})).toBeNull();
});
test("Bite heals total PB once on own turn after actual hit and damage below half HP",()=>{
 const b=hit(rage("bite"),"tf:beast-bite"),c={...b,...beastBiteHeal(b,{index:0,damage:8})};
 expect(c.pf_attuali).toBe("29");expect(()=>beastBiteHeal(c,{index:0,damage:8})).toThrow();
 expect(()=>beastBiteHeal({...b,pf_attuali:30},{index:0,damage:8})).toThrow();
});
test("Tail reaction d8 raises actual AC; natural 20 still hits",()=>{
 const b=rage("tail"),input={target:"A",distance:3,visible:true,hit:true,attackTotal:17,natural:12,ac:15,die:4};
 const c={...b,...beastTailDefense(b,input)};expect(c.turno_gioco.reaction).toBe(true);expect(beastState(c).lastTail).toMatchObject({ac:19,hit:false});
 expect(beastTailDefense(b,{...input,natural:20}).bestia_barbaro_gioco.lastTail.hit).toBe(true);
 expect(()=>beastTailDefense(b,{...input,distance:4})).toThrow();
});
test("Adaptation one choice per rest, jump actual Athletics once each turn",()=>{
 const b={...a,...chooseBeastAdaptation(a,"jump")};expect(()=>chooseBeastAdaptation(b,"swim")).toThrow();
 const c={...b,...beastJump(b,{athleticsTotal:18})};expect(beastState(c).lastJump.feet).toBe(18);
 expect(()=>beastJump(c,{athleticsTotal:18})).toThrow();
 expect(chooseBeastAdaptation({...c,...restGame(c,"breve")},"swim").bestia_barbaro_gioco.adaptation).toBe("swim");
});
test("Infectious Fury actual natural attack, WIS save and resource; Call Hunt real allies and one d6 in their own turns",()=>{
 const b=hit(rage("bite"),"tf:beast-bite");
 const c={...b,...infectiousFury(b,{index:0,target:"A",save:12,mode:"psychic",dice:[9,10]})};
 expect(beastInfo(c,"infectious-fury").pool.available).toBe(4);expect(beastState(c).lastFury.damage).toBe(19);
 expect(()=>infectiousFury(c,{index:0,target:"A",save:12,mode:"psychic",dice:[9,10]})).toThrow();
 const ally={name:"Ally",distance:9,willing:true,otherCreature:true,visible:true};
 const d={...c,...callHunt(c,{targets:[ally,{...ally,name:"B"}]})};
 expect(d.pf_temporanei).toBe("10");expect(beastInfo(d,"call-hunt").pool.available).toBe(4);
 const input={target:"Ally",turnOwner:"Ally",turnNumber:1,hit:true,die:6};
 const e={...d,...huntDamage(d,input)};expect(beastState(e).lastHunt.damage).toBe(6);expect(()=>huntDamage(e,input)).toThrow();
 expect(()=>huntDamage(e,{...input,turnOwner:"B"})).toThrow();expect(beastState(nextRound(e)).hunt).toHaveLength(2);
});
