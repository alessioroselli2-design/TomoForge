import {activateSpell} from "./characterLivingCards";
import {restGame} from "./characterPlay";
import {wildSorceryInfo,tidesAvailable,spendTides,wildCastOpportunity,resolveWildSurge,bendLuck,wildBombardment,wildSorceryRest} from "./wildSorcery";
const a={classe:"Stregone",sottoclasse:"Magia Selvaggia",livello:18,regolamento:"2014",car:18,cos:14,punti_ferita:80,pf_attuali:50,incantesimi:["Onda Tonante"]};
const spell={id:"thunder",name:"Onda Tonante",type:"spell",attributes:{livello:1,tempo_lancio:"1 azione",durata:"Istantanea",concentrazione:"No",classi:["Stregone"]}};
const catalog={edition:"2014",baseSpells:[spell],baseSpellAccess:[{name:spell.name,spellLevel:1,classes:["sorcerer"]}]};
const merge=(a,p)=>({...a,...p});
test("A DM surge is only registered from an eligible spell; two real dice at level 14; recharge tides only if DM uses that branch",()=>{
 expect(()=>resolveWildSurge(a,{kind:"check",check:1})).toThrow();
 let b=merge(a,spendTides(a));expect(tidesAvailable(b)).toBe(false);b=merge(b,wildCastOpportunity(b,spell,1,{catalog}));
 expect(()=>resolveWildSurge(b,{kind:"tides",first:1,second:20,chosen:30})).toThrow();
 b=merge(b,resolveWildSurge(b,{kind:"tides",first:1,second:20,chosen:20}));expect(tidesAvailable(b)).toBe(true);
 expect(wildSorceryInfo(b).state.lastSurge.result).toBe(20);expect(wildCastOpportunity(b,spell,1,{catalog})).toEqual({});
 expect(tidesAvailable(merge(merge(b,spendTides(b)),wildSorceryRest(merge(b,spendTides(b)),"lungo")))).toBe(true);
});
test("Bend Luck spends a reaction and 2 actual points; Bombardment requires a maximum die",()=>{
 const b=merge(a,bendLuck(a,{target:"Alleato",distance:1.5,visible:true,kind:"attack",die:4,direction:"bonus",total:10,beforeOutcome:true}));
 expect(wildSorceryInfo(b)).toMatchObject({points:16,state:{lastBend:{adjusted:14}}});expect(b.turno_gioco.reaction).toBe(true);
 expect(()=>wildBombardment(a,{rolls:[5,5],sides:6,extra:4})).toThrow();
 const q=wildBombardment(a,{rolls:[6,5],sides:6,extra:4});expect(q.extra).toBe(4);
 expect(()=>wildBombardment(merge(a,q.patch),{rolls:[6,5],sides:6,extra:4})).toThrow();
});

test("Actual successful cast creates the opportunity; long rest recharges",()=>{
 const attrs={...a,slot_incantesimi:[{livello:1,totale:4,usati:0,recupero:"lungo"}]};
 let b=merge(attrs,activateSpell(attrs,spell,{catalog,id:"thunder",slot:"0"}));
 expect(wildSorceryInfo(b).state.pending.spell).toBe(spell.name);
 b=merge(b,spendTides(b));b=merge(b,restGame(b,"lungo"));expect(tidesAvailable(b)).toBe(true);
});

