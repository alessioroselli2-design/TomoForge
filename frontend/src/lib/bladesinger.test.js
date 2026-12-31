import {activateSpell} from "./characterLivingCards";
import {attackRemaining,recordClassAttack} from "./combatActions";
import {classContext} from "./classFeatures";
import {startBladesong,bladesongBonus,bladesongSpeed,bladesingerWeaponOptions,chooseBladesingerWeapon,songOfVictory,songDefenseSlots,bladesongActive} from "./bladesinger";
import {classFeatures,featurePool,classRoundPatch,classIncapacityPatch} from "./classFeatures";
import {combatArmorClass} from "./warMagic";
import {resolveCheck,checkRollMode} from "./checkRules";
import {resolveDamageEvent} from "./advancedClassRules";
import {restGame} from "./characterPlay";
import {armorProficiencies} from "./abilityAdvance";
import {equipCard} from "./characterEquipment";
const a={classe:"Mago",sottoclasse:"Canto della Lama",livello:14,regolamento:"2014",for:10,des:14,cos:14,int:18,sag:10,car:10,classe_armatura:13,punti_ferita:50,pf_attuali:50,slot_incantesimi:[{livello:3,totale:2,usati:0,recupero:"lungo"}]};
const play=(x=a)=>({...x,...startBladesong(x,{armor:"none",shield:false})});
const f=x=>classFeatures(x).find(r=>r.id==="bladesong");
test("Tasha Bladesong uses total proficiency, lasts 10 rounds, adds minimum Int CA and concentration, improves Acrobatics",()=>{
 const b=play();expect(featurePool(b,f(b)).available).toBe(4);expect(combatArmorClass(b)).toBe(17);
 expect(bladesongSpeed(b)).toBe(3);expect(checkRollMode(b,{kind:"skill",skill:"Acrobazia"}).mode).toBe("advantage");
 expect(resolveCheck(b,{kind:"save",ability:"cos",concentration:true,roll:12}).total).toBe(18);
 expect(resolveCheck(b,{kind:"save",ability:"cos",roll:12}).total).toBe(14);
 expect(resolveCheck(b,{kind:"skill",skill:"Intrattenere",roll:12}).total).toBe(17);
 expect(armorProficiencies(b).light).toBe(true);
 let t=b;for(let i=0;i<10;i++)t={...t,...classRoundPatch(t)};
 expect(bladesongActive(t)).toBe(false);
 expect(bladesongActive({...b,...classIncapacityPatch(b,"stordito")})).toBe(false);
 const low=play({...a,int:8});expect(bladesongBonus(low)).toBe(1);
});
test("rejects armor, shield, wrong subclass and duplicate activation; short rest does not restore use",()=>{
 expect(()=>startBladesong(a,{armor:"medium",shield:false})).toThrow();
 expect(()=>startBladesong(a,{armor:"none",shield:true})).toThrow();
 expect(()=>play({...a,sottoclasse:"Scuola di Invocazione"})).toThrow();
 const b=play();expect(()=>play(b)).toThrow();
 const short={...b,...restGame(b,"breve")};expect(featurePool(short,f(short)).available).toBe(4);expect(bladesongActive(short)).toBe(false);
 const long={...b,...restGame(b,"lungo")};expect(featurePool(long,f(long)).available).toBe(5);
 const shield={id:"shield1",type:"armor",name:"Scudo"};
 const equip={...b,...equipCard(b,"off",shield,{addToInventory:true})};expect(bladesongActive(equip)).toBe(false);
});
test("Song of Defense pays only the selected real slot and reaction, before HP or concentration",()=>{
 const b=play();expect(songDefenseSlots(b)).toHaveLength(1);
 const r=resolveDamageEvent(b,{amount:19,kind:"other",reaction:"song-defense",songSlot:"0"});
 expect(r.damage).toBe(4);expect(r.patch.pf_attuali).toBe("46");expect(r.patch.slot_incantesimi[0].usati).toBe(1);
 expect(r.patch.turno_gioco.reaction).toBe(true);
 expect(()=>resolveDamageEvent(b,{amount:19,kind:"other",reaction:"song-defense",songSlot:"1"})).toThrow();
 expect(songOfVictory(b,{category:"guerra_mischia"},{mode:"melee",grip:"one"})).toBe(4);
 expect(songOfVictory(b,{twoHanded:true},{mode:"melee",grip:"two"})).toBe(0);
 expect(songOfVictory(b,null,{mode:"melee",grip:"one"})).toBe(0);
});
test("training uses one verified one-handed melee weapon, no duplicate",()=>{
 const catalog={edition:"2014",weapons:[{id:"s",name:"Stocco",category:"guerra_mischia",source:{edition:"2014"}},{id:"x",name:"Spadone",category:"guerra_mischia",twoHanded:true,source:{edition:"2014"}},{id:"r",name:"Arco",category:"guerra_distanza",source:{edition:"2014"}}]};
 expect(bladesingerWeaponOptions(a,catalog).map(r=>r.id)).toEqual(["s"]);
 const b={...a,...chooseBladesingerWeapon(a,"s",catalog)};expect(b.competenze_armi).toEqual(["Stocco"]);expect(()=>chooseBladesingerWeapon(b,"s",catalog)).toThrow();
});

test("Extra Attack cantrip replacement shares the same real action and does not spend a slot",()=>{
 const source={edition:"2014"},spell={id:"firebolt",type:"spell",name:"Dardo di Fuoco",attributes:{livello:0,tempo_lancio:"1 azione",durata:"Istantanea",concentrazione:"No"}};
 const catalog={edition:"2014",classes:[{name:"Mago",source,progression:[{level:1,label:"Incantesimi"}]}],subclasses:[{name:"Canto della Lama",parent:"Mago",source,progression:[{level:6,label:"Attacco Extra"}]}],baseSpells:[spell],baseSpellAccess:[{name:spell.name,spellLevel:0,classes:["wizard"]}],weapons:[{id:"s",name:"Stocco",category:"guerra_mischia",finesse:true,source,damageDice:"1d8",damageType:"perforante"}]};
 const b={...a,equipaggiamento:["Stocco"],trucchetti:[spell.name]};
 const options={id:"cast",catalog,bladesingerCantrip:true};
 const p=activateSpell(b,spell,options);expect(p.slot_incantesimi).toBeUndefined();expect(p.turno_gioco).toMatchObject({action:true,attackAction:true,attackActions:1,attacks:[{bladesongCantrip:true}]});
 const c={...b,...p};expect(attackRemaining(c,classContext(c),catalog)).toBe(1);
 expect(()=>activateSpell(c,spell,options)).toThrow(/solo attacco/);
 const hit={weaponId:"s",mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false};
 const d={...c,...recordClassAttack(c,classContext(c),catalog,hit)};expect(attackRemaining(d,classContext(d),catalog)).toBe(0);
 const e={...b,...recordClassAttack(b,classContext(b),catalog,hit)};
 expect(activateSpell(e,spell,options).turno_gioco.attacks).toHaveLength(2);
 expect(()=>activateSpell({...b,livello:5},spell,options)).toThrow();
 expect(()=>activateSpell(b,{...spell,attributes:{...spell.attributes,livello:1}},options)).toThrow();
});
