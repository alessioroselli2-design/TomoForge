import {resolveDamageEvent,damageReactionOptions,learnMetamagic,knownMetamagic,metamagicLimit,metamagicProgressionInfo,metamagicSpellModifier,passiveClassRules,criticalThreshold} from "./advancedClassRules";
import {classFeatures,featurePool,multiclassComposition,classSlots,applyClassFeature,CLASS_NAMES} from "./classFeatures";
import {activateSpell,spellCastBlock} from "./characterLivingCards";
import {restGame} from "./characterPlay";
import {advanceTurn,turnState} from "./turnActions";
const base={for:16,des:16,cos:14,int:16,sag:16,car:16,punti_ferita:50,pf_attuali:50,regolamento:"2014"};
const character=(classe,livello,sottoclasse="")=>({...base,classe,livello,sottoclasse});
const multi=(...pairs)=>({...base,...multiclassComposition(pairs.map(([classe,livello,sottoclasse=""])=>({classe,livello,sottoclasse})))});
const spell={id:"missile",name:"Dardo Incantato",type:"spell",attributes:{livello:1,tempo_lancio:"1 azione",durata:"Istantanea",danno:"1d4+1"}};
const concentration={id:"timed",name:"Prova",type:"spell",attributes:{livello:1,tempo_lancio:"1 azione",durata:"Concentrazione, fino a 1 minuto"}};
test("uncanny dodge spends a reaction only on an actual visible hit and does not double use",()=>{
 const a=multi(["Ladro",5],["Guerriero",2]);
 const p=resolveDamageEvent(a,{amount:11,kind:"visible-hit",reaction:"dodge"});
 expect(p.damage).toBe(5);expect(p.patch.pf_attuali).toBe("45");expect(turnState({...a,...p.patch}).reaction).toBe(true);
 expect(()=>resolveDamageEvent({...a,...p.patch},{amount:11,kind:"visible-hit",reaction:"dodge"})).toThrow();
 expect(()=>resolveDamageEvent(a,{amount:11,kind:"other",reaction:"dodge"})).toThrow();
 expect(()=>resolveDamageEvent(multi(["Ladro",4],["Guerriero",3]),{amount:11,kind:"visible-hit",reaction:"dodge"})).toThrow();
});
test("evasion on the precise dexterity saving throw, resistance and slow fall stack by rule",()=>{
 const a=multi(["Ladro",7],["Monaco",7]);
 expect(resolveDamageEvent(a,{amount:11,kind:"dex-success"}).damage).toBe(0);
 expect(resolveDamageEvent(a,{amount:11,kind:"dex-failure"}).damage).toBe(5);
 expect(resolveDamageEvent({...a,resistenze:["Fuoco"]},{amount:11,kind:"dex-failure",type:"Fuoco"}).damage).toBe(2);
 expect(resolveDamageEvent(a,{amount:40,kind:"fall",reaction:"slow-fall"}).damage).toBe(5);
 expect(resolveDamageEvent(multi(["Ladro",4],["Monaco",4]),{amount:11,kind:"dex-success"}).damage).toBe(5);
});
test("sorcerer learns at own level, quickened spends bonus action and two points, no extra action checkbox",()=>{
 let a=multi(["Stregone",5],["Guerriero",2]);a={...a,incantesimi:[spell.name,concentration.name],slot_incantesimi:classSlots(a)};
 a={...a,...learnMetamagic(a,"quickened")};a={...a,...learnMetamagic(a,"extended")};
 expect(knownMetamagic(a)).toEqual(["quickened","extended"]);expect(()=>learnMetamagic(a,"subtle")).toThrow();
 const p=activateSpell(a,spell,{id:"s1",metamagic:"quickened"});
 expect(p.turno_gioco).toMatchObject({bonus:true,action:false,bonusSpell:true});
 expect(p.slot_incantesimi[0].usati).toBe(1);
 const next={...a,...p};expect(featurePool(next,classFeatures(next).find(f=>f.id==="sorcery")).available).toBe(3);
 expect(spellCastBlock(next,spell)).toContain("trucchetto");
 const extended=activateSpell(a,concentration,{id:"s2",metamagic:"extended"});
 expect(extended.effetti_attivi[0].remaining_rounds).toBe(20);
 expect(extended.risorse_gioco[0].usati).toBe(1);
 expect(()=>activateSpell(a,spell,{id:"s3",metamagic:"twinned"})).toThrow();
 expect(metamagicLimit(multi(["Stregone",2],["Guerriero",5]))).toBe(0);
});
test("all thirteen classes have class-level-derived benefits and champion threshold",()=>{
 for(const name of CLASS_NAMES){const a=character(name,20,name==="Guerriero"?"Campione":"");expect(passiveClassRules(a).length).toBeGreaterThan(0);}
 expect(criticalThreshold(multi(["Guerriero",3,"Campione"],["Ladro",12]))).toBe(19);
 expect(criticalThreshold(multi(["Guerriero",15,"Campione"],["Ladro",3]))).toBe(18);
 expect(criticalThreshold(character("Guerriero",20,"Maestro di Battaglia"))).toBe(20);
});

