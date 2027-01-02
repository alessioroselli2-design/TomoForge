import {sandboxCharacter,sandboxMultiCharacter} from "./classSandbox";
import {classContext,classFeatures,applyClassFeature,featurePool,classState} from "./classFeatures";
import {catalogClass} from "./classPlayCatalog";
import {recordClassAttack,bonusAttackOptions,attackRemaining,stunningStrike,stunningStrikeOptions,sneakCandidates} from "./combatActions";
import {resolveDamageEvent} from "./advancedClassRules";
import {resolveCheck,resolveConcentrationSave} from "./checkRules";
import {changeVitals,restGame,pendingConcentration} from "./characterPlay";
import {activateSpell,nextRound,resolveSpellHealing,addCondition} from "./characterLivingCards";
import {classRuleCoverage} from "./classRuleCoverage";
const source={title:"Manuale",edition:"2014"};
const weapon={id:"Mazza",name:"Mazza",category:"semplice_mischia",source,properties:"",finesse:false};
const cat={edition:"2014",classes:[{name:"Chierico",source,progression:[]},{name:"Guerriero",source,progression:[{level:5,label:"Attacco Extra"}]},{name:"Esploratore",source,progression:[]}],subclasses:[],weapons:[weapon]};
const merge=(a,p)=>({...a,...p}),pool=(a,id)=>featurePool(a,classFeatures(a).find(f=>f.id===id));
const hit=(a,input={})=>recordClassAttack(a,classContext(a),cat,{weaponId:weapon.id,mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false,...input});
test("Esploratore and Ranger are the same class and its verified catalog is found",()=>{
 const a={...sandboxCharacter("Ranger",5),classe:"Esploratore"};
 expect(classContext(a).id).toBe("ranger");expect(catalogClass(cat,classContext(a)).name).toBe("Esploratore");
});
test("Samurai consumes a bonus action, gives temporary HP and affects attacks until its turn ends",()=>{
 let a=sandboxCharacter("Guerriero",10,"Samurai");a.equipaggiamento=["Mazza"];
 a=merge(a,applyClassFeature(a,"fighting-spirit"));
 expect(a.pf_temporanei).toBe("10");expect(a.turno_gioco.bonus).toBe(true);
 expect(pool(a,"fighting-spirit").available).toBe(2);
 a=merge(a,hit(a));expect(a.turno_gioco.attacks[0].roll).toBe("advantage");
 a=merge(a,nextRound(a));expect(classState(a).active["fighting-spirit"]).toBeUndefined();
 expect(()=>applyClassFeature(a,"wholeness")).toThrow();
});
test("War Priest is an actual bonus weapon attack, not a second Attack action",()=>{
 let a=sandboxCharacter("Chierico",5,"Dominio della Guerra");
 expect(bonusAttackOptions(a,classContext(a),cat)).toEqual([]);
 a=merge(a,hit(a));expect(bonusAttackOptions(a,classContext(a),cat).map(x=>x.key)).toContain("war-priest");
 a=merge(a,hit(a,{channel:"bonus",bonusFeature:"war-priest"}));
 expect(a.turno_gioco.attacks).toHaveLength(2);expect(a.turno_gioco.attackActions).toBe(1);expect(a.turno_gioco.bonus).toBe(true);expect(attackRemaining(a,classContext(a),cat)).toBe(0);
 expect(pool(a,"war-priest").available).toBe(2);
 expect(()=>hit(a,{channel:"bonus",bonusFeature:"war-priest"})).toThrow();
});
test("Life domain uses spell-slot level for healing and heals itself when the target is another creature",()=>{
 const a=sandboxCharacter("Chierico",6,"Dominio della Vita"),card={id:"heal",type:"spell",name:"Cura Ferite",attributes:{livello:1,durata:"Istantanea",tempo_lancio:"1 azione"}};
 const healing=resolveSpellHealing(a,card,2,{healTarget:"ally",healRoll:5,healClass:"cleric",healMissingHP:12});expect(healing.amount).toBe(12);expect(healing.self).toBe(4);
 const p=activateSpell(a,card,{id:"heal-cast",slot:"0",healTarget:"self",healRoll:4,healClass:"cleric"});
 expect(p.pf_attuali).toBe(String(a.punti_ferita));expect(p.slot_incantesimi[0].usati).toBe(1);
 expect(()=>resolveSpellHealing(a,card,2,{healTarget:"self",healRoll:1})).toThrow();
});
test("Celestial healing pool and long-rest recovery use warlock level; temporary HP uses max",()=>{
 let a=sandboxCharacter("Warlock",10,"Il Celestiale");
 a=merge(a,applyClassFeature(a,"healing-light",{target:"ally",allyName:"Compagno",allyDistance:6,allyVisible:true,dice:2,amount:7}));expect(pool(a,"healing-light").available).toBe(9);
 a=merge(a,restGame(a,"breve"));expect(pool(a,"healing-light").available).toBe(9);expect(a.pf_temporanei).toBe("13");
 a=merge(a,restGame(a,"lungo"));expect(pool(a,"healing-light").available).toBe(11);
});
test("Class resistances, immunities and the armor talent do not stack resistance twice",()=>{
 const s=sandboxCharacter("Stregone",6,"Stregoneria della Tempesta");expect(resolveDamageEvent(s,{amount:11,type:"Tuono"}).damage).toBe(5);
 expect(resolveDamageEvent(sandboxCharacter("Monaco",10),{amount:11,type:"Veleno"}).damage).toBe(0);
 const a={...sandboxCharacter("Chierico",17,"Dominio della Forgia"),talenti:["Maestro delle Armature Pesanti"]};
 expect(resolveDamageEvent(a,{amount:13,type:"Tagliente",nonmagicalAttack:true,weaponAttack:true},[],{status:"ready",rows:[{kind:"armor",armorCategory:"heavy"}]}).damage).toBe(5);
 expect(resolveDamageEvent(a,{amount:13,type:"Fuoco"}).damage).toBe(0);
});
test("Favored by the Gods only applies after a failed saving throw and spends the correct pool",()=>{
 const a=sandboxCharacter("Stregone",5,"Anima Divina");
 expect(()=>resolveCheck(a,{kind:"save",ability:"cos",roll:20,dc:15,checkFeature:"favored-gods",featureRoll:5})).toThrow();
 const result=resolveCheck(a,{kind:"save",ability:"cos",roll:2,dc:15,checkFeature:"favored-gods",featureRoll:5});
 expect(result.total).toBe(12);expect(pool(merge(a,result.patch),"favored-gods").available).toBe(0);
});
test("Damage queues concentration saves and failure removes the spell; War Caster rolls two d20",()=>{
 let a={...sandboxCharacter("Chierico",5),talenti:["Incantatore da Guerra"],effetti_attivi:[{id:"bless",name:"Benedizione",kind:"spell",mode:"rounds",remaining_rounds:10,note:"",duration_label:"1 minuto",concentration:true}]};
 a=merge(a,changeVitals(a,"damage",21));expect(pendingConcentration(a)[0].dc).toBe(10);
 expect(()=>resolveConcentrationSave(a,{roll:2})).toThrow();
 let result=resolveConcentrationSave(a,{roll:2,second:12});expect(result.success).toBe(true);a=merge(a,result.patch);expect(pendingConcentration(a)).toHaveLength(0);
 a=merge(a,changeVitals(a,"damage",1));result=resolveConcentrationSave(a,{roll:1,second:2});expect(result.success).toBe(false);expect(result.patch.effetti_attivi).toEqual([]);
});
test("Coverage includes actual catalog records even if the progression table omitted them",()=>{
 const a=sandboxCharacter("Chierico",5,"Dominio della Guerra");
 const result=classRuleCoverage(a,{...cat,featureInventory:[{id:"r",name:"Sacerdote di Guerra",parent:"Chierico",subclass:"Dominio della Guerra",level:1,source},{id:"x",name:"Non collegato",parent:"Chierico",subclass:"Dominio della Guerra",level:1,source},{id:"u",name:"Fonte sconosciuta",parent:"Chierico",level:2,source:null}]});
 expect(result[0].entries.map(r=>r.status)).toEqual(["pending","linked","source-pending"]);
});

