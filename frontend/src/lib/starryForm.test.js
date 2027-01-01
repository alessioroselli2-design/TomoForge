import {activateStarryForm,performStarryArcherAttack,switchStarryForm,sharedWildShape,adjustWildShape,starryEligibility,starryRollTotal,cosmicOmenAvailable,cosmicOmenState,cosmicOmenPool,rollCosmicOmen,applyCosmicOmen} from "./starryForm";
import {activeEffects,sessionEffects,nextRound,endEffect,addCondition,activateSpell,starryChalicePlan} from "./characterLivingCards";
import {restGame} from "./characterPlay";
import {resolveDamageEvent,canResolveDamage} from "./advancedClassRules";
import {STARRY_ID,readStarryState} from "./transformationState";

const spell={id:"spell-1",kind:"spell",name:"Incantesimo",concentration:true,mode:"rounds",remaining_rounds:5,note:"",duration_label:"5 round"};
const druid={classe:"Druido",sottoclasse:"Circolo delle Stelle",livello:"5",sag:"18",classe_armatura:"13",punti_ferita:"40",pf_attuali:"32",slot_incantesimi:[{livello:1,totale:4,usati:1}],effetti_attivi:[spell]};
const activate=(attrs=druid,variant="archer")=>({...attrs,...activateStarryForm(attrs,variant)});

test("uses a single shared pool and stores the transformation separately from compatible legacy effects",()=>{
 const next=activate();
 expect(sharedWildShape(next)).toMatchObject({available:1,total:2});
 expect(next.risorse_gioco).toEqual([{id:"tf:wild-shape",nome:"Forma Selvatica",totale:2,usati:1,recupero:"breve"}]);
 expect(readStarryState(next)).toMatchObject({variant:"archer",remaining_rounds:100,concentration:false});
 expect(activeEffects(next)).toEqual([spell]);
 expect(sessionEffects(next)).toHaveLength(2);
 expect(next.classe_armatura).toBe("13");expect(next.slot_incantesimi).toBe(druid.slot_incantesimi);
 expect(()=>activateStarryForm(next,"dragon")).toThrow("già attiva");
});
test("reuses a saved resource and does not recreate, reset or refund charges",()=>{
 const attrs={...druid,risorse_gioco:[{id:"manual",nome:"Forma selvatica",totale:"2",usati:1,recupero:"breve"},{id:"other",nome:"Altra risorsa",totale:3,usati:1,recupero:"lungo"}]};
 const used=activate(attrs,"chalice");
 expect(used.risorse_gioco).toEqual([{...attrs.risorse_gioco[0],usati:2},attrs.risorse_gioco[1]]);
 const ended={...used,...endEffect(used,STARRY_ID),...nextRound({...used,...endEffect(used,STARRY_ID)})};
 expect(ended.risorse_gioco[0].usati).toBe(2);
 expect(()=>activateStarryForm(ended,"dragon")).toThrow("Non hai utilizzi");
 expect(()=>sharedWildShape({...attrs,risorse_gioco:[...attrs.risorse_gioco,{nome:"Forma Siderale",totale:2,usati:0}]})).toThrow("incompatibili");
});
test("the shared round button advances spells and expires the form without changing slot use",()=>{
 const next=activate();
 const patch=nextRound(next);
 expect(patch.trasformazione_attiva.remaining_rounds).toBe(99);
 expect(patch.effetti_attivi[0].remaining_rounds).toBe(4);
 expect(patch).not.toHaveProperty("risorse_gioco");
 expect(patch).not.toHaveProperty("slot_incantesimi");
 const expired=nextRound({...next,trasformazione_attiva:{...next.trasformazione_attiva,remaining_rounds:1}});
 expect(expired.trasformazione_attiva).toBeNull();
 expect(expired.effetti_attivi[0].concentration).toBe(true);
});
test("rest ends the short-duration transformation, ages concentration and restores shared resources",()=>{
 const next=activate();
 const patch=restGame(next,"breve");
 expect(patch.trasformazione_attiva).toBeNull();
 expect(patch.risorse_gioco[0].usati).toBe(0);
 expect(patch.effetti_attivi).toEqual([]);
 expect(restGame(next,"lungo").trasformazione_attiva).toBeNull();
});
test("incapacitating conditions end the form, ordinary conditions do not and activation is blocked while incapacitated",()=>{
 const next=activate();
 const cond={id:"cond",name:"Stordito",mode:"manual",concentration:false,note:""};
 const patch=addCondition(next,cond);
 expect(patch.trasformazione_attiva).toBeNull();expect(patch.effetti_attivi).toHaveLength(1);expect(patch.effetti_attivi[0].name).toBe("Stordito");
 expect(()=>activateStarryForm({...next,...patch},"archer")).toThrow("incapacitato");
 expect(addCondition(next,{...cond,name:"Prono"})).not.toHaveProperty("trasformazione_attiva");
});
test("higher level constellation switching preserves duration and resource; level 20 uses are unlimited",()=>{
 const next=activate({...druid,livello:"10"},"archer");
 expect(()=>switchStarryForm(next,"dragon")).toThrow(/inizio/);
 const round={...next,...nextRound(next)};
 const patch=switchStarryForm(round,"dragon");
 expect(patch.trasformazione_attiva).toEqual({...round.trasformazione_attiva,variant:"dragon"});
 expect(()=>switchStarryForm({...round,...patch},"chalice")).toThrow(/inizio/);
 expect(round.risorse_gioco).toEqual(next.risorse_gioco);
 expect(()=>switchStarryForm(activate(),"dragon")).toThrow("livello 10");
 const high=activate({...druid,livello:"20"});expect(sharedWildShape(high).unlimited).toBe(true);expect(high).not.toHaveProperty("risorse_gioco");
});
test("only valid 2014 single-class characters activate; physical dice use effective Wisdom exactly once",()=>{
 expect(starryEligibility({...druid,regolamento:"2024"}).ok).toBe(false);
 expect(starryEligibility({...druid,multiclasse:true}).ok).toBe(false);
 expect(()=>activateStarryForm({...druid,sottoclasse:"Circolo della Luna"},"archer")).toThrow();
 expect(starryRollTotal(druid,"archer",["6"])).toBe(10);
 expect(starryRollTotal(druid,"chalice",["6"],20)).toBe(11);
 expect(starryRollTotal({...druid,livello:"10"},"archer",["6","5"])).toBe(15);
 expect(starryRollTotal(druid,"dragon",["4"])).toBe(10);
 expect(starryRollTotal(druid,"dragon",["17"])).toBe(17);
 expect(()=>starryRollTotal(druid,"archer",["9"])).toThrow();
});
test("malformed transformation data is never overwritten by a round",()=>{
 const corrupt={...druid,trasformazione_attiva:{...activate().trasformazione_attiva,remaining_rounds:101}};
 expect(()=>nextRound(corrupt)).toThrow("Trasformazione salvata non riconosciuta");
 expect(activeEffects(corrupt)).toEqual([spell]);
});