test("Deflect Missiles requires a ranged weapon hit, applies d10 + Dexterity + monk level, and the same reaction can return a caught missile for 1 ki",()=>{
 const a=character("Monaco",5);
 expect(damageReactionOptions(a,"ranged-weapon-hit").map(r=>r.key)).toContain("deflect");
 expect(damageReactionOptions(a,"visible-hit").map(r=>r.key)).not.toContain("deflect");
 const p=resolveDamageEvent(a,{amount:17,kind:"ranged-weapon-hit",type:"Perforante",reaction:"deflect",deflectRoll:7});
 expect(p.damage).toBe(2);expect(p.patch.pf_attuali).toBe("48");expect(p.patch.turno_gioco.reaction).toBe(true);
 expect(()=>resolveDamageEvent({...a,...p.patch},{amount:5,kind:"ranged-weapon-hit",reaction:"deflect",deflectRoll:3})).toThrow();
 expect(()=>resolveDamageEvent(a,{amount:11,kind:"ranged-weapon-hit",reaction:"deflect",deflectRoll:4,returnMissile:true,returnOutcome:"hit"})).toThrow();
 const q=resolveDamageEvent(a,{amount:11,kind:"ranged-weapon-hit",reaction:"deflect",deflectRoll:4,missileCatchable:true,returnMissile:true,returnOutcome:"hit"});
 expect(q.damage).toBe(0);expect(q.caught).toBe(true);
 expect(turnState({...a,...q.patch})).toMatchObject({reaction:true,action:false,returnedMissile:{outcome:"hit",range:6,longRange:18}});
 expect(featurePool({...a,...q.patch},classFeatures(a).find(f=>f.id==="ki")).available).toBe(4);
 expect(()=>resolveDamageEvent(character("Monaco",2),{amount:11,kind:"ranged-weapon-hit",reaction:"deflect",deflectRoll:4})).toThrow();
});
test("Relentless Rage uses actual Constitution save, class level, escalating DC, and resets after either rest",()=>{
 let a=character("Barbaro",11);a={...a,pf_attuali:5,...applyClassFeature(a,"rage")};
 const event={amount:12,type:"Tagliente"};
 expect(resolveDamageEvent(a,event).relentless.dc).toBe(10);
 const p=resolveDamageEvent(a,{...event,relentlessRoll:5});expect(p.damage).toBe(6);expect(p.relentless.success).toBe(true);expect(p.patch.pf_attuali).toBe("1");
 a={...a,...p.patch};
 expect(resolveDamageEvent(a,event).relentless.dc).toBe(15);
 const fail=resolveDamageEvent(a,{...event,relentlessRoll:1});expect(fail.relentless.success).toBe(false);expect(fail.patch.pf_attuali).toBe("0");
 expect(resolveDamageEvent({...a,...restGame(a,"breve"),pf_attuali:5,...applyClassFeature({...a,...restGame(a,"breve"),pf_attuali:5},"rage")},event).relentless.dc).toBe(10);
 expect(resolveDamageEvent(a,{amount:110,type:"Tagliente"}).relentless).toBeNull();
 expect(()=>resolveDamageEvent(character("Barbaro",10),{amount:60,relentlessRoll:20})).toThrow();
});

