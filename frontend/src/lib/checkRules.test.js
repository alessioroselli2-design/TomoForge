import {learnBattleManeuver} from "./battleMaster";
import {resolveCheck,resolveConcentrationSave,passiveSkillCheck,checkFeatureOptions,learnExpertise,checkRollMode,initiativeRecovery,samuraiSaveOptions,learnSamuraiSave} from "./checkRules";
import {multiclassComposition,applyClassFeature,featurePool,classFeatures,adjustClassPool} from "./classFeatures";
const base={for:16,des:16,cos:14,int:12,sag:16,car:18,punti_ferita:50,pf_attuali:50,competenze:["Furtività","Percezione"],regolamento:"2014"};
test("multiclass proficiency, expertise, reliable talent and bard half proficiency do not stack",()=>{
 let a={...base,...multiclassComposition([{classe:"Ladro",livello:11},{classe:"Bardo",livello:3}])};
 a={...a,...learnExpertise(a,"Furtività",[],"rogue")};
 const check=resolveCheck(a,{kind:"skill",skill:"Furtività",roll:2});
 expect(check.die).toBe(10);expect(check.total).toBe(23); // 10 + 3 DES + 2 x 5
 expect(resolveCheck(a,{kind:"skill",skill:"Storia",roll:8}).total).toBe(11); // 8 + 1 + 2
});
test("saving throws use first class proficiency; paladin aura and monk proficiency apply once",()=>{
 const a={...base,...multiclassComposition([{classe:"Paladino",livello:6},{classe:"Monaco",livello:14}])};
 const p=resolveCheck(a,{kind:"save",ability:"des",roll:10});
 expect(p.total).toBe(23); // +3 DES, +6 competence, +4 aura
 expect(p.parts.filter(r=>r.label==="Competenza")).toHaveLength(1);
});

test("Resiliente grants only the selected saving throw and Lucky consumes one per rest",()=>{
 const a={...base,classe:"Guerriero",livello:5,talenti:[{nome:"Resiliente",caratteristica:"sag"},{nome:"Fortunato"}]};
 expect(resolveCheck(a,{kind:"save",ability:"sag",roll:10}).total).toBe(16);
 const p=resolveCheck(a,{kind:"skill",skill:"Percezione",roll:1,luckyRoll:19});
 expect(p.total).toBe(25);expect(p.patch.risorse_gioco[0]).toMatchObject({nome:"Fortunato",usati:1,totale:3,recupero:"lungo"});
});

test("Feral Instinct and Danger Sense derive advantage, while opposed sources cancel",()=>{
 const a={...base,classe:"Barbaro",livello:7};
 expect(checkRollMode(a,{kind:"initiative"}).mode).toBe("advantage");
 expect(()=>resolveCheck(a,{kind:"initiative",roll:6})).toThrow(/entrambi/);
 expect(resolveCheck(a,{kind:"initiative",roll:6,second:16}).selected).toBe(16);
 expect(checkRollMode(a,{kind:"save",ability:"des",visibleDanger:true}).advantage).toContain("Percezione del Pericolo");
 expect(checkRollMode(a,{kind:"save",ability:"des",visibleDanger:false}).mode).toBe("normal");
 expect(checkRollMode({...a,effetti_attivi:[{kind:"condition",name:"Accecato"}]},{kind:"save",ability:"des",visibleDanger:true}).mode).toBe("normal");
 expect(resolveCheck(a,{kind:"initiative",roll:6,externalMode:"disadvantage"}).selected).toBe(6);
});
test("Rage grants strength advantage without heavy armor; Indomitable Might floors the final check rather than the die",()=>{
 let a={...base,classe:"Barbaro",livello:18};
 a={...a,...applyClassFeature(a,"rage")};
 expect(checkRollMode(a,{kind:"ability",ability:"for"}).mode).toBe("advantage");
 expect(checkRollMode(a,{kind:"ability",ability:"for"},[],{status:"ready",rows:[{kind:"armor",armorCategory:"heavy"}]}).mode).toBe("normal");
 const result=resolveCheck(a,{kind:"ability",ability:"for",roll:2,second:3});
 expect(result.die).toBe(3);expect(result.total).toBe(16);
 expect(result.parts).toContainEqual({label:"Potenza Indomabile",value:10});
 expect(resolveCheck(a,{kind:"save",ability:"for",roll:1,second:2}).total).toBe(11);
});
test("Diamond Soul spends exactly one ki after a failed saving throw and never before level fourteen",()=>{
 const a={...base,classe:"Monaco",livello:14};
 const f=classFeatures(a).find(r=>r.id==="ki");
 const result=resolveCheck(a,{kind:"save",ability:"int",roll:2,dc:15,checkFeature:"diamond-soul",featureRoll:14});
 expect(result.total).toBe(20);expect(featurePool({...a,...result.patch},f).available).toBe(13);
 expect(()=>resolveCheck(a,{kind:"save",ability:"int",roll:20,dc:15,checkFeature:"diamond-soul",featureRoll:14})).toThrow();
 expect(()=>resolveCheck({...a,livello:13},{kind:"save",ability:"int",roll:2,dc:15,checkFeature:"diamond-soul",featureRoll:14})).toThrow();
});
test("Poison and exhaustion supply disadvantage and do not duplicate it",()=>{
 const a={...base,classe:"Guerriero",livello:5,indebolimento:1,effetti_attivi:[{kind:"condition",name:"Avvelenato"}]};
 expect(resolveCheck(a,{kind:"skill",skill:"Percezione",roll:18,second:4}).selected).toBe(4);
 expect(checkRollMode(a,{kind:"skill",skill:"Percezione",externalMode:"advantage"}).mode).toBe("normal");
 expect(checkRollMode(a,{kind:"save",ability:"des"}).mode).toBe("normal");
 expect(checkRollMode({...a,indebolimento:3},{kind:"save",ability:"des"}).mode).toBe("disadvantage");
});

