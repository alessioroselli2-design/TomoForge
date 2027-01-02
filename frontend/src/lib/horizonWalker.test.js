import {markPlanar,planarMark,detectPortal,portalInfo,etherealStepPlan} from "./horizonWalker";
import {classContext} from "./classFeatures";
import {recordClassAttack,attackRemaining,horizonExtraAvailable} from "./combatActions";
import {nextRound,activateSpell,grantedFreeSpell,spellCastBlock} from "./characterLivingCards";
import {restGame} from "./characterPlay";
import {resolveDamageEvent} from "./advancedClassRules";
const a={classe:"Esploratore",sottoclasse:"Viandante dell'Orizzonte",livello:15,regolamento:"2014",for:12,des:16,cos:14,int:10,sag:16,car:10,classe_armatura:15,punti_ferita:60,pf_attuali:50,equipaggiamento:["Spada Corta"]};
const source={edition:"2014"},ethereal={id:"ether",name:"Forma Eterea",type:"spell",attributes:{livello:7,tempo_lancio:"1 azione",durata:"8 ore",concentrazione:"No"}};
const catalog={edition:"2014",classes:[{name:"Esploratore",source,progression:[{level:5,label:"Attacco Extra"}]}],weapons:[{name:"Spada Corta",id:"s",source,category:"guerra_mischia",finesse:true,damageDice:"1d6",damageType:"perforante"}],baseSpells:[ethereal],baseSpellAccess:[{name:ethereal.name,spellLevel:7,classes:["wizard"]}]};
const hit={weaponId:"s",mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false};
const atk=(x,input={})=>({...x,...recordClassAttack(x,classContext(x),catalog,{...hit,...input})});
test("Planar Warrior uses real visible target, next hit only, converts damage and doubles dice on critical",()=>{
 const b={...a,...markPlanar(a,{target:"A",distance:9,visible:true})};
 expect(b.turno_gioco.bonus).toBe(true);
 expect(()=>markPlanar(a,{target:"A",distance:10,visible:true})).toThrow();
 expect(()=>atk(b,{horizonTarget:"a"})).toThrow(/d8/);
 const c=atk(b,{horizonTarget:"A",outcome:"miss"});expect(planarMark(c).target).toBe("A");
 const d=atk(c,{horizonTarget:"a",outcome:"critical",planarDice:[1,2,3,4],damageRolls:[3,3]});expect(d.turno_gioco.attacks[1]).toMatchObject({weaponDamageType:"forza",planarDamage:{dice:4,total:10,type:"forza"}});
 expect(planarMark(d)).toBeNull();
 expect(planarMark({...b,...nextRound(b)})).toBeNull();
});
test("Distant Strike adds only a third distinct creature once per Attack action",()=>{
 const b=atk(atk(a,{horizonTarget:"A"}),{horizonTarget:"B"});
 expect(attackRemaining(b,classContext(b),catalog)).toBe(0);
 expect(horizonExtraAvailable(b,classContext(b),catalog)).toEqual(["a","b"]);
 expect(()=>atk(b,{horizonTarget:"A",horizonExtra:true})).toThrow(/terza/);
 expect(()=>atk(b,{horizonTarget:"C",horizonExtra:true,horizonTeleport:{distance:4,visible:true,unoccupied:true}})).toThrow();
 const c=atk(b,{horizonTarget:"C",horizonExtra:true,horizonTeleport:{distance:3,visible:true,unoccupied:true}});
 expect(c.turno_gioco.attacks[2]).toMatchObject({horizonTarget:"C",horizonExtra:true,horizonTeleport:3});
 expect(horizonExtraAvailable(c,classContext(c),catalog)).toEqual([]);
});
test("Portal detection and spectral resistance use actual action and reaction",()=>{
 const b={...a,...detectPortal(a,{found:true,direction:"Nord",distance:1499})};
 expect(b.turno_gioco.action).toBe(true);expect(portalInfo(b).pool.available).toBe(0);
 expect(portalInfo({...b,...restGame(b,"breve")}).pool.available).toBe(1);
 expect(()=>detectPortal(a,{found:true,direction:"Nord",distance:1501})).toThrow();
 const result=resolveDamageEvent(a,{kind:"melee-hit",amount:19,type:"Perforante",reaction:"spectral-defense"});
 expect(result.damage).toBe(9);expect(result.patch.turno_gioco.reaction).toBe(true);
});
test("Ethereal Step is a real verified spell, bonus action, one short-rest pool and expires at end of turn",()=>{
 expect(grantedFreeSpell(a,ethereal,{catalog}).available).toBe(1);
 expect(spellCastBlock(a,ethereal,{catalog})).toMatch(/solo attraverso/);
 const p=activateSpell(a,ethereal,{id:"ether-step",catalog,slot:"free",specialCast:true,freeFeature:"ethereal-step"});
 expect(p.turno_gioco.bonus).toBe(true);expect(p.slot_incantesimi).toBeUndefined();
 expect(p.effetti_attivi[0]).toMatchObject({remaining_rounds:1});
 const b={...a,...p};expect(etherealStepPlan(b,ethereal,{catalog}).pool.available).toBe(0);expect(nextRound(b).effetti_attivi).toEqual([]);
 expect(etherealStepPlan({...b,...restGame(b,"breve")},ethereal,{catalog}).pool.available).toBe(1);
});
