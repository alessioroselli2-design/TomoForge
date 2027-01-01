import {alchemistState,brewElixir,consumeElixir,elixirInfo,elixirAC,elixirSpeed,elixirSelf,cannonState,createCannon,activateCannons,ballistaFacts,cannonDamage,explodeCannon,engraveFirearm,cannonCover,repairCannon,specialtyTrainingOptions,learnSpecialtyTool,specialtyTools} from "./artificerSpecialties";
import {classState,classContext} from "./classFeatures";
import {nextRound,activateSpell,grantedFreeSpell,resolveSpellHealing} from "./characterLivingCards";
import {restGame} from "./characterPlay";
import {combatArmorClass} from "./warMagic";
import {resolveDamageEvent} from "./advancedClassRules";
import {resolveCheck} from "./checkRules";
import {recordClassAttack} from "./combatActions";
import {resolveSpellDamage} from "./spellDamageRules";
import {trainingGroups} from "./proficiencyRules";
const merge=(a,p)=>({...a,...p}),round=a=>merge(a,nextRound(a));
const a={classe:"Artefice",sottoclasse:"Alchimista",livello:15,regolamento:"2014",int:18,for:14,des:12,cos:14,punti_ferita:75,pf_attuali:30,classe_armatura:15,velocita:"9",equipaggiamento:["Strumenti da Alchimista","Fiala","Fiala","Fiala","Mazza"],slot_incantesimi:[{livello:1,totale:4,usati:0,recupero:"lungo"}]};
const rested=merge(a,{privilegi_classe_gioco:{...classState(a),long:true}});
const art={...a,sottoclasse:"Artigliere",equipaggiamento:["Strumenti da Intagliatore","Bacchetta"],trucchetti:["Riparare"]};
const spell=(name,livello,other={})=>({id:name,type:"spell",name,attributes:{livello,tempo_lancio:"1 azione",durata:"Istantanea",concentrazione:"No",classi:["Artefice"],...other}});
const fire=spell("Dardo di Fuoco",0,{tipi_danno:["fuoco"],danno_dadi_verificati:{count:1,sides:10,up:0,fixed:0,mode:"attack"}}),heal=spell("Cura Ferite",1),greater=spell("Guarigione",6),lesser=spell("Ristorare Inferiore",2),mending=spell("Riparare",0,{tempo_lancio:"1 minuto"});
const catalog={edition:"2014",classes:[{name:"Artefice",source:{edition:"2014"},progression:[]}],baseSpells:[fire,heal,greater,lesser,mending],baseSpellAccess:[{name:fire.name,spellLevel:0,classes:["artificer"]},{name:heal.name,spellLevel:1,classes:["artificer"]},{name:mending.name,spellLevel:0,classes:["artificer"]}],weapons:[{id:"m",name:"Mazza",category:"semplice_mischia",damageDice:"1d6",damageType:"contundente",source:{edition:"2014"}}]};
test("Alchemist uses class level not total, actual flask and tools, rolled free elixirs and additional slot",()=>{
 let b=merge(rested,brewElixir(rested,{mode:"free",die:1}));
 b=merge(b,brewElixir(b,{mode:"free",die:3}));b=merge(b,brewElixir(b,{mode:"free",die:4}));
 expect(elixirInfo(b)).toMatchObject({free:0,flasks:0});
 expect(()=>brewElixir(b,{mode:"free",die:2})).toThrow();
 expect(()=>brewElixir({...rested,livello:3,equipaggiamento:["Fiala"]},{mode:"free",die:1})).toThrow();
 const c=merge(b,consumeElixir(b,{id:1,target:"Me",self:true,healingRoll:6,tempRoll:7}));
 expect(c.pf_attuali).toBe("40");expect(c.pf_temporanei).toBe("11");expect(c.turno_gioco.action).toBe(true);
 expect(()=>brewElixir(c,{mode:"slot",kind:"flight",slot:0})).toThrow();
 const d=merge(round(c),brewElixir(round(c),{mode:"slot",kind:"flight",slot:0}));
 expect(d.slot_incantesimi[0].usati).toBe(1);expect(elixirInfo(d).state.elixirs.map(r=>r.kind)).toEqual(["resilience","boldness","flight"]);
});
test("Resilience and Boldness apply to real AC and saving throw; rest clears elixirs",()=>{
 let b=merge(rested,brewElixir(rested,{mode:"free",die:3}));
 b=merge(b,brewElixir(b,{mode:"free",die:4}));
 b=merge(b,consumeElixir(b,{id:1,target:"Me",self:true,tempRoll:4}));
 expect(combatArmorClass(b)).toBe(16);b=round(b);b=merge(b,consumeElixir(b,{id:2,target:"Me",self:true,tempRoll:2}));
 expect(b.pf_temporanei).toBe("8");
 expect(()=>resolveCheck(b,{kind:"save",ability:"des",roll:10})).toThrow(/Audacia/);
 expect(resolveCheck(b,{kind:"save",ability:"des",roll:10,elixirDie:4}).total).toBe(15);
 const attack=recordClassAttack(round(b),classContext(b),catalog,{weaponId:"m",mode:"melee",roll:"normal",outcome:"hit",naturalRoll:10,target:"other",nearbyEnemy:false,elixirDie:3});
 expect(attack.turno_gioco.attacks[0].attackTotalModifier).toBeGreaterThanOrEqual(5);
 const c=merge(b,restGame(b,"lungo"));expect(alchemistState(c).effects).toEqual([]);expect(elixirInfo(c).free).toBe(3);expect(combatArmorClass(c)).toBe(15);
});
test("Swiftness expires after time; external drink does not spend the actor action; chemical immunity and resistance",()=>{
 let b=merge(rested,brewElixir(rested,{mode:"free",die:2}));b=merge(b,consumeElixir(b,{id:1,target:"A",externalDrink:true,tempRoll:5}));
 expect(b.turno_gioco).toBeUndefined();expect(b.alchimista_gioco.effects[0]).toMatchObject({target:"A",remaining:600});
 expect(elixirSelf(b,"swiftness")).toBe(false);expect(elixirSpeed(b)).toBe(0);
 expect(resolveDamageEvent(a,{amount:11,kind:"other",type:"Acido"}).damage).toBe(5);
});
test("Alchemical Savant affects one actual spell roll; free Heal beyond artificer slot cap",()=>{
 expect(resolveSpellDamage(a,fire,0,{catalog,damageOutcome:"hit",damageRolls:[5,5,5],artificerFocus:"alchemist"}).total).toBe(19);
 expect(resolveSpellHealing(a,heal,1,{catalog,healTarget:"self",healRoll:5,artificerFocus:"alchemist"}).amount).toBe(13);
 expect(grantedFreeSpell(a,greater,{catalog})).toMatchObject({available:1,tools:true});
 expect(grantedFreeSpell(a,lesser,{catalog})).toMatchObject({available:4});
 const p=activateSpell(a,greater,{catalog,slot:"free",specialCast:true,freeFeature:"alchemist-heal",id:"free",healTarget:"self",healClass:"artificer"});
 expect(p.pf_attuali).toBe("75");expect(p.slot_incantesimi).toBeUndefined();
 expect(grantedFreeSpell(merge(a,p),greater,{catalog}).available).toBe(0);
 expect(()=>activateSpell(a,greater,{catalog,slot:"auto",id:"bad"})).toThrow();
 expect(()=>activateSpell({...a,equipaggiamento:[]},greater,{catalog,slot:"free",specialCast:true,freeFeature:"alchemist-heal",id:"free"})).toThrow();
});
const make=(actor,kind,mode="free")=>merge(actor,createCannon(actor,{kind,size:"tiny",legs:true,mode,slot:0,space:true,distance:1.5}));
test("Artillerist creates at most two at class level 15, one free; one bonus activates two distinct cannons",()=>{
 let b=make(art,"ballista");expect(cannonState(b).cannons[0]).toMatchObject({hp:75,remaining:600});b=round(b);
 expect(()=>make(b,"protector")).toThrow();b=make(b,"protector","slot");
 expect(b.slot_incantesimi[0].usati).toBe(1);expect(()=>make(round(b),"flame","slot")).toThrow();
 const p=activateCannons(b,[{id:1,distance:18,move:4.5,roll:30,targets:[{name:"Orco",distance:36,natural:20,ac:99-50,creature:true,push:1.5}]},{id:2,distance:18,roll:7,targets:[{name:"Me",self:true,distance:3,chosen:true}]}]);
 expect(p.turno_gioco.bonus).toBe(true);expect(p.pf_temporanei).toBe("11");expect(p.artigliere_gioco.last[0].targets[0]).toMatchObject({critical:true,damage:30,push:1.5});
 expect(p.artigliere_gioco.cannons[1].temporary).toBe(11);expect(cannonCover(b,[{id:2,distance:3}])).toBe(2);
 expect(()=>activateCannons(merge(b,p),[{id:1,distance:1,roll:5,targets:[]}])).toThrow();
});
test("Cannon damage uses immunity, repair advances ten rounds, explosion and long rest clear",()=>{
 let b=make(art,"flame");b=round(b);
 const f=activateCannons(b,[{id:1,distance:5,roll:21,targets:[{name:"A",distance:4.5,inCone:true,save:15,mod:5},{name:"B",distance:4.5,inCone:true,save:2,mod:1}]}]);
 expect(f.artigliere_gioco.last[0].targets.map(x=>x.damage)).toEqual([10,21]);
 b=merge(b,cannonDamage(b,{id:1,amount:20,type:"Psichico"}));expect(cannonState(b).cannons[0].hp).toBe(75);
 b=merge(b,cannonDamage(b,{id:1,amount:20,type:"Fuoco"}));expect(cannonState(b).cannons[0].hp).toBe(55);
 b=merge(b,repairCannon(b,{id:1,roll:9,touch:true,completed:true,card:mending,catalog}));
 expect(cannonState(b).cannons[0]).toMatchObject({hp:64,remaining:589});
 const p=explodeCannon(b,{id:1,distance:18,roll:15,targets:[{name:"A",distance:6,save:20,mod:0}]});
 expect(p.artigliere_gioco.cannons).toHaveLength(0);expect(p.artigliere_gioco.last[0].targets[0].damage).toBe(7);
 expect(cannonState(merge(b,restGame(b,"lungo")))).toMatchObject({usedFree:false,cannons:[]});
});
test("Engraved focus and explicit spell class, real d8; proficiencies and substitute tool choice",()=>{
 const b=merge(art,{privilegi_classe_gioco:{...classState(art),long:true},strumenti:["Strumenti da Intagliatore"]});
 const c=merge(b,engraveFirearm(b,"inventory:1"));
 expect(resolveSpellDamage(c,fire,0,{catalog,damageOutcome:"hit",damageRolls:[5,5,5],artificerFocus:"firearm",firearmRoll:7}).total).toBe(22);
 const adept={...c,talenti:[{nome:"Adepto Elementale",elemento:"fuoco"}]};
 expect(resolveSpellDamage(adept,fire,0,{catalog,damageOutcome:"hit",damageRolls:[1,5,5],artificerFocus:"firearm",firearmRoll:1})).toMatchObject({total:14,onesAdjusted:2,additionalAdeptDice:{focus:1}});

 expect(()=>resolveSpellDamage(c,fire,0,{catalog,damageOutcome:"hit",damageRolls:[5,5,5],artificerFocus:"firearm",firearmRoll:9})).toThrow();
 expect(specialtyTrainingOptions(c)).toContain("Strumenti da Fabbro");const d=merge(c,learnSpecialtyTool(c,"Strumenti da Fabbro"));
 expect(specialtyTools(d)).toEqual(["Strumenti da Intagliatore","Strumenti da Fabbro"]);
 expect(trainingGroups(d).find(r=>r.label==="Strumenti").values).toContain("Strumenti da Fabbro");
});
test("Multiclass uses individual artificer level; total level never unlocks level 9 or 15 clauses",()=>{
 const mixed={...rested,livello:15,multiclasse:true,livelli_classi:[{classe:"Artefice",livello:5,sottoclasse:"Alchimista"},{classe:"Guerriero",livello:10,sottoclasse:"Campione"}]};
 expect(elixirInfo(mixed)).toMatchObject({level:5,free:1});
 expect(grantedFreeSpell(mixed,lesser,{catalog})).toBeNull();
 const b={...mixed,sottoclasse:"Artigliere",equipaggiamento:["Strumenti da Intagliatore"],livelli_classi:[{classe:"Artefice",livello:5,sottoclasse:"Artigliere"},{classe:"Guerriero",livello:10,sottoclasse:"Campione"}]};
 const p=make(b,"protector");expect(p.artigliere_gioco.cannons[0].hp).toBe(25);expect(()=>make(round(p),"flame","slot")).toThrow();
});

