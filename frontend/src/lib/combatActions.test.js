import {resolveCheck} from "./checkRules";
import {restGame} from "./characterPlay";
import {recordDashAction,consumeTurnAction,advanceTurn} from "./turnActions";
import {chooseWarlockPact,conjurePactBlade,dismissPactBlade,pactBlade} from "./warlockPacts";
import {learnInvocation} from "./warlockInvocations";
import {shieldMasterShove,shieldMasterShoveAvailable,chargerAvailable,chargerShove,mageSlayerConcentration} from "./combatFeats";
import {sandboxCharacter,sandboxMultiCharacter,sandboxSpells,DEMO_CLASSES} from "./classSandbox";
import {classContext,gameClassContexts,classFeatures,multiclassComposition,featureBlock,applyClassFeature,featurePool} from "./classFeatures";
import {recordClassAttack,mobileTargets,resolveIncomingLucky,eligibleSneak,eligibleSmite,attackRemaining,smiteDice,sneakDice,bonusAttackOptions,pairedWeapons,attackLedger,rapidStrikeAvailable,rapidStrikePending} from "./combatActions";
import {powerAttackOptions,combatFeatReactionOptions,weaponProficient} from "./combatFeats";
import {nextRound} from "./characterLivingCards";
const source={title:"Manuale del Giocatore",edition:"2014",page:149};
const weapon=(name,category,finesse,thrown=false,twoHanded=false)=>({id:name,name,source,category,finesse,thrown,twoHanded,heavy:name==="Ascia Bipenne",properties:"Test"});
const catalog={edition:"2014",classes:[
 {name:"Ladro",source,progression:[{level:1,label:"Maestria, Attacco Furtivo"}]},
 {name:"Paladino",source,progression:[{level:2,label:"Punizione Divina"},{level:5,label:"Attacco Extra"}]},
 {name:"Monaco",source,progression:[{level:1,label:"Arti Marziali"},{level:5,label:"Attacco Extra"}]}],
 weapons:[weapon("Stocco","guerra_mischia",true),weapon("Spada Lunga","guerra_mischia",false),weapon("Arco Corto","semplice_distanza",false,false,true),weapon("Pugnale","semplice_mischia",true,true),weapon("Bastone Ferrato","semplice_mischia",false),weapon("Ascia Bipenne","guerra_mischia",false,false,true)],
 spells:[{name:"Dardo Incantato",attributes:{livello:1}},{name:"Palla di Fuoco",attributes:{livello:3}},{name:"Cura Ferite",attributes:{livello:1}}]};
const merge=(a,p)=>({...a,...p});
const hit=(a,id,fields={})=>merge(a,recordClassAttack(a,classContext(a),catalog,{weaponId:id,mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false,...fields}));
const block=(a,id)=>featureBlock(a,classFeatures(a).find(f=>f.id===id),[],catalog);
const use=(a,id,input={})=>merge(a,applyClassFeature(a,id,{...input,catalog}));
test("demo profiles all 13 classes are independent, resettable and require no card identifier",()=>{
 expect(DEMO_CLASSES).toHaveLength(13);
 for(const name of DEMO_CLASSES){const a=sandboxCharacter(name,5);expect(a.classe).toBe(name);expect(a.livello).toBe(5);expect(a.id).toBeUndefined();expect(classFeatures(a).length).toBeGreaterThan(0);}
 const first=sandboxCharacter("Paladino");first.slot_incantesimi[0].usati=1;
 expect(sandboxCharacter("Paladino").slot_incantesimi[0].usati).toBe(0);
 expect(sandboxSpells(sandboxCharacter("Mago",1),catalog).map(s=>s.name)).toEqual(["Dardo Incantato"]);
});
test("rogue uses actual hit, weapon, normal/advantage/disadvantage and nearby enemy; once per turn",()=>{
 let a=sandboxCharacter("Ladro",5);
 expect(block(a,"sneak")).toMatch(/Nessun colpo/);
 expect(block(hit(a,"Spada Lunga",{roll:"advantage"}),"sneak")).toMatch(/Nessun colpo/);
 expect(block(hit(a,"Stocco",{outcome:"miss",roll:"advantage"}),"sneak")).toMatch(/Nessun colpo/);
 expect(block(hit(a,"Stocco",{roll:"disadvantage",nearbyEnemy:true}),"sneak")).toMatch(/Nessun colpo/);
 expect(block(hit(a,"Stocco"),"sneak")).toMatch(/Nessun colpo/);
 a=hit(a,"Stocco",{nearbyEnemy:true,outcome:"critical"});expect(eligibleSneak(a)).toBe(true);expect(sneakDice(a,5)).toBe(6);
 a=use(a,"sneak");expect(block(a,"sneak")).toMatch(/Già utilizzato/);
 a=merge(a,nextRound(a));expect(eligibleSneak(a)).toBe(false);expect(block(a,"sneak")).toMatch(/Nessun colpo/);
});
test("smite consumes exactly one slot on one melee weapon hit; new hit allowed, critical/undead dice correct",()=>{
 let p=sandboxCharacter("Paladino",5);
 expect(block(hit(p,"Arco Corto",{mode:"ranged"}),"smite")).toMatch(/Nessun colpo/);
 expect(block(hit(p,"unarmed"),"smite")).toMatch(/Nessun colpo/);
 p=hit(p,"Spada Lunga",{outcome:"critical",target:"undead"});expect(smiteDice(eligibleSmite(p)[0],1)).toBe(6);
 p=use(p,"smite",{slot:0,attack:0});expect(p.slot_incantesimi[0].usati).toBe(1);expect(eligibleSmite(p)).toHaveLength(0);
 expect(()=>use(p,"smite",{slot:0,attack:0})).toThrow();
 expect(attackRemaining(p,classContext(p),catalog)).toBe(1);
 p=hit(p,"Spada Lunga");p=use(p,"smite",{slot:0,attack:1});expect(p.slot_incantesimi[0].usati).toBe(2);
 expect(attackRemaining(p,classContext(p),catalog)).toBe(0);expect(()=>hit(p,"Spada Lunga")).toThrow();
});
test("monk imported weapons, armor/shield and bonus action enforce martial arts",()=>{
 let m=sandboxCharacter("Monaco",5);
 expect(block(hit(m,"Ascia Bipenne"),"martial")).toMatch(/Serve un attacco/);
 expect(block(hit(m,"Arco Corto",{mode:"ranged"}),"martial")).toMatch(/Serve un attacco/);
 const armored={...m,equipaggiamento_attivo:{armor:{name:"Armatura di cuoio",type:"armor",card_id:"demo-armor"}}};
 expect(block(hit(armored,"Bastone Ferrato"),"martial")).toMatch(/armatura/);
 m=hit(m,"Bastone Ferrato");expect(block(m,"martial")).toBe("");m=use(m,"martial");expect(m.turno_gioco.bonus).toBe(true);expect(block(m,"martial")).toMatch(/già utilizzata/);
});
test("missing sources or unowned weapon do not allow fabricated attacks",()=>{
 const a=sandboxCharacter("Ladro",5);expect(()=>hit(a,"Ascia Bipenne")).toThrow(/equipaggiamento/);
 expect(()=>recordClassAttack(a,classContext(a),null,{})).toThrow();
 expect(()=>hit({...a,pf_attuali:0},"Stocco",{roll:"advantage"})).toThrow(/incapacitato/);
});

