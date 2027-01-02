import {championTurnStart} from "./advancedClassRules";
import { spellLevel, availableSpellSlots, knownSpell, prepareSpell, assignKnownSpellClass, legacySpellClassChoices, additionalSpellClassChoices, activeEffects, spellDefaults, spellCastingTime, ritualCastPlan, spellCastBlock, spellHealingPlan, resolveSpellHealing, activateSpell, addCondition, nextRound, endEffect } from "./characterLivingCards";
const spell=(name="Benedizione",level="1",attributes={})=>({id:"card-"+name,type:"spell",name,attributes:{livello:level,tempo_lancio:"1 azione",durata:"1 minuto",concentrazione:"Sì",...attributes}});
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
 expect(()=>activateSpell({...attrs,...patch},spell(),options)).toThrow(/Concentrazione già occupata/);
 expect(()=>activateSpell({...attrs,...patch},spell("Scudo","1",{durata:"Istantanea",concentrazione:"No"}),{...options,id:"second",slot:"1"})).toThrow(/Azione già utilizzata/);
});
test("higher-level slot is accepted, lower-level slot is rejected",()=>{
 expect(activateSpell(attrs,spell(),{...options,slot:"1"}).slot_incantesimi[1].usati).toBe(1);
 expect(()=>activateSpell(attrs,spell("Scudo","2"),options)).toThrow(/slot/);
});
test("instantaneous spells and cantrips respect card rules even with conflicting options",()=>{
 expect(activateSpell(attrs,spell("Luce","Trucchetto",{durata:"Istantanea",concentrazione:"No"}),options)).toMatchObject({turno_gioco:{action:true}});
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
test("a new concentration is blocked until the player explicitly ends the old effect, preserves unrelated effects",()=>{
 const first=activateSpell(attrs,spell(),options);
 const condition=addCondition({...attrs,...first},{id:"condition",name:"Prono",mode:"manual",note:""});
 let current={...attrs,...first,...condition};
 current={...current,...nextRound(current)};
 expect(()=>activateSpell(current,spell("Scudo","1"),{...options,id:"two",slot:"1"})).toThrow(/Concentrazione già occupata/);
 const ended={...current,...endEffect(current,"one")};
 expect(ended.slot_incantesimi).toEqual(current.slot_incantesimi);expect(ended.turno_gioco).toEqual(current.turno_gioco);
 const next=activateSpell(ended,spell("Scudo","1"),{...options,id:"two",slot:"1"});
 expect(next.effetti_attivi.map(e=>e.id)).toEqual(["condition","two"]);
 expect(next.effetti_attivi.filter(e=>e.concentration)).toHaveLength(1);
 expect(()=>activateSpell(ended,spell("Scudo","1"),{...options,id:"invalid",slot:"3"})).toThrow(/slot disponibile/);
 expect(current.effetti_attivi.find(r=>r.id==="one")).toBeTruthy();
 const ordinary=activateSpell(current,spell("Scudo","1",{durata:"Istantanea",concentrazione:"No"}),{...options,id:"ordinary",slot:"1"});
 expect(ordinary).not.toHaveProperty("effetti_attivi");
 expect(current.effetti_attivi.find(r=>r.id==="one").concentration).toBe(true);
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

const quick=(name,level,time)=>spell(name,level,{tempo_lancio:time,durata:"Istantanea",concentrazione:"No"});
test("the 2014 turn blocks two actions and a bonus spell alongside a leveled action spell in both orders",()=>{
 const action=quick("Scudo",1,"1 azione"),bonus=quick("Benedizione",1,"1 azione bonus"),cantrip=quick("Luce",0,"1 azione");
 let current={...attrs,...activateSpell(attrs,action,{id:"a"})};
 expect(()=>activateSpell(current,cantrip,{id:"b"})).toThrow(/Azione già utilizzata/);
 expect(()=>activateSpell(current,bonus,{id:"b"})).toThrow(/incompatibile/);
 current={...attrs,...activateSpell(attrs,bonus,{id:"a"})};
 expect(()=>activateSpell(current,action,{id:"b"})).toThrow(/solo un trucchetto/);
 expect(activateSpell(current,cantrip,{id:"b"}).turno_gioco).toMatchObject({action:true,bonus:true});
 expect(()=>activateSpell(current,bonus,{id:"b"})).toThrow(/Azione bonus già utilizzata/);
 current={...attrs,...activateSpell(attrs,cantrip,{id:"a"})};
 expect(activateSpell(current,bonus,{id:"b"}).turno_gioco).toMatchObject({action:true,bonus:true});
});
test("reaction on the character turn respects bonus spells; off-turn reaction remains possible and only once",()=>{
 const bonus=quick("Benedizione",1,"1 azione bonus"),reaction=quick("Scudo",1,"1 reazione, quando vieni colpito");
 const state={...attrs,...activateSpell(attrs,bonus,{id:"bonus"})};
 expect(()=>activateSpell(state,reaction,{id:"r",reactionOutside:false})).toThrow(/solo un trucchetto/);
 const used={...state,...activateSpell(state,reaction,{id:"r",reactionOutside:true})};
 expect(used.turno_gioco.reaction).toBe(true);
 expect(()=>activateSpell(used,reaction,{id:"r2",reactionOutside:true})).toThrow(/Reazione già utilizzata/);
 expect(nextRound(used).turno_gioco).toMatchObject({round:2,action:false,bonus:false,reaction:false,bonusSpell:false});
});
test("2024 uses one slot per turn, but allows a free bonus spell after a slotted action",()=>{
 const state={...attrs,regolamento:"2024"},action=quick("Scudo",1,"1 action"),bonus=quick("Benedizione",1,"1 bonus action");
 const used={...state,...activateSpell(state,action,{id:"a"})};
 expect(()=>activateSpell(used,bonus,{id:"b"})).toThrow(/già consumato uno slot/);
 expect(activateSpell(used,bonus,{id:"b",slot:"free",specialCast:true}).turno_gioco.bonus).toBe(true);
});
test("casting times are derived from card fields, including translated data; invalid and long times do not spend a slot",()=>{
 expect(spellCastingTime(quick("Scudo",1,"1 acción adicional")).kind).toBe("bonus");
 expect(spellCastingTime({attributes:{casting_time:"1 reaction, when hit"}}).kind).toBe("reaction");
 expect(spellCastingTime({attributes:{azione:"Azione aggiuntiva"}}).kind).toBe("bonus");
 expect(()=>activateSpell(attrs,quick("Scudo",1,"10 minuti"),{id:"a"})).toThrow(/Lancio prolungato/);
 expect(()=>activateSpell(attrs,quick("Scudo",1,""),{id:"a"})).toThrow(/Tempo di lancio/);
});

test("subclass spell access is level-specific, automatic for domain spells but not patron choices",()=>{
 const source={edition:"2014"};
 const access=(name,parent,subclass,classLevel,spellLevel,mode,extra={})=>({name,parent,subclass,classLevel,spellLevel,mode,source,...extra});
 const catalog={edition:"2014",spellAccess:[
  access("Palla di Fuoco","Chierico","Dominio della Luce",5,3,"prepared"),
  access("Palla di Fuoco","Warlock","L'Immondo",5,3,"expanded"),
  access("Passo Velato","Druido","Circolo della Terra",3,2,"prepared",{terrain:"Costa"})
 ]};
 const fire=spell("Palla di Fuoco","3",{classi:"Mago, Stregone",durata:"Istantanea",concentrazione:"No"});
 const cleric={...attrs,classe:"Chierico",livello:5,sottoclasse:"Dominio della Luce",regolamento:"2014",incantesimi:[],slot_incantesimi:[{livello:3,totale:2,usati:0}]};
 expect(knownSpell(cleric,fire,{catalog})).toBe(true);
 expect(activateSpell(cleric,fire,{catalog,id:"fire"}).slot_incantesimi[0].usati).toBe(1);
 expect(knownSpell({...cleric,livello:4},fire,{catalog})).toBe(false);
 expect(()=>prepareSpell({...cleric,sottoclasse:"Dominio della Vita"},fire,{catalog})).toThrow(/singole classi/);
 const warlock={...cleric,classe:"Warlock",sottoclasse:"L'Immondo"};
 expect(knownSpell(warlock,fire,{catalog})).toBe(false);
 expect(knownSpell({...warlock,...prepareSpell(warlock,fire,{catalog})},fire,{catalog})).toBe(true);
 const land={...cleric,classe:"Druido",sottoclasse:"Circolo della Terra",livello:3,terreno_circolo:"Costa"};
 const mist=spell("Passo Velato","2",{classi:"Mago, Stregone",tempo_lancio:"1 azione bonus",durata:"Istantanea",concentrazione:"No"});
 expect(knownSpell(land,mist,{catalog})).toBe(true);
 expect(knownSpell({...land,terreno_circolo:"Foresta"},mist,{catalog})).toBe(false);
 expect(knownSpell(land,{...mist,attributes:{...mist.attributes,livello:3}},{catalog})).toBe(false);
});
test("multiclass cannot borrow unrelated subclass spell access or a cantrip from another class",()=>{
 const a={...attrs,classe:"Chierico",sottoclasse:"Dominio della Vita",livello:7,regolamento:"2014",livelli_classi:[{classe:"Chierico",livello:5,sottoclasse:"Dominio della Vita"},{classe:"Guerriero",livello:2,sottoclasse:""}],incantesimi:[]};
 expect(()=>prepareSpell(a,spell("Palla di Fuoco","3",{classi:"Mago, Stregone"}))).toThrow(/singole classi/);
 expect(()=>prepareSpell(a,spell("Deflagrazione Occulta","0",{classi:"Warlock"}))).toThrow(/singole classi/);
});


test("verified core class membership prevents learning or casting unrelated spells",()=>{
 const cleric={...attrs,classe:"Chierico",livello:5,regolamento:"2014",sag:18,int:16};
 const catalog={edition:"2014",baseSpellAccess:[{name:"Dardo Incantato",spellLevel:1,classes:["wizard","sorcerer"],coreIndexed:true},{name:"Cura Ferite",spellLevel:1,classes:["cleric","druid"],coreIndexed:true}]};
 const magic=spell("Dardo Incantato",1);
 expect(()=>prepareSpell(cleric,magic,{catalog})).toThrow(/non disponibile/);
 expect(spellCastBlock(cleric,magic,{catalog})).toMatch(/non disponibile/);
 expect(prepareSpell(cleric,spell("Cura Ferite",1),{catalog}).incantesimi).toContainEqual({nome:"Cura Ferite",card_id:"card-Cura Ferite",classe_incantatrice:"cleric",livello_incantesimo:1});
 expect(()=>prepareSpell(cleric,spell("Sconosciuto",1),{catalog})).toThrow(/non disponibile/);
 expect(prepareSpell({...cleric,classe:"Mago"},magic,{catalog}).incantesimi).toContainEqual({nome:"Dardo Incantato",card_id:"card-Dardo Incantato",classe_incantatrice:"wizard",livello_incantesimo:1,origine_libro:"livello"});
});


test("preparation counts by class, and choices overlapping multiple classes are explicit",()=>{
 const catalog={edition:"2014",baseSpellAccess:[
  {name:"Cura Ferite",spellLevel:1,classes:["cleric","druid"],coreIndexed:true},
  {name:"Benedizione",spellLevel:1,classes:["cleric"],coreIndexed:true},
  {name:"Santuario",spellLevel:1,classes:["cleric"],coreIndexed:true}
 ]};
 const a={classe:"Chierico",livello:1,regolamento:"2014",sag:12,incantesimi:["Benedizione","Santuario"]};
 expect(()=>prepareSpell(a,spell("Cura Ferite",1),{catalog})).toThrow(/Limite/);
 const multi={...a,livello:2,livelli_classi:[{classe:"Chierico",livello:1},{classe:"Druido",livello:1}],incantesimi:[]};
 expect(()=>prepareSpell(multi,spell("Cura Ferite",1),{catalog})).toThrow(/Scegli per quale classe/);
 expect(prepareSpell(multi,spell("Cura Ferite",1),{catalog,learningClass:"druid"}).incantesimi[0]).toMatchObject({classe_incantatrice:"druid",livello_incantesimo:1});
});


test("third-caster restricted schools preserve one off-school initial choice",()=>{
 const catalog={edition:"2014",baseSpellAccess:[
  {name:"Dardo Incantato",spellLevel:1,classes:["wizard"],coreIndexed:true},
  {name:"Charme su Persone",spellLevel:1,classes:["wizard"],coreIndexed:true},
  {name:"Sonno",spellLevel:1,classes:["wizard"],coreIndexed:true}
 ],baseSpells:[spell("Sonno",1,{scuola:"Ammaliamento"})]};
 const a={classe:"Guerriero",sottoclasse:"Cavaliere Mistico",livello:3,regolamento:"2014",int:16,incantesimi:["Sonno"]};
 expect(()=>prepareSpell(a,spell("Charme su Persone",1,{scuola:"Ammaliamento"}),{catalog})).toThrow(/fuori dalle scuole/);
 expect(prepareSpell(a,spell("Dardo Incantato",1,{scuola:"Invocazione"}),{catalog}).incantesimi[1]).toMatchObject({classe_incantatrice:"fighter",livello_incantesimo:1});
});


test("editable spell labels cannot override verified 2014 class membership",()=>{
 const a={classe:"Chierico",livello:3,regolamento:"2014",sag:16};
 const catalog={edition:"2014",baseSpellAccess:[{name:"Dardo Incantato",spellLevel:1,classes:["wizard","sorcerer"],coreIndexed:true}]};
 expect(()=>prepareSpell(a,spell("Dardo Incantato",1,{classi:["Chierico"]}),{catalog})).toThrow(/non disponibile/);
});

test("legacy overlapping multiclass spells can be attributed without guessing",()=>{
 const catalog={edition:"2014",baseSpellAccess:[{name:"Cura Ferite",spellLevel:1,classes:["cleric","druid"],coreIndexed:true}]};
 const a={classe:"Chierico",livello:2,regolamento:"2014",sag:14,livelli_classi:[{classe:"Chierico",livello:1},{classe:"Druido",livello:1}],incantesimi:["Cura Ferite"]};
 const card=spell("Cura Ferite",1);
 expect(legacySpellClassChoices(a,card,{catalog}).map(c=>c.id)).toEqual(["cleric","druid"]);
 expect(()=>assignKnownSpellClass(a,card,"wizard",{catalog})).toThrow(/non corrisponde/);
 const next={...a,...assignKnownSpellClass(a,card,"druid",{catalog})};
 expect(next.incantesimi).toEqual([{nome:"Cura Ferite",classe_incantatrice:"druid",livello_incantesimo:1}]);
 expect(legacySpellClassChoices(next,card,{catalog})).toEqual([]);
});


test("2014 rituals require reviewed metadata and an eligible source class, and don't spend slots",()=>{
 const ritual=spell("Individuazione del Magico",1,{rituale:true,durata:"10 minuti",concentrazione:"Sì"});
 const catalog={edition:"2014",baseSpells:[ritual],baseSpellAccess:[{name:ritual.name,spellLevel:1,classes:["wizard","cleric","sorcerer"],coreIndexed:true}]};
 const a={classe:"Chierico",livello:3,sag:16,regolamento:"2014",incantesimi:[ritual.name],slot_incantesimi:[{livello:1,totale:4,usati:4}]};
 expect(ritualCastPlan(a,ritual,{catalog}).rounds).toBe(101);
 expect(()=>activateSpell(a,ritual,{catalog,ritual:true,id:"ritual"})).toThrow(/prolungato/);
 const patch=activateSpell(a,ritual,{catalog,ritual:true,completedLongCast:true,id:"ritual"});
 expect(patch.slot_incantesimi).toBeUndefined();
 expect(patch.effetti_attivi[0]).toMatchObject({name:ritual.name,remaining_rounds:100,concentration:true});
 expect(patch.turno_gioco.round).toBe(102);
 expect(ritualCastPlan({...a,classe:"Stregone"},ritual,{catalog})).toBeNull();
 expect(ritualCastPlan(a,ritual,{catalog:{...catalog,baseSpells:[{...ritual,attributes:{...ritual.attributes,rituale:false}}]}})).toBeNull();
 const wizard={...a,classe:"Mago",int:16,incantesimi:[{nome:ritual.name,classe_incantatrice:"wizard",livello_incantesimo:1,preparato:false,origine_libro:"livello"}]};
 expect(knownSpell(wizard,ritual,{catalog})).toBe(false);
 expect(ritualCastPlan(wizard,ritual,{catalog}).casters[0].id).toBe("wizard");
 expect(activateSpell(wizard,ritual,{catalog,ritual:true,completedLongCast:true,id:"wizard-ritual"}).effetti_attivi[0].name).toBe(ritual.name);
});
test("completed long casting must start with free concentration, then consumes a slot and elapses timed effects",()=>{
 const card=spell("Scudo",1,{tempo_lancio:"1 minuto",durata:"Istantanea",concentrazione:"No"});
 const initial=activateSpell(attrs,spell(),options);
 const condition=addCondition({...attrs,...initial},{id:"short",name:"Prono",mode:"rounds",rounds:2,note:""});
 const a={...attrs,...initial,...condition,prove_concentrazione:[{effect:"one",dc:10}]};
 expect(()=>activateSpell(a,card,{completedLongCast:true,id:"done",slot:"1"})).toThrow(/Concentrazione già occupata/);
 const ended={...a,...endEffect(a,"one")};const patch=activateSpell(ended,card,{completedLongCast:true,id:"done",slot:"1"});
 expect(patch.slot_incantesimi[1].usati).toBe(1);
 expect(patch.effetti_attivi).toEqual([]);
 expect(patch.prove_concentrazione).toEqual([]);
 expect(patch.turno_gioco.round).toBe(11);
});

test("a multiclass character can acquire the same spell independently without overwriting its first class",()=>{
 const card=spell("Cura Ferite",1,{durata:"Istantanea",concentrazione:"No"});
 const catalog={edition:"2014",baseSpells:[card],baseSpellAccess:[{name:card.name,spellLevel:1,classes:["cleric","druid"],coreIndexed:true}]};
 const a={classe:"Chierico",livello:2,regolamento:"2014",sag:16,livelli_classi:[{classe:"Chierico",livello:1},{classe:"Druido",livello:1}],incantesimi:[{nome:card.name,classe_incantatrice:"cleric",livello_incantesimo:1,card_id:card.id}]};
 expect(additionalSpellClassChoices(a,card,{catalog}).map(c=>c.id)).toEqual(["druid"]);
 expect(()=>prepareSpell(a,card,{catalog,learningClass:"cleric"})).toThrow(/già disponibile/);
 const next={...a,...prepareSpell(a,card,{catalog,learningClass:"druid"})};
 expect(next.incantesimi).toEqual([a.incantesimi[0],{nome:card.name,classe_incantatrice:"druid",livello_incantesimo:1,card_id:card.id}]);
 expect(additionalSpellClassChoices(next,card,{catalog})).toEqual([]);
 const ambiguous={...a,incantesimi:[card.name]};
 expect(additionalSpellClassChoices(ambiguous,card,{catalog})).toEqual([]);
 expect(()=>prepareSpell(ambiguous,card,{catalog,learningClass:"druid"})).toThrow(/associato/);
});

test("reviewed spell timing and concentration override an editable personal card",()=>{
 const owned=spell("Parola Guaritrice",1,{tempo_lancio:"1 azione",durata:"1 minuto",concentrazione:"Sì"});
 const ref={...owned,id:"reference:healing-word",referenceOnly:true,attributes:{...owned.attributes,tempo_lancio:"1 azione bonus",durata:"Istantanea",concentrazione:"No"}};
 const catalog={edition:"2014",baseSpells:[ref],baseSpellAccess:[{name:ref.name,spellLevel:1,classes:["cleric"],coreIndexed:true}]};
 const a={classe:"Chierico",livello:1,sag:16,regolamento:"2014",pf_attuali:18,incantesimi:[owned.name],slot_incantesimi:[{livello:1,totale:2,usati:0}]};
 const patch=activateSpell(a,owned,{catalog,id:"healing",slot:"0"});
 expect(patch.turno_gioco.bonus).toBe(true);
 expect(patch.turno_gioco.action).toBe(false);
 expect(patch.slot_incantesimi[0].usati).toBe(1);
 expect(patch.effetti_attivi).toBeUndefined();
});
test("third-caster learning cannot substitute a personal card school for the reviewed school",()=>{
 const choice=spell("Charme su Persone",1,{scuola:"Invocazione"});
 const verified={...choice,id:"reference:charm",attributes:{...choice.attributes,scuola:"Ammaliamento"}};
 const catalog={edition:"2014",baseSpells:[spell("Sonno",1,{scuola:"Ammaliamento"}),verified],baseSpellAccess:[{name:"Sonno",spellLevel:1,classes:["wizard"],coreIndexed:true},{name:choice.name,spellLevel:1,classes:["wizard"],coreIndexed:true}]};
 const a={classe:"Guerriero",sottoclasse:"Cavaliere Mistico",livello:3,regolamento:"2014",int:16,incantesimi:["Sonno"]};
 expect(()=>prepareSpell(a,choice,{catalog})).toThrow(/fuori dalle scuole/);
});

test("mass healing and prayer scale from their own spell level, including Life domain bonuses",()=>{
 const a={classe:"Chierico",sottoclasse:"Dominio della Vita",livello:6,sag:16,regolamento:"2014",punti_ferita:50,pf_attuali:5};
 const prayer=spell("Preghiera di Guarigione",2,{tempo_lancio:"10 minuti",durata:"Istantanea",concentrazione:"No"});
 expect(spellHealingPlan(a,prayer,3)).toMatchObject({dice:3,sides:8,multi:true,bonus:5,selfBonus:5});
 expect(resolveSpellHealing(a,prayer,3,{healTarget:"self",healOther:true,healRoll:12,healMissingHP:20})).toMatchObject({amount:20,self:25,patch:{pf_attuali:"30"}});
 const mass=spell("Parola Guaritrice di Massa",3,{tempo_lancio:"1 azione bonus",durata:"Istantanea",concentrazione:"No"});
 expect(spellHealingPlan(a,mass,3)).toMatchObject({dice:1,sides:4,multi:true});
 expect(resolveSpellHealing(a,mass,3,{healTarget:"ally",healRoll:4,healMissingHP:12})).toMatchObject({amount:12,self:5});
 expect(()=>resolveSpellHealing(a,mass,2,{healTarget:"ally",healRoll:4,healMissingHP:12})).toThrow(/non è disponibile/i);
});
test("Heal has a fixed upcast amount without a casting modifier or dice and clears blindness and deafness",()=>{
 const card=spell("Guarigione",6,{durata:"Istantanea",concentrazione:"No"});
 const a={classe:"Chierico",livello:13,sag:18,regolamento:"2014",punti_ferita:120,pf_attuali:10};
 const blind=addCondition(a,{name:"Accecato",id:"blind",mode:"manual",note:""});
 const poison=addCondition({...a,...blind},{name:"Avvelenato",id:"poison",mode:"manual",note:""});
 expect(spellHealingPlan(a,card,7)).toMatchObject({fixed:80,dice:0});
 const result=resolveSpellHealing({...a,...poison},card,7,{healTarget:"self"});
 expect(result.amount).toBe(80);
 expect(result.patch.pf_attuali).toBe("90");
 expect(result.patch.effetti_attivi.map(r=>r.name)).toEqual(["Avvelenato"]);
});

test("Champion Survivor heals at start of personal turn only, at half HP or less but not at zero",()=>{
 const a={classe:"Guerriero",sottoclasse:"Campione",regolamento:"2014",livello:18,cos:16,punti_ferita:100,pf_attuali:50};
 const p=championTurnStart(a);expect(p.pf_attuali).toBe("58");
 expect(championTurnStart({...a,...p})).toEqual({});
 expect(nextRound({...a,pf_attuali:40,...{turno_gioco:p.turno_gioco}}).pf_attuali).toBe("48");
 expect(championTurnStart({...a,pf_attuali:51}).pf_attuali).toBeUndefined();
 expect(championTurnStart({...a,pf_attuali:0}).pf_attuali).toBeUndefined();
 expect(championTurnStart({...a,livello:17})).toEqual({});
 expect(championTurnStart({...a,sottoclasse:"Samurai"})).toEqual({});
});

test("Fortunato on verified spell attack spends one separate point and one spell slot, selects actual caster die",()=>{
 const card=spell("Raggio di Infermità",1,{durata:"Istantanea",concentrazione:"No",classi:"Mago",attacco_incantesimo:"ranged"});
 const a={...attrs,classe:"Mago",livello:5,regolamento:"2014",int:18,talenti:["Fortunato"],incantesimi:[card.name],slot_incantesimi:[{livello:1,totale:4,usati:1,recupero:"lungo"}]};
 const catalog={edition:"2014",baseSpells:[card]};
 const event={id:"lucky-spell",slot:"0",catalog,luckySpell:true,luckyOriginal:2,luckyOther:19,luckyExtra:9,luckyMode:"disadvantage",luckyChoice:"second",luckyAC:17};
 const p=activateSpell(a,card,event);
 expect(p).toMatchObject({slot_incantesimi:[{livello:1,totale:4,usati:2}],risorse_gioco:[{nome:"Fortunato",totale:3,usati:1}],turno_gioco:{action:true,lastLuckySpellAttack:{name:card.name,caster:"Mago",natural:19,total:26,outcome:"hit"}}});
 expect(nextRound({...a,...p}).turno_gioco.lastLuckySpellAttack).toBeUndefined();
 expect(a.slot_incantesimi[0].usati).toBe(1);expect(a.risorse_gioco).toBeUndefined();
 expect(()=>activateSpell(a,card,{...event,catalog:{edition:"2014",baseSpells:[]}})).toThrow(/verificato/);
 expect(()=>activateSpell({...a,talenti:[]},card,event)).toThrow(/fortuna non disponibile/);
 expect(()=>activateSpell(a,card,{...event,luckyOther:""})).toThrow(/tutti i d20/);
 const cancelled=activateSpell(a,card,{...event,luckyOpposing:true,luckyExtra:""});expect(cancelled.turno_gioco.lastLuckySpellAttack).toMatchObject({natural:2,total:9,outcome:"miss",opposingLuck:true});expect(cancelled.risorse_gioco[0].usati).toBe(1);expect(()=>activateSpell(a,card,{...event,luckyOpposing:true})).toThrow(/annullano/);
});

test("Divine Soul 1 can rescue a verified Wizard spell attack with shared pool and slot, without fabricating a critical",()=>{
 const card=spell("Raggio di Infermità",1,{durata:"Istantanea",concentrazione:"No",classi:"Mago",attacco_incantesimo:"ranged"});
 const a={...attrs,classe:"Mago",sottoclasse:"Scuola di Invocazione",livello:5,regolamento:"2014",livelli_classi:[{classe:"Mago",livello:4,sottoclasse:"Scuola di Invocazione"},{classe:"Stregone",livello:1,sottoclasse:"Anima Divina"}],int:18,car:14,incantesimi:[card.name],slot_incantesimi:[{livello:1,totale:4,usati:1,recupero:"lungo"}]};
 const catalog={edition:"2014",baseSpells:[card]};
 const event={id:"favored-spell",slot:"0",catalog,favoredSpell:true,favoredInitialOutcome:"miss",favoredClass:"wizard",favoredNatural:8,favoredFirst:2,favoredSecond:3,favoredAC:18};
 const p=activateSpell(a,card,event);
 expect(p).toMatchObject({slot_incantesimi:[{livello:1,totale:4,usati:2}],risorse_gioco:[{nome:"Prescelto dagli Dèi",totale:1,usati:1}],turno_gioco:{action:true,lastFavoredSpellAttack:{name:card.name,caster:"Mago",natural:8,before:15,total:20,outcome:"hit",bonus:5}}});
 expect(nextRound({...a,...p}).turno_gioco.lastFavoredSpellAttack).toBeUndefined();
 expect(()=>activateSpell(a,card,{...event,favoredNatural:18})).toThrow(/già colpito/);
 expect(()=>activateSpell(a,card,{...event,favoredClass:"sorcerer"})).toThrow(/classe/);
 expect(()=>activateSpell(a,card,{...event,favoredSecond:5})).toThrow(/d4/);
 expect(()=>activateSpell(a,card,{...event,favoredAC:"",favoredOutcome:"critical"})).toThrow(/esito/);
 expect(a.slot_incantesimi[0].usati).toBe(1);
});

test("Maestro Duellante shares the actual use with weapon attacks and does not spend another spell slot",()=>{
 const {sandboxMultiCharacter}=require("./classSandbox"),{classFeatures,featurePool}=require("./classFeatures"),{restGame}=require("./characterPlay"),{masterDuelistAvailable}=require("./masterDuelist");
 const card={id:"firebolt",type:"spell",name:"Dardo di Fuoco",attributes:{livello:0,tempo_lancio:"1 azione",durata:"Istantanea",concentrazione:"No",classi:"Mago",attacco_incantesimo:"ranged"}};
 const catalog={edition:"2014",baseSpells:[card]};
 const a={...sandboxMultiCharacter([{classe:"Ladro",livello:17,sottoclasse:"Spadaccino"},{classe:"Mago",livello:3}]),incantesimi:[{nome:card.name,classe_incantatrice:"wizard",livello_incantesimo:0}],int:16};
 const options={id:"spell",catalog,duelistSpell:{original:"2",first:"7",second:"20",ac:"18"}};
 expect(masterDuelistAvailable(a)).toBe(true);
 const patch=activateSpell(a,card,options),b={...a,...patch};
 expect(patch.turno_gioco.lastDuelistSpellAttack).toMatchObject({natural:20,outcome:"critical",roll:"advantage",caster:"Mago"});
 expect(patch).not.toHaveProperty("slot_incantesimi");expect(masterDuelistAvailable(b)).toBe(false);
 expect(featurePool(b,classFeatures(b).find(f=>f.id==="master-duelist")).available).toBe(0);
 expect(masterDuelistAvailable({...b,...restGame(b,"breve")})).toBe(true);
 expect(()=>activateSpell(a,card,{...options,duelistSpell:{...options.duelistSpell,original:"19"}})).toThrow(/colpito/);
});