test("Stunning Strike spends one Ki on one actual melee hit, without another action",()=>{
 const monk=sandboxCharacter("Monaco",5),mcat={...cat,classes:[...cat.classes,{name:"Monaco",source,progression:[{level:5,label:"Attacco Extra"}]}]};
 let a=merge(monk,recordClassAttack(monk,classContext(monk),mcat,{weaponId:"unarmed",mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false}));
 expect(stunningStrikeOptions(a)).toHaveLength(1);
 const result=stunningStrike(a,0,"failure");expect(result.dc).toBe(14);
 a=merge(a,result.patch);expect(pool(a,"ki").available).toBe(4);expect(a.turno_gioco.bonus).toBe(false);expect(stunningStrikeOptions(a)).toHaveLength(0);
});

test("Sneak Attack can be spent again on an opportunity attack in another creature's turn",()=>{
 const a0=sandboxCharacter("Ladro",5),stocco={id:"Stocco",name:"Stocco",category:"guerra_mischia",source,properties:"Accurata",finesse:true};
 const catalog={...cat,classes:[...cat.classes,{name:"Ladro",source,progression:[{level:1,label:"Attacco Furtivo"}]}],weapons:[stocco]};
 const attack=(a,channel="action",reactionOutside=false)=>merge(a,recordClassAttack(a,classContext(a),catalog,{channel,reactionOutside,weaponId:"Stocco",mode:"melee",roll:"advantage",outcome:"hit",target:"other",nearbyEnemy:false}));
 let a=attack(a0);a=merge(a,applyClassFeature(a,"sneak",{catalog}));expect(sneakCandidates(a)).toHaveLength(0);
 a=attack(a,"reaction",true);expect(sneakCandidates(a).map(r=>r.key)).toEqual(["sneak-reaction"]);
 a=merge(a,applyClassFeature(a,"sneak",{catalog}));expect(sneakCandidates(a)).toHaveLength(0);expect(a.turno_gioco.reaction).toBe(true);
 expect(()=>attack(a,"reaction",true)).toThrow();
});