test("rogue/fighter Extra Attack does not increase Sneak Attack, Action Surge adds one attack action not infinite attacks",()=>{
 const multiCatalog={...catalog,classes:[...catalog.classes,{name:"Guerriero",source,progression:[{level:2,label:"Azione Impetuosa"},{level:5,label:"Attacco Extra"}]}]};
 let a=sandboxMultiCharacter("Ladro",3,5);
 const context=()=>gameClassContexts(a).find(c=>c.id==="rogue");
 const attack=()=>{a=merge(a,recordClassAttack(a,context(),multiCatalog,{weaponId:"Stocco",mode:"melee",roll:"advantage",outcome:"hit",target:"other",nearbyEnemy:false}));};
 expect(attackRemaining(a,context(),multiCatalog)).toBe(2);
 attack();expect(sneakDice(a,context().level)).toBe(2);
 a=merge(a,applyClassFeature(a,"sneak",{catalog:multiCatalog}));
 attack();expect(attackRemaining(a,context(),multiCatalog)).toBe(0);
 a=merge(a,applyClassFeature(a,"surge",{}));
 expect(attackRemaining(a,context(),multiCatalog)).toBe(2);
 attack();expect(a.turno_gioco.extraAction).toBe(false);attack();
 expect(attackRemaining(a,context(),multiCatalog)).toBe(0);
 expect(()=>attack()).toThrow();
 expect(()=>applyClassFeature(a,"sneak",{catalog:multiCatalog})).toThrow(/Già utilizzato/);
});

test("two held light melee weapons enable exactly one different held weapon bonus attack",()=>{
 const c={...catalog,weapons:catalog.weapons.map(w=>w.name==="Pugnale"?{...w,light:true}:w).concat({...weapon("Spada Corta","guerra_mischia",true),light:true})};
 const pair={main:{card_id:"p",name:"Pugnale",type:"weapon"},off:{card_id:"s",name:"Spada Corta",type:"weapon"}};
 let a={...sandboxCharacter("Ladro",5),equipaggiamento_attivo:pair};
 const record=(id,fields={})=>merge(a,recordClassAttack(a,classContext(a),c,{weaponId:id,mode:"melee",roll:"advantage",outcome:"hit",target:"other",nearbyEnemy:false,...fields}));
 expect(bonusAttackOptions(a,classContext(a),c)).toEqual([]);
 expect(pairedWeapons(a,classContext(a),c).map(w=>w.name)).toEqual(["Pugnale","Spada Corta"]);
 a=record("Pugnale",{outcome:"miss"});
 expect(bonusAttackOptions(a,classContext(a),c).find(r=>r.key==="two-weapon").weaponIds).toEqual(["Spada Corta"]);
 expect(()=>record("Pugnale",{channel:"bonus",bonusFeature:"two-weapon"})).toThrow(/arma/);
 a=record("Spada Corta",{channel:"bonus",bonusFeature:"two-weapon"});
 expect(a.turno_gioco.bonus).toBe(true);
 expect(eligibleSneak(a)).toBe(true);
 expect(bonusAttackOptions(a,classContext(a),c)).toEqual([]);
 expect(()=>record("Spada Corta",{channel:"bonus",bonusFeature:"two-weapon"})).toThrow();
});
test("Dual Wielder removes light property requirement, not the held melee weapon requirement",()=>{
 let a={...sandboxCharacter("Ladro",5),equipaggiamento_attivo:{main:{card_id:"1",name:"Stocco",type:"weapon"},off:{card_id:"2",name:"Spada Lunga",type:"weapon"}}};
 expect(pairedWeapons(a,classContext(a),catalog)).toHaveLength(0);
 a={...a,talenti:["Combattente a Due Armi"]};
 expect(pairedWeapons(a,classContext(a),catalog)).toHaveLength(2);
 a={...a,equipaggiamento_attivo:{...a.equipaggiamento_attivo,off:{card_id:"3",name:"Arco Corto",type:"weapon"}}};
 expect(pairedWeapons(a,classContext(a),catalog)).toHaveLength(0);
});
test("Flurry of Blows consumes one ki and one bonus action for exactly two recorded unarmed attacks",()=>{
 let a=hit(sandboxCharacter("Monaco",5),"Bastone Ferrato");
 const pool=()=>featurePool(a,classFeatures(a).find(f=>f.id==="ki")).available;
 const flurry=()=>hit(a,"unarmed",{channel:"bonus",bonusFeature:"flurry"});
 expect(pool()).toBe(5);
 a=flurry();expect(pool()).toBe(4);expect(a.turno_gioco.bonusAttack.remaining).toBe(1);
 a=flurry();expect(pool()).toBe(4);expect(a.turno_gioco.bonusAttack).toBeUndefined();
 expect(attackLedger(a).filter(r=>r.bonusFeature==="flurry")).toHaveLength(2);
 expect(()=>flurry()).toThrow();
 a=merge(a,nextRound(a));expect(bonusAttackOptions(a,classContext(a),catalog)).toEqual([]);
});
test("starting a flurry from the privilege reserves both strikes without charging a second ki",()=>{
 let a=hit(sandboxCharacter("Monaco",5),"Bastone Ferrato");
 a=use(a,"ki",{choice:"Raffica di Colpi"});
 expect(a.turno_gioco.bonusAttack.remaining).toBe(2);
 a=hit(a,"unarmed",{channel:"bonus",bonusFeature:"flurry"});
 a=hit(a,"unarmed",{channel:"bonus",bonusFeature:"flurry"});
 expect(featurePool(a,classFeatures(a).find(f=>f.id==="ki")).available).toBe(4);
 expect(a.turno_gioco.bonusAttack).toBeUndefined();
});

