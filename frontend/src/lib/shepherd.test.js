import {startTotem,activeTotem,updateTotemDistance,moveTotem,hawkReaction,applyUnicornCast,totemInfo} from "./shepherd";
import {checkRollMode} from "./checkRules";
import {classContext,classIncapacityPatch} from "./classFeatures";
import {nextRound,activateSpell} from "./characterLivingCards";
import {recordClassAttack} from "./combatActions";
import {restGame} from "./characterPlay";
const a={classe:"Druido",sottoclasse:"Circolo del Pastore",livello:6,regolamento:"2014",for:10,des:14,cos:14,int:10,sag:16,car:10,classe_armatura:13,punti_ferita:40,pf_attuali:20,equipaggiamento:["Pugnale"],incantesimi:["Cura Ferite"],slot_incantesimi:[{livello:1,totale:4,usati:0,recupero:"lungo"}]};
const source={edition:"2014"},heal={id:"cura",type:"spell",name:"Cura Ferite",attributes:{livello:1,tempo_lancio:"1 azione",durata:"Istantanea",concentrazione:"No"}};
const catalog={edition:"2014",classes:[{name:"Druido",source,progression:[]}],baseSpells:[heal],baseSpellAccess:[{name:"Cura Ferite",spellLevel:1,classes:["druid"]}],weapons:[{name:"Pugnale",id:"p",source,category:"semplice_mischia",finesse:true,damageDice:"1d4",damageType:"perforante"}]};
test("Bear grants real chosen recipients temporary HP, actual Strength advantage only within aura, expires or ends on incapacity",()=>{
 const b={...a,...startTotem(a,{kind:"bear",placement:6,selfBear:true,recipients:[{name:"A",distance:8,self:false}]})};
 expect(b.pf_temporanei).toBe("11");expect(b.turno_gioco.bonus).toBe(true);expect(totemInfo(b).pool.available).toBe(0);
 expect(checkRollMode(b,{kind:"save",ability:"for"}).mode).toBe("advantage");
 const c={...b,...updateTotemDistance(b,10)};expect(checkRollMode(c,{kind:"ability",ability:"for"}).mode).toBe("normal");
 let d=b;for(let i=0;i<10;i++)d={...d,...nextRound(d)};expect(activeTotem(d)).toBeNull();
 expect(activeTotem({...b,...classIncapacityPatch(b,"stordito")})).toBeNull();
 expect(totemInfo({...b,...restGame(b,"breve")}).pool.available).toBe(1);
});
test("Hawk aura and actual reaction grant advantage on self weapon attack without duplicate reaction",()=>{
 const b={...a,...startTotem(a,{kind:"hawk",placement:6})};
 expect(checkRollMode(b,{kind:"skill",skill:"Percezione"}).mode).toBe("advantage");
 const p=recordClassAttack(b,classContext(b),catalog,{weaponId:"p",mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false,hawkTarget:"Goblin",hawkDistance:8});
 expect(p.turno_gioco).toMatchObject({bonus:true,action:true,reaction:true,attacks:[{roll:"advantage",hawkTarget:"Goblin"}]});
 expect(()=>hawkReaction({...b,...p},{attacker:"A",target:"B",targetDistance:8})).toThrow();
 expect(()=>hawkReaction(b,{attacker:"A",target:"B",targetDistance:10})).toThrow();
});
test("Unicorn triggers only after actual slotted healing spell and grants once to each selected creature in aura",()=>{
 const b={...a,...startTotem(a,{kind:"unicorn",placement:6})};
 const p=activateSpell(b,heal,{id:"heal",catalog,slot:"0",healTarget:"self",healRoll:4,healClass:"druid"});
 const c={...b,...p};expect(c.pastore_gioco.unicorn[0]).toMatchObject({id:"heal",used:false});
 expect(p.pf_attuali).toBe("27");
 const q=applyUnicornCast(c,"heal",[{name:"",self:true,distance:6},{name:"A",self:false,distance:9}]);
 expect(q.pf_attuali).toBe("33");expect(q.pastore_gioco.unicorn[0].recipients).toEqual([{name:"Te stesso",amount:6},{name:"A",amount:6}]);
 expect(()=>applyUnicornCast({...c,...q},"heal",[])).toThrow();
 expect(checkRollMode(b,{kind:"skill",skill:"Percezione",detectCreature:true}).mode).toBe("advantage");
 expect(checkRollMode(b,{kind:"skill",skill:"Percezione"}).mode).toBe("normal");
});
