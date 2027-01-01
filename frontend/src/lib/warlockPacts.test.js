import {warlockPact,chooseWarlockPact,tomeCantrips,learnTomeCantrip,tomeRitualPlan,learnTomeRitual,pactRitualAvailable,talismanWearer,talismanHolder,setTalismanHolder,setTalismanWearer,resolveExternalTalisman} from "./warlockPacts";
import {knownInvocations,learnInvocation} from "./warlockInvocations";
import {classSlots,spellClassCandidates,multiclassComposition,classFeatures,featurePool} from "./classFeatures";
import {knownSpell,activateSpell,ritualCastPlan} from "./characterLivingCards";
import {spellLearningChoices} from "./spellLearningRules";
const spell=(name,livello,rituale=false)=>({id:name,name,type:"spell",attributes:{livello,rituale,tempo_lancio:rituale?"1 azione":"1 azione",durata:"Istantanea",concentrazione:false}});
const a={classe:"Warlock",livello:3,car:16,punti_ferita:20,pf_attuali:20,regolamento:"2014"};
const eldritch=spell("Deflagrazione Occulta",0),cantrip=spell("Guida",0),c2=spell("Luce",0),c3=spell("Dardo di Fuoco",0),familiar={...spell("Trova Famiglio",1,true),attributes:{...spell("Trova Famiglio",1,true).attributes,tempo_lancio:"1 ora"}},r1=spell("Individuazione del Magico",1,true),r2=spell("Rituale Due",2,true),r3=spell("Rituale Tre",3,true);
const catalog={edition:"2014",baseSpells:[eldritch,cantrip,c2,c3,familiar,r1,r2,r3],baseSpellAccess:[eldritch,cantrip,c2,c3,familiar,r1,r2,r3].map(s=>({name:s.name,spellLevel:s.attributes.livello,classes:[s===eldritch?"warlock":"wizard"],coreIndexed:true})),invocations:[{key:"ancient-secrets",name:"Libro degli Antichi Segreti",source:{edition:"2014"}},{key:"agonizing",name:"Deflagrazione Agonizzante",source:{edition:"2014"}}]};
const options={catalog};
const choose=id=>({...a,...chooseWarlockPact(a,catalog,id)});
test("The pact unlocks at Warlock class level three and is an exclusive choice",()=>{
 expect(()=>chooseWarlockPact({...a,livello:2},catalog,"tome")).toThrow();
 const multi={...a,...multiclassComposition([{classe:"Warlock",livello:2},{classe:"Mago",livello:10}])};
 expect(()=>chooseWarlockPact(multi,catalog,"tome")).toThrow();
 const c=choose("chain");
 expect(warlockPact(c)).toBe("chain");
 expect(()=>chooseWarlockPact(c,catalog,"tome")).toThrow();
 expect(()=>learnInvocation(c,catalog,"ancient-secrets")).toThrow();
});
test("Tome cantrips are verified, count separately, and cast as Warlock cantrips",()=>{
 let c=choose("tome");
 for(const spell of [cantrip,c2,c3])c={...c,...learnTomeCantrip(c,spell,options)};
 expect(tomeCantrips(c)).toHaveLength(3);
 expect(()=>learnTomeCantrip(c,eldritch,options)).toThrow();
 expect(knownSpell(c,cantrip,options)).toBe(true);
 expect(spellClassCandidates(c,cantrip,0,options).map(r=>r.id)).toEqual(["warlock"]);
 expect(spellLearningChoices(c,eldritch,0,options)[0]).toMatchObject({used:0,limit:2});
 expect(activateSpell(c,cantrip,{...options,id:"tome"}).turno_gioco.action).toBe(true);
 let e=choose("tome");e={...e,...learnTomeCantrip(e,eldritch,options)};
 expect(knownInvocations({...e,...learnInvocation(e,catalog,"agonizing")})).toEqual(["agonizing"]);
});
test("Chain learns Find Familiar without a known spell count and may cast with a slot or ritual",()=>{
 const c={...choose("chain"),slot_incantesimi:classSlots(a)};
 expect(pactRitualAvailable(c,familiar,options)).toBe(true);
 expect(knownSpell(c,familiar,options)).toBe(true);expect(spellClassCandidates(c,familiar,1,options).map(r=>r.id)).toEqual(["warlock"]);expect(spellLearningChoices(c,familiar,1,options)).toHaveLength(0);
 expect(ritualCastPlan(c,familiar,options)).toMatchObject({rounds:700,casters:[{id:"warlock"}]});
 const result=activateSpell(c,familiar,{...options,id:"chain",ritual:true,ritualClass:"warlock",completedLongCast:true});
 expect(result).not.toHaveProperty("slot_incantesimi");
 expect(activateSpell(c,familiar,{...options,id:"normal",slot:"0",completedLongCast:true}).slot_incantesimi[0].usati).toBe(1);
});
test("Ancient Secrets requires the Tome, two first-level rituals, and level-limited completed copying",()=>{
 let c=choose("tome");c={...c,...learnInvocation(c,catalog,"ancient-secrets")};
 expect(tomeRitualPlan(c,r3,options)).toBeNull();
 c={...c,...learnTomeRitual(c,r1,options)};
 c={...c,...learnTomeRitual(c,familiar,options)};
 expect(tomeRitualPlan(c,r2,options)).toMatchObject({canFree:false,freeUsed:2,hours:4,gp:100});
 expect(()=>learnTomeRitual(c,r2,options)).toThrow();
 expect(()=>learnTomeRitual(c,r2,{...options,ritualOrigin:"ritual-copy"})).toThrow();
 expect(()=>learnTomeRitual(c,r2,{...options,ritualOrigin:"ritual-copy",copyCompleted:true,sourceFound:true,hours:3,cost:100})).toThrow();expect(()=>learnTomeRitual(c,r2,{...options,ritualOrigin:"ritual-copy",copyCompleted:true,sourceFound:true,hours:4,cost:99})).toThrow();expect(()=>learnTomeRitual(c,r2,{...options,ritualOrigin:"ritual-copy",copyCompleted:true,sourceFound:false,hours:4,cost:100})).toThrow();
 c={...c,...learnTomeRitual(c,r2,{...options,ritualOrigin:"ritual-copy",copyCompleted:true,sourceFound:true,hours:4,cost:100})};expect(c.incantesimi.at(-1).copia_rituale).toEqual({ore:4,mo:100});
 expect(pactRitualAvailable(c,r2,options)).toBe(true);
 expect(knownSpell(c,r2,options)).toBe(false);
 expect(activateSpell(c,r2,{...options,id:"ritual",ritual:true,ritualClass:"warlock",completedLongCast:true})).not.toHaveProperty("slot_incantesimi");
 expect(pactRitualAvailable({...c,suppliche_conosciute:[]},r2,options)).toBe(false);
});