const featCatalog={...catalog,classes:[...catalog.classes,{name:"Guerriero",source,progression:[{level:5,label:"Attacco Extra"}]}],
 weapons:[...catalog.weapons,{...weapon("Alabarda","guerra_mischia",false,false,true),heavy:true},{...weapon("Lancia","semplice_mischia",false,true),properties:"Lancio, Versatile"},{...weapon("Balestra a Mano","guerra_distanza",false),properties:"Leggera, Ricarica, Munizioni"}]};
const combatant=(talents,main="Ascia Bipenne",off=null,level=5)=>({...sandboxCharacter("Guerriero",level),talenti:talents,equipaggiamento:["Ascia Bipenne","Stocco","Alabarda","Lancia","Balestra a Mano","Arco Corto"],equipaggiamento_attivo:{main:{card_id:"main",name:main,type:"weapon"},...(off?{off:{card_id:"off",name:off,type:"weapon"}}:{})}});
const recordFeat=(a,id,fields={})=>merge(a,recordClassAttack(a,classContext(a),featCatalog,{weaponId:id,mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false,...fields}));
test("Great Weapon Master uses a proficient heavy melee weapon and grants only one bonus attack after an actual qualifying hit",()=>{
 let a=combatant(["Maestro D’Armi Possenti"]);
 const axe=featCatalog.weapons.find(w=>w.name==="Ascia Bipenne"),rapier=featCatalog.weapons.find(w=>w.name==="Stocco");
 expect(weaponProficient(a,axe)).toBe(true);
 expect(powerAttackOptions(a,axe,"melee")).toEqual(["great-weapon-master"]);
 expect(powerAttackOptions(a,rapier,"melee")).toEqual([]);
 expect(()=>recordFeat(a,"Stocco",{powerAttack:"great-weapon-master"})).toThrow(/non consentito/);
 a=recordFeat(a,"Ascia Bipenne",{powerAttack:"great-weapon-master",outcome:"critical"});
 expect(attackLedger(a)[0]).toMatchObject({attackModifier:-5,damageBonus:10,outcome:"critical"});
 expect(bonusAttackOptions(a,classContext(a),featCatalog).some(f=>f.key==="great-weapon-master")).toBe(true);
 a=recordFeat(a,"Ascia Bipenne",{channel:"bonus",bonusFeature:"great-weapon-master"});
 expect(a.turno_gioco.bonus).toBe(true);
 expect(bonusAttackOptions(a,classContext(a),featCatalog)).toEqual([]);
 const miss=recordFeat(combatant(["Maestro D’Armi Possenti"]),"Ascia Bipenne",{powerAttack:"great-weapon-master",outcome:"miss"});
 expect(attackLedger(miss)[0].damageBonus).toBe(0);
 expect(bonusAttackOptions(miss,classContext(miss),featCatalog)).toEqual([]);
 expect(()=>recordFeat(combatant(["Maestro D’Armi Possenti"]),"Ascia Bipenne",{targetDropped:true,outcome:"miss"})).toThrow(/mancato/);
 expect(()=>recordFeat(combatant(["Maestro D’Armi Possenti"]),"Ascia Bipenne",{targetDropped:true,targetCreature:false,outcome:"hit"})).toThrow(/creatura/);
 const dropped=recordFeat(combatant(["Maestro D’Armi Possenti"]),"Ascia Bipenne",{targetDropped:true,targetCreature:true,outcome:"hit"});expect(bonusAttackOptions(dropped,classContext(dropped),featCatalog).some(f=>f.key==="great-weapon-master")).toBe(true);
});
test("Sharpshooter only removes long-range and cover penalties and still validates proficiency and result",()=>{
 let a=combatant(["Tiratore Scelto"],"Arco Corto");
 a=recordFeat(a,"Arco Corto",{mode:"ranged",rangeBand:"long",cover:"three-quarters",powerAttack:"sharpshooter",adjacentThreat:true});
 expect(attackLedger(a)[0]).toMatchObject({roll:"disadvantage",attackModifier:-5,damageBonus:10});
 expect(attackLedger(a)[0].coverBonus).toBeUndefined();
 expect(()=>recordFeat(combatant(["Tiratore Scelto"],"Arco Corto"),"Arco Corto",{mode:"ranged",cover:"full"})).toThrow(/totale/);
 const plain=recordFeat(combatant([],"Arco Corto"),"Arco Corto",{mode:"ranged",rangeBand:"long",cover:"half",roll:"advantage"});
 expect(attackLedger(plain)[0]).toMatchObject({roll:"normal",coverBonus:2});
});
test("Polearm Master checks the held polearm and locks remaining strikes in the qualifying action",()=>{
 let a=combatant(["Maestro delle Armi su Asta"],"Alabarda");
 expect(combatFeatReactionOptions(a,classContext(a),featCatalog).find(o=>o.key==="enter").weaponIds).toEqual(["Alabarda"]);
 a=recordFeat(a,"Alabarda");
 expect(bonusAttackOptions(a,classContext(a),featCatalog).find(o=>o.key==="polearm-master").weaponIds).toEqual(["Alabarda"]);
 a=recordFeat(a,"Alabarda",{channel:"bonus",bonusFeature:"polearm-master",outcome:"critical"});
 expect(attackLedger(a)[1]).toMatchObject({damageDice:"2d4",damageType:"contundente"});
 expect(()=>recordFeat(a,"Stocco")).toThrow(/soltanto/);
 expect(()=>recordFeat(a,"Alabarda")).not.toThrow();
 const mixed=recordFeat(recordFeat(combatant(["Maestro delle Armi su Asta"],"Alabarda"),"Alabarda"),"Stocco");
 expect(bonusAttackOptions(mixed,classContext(mixed),featCatalog).some(r=>r.key==="polearm-master")).toBe(false);
});
test("Crossbow Expert uses a one-handed attack, the held hand crossbow and a free hand",()=>{
 let a=combatant(["Esperto di Balestre"],"Balestra a Mano");
 a=recordFeat(a,"Balestra a Mano",{mode:"ranged",adjacentThreat:true});
 expect(attackLedger(a)[0].oneHanded).toBe(true);
 expect(attackLedger(a)[0].roll).toBe("normal");
 expect(bonusAttackOptions(a,classContext(a),featCatalog).find(r=>r.key==="crossbow-expert").weaponIds).toEqual(["Balestra a Mano"]);
 expect(recordFeat(a,"Balestra a Mano",{mode:"ranged",channel:"bonus",bonusFeature:"crossbow-expert"}).turno_gioco.bonus).toBe(true);
 const blocked=recordFeat(combatant(["Esperto di Balestre"],"Balestra a Mano","Stocco"),"Stocco");
 expect(bonusAttackOptions(blocked,classContext(blocked),featCatalog).some(r=>r.key==="crossbow-expert")).toBe(false);
});
test("Sentinel stops movement for opportunity attacks but not the separate reaction to an ally being attacked",()=>{
 const a=combatant(["Sentinella"],"Stocco");
 const stopped=recordFeat(a,"Stocco",{channel:"reaction",reactionOutside:true,reactionTrigger:"disengage"});
 expect(attackLedger(stopped)[0].targetSpeedZero).toBe(true);
 expect(()=>recordFeat(stopped,"Stocco",{channel:"reaction",reactionOutside:true})).toThrow(/Reazione/);
 const ally=recordFeat(a,"Stocco",{channel:"reaction",reactionOutside:true,reactionTrigger:"ally-attacked"});
 expect(attackLedger(ally)[0].targetSpeedZero).toBeUndefined();
 expect(()=>recordFeat(combatant([],"Stocco"),"Stocco",{channel:"reaction",reactionOutside:true,reactionTrigger:"ally-attacked"})).toThrow(/non disponibile/);
});