test("unifies the two screenshot counters without restoring spent charges or changing other resources",()=>{
 const other={id:"other",nome:"Ira",totale:3,usati:1,recupero:"lungo"};
 const attrs={...druid,risorse_gioco:[{id:"old",nome:"Forma selvatica / forma siderale",totale:2,usati:0,recupero:"breve"},other,{id:"new",nome:"Forma Selvatica",totale:2,usati:1,recupero:"breve"}]};
 expect(sharedWildShape(attrs)).toMatchObject({available:1,total:2,merged:true});
 expect(adjustWildShape(attrs).risorse_gioco).toEqual([{id:"old",nome:"Forma Selvatica / Forma Siderale",totale:2,usati:1,recupero:"breve"},other]);
 const activated=activate(attrs);
 expect(activated.risorse_gioco).toHaveLength(2);
 expect(activated.risorse_gioco[0].usati).toBe(2);
 expect(activated.risorse_gioco[1]).toEqual(other);
 expect(sharedWildShape({...attrs,risorse_gioco:[{...attrs.risorse_gioco[0],usati:1},...attrs.risorse_gioco.slice(1)]}).available).toBe(0);
});

test("Starry Form and subsequent archer attacks consume the same bonus action used by the rest of play",()=>{
 const next=activate();
 expect(next.turno_gioco.bonus).toBe(true);
 expect(()=>performStarryArcherAttack(next)).toThrow(/Azione bonus già utilizzata/);
 expect(()=>activateStarryForm({...druid,turno_gioco:next.turno_gioco},"dragon")).toThrow(/Azione bonus già utilizzata/);
 const advanced={...next,...nextRound(next)};
 expect(performStarryArcherAttack(advanced).turno_gioco.bonus).toBe(true);
 expect(performStarryArcherAttack(advanced)).not.toHaveProperty("risorse_gioco");
});


