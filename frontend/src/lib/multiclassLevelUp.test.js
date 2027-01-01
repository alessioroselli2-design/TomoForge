import {resolveCheck} from "./checkRules";
import {spendHitDie} from "./hitDice";
import {restGame} from "./characterPlay";
import {multiclassLevelUpPatch,advancementOptions,advancementOption} from "./multiclassLevelUp";
import {multiclassComposition,classSlots,classFeatures} from "./classFeatures";
const base={for:16,des:16,cos:14,int:16,sag:16,car:16,punti_ferita:40,pf_attuali:30,regolamento:"2014"};
const multi=(...pairs)=>{const a={...base,...multiclassComposition(pairs.map(([classe,livello,sottoclasse=""])=>({classe,livello,sottoclasse})))};return {...a,slot_incantesimi:classSlots(a)};};
const src={edition:"2014",title:"Manuale"};
const catalog={edition:"2014",classes:[],subclasses:[{name:"Campione",parent:"Guerriero",source:src}]};
test("advance exactly the selected class with its own die, proficiency and new subclass",()=>{
 const a=multi(["Ladro",3,"Furfante"],["Guerriero",2]);
 expect(()=>multiclassLevelUpPatch(a,{name:"Guerriero"},catalog)).toThrow(/sottoclasse/);
 const p=multiclassLevelUpPatch(a,{name:"Guerriero",subclass:"Campione"},catalog);
 expect(p.livello).toBe(6);expect(p.livelli_classi.map(r=>r.livello)).toEqual([3,3]);
 expect(p.punti_ferita).toBe("48");expect(p.pf_attuali).toBe("38");expect(p.dadi_vita).toBe("3d8 + 3d10");
 expect(a.livelli_classi[1].livello).toBe(2);
 const rogue=multiclassLevelUpPatch(a,{name:"Ladro",hpMode:"roll",roll:1,asi:{mode:"scores",first:"des",second:"des"}},catalog);
 expect(rogue.livelli_classi.map(r=>r.livello)).toEqual([4,2]);expect(rogue.punti_ferita).toBe("43");
});
test("new class starts at level one and checks all prerequisites without reapplying initial hit points",()=>{
 const a={...base,classe:"Druido",sottoclasse:"Circolo delle Stelle",livello:4};
 const p=multiclassLevelUpPatch(a,{name:"Guerriero"},catalog);
 expect(p.livelli_classi).toMatchObject([{classe:"Druido",livello:4},{classe:"Guerriero",livello:1}]);
 expect(p.punti_ferita).toBe("48");expect(p.bonus_competenza).toBe(3);
 expect(advancementOption({...a,for:8,des:8},"Guerriero").errors).toContain("Guerriero: FOR o DES almeno 13");
 expect(()=>multiclassLevelUpPatch({...a,for:8,des:8},{name:"Guerriero"},catalog)).toThrow(/13/);
 expect(advancementOptions({...a,livello:20})).toEqual([]);
});
test("pact upgrade preserves expended uses and ordinary pools, no free rest",()=>{
 const a=multi(["Warlock",2,"Patrono"],["Stregone",3,"Origine"]);
 a.slot_incantesimi=a.slot_incantesimi.map(r=>({...r,usati:1}));
 const p=multiclassLevelUpPatch(a,{name:"Warlock"},catalog);
 expect(p.slot_incantesimi.find(r=>r.recupero==="breve")).toMatchObject({livello:2,totale:2,usati:1});
 expect(p.slot_incantesimi.filter(r=>r.recupero==="lungo").map(r=>r.usati)).toEqual([1,1]);
 expect(classFeatures({...a,...p}).find(r=>r.id==="sorcery").total).toBe(3);
});


test("accepted class aliases advance the original row rather than adding a duplicate class",()=>{
 const a={...base,classe:"Rogue",sottoclasse:"Furfante",livello:5,livelli_classi:[
  {classe:"Rogue",livello:3,sottoclasse:"Furfante"},{classe:"Fighter",livello:2}]};
 expect(advancementOption(a,"Guerriero")).toMatchObject({newClass:false,level:3});
 const p=multiclassLevelUpPatch(a,{name:"Guerriero",subclass:"Campione"},catalog);
 expect(p.livelli_classi).toMatchObject([{classe:"Ladro",livello:3,sottoclasse:"Furfante"},{classe:"Guerriero",livello:3,sottoclasse:"Campione"}]);
 expect(p.dadi_vita).toBe("3d8 + 3d10");
});