test("Shield Master prevents all damage only on a successful half-damage Dexterity save with an equipped shield and available reaction",()=>{
 const a={...character("Guerriero",5),talenti:["Maestro Degli Scudi"]};
 const shield={status:"ready",rows:[{kind:"shield",slot:"off",shield:2,extraAc:1}]};
 expect(damageReactionOptions(a,"dex-success",[],shield).map(r=>r.key)).toContain("shield-master");
 const result=resolveDamageEvent(a,{amount:19,kind:"dex-success",reaction:"shield-master"},[],shield);
 expect(result.damage).toBe(0);
 expect(turnState({...a,...result.patch}).reaction).toBe(true);
 expect(()=>resolveDamageEvent({...a,...result.patch},{amount:19,kind:"dex-success",reaction:"shield-master"},[],shield)).toThrow();
 expect(()=>resolveDamageEvent(a,{amount:19,kind:"dex-failure",reaction:"shield-master"},[],shield)).toThrow();
 expect(()=>resolveDamageEvent(a,{amount:19,kind:"dex-success",reaction:"shield-master"},[],{status:"ready",rows:[]})).toThrow();
 expect(damageReactionOptions({...character("Ladro",7),talenti:a.talenti},"dex-success",[],shield)).toEqual([]);
});
test("Defensive Duelist raises AC for one actual melee attack using a held proficient finesse weapon",()=>{
 const a={...character("Guerriero",5),classe_armatura:16,talenti:["Duellante Difensivo"],equipaggiamento:["Stocco"],equipaggiamento_attivo:{main:{card_id:"rapier",name:"Stocco",type:"weapon"}}};
 const catalog={edition:"2014",weapons:[{id:"rapier",name:"Stocco",source:{edition:"2014"},category:"guerra_mischia",finesse:true}]};
 const options=damageReactionOptions(a,"melee-hit",[],undefined,catalog);
 expect(options.map(r=>r.key)).toContain("defensive-duelist");
 const result=resolveDamageEvent(a,{amount:12,kind:"melee-hit",reaction:"defensive-duelist",attackTotal:18},[],undefined,catalog);
 expect(result.damage).toBe(0);
 expect(turnState({...a,...result.patch}).reaction).toBe(true);
 expect(resolveDamageEvent(a,{amount:12,kind:"melee-hit",reaction:"defensive-duelist",attackTotal:19},[],undefined,catalog).damage).toBe(12);
 expect(resolveDamageEvent(a,{amount:12,kind:"melee-hit",reaction:"defensive-duelist",critical:true},[],undefined,catalog).damage).toBe(12);
 expect(()=>resolveDamageEvent(a,{amount:12,kind:"ranged-weapon-hit",reaction:"defensive-duelist",attackTotal:18},[],undefined,catalog)).toThrow();
 expect(damageReactionOptions({...a,equipaggiamento_attivo:{}},"melee-hit",[],undefined,catalog)).toEqual([]);
 expect(damageReactionOptions({...a,des:12},"melee-hit",[],undefined,catalog)).toEqual([]);
 expect(damageReactionOptions({...a,classe:"Mago"},"melee-hit",[],undefined,catalog)).toEqual([]);
});