import {resolveCheck} from "./checkRules";
import {restGame} from "./characterPlay";

test("The talisman uses a total-level proficiency reserve shared between its wearers and only after a failed ability check",()=>{
 const source={...catalog,featureInventory:[{name:"Patto del Talismano",source:{edition:"2014"}}]};
 let c={...a,...multiclassComposition([{classe:"Warlock",livello:3},{classe:"Guerriero",livello:6}]),for:16,des:12};
 c={...c,...chooseWarlockPact(c,source,"talisman")};
 const pool=x=>featurePool(x,classFeatures(x).find(f=>f.id==="talisman")).available;
 expect(pool(c)).toBe(4);
 expect(talismanWearer(c)).toBe("self");
 const event={kind:"ability",ability:"for",roll:5,dc:10,checkFeature:"talisman",featureRoll:3};
 const check=resolveCheck(c,event);
 expect(check.total).toBe(11);
 c={...c,...check.patch};expect(pool(c)).toBe(3);
 expect(()=>resolveCheck(c,{...event,roll:18})).toThrow();
 expect(()=>resolveCheck(c,{...event,kind:"save"})).toThrow();
 c={...c,...setTalismanWearer(c,"other")};
 expect(()=>resolveCheck(c,event)).toThrow();
 expect(()=>resolveExternalTalisman(c,{holder:"Alleato",total:8,dc:10,die:2})).toThrow();
 c={...c,...setTalismanHolder(c,{name:"Alleato"})};expect(talismanHolder(c)).toBe("Alleato");expect(()=>resolveExternalTalisman(c,{holder:"Altro",total:8,dc:10,die:2})).toThrow();expect(()=>resolveExternalTalisman(c,{holder:"Alleato",total:10,dc:10,die:2})).toThrow();
 const result=resolveExternalTalisman(c,{holder:"Alleato",total:8,dc:10,die:2});
 expect(result).toMatchObject({total:10,success:true});
 c={...c,...result.patch};expect(pool(c)).toBe(2);
 expect(pool({...c,...restGame(c,"breve")})).toBe(2);
 expect(pool({...c,...restGame(c,"lungo")})).toBe(4);
});