test("Shield Master adds only the actual held shield bonus to a Dexterity save against an effect targeting the character alone",()=>{
 const a={...base,classe:"Guerriero",livello:5,talenti:["Maestro Degli Scudi"]};
 const dyn={status:"ready",rows:[{kind:"shield",slot:"off",shield:2,extraAc:1}]};
 const event={kind:"save",ability:"des",roll:10};
 expect(resolveCheck(a,event,[],dyn).total).toBe(13);
 expect(resolveCheck(a,{...event,saveTargets:"self"},[],dyn).total).toBe(16);
 expect(resolveCheck(a,{...event,ability:"cos",saveTargets:"self"},[],dyn).parts.some(r=>r.label==="Maestro degli Scudi")).toBe(false);
 expect(resolveCheck(a,{...event,saveTargets:"self"},[],{...dyn,rows:[]}).total).toBe(13);
 expect(resolveCheck({...a,pf_attuali:0},{...event,saveTargets:"self"},[],dyn).total).toBe(13);
});

test("verified tool checks use actual competence, double artificer proficiency at level six, and bard half proficiency otherwise",()=>{
 const data={edition:"2014",tools:[{id:"smith",name:"Strumenti da Fabbro",key:"strumenti da fabbro",source:{edition:"2014"}},{id:"flute",name:"Flauto",key:"flauto",source:{edition:"2014"}}]};
 const a={...base,classe:"Artefice",livello:6,strumenti:"Strumenti da Fabbro"};
 expect(resolveCheck(a,{kind:"tool",tool:"smith",ability:"int",roll:10},[],null,data).total).toBe(17);
 expect(resolveCheck(a,{kind:"tool",tool:"flute",ability:"int",roll:10},[],null,data).total).toBe(11);
 expect(()=>resolveCheck(a,{kind:"tool",tool:"missing",ability:"int",roll:10},[],null,data)).toThrow();
 const bard={...base,classe:"Bardo",livello:5};
 expect(resolveCheck(bard,{kind:"tool",tool:"flute",ability:"int",roll:10},[],null,data).total).toBe(12);
});

test("Initiative recovery at class capstones and Samurai level ten is automatic, once per combat",()=>{
 for(const [classe,livello,sottoclasse,id,recovery] of [["Bardo",20,"","inspiration",1],["Monaco",20,"","ki",4],["Guerriero",10,"Samurai","fighting-spirit",1]]){
  const character={...base,classe,livello,sottoclasse},feature=classFeatures(character).find(f=>f.id===id),pool=featurePool(character,feature);
  const empty={...character,...adjustClassPool(character,feature,pool.total)};
  const result=resolveCheck(empty,{kind:"initiative",roll:10});
  const started={...empty,...result.patch};
  expect(featurePool(started,feature).available).toBe(recovery);
  expect(initiativeRecovery(started,undefined)).toEqual({});
  const depleted={...started,...adjustClassPool(started,feature,recovery)};
  expect(initiativeRecovery(depleted,undefined)).toEqual({});
 }
 expect(initiativeRecovery({...base,classe:"Bardo",livello:19})).toEqual({});
});

