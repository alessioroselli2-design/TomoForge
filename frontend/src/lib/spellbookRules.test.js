import {spellLearningChoices} from "./spellLearningRules";
import {wizardBookPlan,wizardBookContains,addWizardBookSpell,unprepareSpell,preparationWindow,wizardCapstonePlan,selectWizardCapstone} from "./spellbookRules";
import {prepareSpell,knownSpell,grantedFreeSpell,activateSpell,nextRound} from "./characterLivingCards";
import {consumeTurnAction,advanceTurn} from "./turnActions";
import {restGame} from "./characterPlay";
import {classRestPatch} from "./classFeatures";
const spell=(name,level=1,school="Invocazione")=>({name,id:"ref-"+name,type:"spell",referenceOnly:true,reference_ids:[name],attributes:{livello:level,scuola:school,tempo_lancio:"1 azione",durata:"Istantanea",concentrazione:false}});
const first=Array.from({length:7},(_,i)=>spell("Incantesimo "+i)),high=Array.from({length:3},(_,i)=>spell("Secondo "+i,2)),copied=spell("Copia",2,"Abiurazione");
const catalog={edition:"2014",baseSpells:[...first,...high,copied],baseSpellAccess:[...first,...high,copied].map(s=>({name:s.name,spellLevel:s.attributes.livello,classes:["wizard"],coreIndexed:true}))};
const options={catalog};
const wizard=(level=1)=>({classe:"Mago",livello:level,regolamento:"2014",int:16,incantesimi:[]});
test("the wizard book is independent of preparation, including old and copied records",()=>{
 let a=wizard();
 a={...a,...addWizardBookSpell(a,first[0],options)};
 expect(wizardBookContains(a,first[0],options)).toBe(true);
 expect(knownSpell(a,first[0],options)).toBe(false);
 a={...a,...prepareSpell(a,first[0],options)};
 expect(knownSpell(a,first[0],options)).toBe(true);
 a={...a,...unprepareSpell(a,first[0],"wizard",options)};
 expect(wizardBookContains(a,first[0],options)).toBe(true);
 expect(knownSpell(a,first[0],options)).toBe(false);
 expect(a.incantesimi[0].origine_libro).toBe("livello");
});
test("the first six choices are first-level and later tier choices are capped",()=>{
 let a=wizard(3);
 for(const card of high.slice(0,2))a={...a,...addWizardBookSpell(a,card,options)};
 expect(wizardBookPlan(a,high[2],options).canFree).toBe(false);
 expect(()=>addWizardBookSpell(a,high[2],options)).toThrow(/Scelte gratuite/);
 expect(()=>addWizardBookSpell(a,high[2],{...options,bookMode:"copiato"})).toThrow(/completato/);
 a={...a,...addWizardBookSpell(a,high[2],{...options,bookMode:"copiato",copyCompleted:true,sourceKind:"book",sourceName:"Libro trovato",sourceFound:true,minutes:240,cost:100,alreadyTracked:true})};
 expect(wizardBookContains(a,high[2],options)).toBe(true);
 expect(wizardBookPlan(a,first[0],options).freeUsed).toBe(2);
 let low=wizard();
 for(const card of first.slice(0,6))low={...low,...addWizardBookSpell(low,card,options)};
 expect(()=>addWizardBookSpell(low,first[6],options)).toThrow(/Scelte gratuite/);
});
test("preparation changes are permitted at setup and following long rest, not mid-combat",()=>{
 let a={...wizard(),...prepareSpell(wizard(),first[0],options)};
 a={...a,...consumeTurnAction(a,"action")};
 expect(preparationWindow(a)).toBe(false);
 expect(()=>unprepareSpell(a,first[0],"wizard",options)).toThrow(/riposo lungo/);
 a={...a,...advanceTurn(a)};
 expect(()=>prepareSpell(a,first[1],options)).toThrow(/riposo lungo/);
 a={...a,...classRestPatch(a,"lungo")};
 expect(preparationWindow(a)).toBe(true);
 expect(unprepareSpell(a,first[0],"wizard",options).incantesimi[0].preparato).toBe(false);
});
test("first-round short rest cannot reopen daily preparation for a prepared multiclass",()=>{
 const shared=spell("Cura Ferite"),next=spell("Protezione");
 const o={catalog:{edition:"2014",baseSpells:[shared,next],baseSpellAccess:[shared,next].map(c=>({name:c.name,spellLevel:1,classes:["cleric","druid"],coreIndexed:true}))}};
 let a={classe:"Chierico",livello:3,regolamento:"2014",sag:16,punti_ferita:"24",pf_attuali:"24",livelli_classi:[{classe:"Chierico",livello:2},{classe:"Druido",livello:1}],incantesimi:[],slot_incantesimi:[{livello:1,totale:4,usati:0,recupero:"lungo"}]};
 a={...a,...prepareSpell(a,shared,{...o,learningClass:"cleric"})};a={...a,...prepareSpell(a,shared,{...o,learningClass:"druid"})};
 const noTurn={...a,...restGame(a,"breve")};expect(preparationWindow(noTurn)).toBe(false);
 a={...a,...consumeTurnAction(a,"action")};a={...a,...restGame(a,"breve")};
 expect(preparationWindow(a)).toBe(false);
 expect(()=>unprepareSpell(a,shared,"druid",o)).toThrow(/riposo lungo/);
 expect(()=>prepareSpell(a,next,{...o,learningClass:"cleric"})).toThrow(/riposo lungo/);
 a={...a,...restGame(a,"lungo")};expect(preparationWindow(a)).toBe(true);
 a={...a,...unprepareSpell(a,shared,"druid",o)};a={...a,...prepareSpell(a,next,{...o,learningClass:"druid"})};
 expect(a.incantesimi.map(r=>[r.nome,r.classe_incantatrice,r.preparato!==false])).toEqual([["Cura Ferite","cleric",true],["Cura Ferite","druid",false],["Protezione","druid",true]]);
});
test("specialist copy pricing follows verified school and level",()=>{
 const a={...wizard(3),sottoclasse:"Scuola di Abiurazione"};
 expect(wizardBookPlan(a,copied,options)).toMatchObject({copyHours:2,copyGP:50});
 expect(wizardBookPlan(wizard(3),copied,options)).toMatchObject({copyHours:4,copyGP:100});
});

