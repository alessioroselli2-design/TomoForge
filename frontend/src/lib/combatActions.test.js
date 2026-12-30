import {sandboxCharacter,sandboxMultiCharacter,sandboxSpells,DEMO_CLASSES} from "./classSandbox";
import {classContext,gameClassContexts,classFeatures,featureBlock,applyClassFeature,featurePool} from "./classFeatures";
import {recordClassAttack,eligibleSneak,eligibleSmite,attackRemaining,smiteDice,sneakDice,bonusAttackOptions,pairedWeapons,attackLedger} from "./combatActions";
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