test("Rogue expertise can apply to thieves tools, including automatic multiclass competence, without doubling twice",()=>{
 const catalog={edition:"2014",tools:[{id:"thieves",name:"Arnesi da Scasso",key:"arnesi da scasso",source:{edition:"2014"}}]};
 const rogue={...base,classe:"Ladro",livello:11};
 const accustomed={...rogue,...learnExpertise(rogue,"Arnesi da Scasso")};
 expect(resolveCheck(accustomed,{kind:"tool",tool:"thieves",ability:"des",roll:3},[],null,catalog).total).toBe(21);
 expect(()=>learnExpertise(accustomed,"Arnesi da Scasso")).toThrow();
 expect(()=>learnExpertise({...base,classe:"Bardo",livello:3,strumenti:"Arnesi da Scasso"},"Arnesi da Scasso")).toThrow();
});

test("Mage Slayer adds save advantage only for spells cast from within 1.5 m and cancels disadvantage",()=>{
 const a={...base,classe:"Guerriero",livello:5,talenti:["Sterminatore di Maghi"]};
 expect(checkRollMode(a,{kind:"save",ability:"des",spellCasterDistance:1.5}).mode).toBe("advantage");
 expect(checkRollMode(a,{kind:"save",ability:"des",spellCasterDistance:2}).mode).toBe("normal");
 expect(checkRollMode(a,{kind:"skill",skill:"Furtività",spellCasterDistance:1}).mode).toBe("normal");
 expect(checkRollMode(a,{kind:"save",ability:"des",spellCasterDistance:1,externalMode:"disadvantage"}).mode).toBe("normal");
});

test("Slippery Mind and Elegant Courtier grant the correct saving throw proficiency and Wisdom to Persuasion",()=>{
 const rogue={...base,classe:"Ladro",livello:15};
 expect(resolveCheck(rogue,{kind:"save",ability:"sag",roll:10}).total).toBe(18);
 expect(resolveCheck({...rogue,livello:14},{kind:"save",ability:"sag",roll:10}).total).toBe(13);
 const samurai={...base,classe:"Guerriero",sottoclasse:"Samurai",livello:7};
 expect(resolveCheck(samurai,{kind:"save",ability:"sag",roll:10}).total).toBe(16);
 expect(resolveCheck(samurai,{kind:"skill",skill:"Persuasione",roll:10}).total).toBe(17);
 expect(samuraiSaveOptions(samurai)).toEqual([]);
 const wise={...base,...multiclassComposition([{classe:"Chierico",livello:1},{classe:"Guerriero",livello:7,sottoclasse:"Samurai"}])};
 expect(samuraiSaveOptions(wise)).toEqual(["int"]);
 const picked={...wise,...learnSamuraiSave(wise,"int")};
 expect(resolveCheck(picked,{kind:"save",ability:"int",roll:10}).total).toBe(14);
 expect(()=>learnSamuraiSave(picked,"int")).toThrow();
});