test("Wizard mastery uses the class level, an actual prepared book spell and a study interval to exchange it",()=>{
 let a=wizard(18);
 a={...a,...addWizardBookSpell(a,first[0],options)};
 a={...a,...addWizardBookSpell(a,first[1],options)};
 a={...a,...selectWizardCapstone(a,first[0],options)};
 expect(grantedFreeSpell(a,first[0],options)).toBeNull();
 a={...a,...prepareSpell(a,first[0],options)};
 expect(grantedFreeSpell(a,first[0],options).available).toBe(Infinity);
 const cast={...options,id:"mastery",slot:"free",specialCast:true,freeFeature:"wizard-mastery"};
 expect(activateSpell(a,first[0],cast).slot_incantesimi).toBeUndefined();
 expect(()=>selectWizardCapstone(a,first[1],options)).toThrow(/8 ore/);
 a={...a,...selectWizardCapstone(a,first[1],{...options,studyCompleted:true})};
 expect(grantedFreeSpell(a,first[0],options)).toBeNull();
 expect(wizardCapstonePlan({...a,livello:17},first[1],options)).toBeNull();
});
test("Wizard signature spells are always prepared and have independent short-rest uses",()=>{
 const third=[spell("Terzo A",3),spell("Terzo B",3),spell("Terzo C",3)];
 const catalog3={...catalog,baseSpells:[...catalog.baseSpells,...third],baseSpellAccess:[...catalog.baseSpellAccess,...third.map(c=>({name:c.name,spellLevel:3,classes:["wizard"],coreIndexed:true}))]};
 const o={catalog:catalog3};
 let a=wizard(20);
 for(const c of third)a={...a,...addWizardBookSpell(a,c,o)};
 a={...a,...prepareSpell(a,third[0],o)};
 expect(spellLearningChoices(a,third[2],3,o)[0].used).toBe(1);
 a={...a,...selectWizardCapstone(a,third[0],o)};
 expect(spellLearningChoices(a,third[2],3,o)[0].used).toBe(0);
 a={...a,...selectWizardCapstone(a,third[1],o)};
 expect(()=>selectWizardCapstone(a,third[2],o)).toThrow(/già stati scelti/);
 expect(knownSpell(a,third[0],o)).toBe(true);
 expect(()=>unprepareSpell(a,third[0],"wizard",o)).toThrow(/non può/);
 const cast=(c,id)=>activateSpell(a,c,{...o,id,slot:"free",specialCast:true,freeFeature:grantedFreeSpell(a,c,o).feature.id});
 a={...a,...cast(third[0],"signature0")};a={...a,...nextRound(a)};
 expect(grantedFreeSpell(a,third[0],o).available).toBe(0);
 expect(()=>cast(third[0],"again")).toThrow(/esauriti/);
 expect(grantedFreeSpell(a,third[1],o).available).toBe(1);
 a={...a,...cast(third[1],"signature1")};a={...a,...nextRound(a)};
 expect(grantedFreeSpell(a,third[1],o).available).toBe(0);
 a={...a,...classRestPatch(a,"breve")};
 expect(grantedFreeSpell(a,third[0],o).available).toBe(1);
 expect(grantedFreeSpell(a,third[1],o).available).toBe(1);
});

