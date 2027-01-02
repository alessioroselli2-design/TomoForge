import {multiclassLevelUpPatch} from "./multiclassLevelUp";
import {chooseDivineAffinity,divineInfo,divineWings,divineHealingReroll} from "./sorcererOrigins";
import {knownSpell,resolveSpellHealing} from "./characterLivingCards";
import {chooseDragon,dragonInfo,dragonWings,startDragonPresence,dragonPresenceSave,stormSorceryInfo,shareWindSoul} from "./sorcererOrigins";
import {resolveSpellDamage} from "./spellDamageRules";
import {activateSpell,nextRound,activeEffects} from "./characterLivingCards";
import {restGame} from "./characterPlay";
import {resolveDamageEvent} from "./advancedClassRules";
import {levelUpHitPointGain,buildLevelUpPatch} from "./characterLevelUp";
import {resolveCheck} from "./checkRules";
import {trainingGroups} from "./proficiencyRules";
const a={classe:"Stregone",sottoclasse:"Discendenza Draconica",livello:18,regolamento:"2014",car:18,for:12,des:14,cos:14,punti_ferita:80,pf_attuali:50,competenze_abilita:["Persuasione"],slot_incantesimi:[{livello:1,totale:4,usati:0,recupero:"lungo"}]};
const fire={id:"fire",name:"Dardo di Fuoco",type:"spell",attributes:{livello:0,tempo_lancio:"1 azione",durata:"Istantanea",concentrazione:"No",classi:["Stregone"],tipi_danno:["fuoco"],danno_dadi_verificati:{count:1,sides:10,up:0,fixed:0,mode:"attack"}}};
const thunder={id:"thunder",name:"Onda Tonante",type:"spell",attributes:{livello:1,tempo_lancio:"1 azione",durata:"Istantanea",concentrazione:"No",classi:["Stregone"],tipi_danno:["tuono"],danno_dadi_verificati:{count:2,sides:8,up:1,fixed:0,mode:"save",saveSuccess:"half"}}};
const catalog={edition:"2014",baseSpells:[fire,thunder],baseSpellAccess:[{name:fire.name,spellLevel:0,classes:["sorcerer"]},{name:thunder.name,spellLevel:1,classes:["sorcerer"]}]};
const merge=(a,p)=>({...a,...p}),round=a=>merge(a,nextRound(a));
test("Draconic ancestry stable, actual damage CHA once, resistance funded at cast and actual saving/damage",()=>{
 let b=merge({...a,incantesimi:[fire.name]},chooseDragon(a,"rosso"));
 expect(dragonInfo(b)).toMatchObject({element:"fuoco",points:18});
 expect(()=>chooseDragon(b,"blu")).toThrow();
 expect(resolveSpellDamage(b,fire,0,{catalog,damageOutcome:"hit",damageRolls:[5,5,5,5]}).total).toBe(24);
 expect(resolveSpellDamage(b,fire,0,{catalog,damageOutcome:"hit",damageRolls:[5,5,5,5],dragonAffinityDecline:true}).total).toBe(20);
 b=merge(b,activateSpell(b,fire,{catalog,id:"fire",dragonResistance:true,damageOutcome:"hit",damageRolls:[5,5,5,5]}));
 expect(dragonInfo(b).points).toBe(17);expect(dragonInfo(b).state.resistance).toBe(600);expect(resolveDamageEvent(b,{amount:11,kind:"other",type:"Fuoco"}).damage).toBe(5);
 expect(trainingGroups(b).find(r=>r.label==="Linguaggi").values).toContain("Draconico");
 expect(resolveCheck(b,{kind:"skill",skill:"Persuasione",roll:10,dragonInteraction:true}).total).toBe(26);
});
test("Draconic level-up adds one HP per sorcerer level, not total levels or manually chosen total",()=>{
 const b={...a,livello:1,punti_ferita:8,pf_attuali:8};
 expect(levelUpHitPointGain(b,{hpMode:"fixed"})).toBe(7);
 expect(levelUpHitPointGain(b,{hpMode:"roll",roll:6})).toBe(9);
 expect(levelUpHitPointGain(b,{hpMode:"manual",gain:9})).toBe(9);
 const p=buildLevelUpPatch({...b,slot_incantesimi:[{livello:1,totale:2,usati:0,recupero:"lungo"}]},{hpMode:"fixed",increaseCurrent:true});
 expect(p).toMatchObject({livello:"2",punti_ferita:"15",pf_attuali:"15"});
});
test("Wings actual bonus and adapted armor; aura spends 5 points, real target WIS saves and concentration",()=>{
 let b=merge(a,chooseDragon(a,"verde"));b=merge(b,dragonWings(b,{enable:true}));expect(dragonInfo(b).state.wings).toBe(true);
 const p=startDragonPresence(b,"fear");b=merge(b,p);expect(dragonInfo(b).points).toBe(13);expect(activeEffects(b)[0]).toMatchObject({name:"Presenza Draconica",concentration:true,remaining_rounds:10});
 b=merge(b,dragonPresenceSave(b,{target:"Orco",distance:18,hostile:true,started:true,save:5,modifier:3}));expect(dragonInfo(b).state.targets).toEqual(["Orco"]);
 b=merge(b,dragonPresenceSave(b,{target:"Orco",distance:18,hostile:true,started:true,save:20,modifier:3}));expect(dragonInfo(b).state.immune[0]).toMatchObject({target:"Orco",remaining:14400});
});
const storm={...a,sottoclasse:"Stregoneria della Tempesta",incantesimi:[thunder.name]};
test("Actual spell triggers flight bonus and Heart of Storm, separate targets, no slot double consumption",()=>{
 const p=activateSpell(storm,thunder,{catalog,id:"thunder",slot:"0",stormFlight:{when:"after",distance:3},stormHeart:{type:"fulmine",targets:[{name:"A",visible:true,distance:3}]},damageOutcome:"failure",damageRolls:[5,5]});
 expect(p.turno_gioco).toMatchObject({action:true,bonus:true});
 expect(p.slot_incantesimi[0].usati).toBe(1);expect(p.stregoneria_tempesta_gioco.lastCast).toMatchObject({flight:{distance:3},heart:{damage:9,targets:["A"],type:"fulmine"}});
 expect(()=>activateSpell(storm,thunder,{catalog,id:"bad",slot:"0",stormFlight:{when:"after",distance:4}})).toThrow();
 expect(trainingGroups(storm).find(r=>r.label==="Linguaggi").values).toContain("Primordiale");
});
test("Storm Fury actual melee damage reaction and wind soul share uses/rest",()=>{
 const p=resolveDamageEvent(storm,{amount:10,kind:"melee-hit",type:"Tagliente",reaction:"storm-fury",stormFuryInput:{attacker:"Orco",save:5,modifier:3}});
 expect(p.damage).toBe(10);expect(p.patch.turno_gioco.reaction).toBe(true);expect(p.patch.stregoneria_tempesta_gioco.lastFury).toMatchObject({damage:18,push:6});
 let b=merge(storm,shareWindSoul(storm,[{name:"A",distance:9}]));expect(stormSorceryInfo(b).state.share).toBe(600);expect(()=>shareWindSoul(round(b),[{name:"B",distance:9}])).toThrow();
 b=merge(b,restGame(b,"breve"));expect(stormSorceryInfo(b).state.shareUsed).toBe(false);expect(stormSorceryInfo(b).state.share).toBe(0);
});
test("Draconic multiclass level adds +1 only when leveling the draconic sorcerer",()=>{
 const mixed={...a,livello:6,for:14,des:14,cos:14,car:18,classe:"Stregone",sottoclasse:"Discendenza Draconica",multiclasse:true,livelli_classi:[{classe:"Stregone",livello:3,sottoclasse:"Discendenza Draconica"},{classe:"Guerriero",livello:3,sottoclasse:"Campione"}],slot_incantesimi:[{livello:1,totale:4,usati:0,recupero:"lungo"},{livello:2,totale:2,usati:0,recupero:"lungo"}]};
 const p=multiclassLevelUpPatch(mixed,{name:"Stregone",hpMode:"fixed",asi:{mode:"scores",first:"car",second:"car"}},catalog);
 expect(p.punti_ferita).toBe("87");
});
test("Divine Soul affinity known independently, actual healing re-roll consumes one sorcery point and real results",()=>{
 const cure={id:"c",name:"Cura Ferite",type:"spell",attributes:{livello:1,tempo_lancio:"1 azione",durata:"Istantanea",concentrazione:"No",classi:["Chierico"]}};
 const c={...catalog,baseSpells:[...catalog.baseSpells,cure],baseSpellAccess:[...catalog.baseSpellAccess,{name:cure.name,spellLevel:1,classes:["cleric"]}]};
 let b={...a,sottoclasse:"Anima Divina"};b=merge(b,chooseDivineAffinity(b,"good",c));
 expect(knownSpell(b,cure,{catalog:c})).toBe(true);
 const p=activateSpell(b,cure,{catalog:c,id:"heal",slot:"0",healTarget:"self",healClass:"sorcerer",healRoll:3,divineHealing:{original:["3"],rerolls:{0:"7"}}});
 expect(p.pf_attuali).toBe("61");expect(divineInfo(merge(b,p)).points).toBe(17);
 expect(()=>resolveSpellHealing(merge(b,p),cure,1,{catalog:c,healTarget:"self",healClass:"sorcerer",healRoll:3,divineHealing:{original:[3],rerolls:{0:7}}})).toThrow();
 expect(divineWings(b,true).anima_divina_gioco.wings).toBe(true);
 const q=divineHealingReroll(b,{dice:2,sides:8,total:5,original:[2,3],rerolls:{0:1,1:7},externalTurn:"Alleato",distance:1.5});
 expect(q.total).toBe(8);expect(()=>divineHealingReroll(merge(b,q.patch),{dice:2,sides:8,total:5,original:[2,3],rerolls:{0:1},externalTurn:"Alleato",distance:1.5})).toThrow();
});

