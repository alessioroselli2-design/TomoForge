import {scribeCraftQuote,completeScribeCraft,scribeCraftState} from "./scribeCraftingRules";
import {classSlots,multiclassComposition} from "./classFeatures";
import {wizardScrollInventoryOptions,addWizardBookSpell,wizardBookContains} from "./spellbookRules";
const src={edition:"2014",title:"Fixture"};
const spell=(name,level,material=false,consumed=false)=>({id:"ref-"+name,name,type:"spell",referenceOnly:true,reference_ids:[name],source:src,attributes:{livello:level===0?"Trucchetto":level,tempo_lancio:"1 azione",durata:"Istantanea",concentrazione:false,scuola:"Invocazione",casting_components_verified:{verbal:true,somatic:true,material,materialExempt:!consumed,materialConsumed:consumed}}});
const spells=Array.from({length:10},(_,i)=>spell("Incantesimo "+i,i)),heal=spell("Cura Ferite",1),costly=spell("Rinascita",3,true,true);
const catalog={edition:"2014",baseSpells:[...spells,heal,costly],baseSpellAccess:[...spells,heal,costly].map(s=>({name:s.name,spellLevel:s===spells[0]?0:s.attributes.livello,classes:s===heal||s===costly?["cleric"]:["wizard"],coreIndexed:true}))};
const row=(s,cls="wizard",prepared=true)=>({nome:s.name,reference_id:s.reference_ids[0],classe_incantatrice:cls,livello_incantesimo:s===spells[0]?0:s.attributes.livello,preparato:prepared,origine_libro:"livello"});
const base=(wiz=10,cleric=0)=>{const a={...(cleric?multiclassComposition([{classe:"Mago",livello:wiz,sottoclasse:"Ordine degli Scribi"},{classe:"Chierico",livello:cleric}]):{classe:"Mago",livello:wiz,sottoclasse:"Ordine degli Scribi"}),regolamento:"2014",int:18,sag:16,punti_ferita:50,pf_attuali:50,competenze:["Arcano"],scribi_gioco:{version:1,quill:true,ritualUsed:false},incantesimi:spells.filter((s,i)=>i<=Math.ceil(wiz/2)).map(s=>row(s)),equipaggiamento:["Pugnale"]};return {...a,slot_incantesimi:classSlots(a)};};
const opt=(more={})=>({catalog,method:"xge",...more});
test("all ten owner Xanathar scroll prices and time are exactly halved, actual Wizard class 10 required",()=>{
 const a=base(20);
 const expected=[[4,7.5],[4,12.5],[12,125],[20,250],[40,1250],[80,2500],[160,7500],[320,12500],[640,25000],[960,125000]];
 for(let i=0;i<spells.length;i++)expect(scribeCraftQuote(a,spells[i],opt())).toMatchObject({available:true,minutes:expected[i][0]*60,gold:expected[i][1]});
 expect(scribeCraftQuote(base(9,8),spells[1],opt())).toBeNull();
 expect(scribeCraftQuote({...a,competenze:[]},spells[1],opt()).reason).toMatch(/Arcano/);
 expect(scribeCraftQuote({...a,scribi_gioco:{version:1,quill:false,ritualUsed:false}},spells[1],opt()).reason).toMatch(/Calamo/);
});
test("DMG consumable half then Scribe half, exact days and character level requirements, shared slot does not unlock unknown spell",()=>{
 const a=base(20),expected=[[8,25],[8,25],[40,125],[40,125],[400,1250],[400,1250],[4000,12500],[4000,12500],[4000,12500],[40000,125000]];
 for(let i=0;i<spells.length;i++)expect(scribeCraftQuote(a,spells[i],opt({method:"dmg"}))).toMatchObject({available:true,minutes:expected[i][0]*60,gold:expected[i][1],dailySlots:i===0?0:expected[i][0]/8});
 const m=base(10,10);expect(scribeCraftQuote(m,spells[8],opt({method:"dmg"})).reason).toMatch(/conosciuto/);
 expect(scribeCraftQuote({...a,incantesimi:a.incantesimi.map(r=>r.nome===spells[2].name?{...r,preparato:false}:r)},spells[2],opt()).available).toBe(false);
});
test("ordinary DMG one-day scroll actually spends one slot, records cost/time and inventory, no duplicate",()=>{
 let a=base();a.effetti_attivi=[{id:"clock",kind:"spell",name:"Armatura Magica",concentration:false,mode:"rounds",remaining_rounds:4800,note:"",duration_label:"8 ore"}];
 const o=opt({method:"dmg",id:"ordinary-1",minutes:480,cost:25,formula:"Formula del maestro",formulaAvailable:true,completed:true,slotIndex:0});
 expect(()=>completeScribeCraft(a,spells[1],{...o,formulaAvailable:false})).toThrow(/formula/);
 expect(()=>completeScribeCraft(a,spells[1],{...o,slotIndex:2})).toThrow(/slot effettivo/);
 const p=completeScribeCraft(a,spells[1],o);expect(p.slot_incantesimi[0].usati).toBe(1);expect(p.effetti_attivi).toEqual([]);
 expect(p.equipaggiamento[1]).toMatchObject({nome:"Pergamena di Incantesimo 1",crafted_scroll_id:"ordinary-1",scroll_spell_level:1});
 expect(scribeCraftState({...a,...p}).last).toMatchObject({mo:25,minutes:480,slotsSpent:1});
 expect(()=>completeScribeCraft({...a,...p},spells[1],o)).toThrow(/Identità/);
});
test("long DMG days and slots are factual prior history, not invented rests or duplicate slot spending",()=>{
 const a=base(),o=opt({method:"dmg",id:"multi",minutes:2400,cost:125,formula:"Formula trovata",formulaAvailable:true,completed:true,alreadyTracked:true,slotsSpent:5});
 expect(()=>completeScribeCraft(a,spells[2],{...o,slotsSpent:4})).toThrow(/5 giorni/);
 expect(()=>completeScribeCraft(a,spells[2],{...o,minutes:2880,slotsSpent:5})).toThrow(/6 giorni/);
 expect(()=>completeScribeCraft(a,spells[2],{...o,alreadyTracked:false})).toThrow(/giorni/);
 const p=completeScribeCraft(a,spells[2],o);expect(p.slot_incantesimi).toBeUndefined();expect(p.turno_gioco).toBeUndefined();expect(p.scribi_pergamene_gioco.last.slotsSpent).toBe(5);
});
test("Xanathar can use truly prepared Cleric spell, no slot spent, special materials separate and scroll can be copied by exact crafted identity",()=>{
 let a=base(10,5);a.incantesimi=[...a.incantesimi,row(heal,"cleric"),row(costly,"cleric")];
 expect(scribeCraftQuote(a,heal,opt())).toMatchObject({available:true,minutes:240,gold:12.5,dailySlots:0});
 const p=completeScribeCraft(a,heal,opt({id:"cleric-scroll",minutes:240,cost:12.5,completed:true}));expect(p.slot_incantesimi).toBeUndefined();expect(p.turno_gioco.round).toBe(2401);
 const cost=scribeCraftQuote(a,costly,opt());expect(cost).toMatchObject({available:true,material:true,materialConsumed:true,materialCostSeparate:true,gold:250});
 expect(()=>completeScribeCraft(a,costly,opt({id:"costly",minutes:1200,cost:250,completed:true,alreadyTracked:true,materialSupplied:false}))).toThrow(/componenti/);
 const q=completeScribeCraft(a,costly,opt({id:"costly",minutes:1200,cost:250,completed:true,alreadyTracked:true,materialSupplied:true}));expect(q.scribi_pergamene_gioco.last.materialConsumed).toBe(true);
 const wizard={...base(),incantesimi:[],equipaggiamento:[{nome:"Pergamena di Incantesimo 1",crafted_scroll_id:"first",scroll_spell_level:1},{nome:"Pergamena di Incantesimo 1",crafted_scroll_id:"second",scroll_spell_level:1}]};
 expect(wizardScrollInventoryOptions(wizard,spells[1]).map(r=>r.id)).toEqual(["craft:first","craft:second"]);
 const copy=addWizardBookSpell(wizard,spells[1],{catalog,bookMode:"copiato",sourceKind:"scroll",sourceName:"Pergamena di Incantesimo 1",scrollInventoryId:"craft:second",sourceFound:true,copyCompleted:true,minutes:120,cost:50,roll:20,alreadyTracked:true});
 expect(copy.equipaggiamento.map(r=>r.crafted_scroll_id)).toEqual(["first"]);expect(copy.copia_libro_mago_gioco.consumedScrolls).toEqual(["craft:second"]);expect(wizardBookContains({...wizard,...copy},spells[1],{catalog})).toBe(true);
});