test("Wizard copying uses actual source, specialist cost, time ledger and no shared slot overreach",()=>{
 const {wizardCopyState}=require("./spellbookRules");const a={...wizard(3),sottoclasse:"Scuola di Abiurazione",punti_ferita:25,pf_attuali:25,effetti_attivi:[{id:"clock",kind:"spell",name:"Prova",concentration:false,mode:"rounds",remaining_rounds:7201,note:"",duration_label:"24 ore"}]};
 const input={...options,bookMode:"copiato",copyCompleted:true,sourceKind:"book",sourceName:"Libro trovato",sourceFound:true,minutes:120,cost:50,alreadyTracked:false};
 expect(()=>addWizardBookSpell(a,copied,{...input,minutes:119})).toThrow(/tempo e costo/);expect(()=>addWizardBookSpell(a,copied,{...input,cost:49})).toThrow(/tempo e costo/);expect(()=>addWizardBookSpell(a,copied,{...input,sourceName:""})).toThrow(/tempo e costo/);
 const p=addWizardBookSpell(a,copied,input);expect(p.incantesimi[0]).toMatchObject({nome:"Copia",origine_libro:"copiato",preparato:false,copia_libro:{minutes:120,mo:50,sourceKind:"book",success:true}});expect(p.effetti_attivi[0].remaining_rounds).toBe(6001);expect(wizardCopyState({...a,...p})).toMatchObject({totalMinutes:120,totalGold:50});
 const tracked=addWizardBookSpell(a,copied,{...input,alreadyTracked:true});expect(tracked.turno_gioco).toBeUndefined();
});
test("copying a spell scroll checks actual Intelligence Arcana, destroys source on failure or success, and prevents duplicate consumed scroll",()=>{
 const {wizardCopyPlan,wizardCopyState}=require("./spellbookRules");const a={...wizard(3),punti_ferita:25,pf_attuali:25,competenze:["Arcano"],equipaggiamento_attivo:{worn:{card_id:"mind",name:"Amuleto",type:"item"}}};const dynamic={status:"ready",hasActive:true,scores:{int:22}},input={...options,dynamic,bookMode:"copiato",copyCompleted:true,sourceKind:"scroll",sourceName:"Pergamena 1",sourceFound:true,minutes:240,cost:100,alreadyTracked:true,roll:2};
 const fail=wizardCopyPlan(a,copied,input);expect(fail.check).toMatchObject({dc:12,total:10});expect(fail.success).toBe(false);const p=addWizardBookSpell(a,copied,input);expect(p.incantesimi).toBeUndefined();expect(wizardCopyState({...a,...p}).last).toMatchObject({success:false,scrollConsumed:true,check:{dc:12,total:10}});expect(()=>addWizardBookSpell({...a,...p},copied,{...input,roll:18})).toThrow(/distrutta/);
 const q=addWizardBookSpell({...a,...p},copied,{...input,sourceName:"Pergamena 2",roll:4});expect(q.incantesimi[0].nome).toBe("Copia");expect(q.copia_libro_mago_gioco).toMatchObject({totalGold:200,totalMinutes:480,last:{success:true,scrollConsumed:true,check:{dc:12,total:12}}});
});

test("A selected actual inventory scroll is consumed exactly, including its equipped card, without touching another matching scroll",()=>{
 const {wizardScrollInventoryOptions}=require("./spellbookRules");const a={...wizard(3),punti_ferita:25,pf_attuali:25,equipaggiamento:[{nome:"Pergamena di Copia",card_id:"s1"},{nome:"Pergamena di Copia",card_id:"s2"},"Pergamena di Scudo"],equipaggiamento_attivo:{main:{card_id:"s1",name:"Pergamena di Copia",type:"item"}}};
 expect(wizardScrollInventoryOptions(a,copied).map(r=>r.id)).toEqual(["card:s1","card:s2"]);
 const p=addWizardBookSpell(a,copied,{...options,bookMode:"copiato",copyCompleted:true,sourceKind:"scroll",sourceName:"Pergamena di Copia",scrollInventoryId:"card:s1",sourceFound:true,minutes:240,cost:100,alreadyTracked:true,roll:1});
 expect(p.incantesimi).toBeUndefined();expect(p.equipaggiamento).toEqual([{nome:"Pergamena di Copia",card_id:"s2"},"Pergamena di Scudo"]);expect(p.equipaggiamento_attivo).toEqual({});expect(p.copia_libro_mago_gioco.consumedScrolls).toEqual(["card:s1"]);
 expect(()=>addWizardBookSpell({...a,...p},copied,{...options,bookMode:"copiato",copyCompleted:true,sourceKind:"scroll",sourceName:"Pergamena di Copia",scrollInventoryId:"card:s1",sourceFound:true,minutes:240,cost:100,alreadyTracked:true,roll:18})).toThrow(/non più disponibile/);
});
