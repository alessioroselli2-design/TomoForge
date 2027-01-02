import {sandboxCharacter,sandboxMultiCharacter} from "./classSandbox";
import {activateSpell,nextRound} from "./characterLivingCards";
import {resolveGrimHarvest,grimHarvestPlan,preventNecromancyMaxReduction} from "./necromancyRules";
import {resolveDamageEvent} from "./advancedClassRules";
import {resolvePeriodicDamage} from "./periodicSpells";
const spell={id:"chill",name:"Raggio Necrotico",type:"spell",attributes:{livello:1,scuola:"Necromanzia",tempo_lancio:"1 azione",durata:"Istantanea",concentrazione:"No",classi:"Mago",attacco_incantesimo:"ranged",danno_dadi_verificati:{count:2,sides:6,up:1,fixed:0,mode:"attack"}}};
const other={...spell,id:"other",name:"Dardo",attributes:{...spell.attributes,scuola:"Invocazione"}};
const catalog={edition:"2014",baseSpells:[spell,other]};
const merge=(a,p)=>({...a,...p}),base=()=>({...sandboxCharacter("Mago",6,"Scuola di Necromanzia"),incantesimi:[spell.name,other.name],punti_ferita:50,pf_attuali:20});
const opts={catalog,id:"cast",slot:1,damageOutcome:"hit",damageRolls:{0:6,1:5,2:4},harvest:{target:"Goblin",type:"other"}};
test("actual verified kill at higher spell level heals three times Necromancy, or twice another school; no duplicate same turn",()=>{
 const a=base(),p=activateSpell(a,spell,opts);
 expect(p).toMatchObject({pf_attuali:"26",raccolto_macabro_gioco:{last:{target:"Goblin",amount:6,healed:6}}});
 expect(p.turno_gioco.action).toBe(true);expect(p.slot_incantesimi[1].usati).toBe(1);
 const b=merge(a,p),again=resolveGrimHarvest(b,spell,2,{catalog,damage:12,harvest:{target:"Altro",type:"other"}});
 expect(again).toMatchObject({healed:0,patch:{}});
 const next=merge(b,nextRound(b));expect(activateSpell(next,other,opts).pf_attuali).toBe("30");
 expect(activateSpell({...a,pf_attuali:49},spell,opts).pf_attuali).toBe("50");
});
test("excluded creature types, missed attack, missing source and wrong subclass do not invent healing",()=>{
 const a=base();
 expect(activateSpell(a,spell,{...opts,harvest:{target:"Scheletro",type:"undead"}})).not.toHaveProperty("raccolto_macabro_gioco");
 expect(activateSpell(a,spell,{...opts,harvest:{target:"Golem",type:"construct"}})).not.toHaveProperty("raccolto_macabro_gioco");
 expect(()=>activateSpell(a,spell,{...opts,damageOutcome:"miss",damageRolls:{}})).toThrow(/realmente uccisa/);
 expect(grimHarvestPlan(a,spell,2,{catalog:{edition:"2014",baseSpells:[]}})).toBeNull();
 expect(grimHarvestPlan(sandboxCharacter("Mago",5,"Scuola di Invocazione"),spell,2,{catalog})).toBeNull();
});
test("ongoing verified spell kills heal across real target turns from saved actual slot, without recasting",()=>{
 const moon={id:"moon",name:"Bagliore Lunare",type:"spell",attributes:{livello:2,scuola:"Invocazione",tempo_lancio:"1 azione",durata:"1 minuto",concentrazione:"Sì",classi:"Druido",danno_periodico_verificato:{fixed:0,count:2,sides:10,up:1,mode:"save",saveSuccess:"half",triggers:["start","enter"],damageTypes:["radioso"],save:"costituzione",move:{action:"action",meters:18,later:true},shapechanger:true}}};
 const cat={edition:"2014",baseSpells:[moon]};
 let a={...sandboxMultiCharacter([{classe:"Druido",livello:3},{classe:"Mago",livello:2,sottoclasse:"Scuola di Necromanzia"}]),incantesimi:[{nome:moon.name,classe_incantatrice:"druid",livello_incantesimo:2}],punti_ferita:50,pf_attuali:20};
 a=merge(a,activateSpell(a,moon,{catalog:cat,id:"effect",slot:2}));
 const r=resolvePeriodicDamage(a,"effect",{trigger:"start",target:"Goblin",damageOutcome:"failure",damageRolls:{0:3,1:4,2:5},harvest:{type:"other"}},cat);
 expect(r.patch).toMatchObject({pf_attuali:"26"});expect(r.patch).not.toHaveProperty("slot_incantesimi");
 a=merge(a,r.patch);
 expect(resolvePeriodicDamage(a,"effect",{trigger:"start",target:"Orco",damageOutcome:"failure",damageRolls:{0:3,1:4,2:5},harvest:{type:"other"}},cat).patch.pf_attuali).toBe("32");
});
test("Inured to Undeath actually halves necrotic damage and prevents reported max-HP drain without changing HP",()=>{
 const a={...sandboxCharacter("Mago",10,"Scuola di Necromanzia"),punti_ferita:50,pf_attuali:20};
 expect(resolveDamageEvent(a,{amount:12,type:"Necrotico"}).damage).toBe(6);
 expect(preventNecromancyMaxReduction(a,8)).toEqual({riduzione_pf_massimi_negata_gioco:{version:1,amount:8,round:1}});
 expect(()=>preventNecromancyMaxReduction(sandboxCharacter("Mago",9,"Scuola di Necromanzia"),8)).toThrow(/Non Morte/);
});
