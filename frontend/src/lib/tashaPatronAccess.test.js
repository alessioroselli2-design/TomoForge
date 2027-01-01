import {subclassSpellAccess,spellClassCandidates,multiclassComposition,multiclassSpellBlock} from './classFeatures';
import {chooseGenie} from './geniePatron';
import {knownSpell,prepareSpell} from './characterLivingCards';
const source={edition:'2014',title:'Fixture'},spell=(name,livello)=>({id:'reference:'+name,type:'spell',name,source,attributes:{livello,tempo_lancio:'1 azione',gittata:'18 m',durata:'Istantanea'}});
const fire=spell('Palla di Fuoco',3),fog=spell('Nube di Nebbia',1),wish=spell('Desiderio',9),common=spell('Creare Cibo e Acqua',3),missile=spell('Dardo Incantato',1),wall=spell('Muro di Forza',5);
const row=(c,sub,card,classLevel,mode='expanded',patronKind)=>({source,parent:c,subclass:sub,name:card.name,spellLevel:card.attributes.livello,classLevel,mode,patronKind});
const catalog={edition:'2014',baseSpellAccess:[],subclassSpells:[fire,fog,wish,common,missile,wall],spellAccess:[row('Warlock','Il Genio',fire,5,'expanded','efreeti'),row('Warlock','Il Genio',fog,1,'expanded','marid'),row('Warlock','Il Genio',wish,17),row('Warlock','Il Genio',common,5),row('Artefice','Armaiolo',missile,3,'prepared'),row('Artefice','Armaiolo',wall,17,'prepared')]};
const a=(warlock,artificer)=>({regolamento:'2014',for:14,des:14,cos:14,int:16,sag:12,car:18,...multiclassComposition([{classe:'Warlock',livello:warlock,sottoclasse:'Il Genio'},{classe:'Artefice',livello:artificer,sottoclasse:artificer>=3?'Armaiolo':''}])});
const options={catalog},access=(a,c)=>subclassSpellAccess(a,c,c.attributes.livello,options),learn=(a,c)=>spellClassCandidates(a,c,c.attributes.livello,{...options,learning:true}).map(r=>r.id);
test('Genie expansion uses exactly the chosen kind and class level; common spells remain optional; Wish is Arcanum only',()=>{
 let x=a(5,3);expect(access(x,fire)).toHaveLength(0);expect(access(x,common)).toHaveLength(1);expect(knownSpell(x,common,options)).toBe(false);
 x={...x,...chooseGenie(x,{type:'efreeti',shape:'lamp'})};expect(learn(x,fire)).toEqual(['warlock']);expect(access(x,fog)).toHaveLength(0);expect(knownSpell(x,fire,options)).toBe(false);
 const low=a(4,8);expect(access({...low,...chooseGenie(low,{type:'efreeti',shape:'lamp'})},fire)).toHaveLength(0);
 const high=a(17,3);expect(learn(high,wish)).toEqual(['warlock']);expect(knownSpell(high,wish,options)).toBe(false);expect(multiclassSpellBlock(high,wish,9,{...options,arcanum:true})).toBe('');expect(multiclassSpellBlock(high,wish,9,options)).toMatch(/Arcanum|slot|livello/i);
});
test('Armorer automatically prepares its exact list without using other class levels or prepared quota',()=>{
 const x=a(5,3);expect(knownSpell(x,missile,options)).toBe(true);expect(knownSpell(x,wall,options)).toBe(false);expect(learn(x,missile)).toEqual(['artificer']);expect(()=>prepareSpell(x,missile,{...options,learningClass:'artificer'})).toThrow();
});

test('Fathomless variant is automatic only for its caster, no extra checks on ordinary spells',()=>{
 const {patronSpellVariant,resolvedPatronSpellVariant}=require('./classFeatures');
 const elemental=spell('Evoca Elementale',4),x={regolamento:'2014',for:14,des:14,cos:14,int:16,sag:12,car:18,...multiclassComposition([{classe:'Warlock',livello:7,sottoclasse:"L'Insondabile"},{classe:'Mago',livello:7,sottoclasse:'Scuola di Evocazione'}]),incantesimi:[{nome:elemental.name,livello_incantesimo:4,classe_incantatrice:'warlock'}]};
 const cat={edition:'2014',baseSpellAccess:[{name:elemental.name,spellLevel:4,classes:['wizard'],coreIndexed:true}],subclassSpells:[elemental],spellAccess:[{...row('Warlock',"L'Insondabile",elemental,7),spellVariant:'water-elemental'}]};
 expect(patronSpellVariant(x,missile,1,{catalog:cat})).toBeNull();
 expect(resolvedPatronSpellVariant(x,elemental,4,{catalog:cat})).toMatch(/solo elementale dell’acqua/);
 const dual={...x,incantesimi:[...x.incantesimi,{nome:elemental.name,livello_incantesimo:4,classe_incantatrice:'wizard'}]};
 expect(()=>resolvedPatronSpellVariant(dual,elemental,4,{catalog:cat})).toThrow(/quale classe/);
 expect(resolvedPatronSpellVariant(dual,elemental,4,{catalog:cat,patronSpellClass:'wizard'})).toBeNull();
 expect(resolvedPatronSpellVariant(dual,elemental,4,{catalog:cat,patronSpellClass:'warlock'})).toMatch(/solo elementale/);
 expect(()=>resolvedPatronSpellVariant(dual,elemental,4,{catalog:cat,patronSpellClass:'druid'})).toThrow();
});