test("Cosmic Omen derives parity, uses one reaction and total proficiency, and resets on long rest",()=>{
 const catalog={edition:"2014",subclasses:[{name:"Circolo delle Stelle",parent:"Druido",source:{edition:"2014"}}]};
 let a={...druid,livello:10,effetti_attivi:[]};
 expect(cosmicOmenAvailable(a,[],catalog)).toBe(true);
 expect(cosmicOmenAvailable({...a,livello:5},[],catalog)).toBe(false);
 expect(cosmicOmenAvailable(a,[],null)).toBe(false);
 expect(cosmicOmenPool(a).total).toBe(4);
 expect(()=>applyCosmicOmen(a,{roll:3,event:"check",target:"self",beforeRoll:true},[],catalog)).toThrow(/presagio/i);
 a={...a,...rollCosmicOmen(a,5,[],catalog)};
 expect(cosmicOmenState(a)).toEqual({roll:5,direction:-1});
 expect(()=>rollCosmicOmen(a,2,[],catalog)).toThrow(/determinato/);
 expect(()=>applyCosmicOmen(a,{roll:4,event:"attack",target:"visible",distance:10,beforeRoll:true,name:"Creatura dimostrativa"},[],catalog)).toThrow(/9 m/);
 const used=applyCosmicOmen(a,{roll:4,event:"attack",target:"visible",distance:9,beforeRoll:true,name:"Creatura dimostrativa"},[],catalog);
 expect(used.modifier).toBe(-4);
 a={...a,...used.patch};
 expect(cosmicOmenPool(a).available).toBe(3);
 expect(()=>applyCosmicOmen(a,{roll:2,event:"save",target:"self",beforeRoll:true},[],catalog)).toThrow(/Reazione/);
 const short={...a,...restGame(a,"breve")};
 expect(cosmicOmenState(short).direction).toBe(-1);
 expect(cosmicOmenPool(short).available).toBe(3);
 const long={...short,...restGame(short,"lungo")};
 expect(cosmicOmenState(long)).toBeNull();
 expect(cosmicOmenPool(long).available).toBe(4);
 const favorable={...long,...rollCosmicOmen(long,2,[],catalog)};
 expect(applyCosmicOmen(favorable,{roll:6,event:"save",target:"self",beforeRoll:true},[],catalog).modifier).toBe(6);
});
test("Full of Stars applies physical resistance only during active form from druid level 14",()=>{
 const base={...druid,livello:14,effetti_attivi:[]};
 const high=activate(base,"dragon"),low=activate({...base,livello:13},"dragon");
 expect(canResolveDamage(high)).toBe(true);
 expect(resolveDamageEvent(high,{amount:9,type:"Contundente"}).damage).toBe(4);
 expect(resolveDamageEvent(high,{amount:9,type:"Fuoco"}).damage).toBe(9);
 expect(resolveDamageEvent(low,{amount:9,type:"Contundente"}).damage).toBe(9);
 expect(resolveDamageEvent(base,{amount:9,type:"Contundente"}).damage).toBe(9);
 expect(resolveDamageEvent({...high,resistenze:["Contundente"]},{amount:9,type:"Contundente"}).damage).toBe(4);
});


test("Chalice is triggered by a slot-funded healing cast and adds healing without spending another action or slot",()=>{
 const spellCard={type:"spell",id:"cure",name:"Cura Ferite",attributes:{livello:1,tempo_lancio:"1 azione",durata:"Istantanea",concentrazione:"No"}};
 const a=activate({...druid,livello:5,pf_attuali:10,incantesimi:["Cura Ferite"],effetti_attivi:[]},"chalice");
 expect(starryChalicePlan(a,spellCard,1)).toEqual({dice:1,modifier:4});
 const opts={id:"cure",healTarget:"self",healRoll:4,healClass:"druid",chaliceTarget:"self",chaliceRoll:6};
 expect(()=>activateSpell(a,spellCard,{id:"cure"})).toThrow(/Calice/);
 expect(()=>activateSpell(a,spellCard,{...opts,chaliceTarget:"ally",chaliceDistance:10})).toThrow(/9 m/);
 const patch=activateSpell(a,spellCard,opts);
 expect(patch.pf_attuali).toBe("28");
 expect(patch.slot_incantesimi[0].usati).toBe(2);
 expect(patch.turno_gioco.action).toBe(true);
 expect(patch.risorse_gioco).toBeUndefined();
 expect(starryChalicePlan(activate({...druid,livello:10},"chalice"),spellCard,1).dice).toBe(2);
 expect(starryChalicePlan(a,spellCard,1,{slot:"free",specialCast:true})).toBeNull();
 expect(starryChalicePlan(activate(),"chalice",1)).toBeNull();
});