test("Countercharm gives advantage against charm or fear, expires after the next turn and consumes the action",()=>{
 let a=sandboxCharacter("Bardo",6);
 a=merge(a,applyClassFeature(a,"countercharm"));
 expect(a.turno_gioco.action).toBe(true);
 expect(classState(a).active.countercharm.rounds).toBe(2);
 expect(resolveCheck(a,{kind:"save",ability:"sag",against:"fear",roll:4,second:15}).selected).toBe(15);
 expect(resolveCheck(a,{kind:"save",ability:"sag",against:"",roll:4}).selected).toBe(4);
 a=merge(a,nextRound(a));expect(classState(a).active.countercharm.rounds).toBe(1);
 a=merge(a,nextRound(a));expect(classState(a).active.countercharm).toBeUndefined();
 expect(()=>applyClassFeature(sandboxCharacter("Bardo",5),"countercharm")).toThrow();
});
test("Stillness of Mind removes exactly one eligible condition, not another effect or a Ki point",()=>{
 let a={...sandboxCharacter("Monaco",7),effetti_attivi:[{id:"f",kind:"condition",name:"Spaventato"},{id:"c",kind:"condition",name:"Affascinato"},{id:"p",kind:"condition",name:"Avvelenato"}]};
 expect(()=>applyClassFeature(a,"stillness-mind",{effect:"p"})).toThrow();
 a=merge(a,applyClassFeature(a,"stillness-mind",{effect:"f"}));
 expect(a.effetti_attivi.map(r=>r.id)).toEqual(["c","p"]);expect(a.turno_gioco.action).toBe(true);expect(pool(a,"ki").available).toBe(7);
 expect(()=>applyClassFeature(a,"stillness-mind",{effect:"c"})).toThrow();
});
test("Vanish is unlocked by Ranger class level and uses the existing bonus-action budget",()=>{
 const a=sandboxCharacter("Ranger",14),p=applyClassFeature(a,"vanish");
 expect(p.turno_gioco.bonus).toBe(true);
 expect(()=>applyClassFeature(merge(a,p),"vanish")).toThrow();
 expect(()=>applyClassFeature(sandboxCharacter("Ranger",13),"vanish")).toThrow();
});

test("Stunning Strike uses live Wisdom and retains the actual target through the end of the next turn",()=>{
 const monk=sandboxCharacter("Monaco",5),mcat={...cat,classes:[...cat.classes,{name:"Monaco",source,progression:[{level:5,label:"Attacco Extra"}]}]};
 const a=merge(monk,recordClassAttack(monk,classContext(monk),mcat,{weaponId:"unarmed",mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false}));
 const {stunningStrikeDC,monkStunnedTargets}=require("./combatActions");
 const {elapsedActivityPatch}=require("./characterLivingCards");
 const dynamic={status:"ready",scores:{sag:20}};
 expect(stunningStrikeDC(a,[],dynamic)).toBe(16);
 expect(()=>stunningStrike(a,0,"failure",[],{dynamic,target:""})).toThrow(/creatura/);
 let b=merge(a,stunningStrike(a,0,"failure",[],{dynamic,target:"Orco"}).patch);
 expect(b.turno_gioco.attacks[0].stunning).toEqual({save:"failure",dc:16,target:"Orco",expiresRound:2});
 expect(monkStunnedTargets(b)).toEqual([{target:"Orco",expiresRound:2}]);expect(pool(b,"ki").available).toBe(4);
 expect(monkStunnedTargets(merge(b,elapsedActivityPatch(b,2)))).toEqual([]);
 b=merge(b,nextRound(b));expect(monkStunnedTargets(b)).toHaveLength(1);
 b=merge(b,nextRound(b));expect(monkStunnedTargets(b)).toEqual([]);
 const success=merge(a,stunningStrike(a,0,"success",[],{dynamic,target:"Orco"}).patch);expect(monkStunnedTargets(success)).toEqual([]);
});

