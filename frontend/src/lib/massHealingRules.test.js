import {massHealingPlan,resolveMassHealing,validMassHealingEvent} from "./massHealingRules";
import {multiclassComposition,classSlots} from "./classFeatures";
import {activateSpell,spellCastBlock,nextRound} from "./characterLivingCards";
import {turnState} from "./turnActions";
const card=(name,tier,page,range,time)=>({id:"ref-"+page,name,type:"spell",referenceOnly:true,reference_ids:["ref-"+page],source:{title:"Manuale del Giocatore",page,edition:"2014"},attributes:{livello:tier,tempo_lancio:time,durata:"Istantanea",concentrazione:false,scuola:"Invocazione",gittata:range+" metri"}});
const word=card("Parola Guaritrice di Massa",3,259,18,"1 azione bonus"),prayer=card("Preghiera di Guarigione",2,263,9,"10 minuti"),wounds=card("Cura Ferite di Massa",5,228,18,"1 azione"),all=[word,prayer,wounds];
const catalog={edition:"2014",baseSpells:all,baseSpellAccess:all.map(s=>({name:s.name,spellLevel:s.attributes.livello,classes:["cleric"],coreIndexed:true}))};
const make=(level=10,sub="Dominio della Vita")=>{const a={...multiclassComposition([{classe:"Chierico",livello:level,sottoclasse:sub},{classe:"Guerriero",livello:2}]),regolamento:"2014",sag:18,for:14,des:14,cos:14,punti_ferita:60,pf_attuali:20,incantesimi:all.map(s=>({nome:s.name,reference_id:s.reference_ids[0],classe_incantatrice:"cleric",livello_incantesimo:s.attributes.livello,preparato:true}))};return {...a,slot_incantesimi:classSlots(a)};};
const ally=(name,dist,missingHP=20,patch={})=>({name,self:false,distance:dist,visible:true,clear:true,targetType:"living",atZero:false,missingHP,...patch});
const self=(patch={})=>({name:"",self:true,targetType:"living",atZero:false,...patch});
const opts=(a,s,level,group)=>({catalog,id:"mass-demo",slot:a.slot_incantesimi.findIndex(r=>r.livello===level),healClass:"cleric",massHealing:group});
test("Life cleric shared upcast mass healing has actual named targets, one slot and Blessed Healer once only for HP restored",()=>{
 const a=make(),o=opts(a,word,4,{mode:"shared",roll:5,targets:[self(),ally("Lia",12,8),ally("Nico",18,0)]});
 expect(massHealingPlan(a,word,4,o)).toMatchObject({dice:2,sides:4,max:6,range:18});
 const r=resolveMassHealing(a,word,4,o);
 expect(r.event.targets.map(t=>[t.name,t.amount,t.restored])).toEqual([["Me stesso",15,15],["Lia",15,8],["Nico",15,0]]);
 expect(r.event).toMatchObject({selfAmount:21,selfRestored:21});expect(r.amount).toBe(23);expect(r.patch.pf_attuali).toBe("41");
 const p=activateSpell(a,word,o);expect(p.slot_incantesimi[o.slot].usati).toBe(1);expect(turnState({...a,...p})).toMatchObject({bonus:true,lastMassHealing:{selfRestored:21}});expect(validMassHealingEvent(p.turno_gioco.lastMassHealing)).toBe(true);
 const none=resolveMassHealing(a,word,4,{...o,massHealing:{...o.massHealing,targets:[self(),ally("Lia",4,0)]}});expect(none.event.selfAmount).toBe(15);
});
test("center position, radius and visibility rules differ; six creature limit and actual missing HP enforced",()=>{
 const a=make(),o=opts(a,wounds,5,{mode:"individual",centerDistance:8,centerClear:true,targets:[ally("Lia",9,20,{visible:false,roll:12}),self({roll:15})]});
 expect(massHealingPlan(a,wounds,5,o)).toMatchObject({centered:true,radius:9,range:18,dice:3});
 expect(resolveMassHealing(a,wounds,5,o).event.targets.map(t=>t.amount)).toEqual([23,26]);
 for(const x of [{centerDistance:19},{centerDistance:18},{targets:[self({distance:2,roll:15})]},{centerClear:false},{targets:[ally("Lia",10,20,{roll:12})]},{targets:[ally("Lia",9,20,{roll:12,targetType:"undead"})]},{targets:[ally("Lia",9,"",{roll:12})]},{targets:Array.from({length:7},(_,i)=>ally("C"+i,1,20,{roll:12}))}])expect(()=>resolveMassHealing(a,wounds,5,{...o,massHealing:{...o.massHealing,...x}})).toThrow();
 expect(()=>resolveMassHealing(a,word,3,{catalog,healClass:"cleric",massHealing:{mode:"shared",roll:3,targets:[ally("Lia",18,20,{visible:false})]}})).toThrow(/visibili/);
 expect(resolveMassHealing(a,word,3,{catalog,healClass:"cleric",metamagic:"distant",massHealing:{mode:"shared",roll:3,targets:[ally("Lia",36,20)]}}).event.range).toBe(36);
});
test("Supreme Healing and Circle of Mortality maximize only actual recipients; Prayer still needs completed casting",()=>{
 const a=make(17),o=opts(a,word,3,{mode:"shared",roll:"",targets:[self(),ally("Lia",6)]});
 expect(resolveMassHealing(a,word,3,o).event.targets.every(r=>r.maxed&&r.amount===13)).toBe(true);
 expect(()=>resolveMassHealing(a,word,3,{...o,massHealing:{...o.massHealing,roll:4}})).toThrow(/massimizzata/);
 const g=make(6,"Dominio della Tomba"),p=opts(g,word,3,{mode:"shared",roll:1,targets:[ally("Lia",9,10,{atZero:true}),ally("Nico",9,10)]});
 expect(resolveMassHealing(g,word,3,p).event.targets.map(t=>t.amount)).toEqual([8,5]);
 const q=opts(make(6),prayer,2,{mode:"shared",roll:9,targets:[self(),ally("Lia",9)]});
 expect(spellCastBlock(make(6),prayer,q)).toMatch(/Lancio prolungato/);
 expect(spellCastBlock(make(6),prayer,{...q,completedLongCast:true})).toBe("");
});
test("Divine Soul empowered healing rerolls one actual shared group roll and spends one sorcery point, not per recipient",()=>{
 const a0={...multiclassComposition([{classe:"Chierico",livello:6,sottoclasse:"Dominio della Vita"},{classe:"Stregone",livello:6,sottoclasse:"Anima Divina"}]),regolamento:"2014",sag:18,car:16,punti_ferita:60,pf_attuali:20,incantesimi:[{nome:word.name,reference_id:word.reference_ids[0],classe_incantatrice:"cleric",livello_incantesimo:3,preparato:true}]};
 const a={...a0,slot_incantesimi:classSlots(a0)};
 const o=opts(a,word,4,{mode:"shared",roll:4,targets:[self(),ally("Lia",9,20)],divine:{index:null,original:[2,2],rerolls:{0:4}}});
 const p=activateSpell(a,word,o);expect(p.turno_gioco.lastMassHealing.targets.map(t=>t.amount)).toEqual([16,16]);expect(p.turno_gioco.lastMassHealing.divineHealing).toEqual({mode:"shared",index:null,original:4,total:6,rerolled:1});expect(p.risorse_gioco.find(r=>r.id==="tf:sorcery").usati).toBe(1);expect(p.turno_gioco.divineHealUsed).toBe(true);expect(p.slot_incantesimi[o.slot].usati).toBe(1);expect(p.pf_attuali).toBe("42");
 const separate={...o,massHealing:{mode:"individual",targets:[self({roll:4}),ally("Lia",9,20,{roll:4})],divine:{index:1,original:[2,2],rerolls:{0:4}}}};
 const q=activateSpell(a,word,separate);expect(q.turno_gioco.lastMassHealing.targets.map(t=>t.amount)).toEqual([14,16]);expect(q.risorse_gioco.find(r=>r.id==="tf:sorcery").usati).toBe(1);
 expect(()=>activateSpell(a,word,{...o,massHealing:{...o.massHealing,divine:{index:null,original:[1,1],rerolls:{0:4}}}})).toThrow(/Guarigione Potenziata/);
});
test("Mass Heal PHB 240 is one 700 point pool for any number of actual recipients; Life bonus and own disease removal",()=>{
 const heal=card("Guarigione di Massa",9,240,18,"1 azione"),cat={...catalog,baseSpells:[...all,heal],baseSpellAccess:[...catalog.baseSpellAccess,{name:heal.name,spellLevel:9,classes:["cleric"],coreIndexed:true}]};
 const a0=make(17),a={...a0,incantesimi:[...a0.incantesimi,{nome:heal.name,reference_id:heal.reference_ids[0],classe_incantatrice:"cleric",livello_incantesimo:9,preparato:true}],effetti_attivi:["Malattia","Assordato","Spaventato"].map((name,i)=>({id:"effect-"+i,name,kind:"condition",mode:"manual",remaining_rounds:null,concentration:false,note:"",duration_label:""}))};
 const targets=[self({allocation:80}),...Array.from({length:6},(_,i)=>ally("Compagno "+i,6,150,{allocation:100}))];
 const o={...opts(a,heal,9,{mode:"pool",targets}),catalog:cat};
 expect(massHealingPlan(a,heal,9,o)).toMatchObject({pool:700,max:700,range:18});
 const r=resolveMassHealing(a,heal,9,o);expect(r.event).toMatchObject({pool:700,allocated:680,selfRestored:40});expect(r.event.targets).toHaveLength(7);expect(r.event.targets[1]).toMatchObject({allocation:100,amount:111,restored:111});expect(validMassHealingEvent(r.event)).toBe(true);
 expect(()=>resolveMassHealing(a,heal,9,{...o,massHealing:{mode:"pool",targets:[self({allocation:120}),...targets.slice(1)]}})).toThrow(/700/);
 const p=activateSpell(a,heal,o);expect(p.slot_incantesimi[o.slot].usati).toBe(1);expect(p.turno_gioco.lastMassHealing.allocated).toBe(680);expect(p.effetti_attivi.map(e=>e.name)).toEqual(["Spaventato"]);
});
test("sight-target cure does not trust visible checkbox while blind; actual blind fighting and centered cure",()=>{
 const a0=make(6),a={...a0,effetti_attivi:[{id:"blind",name:"Accecato",kind:"condition",mode:"manual",remaining_rounds:null,concentration:false,note:"",duration_label:""}]};
 const o=opts(a,word,3,{mode:"shared",roll:4,targets:[ally("Lia",3,20)]});
 expect(()=>resolveMassHealing(a,word,3,o)).toThrow(/Vista propria bloccata/);
 const style={...a,privilegi_classe_gioco:{version:1,active:{},marks:{},items:{"fighting-styles":["fighter-1:blind-fighting"]},short:false,long:false}};
 const q={...o,massHealing:{...o.massHealing,targets:[ally("Lia",3,20,{visibilitySource:"blind-fighting",notHidden:true})]}};
 expect(resolveMassHealing(style,word,3,q).event.targets[0]).toMatchObject({visibilitySource:"blind-fighting",distance:3,restored:13});
 expect(()=>resolveMassHealing(style,word,3,{...q,massHealing:{...q.massHealing,targets:[ally("Lia",4,20,{visibilitySource:"blind-fighting",notHidden:true})]}})).toThrow(/Vista propria bloccata/);
 expect(()=>resolveMassHealing(style,word,3,{...q,massHealing:{...q.massHealing,targets:[ally("Lia",3,20,{visibilitySource:"blind-fighting",notHidden:false})]}})).toThrow(/Vista propria bloccata/);
 const centered={...make(),effetti_attivi:a.effetti_attivi};expect(resolveMassHealing(centered,wounds,5,opts(centered,wounds,5,{mode:"shared",roll:15,centerDistance:6,centerClear:true,targets:[ally("Lia",3,20,{visible:false})]})).event.targets[0].restored).toBe(20);
});