test("Shield Master shove uses one bonus action only after the actual Attack action, with an equipped shield and a valid target",()=>{
 const a=combatant(["Maestro Degli Scudi"],"Stocco");
 const dyn={status:"ready",rows:[{kind:"shield",slot:"off",shield:2}]};
 const event={distance:1.5,sizeDifference:1,outcome:"prone"};
 expect(shieldMasterShoveAvailable(a,dyn)).toBe(false);
 const attacked=recordFeat(a,"Stocco");
 expect(shieldMasterShoveAvailable(attacked,dyn)).toBe(true);
 expect(()=>shieldMasterShove(attacked,dyn,{...event,distance:3})).toThrow();
 expect(()=>shieldMasterShove(attacked,dyn,{...event,sizeDifference:2})).toThrow();
 const done=merge(attacked,shieldMasterShove(attacked,dyn,event));
 expect(done.turno_gioco).toMatchObject({bonus:true,shieldShove:"prone"});
 expect(shieldMasterShoveAvailable(done,dyn)).toBe(false);
 expect(shieldMasterShoveAvailable(attacked,{status:"ready",rows:[]})).toBe(false);
});

test("Conjured pact weapon is verified, magical and proficient; creating it consumes an action and requires a free hand",()=>{
 const a={...sandboxCharacter("Warlock",5),equipaggiamento:["Stocco"],equipaggiamento_attivo:{}};
 const cat={...featCatalog,classes:[...featCatalog.classes,{name:"Warlock",source,progression:[{level:3,label:"I Doni del Patto"}]}],invocations:[{key:"thirsting-blade",source},{key:"improved-pact-weapon",source}]};
 let c=merge(a,chooseWarlockPact(a,cat,"blade"));
 expect(()=>conjurePactBlade(c,cat,"Arco Corto","main")).toThrow();
 expect(()=>conjurePactBlade({...c,equipaggiamento_attivo:{main:{card_id:"ordinary",type:"weapon",name:"Stocco"}}},cat,"Alabarda","main")).toThrow();
 c=merge(c,conjurePactBlade(c,cat,"Alabarda","main"));
 expect(c.turno_gioco.action).toBe(true);
 const w=pactBlade(c,cat);
 expect(w).toMatchObject({pactWeapon:true,name:"Alabarda",pactSlot:"main"});
 expect(weaponProficient(c,w)).toBe(true);
 expect(()=>conjurePactBlade(c,cat,"Stocco","off")).toThrow();
 c=merge(c,nextRound(c));
 const patch=recordClassAttack(c,classContext(c),cat,{weaponId:w.id,mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false,grip:"two"});
 expect(attackLedger(merge(c,patch))[0]).toMatchObject({pactWeapon:true,magicalAttack:true});
 expect(pactBlade(merge(c,dismissPactBlade(c)),cat)).toBeNull();
});
test("Thirsting Blade allows two strikes only with the pact weapon and Improved Pact Weapon adds one to hit and damage",()=>{
 const a={...sandboxCharacter("Warlock",5),equipaggiamento:["Stocco"],equipaggiamento_attivo:{}};
 const cat={...featCatalog,classes:[...featCatalog.classes,{name:"Warlock",source,progression:[{level:3,label:"I Doni del Patto"}]}],invocations:[{key:"thirsting-blade",source},{key:"improved-pact-weapon",source}]};
 let c=merge(a,chooseWarlockPact(a,cat,"blade"));
 c=merge(c,learnInvocation(c,cat,"thirsting-blade"));
 c=merge(c,learnInvocation(c,cat,"improved-pact-weapon"));
 c=merge(c,conjurePactBlade(c,cat,"Alabarda","main"));c=merge(c,nextRound(c));
 const w=pactBlade(c,cat);
 const strike=(x,id,extra={})=>merge(x,recordClassAttack(x,classContext(x),cat,{weaponId:id,mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false,...extra}));
 expect(attackRemaining(c,classContext(c),cat)).toBe(2);
 const ordinary=strike(c,"Stocco");expect(attackRemaining(ordinary,classContext(ordinary),cat)).toBe(0);
 c=strike(c,w.id,{grip:"two"});
 expect(attackLedger(c)[0]).toMatchObject({attackModifier:1,damageBonus:1,magicalAttack:true});
 expect(attackRemaining(c,classContext(c),cat)).toBe(1);
 expect(()=>strike(c,"Stocco")).toThrow(/solo con/);
 c=strike(c,w.id,{grip:"two",outcome:"miss"});
 expect(attackRemaining(c,classContext(c),cat)).toBe(0);
 expect(attackLedger(c)[1].damageBonus).toBe(0);
});

