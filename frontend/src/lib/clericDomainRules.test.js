import {clericStrikeCandidates,clericDivineStrike,clericDomainTraining,clericPotentCantrip} from "./clericDomainRules";
import {recordClassAttack} from "./combatActions";
import {classContext,gameClassContexts} from "./classFeatures";
import {resolveSpellDamage} from "./spellDamageRules";
import {weaponProficient} from "./combatFeats";
import {armorProficiencies} from "./abilityAdvance";
const a={classe:"Chierico",sottoclasse:"Dominio della Vita",livello:14,regolamento:"2014",for:16,des:12,cos:14,int:12,sag:18,car:10,punti_ferita:80,pf_attuali:50,equipaggiamento:["Mazza"]};
const source={edition:"2014"},w={id:"m",name:"Mazza",source,category:"semplice_mischia",damageDice:"1d6",damageType:"contundente"},martial={id:"s",name:"Spada",category:"guerra_mischia"};
const card={id:"f",type:"spell",name:"Fiamma Sacra",attributes:{livello:0,tempo_lancio:"1 azione",durata:"Istantanea",concentrazione:"No",danno_dadi_verificati:{count:1,sides:8,up:0,fixed:0,mode:"save",saveSuccess:"none"}}};
const catalog={edition:"2014",classes:[{name:"Chierico",source,progression:[{level:1,label:"Incantesimi"}]}],weapons:[w],baseSpells:[card],baseSpellAccess:[{name:card.name,spellLevel:0,classes:["cleric"],coreIndexed:true}]};
test("Divine Strike actual own-turn hit, level14 doubles to 2d8, crit doubles again, one use",()=>{
 const b={...a,...recordClassAttack(a,classContext(a),catalog,{weaponId:"m",mode:"melee",roll:"normal",outcome:"critical",target:"other",nearbyEnemy:false})};
 const hit=clericStrikeCandidates(b)[0];expect(hit).toMatchObject({dice:4,types:["radioso"]});
 const p=clericDivineStrike(b,{index:0,type:"radioso",rolls:[1,2,3,4]});expect(p.turno_gioco.attacks[0].clericDivineStrike.damage).toBe(10);expect(clericStrikeCandidates({...b,...p})).toHaveLength(0);
 expect(()=>clericDivineStrike(b,{index:0,type:"fuoco",rolls:[1,2,3,4]})).toThrow();
});
test("War domain uses weapon damage type, nature chooses exact elemental type",()=>{
 const input={weaponId:"m",mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false};
 const war={...a,sottoclasse:"Dominio della Guerra",livello:8},nature={...a,sottoclasse:"Dominio della Natura",livello:8};
 expect(clericStrikeCandidates({...war,...recordClassAttack(war,classContext(war),catalog,input)})[0]).toMatchObject({dice:1,types:["contundente"]});
 expect(clericStrikeCandidates({...nature,...recordClassAttack(nature,classContext(nature),catalog,input)})[0].types).toEqual(["freddo","fuoco","fulmine"]);
});
test("Potent Spellcasting adds actual wisdom to cleric cantrip damage after verified source, never to other domains",()=>{
 const b={...a,sottoclasse:"Dominio della Luce",livello:8};
 expect(clericPotentCantrip(b,card,0,{catalog}).bonus).toBe(4);
 expect(resolveSpellDamage(b,card,0,{catalog,damageOutcome:"failure",damageRolls:{0:3,1:4}}).total).toBe(11);
 expect(resolveSpellDamage(b,card,0,{catalog,damageOutcome:"success"}).total).toBe(0);
 expect(clericPotentCantrip(a,card,0,{catalog})).toBeNull();
});
test("Domain granted armor and martial weapon proficiency work beyond saved text",()=>{
 const b={...a,sottoclasse:"Dominio del Crepuscolo"};expect(clericDomainTraining(b)).toEqual({armor:["Armature pesanti"],weapons:["Armi da guerra"]});
 expect(armorProficiencies(b).heavy).toBe(true);expect(weaponProficient(b,martial)).toBe(true);
 expect(weaponProficient({...a,sottoclasse:"Dominio della Morte"},martial)).toBe(true);
});
test("verified domain cantrips are known automatically and use no standard cleric selection",()=>{
 const light={id:"l",name:"Luce",type:"spell",attributes:{livello:0,tempo_lancio:"1 azione",durata:"1 ora",concentrazione:"No"}};
 const spare={id:"s",name:"Salvare i Morenti",type:"spell",attributes:{livello:0,tempo_lancio:"1 azione",durata:"Istantanea",concentrazione:"No"}};
 const c={...catalog,baseSpells:[light,spare,card],baseSpellAccess:[...catalog.baseSpellAccess,...[light,spare].map(r=>({name:r.name,spellLevel:0,classes:["cleric"],coreIndexed:true}))]};
 const {knownSpell,activateSpell}=require("./characterLivingCards"),{spellLearningChoices}=require("./spellLearningRules");
 const b={...a,sottoclasse:"Dominio della Luce",incantesimi:[{nome:"Luce",classe_incantatrice:"cleric",livello_incantesimo:0}]};
 expect(knownSpell({...b,incantesimi:[]},light,{catalog:c})).toBe(true);
 expect(spellLearningChoices(b,card,0,{catalog:c})[0].used).toBe(0);
 const g={...a,sottoclasse:"Dominio della Tomba"},input={id:"cast-spare",catalog:c,graveSpare:{target:"Alleato",distance:9,zero:true,living:true,action:"bonus"}};
 expect(knownSpell(g,spare,{catalog:c})).toBe(true);
 const patch=activateSpell(g,spare,input);expect(patch.turno_gioco).toMatchObject({bonus:true,action:false,lastGraveSpare:{target:"Alleato",stabilized:true}});
 expect(()=>activateSpell(g,spare,{...input,graveSpare:{...input.graveSpare,distance:10}})).toThrow();
 expect(knownSpell(a,spare,{catalog:c})).toBe(false);
});
test("Divine Strike cannot trigger on an unarmed strike",()=>{
 const b={...a,...recordClassAttack(a,classContext(a),catalog,{weaponId:"unarmed",mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false})};
 expect(clericStrikeCandidates(b)).toHaveLength(0);
});
test("Knowledge domain permanent two skills with expertise and languages, Nature and Death verified bonus cantrip",()=>{
 const {chooseClericTraining,clericGrantedCantrip,clericTrainingOptions}=require("./clericDomainRules"),{resolveCheck}=require("./checkRules"),{trainingGroups}=require("./proficiencyRules");
 const b={...a,sottoclasse:"Dominio della Conoscenza",livello:8,competenze:["Medicina"],linguaggi:["Comune"]};
 const p=chooseClericTraining(b,{skills:["Arcano","Storia"],languages:["Elfico","Nanico"]},catalog),c={...b,...p};
 expect(resolveCheck(c,{kind:"skill",skill:"Arcano",roll:10}).total).toBe(17);
 expect(trainingGroups(c).find(x=>x.label==="Maestria").values).toContain("Arcano");
 expect(trainingGroups(c).find(x=>x.label==="Linguaggi").values).toContain("Elfico");
 expect(()=>chooseClericTraining(c,{skills:["Natura","Religione"],languages:["Gigante","Silvano"]},catalog)).toThrow();
 const cantrip={id:"d",type:"spell",name:"Frusta di Spine",attributes:{livello:0,scuola:"Trasmutazione",tempo_lancio:"1 azione",durata:"Istantanea"}},death={id:"n",type:"spell",name:"Rintocco dei Morti",attributes:{livello:0,scuola:"Necromanzia",tempo_lancio:"1 azione",durata:"Istantanea"}};
 const cat={...catalog,baseSpells:[cantrip,death],baseSpellAccess:[{name:cantrip.name,spellLevel:0,classes:["druid"]},{name:death.name,spellLevel:0,classes:["wizard"]}]};
 const n={...a,sottoclasse:"Dominio della Natura"},d={...a,sottoclasse:"Dominio della Morte"};
 expect(clericTrainingOptions(n,cat).cantrips.map(x=>x.name)).toEqual([cantrip.name]);
 expect(clericGrantedCantrip({...n,...chooseClericTraining(n,{skills:["Natura"],cantrip:cantrip.name},cat)},cantrip,{catalog:cat})).toBe(true);
 expect(clericGrantedCantrip({...d,...chooseClericTraining(d,{cantrip:death.name},cat)},death,{catalog:cat})).toBe(true);
});