test("Force Ballista actual independent d20, known cover and force defense, optional push",()=>{
 const base={name:"Orco",distance:36,natural:10,ac:18,creature:true};
 expect(ballistaFacts(art,{...base,cover:"half"},12)).toMatchObject({hit:false,damage:0,push:0});
 expect(ballistaFacts(art,{...base,natural:20,defense:"resistant",push:1},31)).toMatchObject({hit:true,critical:true,raw:31,damage:15,push:1});
 expect(ballistaFacts(art,{...base,natural:20,defense:"immune",push:0},30)).toMatchObject({hit:true,damage:0,push:0});
 expect(ballistaFacts(art,{...base,natural:20,defense:"vulnerable"},30).damage).toBe(60);
 expect(()=>ballistaFacts(art,{...base,cover:"full"},0)).toThrow(/copertura/);
 expect(()=>ballistaFacts(art,{...base,natural:1,push:1},0)).toThrow(/spingere/);
 expect(()=>ballistaFacts(art,{...base,natural:20,creature:false,push:1},30)).toThrow();
});
test("Artillerist Warlock spell sniper, Devil Sight, Gunner and two cannons share Lucky pool; no cast or extra bonus",()=>{
 const {multiclassComposition,classFeatures,featurePool,adjustClassPool}=require("./classFeatures");
 let b={...art,...multiclassComposition([{classe:"Artefice",livello:15,sottoclasse:"Artigliere"},{classe:"Warlock",livello:2}]),livello:17,suppliche_conosciute:["devil"],talenti:["Fortunato","Pistolero","Cecchino Magico"]};
 b=make(b,"ballista");b=round(b);b=make(b,"ballista","slot");b=round(b);
 const r={name:"Orco",distance:30,natural:12,ac:20,creature:true,cover:"half",unseenTarget:true,darknessOnly:true,darknessDistance:30,adjacentThreat:true};
 expect(ballistaFacts(b,r,12)).toMatchObject({mode:"normal",hit:true,effectiveAC:20});
 expect(ballistaFacts(b,{...r,darknessOnly:false,second:1},0)).toMatchObject({mode:"disadvantage",hit:false});
 const events=[{id:1,distance:12,roll:30,targets:[{...r,natural:1,lucky:{extra:20,choice:"extra"},defense:"resistant",push:.5}]},{id:2,distance:12,roll:0,targets:[{...r,natural:1,lucky:{opposingLuck:true}}]}];
 const f=classFeatures(b).find(x=>x.id==="lucky"),p=activateCannons(b,events),after=merge(b,p);
 expect(featurePool(after,f).used).toBe(2);expect(p.turno_gioco).toMatchObject({bonus:true,action:false});expect(p.slot_incantesimi).toBeUndefined();
 expect(p.artigliere_gioco.last.map(x=>x.targets[0])).toMatchObject([{natural:20,damage:15,push:.5,lucky:{extra:20}},{natural:1,damage:0,push:0,lucky:{opposingLuck:true}}]);
 expect(()=>activateCannons({...b,...adjustClassPool(b,f,2)},events)).toThrow(/Punto fortuna/);
 expect(()=>activateCannons(after,events)).toThrow();
 expect(cannonState(after).last).toEqual(p.artigliere_gioco.last);
});
test("Cannon cone and explosion use creature-specific saves, cover and actual damage defense",()=>{
 let b=round(make(art,"flame"));
 const targets=[{name:"A",distance:3,inCone:true,save:12,mod:2,cover:"half",defense:"resistant"},{name:"B",distance:3,inCone:true,cover:"full"},{name:"C",distance:3,inCone:true,save:3,mod:0,defense:"immune"},{name:"D",distance:3,inCone:true,save:3,mod:0,defense:"vulnerable"}];
 const p=activateCannons(b,[{id:1,distance:5,roll:21,targets}]);
 expect(p.artigliere_gioco.last[0].targets).toMatchObject([{saveTotal:16,success:false,damage:10},{blocked:true,damage:0},{damage:0},{damage:42}]);
 const q=explodeCannon(b,{id:1,distance:5,roll:21,targets:targets.map(r=>({...r,cover:r.name==="A"?"three-quarters":r.cover}))});
 expect(q.artigliere_gioco.last[0].targets).toMatchObject([{saveTotal:19,success:true,damage:5},{blocked:true,damage:0},{damage:0},{damage:42}]);
});