test("attacks against saved stunned creatures get advantage and cancel independent disadvantage",()=>{
 const monk=sandboxCharacter("Monaco",5),mcat={...cat,classes:[...cat.classes,{name:"Monaco",source,progression:[{level:5,label:"Attacco Extra"}]}]};
 let a=merge(monk,recordClassAttack(monk,classContext(monk),mcat,{weaponId:"unarmed",mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false}));
 a=merge(a,stunningStrike(a,0,"failure",[],{target:"Orco"}).patch);
 const input={weaponId:"unarmed",mode:"melee",roll:"disadvantage",outcome:"hit",target:"other",targetCreature:true,monkStunnedTarget:"Orco",nearbyEnemy:false};
 const result=recordClassAttack(a,classContext(a),mcat,input);
 expect(result.turno_gioco.attacks[1]).toMatchObject({roll:"normal",monkStunnedTarget:"Orco"});
 expect(()=>recordClassAttack(a,classContext(a),mcat,{...input,monkStunnedTarget:"Goblin"})).toThrow(/effettivamente stordita/);
 const {wildAttackRollMode}=require("./wildAttackRules");
 expect(wildAttackRollMode(a,{mode:"melee"},{targetCreature:true,targetName:"Orco",rollMode:"normal"}).mode).toBe("advantage");
 expect(wildAttackRollMode(a,{mode:"melee"},{targetCreature:true,targetName:"Goblin",rollMode:"normal"}).mode).toBe("normal");
});

test('Purity of Body compares actual Monk level, blocks named disease and poison only at 10 and grants poison damage immunity',()=>{
 const {multiclassComposition}=require('./classFeatures');const base={...sandboxCharacter('Monaco',10),regolamento:'2014'},less={...base,...multiclassComposition([{classe:'Monaco',livello:9},{classe:'Guerriero',livello:2}])},full={...base,...multiclassComposition([{classe:'Monaco',livello:10},{classe:'Guerriero',livello:1}])};const condition={id:'disease-demo',name:'Malattia: febbre dimostrativa',mode:'manual',note:''};
 expect(()=>addCondition(less,condition)).not.toThrow();expect(()=>addCondition(full,condition)).toThrow(/immune/);expect(()=>addCondition(full,{...condition,name:'Veleno: sostanza dimostrativa'})).toThrow(/immune/);expect(resolveDamageEvent(less,{amount:11,type:'Veleno'}).damage).toBe(11);expect(resolveDamageEvent(full,{amount:11,type:'Veleno'}).damage).toBe(0);
});


test("Unearthly Recovery at actual sorcerer class 18 uses effective HP maximum under exhaustion, not base sheet or total level",()=>{
 const {multiclassComposition,classFeatures,applyClassFeature,featureBlock}=require('./classFeatures'),{gameVitals}=require('./characterPlay');
 const hero={...multiclassComposition([{classe:'Stregone',livello:18,sottoclasse:'Anima Divina'},{classe:'Guerriero',livello:2}]),for:10,des:14,cos:14,int:12,sag:12,car:18,punti_ferita:100,pf_attuali:30,indebolimento:'4',pf_massimi_base_gioco:{version:1,origin:'normal-max'}};
 const f=classFeatures(hero).find(r=>r.id==='unearthly-recovery');expect(gameVitals(hero).max).toBe(50);expect(featureBlock(hero,f)).toMatch(/metà/);expect(()=>applyClassFeature(hero,f.id)).toThrow(/metà/);
 const a={...hero,pf_attuali:20};const b={...a,...applyClassFeature(a,f.id)};expect(gameVitals(b)).toMatchObject({max:50,current:45});expect(b.turno_gioco.bonus).toBe(true);expect(b.risorse_gioco.find(r=>r.id==='tf:unearthly-recovery').usati).toBe(1);
 expect(classFeatures({...hero,...multiclassComposition([{classe:'Stregone',livello:17,sottoclasse:'Anima Divina'},{classe:'Guerriero',livello:3}])}).some(r=>r.id===f.id)).toBe(false);
});
