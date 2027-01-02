import {versatileCantripOptions,versatileCantripPatch} from './versatileCantripRules';
import {abilityAdvancePatch} from './abilityAdvance';
const src={edition:'2014'},spell=(id,name)=>({id:`reference:${id}`,type:'spell',name,reference_ids:[id],source:src,attributes:{livello:0,tempo_lancio:'1 azione',durata:'Istantanea',concentrazione:'No'}});
const guide=spell('guide','Guida'),resist=spell('resist','Resistenza'),light=spell('light','Luce'),fire=spell('fire','Produrre Fiamma'),druidOnly=spell('druid','Artificio Druidico');
const catalog={edition:'2014',baseSpells:[guide,resist,light,fire,druidOnly],baseSpellAccess:[{name:guide.name,spellLevel:0,classes:['cleric','druid']},{name:resist.name,spellLevel:0,classes:['cleric','druid']},{name:light.name,spellLevel:0,classes:['cleric']},{name:fire.name,spellLevel:0,classes:['druid']},{name:druidOnly.name,spellLevel:0,classes:['druid']}],spellAccess:[]};
const row=(spell,cls)=>({nome:spell.name,reference_id:spell.reference_ids[0],classe_incantatrice:cls,livello_incantesimo:0});
const a={classe:'Chierico',livello:3,sag:16,cos:14,regolamento:'2014',punti_ferita:25,pf_attuali:24,incantesimi:[row(guide,'cleric'),row(fire,'druid'),'Incantesimo antico']};
const base={livello:4,punti_ferita:'32',pf_attuali:'31',bonus_competenza:2};
test('cleric may choose one base-class cantrip at a real ASI level, without touching unrelated learned spells',()=>{
 const p=versatileCantripOptions(a,catalog,'Chierico',4);expect(p.from).toEqual([{index:'0',name:'Guida'}]);expect(p.to.map(r=>r.name)).toEqual(['Resistenza','Luce']);
 const result=abilityAdvancePatch(a,base,{name:'Chierico',level:4,catalog,choice:{mode:'scores',first:'sag',second:'sag',cantripFrom:'0',cantripTo:'resist'}});
 expect(result.sag).toBe('18');expect(result.incantesimi).toEqual([row(resist,'cleric'),row(fire,'druid'),'Incantesimo antico']);
 expect(()=>versatileCantripPatch(a,catalog,'Chierico',4,{cantripFrom:'0',cantripTo:'fire'})).toThrow();
 expect(()=>versatileCantripPatch(a,catalog,'Chierico',5,{cantripFrom:'0',cantripTo:'resist'})).toThrow();
 expect(versatileCantripPatch(a,catalog,'Chierico',4,{})).toEqual({});
});
test('multiclass Druid replacement independently retains the same cantrip learned as Cleric and excludes automatically granted Star Map',()=>{
 const b={...a,classe:'Chierico',sottoclasse:'',livello:6,livelli_classi:[{classe:'Chierico',livello:3,sottoclasse:''},{classe:'Druido',livello:3,sottoclasse:'Circolo delle Stelle'}],incantesimi:[row(guide,'cleric'),row(guide,'druid'),row(fire,'druid')]};
 const cat={...catalog,spellAccess:[{name:guide.name,parent:'Druido',subclass:'Circolo delle Stelle',classLevel:2,spellLevel:0,mode:'prepared',source:src,requires:'star-map'}]};
 const p=versatileCantripOptions(b,cat,'Druido',4);expect(p.from).toEqual([{index:'2',name:fire.name}]);
 const r=versatileCantripPatch(b,cat,'Druido',4,{cantripFrom:'2',cantripTo:'druid'});expect(r.incantesimi).toEqual([row(guide,'cleric'),row(guide,'druid'),row(druidOnly,'druid')]);
 expect(()=>versatileCantripPatch(b,cat,'Druido',4,{cantripFrom:'1',cantripTo:'druid'})).toThrow();
 const c={...b,incantesimi:[row(fire,'druid'),row(resist,'cleric')]};expect(versatileCantripOptions(c,cat,'Druido',4).to.map(r=>r.name)).toContain('Resistenza');
});
test('legacy ambiguous entries, subclass granted Light, and other rulesets are not silently replaced',()=>{
 expect(versatileCantripOptions({...a,incantesimi:['Guida']},catalog,'Chierico',4).from).toEqual([]);
 expect(versatileCantripOptions({...a,sottoclasse:'Dominio della Luce',incantesimi:[row(light,'cleric')]},catalog,'Chierico',4).from).toEqual([]);
 expect(versatileCantripOptions({...a,regolamento:'2024'},catalog,'Chierico',4).from).toEqual([]);
 expect(()=>abilityAdvancePatch(a,base,{name:'Chierico',level:4,edition:'2024',catalog,choice:{mode:'scores',first:'sag',second:'sag',cantripFrom:'0',cantripTo:'resist'}})).toThrow();
});

