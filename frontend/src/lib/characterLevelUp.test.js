import { buildLevelUpPatch, hitPointSuggestion, levelUpHitPointGain, nextCharacterLevel, suggestedSlots } from "./characterLevelUp";

const character={livello:"5",punti_ferita:"40",pf_attuali:"28",cos:"16",dadi_vita:"5d8",bonus_competenza:"+3",pf_temporanei:"4",risorse_gioco:[{nome:"Forma selvatica",totale:2,usati:1}],slot_incantesimi:[{livello:1,totale:4,usati:2,recupero:"lungo"},{livello:2,totale:3,usati:1,recupero:"lungo"},{livello:3,totale:2,usati:2,recupero:"lungo"}]};
const rules={current:{slot_incantesimi:character.slot_incantesimi.map(r=>({...r,usati:0}))},next:{slot_incantesimi:character.slot_incantesimi.map(r=>({...r,usati:0,totale:r.livello===3?3:r.totale}))}};
const choices={hpMode:"manual",gain:"8",increaseCurrent:true,applyProficiency:true,slotMode:"suggested"};

describe("guided character level up",()=>{
 it("preserves missing health, temporary HP, resources and slot use",()=>{
  const patch=buildLevelUpPatch(character,choices,rules);
  expect(patch).toMatchObject({livello:"6",punti_ferita:"48",pf_attuali:"36",dadi_vita:"6d8",bonus_competenza:"+3"});
  expect(patch.slot_incantesimi.map(r=>[r.totale,r.usati])).toEqual([[4,2],[3,1],[3,2]]);
  expect(patch).not.toHaveProperty("pf_temporanei");
  expect(patch).not.toHaveProperty("risorse_gioco");
  expect(character.slot_incantesimi[2].totale).toBe(2);
 });
 it("suggests the fixed gain from existing hit die and Constitution",()=>{
  expect(hitPointSuggestion(character)).toEqual({die:"d8",gain:8});
  expect(hitPointSuggestion({...character,multiclasse:true})).toBeNull();
 });
 it("adds Constitution exactly once to the player's physical roll, and only after a valid face",()=>{
  const rolled={...choices,hpMode:"roll",roll:"6",gain:"999"};
  expect(levelUpHitPointGain(character,rolled)).toBe(9);
  expect(buildLevelUpPatch(character,rolled,rules)).toMatchObject({punti_ferita:"49",pf_attuali:"37",livello:"6"});
  for(const roll of ["","0","9","2.5","-1"])expect(()=>buildLevelUpPatch(character,{...rolled,roll},rules)).toThrow();
  expect(levelUpHitPointGain({...character,cos:"6"},{...rolled,roll:"1"})).toBe(1);
 });
 it("uses the fixed class value only when selected, and allows explicit Master totals",()=>{
  expect(levelUpHitPointGain(character,{hpMode:"fixed"})).toBe(8);
  expect(levelUpHitPointGain(character,{hpMode:"manual",gain:"10"})).toBe(10);
  expect(()=>levelUpHitPointGain(character,{hpMode:"roll",roll:"4"})).not.toThrow();
  expect(()=>levelUpHitPointGain({...character,multiclasse:true},{hpMode:"fixed"})).toThrow();
  expect(()=>levelUpHitPointGain({...character,cos:""},{hpMode:"roll",roll:"4"})).toThrow();
 });
 it("does not revive a character or silently heal if current health is unchanged",()=>{
  expect(buildLevelUpPatch({...character,pf_attuali:"0"},choices,rules).pf_attuali).toBe("0");
  expect(buildLevelUpPatch(character,{...choices,increaseCurrent:false},rules).pf_attuali).toBe("28");
 });
 it("rejects malformed or maximum levels and invalid gain",()=>{
  expect(nextCharacterLevel({livello:"20"})).toBeNull();
  expect(nextCharacterLevel({livello:"5/2"})).toBeNull();
  expect(()=>buildLevelUpPatch(character,{...choices,gain:"0"},rules)).toThrow();
  expect(()=>buildLevelUpPatch({...character,pf_attuali:"99"},choices,rules)).toThrow();
 });
 it("updates matching spell casting formulas at a proficiency breakpoint, preserving overrides",()=>{
  const source={...character,livello:"4",bonus_competenza:"+2",modificatore_incantatore:"+4",cd_incantesimi:"14",bonus_attacco_incantesimi:"+7"};
  const patch=buildLevelUpPatch(source,{...choices,slotMode:"keep"},rules);
  expect(patch).toMatchObject({bonus_competenza:"+3",cd_incantesimi:"15"});
  expect(patch).not.toHaveProperty("bonus_attacco_incantesimi");
  expect(buildLevelUpPatch({...source,bonus_competenza:"+5"},{...choices,applyProficiency:false,slotMode:"keep"},rules)).not.toHaveProperty("bonus_competenza");
 });
 it("preserves custom slots and handles pact progression without losing expended uses",()=>{
  expect(suggestedSlots({...character,slot_incantesimi:[...character.slot_incantesimi,{livello:1,totale:1,usati:1,recupero:"manuale"}]},rules)).toBeNull();
  const pact={livello:2,totale:2,usati:1,recupero:"breve",custom:"keep"};
  expect(suggestedSlots({...character,slot_incantesimi:[pact]},{current:{slot_incantesimi:[{...pact,usati:0}]},next:{slot_incantesimi:[{...pact,livello:3,usati:0}]}})).toEqual([{...pact,livello:3}]);
 });
 it("allows additional manual slots but rejects duplicate or reduced totals",()=>{
  const manual={...choices,slotMode:"manual",slotTotals:{0:"5"},newSlotLevel:"4",newSlotTotal:"1",newSlotRecovery:"lungo"};
  expect(buildLevelUpPatch(character,manual).slot_incantesimi[3]).toEqual({livello:4,totale:1,usati:0,recupero:"lungo"});
  expect(()=>buildLevelUpPatch(character,{...manual,newSlotLevel:"1"})).toThrow();
  expect(()=>buildLevelUpPatch(character,{...manual,slotTotals:{0:"1"}})).toThrow();
 });
});