test('Tome must be carried to cast granted cantrips and ancient rituals, one-hour replacement preserves choices',()=>{
 const {setTomeBookPresence,tomeBookPresence,recoverPactObject,replacePactObject}=require('./warlockPacts');let c=choose('tome');c={...c,...learnTomeCantrip(c,cantrip,options),...learnInvocation(c,catalog,'ancient-secrets')};c={...c,...learnTomeRitual(c,r1,options)};c={...c,...setTomeBookPresence(c,'away')};expect(tomeBookPresence(c)).toBe('away');expect(knownSpell(c,cantrip,options)).toBe(false);expect(pactRitualAvailable(c,r1,options)).toBe(false);expect(()=>activateSpell(c,cantrip,{...options,id:'away'})).toThrow();
 c={...c,...setTomeBookPresence(c,'lost')};expect(()=>setTomeBookPresence(c,'carried')).toThrow();expect(()=>replacePactObject(c,{minutes:59,completed:true})).toThrow();expect(()=>replacePactObject(c,{minutes:60,completed:false})).toThrow();expect(tomeBookPresence({...c,...recoverPactObject(c)})).toBe('carried');c={...c,...replacePactObject(c,{minutes:60,completed:true})};expect(tomeBookPresence(c)).toBe('carried');expect(tomeCantrips(c)).toHaveLength(1);expect(knownSpell(c,cantrip,options)).toBe(true);expect(pactRitualAvailable(c,r1,options)).toBe(true);expect(()=>recoverPactObject(c)).toThrow();
});
test('Talisman loss disables wearers and replacement does not replenish spent uses',()=>{
 const {replacePactObject,recoverPactObject}=require('./warlockPacts');const source={...catalog,featureInventory:[{name:'Patto del Talismano',source:{edition:'2014'}}]};let c={...a,for:14,...chooseWarlockPact(a,source,'talisman')};const pool=x=>featurePool(x,classFeatures(x).find(f=>f.id==='talisman')).available;const check={kind:'ability',ability:'for',roll:5,dc:10,checkFeature:'talisman',featureRoll:4};c={...c,...resolveCheck(c,check).patch};expect(pool(c)).toBe(1);c={...c,...setTalismanWearer(c,'lost')};expect(talismanWearer(c)).toBe('lost');expect(()=>resolveCheck(c,check)).toThrow();expect(()=>setTalismanWearer(c,'self')).toThrow();expect(talismanWearer({...c,...recoverPactObject(c)})).toBe('away');c={...c,...replacePactObject(c,{minutes:60,completed:true})};expect(talismanWearer(c)).toBe('away');c={...c,...setTalismanWearer(c,'self')};expect(pool(c)).toBe(1);expect(pool({...c,...restGame(c,'lungo')})).toBe(2);
});
test('Book is destroyed on death rather than merely incapacitation, no old page names survive replacement',()=>{
 const {tomeBookPresence,replacePactObject,recoverPactObject}=require('./warlockPacts'),{changeVitals,instantDeathEvent}=require('./characterPlay'),{changeInvocationPage,invocationFeatureState}=require('./warlockInvocationFeatures');let c={...choose('tome'),livello:9,suppliche_conosciute:['far-scribe','gift-protectors']};c={...c,...changeInvocationPage(c,{page:'scribe',name:'Alleato',consenting:true})};c={...c,...changeInvocationPage(c,{page:'protector',name:'Amico',consenting:true})};const down={...c,...changeVitals(c,'damage',20)};expect(tomeBookPresence(down)).toBe('carried');const killed={...c,...instantDeathEvent(c).patch};expect(tomeBookPresence(killed)).toBe('destroyed');expect(invocationFeatureState(killed).scribe).toEqual([]);expect(invocationFeatureState(killed).protector).toEqual([]);expect(()=>recoverPactObject(killed)).toThrow();expect(()=>replacePactObject(killed,{minutes:60,completed:true})).toThrow();const fatal={...c,...changeVitals(c,'damage',40)};expect(tomeBookPresence(fatal)).toBe('destroyed');const revived={...fatal,pf_attuali:1,tiri_salvezza_morte:null};expect(tomeBookPresence({...revived,...replacePactObject(revived,{minutes:60,completed:true})})).toBe('carried');
});