test("An attuned Repeating Shot infusion removes the need for a free ammunition hand, but an unattuned infusion does not",()=>{
 let a={...combatant(["Esperto di Balestre"],"Balestra a Mano","Stocco"),...multiclassComposition([{classe:"Guerriero",livello:5},{classe:"Artefice",livello:2}])};
 const infusion={key:"colpo ripetuto",name:"Colpo Ripetuto",target:"main",item:"Balestra a Mano",attune:true,attuned:true};
 a={...a,infusioni_artefice:{version:1,known:[infusion.key],active:[infusion],replacedAt:0}};
 const ctx=gameClassContexts(a)[0];
 const attacked=merge(a,recordClassAttack(a,ctx,featCatalog,{weaponId:"Stocco",mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false}));
 expect(bonusAttackOptions(attacked,ctx,featCatalog).some(f=>f.key==="crossbow-expert")).toBe(true);
 const unattuned={...attacked,infusioni_artefice:{...a.infusioni_artefice,active:[{...infusion,attuned:false}]}};
 expect(bonusAttackOptions(unattuned,ctx,featCatalog).some(f=>f.key==="crossbow-expert")).toBe(false);
});

test("Savage Attacker rerolls only weapon dice, preserves the chosen total, and tracks separate turns",()=>{
 const c={...featCatalog,weapons:featCatalog.weapons.map(w=>({...w,damageDice:w.name==="Ascia Bipenne"?"1d12":"1d8",damageType:"tagliente"}))};
 let a=combatant(["Aggressore Selvaggio"]);
 const strike=(x,extra={},id="Ascia Bipenne")=>merge(x,recordClassAttack(x,classContext(x),c,{weaponId:id,mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false,...extra}));
 const reroll={damageRolls:[3],savageRolls:[11],savageChoice:"second"};
 a=strike(a,reroll);const row=attackLedger(a)[0];
 expect(row.savageAttacker).toEqual({first:[3],second:[11],choice:"second"});
 expect(row.resolvedWeaponDamage).toBe(11+row.damageTotalModifier);
 expect(()=>strike(a,reroll)).toThrow(/Aggressore Selvaggio/);
 const external=strike(a,{...reroll,channel:"reaction",reactionOutside:true,savageChoice:"first"});
 expect(attackLedger(external)[1].resolvedWeaponDamage).toBe(3+row.damageTotalModifier);
 expect(()=>strike(combatant([]),reroll)).toThrow(/Aggressore Selvaggio/);
 expect(()=>strike(combatant(["Aggressore Selvaggio"]),{...reroll,mode:"ranged"},"Arco Corto")).toThrow(/Aggressore Selvaggio/);
 expect(()=>strike(combatant(["Aggressore Selvaggio"]),{...reroll,outcome:"miss"})).toThrow(/Aggressore Selvaggio/);
 expect(()=>strike(combatant(["Aggressore Selvaggio"]),{...reroll,savageRolls:[13]})).toThrow(/dadi effettivi/);
 expect(strike(merge(external,nextRound(external)),reroll).turno_gioco.attacks[0].savageAttacker.choice).toBe("second");
});

test("Charger requires an action Dash, consumes the bonus action, and only adds damage after enough straight movement",()=>{
 const a=combatant(["Carica"]),strike=(x,distance,outcome="hit")=>recordFeat(x,"Stocco",{channel:"bonus",bonusFeature:"charger",chargerDistance:distance,outcome});
 expect(chargerAvailable(a)).toBe(false);expect(()=>strike(a,3)).toThrow();
 expect(chargerAvailable(merge(a,consumeTurnAction(a,"bonus")))).toBe(false);
 const dashed=merge(a,recordDashAction(a));
 expect(chargerAvailable(dashed)).toBe(true);
 expect(()=>strike(dashed,"")).toThrow(/metri/);
 expect(attackLedger(strike(dashed,3))[0].damageBonus).toBe(5);
 expect(attackLedger(strike(dashed,2.5))[0].damageBonus).toBe(0);
 expect(attackLedger(strike(dashed,3,"miss"))[0].damageBonus).toBe(0);
 expect(chargerAvailable(strike(dashed,3))).toBe(false);
 expect(chargerAvailable(merge(dashed,nextRound(dashed)))).toBe(false);
 const event={straightDistance:3,distance:1.5,sizeDifference:1,outcome:"push"};
 const shoved=merge(dashed,chargerShove(dashed,event));
 expect(shoved.turno_gioco.chargerShove.pushed).toBe(3);
 expect(chargerAvailable(shoved)).toBe(false);
 expect(chargerShove(dashed,{...event,straightDistance:2}).turno_gioco.chargerShove.pushed).toBe(1.5);
 expect(()=>chargerShove(dashed,{...event,sizeDifference:2})).toThrow();
 expect(()=>chargerShove(dashed,{...event,pushMeters:4})).toThrow();
 expect(()=>chargerShove(dashed,{...event,distance:3})).toThrow();
});

test("Mage Slayer reaction uses the actual nearby spellcasting event and never counts as opportunity attack",()=>{
 const a=combatant(["Sterminatore di Maghi","Sentinella"],"Stocco");
 const event={channel:"reaction",reactionOutside:true,reactionTrigger:"mage-slayer",reactionDistance:1.5};
 expect(combatFeatReactionOptions(a,classContext(a),featCatalog).some(r=>r.key==="mage-slayer")).toBe(true);
 expect(()=>recordFeat(a,"Stocco",{...event,reactionDistance:2})).toThrow();
 expect(()=>recordFeat(a,"Stocco",{...event,reactionDistance:""})).toThrow();
 const c=recordFeat(a,"Stocco",{...event,targetConcentrating:true,targetDamage:25});
 expect(c.turno_gioco.reaction).toBe(true);expect(attackLedger(c)[0].targetSpeedZero).toBeUndefined();
 expect(attackLedger(c)[0].mageSlayerConcentration).toEqual({dc:12,mode:"disadvantage"});
 expect(()=>recordFeat(c,"Stocco",event)).toThrow();
 expect(mageSlayerConcentration(a,1)).toEqual({dc:10,mode:"disadvantage"});
 expect(mageSlayerConcentration(a,0)).toBeNull();
 expect(mageSlayerConcentration({...a,talenti:[]},25)).toBeNull();
 expect(()=>recordFeat({...a,talenti:[]},"Stocco",event)).toThrow();
});