test('Arciere resolves initial and later attacks without double-spending the transformation bonus action',()=>{
 const {starryArcherPlan,resolveStarryArcherAttack}=require('./starryForm');
 const a=activate(druid),input={target:'Orco',distance:18,ac:17,first:12,mode:'normal',cover:'none',rolls:[5]};
 expect(starryArcherPlan(a,input)).toMatchObject({initial:true,bonus:7,total:19,outcome:'hit',dice:1});
 const p=resolveStarryArcherAttack(a,input),b={...a,...p};expect(p.turno_gioco).toMatchObject({bonus:true,lastStarryArcher:{target:'Orco',damage:9,initial:true,outcome:'hit'}});expect(p.turno_gioco.starryInitialArcher).toBeUndefined();
 expect(p).not.toHaveProperty('risorse_gioco');expect(p).not.toHaveProperty('slot_incantesimi');expect(()=>resolveStarryArcherAttack(b,input)).toThrow(/bonus/);
 const later={...b,...nextRound(b)};expect(resolveStarryArcherAttack(later,input).turno_gioco.lastStarryArcher.initial).toBe(false);
 expect(()=>resolveStarryArcherAttack({...a,...require('./turnActions').consumeTurnAction(a,'action')},input)).toThrow(/bonus/);
});
test('Arciere uses druid class-level scaling, total proficiency and Wisdom, including actual critical dice, cover and range',()=>{
 const {starryArcherPlan,resolveStarryArcherAttack}=require('./starryForm');
 const a=activate({...druid,livello:13,livelli_classi:[{classe:'Druido',livello:10,sottoclasse:'Circolo delle Stelle'},{classe:'Ladro',livello:3,sottoclasse:''}]}),input={target:'Orco',distance:12,ac:20,first:20,cover:'three-quarters',rolls:[1,2,3,4]};
 expect(starryArcherPlan(a,input)).toMatchObject({bonus:9,armor:25,dice:4,outcome:'critical'});
 expect(resolveStarryArcherAttack(a,input).turno_gioco.lastStarryArcher.damage).toBe(14);
 expect(()=>resolveStarryArcherAttack(a,{...input,rolls:[1,2]})).toThrow(/4d8/);
 expect(()=>resolveStarryArcherAttack(a,{...input,distance:19})).toThrow(/18 m/);expect(()=>resolveStarryArcherAttack(a,{...input,cover:'full'})).toThrow(/copertura totale/);
 const sniper={...a,talenti:['Cecchino Magico']};expect(starryArcherPlan(sniper,{...input,first:11})).toMatchObject({armor:20,outcome:'hit',dice:2});
 expect(()=>starryArcherPlan(sniper,{...input,distance:20})).toThrow(/18 m/);
 expect(resolveStarryArcherAttack(a,{...input,first:1,rolls:[]}).turno_gioco.lastStarryArcher).toMatchObject({outcome:'miss',damage:0});
});

test('Stars Ranger can mark from the actual initial Archer hit without a second bonus action',()=>{
 const {setRangerOption,favoredFoeActive}=require('./optionalRanger');const {resolveStarryArcherAttack}=require('./starryForm');
 let a=activate({...druid,livello:12,livelli_classi:[{classe:'Druido',livello:6,sottoclasse:'Circolo delle Stelle'},{classe:'Ranger',livello:6,sottoclasse:''}]});a={...a,...setRangerOption(a,'foe',true)};
 const input={target:'Orco',distance:12,ac:12,first:12,rolls:[5],favoredFoe:{mark:true,dealt:9,rolls:[4]}};expect(()=>resolveStarryArcherAttack(a,input)).toThrow(/Concentrazione già occupata/);a={...a,...endEffect(a,spell.id)};
 const p=resolveStarryArcherAttack(a,input),b={...a,...p};expect(p.turno_gioco.lastStarryArcher.initial).toBe(true);expect(p.turno_gioco.lastFavoredFoe.extra).toBe(4);expect(favoredFoeActive(b).rangerFoeTarget).toBe('Orco');expect(p.turno_gioco.bonus).toBe(true);
});

