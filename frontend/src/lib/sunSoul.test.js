import {sunSoul,sunDie,sunBoltFacts,startSunBolts,sunArcPlan,sunBurst,toggleSunShield,sunShieldReaction} from "./sunSoul";
import {classContext,classFeatures,featurePool} from "./classFeatures";
import {recordSunBolt,recordClassAttack,attackRemaining,attackLedger,bonusAttackOptions} from "./combatActions";
import {knownSpell,grantedFreeSpell,spellCastBlock,activateSpell,nextRound} from "./characterLivingCards";
const a={classe:"Monaco",sottoclasse:"Via dell'Anima Solare",livello:17,regolamento:"2014",for:12,des:18,cos:14,int:12,sag:16,car:10,classe_armatura:17,punti_ferita:60,pf_attuali:50,velocita:"9 m"};
const source={edition:"2014"},burn={id:"burn",name:"Mani Brucianti",type:"spell",attributes:{livello:1,tempo_lancio:"1 azione",durata:"Istantanea",concentrazione:"No",danno_dadi_verificati:{count:3,sides:6,up:1,mode:"save",saveSuccess:"half",fixed:0}}};
const catalog={edition:"2014",classes:[{name:"Monaco",source,progression:[{level:5,label:"Attacco Extra"}]}],baseSpells:[burn],baseSpellAccess:[{name:"Mani Brucianti",spellLevel:1,classes:["wizard","sorcerer"]}],weapons:[]};
const bolt={target:"A",distance:9,roll:15,ac:17,damageRolls:[5]};
const atk=(x,input={})=>({...x,...recordSunBolt(x,classContext(x),catalog,{...bolt,...input})});
const ki=x=>featurePool(x,classFeatures(x).find(f=>f.id==="ki")).available;
test("Radiant Bolt scales martial die, actual ranged spell attack and damage, shares Attack action",()=>{
 expect(sunSoul(a)?.level).toBe(17);expect([3,5,11,17].map(l=>sunDie({...a,livello:l}))).toEqual([4,6,8,10]);
 const b=atk(a);expect(attackLedger(b)[0]).toMatchObject({sunBolt:true,attackTotal:25,sunDamage:9,rangedWeapon:false,weaponDamageType:"radioso"});expect(attackRemaining(b,classContext(b),catalog)).toBe(1);
 const c={...b,...recordClassAttack(b,classContext(b),catalog,{weaponId:"unarmed",mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false})};expect(attackRemaining(c,classContext(c),catalog)).toBe(0);
 expect(()=>atk(a,{distance:10})).toThrow();expect(()=>atk(a,{roll:20,damageRolls:[5]})).toThrow(/2d10/);
 expect(sunBoltFacts(a,{...bolt,roll:15,second:2,adjacentThreat:true,damageRolls:[]}).outcome).toBe("miss");
});
test("Bonus two Radiant Bolts uses one Ki only after actual bolt attack, no unarmed option",()=>{
 expect(()=>startSunBolts(a)).toThrow();
 const b=atk(a),c={...b,...startSunBolts(b)};expect(ki(c)).toBe(16);expect(c.turno_gioco.bonusAttack.remaining).toBe(2);expect(bonusAttackOptions(c,classContext(c),catalog)).toEqual([]);
 const d=atk(c,{channel:"bonus"}),e=atk(d,{channel:"bonus"});expect(ki(e)).toBe(16);expect(e.turno_gioco.bonusAttack).toBeUndefined();expect(()=>atk(e,{channel:"bonus"})).toThrow();
});
test("Searing Arc is real verified Burning Hands bonus cast after Attack, paid Ki and upcast",()=>{
 expect(knownSpell(a,burn,{catalog})).toBe(true);expect(sunArcPlan(a,burn,{catalog}).cost).toBe(2);
 expect(spellCastBlock(a,burn,{catalog,slot:"free",specialCast:true,freeFeature:"ki"})).toMatch(/Attaccare/);
 const b=atk(a),opts={catalog,id:"arc",slot:"free",specialCast:true,freeFeature:"ki",sunArcExtraKi:2};
 expect(grantedFreeSpell(b,burn,opts).cost).toBe(4);
 const p=activateSpell(b,burn,{...opts,damageOutcome:"failure",damageRolls:{0:1,1:2,2:3,3:4,4:5}});expect(p.turno_gioco.lastSpellDamage.total).toBe(15);expect(p.turno_gioco.bonus).toBe(true);expect(p.slot_incantesimi).toBeUndefined();expect(ki({...b,...p})).toBe(13);
 expect(spellCastBlock(b,burn,{...opts,sunArcExtraKi:7})).toMatch(/Ki/);
});
test("Sunburst real point, saved creatures zero damage and total cover automatic success, up to 3 Ki",()=>{
 const opts={point:"C",distance:45,extraKi:2,rolls:[1,2,3,4,5,6],targets:[{name:"A",distance:6,save:"failure",totalCover:false},{name:"B",distance:3,save:"success",totalCover:false},{name:"C",distance:0,save:"failure",totalCover:true}]};
 const p=sunBurst(a,opts);expect(p.turno_gioco.action).toBe(true);expect(ki({...a,...p})).toBe(15);expect(p.anima_solare_gioco.lastBurst.targets.map(r=>r.damage)).toEqual([21,0,0]);expect(()=>sunBurst(a,{...opts,extraKi:4})).toThrow();
});
test("Sun Shield real bonus light toggle and incoming melee hit response consumes reaction",()=>{
 const b={...a,...toggleSunShield(a)};expect(b.anima_solare_gioco.shield).toBe(true);expect(b.turno_gioco.bonus).toBe(true);
 expect(()=>sunShieldReaction(b,{target:"A",meleeHit:false})).toThrow();const p=sunShieldReaction(b,{target:"A",meleeHit:true});expect(p.turno_gioco.reaction).toBe(true);expect(p.anima_solare_gioco.lastShield.damage).toBe(8);
 const c={...b,...nextRound(b)};expect(toggleSunShield(c).anima_solare_gioco.shield).toBe(false);
});