test("Samurai Rapid Strike trades actual advantage for one more weapon attack against the same target once per turn",()=>{
 const data={...catalog,classes:[...catalog.classes,{name:"Guerriero",source,progression:[{level:5,label:"Attacco Extra"}]}]};
 const a={...sandboxCharacter("Guerriero",15),sottoclasse:"Samurai",equipaggiamento:["Stocco"]},event={weaponId:"Stocco",mode:"melee",roll:"advantage",outcome:"hit",target:"other",nearbyEnemy:false};
 const strike=(c,extra={})=>merge(c,recordClassAttack(c,classContext(c),data,{...event,...extra}));
 expect(rapidStrikeAvailable(a,classContext(a),data)).toBe(true);
 expect(()=>strike(a,{rapidStrike:true,rapidTarget:"Orco",roll:"normal"})).toThrow();
 expect(()=>strike({...a,livello:14},{rapidStrike:true,rapidTarget:"Orco"})).toThrow();
 let c=strike(a,{rapidStrike:true,rapidTarget:"Orco"});
 expect(attackLedger(c)[0]).toMatchObject({roll:"normal",rapidStrike:true,rapidTarget:"Orco"});
 expect(attackRemaining(c,classContext(c),data)).toBe(3);
 expect(rapidStrikePending(c,classContext(c),data)).toMatchObject({target:"Orco",required:false});
 expect(()=>strike(c,{rapidExtra:true,rapidTarget:"Troll"})).toThrow();
 c=strike(c,{rapidExtra:true,rapidTarget:"Orco"});expect(attackLedger(c)[1].rapidExtra).toBe(true);
 expect(rapidStrikePending(c,classContext(c),data)).toBeNull();
 c=strike(strike(c));expect(attackRemaining(c,classContext(c),data)).toBe(0);
 c=merge(c,applyClassFeature(c,"surge"));expect(attackRemaining(c,classContext(c),data)).toBe(3);
 expect(()=>strike(c,{rapidStrike:true,rapidTarget:"Orco"})).toThrow();
 c=strike(strike(strike(c)));expect(attackRemaining(c,classContext(c),data)).toBe(0);
});

// The multiclass proficiency table is not the starting proficiency list.
test("Entering Druid or Artificer later does not grant their starting weapon proficiencies",()=>{
 const multi=(first,second)=>({...multiclassComposition([{classe:first,livello:1},{classe:second,livello:1}]),for:16,des:16,cos:16,int:16,sag:16,car:16});
 const scimitar=weapon("Scimitarra","guerra_mischia",true),club=weapon("Randello","semplice_mischia",false),dagger=weapon("Pugnale","semplice_mischia",true);
 expect(weaponProficient(multi("Mago","Druido"),scimitar)).toBe(false);
 expect(weaponProficient(multi("Mago","Druido"),dagger)).toBe(true);
 expect(weaponProficient(multi("Druido","Mago"),scimitar)).toBe(true);
 expect(weaponProficient(multi("Mago","Artefice"),club)).toBe(false);
 expect(weaponProficient(multi("Artefice","Mago"),club)).toBe(true);
 expect(weaponProficient(multi("Druido","Guerriero"),scimitar)).toBe(true);
 expect(weaponProficient({...multi("Mago","Druido"),competenze_armi:["Scimitarra"]},scimitar)).toBe(true);
});


test("Fortunato on a physical weapon attack chooses any d20, keeps disadvantage and spends exactly one point",()=>{
 const a={...sandboxCharacter("Ladro",5),talenti:["Fortunato"]};
 const p=hit(a,"Stocco",{roll:"disadvantage",naturalRoll:2,luckySecond:20,luckyRoll:9,luckyChoice:"second",outcome:"hit",nearbyEnemy:true});
 expect(attackLedger(p)[0]).toMatchObject({naturalRoll:20,outcome:"critical",roll:"disadvantage",luckyUsed:true});
 expect(eligibleSneak(p)).toBe(false);
 expect(featurePool(p,classFeatures(p).find(f=>f.id==="lucky")).available).toBe(2);
 expect(featurePool(a,classFeatures(a).find(f=>f.id==="lucky")).available).toBe(3);
 expect(()=>hit({...a,talenti:[]},"Stocco",{naturalRoll:2,luckyRoll:12})).toThrow(/fortuna non disponibile/);
 expect(()=>hit(a,"Stocco",{roll:"disadvantage",naturalRoll:2,luckyRoll:12})).toThrow(/tutti i d20/);
 const used={...a,risorse_gioco:[{id:"tf:lucky",nome:"Fortunato",totale:3,usati:3,recupero:"lungo"}]};
 expect(()=>hit(used,"Stocco",{naturalRoll:2,luckyRoll:12})).toThrow(/fortuna non disponibile/);
});


test("Fortunato against an attacker records only the die and point, not damage or a reaction",()=>{
 const a={...sandboxCharacter("Ladro",5),talenti:["Fortunato"],classe_armatura:"15"};
 const r=resolveIncomingLucky(a,{original:18,extra:4,choice:"extra",attackBonus:5});
 expect(r).toMatchObject({selected:4,total:9,outcome:"miss",patch:{risorse_gioco:[{nome:"Fortunato",usati:1,totale:3}]}});
 expect(r.patch).not.toHaveProperty("pf_attuali");expect(r.patch).not.toHaveProperty("turno_gioco");
 expect(resolveIncomingLucky(a,{original:18,extra:4,choice:"extra"}).outcome).toBeNull();
 expect(resolveIncomingLucky(a,{original:18,opposingLuck:true}).selected).toBe(18);
 expect(()=>resolveIncomingLucky(a,{original:18,extra:21})).toThrow(/d20/);
});