test("Arciere gains advantage only against the named stunned target and cancels independent disadvantage",()=>{
 const {starryArcherPlan,resolveStarryArcherAttack}=require('./starryForm');
 const a0=activate({...druid,livello:7,livelli_classi:[{classe:"Druido",livello:2,sottoclasse:"Circolo delle Stelle"},{classe:"Monaco",livello:5,sottoclasse:""}]});
 const a={...a0,turno_gioco:{...a0.turno_gioco,monkStuns:[{target:"Orco",expiresRound:2}]}};
 const input={target:"Orco",distance:18,ac:16,first:2,second:12,mode:"normal",cover:"none",rolls:[5]};
 expect(starryArcherPlan(a,input)).toMatchObject({natural:12,mode:"advantage",outcome:"hit"});
 expect(resolveStarryArcherAttack(a,input).turno_gioco.lastStarryArcher).toMatchObject({natural:12,monkStunnedTarget:"Orco"});
 expect(starryArcherPlan(a,{...input,mode:"disadvantage",second:""})).toMatchObject({natural:2,mode:"normal",outcome:"miss"});
 expect(starryArcherPlan(a,{...input,target:"Goblin",second:""})).toMatchObject({natural:2,mode:"normal"});
});

test("Arciere exhaustion at level three selects the lower die and cancels stunned advantage on the actual named creature",()=>{
 const {starryArcherPlan,resolveStarryArcherAttack}=require('./starryForm');
 const a0=activate({...druid,livello:7,livelli_classi:[{classe:"Druido",livello:2,sottoclasse:"Circolo delle Stelle"},{classe:"Monaco",livello:5,sottoclasse:""}],indebolimento:"3"});
 const a={...a0,turno_gioco:{...a0.turno_gioco,monkStuns:[{target:"Orco",expiresRound:2}]}};
 const input={target:"Goblin",distance:18,ac:16,first:12,second:2,mode:"normal",cover:"none",rolls:[]};
 expect(starryArcherPlan(a,input)).toMatchObject({natural:2,mode:"disadvantage",outcome:"miss",exhaustionDisadvantage:true});
 expect(resolveStarryArcherAttack(a,input).turno_gioco.lastStarryArcher).toMatchObject({natural:2,roll:"disadvantage",exhaustionDisadvantage:true});
 expect(starryArcherPlan(a,{...input,target:"Orco",second:""})).toMatchObject({natural:12,mode:"normal",outcome:"hit"});
});
test("Cosmic Omen applies before the actual roll, persists the named creature and shared reaction, no retroactive modifier",()=>{
 const catalog={edition:"2014",subclasses:[{name:"Circolo delle Stelle",parent:"Druido",source:{edition:"2014"}}]};
 const a={...druid,livello:6,regolamento:"2014",effetti_attivi:[]},b={...a,...rollCosmicOmen(a,4,[],catalog)},input={event:"save",target:"visible",name:"Alleato",distance:9,roll:3,beforeRoll:true};
 expect(()=>applyCosmicOmen(b,{...input,beforeRoll:false},[],catalog)).toThrow(/prima/);
 expect(()=>applyCosmicOmen(b,{...input,name:""},[],catalog)).toThrow(/creatura/);
 const result=applyCosmicOmen(b,input,[],catalog);
 expect(result.modifier).toBe(3);expect(result.patch.presagio_cosmico_gioco.last).toMatchObject({name:"Alleato",distance:9,event:"save",die:3,modifier:3,beforeRoll:true});expect(result.patch.turno_gioco.reaction).toBe(true);
 const c={...b,...result.patch};expect(cosmicOmenPool(c).available).toBe(2);expect(cosmicOmenState({...c,...restGame(c,"lungo")})).toBeNull();
});
test("self Cosmic Omen automatically modifies the matching actual sheet check exactly once or records a table outcome",()=>{
 const catalog={edition:"2014",subclasses:[{name:"Circolo delle Stelle",parent:"Druido",source:{edition:"2014"}}]};
 const {resolveCheck}=require("./checkRules"),{recordCosmicOmenTableResult}=require("./starryForm");
 const a={...druid,livello:6,regolamento:"2014",effetti_attivi:[],for:12,des:14,cos:14,int:12,car:10,sag:18};
 const b={...a,...rollCosmicOmen(a,4,[],catalog)},c={...b,...applyCosmicOmen(b,{event:"check",target:"self",roll:3,beforeRoll:true},[],catalog).patch};
 expect(resolveCheck(c,{kind:"save",ability:"sag",roll:7}).parts.some(p=>p.label==="Presagio Cosmico")).toBe(false);
 const check=resolveCheck(c,{kind:"ability",ability:"sag",roll:7});expect(check.total).toBe(14);expect(check.parts).toContainEqual({label:"Presagio Cosmico",value:3});
 const d={...c,...check.patch};expect(d.presagio_cosmico_gioco.last.applied).toEqual({via:"sheet",total:14});expect(resolveCheck(d,{kind:"ability",ability:"sag",roll:7}).total).toBe(11);
 const table={...c,...recordCosmicOmenTableResult(c,11)};expect(table.presagio_cosmico_gioco.last.applied).toEqual({via:"table",before:11,total:14});expect(()=>recordCosmicOmenTableResult(table,11)).toThrow();expect(resolveCheck(table,{kind:"ability",ability:"sag",roll:7}).total).toBe(11);
 const next={...c,...nextRound(c)};expect(resolveCheck(next,{kind:"ability",ability:"sag",roll:7}).total).toBe(11);
 const short={...c,...restGame(c,"breve")};expect(short.presagio_cosmico_gioco.last.expired).toBe(true);expect(resolveCheck(short,{kind:"ability",ability:"sag",roll:7}).total).toBe(11);
});
test("self Cosmic Omen automatically modifies the real initial Archer attack, preserving natural 1 and shared reaction",()=>{
 const catalog={edition:"2014",subclasses:[{name:"Circolo delle Stelle",parent:"Druido",source:{edition:"2014"}}]};
 const {starryArcherPlan,resolveStarryArcherAttack}=require("./starryForm");
 const a={...druid,livello:6,regolamento:"2014",effetti_attivi:[]},form=activate(a,"archer"),b={...form,...rollCosmicOmen(form,4,[],catalog)},c={...b,...applyCosmicOmen(b,{event:"attack",target:"self",roll:3,beforeRoll:true},[],catalog).patch};
 const input={target:"Guardia",distance:12,ac:17,first:8,mode:"normal",rolls:[5]};
 expect(starryArcherPlan(c,input)).toMatchObject({total:18,outcome:"hit",omenModifier:3});
 expect(starryArcherPlan(c,{...input,first:1})).toMatchObject({outcome:"miss",omenModifier:3});
 const p=resolveStarryArcherAttack(c,input),d={...c,...p};expect(p.presagio_cosmico_gioco.last.applied).toEqual({via:"sheet",total:18});expect(p.turno_gioco).toMatchObject({reaction:true,bonus:true,lastStarryArcher:{damage:9,omenModifier:3}});
 expect(cosmicOmenPool(d).available).toBe(2);
 expect(()=>resolveStarryArcherAttack(d,input)).toThrow();
});

