import {rollCosmicOmen,applyCosmicOmen,cosmicOmenPool} from './starryForm';
import {spellAttackAugmentPlan,spellAttackAugment,activateSpell,spellCastBlock} from './characterLivingCards';
import {eldritchBeamPlan,resolveEldritchBeams} from './eldritchBeams';
import {multiclassComposition} from './classFeatures';
const source={edition:'2014'},bolt={id:'bolt',name:'Dardo Tracciante',type:'spell',source,attributes:{livello:1,tempo_lancio:'1 azione',durata:'Istantanea',concentrazione:'No',gittata:'36 m',attacco_incantesimo:'ranged',tipi_danno:['radioso'],danno_dadi_verificati:{count:4,sides:6,up:1,fixed:0,mode:'attack'}}};
const catalog={edition:'2014',subclasses:[{name:'Circolo delle Stelle',parent:'Druido',source}],baseSpells:[bolt],spellAccess:[{name:bolt.name,parent:'Druido',subclass:'Circolo delle Stelle',classLevel:2,spellLevel:1,mode:'prepared',source,requires:'star-map',freeFeature:'star-bolt'}]};
const base={classe:'Druido',sottoclasse:'Circolo delle Stelle',livello:6,sag:18,car:16,punti_ferita:44,pf_attuali:35,regolamento:'2014',incantesimi:[],slot_incantesimi:[{livello:1,totale:4,usati:0,recupero:'lungo'}]};
function omen(a,c){const b={...a,...rollCosmicOmen(a,4,[],c)};return {...b,...applyCosmicOmen(b,{event:'attack',target:'self',roll:3,beforeRoll:true},[],c).patch};}
test('Stars Druid actual granted spell automatically uses the pending Omen with actual attack and damage dice, not an ordinary slot',()=>{
 const a=omen(base,catalog),opts={id:'cast',catalog,slot:'free',specialCast:true,freeFeature:'star-bolt',spellAugment:{caster:'druid',target:'Orco',natural:8,ac:17,mode:'normal'},damageRolls:{0:4,1:5,2:3,3:6}};
 expect(spellAttackAugmentPlan(a,bolt,1,opts)).toMatchObject({cosmicOmen:3});
 expect(spellCastBlock(a,bolt,{...opts,spellAugment:undefined})).toContain('Presagio Cosmico');
 expect(spellAttackAugment(a,bolt,1,opts).event).toMatchObject({natural:8,total:18,outcome:'hit',omenModifier:3});
 const p=activateSpell(a,bolt,opts);expect(p.presagio_cosmico_gioco.last.applied).toEqual({via:'sheet',total:18});expect(p.turno_gioco).toMatchObject({reaction:true,action:true,lastSpellAugment:{omenModifier:3,outcome:'hit'}});expect(cosmicOmenPool({...a,...p}).available).toBe(2);expect(p.slot_incantesimi).toBeUndefined();
});
test('Stars Druid / Warlock: pending Omen affects only the first actual blast ray, not all rays',()=>{
 const beam={...bolt,id:'beam',name:'Deflagrazione Occulta',attributes:{...bolt.attributes,livello:0,tipi_danno:['forza'],danno_dadi_verificati:{count:1,sides:10,up:0,fixed:0,mode:'attack',per:'beam'}}};
 const c={...catalog,baseSpells:[bolt,beam],baseSpellAccess:[{name:beam.name,spellLevel:0,classes:['warlock']}]};
 const a=omen({...base,...multiclassComposition([{classe:'Druido',livello:6,sottoclasse:'Circolo delle Stelle'},{classe:'Warlock',livello:2,sottoclasse:"L'Immondo"}]),incantesimi:[{nome:beam.name,classe_incantatrice:'warlock',livello_incantesimo:0,card_id:beam.id}]},c);
 const row={name:'Orco',distance:9,first:9,ac:17,mode:'normal',extra:0,rolls:[],hexRolls:[]};
 const opts={id:'beam',catalog:c,eldritchBeams:[{...row,rolls:[5]},row]};
 expect(eldritchBeamPlan(a,beam,opts)).toMatchObject({cosmicOmen:3,count:2});expect(resolveEldritchBeams(a,beam,opts).results).toMatchObject([{outcome:'hit',omenModifier:3,force:5},{outcome:'miss'}]);
 const p=activateSpell(a,beam,opts);expect(p.presagio_cosmico_gioco.last.applied).toEqual({via:'sheet',total:18});expect(p.turno_gioco.lastEldritchBeams[0].omenModifier).toBe(3);expect(p.turno_gioco.lastEldritchBeams[1]).not.toHaveProperty('omenModifier');
});

test('Stars Druid / Warlock: Lucky selects an actual die and predeclared self Omen modifies only the first ray, both spent once',()=>{
 const {classFeatures,featurePool}=require('./classFeatures');
 const beam={...bolt,id:'beam',name:'Deflagrazione Occulta',attributes:{...bolt.attributes,livello:0,tipi_danno:['forza'],danno_dadi_verificati:{count:1,sides:10,up:0,fixed:0,mode:'attack',per:'beam'}}};
 const c={...catalog,baseSpells:[bolt,beam],baseSpellAccess:[{name:beam.name,spellLevel:0,classes:['warlock']}]};
 const a=omen({...base,...multiclassComposition([{classe:'Druido',livello:6,sottoclasse:'Circolo delle Stelle'},{classe:'Warlock',livello:2,sottoclasse:"L'Immondo"}]),talenti:['Fortunato'],incantesimi:[{nome:beam.name,classe_incantatrice:'warlock',livello_incantesimo:0,card_id:beam.id}]},c);
 const row={name:'Orco',distance:9,first:2,ac:17,mode:'normal',extra:0,rolls:[],hexRolls:[]};
 const p=activateSpell(a,beam,{catalog:c,id:'combined',eldritchBeams:[{...row,lucky:{extra:9,choice:'extra'},rolls:[5]},row]}),b={...a,...p};
 expect(b.turno_gioco.lastEldritchBeams[0]).toMatchObject({natural:9,attack:18,outcome:'hit',omenModifier:3,lucky:{extra:9}});expect(b.turno_gioco.lastEldritchBeams[1].outcome).toBe('miss');expect(b.presagio_cosmico_gioco.last.applied).toEqual({via:'sheet',total:18});expect(featurePool(b,classFeatures(b).find(f=>f.id==='lucky')).available).toBe(2);expect(cosmicOmenPool(b).available).toBe(2);
});