test('Pact Blade disappears only after ten continuous rounds farther than 1.5 m, cannot attack while not held',()=>{
 const {pactBladePosition,registerPactBladePosition,pactBlade,conjurePactBlade,hasThirstingBlade}=require('./warlockPacts'),{nextRound,elapsedActivityPatch}=require('./characterLivingCards');const sword={id:'sword',name:'Spada Lunga',category:'guerra_mischia',damageDice:'1d8',damageType:'tagliente',source:{edition:'2014'}};const source={...catalog,weapons:[sword]};let c={...choose('blade'),livello:5,suppliche_conosciute:['thirsting-blade']};c={...c,...conjurePactBlade(c,source,sword.id,'main')};expect(pactBlade(c,source)).not.toBeNull();c={...c,...registerPactBladePosition(c,{kind:'drop',distance:1.5})};expect(pactBlade(c,source)).toBeNull();expect(hasThirstingBlade(c,source)).toBe(false);c={...c,...elapsedActivityPatch(c,20)};expect(pactBladePosition(c).presence).toBe('near');c={...c,...registerPactBladePosition(c,{kind:'distance',distance:1.6})};for(let i=0;i<9;i++)c={...c,...nextRound(c)};expect(pactBladePosition(c).remaining).toBe(1);c={...c,...registerPactBladePosition(c,{kind:'distance',distance:1.5})};c={...c,...registerPactBladePosition(c,{kind:'distance',distance:2})};expect(pactBladePosition(c).remaining).toBe(10);c={...c,...elapsedActivityPatch(c,10)};expect(pactBladePosition(c).presence).toBe('gone');expect(()=>registerPactBladePosition(c,{kind:'recover',hand:'main'})).toThrow();
});
test('Pact Blade pickup restores the same form only with actual free hand, short rest expires distant weapon',()=>{
 const {pactBladePosition,registerPactBladePosition,pactBlade,conjurePactBlade}=require('./warlockPacts');const sword={id:'sword',name:'Spada Lunga',category:'guerra_mischia',damageDice:'1d8',damageType:'tagliente',source:{edition:'2014'}};const source={...catalog,weapons:[sword]};let c={...choose('blade'),...conjurePactBlade(choose('blade'),source,sword.id,'main')};c={...c,...registerPactBladePosition(c,{kind:'drop',distance:1})};expect(()=>registerPactBladePosition({...c,equipaggiamento_attivo:{off:{card_id:'shield',name:'Scudo',type:'armor'}}},{kind:'recover',hand:'off'})).toThrow();c={...c,...registerPactBladePosition(c,{kind:'recover',hand:'off'})};expect(pactBlade(c,source)).toMatchObject({baseId:'sword',pactSlot:'off'});c={...c,...registerPactBladePosition(c,{kind:'drop',distance:2})};expect(pactBladePosition({...c,...restGame(c,'breve')}).presence).toBe('gone');
});