test("Metamagic Adept grants a separate two-point pool usable only for Metamagic by a non-sorcerer",()=>{
 let a={...character("Mago",5),talenti:["Adepto di Metamagia"]};
 expect(metamagicLimit(a)).toBe(2);
 a={...a,...learnMetamagic(a,"quickened")};a={...a,...learnMetamagic(a,"subtle")};
 expect(a.metamagia_talento).toEqual(["quickened","subtle"]);expect(a.metamagia_conosciuta).toBeUndefined();
 expect(()=>learnMetamagic(a,"extended")).toThrow();
 const result=metamagicSpellModifier(a,spell,{kind:"action"},{mode:"instant"},1,{metamagic:"quickened"});
 expect(result.time.kind).toBe("bonus");
 let spent={...a,...result.patch},feat=classFeatures(spent).find(r=>r.id==="metamagic-adept");
 expect(featurePool(spent,feat).available).toBe(0);
 expect(()=>metamagicSpellModifier(spent,spell,{kind:"action"},{mode:"instant"},1,{metamagic:"subtle"})).toThrow();
 expect(classFeatures(spent).some(r=>r.id==="sorcery")).toBe(false);
});
test("Adept points are spent before normal sorcery points without increasing normal conversion capacity",()=>{
 let a={...character("Stregone",5),talenti:["Adepto di Metamagia"]};
 a={...a,...learnMetamagic(a,"heightened",[],"feat")};
 a={...a,...learnMetamagic(a,"subtle",[],"class")};
 expect(knownMetamagic(a)).toEqual(["subtle","heightened"]);
 expect(()=>learnMetamagic(a,"subtle",[],"feat")).toThrow();
 const card={...spell,attributes:{...spell.attributes,tiro_salvezza:"DES"}};
 const result=metamagicSpellModifier(a,card,{kind:"action"},{mode:"instant"},1,{metamagic:"heightened"}),spent={...a,...result.patch};
 const feats=classFeatures(spent);
 expect(featurePool(spent,feats.find(r=>r.id==="metamagic-adept")).available).toBe(0);
 expect(featurePool(spent,feats.find(r=>r.id==="sorcery")).available).toBe(4);
 expect(feats.find(r=>r.id==="sorcery").total).toBe(5);
});

test("Transmuted Spell changes one verified elemental damage type at a cost of one point, not non-elemental damage",()=>{
 let a=character("Stregone",5);
 a={...a,...learnMetamagic(a,"transmuted")};
 const card={...spell,attributes:{...spell.attributes,infligge_danno:true,tipi_danno:["fuoco","contundente"]}};
 const p=metamagicSpellModifier(a,card,{kind:"action"},{mode:"instant"},1,{metamagic:"transmuted",transmuteTo:"freddo"});
 expect(p.damageTypes).toEqual(["freddo","contundente"]);
 expect(p.patch.risorse_gioco[0].usati).toBe(1);
 expect(()=>metamagicSpellModifier(a,card,{kind:"action"},{mode:"instant"},1,{metamagic:"transmuted",transmuteTo:"forza"})).toThrow();
 expect(()=>metamagicSpellModifier(a,card,{kind:"action"},{mode:"instant"},1,{metamagic:"transmuted",transmuteTo:"fuoco"})).toThrow();
 expect(()=>metamagicSpellModifier(a,{...card,attributes:{infligge_danno:true,tipi_danno:["radioso"]}},{kind:"action"},{mode:"instant"},1,{metamagic:"transmuted",transmuteTo:"fuoco"})).toThrow();
});

test("Seeking Spell requires a missed verified spell attack and uses the new die, including advantage and disadvantage",()=>{
 let a=character("Stregone",5);
 a={...a,...learnMetamagic(a,"seeking")};a={...a,...learnMetamagic(a,"quickened")};
 const card={...spell,name:"Dardo di Fuoco",attributes:{...spell.attributes,attacco_incantesimo:"ranged"}};
 const event={metamagic:"seeking",seekingOriginal:8,seekingReroll:15,seekingAC:18};
 const result=metamagicSpellModifier(a,card,{kind:"action"},{mode:"instant"},1,event);
 expect(result.seekingAttack).toMatchObject({original:8,selected:15,modifier:6,total:21,outcome:"hit"});
 expect(result.patch.risorse_gioco[0].usati).toBe(2);
 expect(()=>metamagicSpellModifier(a,card,{kind:"action"},{mode:"instant"},1,{...event,seekingOriginal:18})).toThrow();
 expect(()=>metamagicSpellModifier(a,spell,{kind:"action"},{mode:"instant"},1,event)).toThrow();
 const advantage=metamagicSpellModifier(a,card,{kind:"action"},{mode:"instant"},1,{...event,seekingMode:"advantage",seekingOriginal:10,seekingOther:9,seekingReplace:"second",seekingReroll:17});
 expect(advantage.seekingAttack).toMatchObject({original:10,selected:17,total:23});
 const combined=metamagicSpellModifier(a,card,{kind:"action"},{mode:"instant"},1,{...event,metamagic:"quickened",seeking:true});
 expect(combined.time.kind).toBe("bonus");expect(combined.patch.risorse_gioco[0].usati).toBe(4);
});