describe("automatic 2014 single-class advancement",()=>{
 const source={edition:"2014"};
 const sorcerer={...character,classe:"Stregone",sottoclasse:"Magia Selvaggia",regolamento:"2014",car:"18",dadi_vita:"5d6",slot_incantesimi:[...character.slot_incantesimi,{livello:1,totale:1,usati:0,recupero:"lungo",origine:"tf:sorcery"}]};
 it("advances ordinary slots and proficiency automatically without consuming or removing created slots",()=>{
  const patch=buildLevelUpPatch(sorcerer,{hpMode:"fixed",increaseCurrent:true,applyProficiency:false,slotMode:"keep"});
  expect(patch.bonus_competenza).toBe("+3");
  expect(patch.dadi_vita).toBe("6d6");
  expect(patch.slot_incantesimi.map(r=>[r.livello,r.totale,r.usati,r.origine])).toEqual([[1,4,2,undefined],[2,3,1,undefined],[3,3,2,undefined],[1,1,0,"tf:sorcery"]]);
  expect(patch.cd_incantesimi).toBe("15");expect(patch.bonus_attacco_incantesimi).toBe("+7");
  expect(suggestedSlots(sorcerer,rules).at(-1)).toEqual(sorcerer.slot_incantesimi.at(-1));
 });
 it("requires a verified subclass choice at its own unlock level and adds the new casting slots",()=>{
  const fighter={...character,classe:"Guerriero",livello:"2",dadi_vita:"2d10",int:"16",for:"16",des:"14",slot_incantesimi:[],bonus_competenza:"+2"};
  const catalog={edition:"2014",subclasses:[{name:"Cavaliere Mistico",parent:"Guerriero",source},{name:"Campione",parent:"Guerriero",source}]};
  const choice={hpMode:"fixed",increaseCurrent:true,catalog};
  expect(()=>buildLevelUpPatch(fighter,choice)).toThrow(/sottoclasse/);
  expect(()=>buildLevelUpPatch(fighter,{...choice,subclass:"Inventata"})).toThrow(/sottoclasse/);
  const patch=buildLevelUpPatch(fighter,{...choice,subclass:"Cavaliere Mistico"});
  expect(patch).toMatchObject({sottoclasse:"Cavaliere Mistico",bonus_competenza:"+2",cd_incantesimi:"13",bonus_attacco_incantesimi:"+5",caratteristica_incantatore:"Intelligenza"});
  expect(patch.slot_incantesimi).toEqual([{livello:1,totale:2,usati:0,recupero:"lungo"}]);
  expect(buildLevelUpPatch(fighter,{...choice,subclass:"Campione"}).slot_incantesimi).toEqual([]);
 });
 it("blocks a mismatching standard slot pool instead of requiring a rule checkbox",()=>{
  expect(()=>buildLevelUpPatch({...sorcerer,slot_incantesimi:sorcerer.slot_incantesimi.map((r,i)=>i===0?{...r,totale:5}:r)},{hpMode:"fixed",increaseCurrent:true})).toThrow(/Slot personalizzati/);
 });
});

