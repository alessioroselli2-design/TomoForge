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
test("rest ends only this short-duration transformation and restores the shared resource according to recovery",()=>{
 const next=activate();
 const patch=restGame(next,"breve");
 expect(patch.trasformazione_attiva).toBeNull();
 expect(patch.risorse_gioco[0].usati).toBe(0);
 expect(patch).not.toHaveProperty("effetti_attivi");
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
 expect(()=>applyCosmicOmen(a,{roll:3,event:"check",target:"self"},[],catalog)).toThrow(/presagio/i);
 a={...a,...rollCosmicOmen(a,5,[],catalog)};
 expect(cosmicOmenState(a)).toEqual({roll:5,direction:-1});
 expect(()=>rollCosmicOmen(a,2,[],catalog)).toThrow(/determinato/);
 expect(()=>applyCosmicOmen(a,{roll:4,event:"attack",target:"visible",distance:10},[],catalog)).toThrow(/9 m/);
 const used=applyCosmicOmen(a,{roll:4,event:"attack",target:"visible",distance:9},[],catalog);
 expect(used.modifier).toBe(-4);
 a={...a,...used.patch};
 expect(cosmicOmenPool(a).available).toBe(3);
 expect(()=>applyCosmicOmen(a,{roll:2,event:"save",target:"self"},[],catalog)).toThrow(/Reazione/);
 const short={...a,...restGame(a,"breve")};
 expect(cosmicOmenState(short).direction).toBe(-1);
 expect(cosmicOmenPool(short).available).toBe(3);
 const long={...short,...restGame(short,"lungo")};
 expect(cosmicOmenState(long)).toBeNull();
 expect(cosmicOmenPool(long).available).toBe(4);
 const favorable={...long,...rollCosmicOmen(long,2,[],catalog)};
 expect(applyCosmicOmen(favorable,{roll:6,event:"save",target:"self"},[],catalog).modifier).toBe(6);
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