test("Mobilità remembers the actual melee target even on a miss, but not ranged attacks or later turns",()=>{
 const a={...sandboxCharacter("Ladro",5),talenti:["Mobilità"]};
 const p=hit(a,"Stocco",{outcome:"miss",mobileTarget:"Goblin A"});
 expect(mobileTargets(p)).toEqual(["Goblin A"]);
 expect(mobileTargets({...p,...nextRound(p)})).toEqual([]);
 expect(()=>hit(a,"Stocco",{channel:"reaction",reactionOutside:true,mobileTarget:"Goblin B"})).toThrow(/Mobilità/);
 expect(()=>hit(a,"Arco Corto",{mode:"ranged",mobileTarget:"Goblin B"})).toThrow(/Mobilità/);
});

test("Divine Soul 1 adds two actual d4 to a missed Rogue attack, not a critical, spending the same short-rest pool",()=>{
 const a=sandboxMultiCharacter([{classe:"Ladro",livello:4,sottoclasse:"Furfante"},{classe:"Stregone",livello:1,sottoclasse:"Anima Divina"}]);
 const attack=(attrs,id,fields={})=>merge(attrs,recordClassAttack(attrs,gameClassContexts(attrs)[0],catalog,{weaponId:id,mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false,...fields}));
 const f=classFeatures(a).find(row=>row.id==="favored-gods");
 const event={naturalRoll:7,outcome:"miss",roll:"advantage",favoredDice:[2,3],favoredAC:16};
 const p=attack(a,"Stocco",event);
 expect(attackLedger(p)[0]).toMatchObject({naturalRoll:7,outcome:"hit",attackTotal:18,favoredBonus:5});
 expect(eligibleSneak(p)).toBe(true);
 expect(featurePool(p,f).available).toBe(0);
 expect(featurePool(a,f).available).toBe(1);
 expect(()=>attack(a,"Stocco",{...event,naturalRoll:15})).toThrow(/già colpito/);
 expect(()=>attack(a,"Stocco",{...event,favoredDice:[0,4]})).toThrow(/d4/);
 expect(()=>attack(a,"Stocco",{...event,outcome:"hit"})).toThrow(/mancato/);
 expect(attackLedger(attack(a,"Stocco",{...event,naturalRoll:1,favoredAC:"",favoredOutcome:"miss"}))[0].outcome).toBe("miss");
 expect(()=>attack(a,"Stocco",{...event,favoredAC:"",favoredOutcome:"critical"})).toThrow(/esito/);
 expect(()=>attack({...a,livelli_classi:[a.livelli_classi[0],{...a.livelli_classi[1],sottoclasse:"Magia Selvaggia"}]},"Stocco",event)).toThrow(/non disponibile/);
 expect(()=>attack(merge(p,nextRound(p)),"Stocco",event)).toThrow(/non disponibile/);
});

test("Divine Soul weapon and saving throw share uses; a short rest restores the single use",()=>{
 const a=sandboxMultiCharacter([{classe:"Ladro",livello:4,sottoclasse:"Furfante"},{classe:"Stregone",livello:1,sottoclasse:"Anima Divina"}]);
 const f=classFeatures(a).find(row=>row.id==="favored-gods");
 const result=resolveCheck(a,{kind:"save",ability:"cos",roll:2,dc:18,checkFeature:"favored-gods",featureRoll:5});
 const spent=merge(a,result.patch);
 const event={weaponId:"Stocco",mode:"melee",roll:"normal",outcome:"miss",target:"other",nearbyEnemy:false,naturalRoll:7,favoredDice:[2,3],favoredAC:16};
 expect(()=>recordClassAttack(spent,gameClassContexts(spent)[0],catalog,event)).toThrow(/non disponibile/);
 const rested=merge(spent,restGame(spent,"breve"));
 expect(featurePool(rested,f).available).toBe(1);
 const p=merge(rested,recordClassAttack(rested,gameClassContexts(rested)[0],catalog,event));
 expect(featurePool(p,f).available).toBe(0);
 expect(()=>resolveCheck(p,{kind:"save",ability:"cos",roll:2,dc:18,checkFeature:"favored-gods",featureRoll:5})).toThrow();
});

test("Maestro Duellante at actual rogue 17 rerolls one real missed attack, shared short-rest use, and can qualify Sneak Attack",()=>{
 let a=sandboxMultiCharacter([{classe:"Ladro",livello:17,sottoclasse:"Spadaccino"},{classe:"Guerriero",livello:2}]);a={...a,equipaggiamento:["Stocco"]};
 const attack=(b,e)=>merge(b,recordClassAttack(b,gameClassContexts(b)[0],catalog,{weaponId:"Stocco",mode:"melee",roll:"normal",target:"other",nearbyEnemy:false,...e}));
 const available=b=>featurePool(b,classFeatures(b).find(f=>f.id==="master-duelist")).available;
 const event={outcome:"miss",naturalRoll:1,duelistDice:[3,20],duelistAC:18};
 a=attack(a,event);
 expect(attackLedger(a)).toHaveLength(1);expect(attackLedger(a)[0]).toMatchObject({outcome:"critical",naturalRoll:20,roll:"advantage",masterDuelist:true});
 expect(eligibleSneak(a)).toBe(true);expect(available(a)).toBe(0);
 a=merge(a,nextRound(a));expect(()=>attack(a,event)).toThrow(/non disponibile/);
 a=merge(a,restGame(a,"breve"));expect(available(a)).toBe(1);
 expect(()=>attack(a,{...event,outcome:"hit",naturalRoll:20})).toThrow(/mancato/);
 expect(()=>attack(a,{...event,roll:"disadvantage"})).toThrow(/svantaggio/);
 const normal=attack(a,{...event,duelistDice:[19],roll:"disadvantage",duelistDisadvantage:true});
 expect(attackLedger(normal)[0]).toMatchObject({roll:"normal",outcome:"hit",naturalRoll:19});
 expect(available(normal)).toBe(0);
 const low=sandboxMultiCharacter([{classe:"Ladro",livello:16,sottoclasse:"Spadaccino"},{classe:"Guerriero",livello:3}]);
 expect(classFeatures(low).some(f=>f.id==="master-duelist")).toBe(false);
});
test("Portento replaces real weapon attack once, retains critical and multiclass Sneak Attack eligibility",()=>{
 const {recordPortentDice}=require("./portent");
 const attrs=sandboxMultiCharacter([{classe:"Ladro",livello:3},{classe:"Mago",livello:2,sottoclasse:"Scuola di Divinazione"}]);
 const a=merge(attrs,recordPortentDice(attrs,[20,1]));
 const attack=(attrs,fields)=>merge(attrs,recordClassAttack(attrs,gameClassContexts(attrs)[0],catalog,{weaponId:"Stocco",mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false,...fields}));
 const r=attack(a,{roll:"advantage",portent:{index:0}});
 expect(attackLedger(r)[0]).toMatchObject({naturalRoll:20,outcome:"critical",portent:20,roll:"advantage"});
 expect(sneakDice(r,3,0)).toBe(4);
 expect(r.portento_gioco.spent[0]).toMatchObject({kind:"attack",value:20});
 expect(()=>attack(a,{portent:{index:0},naturalRoll:8})).toThrow(/prima/);
 const n=merge(r,nextRound(r));expect(attackLedger(attack(n,{portent:{index:1}}))[0].outcome).toBe("miss");
});

