import {spellDamagePlan,resolveSpellDamage} from "./spellDamageRules";
const actor={livello:11,car:16},spell=(level,profile)=>({name:"Prova",attributes:{livello:level,danno_dadi_verificati:profile}}),attack=(count,sides,up=0,per)=>({count,sides,up,mode:"attack",saveSuccess:null,fixed:0,...(per?{per}:{})}),save=(count,sides,up=0,saveSuccess="half",fixed=0)=>({count,sides,up,mode:"save",saveSuccess,fixed});
test("Cantrips scale on total level, critical doubles dice and misses do not deal damage",()=>{
 const c=spell(0,attack(1,10));
 expect(spellDamagePlan(actor,c,0,{damageOutcome:"hit"}).count).toBe(3);
 expect(spellDamagePlan(actor,c,0,{damageOutcome:"critical"}).count).toBe(6);
 expect(resolveSpellDamage(actor,c,0,{damageOutcome:"miss"}).total).toBe(0);
 expect(resolveSpellDamage(actor,c,0,{damageOutcome:"hit",damageRolls:[10,8,7]}).total).toBe(25);
 expect(spellDamagePlan(actor,spell(0,attack(1,10,0,"beam")),0).perCount).toBe(3);
 expect(spellDamagePlan(actor,spell(2,attack(2,6,0,"ray")),4)).toMatchObject({baseCount:2,perCount:5});
});
test("Saving throw damage applies actual upcast dice and floors half, preserving fixed damage",()=>{
 const c=spell(3,save(8,6,1)),rolls=Array(9).fill(5);
 expect(resolveSpellDamage(actor,c,4,{damageOutcome:"success",damageRolls:rolls}).total).toBe(22);
 expect(resolveSpellDamage(actor,c,4,{damageOutcome:"failure",damageRolls:rolls}).total).toBe(45);
 const dis=spell(6,save(10,6,3,"none",40));
 expect(resolveSpellDamage(actor,dis,6,{damageOutcome:"success"}).total).toBe(0);
 expect(resolveSpellDamage(actor,dis,6,{damageOutcome:"failure",damageRolls:Array(10).fill(6)}).total).toBe(100);
});
test("Empowered Spell replaces at most Charisma modifier dice, forces new results even when worse",()=>{
 const c=spell(1,attack(4,6,1)),input={damageOutcome:"hit",damageRolls:[6,5,4,3],metamagic:"empowered"};
 expect(resolveSpellDamage(actor,c,1,{...input,damageRerolls:{0:1,2:6}})).toMatchObject({total:15,rerolled:2,final:[1,5,6,3]});
 expect(()=>resolveSpellDamage(actor,c,1,{...input,damageRerolls:{0:2,1:2,2:2,3:2}})).toThrow();
 expect(()=>resolveSpellDamage(actor,c,1,{...input,damageRerolls:{0:7}})).toThrow();
 expect(()=>resolveSpellDamage(actor,c,1,{...input,metamagic:"",damageRerolls:{0:1}})).toThrow();
 expect(()=>resolveSpellDamage(actor,c,1,input)).toThrow();
 expect(()=>resolveSpellDamage(actor,c,1,{...input,damageRolls:[6,5],damageRerolls:{0:1}})).toThrow();
});

test("Elemental Adept raises final rolled ones on chosen single-type spell and bypasses resistance, not immunity",()=>{
 const a={classe:"Mago",livello:5,regolamento:"2014",talenti:[{nome:"Adepto Elementale",elemento:"fuoco"}]};
 const card={name:"Dardo di Fuoco",attributes:{livello:0,tipi_danno:["fuoco"],danno_dadi_verificati:{count:1,sides:10,up:0,fixed:0,mode:"attack"}}};
 const input={damageOutcome:"hit",damageRolls:{0:1,1:3}};
 expect(resolveSpellDamage(a,card,0,{...input,elementalTargetDefense:"resistant"})).toMatchObject({total:5,onesAdjusted:1,resistanceIgnored:true,final:[1,3],adjusted:[2,3]});
 expect(resolveSpellDamage(a,card,0,{...input,elementalTargetDefense:"immune"}).total).toBe(0);
 expect(resolveSpellDamage(a,card,0,{...input,elementalTargetDefense:"vulnerable"}).total).toBe(10);
 expect(resolveSpellDamage(a,{...card,attributes:{...card.attributes,tipi_danno:["freddo"]}},0,input).total).toBe(4);
 expect(resolveSpellDamage(a,{...card,attributes:{...card.attributes,tipi_danno:["fuoco","freddo"]}},0,input).total).toBe(4);
});