test("Divine wings use actual class level, grant temporary live flight, preserve base and end on incapacity",()=>{
 const {divineFlightInfo,movementDeclaredModes,movementSpeedText}=require('./classMovementSpeed'),{addCondition}=require('./characterLivingCards'),{classIncapacityPatch}=require('./classFeatures'),{dodgeActive,recordDodgeAction}=require('./dodgeRules');
 const hero={...a,livello:20,classe:"Stregone",sottoclasse:"Anima Divina",livelli_classi:[{classe:"Stregone",livello:14,sottoclasse:"Anima Divina"},{classe:"Guerriero",livello:6,sottoclasse:"Campione"}],velocita:"0 m",velocita_base_gioco:{version:1,origin:"entered"}};
 const under={...hero,livelli_classi:[{classe:"Stregone",livello:13,sottoclasse:"Anima Divina"},{classe:"Guerriero",livello:7,sottoclasse:"Campione"}]};
 expect(()=>divineWings(under,true)).toThrow();expect(divineFlightInfo(hero)).toBeNull();
 const active=merge(hero,divineWings(hero,true));expect(active.turno_gioco).toMatchObject({bonus:true,action:false});expect(divineFlightInfo(active)).toEqual({base:9,declared:9,effective:9,hover:false});expect(movementDeclaredModes(active).fly).toBe(9);expect(movementSpeedText(active)).toBe("0 m");
 expect(divineFlightInfo({...active,indebolimento:2})?.effective).toBe(4.5);expect(divineFlightInfo({...active,indebolimento:5})?.effective).toBe(0);
 const monk={...hero,velocita:"9 m",livelli_classi:[{classe:"Stregone",livello:14,sottoclasse:"Anima Divina"},{classe:"Monaco",livello:6,sottoclasse:"Via della Mano Aperta"}]},flyingMonk=merge(monk,divineWings(monk,true));
 expect(divineFlightInfo(flyingMonk)).toMatchObject({base:9,declared:13.5,effective:13.5});
 const armor={armor:{card_id:"leather",name:"Cuoio",type:"armor"}},dynamicArmor={status:"ready",rows:[{kind:"armor",armorCategory:"light",slot:"armor"}],hasActive:true};
 expect(divineFlightInfo({...flyingMonk,equipaggiamento_attivo:armor},[],dynamicArmor)).toMatchObject({base:9,declared:9,effective:9});
 expect(dodgeActive(merge(active,recordDodgeAction(active)))).toBe(true);expect(()=>divineWings(active,false)).toThrow();
 const st=merge(active,addCondition(active,{name:"Stordito",mode:"manual",id:"fixture-stun"}));expect(st.anima_divina_gioco.wings).toBe(false);expect(divineFlightInfo(st)).toBeNull();expect(divineFlightInfo({...st,effetti_attivi:[]})).toBeNull();
 const dead=merge(active,classIncapacityPatch(active));expect(dead.anima_divina_gioco.wings).toBe(false);
 const dismissed=merge(round(active),divineWings(round(active),false));expect(dismissed.anima_divina_gioco.wings).toBe(false);expect(movementDeclaredModes(dismissed).fly).toBeNull();
});
