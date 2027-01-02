import {surveyAction,eyeStartPlan} from "./surveySpellRules";
import {activateSpell,activeEffects,nextRound,endEffect} from "./characterLivingCards";
import {restGame} from "./characterPlay";
import {multiclassComposition} from "./classFeatures";
const detect={id:"detect",type:"spell",name:"Individuazione del Magico",attributes:{livello:1,scuola:"Divinazione",tempo_lancio:"1 azione",durata:"Concentrazione, fino a 10 minuti",concentrazione:"Sì",gittata:"Personale",rituale:true}};
const eye={id:"eye",type:"spell",name:"Occhio Arcano",attributes:{livello:4,scuola:"Divinazione",tempo_lancio:"1 azione",durata:"Concentrazione, fino a 1 ora",concentrazione:"Sì",gittata:"9 m"}};
const catalog={edition:"2014",baseSpells:[detect,eye],baseSpellAccess:[{name:detect.name,spellLevel:1,classes:["wizard","cleric"],coreIndexed:true},{name:eye.name,spellLevel:4,classes:["wizard"],coreIndexed:true}]};
const base={...multiclassComposition([{classe:"Warlock",livello:15,sottoclasse:"L’Immondo"},{classe:"Guerriero",livello:2}]),livello:17,regolamento:"2014",car:18,for:14,des:14,cos:14,int:12,sag:12,punti_ferita:60,pf_attuali:60,suppliche_conosciute:["sight","visions-realms"],slot_incantesimi:[{livello:5,totale:3,usati:0,recupero:"breve"}]};
const merge=(a,p)=>({...a,...p}),cast=(a,card,extra={})=>activateSpell(a,card,{catalog,id:card.id+"-"+(a.turno_gioco?.round??1),invocation:true,...extra});
test("Detect Magic at will, passive sense through exact barriers and visible aura action, no slot",()=>{
 let a=merge(base,cast(base,detect));const id=activeEffects(a)[0].id;
 expect(surveyAction(a,id,{kind:"sense",distance:9,magicPresent:true,barrier:"stone",thickness:29}).effetti_attivi[0].arcane_survey.last.detected).toBe(true);
 for(const [barrier,thickness] of [["stone",30],["metal",2.5],["lead",""],["wood",90],["dirt",90]])expect(surveyAction(a,id,{kind:"sense",distance:9,magicPresent:true,barrier,thickness}).effetti_attivi[0].arcane_survey.last.detected).toBe(false);
 const target={name:"Spada",distance:9,visible:true,magical:true,barrier:"none",school:"trasmutazione"};
 expect(()=>surveyAction(a,id,{kind:"aura",targets:[target]})).toThrow(/azione/);
 a=merge(a,nextRound(a));const p=surveyAction(a,id,{kind:"aura",targets:[target]});expect(p.turno_gioco.action).toBe(true);expect(p.effetti_attivi[0].arcane_survey.last.auras).toEqual([{name:"Spada",school:"trasmutazione"}]);
 expect(()=>surveyAction(a,id,{kind:"aura",targets:[{...target,visible:false}]})).toThrow(/visibili/);
 expect(a.slot_incantesimi[0].usati).toBe(0);
});
test("Arcane Eye at will exact initial range, moves one action on same plane, observations do not spend own action",()=>{
 expect(()=>cast(base,eye)).toThrow(/posizione/);let a=merge(base,cast(base,eye,{eyeStart:{place:"Porta",distance:9,clearPath:true}}));const id=activeEffects(a)[0].id;
 expect(activeEffects(a)[0].arcane_survey).toMatchObject({kind:"eye",place:"Porta",travelled:0});
 expect(()=>surveyAction(a,id,{kind:"move",place:"Sala",distance:9,samePlane:true,solid:false})).toThrow(/azione/);
 a=merge(a,nextRound(a));expect(()=>surveyAction(a,id,{kind:"move",place:"Sala",distance:9,samePlane:true,solid:true,opening:2.4})).toThrow(/apertura/);
 const p=surveyAction(a,id,{kind:"move",place:"Sala",distance:9,samePlane:true,solid:true,opening:2.5});a=merge(a,p);expect(p.turno_gioco.action).toBe(true);expect(p.effetti_attivi[0].arcane_survey).toMatchObject({place:"Sala",travelled:9});
 expect(()=>surveyAction(a,id,{kind:"observe",subject:"Orco",distance:9.1,lineOfSight:true,darkness:true,observation:"DM"})).toThrow(/scurovisione/);
 const q=surveyAction(a,id,{kind:"observe",subject:"Orco",distance:9,lineOfSight:true,darkness:true,observation:"Bersaglio in sala"});expect(q.turno_gioco).toBeUndefined();expect(q.effetti_attivi[0].arcane_survey.last.observation).toBe("Bersaglio in sala");
 expect(a.slot_incantesimi[0].usati).toBe(0);expect(merge(a,restGame(a,"breve")).effetti_attivi).toEqual([]);
});
test("survey cast fails closed for invocation with unverified duration, ordinary legacy generic cast remains available",()=>{
 const wrong={...detect,attributes:{...detect.attributes,durata:"10 minuti",concentrazione:"No"}},wrongCatalog={...catalog,baseSpells:[wrong,eye]};
 expect(()=>activateSpell(base,wrong,{catalog:wrongCatalog,id:"invalid",invocation:true})).toThrow(/non verificate/);
 const wiz={classe:"Mago",sottoclasse:"Scuola di Divinazione",livello:3,regolamento:"2014",int:16,punti_ferita:20,pf_attuali:20,incantesimi:[{nome:wrong.name,livello_incantesimo:1,classe_incantatrice:"wizard",preparato:true}],slot_incantesimi:[{livello:1,totale:4,usati:0,recupero:"lungo"}]};
 const patch=activateSpell(wiz,wrong,{catalog:wrongCatalog,id:"legacy",slot:0});expect(patch.effetti_attivi[0]).not.toHaveProperty("arcane_survey");
});