test("single named talisman holder is replaced and never persists through loss or recovery",()=>{
 const source={...catalog,featureInventory:[{name:"Patto del Talismano",source:{edition:"2014"}}]};let c={...a,...chooseWarlockPact(a,source,"talisman")};expect(()=>setTalismanHolder(c,{name:"Alleato"})).toThrow();c={...c,...setTalismanWearer(c,"other"),...{}};c={...c,...setTalismanHolder(c,{name:"Alleato"})};c={...c,...setTalismanHolder(c,{name:"Secondo"})};expect(talismanHolder(c)).toBe("Secondo");expect(()=>resolveExternalTalisman(c,{holder:"Alleato",total:5,dc:10,die:3})).toThrow();c={...c,...setTalismanWearer(c,"lost")};expect(talismanHolder(c)).toBeNull();c={...c,...require('./warlockPacts').recoverPactObject(c)};c={...c,...setTalismanWearer(c,"other")};expect(talismanHolder(c)).toBeNull();expect(()=>resolveExternalTalisman(c,{holder:"Secondo",total:5,dc:10,die:3})).toThrow();
});

test("Ancient Secrets also casts an ordinarily known Warlock ritual, not another class’s spell",()=>{const {knownWarlockRitual}=require('./warlockPacts');let c=choose('tome');c={...c,...learnInvocation(c,catalog,'ancient-secrets'),incantesimi:[{nome:r1.name,classe_incantatrice:'warlock',livello_incantesimo:1,preparato:true}]};expect(knownWarlockRitual(c,r1,options)).toBe(true);expect(pactRitualAvailable(c,r1,options)).toBe(true);expect(ritualCastPlan(c,r1,options).casters.some(x=>x.id==='warlock')).toBe(true);const multi={...c,...multiclassComposition([{classe:'Warlock',livello:3},{classe:'Mago',livello:2}]),incantesimi:[{nome:r1.name,classe_incantatrice:'wizard',livello_incantesimo:1,preparato:true}]};expect(knownWarlockRitual(multi,r1,options)).toBe(false);expect(pactRitualAvailable(multi,r1,options)).toBe(false);});
test("Tome copied ritual and replacement advance actual completed time once, preserve fixed cost record",()=>{
 const {turnState}=require('./turnActions'),{setTomeBookPresence,tomeBookPresence,replacePactObject}=require('./warlockPacts');
 let c=choose("tome");c={...c,...learnInvocation(c,catalog,"ancient-secrets")};
 const effect={id:"test-clock",kind:"spell",name:"Effetto fittizio",concentration:false,mode:"rounds",remaining_rounds:3000,note:"",duration_label:"5 ore"};
 c={...c,effetti_attivi:[effect]};
 const opts={...options,ritualOrigin:"ritual-copy",copyCompleted:true,sourceFound:true,hours:4,cost:100};
 const p=learnTomeRitual(c,r2,opts);expect(turnState({...c,...p}).round).toBe(turnState(c).round+2400);expect(p.effetti_attivi[0].remaining_rounds).toBe(600);expect(p.incantesimi.at(-1).copia_rituale).toEqual({ore:4,mo:100});
 expect(tomeRitualPlan({...c,...p},r1,options).copiedGold).toBe(100);
 const tracked=learnTomeRitual(c,r2,{...opts,alreadyTracked:true});expect(tracked.turno_gioco).toBeUndefined();expect(tracked.effetti_attivi).toBeUndefined();
 expect(()=>learnTomeRitual(c,r2,{...opts,hours:4.0001})).toThrow();
 c={...c,...setTomeBookPresence(c,"lost")};const q=replacePactObject(c,{minutes:60,completed:true});expect(turnState({...c,...q}).round).toBe(turnState(c).round+600);expect(q.effetti_attivi[0].remaining_rounds).toBe(2400);expect(tomeBookPresence({...c,...q})).toBe("carried");
 expect(replacePactObject(c,{minutes:60,completed:true,alreadyTracked:true}).turno_gioco).toBeUndefined();
});