test('Ranger 18 / Stars Druid 2 Archer ignores only lack of sight, not nearby visible enemies, or other disadvantage',()=>{
 const {sandboxMultiCharacter}=require('./classSandbox'),{resolveStarryArcherAttack,activateStarryForm}=require('./starryForm');
 const a=sandboxMultiCharacter([{classe:'Ranger',livello:18},{classe:'Druido',livello:2,sottoclasse:'Circolo delle Stelle'}]);
 const b={...a,...activateStarryForm(a,'archer')},base={target:'Creatura invisibile',distance:9,ac:17,first:12,unseenTarget:true,rolls:[5]};
 const p=resolveStarryArcherAttack(b,base);expect(p.turno_gioco.lastStarryArcher).toMatchObject({unseenTarget:true,feralUnseen:true,roll:'normal',outcome:'hit'});
 const q=resolveStarryArcherAttack(b,{...base,adjacentThreat:true,second:2,rolls:[]});expect(q.turno_gioco.lastStarryArcher).toMatchObject({feralUnseen:true,adjacentThreat:true,closeRangeAdapted:false,roll:'disadvantage',outcome:'miss'});
 const adapt=resolveStarryArcherAttack({...b,talenti:['Esperto di Balestre']},{...base,adjacentThreat:true});expect(adapt.turno_gioco.lastStarryArcher).toMatchObject({closeRangeAdapted:true,roll:'normal',outcome:'hit'});
});
test('Starry Archer actual Lucky initial and later attacks consume shared points, no spell slot',()=>{
 const {resolveStarryArcherAttack}=require('./starryForm'),{classFeatures,featurePool,multiclassComposition}=require('./classFeatures'),{turnState}=require('./turnActions');
 const raw={...druid,...multiclassComposition([{classe:'Druido',livello:6,sottoclasse:'Circolo delle Stelle'},{classe:'Guerriero',livello:2}]),livello:8,talenti:['Fortunato'],sag:18};const a=activate(raw,'archer'),input={target:'Orco',distance:12,ac:15,first:1,lucky:{extra:20,choice:'extra'},rolls:[2,3]};const p=resolveStarryArcherAttack(a,input),b={...a,...p};expect(turnState(b).lastStarryArcher).toMatchObject({natural:20,outcome:'critical',initial:true,lucky:{extra:20},damage:9});expect(featurePool(b,classFeatures(b).find(f=>f.id==='lucky')).available).toBe(2);expect(p.slot_incantesimi).toBeUndefined();
 const later={...b,...nextRound(b)},q=resolveStarryArcherAttack(later,{...input,first:20,second:1,mode:'disadvantage',lucky:{opposingLuck:true,extra:'',choice:'original'},rolls:[]}),c={...later,...q};expect(turnState(c).lastStarryArcher).toMatchObject({natural:1,outcome:'miss',initial:false,lucky:{opposingLuck:true,extra:null},damage:0});expect(featurePool(c,classFeatures(c).find(f=>f.id==='lucky')).available).toBe(1);expect(q.slot_incantesimi).toBeUndefined();
});
test('Starry Archer multiclass Warlock Devil Sight removes darkness only; true blindness remains disadvantage',()=>{
 const {starryArcherPlan,resolveStarryArcherAttack}=require('./starryForm'),{multiclassComposition}=require('./classFeatures');const raw={...druid,...multiclassComposition([{classe:'Druido',livello:6,sottoclasse:'Circolo delle Stelle'},{classe:'Warlock',livello:2}]),livello:8,suppliche_conosciute:['devil'],sag:18};const a=activate(raw,'archer'),v={target:'Orco',distance:12,ac:15,first:12,unseenTarget:true,darknessOnly:true,rolls:[5]};expect(starryArcherPlan(a,v)).toMatchObject({mode:'normal',outcome:'hit'});expect(resolveStarryArcherAttack(a,v).turno_gioco.lastStarryArcher).toMatchObject({roll:'normal',damage:9});expect(starryArcherPlan(a,{...v,darknessOnly:false,second:1})).toMatchObject({mode:'disadvantage',outcome:'miss'});expect(starryArcherPlan({...a,effetti_attivi:[{kind:'condition',name:'Accecato'}]},{...v,second:1})).toMatchObject({mode:'disadvantage',outcome:'miss'});
});