test("Empowered metamagic validates the actual rerolls and spends one point with the spell slot",()=>{
 let a=character("Stregone",5);
 a={...a,...learnMetamagic(a,"empowered"),incantesimi:["Palla di Fuoco"],slot_incantesimi:classSlots(a)};
 const card={id:"fire",name:"Palla di Fuoco",type:"spell",attributes:{livello:3,tempo_lancio:"1 azione",durata:"Istantanea",concentrazione:"No",classi:"Stregone"}};
 const reference={...card,attributes:{...card.attributes,infligge_danno:true,tipi_danno:["fuoco"],tiro_salvezza:"destrezza",danno_dadi_verificati:{count:8,sides:6,up:1,mode:"save",saveSuccess:"half",fixed:0}}};
 const catalog={edition:"2014",baseSpells:[reference],baseSpellAccess:[{name:card.name,spellLevel:3,classes:["sorcerer"]}]};
 const event={id:"fire-use",metamagic:"empowered",damageOutcome:"failure",damageRolls:[1,2,3,4,5,6,6,6],damageRerolls:{0:6,1:5},catalog};
 expect(()=>activateSpell(a,card,{...event,damageRerolls:{}})).toThrow();
 const p=activateSpell(a,card,event),done={...a,...p};
 expect(p.turno_gioco).toMatchObject({action:true,lastSpellDamage:{name:"Palla di Fuoco",total:41,rerolled:2}});
 expect(p.slot_incantesimi.find(r=>Number(r.livello)===3).usati).toBe(1);
 expect(featurePool(done,classFeatures(done).find(f=>f.id==="sorcery")).available).toBe(4);
 expect(()=>activateSpell(a,{...reference},{...event,catalog:undefined})).toThrow();
});

test('returned missile physical attack uses actual range and d20, proficiency, same reaction and one Ki; martial arts damage optional',()=>{
 const a={classe:'Monaco',livello:6,regolamento:'2014',for:12,des:16,cos:14,sag:16,punti_ferita:50,pf_attuali:50};
 const detail={target:'Arciere',distance:7,ac:12,natural:17,second:8,externalMode:'normal',damageType:'Perforante',damageRolls:[5]};
 const event={amount:12,kind:'ranged-weapon-hit',reaction:'deflect',deflectRoll:5,missileCatchable:true,returnMissile:true,returnInput:detail};
 const r=resolveDamageEvent(a,event);
 const next={...a,...r.patch};expect(r.damage).toBe(0);
 expect(turnState(next)).toMatchObject({reaction:true,action:false,returnedMissile:{target:'Arciere',mode:'disadvantage',natural:8,total:14,outcome:'hit',die:6,damage:8}});
 expect(()=>resolveDamageEvent(a,{...event,returnInput:{...detail,distance:19}})).toThrow(/18 m/);
 expect(()=>resolveDamageEvent(a,{...event,returnInput:{...detail,second:''}})).toThrow(/secondo d20/);
 expect(()=>resolveDamageEvent(a,{...event,returnInput:{...detail,damageRolls:[7]}})).toThrow(/dadi reali/);
});