test("Every d100 result maps to a source-reviewed pair; immediate resources, non-concentration forced effects and real dice",()=>{
 const {WILD_SURGE_TABLE,wildSurgeSpec}=require("./wildSurgeTable");
 expect(WILD_SURGE_TABLE).toHaveLength(50);
 for(let i=1;i<=100;i++)expect(wildSurgeSpec(i).first+(i%2===0?1:0)).toBe(i);
 const {resolveWildEffect,wildSurgeActive}=require("./wildSorcery");
 const {adjustClassPool,classFeatures}=require("./classFeatures");
 const attrs={...a,slot_incantesimi:[{livello:1,totale:4,usati:2,recupero:"lungo"}]};
 const triggered=(base,result)=>merge(merge(base,wildCastOpportunity(base,spell,1,{catalog})),resolveWildSurge(merge(base,wildCastOpportunity(base,spell,1,{catalog})),{kind:"check",check:1,first:result}));
 let b=merge(attrs,adjustClassPool(attrs,classFeatures(attrs).find(r=>r.id==="sorcery"),5));b=triggered(b,99);
 expect(wildSorceryInfo(b).points).toBe(18);
 b=triggered(attrs,59);expect(b.slot_incantesimi[0].usati).toBe(1);
 b=triggered(attrs,39);expect(wildSorceryInfo(b).state.awaiting.result).toBe(39);
 expect(()=>resolveWildEffect(b,{rolls:[1,11]})).toThrow();
 b=merge(b,resolveWildEffect(b,{rolls:[4,7]}));expect(b.pf_attuali).toBe("61");expect(wildSorceryInfo(b).state.awaiting).toBeNull();
 b=triggered(attrs,71);expect(wildSurgeActive(b,"resist")).toBe(true);
 const {resolveDamageEvent}=require("./advancedClassRules");expect(resolveDamageEvent(b,{amount:11,kind:"other",type:"Forza"}).damage).toBe(5);
 const fog={id:"fog",name:"Nube di Nebbia",type:"spell",attributes:{livello:1,tempo_lancio:"1 azione",durata:"Concentrazione, fino a 1 ora",concentrazione:"Sì",classi:["Stregone"]}};
 b=triggered(attrs,63);b=merge(b,resolveWildEffect(b,{}, {catalog:{...catalog,baseSpells:[spell,fog]}}));
 expect(b.effetti_attivi[0]).toMatchObject({name:"Nube di Nebbia",concentration:false,remaining_rounds:600});expect(b.slot_incantesimi[0].usati).toBe(2);
});
test("Surge 81 does not overwrite Action Surge, 15 heals on own turns, plant is incapacitated and vulnerable",()=>{
 const {nextRound}=require("./characterLivingCards"),{consumeTurnAction,actionBlock}=require("./turnActions"),{classIncapacitated}=require("./classFeatures"),{resolveDamageEvent}=require("./advancedClassRules");
 const triggered=(base,result)=>{const b=merge(base,wildCastOpportunity(base,spell,1,{catalog}));return merge(b,resolveWildSurge(b,{kind:"check",check:1,first:result}));};
 let b=triggered(merge(a,consumeTurnAction(a,"action")),81);
 expect(actionBlock(b,"action")).toBe("");b=merge(b,consumeTurnAction(b,"action"));expect(actionBlock(b,"action")).toBeTruthy();
 b=triggered(a,15);b=merge(b,nextRound(b));expect(b.pf_attuali).toBe("55");
 b=triggered(a,41);expect(classIncapacitated(b)).toBe(true);expect(resolveDamageEvent(b,{amount:10,kind:"other",type:"Fuoco"}).damage).toBe(20);
 b=merge(b,nextRound(b));expect(classIncapacitated(b)).toBe(false);
});
test("Next spell uses actual maximized damage, timed state consumed; magical bombardment adds one actual die",()=>{
 const {wildSurgeActive}=require("./wildSorcery"),{resolveSpellDamage}=require("./spellDamageRules");
 const attack={...spell,attributes:{...spell.attributes,tipi_danno:["tuono"],danno_dadi_verificati:{count:2,sides:8,up:1,fixed:0,mode:"save",saveSuccess:"half"}}};
 const c={...catalog,baseSpells:[attack]},attrs={...a,slot_incantesimi:[{livello:1,totale:4,usati:0,recupero:"lungo"}]};
 let b=merge(attrs,wildCastOpportunity(attrs,attack,1,{catalog:c}));b=merge(b,resolveWildSurge(b,{kind:"check",check:1,first:33}));
 expect(resolveSpellDamage(b,attack,1,{catalog:c,damageOutcome:"failure"}).total).toBe(16);
 b=merge(b,activateSpell(b,attack,{catalog:c,id:"max",slot:"0",damageOutcome:"failure"}));expect(wildSurgeActive(b,"maximize")).toBe(false);
 const cast=activateSpell(attrs,attack,{catalog:c,id:"extra",slot:"0",damageOutcome:"failure",damageRolls:[8,5],wildBombardment:{extra:4}});
 expect(cast.turno_gioco.lastSpellDamage.total).toBe(17);
 expect(wildSorceryInfo(merge(attrs,cast)).state.lastBombardment.extra).toBe(4);
});

test('Muted Wild Magic permits a verified Subtle cast, consumes one point and does not waive material components',()=>{
 const {spellCastBlock}=require('./characterLivingCards'),{wildSurgeActive}=require('./wildSorcery'),{classFeatures,adjustClassPool}=require('./classFeatures');
 const current={...spell,attributes:{...spell.attributes,casting_components_verified:{verbal:true,somatic:true,material:true,materialExempt:true}}},c={...catalog,baseSpells:[current]},seed={...a,metamagia_conosciuta:['subtle'],slot_incantesimi:[{livello:1,totale:4,usati:0,recupero:'lungo'}]};
 let b=merge(seed,wildCastOpportunity(seed,current,1,{catalog:c}));b=merge(b,resolveWildSurge(b,{kind:'check',check:1,first:49}));expect(wildSurgeActive(b,'mute')).toBe(true);
 expect(spellCastBlock(b,current,{catalog:c})).toMatch(/non puoi parlare/);expect(spellCastBlock(b,current,{catalog:c,metamagic:'subtle'})).toBe('');
 const p=activateSpell(b,current,{catalog:c,metamagic:'subtle',id:'subtle-mute'});expect(p.turno_gioco.lastSubtleCasting).toEqual({spell:current.name,verbalWaived:true,somaticWaived:true,materialRequired:true,muted:true});expect(wildSorceryInfo(merge(b,p)).points).toBe(17);expect(p.slot_incantesimi[0].usati).toBe(1);
 expect(spellCastBlock({...b,metamagia_conosciuta:[]},current,{catalog:c,metamagic:'subtle'})).toMatch(/non puoi parlare/);const spent=merge(b,adjustClassPool(b,classFeatures(b).find(r=>r.id==='sorcery'),18));expect(spellCastBlock(spent,current,{catalog:c,metamagic:'subtle'})).toMatch(/insufficienti/);
 expect(spellCastBlock(b,current,{catalog:{...c,baseSpells:[spell]},metamagic:'subtle'})).toMatch(/non verificate/);
});
