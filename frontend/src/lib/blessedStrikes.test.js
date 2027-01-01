import {blessedStrikesChoose,blessedStrikeCandidates,applyBlessedStrike,blessedCantripEvent} from "./blessedStrikes";
import {clericStrikeCandidates,clericPotentCantrip} from "./clericDomainRules";
import {recordClassAttack} from "./combatActions";
import {classContext} from "./classFeatures";
import {activateSpell,nextRound} from "./characterLivingCards";
const a={classe:"Chierico",sottoclasse:"Dominio della Vita",livello:14,regolamento:"2014",for:16,des:12,cos:14,int:12,sag:18,car:10,punti_ferita:80,pf_attuali:50,equipaggiamento:["Mazza"]};
const source={edition:"2014"},w={id:"m",name:"Mazza",source,category:"semplice_mischia",damageDice:"1d6",damageType:"contundente"};
const card={id:"f",type:"spell",name:"Fiamma Sacra",attributes:{livello:0,tempo_lancio:"1 azione",durata:"Istantanea",concentrazione:"No",danno_dadi_verificati:{count:1,sides:8,up:0,fixed:0,mode:"save",saveSuccess:"none"}}};
const catalog={edition:"2014",classes:[{name:"Chierico",source,progression:[{level:1,label:"Incantesimi"}]}],weapons:[w],baseSpells:[card],baseSpellAccess:[{name:card.name,spellLevel:0,classes:["cleric"],coreIndexed:true}]};
const attack=(a,over={})=>({...a,...recordClassAttack(a,classContext(a),catalog,{weaponId:"m",mode:"melee",roll:"normal",outcome:"hit",target:"other",targetCreature:true,nearbyEnemy:false,...over})});
const enable=a=>({...a,...blessedStrikesChoose(a)});
test("optional replacement disables divine strike; one radiant rider only after actual creature damage",()=>{
 expect(()=>blessedStrikesChoose({...a,livello:7})).toThrow();expect(()=>blessedStrikesChoose({...a,regolamento:"2024"})).toThrow();
 let b=attack(enable(a));expect(clericStrikeCandidates(b)).toHaveLength(0);expect(blessedStrikeCandidates(b)).toHaveLength(1);
 expect(()=>applyBlessedStrike(b,{key:"weapon:0",target:"Orco",damage:0,roll:4})).toThrow();expect(()=>applyBlessedStrike(b,{key:"weapon:0",target:"Orco",damage:5,roll:9})).toThrow();
 b={...b,...applyBlessedStrike(b,{key:"weapon:0",target:"Orco",damage:5,roll:4})};
 expect(b.turno_gioco.lastBlessedStrike).toMatchObject({damage:4,type:"radioso",triggerDamage:5});expect(blessedStrikeCandidates(b)).toHaveLength(0);
 b={...b,...nextRound(b)};expect(b.turno_gioco.lastBlessedStrike).toBeUndefined();
 expect(blessedStrikeCandidates(attack(enable(a),{outcome:"miss"}))).toHaveLength(0);
 expect(blessedStrikeCandidates(attack(enable(a),{targetCreature:false}))).toHaveLength(0);
});
test("verified actual cantrip replaces potent spellcasting and can share same limit with weapon rider",()=>{
 const b=enable({...a,livello:8,sottoclasse:"Dominio della Luce",incantesimi:[{nome:card.name,classe_incantatrice:"cleric",livello_incantesimo:0,card_id:card.id}]});
 expect(clericPotentCantrip(b,card,0,{catalog})).toBeNull();
 const p=activateSpell(b,card,{catalog,id:"cantrip-1",damageOutcome:"failure",damageRolls:{0:3,1:4}});
 const c={...b,...p};expect(c.turno_gioco.lastSpellDamage.total).toBe(7);expect(blessedStrikeCandidates(c)).toEqual([expect.objectContaining({key:"cantrip:0",damage:7})]);
 expect(applyBlessedStrike(c,{key:"cantrip:0",target:"Orco",damage:7,roll:8}).turno_gioco.lastBlessedStrike.damage).toBe(8);
 const miss={...b,...activateSpell(b,card,{catalog,id:"cantrip-2",damageOutcome:"success"})};expect(blessedStrikeCandidates(miss)).toHaveLength(0);
 expect(blessedCantripEvent(b,card,0,{total:5,outcome:"hit"},null,{id:"unverified"})).toEqual({});
 expect(blessedCantripEvent(b,card,1,{total:5,outcome:"hit"},null,{id:"levelled",catalog})).toEqual({});
});
test("beam event binds rider to one actually damaged named creature",()=>{
 const beam={...card,name:"Deflagrazione Occulta"},beamCatalog={...catalog,baseSpells:[beam]};
 const b=enable(a),patch=blessedCantripEvent(b,beam,0,null,{results:[{name:"Orco",outcome:"hit",force:5,necrotic:0},{name:"Goblin",outcome:"miss",force:0,necrotic:0}]},{catalog:beamCatalog,id:"beams"});
 const c={...b,...patch};expect(blessedStrikeCandidates(c)).toEqual([expect.objectContaining({target:"Orco",damage:5})]);expect(()=>applyBlessedStrike(c,{key:"cantrip:0",target:"Goblin",damage:5,roll:1})).toThrow();
 expect(applyBlessedStrike(c,{key:"cantrip:0",target:"Orco",damage:5,roll:1}).turno_gioco.lastBlessedStrike.damage).toBe(1);
});