test('base Extra Attack exact imported tiers 2, 3, 4 and highest class capacity only',()=>{
 const {ordinaryAttackCapacity}=require('./combatActions'),{multiclassComposition,classContext,gameClassContexts}=require('./classFeatures');
 const classes=[{name:'Guerriero',source,progression:[{level:5,label:'Attacco Extra (2 attacchi)'},{level:11,label:'Attacco Extra (3 attacchi)'},{level:20,label:'Attacco Extra (4 attacchi)'}]},...(['Barbaro','Paladino','Ranger','Monaco'].map(name=>({name,source,progression:[{level:5,label:name==='Monaco'?'Attacco Extra e Colpo Stordente':'Attacco Extra'}]})))];
 const cat={...catalog,classes};
 for(const [classe,livello,count] of [['Guerriero',4,1],['Guerriero',5,2],['Guerriero',10,2],['Guerriero',11,3],['Guerriero',19,3],['Guerriero',20,4],...(['Barbaro','Paladino','Ranger','Monaco'].flatMap(c=>[[c,4,1],[c,5,2],[c,20,2]]))]){
  const a={classe,livello,regolamento:'2014',for:16,des:16,cos:14,punti_ferita:60,pf_attuali:60};
  expect(ordinaryAttackCapacity(a,classContext(a),cat)).toBe(count);
 }
 const multi={...multiclassComposition([{classe:'Guerriero',livello:11},{classe:'Paladino',livello:5},{classe:'Monaco',livello:4}]),regolamento:'2014'};
 expect(ordinaryAttackCapacity(multi,gameClassContexts(multi)[0],cat)).toBe(3);
 const below={...multiclassComposition([{classe:'Guerriero',livello:4},{classe:'Paladino',livello:4}]),regolamento:'2014'};
 expect(ordinaryAttackCapacity(below,gameClassContexts(below)[0],cat)).toBe(1);
});

test('Loading blocks a second crossbow shot in the same Attack action unless Crossbow Expert or attuned Repeating Shot applies',()=>{
 const {weaponLoadingApplies}=require('./combatFeats');const cat={...featCatalog,weapons:featCatalog.weapons.map(w=>w.name==='Balestra a Mano'?{...w,properties:'Munizioni, Leggera, Ricarica',loading:true}:w)};const w=cat.weapons.find(w=>w.name==='Balestra a Mano');const shot=(x)=>merge(x,recordClassAttack(x,gameClassContexts(x)[0],cat,{weaponId:w.id,mode:'ranged',roll:'normal',outcome:'hit',target:'other',nearbyEnemy:false}));
 let a=combatant([],"Balestra a Mano");expect(weaponLoadingApplies(a,w)).toBe(true);a=shot(a);expect(()=>shot(a)).toThrow(/Ricarica/);expect(()=>shot({...a,...advanceTurn(a)})).not.toThrow();
 let b=combatant(["Esperto di Balestre"],"Balestra a Mano");expect(weaponLoadingApplies(b,w)).toBe(false);b=shot(shot(b));expect(attackLedger(b)).toHaveLength(2);
 const wizard={...combatant(["Esperto di Balestre"],"Balestra a Mano"),classe:'Mago',sottoclasse:'Cantore della Lama'};expect(weaponLoadingApplies(wizard,w)).toBe(true);
 const infusion={key:"colpo ripetuto",name:"Colpo Ripetuto",target:"main",item:"Balestra a Mano",attune:true,attuned:true};let c={...combatant([],"Balestra a Mano"),...multiclassComposition([{classe:"Guerriero",livello:5},{classe:"Artefice",livello:2}]),infusioni_artefice:{version:1,known:[infusion.key],active:[infusion],replacedAt:0}};expect(weaponLoadingApplies(c,w)).toBe(false);expect(attackLedger(shot(shot(c)))).toHaveLength(2);c={...c,infusioni_artefice:{...c.infusioni_artefice,active:[{...infusion,attuned:false}]}};expect(weaponLoadingApplies(c,w)).toBe(true);expect(()=>shot(shot(c))).toThrow(/Ricarica/);
});

test("Fortunato opposing point cancels additional dice on an actual weapon attack, keeps disadvantage and spends one",()=>{
 const a={...sandboxCharacter("Ladro",5),talenti:["Fortunato"]};const p=hit(a,"Stocco",{roll:"disadvantage",naturalRoll:1,luckySecond:20,luckyRoll:"",luckyOpposing:true,outcome:"miss",nearbyEnemy:true});
 expect(attackLedger(p)[0]).toMatchObject({naturalRoll:1,outcome:"miss",roll:"disadvantage",luckyUsed:true,luckyOpposing:true});expect(featurePool(p,classFeatures(p).find(f=>f.id==="lucky")).available).toBe(2);expect(()=>hit(a,"Stocco",{naturalRoll:1,luckyRoll:20,luckyOpposing:true})).toThrow(/annullano/);
});