it("single class Lore Bard acquisition also grants three new chosen skills once",()=>{
 const a={classe:"Bardo",livello:"2",regolamento:"2014",for:10,des:14,cos:14,int:12,sag:12,car:16,punti_ferita:"16",pf_attuali:"16",competenze:["Percezione"]};
 const catalog={edition:"2014",subclasses:[{name:"Collegio della Sapienza",parent:"Bardo",source:{edition:"2014",title:"Manuale"}}]};
 const choice={hpMode:"fixed",increaseCurrent:true,subclass:"Collegio della Sapienza",catalog};
 expect(()=>buildLevelUpPatch(a,choice)).toThrow(/3 nuove competenze/);
 expect(buildLevelUpPatch(a,{...choice,loreSkills:["Arcano","Natura","Storia"]}).competenze).toEqual(["Percezione","Arcano","Natura","Storia"]);
});

test("single-class Barbarian level 3 selects the verified permanent Divine Fury damage type",()=>{
 const a={classe:"Barbaro",livello:2,regolamento:"2014",cos:14,punti_ferita:25,pf_attuali:20,dadi_vita:"2d12"};
 const source={edition:"2014",title:"Xanathar"},catalog={edition:"2014",subclasses:[{name:"Cammino Dello Zelota",parent:"Barbaro",source}]};
 const opts={hpMode:"fixed",increaseCurrent:true,subclass:"Cammino Dello Zelota",catalog};
 expect(()=>buildLevelUpPatch(a,opts)).toThrow(/Furia Divina/);
 expect(buildLevelUpPatch(a,{...opts,divineFuryType:"necrotico"})).toMatchObject({livello:"3",sottoclasse:"Cammino Dello Zelota",furia_divina_tipo:"necrotico"});
});

test("single-class level up grants one Rune Knight replacement entitlement",()=>{
 const a={classe:"Guerriero",sottoclasse:"Cavaliere Runico",livello:4,regolamento:"2014",for:16,des:12,cos:14,punti_ferita:36,pf_attuali:24,dadi_vita:"4d10"};
 expect(buildLevelUpPatch(a,{hpMode:"fixed",increaseCurrent:true},{})).toMatchObject({livello:"5",runa_sostituzione_livello:5});
});

test('Barbarian 19 → 20 applies Primal Champion after normal class die, retroactive Constitution and retains missing HP',()=>{
 const barbarian={classe:'Barbaro',sottoclasse:'Cammino del Berserker',livello:'19',regolamento:'2014',for:'20',des:'14',cos:'20',int:'10',sag:'12',car:'10',punti_ferita:'220',pf_attuali:'200',dadi_vita:'19d12',bonus_competenza:'+6'};
 const p=buildLevelUpPatch(barbarian,{hpMode:'fixed',increaseCurrent:true,applyProficiency:true});expect(p).toMatchObject({livello:'20',for:'24',cos:'24',punti_ferita:'272',pf_attuali:'252',dadi_vita:'20d12'});
 const noCurrent=buildLevelUpPatch(barbarian,{hpMode:'fixed',increaseCurrent:false,applyProficiency:true});expect(noCurrent.punti_ferita).toBe('272');expect(noCurrent.pf_attuali).toBe('200');
 expect(()=>buildLevelUpPatch({...barbarian,livello:'20'}, {hpMode:'fixed',increaseCurrent:true})).toThrow();
});