test('corrected legacy Zona della Verità casts as the exact unlocked Order domain grant, preserving the original card id',()=>{
 const {knownSpell,activateSpell}=require('./characterLivingCards'),{subclassSpellAccess}=require('./classFeatures'),{verifiedSpellMechanics}=require('./verifiedSpellMechanics');
 const canonical={id:'reference:zone',reference_ids:['zone'],name:'Zona di Verità',type:'spell',source:src,attributes:{livello:2,tempo_lancio:'1 azione',durata:'10 minuti',concentrazione:'No',tiro_salvezza:'Carisma'}};
 const old={...canonical,id:'personal-zone',name:'Zona Della Verità',attributes:{...canonical.attributes,durata:'1 minuto'}};
 const cat={edition:'2014',subclassSpells:[canonical],spellAccess:[{name:canonical.name,spellLevel:2,parent:'Chierico',subclass:"Dominio dell'Ordine",classLevel:3,mode:'prepared',source:src}]};
 const cleric={...a,sottoclasse:"Dominio dell'Ordine",slot_incantesimi:[{livello:2,totale:2,usati:0,recupero:'lungo'}]};
 expect(subclassSpellAccess(cleric,old,2,{catalog:cat})).toHaveLength(1);expect(knownSpell(cleric,old,{catalog:cat})).toBe(true);expect(knownSpell({...cleric,livello:2},old,{catalog:cat})).toBe(false);
 expect(verifiedSpellMechanics(old,cat).attributes.durata).toBe('10 minuti');expect(activateSpell(cleric,old,{catalog:cat,id:'zone-cast',slot:'0'}).slot_incantesimi[0].usati).toBe(1);
});

test('Wizard cantrip formulas apply a single independently learned Wizard cantrip only on a real long rest',()=>{
 const {wizardFormulaToggle,wizardFormulaOptions,wizardFormulaRestPatch}=require('./versatileCantripRules'),{restGame}=require('./characterPlay');
 const hand=spell('hand','Mano Magica'),ray=spell('ray','Raggio di Gelo');
 const cat={...catalog,baseSpells:[...catalog.baseSpells,hand,ray],baseSpellAccess:[...catalog.baseSpellAccess,{name:hand.name,spellLevel:0,classes:['wizard']},{name:ray.name,spellLevel:0,classes:['wizard']}]};
 const wizard={...a,classe:'Mago',sottoclasse:'',livello:6,int:16,livelli_classi:[{classe:'Mago',livello:3,sottoclasse:''},{classe:'Chierico',livello:3,sottoclasse:''}],incantesimi:[row(hand,'wizard'),row(guide,'cleric')],formule_trucchetti_gioco:true};
 expect(wizardFormulaOptions(wizard,cat).from).toEqual([{index:'0',name:'Mano Magica'}]);
 const choice={cantripFrom:'0',cantripTo:'ray',consulted:true};
 expect(restGame(wizard,'lungo',[],{catalog:cat,wizardFormula:choice}).incantesimi).toEqual([row(ray,'wizard'),row(guide,'cleric')]);
 expect(()=>restGame(wizard,'breve',[],{catalog:cat,wizardFormula:choice})).toThrow();
 expect(()=>wizardFormulaRestPatch(wizard,'lungo',cat,{...choice,consulted:false})).toThrow();
 expect(()=>wizardFormulaRestPatch(wizard,'lungo',cat,{...choice,cantripFrom:'1'})).toThrow();
 expect(()=>wizardFormulaRestPatch(wizard,'lungo',cat,{...choice,cantripTo:'resist'})).toThrow();
 expect(()=>wizardFormulaRestPatch({...wizard,formule_trucchetti_gioco:false},'lungo',cat,choice)).toThrow();
 expect(()=>wizardFormulaToggle({...a,classe:'Mago',livello:2},true)).toThrow();
 expect(wizardFormulaRestPatch(wizard,'lungo',cat,{})).toEqual({});
 expect(wizardFormulaOptions({...wizard,incantesimi:['Mano Magica']},cat).from).toEqual([]);
});

test('Great Old One expands the canonical level-two Allucinazione di Forza without automatically preparing it; legacy alias keeps the same spell',()=>{
 const {spellClassCandidates,subclassSpellAccess}=require('./classFeatures'),{knownSpell,activateSpell}=require('./characterLivingCards'),{verifiedSpellMechanics}=require('./verifiedSpellMechanics');
 const force={id:'reference:force',reference_ids:['force'],name:'Allucinazione di Forza',type:'spell',source:src,attributes:{livello:2,tempo_lancio:'1 azione',durata:'Concentrazione, fino a 1 minuto',concentrazione:'Sì',tiro_salvezza:'Intelligenza'}};
 const cat={edition:'2014',baseSpells:[force],baseSpellAccess:[{name:force.name,spellLevel:2,classes:['bard','wizard','sorcerer'],coreIndexed:true}],spellAccess:[{name:'Forza Fantasmagorica',parent:'Warlock',subclass:'Il Grande Antico',classLevel:3,spellLevel:2,mode:'expanded',source:src}]};
 const warlock={classe:'Warlock',sottoclasse:'Il Grande Antico',livello:3,regolamento:'2014',car:16,punti_ferita:24,pf_attuali:24,slot_incantesimi:[{livello:2,totale:2,usati:0,recupero:'breve',tipo:'patto'}],incantesimi:[]};
 expect(subclassSpellAccess(warlock,force,2,{catalog:cat})).toHaveLength(1);expect(subclassSpellAccess({...warlock,livello:2},force,2,{catalog:cat})).toHaveLength(0);expect(knownSpell(warlock,force,{catalog:cat})).toBe(false);expect(spellClassCandidates(warlock,force,2,{catalog:cat,learning:true}).map(c=>c.id)).toEqual(['warlock']);
 const old={...force,id:'legacy-force',name:'Forza Fantasmagorica',attributes:{...force.attributes,durata:'1 round'}};const learned={...warlock,incantesimi:[{nome:old.name,classe_incantatrice:'warlock',livello_incantesimo:2,card_id:old.id}]};
 expect(knownSpell(learned,force,{catalog:cat})).toBe(true);expect(verifiedSpellMechanics(old,cat).attributes.durata).toBe(force.attributes.durata);expect(activateSpell(learned,old,{catalog:cat,id:'force-cast'}).slot_incantesimi[0].usati).toBe(1);
 expect(spellClassCandidates({...warlock,sottoclasse:'L’Immondo'},force,2,{catalog:cat,learning:true})).toHaveLength(0);
});