test("Life Divine Strike uses actual cleric levels 8 and 14, not total multiclass progression, and only own-turn weapon hits",()=>{
 const c={...catalog,classes:[...catalog.classes,{name:"Guerriero",source,progression:[{level:5,label:"Attacco Extra"}]}]};
 const make=(cl,fi)=>({...a,livello:cl+fi,livelli_classi:[{classe:"Chierico",livello:cl,sottoclasse:"Dominio della Vita"},{classe:"Guerriero",livello:fi,sottoclasse:""}]});
 const hit={weaponId:"m",mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false,targetCreature:true};
 const low=make(7,7),lowHit={...low,...recordClassAttack(low,gameClassContexts(low)[0],c,hit)};expect(clericStrikeCandidates(lowHit)).toHaveLength(0);
 const b=make(8,6),bHit={...b,...recordClassAttack(b,gameClassContexts(b)[0],c,hit)};
 expect(clericStrikeCandidates(bHit)[0]).toMatchObject({dice:1,types:["radioso"]});
 const actual=clericDivineStrike(bHit,{index:0,type:"radioso",rolls:[5]});expect(actual.turno_gioco.attacks[0].clericDivineStrike).toMatchObject({damage:5,dice:1});expect(clericStrikeCandidates({...bHit,...actual})).toHaveLength(0);
 const outside={...bHit,turno_gioco:{...bHit.turno_gioco,attacks:bHit.turno_gioco.attacks.map(r=>({...r,channel:"reaction",reactionOutside:true}))}};expect(clericStrikeCandidates(outside)).toHaveLength(0);
 const high=make(14,2),crit={...high,...recordClassAttack(high,gameClassContexts(high)[0],c,{...hit,outcome:"critical"})};expect(clericStrikeCandidates(crit)[0]).toMatchObject({dice:4,types:["radioso"]});
 expect(clericStrikeCandidates({...bHit,colpi_benedetti_gioco:true})).toHaveLength(0);
});
