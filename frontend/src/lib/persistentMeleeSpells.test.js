import {persistentMeleeProfile,persistentMeleeCastPlan,persistentMeleeEffectPlan,repeatPersistentMelee,validPersistentMeleeEffect} from './persistentMeleeSpells';
import {activateSpell,spellCastBlock,nextRound,activeEffects} from './characterLivingCards';
import {multiclassComposition} from './classFeatures';
import {turnState} from './turnActions';
import {restGame} from './characterPlay';
const src={edition:'2014',title:'Manuale del Giocatore',page:215};
const spiritual={id:'reference:spirit',reference_ids:['spirit'],type:'spell',name:'Arma Spirituale',source:src,attributes:{livello:2,tempo_lancio:'1 azione bonus',durata:'1 minuto',gittata:'18 metri',scuola:'Invocazione',concentrazione:false,attacco_incantesimo:'melee',persistent_melee_verified:{kind:'spiritual-weapon',count:1,sides:8,upEvery:2,rangeMeters:18,moveMeters:6,reachMeters:1.5,damageType:'forza',repeatAction:'bonus',abilityDamage:true,healHalf:false,concentration:false}}};
const vamp={id:'reference:vamp',reference_ids:['vamp'],type:'spell',name:'Tocco Del Vampiro',source:{...src,page:285},attributes:{livello:3,tempo_lancio:'1 azione',durata:'Concentrazione, fino a 1 minuto',gittata:'Incantatore',scuola:'Necromanzia',concentrazione:true,attacco_incantesimo:'melee',persistent_melee_verified:{kind:'vampiric-touch',count:3,sides:6,upEvery:1,rangeMeters:0,moveMeters:0,reachMeters:1.5,damageType:'necrotico',repeatAction:'action',abilityDamage:false,healHalf:true,concentration:true}}};
const catalog={edition:'2014',classes:[{name:'Chierico',source:src},{name:'Mago',source:src},{name:'Guerriero',source:src}],baseSpells:[spiritual,vamp],baseSpellAccess:[{name:spiritual.name,spellLevel:2,classes:['cleric'],coreIndexed:true},{name:vamp.name,spellLevel:3,classes:['wizard','warlock'],coreIndexed:true}]};
const hero=(cls,card)=>({...multiclassComposition([{classe:cls,livello:7},{classe:'Guerriero',livello:2}]),regolamento:'2014',for:14,des:14,cos:14,int:18,sag:16,car:12,punti_ferita:60,pf_attuali:30,classe_armatura:14,incantesimi:[{nome:card.name,reference_id:card.reference_ids[0],classe_incantatrice:cls==='Mago'?'wizard':'cleric',livello_incantesimo:card.attributes.livello}],slot_incantesimi:[{livello:2,totale:3,usati:0,recupero:'lungo'},{livello:4,totale:2,usati:0,recupero:'lungo'}]});
const atk={attack:true,target:'Orco dimostrativo',distance:1.5,mode:'normal',first:12,ac:15,defense:'resistant',rolls:[2,7]};
const cast=(a,card,input,slot=1,id='persist')=>({...a,...activateSpell(a,card,{catalog,id,slot,persistentMelee:input})});
test('Arma Spirituale actual fourth-tier initial attack and separate next-turn bonus attack, no second slot and no concentration',()=>{
 const a=hero('Chierico',spiritual),b=cast(a,spiritual,{...atk,weaponDistance:18});
 expect(b.slot_incantesimi[1].usati).toBe(1);expect(turnState(b)).toMatchObject({bonus:true,action:false,bonusSpell:true});
 const row=activeEffects(b)[0];expect(row).toMatchObject({remaining_rounds:10,concentration:false,persistent_melee:{slotLevel:4,caster:'cleric',last:{damage:6,raw:12,healing:0,dice:2,outcome:'hit'}}});
 expect(()=>repeatPersistentMelee(b,row.id,{...atk,move:6},catalog)).toThrow();
 const c={...b,...nextRound(b)},r=repeatPersistentMelee(c,row.id,{...atk,move:6,first:20,rolls:[1,2,3,4],defense:'normal'},catalog),d={...c,...r};
 expect(turnState(d)).toMatchObject({bonus:true,action:false,bonusSpell:false,otherSpell:false});expect(d.slot_incantesimi[1].usati).toBe(1);expect(d.effetti_attivi[0].persistent_melee.last).toMatchObject({move:6,outcome:'critical',dice:4,damage:13});
 expect(()=>repeatPersistentMelee(c,row.id,{...atk,move:6.1},catalog)).toThrow(/spostamento/);expect(()=>repeatPersistentMelee(c,row.id,{...atk,move:1,distance:2},catalog)).toThrow(/1,5/);
 const e={...d,...nextRound(d)},recast=cast(e,spiritual,{attack:false,weaponDistance:0},0,'new');expect(activeEffects(recast).map(r=>r.id)).toEqual(['new']);expect(recast.slot_incantesimi[0].usati).toBe(1);
 expect(activeEffects({...recast,...restGame(recast,'breve')})).toEqual([]);
});
test('Vampiric Touch upcast heal is based on actual necrotic damage after defenses, repeat spends action only',()=>{
 const a=hero('Mago',vamp),b=cast(a,vamp,{...atk,rolls:[3,4,5,6]},1,'vamp');const r=activeEffects(b)[0];
 expect(b.slot_incantesimi[1].usati).toBe(1);expect(Number(b.pf_attuali)).toBe(34);expect(r).toMatchObject({concentration:true,remaining_rounds:10,persistent_melee:{slotLevel:4,last:{raw:18,damage:9,healing:4}}});
 const c={...b,...nextRound(b)},d={...c,...repeatPersistentMelee(c,r.id,{...atk,first:20,rolls:[1,2,3,4,5,6,1,2],defense:'immune'},catalog)};expect(Number(d.pf_attuali)).toBe(34);expect(d.slot_incantesimi[1].usati).toBe(1);expect(turnState(d)).toMatchObject({action:true,otherSpell:false,slotSpell:false});expect(d.effetti_attivi[0].persistent_melee.last).toMatchObject({outcome:'critical',dice:8,damage:0,healing:0});
 const noEffect={...c,effetti_attivi:[]};expect(()=>repeatPersistentMelee(noEffect,r.id,atk,catalog)).toThrow(/non è disponibile/);
 expect(spellCastBlock(a,vamp,{catalog,id:'fake',slot:1})).toMatch(/persistente/);
});
test('only reviewed profile, exact state, real roll and caster allowed; Absorb Elements first hit is separate from vampiric healing',()=>{
 const a=hero('Mago',vamp);expect(persistentMeleeProfile(vamp,{edition:'2014',baseSpells:[]})).toBeNull();
 const base={...a,turno_gioco:{version:1,round:2,action:false,bonus:false,reaction:false,bonusSpell:false,otherSpell:false,slotSpell:false},effetti_attivi:[{id:'ae',kind:'spell',name:'Assorbire Elementi',source_card_id:'ae-ref',concentration:false,mode:'rounds',remaining_rounds:1,note:'',duration_label:'',absorb_elements:{version:1,type:'fuoco',round:1,slotLevel:1,triggerDamage:10,caster:'wizard'}}]};
 const b=cast(base,vamp,{...atk,rolls:[3,4,5,6],absorbRolls:[6]},1,'vamp');expect(Number(b.pf_attuali)).toBe(34);expect(b.effetti_attivi).toHaveLength(1);expect(b.effetti_attivi[0].persistent_melee.last.absorbElements.total).toBe(6);
 expect(validPersistentMeleeEffect({...b.effetti_attivi[0],persistent_melee:{...b.effetti_attivi[0].persistent_melee,last:{...b.effetti_attivi[0].persistent_melee.last,damage:99}}})).toBe(false);
 expect(()=>persistentMeleeCastPlan(a,vamp,4,{catalog,persistentMelee:{...atk,rolls:[1],caster:'cleric'}})).toThrow(/classe/);
});

