import { spellLevel, availableSpellSlots, knownSpell, activeEffects, spellDefaults, activateSpell, addCondition, nextRound, endEffect } from "./characterLivingCards";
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
 expect(patch.effetti_attivi[0]).toMatchObject({name:"Benedizione",concentration:true,remaining_rounds:3,source_card_id:"card-Benedizione",note:"alleati"});
 expect(attrs.slot_incantesimi[0].usati).toBe(1);
 expect(patch.pf_attuali).toBeUndefined();
 expect(()=>activateSpell({...attrs,...patch},spell(),options)).toThrow(/slot/);
});
test("higher-level slot is accepted, lower-level slot is rejected",()=>{
 expect(activateSpell(attrs,spell(),{...options,slot:"1"}).slot_incantesimi[1].usati).toBe(1);
 expect(()=>activateSpell(attrs,spell("Scudo","2"),options)).toThrow(/slot/);
});
test("cantrips and instant spells do not add inappropriate effects",()=>{
 expect(activateSpell(attrs,spell("Luce","Trucchetto",{concentrazione:"No"}),{...options,concentration:false,mode:"instant"})).toEqual({});
 expect(activateSpell(attrs,spell("Scudo","1"),{...options,concentration:false,mode:"instant"})).not.toHaveProperty("effetti_attivi");
 expect(spellDefaults(spell("Luce","0",{durata:"Istantanea",concentrazione:"No"})).mode).toBe("instant");
});
test("free casts and unlisted spells require explicit confirmation",()=>{
 expect(()=>activateSpell(attrs,spell("Scudo"),{...options,slot:"free"})).toThrow(/senza slot/);
 expect(()=>activateSpell(attrs,spell("Nuovo"),options)).toThrow(/personaggio/);
 const patch=activateSpell(attrs,spell("Nuovo"),{...options,slot:"free",confirmFree:true,confirmKnown:true});
 expect(patch.slot_incantesimi).toBeUndefined();
 expect(patch.effetti_attivi).toHaveLength(1);
 expect(knownSpell({incantesimi:[{reference_id:"ref"}]},{name:"Altro",reference_ids:["ref"]})).toBe(true);
});
test("concentration can be replaced only explicitly; other effects survive",()=>{
 const first=activateSpell(attrs,spell(),options);
 const condition=addCondition({...attrs,...first},{id:"condition",name:"Prono",mode:"manual",note:""});
 const current={...attrs,...first,...condition};
 expect(()=>activateSpell(current,spell("Scudo","1"),{...options,id:"two",slot:"1"})).toThrow(/concentrazione precedente/);
 const next=activateSpell(current,spell("Scudo","1"),{...options,id:"two",slot:"1",replaceConcentration:true});
 expect(next.effetti_attivi.map(e=>e.id)).toEqual(["condition","two"]);
});
test("rounds expire only timed effects; manual conditions stay until removed",()=>{
 const first=activateSpell(attrs,spell(),{...options,rounds:"1"});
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