test('Dragon flight is temporary, uses actual Druid tier and restrictions, not total multiclass level or printed speed',()=>{
 const {multiclassComposition}=require('./classFeatures'),{starryFlightInfo,movementDeclaredModes,movementSpeedText}=require('./classMovementSpeed');
 const make=(l,f)=>({...druid,...multiclassComposition([{classe:'Druido',livello:l,sottoclasse:'Circolo delle Stelle'},{classe:'Guerriero',livello:f}]),velocita:'9 m'});
 const low=activate(make(9,2),'dragon');expect(starryFlightInfo(low)).toBeNull();
 const high=activate(make(10,2),'dragon');expect(starryFlightInfo(high)).toMatchObject({base:6,declared:6,effective:6,hover:true});
 expect(movementDeclaredModes(high).fly).toBe(6);expect(movementSpeedText(high)).toBe('9 m');
 const grabbed={...high,effetti_attivi:[{id:'grab',kind:'condition',name:'Afferrato',mode:'manual',note:'',duration_label:'',concentration:false}]};
 expect(starryFlightInfo(grabbed)).toMatchObject({effective:0,hover:true});
 const next={...high,...nextRound(high)},archer={...next,...switchStarryForm(next,'archer')};expect(starryFlightInfo(archer)).toBeNull();expect(movementDeclaredModes(archer).fly).toBeNull();
});