test("returned missile gains advantage against the actual stunned target, cancelling long-range disadvantage",()=>{
 const {returnedMissileFacts}=require("./returnedMissile");
 const a={...multi(["Monaco",5],["Guerriero",2]),turno_gioco:{...turnState({}),monkStuns:[{target:"Orco",expiresRound:2}]}};
 const i={target:"Orco",distance:6,ac:12,natural:2,second:13,externalMode:"normal",damageRolls:[5],damageType:"Perforante"};
 expect(returnedMissileFacts(a,i,{edition:"2014",weapons:[]})).toMatchObject({natural:13,mode:"advantage",monkStunnedTarget:"Orco",damage:8});
 expect(returnedMissileFacts(a,{...i,distance:7,second:"",damageRolls:[]},{edition:"2014",weapons:[]})).toMatchObject({natural:2,mode:"normal"});
 expect(returnedMissileFacts(a,{...i,target:"Goblin",second:"",damageRolls:[]},{edition:"2014",weapons:[]})).toMatchObject({natural:2,mode:"normal"});
});
test('returned missile Lucky spends shared point in addition to one Ki, not a second reaction',()=>{
 const a={classe:'Monaco',livello:6,regolamento:'2014',for:12,des:16,cos:14,sag:16,punti_ferita:50,pf_attuali:50,talenti:['Fortunato']};
 const detail={target:'Arciere',distance:7,ac:12,natural:17,second:1,externalMode:'normal',damageType:'Perforante',damageRolls:[3,4],lucky:{extra:20,choice:'extra'}};const event={amount:12,kind:'ranged-weapon-hit',reaction:'deflect',deflectRoll:5,missileCatchable:true,returnMissile:true,returnInput:detail};
 const r=resolveDamageEvent(a,event),b={...a,...r.patch};expect(r.damage).toBe(0);expect(turnState(b)).toMatchObject({reaction:true,action:false,returnedMissile:{natural:20,outcome:'critical',damage:10,lucky:{extra:20}}});expect(featurePool(b,classFeatures(b).find(f=>f.id==='ki')).available).toBe(5);expect(featurePool(b,classFeatures(b).find(f=>f.id==='lucky')).available).toBe(2);
 const cancelled=resolveDamageEvent(a,{...event,returnInput:{...detail,damageRolls:[],lucky:{opposingLuck:true,extra:'',choice:'original'}}}),c={...a,...cancelled.patch};expect(turnState(c).returnedMissile).toMatchObject({natural:1,outcome:'miss',lucky:{opposingLuck:true,extra:null}});expect(featurePool(c,classFeatures(c).find(f=>f.id==='lucky')).available).toBe(2);
});
test('returned missile actual Devil Sight avoids darkness-only penalty, Gunner avoids proximity only',()=>{
 const {returnedMissileFacts}=require('./returnedMissile'),{multiclassComposition}=require('./classFeatures');const a={...multiclassComposition([{classe:'Monaco',livello:6},{classe:'Warlock',livello:2}]),regolamento:'2014',for:12,des:16,cos:14,punti_ferita:50,pf_attuali:50,suppliche_conosciute:['devil'],talenti:['Pistolero']};const v={target:'Orco',distance:6,ac:12,natural:12,hostileNearby:true,unseenTarget:true,darknessOnly:true,damageRolls:[]};expect(returnedMissileFacts(a,v,{edition:'2014',weapons:[]})).toMatchObject({mode:'normal',natural:12,outcome:'hit'});expect(returnedMissileFacts(a,{...v,darknessOnly:false,second:1},{edition:'2014',weapons:[]})).toMatchObject({mode:'disadvantage',natural:1,outcome:'miss'});
});

test("2014 Sorcerer progression displays separate actual class and Adept choices and next class-level unlock",()=>{
 const a={...multi(["Stregone",3],["Guerriero",7]),talenti:["Adepto di Metamagia"],metamagia_conosciuta:["quickened","subtle"],metamagia_talento:["extended","seeking"]};
 expect(metamagicProgressionInfo(a)).toMatchObject({level:3,classLimit:2,featLimit:2,nextLevel:10,nextTotal:3,normalPool:{total:3,available:3},adeptPool:{total:2,available:2}});
 expect(metamagicProgressionInfo(multi(["Stregone",10],["Mago",2]))).toMatchObject({level:10,classLimit:3,nextLevel:17,nextTotal:4});
 expect(metamagicProgressionInfo(multi(["Stregone",17],["Mago",2]))).toMatchObject({level:17,classLimit:4,nextLevel:null,nextTotal:null});
 expect(metamagicProgressionInfo(character("Stregone",2))).toMatchObject({level:2,classLimit:0,nextLevel:3,nextTotal:2});
 expect(metamagicProgressionInfo({...character("Mago",5),talenti:["Adepto di Metamagia"]})).toMatchObject({level:0,classLimit:0,featLimit:2,nextLevel:null});
});
