import {oathState,oathPool,vowEnmity,vowAdvantage,endVow,abjureEnemy,relentlessAvenger, avengingAngel,angelFear,sacredWeapon,sacredWeaponBonus,turnOath,holyNimbus,nimbusDamage,ancientsAura,oathAuraProtection,natureWrath,natureWrathSave,elderChampion,holyNimbusSaveAdvantage} from "./paladinOathRules";
import {classContext} from "./classFeatures";
import {recordClassAttack} from "./combatActions";
import {nextRound,activateSpell,spellCastBlock,addCondition} from "./characterLivingCards";
import {resolveDamageEvent} from "./advancedClassRules";
const a={classe:"Paladino",sottoclasse:"Giuramento di Vendetta",livello:20,regolamento:"2014",for:18,des:12,cos:14,int:12,sag:12,car:18,punti_ferita:100,pf_attuali:50,equipaggiamento:["Spada"],slot_incantesimi:[{livello:1,totale:4,usati:0}],incantesimi:["Benedizione"]};
const source={edition:"2014"},w={id:"s",name:"Spada",source,category:"guerra_mischia",damageDice:"1d8",damageType:"tagliente"};
const spell={id:"bless",name:"Benedizione",type:"spell",attributes:{livello:1,tempo_lancio:"1 azione",durata:"1 minuto",concentrazione:"Sì"}};
const catalog={edition:"2014",classes:[{name:"Paladino",source,progression:[{level:5,label:"Attacco Extra"}]}],weapons:[w],baseSpells:[spell],baseSpellAccess:[{name:"Benedizione",spellLevel:1,classes:["paladin"],coreIndexed:true}]};
test("Vengeance Vow actual channel, target and advantage; soul reaction on actual marked attacker",()=>{
 const b={...a,...vowEnmity(a,{target:"A",distance:3,visible:true})};expect(oathPool(b).pool.available).toBe(0);
 expect(vowAdvantage(b,"A")).toBe(true);expect(vowAdvantage(b,"B")).toBe(false);
 const c={...b,...recordClassAttack(b,classContext(b),catalog,{weaponId:"s",mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false,oathTarget:"A"})};
 expect(c.turno_gioco.attacks[0].roll).toBe("advantage");
 const d={...c,...recordClassAttack(c,classContext(c),catalog,{weaponId:"s",mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false,oathTarget:"A",oathDistance:1.5,oathAttacked:true,channel:"reaction",reactionOutside:true,reactionTrigger:"soul-vengeance"})};
 expect(d.turno_gioco.reaction).toBe(true);expect(vowAdvantage({...d,...endVow(d,{target:"A",zeroHP:true})},"A")).toBe(false);
});
test("Abjure enemy disadvantage, frightened/halved speed based on actual save",()=>{
 const b={...a,...abjureEnemy(a,{target:"A",distance:18,visible:true,kind:"fiend",immune:false,first:18,second:12})};
 expect(oathState(b).abjure[0]).toMatchObject({frightened:true,speed:"zero"});
 expect(abjureEnemy(a,{target:"A",distance:3,visible:true,kind:"other",immune:false,first:19}).giuramento_gioco.abjure[0].speed).toBe("half");
});
test("Devotion weapon actual selected ID, magic attack and channel; Holy Nimbus actual target event",()=>{
 const d={...a,sottoclasse:"Giuramento di Dedizione"};
 const b={...d,...sacredWeapon(d,{weaponId:"s",holding:true},catalog)};
 expect(sacredWeaponBonus(b,w)).toBe(4);
 const c={...b,...nextRound(b)},hit=recordClassAttack(c,classContext(c),catalog,{weaponId:"s",mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false});
 expect(hit.turno_gioco.attacks[0]).toMatchObject({magicalAttack:true,attackTotalModifier:14});
 expect(turnOath(d,"devotion",{targets:[{name:"A",distance:9,kind:"undead",hearsOrSees:true,save:10}]}).giuramento_gioco.turned).toHaveLength(1);
 const n={...d,...holyNimbus(d)};expect(holyNimbusSaveAdvantage(n,"fiend")).toBe(true);
 expect(nimbusDamage(n,{target:"A",distance:9,hostile:true,startsTurn:true,turnNumber:1}).giuramento_gioco.lastNimbus.damage).toBe(10);
 expect(()=>addCondition(d,{id:"fear",name:"Spaventato",conditionSourceType:"fiend",mode:"manual",note:"",duration_label:""})).toThrow(/immune/);
});
test("Ancients aura resistance real spell damage and actual restraint saves; elder transformation regenerates and changes paladin spell time",()=>{
 const d={...a,sottoclasse:"Giuramento degli Antichi"};expect(ancientsAura(d).distance).toBe(9);
 expect(oathAuraProtection(d,{target:"Ally",distance:9,spellDamage:true,damage:9}).damage).toBe(4);
 expect(resolveDamageEvent(d,{amount:10,kind:"other",type:"Fuoco",spellDamage:true},[],null,catalog).damage).toBe(5);
 const r={...d,...natureWrath(d,{target:"A",distance:3,visible:true,ability:"for",save:12})};expect(oathState(r).wrath.target).toBe("A");
 expect(natureWrathSave(r,{target:"A",ability:"des",save:20,endTurn:true}).giuramento_gioco.wrath).toBeNull();
 const b={...d,...elderChampion(d)},c={...b,...nextRound(b)};
 expect(c.pf_attuali).toBe("60");expect(spellCastBlock(c,spell,{catalog,slot:"0"})).toBe("");
 expect(activateSpell(c,spell,{catalog,slot:"0",id:"bless"}).turno_gioco.bonus).toBe(true);
});
test("Angel transformation actual aura save and Relentless Avenger movement after opportunity hit",()=>{
 const b={...a,...avengingAngel(a)};expect(oathState(b).angel.rounds).toBe(600);
 expect(angelFear(b,{target:"A",distance:9,trigger:"start",hostile:true,save:12}).giuramento_gioco.angel.fear[0].target).toBe("A");
 const c={...a,...recordClassAttack(a,classContext(a),catalog,{weaponId:"s",mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false,channel:"reaction",reactionOutside:true,reactionTrigger:"leave"})};
 expect(relentlessAvenger(c,{index:0,speed:9,movement:4.5}).giuramento_gioco.lastRelentless.movement).toBe(4.5);
 expect(()=>relentlessAvenger(c,{index:0,speed:9,movement:5})).toThrow();
});

test("Avenging Angel triggers only once per enemy per battle, not at every round or entry",()=>{
 const b={...a,...avengingAngel(a)},first=angelFear(b,{target:"Orco",distance:9,trigger:"enter",hostile:true,save:20});
 const c={...b,...first},d={...c,...nextRound(c)};
 expect(()=>angelFear(d,{target:"Orco",distance:9,trigger:"start",hostile:true,save:10})).toThrow();
 expect(angelFear(d,{target:"Goblin",distance:9,trigger:"start",hostile:true,immune:true}).giuramento_gioco.lastAngelFear).toMatchObject({immune:true,success:true});
});
