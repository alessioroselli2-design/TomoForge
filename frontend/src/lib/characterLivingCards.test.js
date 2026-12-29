import { spellLevel, availableSpellSlots, knownSpell, prepareSpell, activeEffects, spellDefaults, activateSpell, addCondition, nextRound, endEffect } from "./characterLivingCards";
const spell=(name="Benedizione",level="1",attributes={})=>({id:"card-"+name,type:"spell",name,attributes:{livello:level,durata:"1 minuto",concentrazione:"Sì",...attributes}});
const attrs={punti_ferita:20,pf_attuali:18,incantesimi:["Benedizione","Luce","Scudo"],slot_incantesimi:[{livello:1,totale:2,usati:1,recupero:"lungo",extra:true},{livello:2,totale:1,usati:0,recupero:"breve"},{livello:3,totale:1,usati:1},{totale:3},{livello:4,totale:3,usati:"?"}]};
const options={id:"one",slot:"0",concentration:true,mode:"rounds",rounds:"3",note:"alleati"};
test("recognizes explicit levels and only eligible slots",()=>{
 expect(spellLevel("Trucchetto")).toBe(0);
 expect(spellLevel("2° livello")).toBe(2);
 expect(spellLevel("??")).toBeNull();
 expect(availableSpellSlots(attrs,1).map(s=>s.index)).toEqual([0,1]);
 expect(availableSpellSlots(attrs,2).map(s=>s.index)).toEqual([1]);
 expect(availableSpellSlots(attrs,0)).toEqual([]);
});
test("cast consumes exactly one slot and creates active effect in the same patch",()=>{
 const patch=activateSpell(attrs,spell(),options);
 expect(patch.slot_incantesimi[0]).toEqual({...attrs.slot_incantesimi[0],usati:2});
 expect(patch.slot_incantesimi.slice(1)).toEqual(attrs.slot_incantesimi.slice(1));
 expect(patch.effetti_attivi[0]).toMatchObject({name:"Benedizione",concentration:true,remaining_rounds:10,source_card_id:"card-Benedizione",note:"alleati"});
 expect(attrs.slot_incantesimi[0].usati).toBe(1);
 expect(patch.pf_attuali).toBeUndefined();
 expect(()=>activateSpell({...attrs,...patch},spell(),options)).toThrow(/slot/);
});
test("higher-level slot is accepted, lower-level slot is rejected",()=>{
 expect(activateSpell(attrs,spell(),{...options,slot:"1"}).slot_incantesimi[1].usati).toBe(1);
 expect(()=>activateSpell(attrs,spell("Scudo","2"),options)).toThrow(/slot/);
});
test("instantaneous spells and cantrips respect card rules even with conflicting options",()=>{
 expect(activateSpell(attrs,spell("Luce","Trucchetto",{durata:"Istantanea",concentrazione:"No"}),options)).toEqual({});
 expect(activateSpell(attrs,spell("Scudo","1",{durata:"Istantanea",concentrazione:"No"}),options)).not.toHaveProperty("effetti_attivi");
 expect(spellDefaults(spell("Luce","0",{durata:"Istantanea",concentrazione:"No"})).mode).toBe("instant");
 expect(activateSpell(attrs,spell(),{...options,mode:"instant",concentration:false}).effetti_attivi[0]).toMatchObject({concentration:true,remaining_rounds:10});
});
test("unlisted spells must be added once; exceptional casts remain separate",()=>{
 expect(()=>activateSpell(attrs,spell("Scudo"),{...options,slot:"free"})).toThrow(/slot/);
 expect(()=>activateSpell(attrs,spell("Nuovo"),{...options,confirmKnown:true})).toThrow(/grimorio/);
 const prepared={...attrs,...prepareSpell(attrs,spell("Nuovo"))};
 expect(knownSpell(prepared,spell("Nuovo"))).toBe(true);
 expect(activateSpell(prepared,spell("Nuovo"),{...options,slot:"free",specialCast:true})).not.toHaveProperty("slot_incantesimi");
 expect(knownSpell({incantesimi:[{reference_id:"ref"}]},{name:"Altro",reference_ids:["ref"]})).toBe(true);
 expect(knownSpell({incantesimi:[{nome:"Nuovo",preparato:false}]},spell("Nuovo"))).toBe(false);
});
test("concentration replacement is automatic and other effects survive",()=>{
 const first=activateSpell(attrs,spell(),options);
 const condition=addCondition({...attrs,...first},{id:"condition",name:"Prono",mode:"manual",note:""});
 const current={...attrs,...first,...condition};
 const next=activateSpell(current,spell("Scudo","1"),{...options,id:"two",slot:"1"});
 expect(next.effetti_attivi.map(e=>e.id)).toEqual(["condition","two"]);
});
test("automatically parses localized durations and selects the lowest slot; incomplete fields do not spend a slot",()=>{
 expect(spellDefaults(spell("Benedizione","1",{durata:"Concentrazione, fino a 10 minuti",concentrazione:""}))).toMatchObject({concentration:true,mode:"rounds",rounds:100});
 expect(spellDefaults(spell("Benedizione","1",{durata:"Concentración, hasta 1 minuto",concentrazione:""}))).toMatchObject({concentration:true,rounds:10});
 expect(spellDefaults(spell("Benedizione","1",{durata:"8 ore",concentrazione:"No"}))).toMatchObject({mode:"rounds",rounds:4800});
 expect(activateSpell(attrs,spell(),{id:"auto"}).slot_incantesimi[0].usati).toBe(2);
 expect(()=>activateSpell(attrs,spell("Benedizione","1",{durata:"",concentrazione:""}),options)).toThrow(/Durata/);
 expect(()=>activateSpell(attrs,spell("Benedizione","1",{durata:"Istantanea",concentrazione:"Sì"}),options)).toThrow(/Durata/);
});
test("rounds expire only timed effects; manual conditions stay until removed",()=>{
 const first=activateSpell(attrs,spell("Benedizione","1",{durata:"1 round"}),options);
 const second=addCondition({...attrs,...first},{id:"c",name:"Prono",mode:"manual",note:""});
 const state={...attrs,...first,...second};
 expect(nextRound(state).effetti_attivi.map(e=>e.id)).toEqual(["c"]);
 expect(endEffect(state,"c").effetti_attivi.map(e=>e.id)).toEqual(["one"]);
 expect(()=>addCondition(state,{id:"c2",name:"prono",mode:"manual"})).toThrow(/già attiva/);
 expect(()=>addCondition(state,{id:"c2",name:"Test",mode:"rounds",rounds:"0"})).toThrow(/round/);
});
test("malformed saved effects are not overwritten and slot change is atomic",()=>{
 const corrupt={...attrs,effetti_attivi:[{id:"bad"}]};
 expect(()=>activeEffects(corrupt)).toThrow();
 expect(()=>activateSpell(corrupt,spell(),options)).toThrow();
 expect(()=>nextRound(corrupt)).toThrow();
 expect(attrs.slot_incantesimi[0].usati).toBe(1);
});


test("a character at zero HP or incapacitated cannot spend a slot",()=>{
 expect(()=>activateSpell({...attrs,pf_attuali:0},spell(),options)).toThrow(/0 PF/);
 const condition=addCondition(attrs,{id:"incap",name:"Incapacitato",mode:"manual",note:""});
 expect(()=>activateSpell({...attrs,...condition},spell(),options)).toThrow(/incapacitato/);
});
