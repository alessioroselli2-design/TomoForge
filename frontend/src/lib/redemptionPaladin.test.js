import {redemptionState,redemptionChannel,emissaryOfPeace,rebukeViolent,guardianAura,guardianTransfer,protectiveSpirit,redemptionBetrayal,elapseRedemption} from "./redemptionPaladin";
import {resolveCheck,passiveSkillCheck} from "./checkRules";
import {classContext} from "./classFeatures";
import {resolveDamageEvent,canResolveDamage} from "./advancedClassRules";
import {recordClassAttack} from "./combatActions";
import {nextRound,activateSpell,spellCastBlock} from "./characterLivingCards";
import {restGame} from "./characterPlay";
const a={classe:"Paladino",sottoclasse:"Giuramento di Redenzione",livello:20,regolamento:"2014",for:18,des:12,cos:14,int:12,sag:12,car:18,punti_ferita:100,pf_attuali:50,equipaggiamento:["Spada"],slot_incantesimi:[{livello:1,totale:4,usati:0}],incantesimi:["Benedizione"]};
const source={edition:"2014"},w={id:"s",name:"Spada",source,category:"guerra_mischia",damageDice:"1d8",damageType:"tagliente"};
const spell={id:"bless",name:"Benedizione",type:"spell",attributes:{livello:1,tempo_lancio:"1 azione",durata:"1 minuto",concentrazione:"Sì"}};
const catalog={edition:"2014",classes:[{name:"Paladino",source,progression:[{level:5,label:"Attacco Extra"}]}],weapons:[w],baseSpells:[spell],baseSpellAccess:[{name:"Benedizione",spellLevel:1,classes:["paladin"],coreIndexed:true}]};
test("Emissary of Peace shares Channel Divinity; only Persuasion active and passive get +5, expires",()=>{
 const b={...a,...emissaryOfPeace(a)};
 expect(redemptionChannel(b).pool.available).toBe(0);
 expect(b.turno_gioco.bonus).toBe(true);
 const check={kind:"skill",skill:"Persuasione",roll:10};
 expect(resolveCheck(b,check).total-resolveCheck(a,check).total).toBe(5);
 expect(passiveSkillCheck(b,"Persuasione").total-passiveSkillCheck(a,"Persuasione").total).toBe(5);
 expect(resolveCheck(b,{...check,skill:"Inganno"}).total).toBe(resolveCheck(a,{...check,skill:"Inganno"}).total);
 expect(redemptionState({...b,...elapseRedemption(b,100)}).peace).toBe(0);
 expect(()=>emissaryOfPeace(b)).toThrow();
});
test("Rebuke actual other creature hit and wisdom save, shared channel, actual damage excludes attacker",()=>{
 const input={attacker:"Orco",victim:"Alleato",distance:9,hit:true,other:true,damage:19,save:18};
 const p=rebukeViolent(a,input);
 expect(p.turno_gioco.reaction).toBe(true);
 expect(p.redenzione_gioco.lastRebuke).toMatchObject({damage:9,dc:18,success:true});
 expect(p.redenzione_gioco.excluded).toEqual(["Orco"]);
 expect(redemptionChannel({...a,...p}).pool.available).toBe(0);
 expect(rebukeViolent(a,{...input,save:17}).redenzione_gioco.lastRebuke.damage).toBe(19);
 expect(()=>rebukeViolent(a,{...input,distance:10})).toThrow();
 expect(()=>rebukeViolent(a,{...input,other:false})).toThrow();
});
test("Guardian reaction consumes full transferred damage even with resistance, range based on paladin level",()=>{
 const b={...a,livello:7,resistenze:["Fuoco"],pf_temporanei:"5"};
 expect(guardianAura(b).distance).toBe(3);
 expect(guardianAura({...a,livello:18}).distance).toBe(9);
 const input={target:"Alleato",distance:3,damage:20,other:true,received:true};
 const p=guardianTransfer(b,input);expect(p.pf_attuali).toBe("35");expect(p.pf_temporanei).toBe("0");
 expect(p.turno_gioco.reaction).toBe(true);
 expect(()=>guardianTransfer({...b,...p},input)).toThrow();
 expect(()=>guardianTransfer(b,{...input,distance:4})).toThrow();
});
test("Protective Spirit genuine end turn, combat, under half maximum and one per round",()=>{
 const initial={...a,livello:15,pf_attuali:40},b={...initial,...resolveCheck(initial,{kind:"initiative",roll:10}).patch};
 expect(()=>nextRound(b)).toThrow(/Spirito Protettivo/);
 const p=protectiveSpirit(b,{die:4,endTurn:true});expect(p.pf_attuali).toBe("51");
 expect(()=>protectiveSpirit({...b,...p},{die:4,endTurn:true})).toThrow();
 expect(nextRound({...b,...p}).turno_gioco.round).toBe(2);
 expect(()=>protectiveSpirit({...b,pf_attuali:50},{die:4,endTurn:true})).toThrow();
 expect(()=>protectiveSpirit({...b,privilegi_classe_gioco:undefined},{die:4,endTurn:true})).toThrow();
});
test("Capstone creature-specific resistance and reflection; no reflection from non-attack or environment",()=>{
 expect(canResolveDamage(a)).toBe(true);
 const event={amount:19,kind:"melee-hit",type:"Fuoco",redemptionCreature:true,redemptionSource:"Orco"};
 const out=resolveDamageEvent(a,event,[],null,catalog);
 expect(out.damage).toBe(9);expect(out.patch.pf_attuali).toBe("41");expect(out.patch.redenzione_gioco.lastReflection).toMatchObject({target:"Orco",damage:4});
 const spell=resolveDamageEvent(a,{...event,kind:"other"},[],null,catalog);expect(spell.damage).toBe(9);expect(spell.patch).not.toHaveProperty("redenzione_gioco");
 expect(resolveDamageEvent(a,{...event,kind:"fall",redemptionCreature:false,redemptionSource:""},[],null,catalog).damage).toBe(19);
 expect(()=>resolveDamageEvent(a,{...event,redemptionSource:""},[],null,catalog)).toThrow();
 const b={...a,...redemptionBetrayal(a,{targets:["orco"],kind:"attack"})};
 expect(resolveDamageEvent(b,event,[],null,catalog).damage).toBe(19);
 expect(resolveDamageEvent(b,{...event,redemptionSource:"Goblin"},[],null,catalog).damage).toBe(9);
 expect(redemptionState({...b,...restGame(b,"breve")}).excluded).toEqual(["orco"]);
 expect(redemptionState({...b,...restGame(b,"lungo")}).excluded).toEqual([]);
});
test("Actual weapon attack even on miss, and actual spell targeted creature; not an object or self cast",()=>{
 const attack={weaponId:"s",mode:"melee",roll:"normal",outcome:"miss",target:"other",nearbyEnemy:false,targetCreature:true,redemptionTarget:"Orco"};
 expect(recordClassAttack(a,classContext(a),catalog,attack).redenzione_gioco.excluded).toEqual(["Orco"]);
 expect(()=>recordClassAttack(a,classContext(a),catalog,{...attack,redemptionTarget:""})).toThrow();
 expect(recordClassAttack(a,classContext(a),catalog,{...attack,targetCreature:false,hostileTarget:false,redemptionTarget:""})).not.toHaveProperty("redenzione_gioco");
 expect(spellCastBlock(a,spell,{catalog})).toMatch(/altre creature/);
 expect(activateSpell(a,spell,{catalog,id:"x",redemptionTargets:["Orco","Alleato"]}).redenzione_gioco.excluded).toEqual(["Orco","Alleato"]);
 expect(activateSpell(a,spell,{catalog,id:"x",redemptionTargets:[] })).not.toHaveProperty("redenzione_gioco");
});
test('Rebuke the Violent uses equipped CHA DC and preserves base CHA',()=>{
 const dynamic={status:'ready',hasActive:true,scores:{car:22}},p=rebukeViolent(a,{attacker:'Orco',victim:'Compagno',distance:9,hit:true,other:true,damage:14,save:19},[],dynamic);
 expect(p.redenzione_gioco.lastRebuke).toMatchObject({dc:20,save:19,success:false,damage:14});expect(a.car).toBe(18);
});
