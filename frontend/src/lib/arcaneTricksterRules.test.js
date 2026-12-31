import {arcaneMageHand,activeMageHand,legerdemain,versatileTrickster,magicalAmbush,recordSpellTheft,stolenSpell,elapseTrickster,spellThiefPool} from "./arcaneTricksterRules";
import {knownSpell,activateSpell,nextRound,spellCastBlock} from "./characterLivingCards";
import {spellLearningChoices} from "./spellLearningRules";
import {recordClassAttack} from "./combatActions";
import {classContext,spellClassCandidates} from "./classFeatures";
const a={classe:"Ladro",sottoclasse:"Mistificatore Arcano",livello:17,regolamento:"2014",for:10,des:18,cos:14,int:16,sag:16,car:14,punti_ferita:100,pf_attuali:50,equipaggiamento:["Stocco"],slot_incantesimi:[{livello:1,totale:4,usati:0},{livello:2,totale:3,usati:0},{livello:3,totale:3,usati:0}],incantesimi:["Incantesimo A"]};
const source={edition:"2014"},w={id:"s",name:"Stocco",source,category:"guerra_mischia",finesse:true,damageDice:"1d8",damageType:"perforante"};
const hand={id:"hand",name:"Mano Magica",type:"spell",attributes:{livello:0,tempo_lancio:"1 azione",durata:"1 minuto",concentrazione:"No",scuola:"Evocazione"}};
const cantrip={id:"minor",name:"Illusione Minore",type:"spell",attributes:{livello:0,tempo_lancio:"1 azione",durata:"1 minuto",concentrazione:"No",scuola:"Illusione"}};
const saveSpell={id:"a",name:"Incantesimo A",type:"spell",attributes:{livello:1,tempo_lancio:"1 azione",durata:"Istantanea",concentrazione:"No",scuola:"Ammaliamento",richiede_tiro_salvezza:true,danno_dadi_verificati:{count:2,sides:6,up:1,fixed:0,mode:"save",saveSuccess:"half"}}};
const stolen={id:"bless",name:"Benedizione",type:"spell",attributes:{livello:1,tempo_lancio:"1 azione",durata:"1 minuto",concentrazione:"Sì",scuola:"Ammaliamento"}};
const catalog={edition:"2014",classes:[{name:"Ladro",source,progression:[{level:1,label:"Attacco Furtivo"}]}],weapons:[w],tools:[{id:"thieves",name:"Arnesi da Scasso",key:"arnesi da scasso",source}],baseSpells:[hand,cantrip,saveSpell,stolen],baseSpellAccess:[{name:hand.name,spellLevel:0,classes:["wizard"],coreIndexed:true},{name:cantrip.name,spellLevel:0,classes:["wizard"],coreIndexed:true},{name:saveSpell.name,spellLevel:1,classes:["wizard"],coreIndexed:true},{name:stolen.name,spellLevel:1,classes:["cleric","paladin"],coreIndexed:true}]};
test("Mage Hand automatically known and counted toward cantrip limit, only reviewed card; real cast creates active hand",()=>{
 expect(arcaneMageHand(a,hand,{catalog})).toBe(true);expect(knownSpell(a,hand,{catalog})).toBe(true);expect(knownSpell(a,hand,{})).toBe(false);expect(spellLearningChoices(a,cantrip,0,{catalog})[0]).toMatchObject({used:1,limit:4});
 const b={...a,...activateSpell(a,hand,{catalog,id:"hand-active"})};expect(activeMageHand(b)).toMatchObject({effectId:"hand-active",invisible:true});
 const p=legerdemain(b,{task:"retrieve",object:"Test",distance:9,weight:4,action:"bonus"},[],null,catalog);expect(p.turno_gioco.bonus).toBe(true);expect(p.mistificatore_gioco.lastHand.object).toBe("Test");expect(()=>legerdemain(b,{task:"retrieve",object:"Test",distance:10,weight:4,action:"bonus"},[],null,catalog)).toThrow();expect(()=>legerdemain(a,{task:"retrieve",object:"Test",distance:5,weight:4,action:"bonus"},[],null,catalog)).toThrow();
});
test("Versatile Trickster grants advantage only versus target within 1.5 m of hand, actual bonus action, expires next turn",()=>{
 const b={...a,...activateSpell(a,hand,{catalog,id:"hand-active"})},c={...b,...nextRound(b)},d={...c,...versatileTrickster(c,{target:"Orco",handDistance:9,targetDistance:1.5})};expect(d.turno_gioco.bonus).toBe(true);
 const input={weaponId:"s",mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false,targetCreature:true,tricksterTarget:"Orco"};expect(recordClassAttack(d,classContext(d),catalog,input).turno_gioco.attacks[0].roll).toBe("advantage");expect(recordClassAttack(d,classContext(d),catalog,{...input,tricksterTarget:"B"}).turno_gioco.attacks[0].roll).toBe("normal");expect(()=>recordClassAttack(d,classContext(d),catalog,{...input,tricksterTarget:""})).toThrow();
 const e={...d,...nextRound(d)};expect(recordClassAttack(e,classContext(e),catalog,input).turno_gioco.attacks[0].roll).toBe("normal");
});
test("Magical Ambush resolves real disadvantaged save with class DC, cancels external advantage, actual spell damage",()=>{
 const i={catalog,magicalAmbush:{target:"A",hidden:true,caster:"rogue",first:19,second:12}};expect(magicalAmbush(a,saveSpell,1,i)).toMatchObject({dc:17,total:12,success:false});expect(magicalAmbush(a,saveSpell,1,{...i,magicalAmbush:{...i.magicalAmbush,externalAdvantage:true,second:""}})).toMatchObject({total:19,success:true});
 const p=activateSpell(a,saveSpell,{...i,id:"cast",damageRolls:{0:6,1:5}});expect(p.turno_gioco.lastMagicalAmbush).toMatchObject({total:12,success:false});expect(p.turno_gioco.lastSpellDamage.total).toBe(11);expect(spellCastBlock(a,saveSpell,{...i,magicalAmbush:{...i.magicalAmbush,hidden:false}})).toMatch(/nascosto/);
});
test("Spell Thief genuine reaction save, negates failed spell, temporary casting from non-wizard list using normal slot",()=>{
 const p=recordSpellTheft(a,{card:stolen,caster:"Nemico",targeted:true,actualCastLevel:1,save:12},[],catalog),b={...a,...p};
 expect(spellThiefPool(b).pool.available).toBe(0);expect(p.mistificatore_gioco.lastTheft).toMatchObject({negated:true,stolen:true});expect(stolenSpell(b,stolen,1,{catalog})).toBe(true);expect(knownSpell(b,stolen,{catalog})).toBe(true);expect(spellClassCandidates(b,stolen,1,{catalog}).some(c=>c.id==="rogue")).toBe(true);expect(activateSpell(b,stolen,{catalog,id:"stolen-cast"}).slot_incantesimi[0].usati).toBe(1);expect(stolenSpell({...b,...elapseTrickster(b,4800)},stolen,1,{catalog})).toBe(false);
 const high=recordSpellTheft(a,{card:stolen,caster:"Nemico",targeted:true,actualCastLevel:8,save:12},[],catalog);expect(high.mistificatore_gioco.lastTheft).toMatchObject({negated:true,stolen:false});expect(recordSpellTheft(a,{card:stolen,caster:"Nemico",targeted:true,actualCastLevel:1,save:20},[],catalog).mistificatore_gioco.lastTheft.negated).toBe(false);
});