test("Elemental Adept covers the extra Bombardment die but preserves its actual rolled value",()=>{
 const a={classe:"Stregone",sottoclasse:"Magia Selvaggia",livello:18,regolamento:"2014",car:18,talenti:[{nome:"Adepto Elementale",elemento:"fuoco"}]};
 const c={name:"Dardo di Fuoco",attributes:{livello:0,tempo_lancio:"1 azione",tipi_danno:["fuoco"],danno_dadi_verificati:attack(1,10)}};const input={damageOutcome:"hit",damageRolls:[10,1,2,3],wildBombardment:{extra:1}};
 expect(resolveSpellDamage(a,c,0,input)).toMatchObject({total:19,onesAdjusted:2,additionalAdeptDice:{bombardment:1},wildBombardment:{extra:2,state:{extra:1}}});
 expect(resolveSpellDamage({...a,talenti:[]},c,0,input)).toMatchObject({total:17,wildBombardment:{extra:1}});
});
test("a named stunned target automatically fails a verified Strength or Dexterity spell save, except actual Legendary Resistance",()=>{
 const turn={version:1,round:2,action:false,bonus:false,reaction:false,bonusSpell:false,otherSpell:false,slotSpell:false,monkStuns:[{target:"Orco uno",expiresRound:2}]};
 const a={...actor,regolamento:"2014",turno_gioco:turn};
 const c={...spell(1,save(2,6)),attributes:{...spell(1,save(2,6)).attributes,tiro_salvezza:"Destrezza",tempo_lancio:"1 azione",durata:"Istantanea"}};
 const catalog={edition:"2014",baseSpells:[c]},opts={catalog,damageOutcome:"success",damageRolls:[4,5],monkStunnedSave:{target:"Orco uno",legendaryResistance:false}};
 expect(spellDamagePlan(a,c,1,opts)).toMatchObject({outcome:"failure",stunnedSave:{target:"Orco uno",ability:"Destrezza",legendaryResistance:false}});
 expect(resolveSpellDamage(a,c,1,opts)).toMatchObject({total:9,outcome:"failure",monkStunnedSave:{target:"Orco uno",outcome:"failure"}});
 expect(resolveSpellDamage(a,c,1,{...opts,monkStunnedSave:{target:"Orco uno",legendaryResistance:true}})).toMatchObject({total:4,outcome:"success",monkStunnedSave:{legendaryResistance:true}});
 expect(resolveSpellDamage(a,c,1,{...opts,monkStunnedSave:null})).toMatchObject({total:4,outcome:"success"});
 expect(()=>resolveSpellDamage(a,c,1,{...opts,monkStunnedSave:{target:"Goblin",legendaryResistance:false}})).toThrow(/ancora stordita/);
 expect(()=>resolveSpellDamage(a,c,1,{...opts,catalog:{edition:"2014",baseSpells:[]}})).toThrow(/verificato/);
 expect(()=>resolveSpellDamage(a,c,1,{...opts,houndSave:{target:"Orco uno"}})).toThrow(/automaticamente/);
 const expired={...a,turno_gioco:{...turn,round:3,monkStuns:[]}};expect(()=>resolveSpellDamage(expired,c,1,opts)).toThrow(/ancora stordita/);
 const con={...c,attributes:{...c.attributes,tiro_salvezza:"Costituzione"}};expect(()=>resolveSpellDamage(a,con,1,{...opts,catalog:{edition:"2014",baseSpells:[con]}})).toThrow(/Forza o Destrezza/);
 const mixed={...c,attributes:{...c.attributes,tiro_salvezza:"Forza o Destrezza"}};expect(()=>resolveSpellDamage(a,mixed,1,{...opts,catalog:{edition:"2014",baseSpells:[mixed]}})).toThrow(/Forza o Destrezza/);
 const strength={...c,attributes:{...c.attributes,tiro_salvezza:"Forza"}};expect(resolveSpellDamage(a,strength,1,{...opts,catalog:{edition:"2014",baseSpells:[strength]}}).monkStunnedSave.ability).toBe("Forza");
});

test("a named sculpted creature cannot also be assigned the same spell's auto-failed stunned save",()=>{
 const a={...actor,regolamento:"2014",turno_gioco:{version:1,round:1,action:false,bonus:false,reaction:false,bonusSpell:false,otherSpell:false,slotSpell:false,monkStuns:[{target:"Orco",expiresRound:2}]}};
 const c=spell(1,save(2,6));c.attributes={...c.attributes,tiro_salvezza:"forza",tempo_lancio:"1 azione",durata:"Istantanea"};
 const opts={catalog:{edition:"2014",baseSpells:[c]},monkStunnedSave:{target:"Orco",legendaryResistance:false},damageRolls:[4,5]};
 expect(()=>resolveSpellDamage(a,c,1,{...opts,sculptTargets:"Lia; ORCO"})).toThrow(/Plasmare/);
 expect(resolveSpellDamage(a,c,1,{...opts,sculptTargets:"Lia"}).total).toBe(9);
});

test("Empowered uses the actual equipped Charisma cap instead of the saved base",()=>{
 const c=spell(3,save(8,6,1)),v={damageOutcome:"failure",damageRolls:Array(8).fill(2),metamagic:"empowered",damageRerolls:{0:3,1:3,2:3,3:3}};
 expect(()=>resolveSpellDamage(actor,c,3,v)).toThrow(/Potenziato/);
 const result=resolveSpellDamage(actor,c,3,{...v,dynamic:{status:"ready",hasActive:true,scores:{car:20}}});
 expect(result.rerolled).toBe(4);expect(result.total).toBe(20);expect(actor.car).toBe(16);
 expect(()=>resolveSpellDamage(actor,c,3,{...v,dynamic:{status:"loading",hasActive:true}})).toThrow(/Potenziato/);
});