test("Learned Tasha maneuvers add a single shared superiority die only to an eligible check",()=>{
 const source={edition:"2014",title:"Calderone Omnicomprensivo di Tasha",page:43};
 const catalog={edition:"2014",subclasses:[{name:"Maestro di Battaglia",parent:"Guerriero",source:{edition:"2014"},progression:[{level:3,label:"Superiorità in Combattimento"}]}],featureInventory:["Imboscata","Presenza Imponente","Valutazione Tattica"].map(name=>({name,parent:"Guerriero",subclass:"Maestro di Battaglia",source}))};
 let a={...base,classe:"Guerriero",sottoclasse:"Maestro di Battaglia",livello:10};
 for(const id of ["ambush","commanding-presence","tactical-assessment"])a={...a,...learnBattleManeuver(a,catalog,id)};
 const feature=classFeatures(a).find(f=>f.id==="superiority");
 let r=resolveCheck(a,{kind:"initiative",roll:10,checkFeature:"maneuver-ambush",featureRoll:10},[],null,catalog);
 expect(r.total).toBe(23);a={...a,...r.patch};expect(featurePool(a,feature).available).toBe(4);
 r=resolveCheck(a,{kind:"skill",skill:"Persuasione",roll:10,checkFeature:"maneuver-commanding-presence",featureRoll:5},[],null,catalog);expect(r.total).toBe(19);
 expect(()=>resolveCheck(a,{kind:"save",ability:"car",roll:10,checkFeature:"maneuver-commanding-presence",featureRoll:5},[],null,catalog)).toThrow();
 expect(()=>resolveCheck(a,{kind:"skill",skill:"Furtività",roll:10,checkFeature:"maneuver-ambush",featureRoll:11},[],null,catalog)).toThrow();
 expect(checkFeatureOptions(a,"skill",[],catalog,"Storia").some(f=>f.id==="maneuver-tactical-assessment")).toBe(true);
 expect(checkFeatureOptions(a,"skill",[],{...catalog,featureInventory:[]},"Storia")).toEqual([]);
});


test("passive perception and investigation are calculated from multiclass skills and Observant without rolling or spending resources",()=>{
 const a={...base,...multiclassComposition([{classe:"Ladro",livello:3},{classe:"Bardo",livello:2}]),talenti:["Osservatore"]};
 const trained={...a,...learnExpertise(a,"Percezione")};
 expect(passiveSkillCheck(trained,"Percezione").total).toBe(24); // 10 + 3 SAG + 6 competence + 5 Observant
 expect(passiveSkillCheck(trained,"Indagare").total).toBe(17); // 10 + 1 INT + 1 bard + 5 Observant
 expect(passiveSkillCheck(trained,"Storia").total).toBe(12);
 expect(passiveSkillCheck(trained,"Indagare",{externalMode:"advantage"}).total).toBe(22);
 expect(passiveSkillCheck({...trained,indebolimento:1},"Indagare").total).toBe(12);
 expect(passiveSkillCheck({...trained,indebolimento:1},"Indagare",{externalMode:"advantage"}).total).toBe(17);
 expect(passiveSkillCheck(trained,"Percezione",{},[],{status:"ready",scores:{sag:18}}).total).toBe(25);
 expect(resolveCheck(trained,{kind:"skill",skill:"Percezione",roll:10}).total).toBe(19);
 expect(trained.risorse_gioco).toBeUndefined();
 expect(passiveSkillCheck({...trained,regolamento:"2024"},"Percezione")).toBeNull();
});


test("Dungeon Delver applies advantage to secret-door checks and trap saves, not unrelated rolls",()=>{
 const a={...base,classe:"Ladro",livello:5,talenti:["Esperto di Dungeon"]};
 expect(checkRollMode(a,{kind:"skill",skill:"Percezione",secretDoor:true}).mode).toBe("advantage");
 expect(checkRollMode(a,{kind:"skill",skill:"Indagare",secretDoor:true}).mode).toBe("advantage");
 expect(checkRollMode(a,{kind:"skill",skill:"Arcano",secretDoor:true}).mode).toBe("normal");
 expect(checkRollMode(a,{kind:"skill",skill:"Percezione"}).mode).toBe("normal");
 expect(resolveCheck(a,{kind:"save",ability:"des",roll:3,second:15,trap:true}).selected).toBe(15);
 expect(checkRollMode(a,{kind:"save",ability:"des",trap:true,externalMode:"disadvantage"}).mode).toBe("normal");
 expect(passiveSkillCheck(a,"Percezione",{secretDoor:true}).total).toBe(21);
 expect(checkRollMode({...a,talenti:[]},{kind:"save",ability:"des",trap:true}).mode).toBe("normal");
});


