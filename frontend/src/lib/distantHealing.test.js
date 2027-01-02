import {activateSpell,spellCastBlock,distantHealingPlan,distantHealingTarget} from './characterLivingCards';
import {classFeatures,classSlots,featurePool,multiclassComposition} from './classFeatures';
import {turnState} from './turnActions';
const src={edition:'2014'},cure={id:'cure',type:'spell',name:'Cura Ferite',source:src,attributes:{livello:1,tempo_lancio:'1 azione',durata:'Istantanea',concentrazione:'No',gittata:'Contatto',bersagli_massimi:1,bersagli_solo_creature:true,bersagli_aumento_slot:false}},word={...cure,id:'word',name:'Parola Guaritrice',attributes:{...cure.attributes,tempo_lancio:'1 azione bonus',gittata:'18 metri'}};
const catalog={edition:'2014',baseSpells:[cure,word],baseSpellAccess:[{name:cure.name,spellLevel:1,classes:['cleric','druid'],coreIndexed:true},{name:word.name,spellLevel:1,classes:['cleric','druid'],coreIndexed:true}]};
const seed={...multiclassComposition([{classe:'Stregone',livello:3},{classe:'Chierico',livello:6,sottoclasse:'Dominio della Vita'}]),regolamento:'2014',for:12,des:12,cos:14,int:12,sag:16,car:16,punti_ferita:80,pf_attuali:50,metamagia_conosciuta:['distant'],incantesimi:[{nome:cure.name,classe_incantatrice:'cleric',livello_incantesimo:1,card_id:cure.id},{nome:word.name,classe_incantatrice:'cleric',livello_incantesimo:1,card_id:word.id}]};
const a={...seed,slot_incantesimi:classSlots(seed)},opts={catalog,id:'distant',metamagic:'distant',healTarget:'ally',healClass:'cleric',healRoll:4,healMissingHP:100,distantHealName:'Alleato',distantHealDistance:9,distantHealType:'living'},pool=b=>featurePool(b,classFeatures(b).find(f=>f.id==='sorcery')).available;
test('distant cure wounds reaches a real creature at 9m, spends one slot and sorcery point and heals caster only via Blessed Healer',()=>{
 expect(distantHealingPlan(a,cure,1,opts).range).toBe(9);expect(spellCastBlock(a,cure,opts)).toBe('');
 const b={...a,...activateSpell(a,cure,opts)};expect(turnState(b).lastDistantHealing).toEqual({spell:cure.name,level:1,name:'Alleato',self:false,distance:9,range:9,amount:10,missingHP:100,restored:10});expect(b.pf_attuali).toBe('53');expect(b.slot_incantesimi[0].usati).toBe(1);expect(pool(b)).toBe(2);expect(b.turno_gioco.action).toBe(true);
});
test('distant healing word doubles actual range; upcast uses slot level, not total multiclass level',()=>{
 const o={...opts,slot:1,healRoll:6,distantHealDistance:36};const b={...a,...activateSpell(a,word,o)};expect(turnState(b).lastDistantHealing).toMatchObject({level:2,distance:36,range:36,amount:13});expect(b.pf_attuali).toBe('54');expect(b.slot_incantesimi[1].usati).toBe(1);expect(pool(b)).toBe(2);expect(b.turno_gioco.bonus).toBe(true);
});
test.each([{healTarget:''},{distantHealName:''},{distantHealName:'Me stesso'},{distantHealDistance:''},{distantHealDistance:9.1},{distantHealDistance:-1},{distantHealType:'construct'},{distantHealType:'undead'}])('invalid creature or distance fails before slot spending %p',v=>{expect(spellCastBlock(a,cure,{...opts,...v})).toMatch(/Distante/);expect(()=>activateSpell(a,cure,{...opts,...v})).toThrow(/Distante/);expect(pool(a)).toBe(3);});
test('self needs no extra distance, ordinary healing keeps its original path, personal card cannot fake greater range',()=>{
 const self={...opts,healTarget:'self',distantHealDistance:999};expect(distantHealingTarget(a,cure,1,self)).toMatchObject({self:true,name:'Me stesso',distance:0});let b={...a,...activateSpell(a,cure,self)};expect(b.pf_attuali).toBe('60');expect(turnState(b).lastDistantHealing.distance).toBe(0);
 const ordinary={...opts,metamagic:'',distantHealDistance:999};b={...a,...activateSpell(a,cure,ordinary)};expect(turnState(b).lastDistantHealing).toBeUndefined();expect(pool(b)).toBe(3);
 expect(()=>activateSpell(a,{...cure,attributes:{...cure.attributes,gittata:'100 metri'}},{...opts,distantHealDistance:10})).toThrow(/Distante/);
});

test('distant Heal at sixth level uses fixed restoration, next class level does not change it, and spends only one sorcery point',()=>{
 const heal={...word,id:'heal',name:'Guarigione',attributes:{...word.attributes,livello:6,tempo_lancio:'1 azione'}};
 const cat={...catalog,baseSpells:[...catalog.baseSpells,heal],baseSpellAccess:[...catalog.baseSpellAccess,{name:heal.name,spellLevel:6,classes:['cleric','druid'],coreIndexed:true}]};
 const c={...seed,...multiclassComposition([{classe:'Stregone',livello:3},{classe:'Chierico',livello:11,sottoclasse:'Dominio della Vita'}]),incantesimi:[{nome:heal.name,classe_incantatrice:'cleric',livello_incantesimo:6,card_id:heal.id}]};
 const start={...c,slot_incantesimi:classSlots(c)},o={...opts,catalog:cat,distantHealDistance:36,healRoll:undefined};
 const b={...start,...activateSpell(start,heal,o)};expect(turnState(b).lastDistantHealing).toMatchObject({level:6,amount:78,range:36});expect(b.pf_attuali).toBe('58');expect(pool(b)).toBe(2);
});


test('Blessed Healer only triggers when the distinct creature actually recovers at least one HP',()=>{
 for(const missing of [0,1,6]){const b={...a,...activateSpell(a,cure,{...opts,healMissingHP:missing})};expect(Number(b.pf_attuali)).toBe(missing?53:50);expect(turnState(b).lastDistantHealing).toMatchObject({amount:10,missingHP:missing,restored:missing});expect(b.slot_incantesimi[0].usati).toBe(1);expect(pool(b)).toBe(2);expect(()=>turnState({...b,turno_gioco:{...b.turno_gioco,lastDistantHealing:{...b.turno_gioco.lastDistantHealing,restored:missing+1}}})).toThrow(/Registro cura distante/);}
 for(const invalid of ['',undefined,-1,1.5])expect(()=>activateSpell(a,cure,{...opts,healMissingHP:invalid})).toThrow(/PF mancanti/);
 const low={...a,...multiclassComposition([{classe:'Stregone',livello:3},{classe:'Chierico',livello:5,sottoclasse:'Dominio della Vita'},{classe:'Guerriero',livello:1}])};const b={...low,...activateSpell(low,cure,{...opts,healMissingHP:undefined})};expect(Number(b.pf_attuali)).toBe(50);
});