test('Dragon minimum applies only to actual INT/WIS checks and concentration in multiclass sheet',()=>{
 const {multiclassComposition}=require('./classFeatures'),{resolveCheck,resolveConcentrationSave}=require('./checkRules');
 const a=activate({...druid,...multiclassComposition([{classe:'Druido',livello:6,sottoclasse:'Circolo delle Stelle'},{classe:'Guerriero',livello:2}]),livello:8,int:12,sag:18,cos:14,des:14},'dragon');
 expect(resolveCheck(a,{kind:'ability',ability:'int',roll:3}).die).toBe(10);
 expect(resolveCheck(a,{kind:'skill',skill:'Percezione',roll:2}).die).toBe(10);
 expect(resolveCheck(a,{kind:'save',ability:'cos',roll:3}).die).toBe(3);
 expect(resolveCheck(a,{kind:'ability',ability:'des',roll:4}).die).toBe(4);
 expect(resolveCheck(a,{kind:'save',ability:'cos',roll:3,concentration:true}).die).toBe(10);
 const pending={...a,effetti_attivi:[{id:'spell',concentration:true}],prove_concentrazione:[{effect:'spell',dc:12}]};
 expect(resolveConcentrationSave(pending,{roll:3})).toMatchObject({success:true,total:12});
});

test("Chalice records the actual named external healing with effective Wisdom, not a second slot or own HP",()=>{
 const spellCard={type:"spell",id:"cure",name:"Cura Ferite",attributes:{livello:1,tempo_lancio:"1 azione",durata:"Istantanea",concentrazione:"No"}};
 const a=activate({...druid,livello:5,pf_attuali:10,incantesimi:["Cura Ferite"],effetti_attivi:[]},"chalice");
 const dynamic={status:"ready",hasActive:true,scores:{sag:22}};
 const opts={id:"cure-external",healTarget:"self",healRoll:4,healClass:"druid",chaliceTarget:"ally",chaliceName:"Alleato",chaliceDistance:9,chaliceRoll:6,dynamic};
 expect(starryChalicePlan(a,spellCard,1,{dynamic})).toEqual({dice:1,modifier:6});
 const p=activateSpell(a,spellCard,opts);
 expect(p.pf_attuali).toBe("20");
 expect(p.slot_incantesimi[0].usati).toBe(2);
 expect(p.turno_gioco.lastStarryChalice).toEqual({spell:"Cura Ferite",level:1,name:"Alleato",self:false,distance:9,dice:1,rolled:6,modifier:6,amount:12});
 const {turnState}=require("./turnActions");expect(turnState({...a,...p}).lastStarryChalice.amount).toBe(12);
 expect(()=>activateSpell(a,spellCard,{...opts,chaliceName:""})).toThrow(/nome/);
 expect(()=>activateSpell(a,spellCard,{...opts,chaliceName:"Me stesso"})).toThrow(/distinta/);
 expect(()=>activateSpell(a,spellCard,{...opts,dynamic:{status:"loading",hasActive:true}})).toThrow(/caratteristica|Saggezza/);
});

test("Stars Druid cannot change constellation after actual recorded walking in a multiclass turn",()=>{
 const {recordWalkingMovement}=require("./walkingLedger");
 const {multiclassComposition}=require("./classFeatures");
 const base={...druid,...multiclassComposition([{classe:"Druido",livello:10,sottoclasse:"Circolo delle Stelle"},{classe:"Guerriero",livello:2}]),velocita:"9 m",effetti_attivi:[]};
 const started={...base,...activateStarryForm(base,"dragon")},ready={...started,...nextRound(started)};
 expect(switchStarryForm(ready,"chalice").trasformazione_attiva.variant).toBe("chalice");
 const moved={...ready,...recordWalkingMovement(ready,{distance:3,terrain:"normal"})};
 expect(()=>switchStarryForm(moved,"chalice")).toThrow(/inizio/);
 const later={...moved,...nextRound(moved)};expect(switchStarryForm(later,"chalice").trasformazione_attiva.variant).toBe("chalice");
});