test('Mobile uses actual persistent melee targets even when missed, and a repeated action does not spend a slot',()=>{
 const a={...hero('Chierico',spiritual),talenti:['Mobilità']},b=cast(a,spiritual,{...atk,weaponDistance:18,first:1,rolls:[]});expect(turnState(b).mobileSpellTargets).toEqual(['Orco dimostrativo']);
 const c={...b,...nextRound(b)},p=repeatPersistentMelee(c,'persist',{...atk,move:3,target:'Goblin',first:1,rolls:[]},catalog);expect(turnState({...c,...p}).mobileSpellTargets).toEqual(['Goblin']);expect(p.slot_incantesimi).toBeUndefined();
});

test('Warlock pact slot pays once for Vampiric Touch, and Paladin conquest always-prepared Spiritual Weapon uses Charisma',()=>{
 const war={...hero('Mago',vamp),...multiclassComposition([{classe:'Warlock',livello:7},{classe:'Guerriero',livello:2}]),car:18,incantesimi:[{nome:vamp.name,reference_id:'vamp',classe_incantatrice:'warlock',livello_incantesimo:3}],slot_incantesimi:[{livello:4,totale:2,usati:0,recupero:'breve',origine:'tf:pact'}]};
 const cat={...catalog,classes:[...catalog.classes,{name:'Warlock',source:src},{name:'Paladino',source:src}],subclasses:[{name:'Giuramento di Conquista',parent:'Paladino',source:src}],spellAccess:[{id:'oath-spiritual',name:spiritual.name,parent:'Paladino',subclass:'Giuramento di Conquista',classLevel:5,spellLevel:2,mode:'prepared',source:src}]};
 const b={...war,...activateSpell(war,vamp,{catalog:cat,id:'vamp-pact',slot:0,persistentMelee:{...atk,rolls:[3,4,5,6]}})};expect(b.slot_incantesimi[0].usati).toBe(1);expect(b.effetti_attivi[0].persistent_melee.caster).toBe('warlock');
 const c={...b,...nextRound(b)},r=repeatPersistentMelee(c,'vamp-pact',{...atk,rolls:[2,2,2,2],defense:'normal'},cat);expect(r.slot_incantesimi).toBeUndefined();expect(r.effetti_attivi[0].persistent_melee.last.damage).toBe(8);
 const pal={...hero('Chierico',spiritual),...multiclassComposition([{classe:'Paladino',livello:5,sottoclasse:'Giuramento di Conquista'},{classe:'Mago',livello:4}]),car:18,sag:12,incantesimi:[],slot_incantesimi:[{livello:3,totale:2,usati:0,recupero:'lungo'}]};
 const d={...pal,...activateSpell(pal,spiritual,{catalog:cat,id:'oath',slot:0,persistentMelee:{...atk,weaponDistance:18,rolls:[5],defense:'normal'}})};expect(d.effetti_attivi[0].persistent_melee).toMatchObject({caster:'paladin',slotLevel:3,last:{dice:1,damageModifier:4,damage:9}});expect(d.slot_incantesimi[0].usati).toBe(1);
});
test('dual actual casters require an explicit source and use that source ability for every repeat',()=>{
 const s={...hero('Chierico',spiritual),...multiclassComposition([{classe:'Chierico',livello:4},{classe:'Stregone',livello:5,sottoclasse:'Anima Divina'}]),car:18,sag:14,incantesimi:[{nome:spiritual.name,reference_id:'spirit',classe_incantatrice:'cleric',livello_incantesimo:2},{nome:spiritual.name,reference_id:'spirit',classe_incantatrice:'sorcerer',livello_incantesimo:2}]};
 const cat={...catalog,classes:[...catalog.classes,{name:'Stregone',source:src}],subclasses:[{name:'Anima Divina',parent:'Stregone',source:src}]};
 const opts={catalog:cat,id:'dual',slot:1,persistentMelee:{...atk,weaponDistance:18,defense:'normal'}};
 expect(spellCastBlock(s,spiritual,opts)).toMatch(/classe effettiva/);
 const b={...s,...activateSpell(s,spiritual,{...opts,persistentMelee:{...opts.persistentMelee,caster:'sorcerer'}})};expect(b.effetti_attivi[0].persistent_melee).toMatchObject({caster:'sorcerer',last:{damageModifier:4,damage:13}});
 const c={...b,...nextRound(b)},r=repeatPersistentMelee(c,'dual',{...atk,move:0,defense:'normal'},cat);expect(r.effetti_attivi[0].persistent_melee.last.damageModifier).toBe(4);
});