test("multiclass proficiency updates a single/shared caster DC and attack without overriding custom values",()=>{
 const a={...multi(["Druido",3,"Circolo delle Stelle"],["Guerriero",1]),caratteristica_incantatore:"Saggezza",modificatore_incantatore:"+3",cd_incantesimi:"13",bonus_attacco_incantesimi:"+5"};
 const cast=multiclassLevelUpPatch(a,{name:"Guerriero"},catalog);
 expect(cast).toMatchObject({livello:5,bonus_competenza:3,cd_incantesimi:"14",bonus_attacco_incantesimi:"+6",caratteristica_incantatore:"Saggezza",modificatore_incantatore:"+3"});
 const manual=multiclassLevelUpPatch({...a,cd_incantesimi:"17",bonus_attacco_incantesimi:"+9"},{name:"Guerriero"},catalog);
 expect(manual.cd_incantesimi).toBeUndefined();expect(manual.bonus_attacco_incantesimi).toBeUndefined();
});

test("ability score advancement updates resource maxima after the choice and keeps uses spent",()=>{
 const a={...multi(["Bardo",3,"Collegio della Sapienza"],["Guerriero",1]),car:15,risorse_gioco:[{id:"tf:inspiration",nome:"Ispirazione Bardica",totale:2,usati:1,recupero:"lungo"}]};
 const patch=multiclassLevelUpPatch(a,{name:"Bardo",asi:{mode:"scores",first:"car",second:"des"}},catalog);
 expect(patch.car).toBe("16");
 expect(patch.risorse_gioco).toContainEqual({id:"tf:inspiration",nome:"Ispirazione Bardica",totale:3,usati:1,recupero:"lungo"});
 expect(patch.cd_incantesimi).toBe("14");
});


test("verified Robusto uses total character levels and continues increasing HP whichever class advances",()=>{
 const a=multi(["Ladro",3,"Furfante"],["Guerriero",2]);
 const feats={...catalog,feats:[{id:"tough",name:"Robusto",source:src}]};
 const patch=multiclassLevelUpPatch(a,{name:"Ladro",asi:{mode:"feat",feat:"tough"}},feats);
 expect(patch.punti_ferita).toBe("59");expect(patch.pf_attuali).toBe("49");
 const next=multiclassLevelUpPatch({...a,...patch},{name:"Guerriero",subclass:"Campione"},feats);
 expect(next.punti_ferita).toBe("69");expect(next.pf_attuali).toBe("59");
});

test("Tenace raises Constitution and retroactive HP, then uses the real minimum on either class hit die",()=>{
 const a={...multi(["Ladro",3,"Furfante"],["Guerriero",2]),cos:15};
 const feats={...catalog,feats:[{id:"durable",name:"Tenace",source:src}]};
 const p=multiclassLevelUpPatch(a,{name:"Ladro",asi:{mode:"feat",feat:"durable"}},feats);
 expect(p).toMatchObject({cos:"16",punti_ferita:"53",pf_attuali:"43"});
 let current={...a,...p,pf_attuali:1};current={...current,...restGame(current,"breve")};
 const healed=spendHitDie(current,{classId:"fighter",roll:1});expect(healed.healing).toBe(6);expect(healed.patch.dadi_vita_spesi.fighter).toBe(1);
});

test("Resiliente grants only the selected saving throw and the score increase after a multiclass ASI",()=>{
 const a={...multi(["Ladro",3,"Furfante"],["Guerriero",2]),sag:15};
 const feats={...catalog,feats:[{id:"resilient",name:"Resiliente",source:src}]};
 const p=multiclassLevelUpPatch(a,{name:"Ladro",asi:{mode:"feat",feat:"resilient",ability:"sag"}},feats);
 expect(p.sag).toBe("16");const current={...a,...p};
 const wisdom=resolveCheck(current,{kind:"save",ability:"sag",roll:10}),constitution=resolveCheck(current,{kind:"save",ability:"cos",roll:10});
 expect(wisdom.total).toBe(16);expect(constitution.total).toBe(12);
 expect(wisdom.parts.filter(r=>r.label==="Competenza")).toHaveLength(1);
});