test("Fortunato can choose either original d20 with disadvantage and does not erase the circumstance",()=>{
 const a={...base,classe:"Guerriero",livello:5,talenti:["Fortunato"]};
 const r=resolveCheck(a,{kind:"save",ability:"des",roll:2,second:18,externalMode:"disadvantage",luckyRoll:9,luckyChoice:"second"});
 expect(r).toMatchObject({selected:18,die:18,rollRule:{mode:"disadvantage"},total:21});
 expect(r.patch.risorse_gioco[0]).toMatchObject({nome:"Fortunato",usati:1,totale:3});
 expect(()=>resolveCheck(a,{kind:"save",ability:"des",roll:2,luckyRoll:9,luckyChoice:"second"})).toThrow(/effettivamente/);
 expect(()=>resolveCheck({...a,...r.patch,risorse_gioco:[{...r.patch.risorse_gioco[0],usati:3}]},{kind:"save",ability:"des",roll:2,luckyRoll:9})).toThrow(/non disponibile/);
});


test("Fortunato can save concentration and spends only one point when applied",()=>{
 const a={...base,classe:"Mago",livello:5,talenti:["Fortunato"],effetti_attivi:[{id:"spell",concentration:true}],prove_concentrazione:[{effect:"spell",dc:15}]};
 const r=resolveConcentrationSave(a,{roll:3,luckyRoll:17,luckyChoice:"extra"});
 expect(r).toMatchObject({success:true,total:19,patch:{prove_concentrazione:[],risorse_gioco:[{nome:"Fortunato",usati:1,totale:3}]}});
 expect(a.prove_concentrazione).toHaveLength(1);
});

test('Guida Magica is a real optional Sorcerer 5 failed-check reroll, spending one shared point, using a worse result when mandatory',()=>{
 const {toggleMagicalGuidance}=require('./optionalSorcerer');
 const a={...base,...multiclassComposition([{classe:'Stregone',livello:5},{classe:'Guerriero',livello:3}])};
 expect(checkFeatureOptions(a,'skill').some(f=>f.id==='magical-guidance')).toBe(false);
 const b={...a,...toggleMagicalGuidance(a,true)},f=classFeatures(b).find(f=>f.id==='sorcery');
 const input={kind:'skill',skill:'Percezione',roll:5,dc:18,checkFeature:'magical-guidance',featureRoll:2};
 const result=resolveCheck(b,input);
 expect(result.die).toBe(2);expect(result.total).toBe(8);expect(featurePool({...b,...result.patch},f).available).toBe(4);
 expect(()=>resolveCheck(b,{...input,roll:20})).toThrow(/fallito/);
 expect(()=>resolveCheck(b,{...input,kind:'save',ability:'sag'})).toThrow(/non disponibile/);
 expect(()=>toggleMagicalGuidance({...base,...multiclassComposition([{classe:'Stregone',livello:4},{classe:'Guerriero',livello:5}])},true)).toThrow(/5°/);
 const depleted={...b,...adjustClassPool(b,f,5)};expect(()=>resolveCheck(depleted,input)).toThrow(/non disponibile/);
 expect(resolveCheck(b,{...input,roll:5,second:7,externalMode:'advantage',featureRerollDie:'first',featureRoll:2}).die).toBe(7);
 expect(resolveCheck(b,{...input,roll:5,second:7,externalMode:'disadvantage',featureRerollDie:'first',featureRoll:20}).die).toBe(7);
});

test("Factotum and expertise from actual Bard levels never use the total level or stack with full proficiency",()=>{
 const {passiveSkillCheck,expertiseLimit}=require("./checkRules");
 const b=n=>({...base,classe:"Bardo",livello:12,livelli_classi:[{classe:"Bardo",livello:n},{classe:"Guerriero",livello:12-n}],competenze:["Arcano"],tiri_salvezza:[]});
 const fact=(a,input)=>resolveCheck(a,{...input,roll:10}).parts.find(x=>x.label==="Factotum");
 expect(fact(b(1),{kind:"initiative"})).toBeUndefined();expect(fact(b(2),{kind:"initiative"})).toMatchObject({value:2});
 expect(fact(b(2),{kind:"ability",ability:"int"})).toMatchObject({value:2});
 expect(fact(b(2),{kind:"skill",skill:"Arcano"})).toBeUndefined();
 expect(fact(b(2),{kind:"save",ability:"int"})).toBeUndefined();
 expect(passiveSkillCheck(b(2),"Percezione").parts).toContainEqual({label:"Factotum",value:2});
 expect(expertiseLimit(b(2))).toBe(0);expect(expertiseLimit(b(3))).toBe(2);expect(expertiseLimit(b(9))).toBe(2);expect(expertiseLimit(b(10))).toBe(4);
});