test("acquiring Lore Bard level 3 forces three distinct newly chosen skill proficiencies without duplicating existing ones",()=>{
 const a={...multi(["Bardo",2],["Guerriero",2]),competenze:["Percezione"],abilita:["Storia"]};
 const data={...catalog,subclasses:[...catalog.subclasses,{name:"Collegio della Sapienza",parent:"Bardo",source:src}]};
 const choice={name:"Bardo",subclass:"Collegio della Sapienza"};
 expect(()=>multiclassLevelUpPatch(a,choice,data)).toThrow(/tre|3 nuove competenze/);
 expect(()=>multiclassLevelUpPatch(a,{...choice,loreSkills:["Arcano","Arcano","Natura"]},data)).toThrow(/distinte/);
 expect(()=>multiclassLevelUpPatch(a,{...choice,loreSkills:["Arcano","Storia","Natura"]},data)).toThrow(/distinte/);
 const p=multiclassLevelUpPatch(a,{...choice,loreSkills:["Arcano","Indagare","Natura"]},data);
 expect(p.competenze).toEqual(["Percezione","Arcano","Indagare","Natura"]);
 expect(resolveCheck({...a,...p},{kind:"skill",skill:"Arcano",roll:10}).parts).toContainEqual({label:"Competenza",value:3});
 expect(a.competenze).toEqual(["Percezione"]);
 const later=multiclassLevelUpPatch({...a,...p},{name:"Guerriero",subclass:"Campione"},data);
 expect(later).not.toHaveProperty("competenze");
});

test("adding a Bard, Rogue or Ranger asks only for valid first-level multiclass training and never repeats it",()=>{
 const a={...base,classe:"Mago",livello:4,sottoclasse:"Scuola di Invocazione",competenze:["Arcano"],strumenti:"Flauto",tiri_salvezza:["Intelligenza","Saggezza"]};
 expect(()=>multiclassLevelUpPatch(a,{name:"Bardo"},catalog)).toThrow(/competenza/);
 const p=multiclassLevelUpPatch(a,{name:"Bardo",training:{skill:"Persuasione",instrument:"Liuto"}},catalog);
 expect(p).toMatchObject({competenze:["Arcano","Persuasione"],strumenti:"Flauto, Liuto",competenze_armature:["Armature leggere"]});
 expect(p).not.toHaveProperty("tiri_salvezza");expect(p).not.toHaveProperty("equipaggiamento");expect(p).not.toHaveProperty("competenze_armi");
 const next=multiclassLevelUpPatch({...a,...p},{name:"Bardo"},catalog);
 expect(next).not.toHaveProperty("competenze");expect(next).not.toHaveProperty("strumenti");
 expect(()=>multiclassLevelUpPatch(a,{name:"Ranger",training:{skill:"Arcano"}},catalog)).toThrow(/competenza/);
 expect(multiclassLevelUpPatch(a,{name:"Ranger",training:{skill:"Natura"}},catalog)).toMatchObject({competenze:["Arcano","Natura"],competenze_armature:["Armature leggere","Armature medie","Scudi"],competenze_armi:["Armi semplici","Armi da guerra"]});
 expect(multiclassLevelUpPatch(a,{name:"Ladro",training:{skill:"Furtività"}},catalog)).toMatchObject({competenze:["Arcano","Furtività"],strumenti:"Flauto, Arnesi da scasso"});
});

test("choosing verified Zealot at Barbarian 3 requires the permanent Divine Fury choice, not total level",()=>{
 const a=multi(["Guerriero",3,"Campione"],["Barbaro",2]);const verified={...catalog,subclasses:[...catalog.subclasses,{name:"Cammino Dello Zelota",parent:"Barbaro",source:src}]};
 expect(()=>multiclassLevelUpPatch(a,{name:"Barbaro",subclass:"Cammino Dello Zelota"},verified)).toThrow(/Furia Divina/);
 const p=multiclassLevelUpPatch(a,{name:"Barbaro",subclass:"Cammino Dello Zelota",divineFuryType:"radioso"},verified);
 expect(p.furia_divina_tipo).toBe("radioso");expect(p.livelli_classi[1]).toMatchObject({classe:"Barbaro",livello:3,sottoclasse:"Cammino Dello Zelota"});
 const q=multiclassLevelUpPatch({...a,...p},{name:"Guerriero",asi:{mode:"scores",first:"for",second:"for"}},verified);expect(q.furia_divina_tipo).toBeUndefined();
});

test("fighter advancement, not total character level, grants Rune Knight replacement",()=>{
 const a=multi(["Guerriero",4,"Cavaliere Runico"],["Ladro",3,"Furfante"]);
 expect(multiclassLevelUpPatch(a,{name:"Guerriero"},catalog)).toMatchObject({runa_sostituzione_livello:5,livello:8});
 expect(multiclassLevelUpPatch(a,{name:"Ladro",asi:{mode:"scores",first:"des",second:"des"}},catalog)).not.toHaveProperty("runa_sostituzione_livello");
});
