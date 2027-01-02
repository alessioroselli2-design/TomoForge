import {foeSlayerPlan,foeSlayerInfo} from "./rangerFoeSlayer";
import {rangerOption,setRangerOption,rangerPrimalKnown,rangerPrimalGrant,favoredFoeActive,natureVeil,natureVeilActive,favoredFoeHit} from './optionalRanger';
import {classContext,classFeatures,featurePool,multiclassComposition,classSlots,spellClassCandidates,applyClassFeature} from './classFeatures';
import {recordClassAttack,attackLedger,attackRemaining} from './combatActions';
import {knownSpell,activateSpell,activeEffects,nextRound,endEffect,spellCastBlock,spellAttackAugmentPlan,spellAttackAugment} from './characterLivingCards';
import {changeVitals,restGame,pendingConcentration} from './characterPlay';
import {resolveConcentrationSave} from './checkRules';
import {chooseRangerEnemy,rangerFavoredEnemy} from './rangerExploration';
import {spellLearningChoices} from './spellLearningRules';
import {turnState} from './turnActions';
const source={edition:'2014',title:'Fixture',page:65};
const weapon={id:'bow',name:'Arco Lungo',source,category:'guerra_distanza',twoHanded:true,damageDice:'1d8',damageType:'perforante'};
const spell=(name,livello,durata='10 minuti',extra={})=>({id:'reference:'+name,reference_ids:['ref:'+name],name,type:'spell',source,attributes:{livello,tempo_lancio:'1 azione',durata,...extra}});
const animals=spell('Parlare con gli Animali',1),beasts=spell('Percezione delle Bestie',2,'Concentrazione, fino a 1 ora'),plants=spell('Parlare con i Vegetali',3),locate=spell('Localizza Creatura',4,'Concentrazione, fino a 1 ora'),commune=spell('Comunione con la Natura',5,'Istantanea',{tempo_lancio:'1 minuto'}),fire=spell('Dardo di Fuoco',0,'Istantanea',{attacco_incantesimo:'ranged',danno_dadi_verificati:{mode:'attack',count:1,sides:10,up:0,fixed:0}});
const catalog={edition:'2014',classes:[{name:'Ranger',source,progression:[{level:5,label:'Attacco Extra'}]},{name:'Guerriero',source,progression:[{level:5,label:'Attacco Extra'}]},{name:'Mago',source,progression:[{level:1,label:'Incantesimi'}]}],weapons:[weapon],baseSpells:[animals,plants,locate,commune,fire],subclassSpells:[beasts],baseSpellAccess:[...([animals,plants,locate,commune].map(c=>({name:c.name,spellLevel:c.attributes.livello,classes:['ranger','druid'],coreIndexed:true}))),{name:fire.name,spellLevel:0,classes:['wizard'],coreIndexed:true}]};
const base={classe:'Ranger',livello:10,sottoclasse:'',regolamento:'2014',for:12,des:16,cos:14,int:16,sag:16,car:10,punti_ferita:80,pf_attuali:80,equipaggiamento:['Arco Lungo']};
const m=(a,p)=>({...a,...p}),opt=(a,k)=>m(a,setRangerOption(a,k,true)),pool=(a,id)=>featurePool(a,classFeatures(a).find(f=>f.id===id)).available;
const hit=(a,input={},rest={})=>m(a,recordClassAttack(a,classContext(a)??{id:'ranger',name:'Ranger',level:10,edition:'2014'},catalog,{weaponId:'bow',mode:'ranged',target:'other',targetCreature:true,nearbyEnemy:false,roll:'normal',outcome:'hit',favoredFoe:input,...rest}));
const foe='ranger-favored-foe',mark=(target='Orco',dealt=5,rolls=[4])=>({mark:true,target,dealt,rolls});
test('Primal Awareness replaces the old class action, grants exact spells at Ranger levels, each using its own free long-rest use (not slots or known allowance)',()=>{
 let a=opt({...base,...multiclassComposition([{classe:'Ranger',livello:5},{classe:'Mago',livello:5}])},'primal');a.slot_incantesimi=classSlots(a);
 expect(classFeatures(a).some(f=>f.id==='awareness')).toBe(false);expect(rangerPrimalKnown(a,animals,{catalog})).toBe(true);expect(rangerPrimalKnown(a,beasts,{catalog})).toBe(true);expect(rangerPrimalKnown(a,plants,{catalog})).toBe(false);
 expect(spellClassCandidates(a,animals,1,{catalog}).map(x=>x.id)).toEqual(['ranger']);
 const g=rangerPrimalGrant(a,beasts,{catalog});expect(g.feature.id).toBe('ranger-primal-beasts');
 const slots=a.slot_incantesimi;const p=activateSpell(a,beasts,{catalog,id:'beast',slot:'free',specialCast:true,freeFeature:g.feature.id});a=m(a,p);expect(a.slot_incantesimi).toEqual(slots);expect(pool(a,g.feature.id)).toBe(0);expect(activeEffects(a)[0].concentration).toBe(true);
 a=m(a,nextRound(a));expect(()=>activateSpell(a,beasts,{catalog,id:'beast-again',slot:'free',specialCast:true,freeFeature:g.feature.id})).toThrow(/esauriti/);
 expect(rangerPrimalGrant(a,animals,{catalog}).available).toBe(1);a=m(a,restGame(a,'breve'));expect(pool(a,g.feature.id)).toBe(0);a=m(a,restGame(a,'lungo'));expect(pool(a,g.feature.id)).toBe(1);
 const known=m(a,{incantesimi:[{nome:animals.name,classe_incantatrice:'ranger',livello_incantesimo:1}]});expect(spellLearningChoices(known,locate,4,{catalog}).find(x=>x.id==='ranger')).toBeUndefined();expect(spellLearningChoices(known,animals,1,{catalog}).find(x=>x.id==='ranger').used).toBe(0);
 const off=m(a,setRangerOption(a,'primal',false));expect(knownSpell(off,beasts,{catalog})).toBe(false);expect(classFeatures(off).some(f=>f.id==='awareness')).toBe(true);
 expect(rangerPrimalKnown(opt({...base,livello:17},'primal'),commune,{catalog})).toBe(true);
 expect(rangerPrimalKnown(a,{...animals,name:'Falso'},{catalog})).toBe(false);
});
test('Favored Foe marks after actual hit, requires free concentration, first damaging hit per own turn only, doubles dice on critical',()=>{
 let a=opt(base,'foe');const previous={id:'old',name:'Benedizione',kind:'spell',concentration:true,mode:'rounds',remaining_rounds:10,note:'',duration_label:'1 minuto'};a={...a,effetti_attivi:[previous],prove_concentrazione:[{effect:'old',dc:10}]};
 expect(()=>hit(a,mark(),{outcome:'miss'})).toThrow(/colpo reale/);
 expect(()=>hit(a,mark())).toThrow(/Concentrazione già occupata/);expect(pool(a,foe)).toBe(4);a=m(a,endEffect(a,'old'));
 a=hit(a,mark());expect(pool(a,foe)).toBe(3);expect(favoredFoeActive(a).rangerFoeTarget).toBe('Orco');expect(a.prove_concentrazione).toEqual([]);expect(attackLedger(a)[0].favoredFoe).toMatchObject({extra:4,die:6});expect(turnState(a).bonus).toBe(false);expect(turnState(a).reaction).toBe(false);expect(attackRemaining(a,classContext(a),catalog)).toBe(1);
 expect(()=>hit(a,{target:'Orco',dealt:4,rolls:[1]})).toThrow(/primo colpo/);
 a=hit(a,{target:'Orco',dealt:4});expect(attackLedger(a)[1].favoredFoe.extra).toBe(0);
 a=m(a,nextRound(a));expect(favoredFoeActive(a).remaining_rounds).toBe(9);
 expect(()=>hit(a,{target:'Altro',dealt:6,rolls:[2]})).toThrow(/bersaglio/);
 a=hit(a,{target:'Orco',dealt:7,rolls:[2,6]},{outcome:'critical'});expect(attackLedger(a)[0].favoredFoe.extra).toBe(8);expect(pool(a,foe)).toBe(3);
 a=m(a,changeVitals(a,'damage',4));expect(pendingConcentration(a)[0].effect).toBe('tf:ranger-favored-foe');const save=resolveConcentrationSave(a,{roll:1});a=m(a,save.patch);expect(favoredFoeActive(a)).toBeNull();
});
test('declining damage still marks the first opportunity; reaction outside own turn can only mark; zero damage preserves opportunity',()=>{
 let a=opt(base,'foe');a=hit(a,mark('Orco',0,[]));expect(turnState(a).favoredFoeSpent).toBeUndefined();a=hit(a,{target:'Orco',dealt:4,rolls:[]});expect(turnState(a).favoredFoeSpent).toBe(true);
 a=m(a,nextRound(a));expect(()=>favoredFoeHit(a,{input:mark('Altro',4,[3]),outcome:'hit',outside:true})).toThrow();expect(()=>favoredFoeHit(a,{input:mark('Altro',4,[]),outcome:'hit',outside:true})).toThrow(/Concentrazione già occupata/);a=m(a,endEffect(a,'tf:ranger-favored-foe'));const result=favoredFoeHit(a,{input:mark('Altro',4,[]),outcome:'hit',outside:true});a=m(a,result.patch);expect(turnState(a).favoredFoeSpent).toBeUndefined();a=hit(a,{target:'Altro',dealt:4,rolls:[5]});expect(attackLedger(a)[0].favoredFoe.extra).toBe(5);
 const off=m(a,setRangerOption(a,'foe',false));expect(activeEffects(off)).toEqual([]);expect(pool(opt(off,'foe'),foe)).toBe(2);
 const rested=m(a,restGame(a,'breve'));expect(activeEffects(rested)).toEqual([]);expect(pool(rested,foe)).toBe(2);expect(pool(m(rested,restGame(rested,'lungo')),foe)).toBe(4);
 const old=chooseRangerEnemy(base,{type:'undead'});const x=m(base,old),check={kind:'skill',key:'sag',skill:'Sopravvivenza',rangerPurpose:'track',rangerEnemyType:'undead'};expect(rangerFavoredEnemy(x,check)).toBe(true);expect(rangerFavoredEnemy(opt(x,'foe'),check)).toBe(false);expect(()=>chooseRangerEnemy(opt(x,'foe'),{type:'beast'})).toThrow();
});
test('Nature Veil consumes bonus/PB, actual attack gets advantage while invisible and does not end effect; next turn ends it',()=>{
 let a=opt(base,'veil');a=m(a,natureVeil(a));expect(turnState(a).bonus).toBe(true);expect(pool(a,'ranger-nature-veil')).toBe(3);expect(natureVeilActive(a)).toBe(true);
 a=hit(a,{});expect(attackLedger(a)[0].roll).toBe('advantage');expect(natureVeilActive(a)).toBe(true);a=hit(a,{}, {shadowSeen:true});expect(attackLedger(a)[1].roll).toBe('normal');a=m(a,nextRound(a));expect(natureVeilActive(a)).toBe(false);expect(pool(a,'ranger-nature-veil')).toBe(3);
 expect(()=>natureVeil({...a,livello:9})).toThrow();
});
test('Verified single spell attack can mark and add favored foe damage without spending another action or slot',()=>{
 let a=opt({...base,...multiclassComposition([{classe:'Ranger',livello:6},{classe:'Mago',livello:3}]),incantesimi:[{nome:fire.name,classe_incantatrice:'wizard',livello_incantesimo:0}]},'foe');a.slot_incantesimi=classSlots(a);
 const options={catalog,id:'bolt',spellAugment:{caster:'wizard',target:'Orco',natural:'15',ac:'12',mode:'normal'},favoredFoeSpell:{mark:true,target:'Orco',dealt:8,rolls:[4]},damageRolls:{0:3,1:5}};
 expect(spellAttackAugmentPlan(a,fire,0,options)?.foe).toBe(true);expect(spellCastBlock(a,fire,options)).toBe('');a=m(a,activateSpell(a,fire,options));expect(turnState(a).action).toBe(true);expect(turnState(a).lastFavoredFoe).toMatchObject({target:'Orco',extra:4});expect(favoredFoeActive(a).rangerFoeTarget).toBe('Orco');expect(pool(a,foe)).toBe(3);
});

test('Feral Senses verified cantrip attack removes only unseen creature disadvantage',()=>{
 const a={...base,...multiclassComposition([{classe:'Ranger',livello:18},{classe:'Mago',livello:2}]),incantesimi:[{nome:fire.name,classe_incantatrice:'wizard',livello_incantesimo:0}]};
 const options={catalog,spellAugment:{caster:'wizard',target:'Orco',natural:'15',ac:'12',mode:'normal',unseenTarget:true,targetCreature:true}};
 expect(spellAttackAugmentPlan(a,fire,0,options)?.feral).toBe(true);
 expect(spellAttackAugment(a,fire,0,options).event.natural).toBe(15);
 expect(()=>spellAttackAugment(a,fire,0,{...options,spellAugment:{...options.spellAugment,mode:'disadvantage'}})).toThrow(/d20/);
 expect(spellAttackAugment(a,fire,0,{...options,spellAugment:{...options.spellAugment,targetCreature:false,second:'3'}}).event.natural).toBe(3);
 expect(spellAttackAugment(a,fire,0,{...options,spellAugment:{...options.spellAugment,mode:'disadvantage',second:'3'}}).event.natural).toBe(3);
});

test('Foe Slayer level 20: actual favored enemy, one use per own turn, +Wis to attack or damage and no double on crit',()=>{
 let a={...base,livello:20,sag:18};
 a=m(a,chooseRangerEnemy(a,{type:'undead'}));
 const args={mode:'attack',target:'Ghoul',type:'undead',ac:'14'};
 const raw={outcome:'miss',naturalRoll:2,foeSlayer:args};
 expect(()=>hit({...a,livello:19},{},raw)).toThrow(/Ranger 20/);
 expect(()=>hit(a,{}, {...raw,foeSlayer:{...args,type:'fiend'}})).toThrow(/nemici prescelti/);
 expect(()=>hit(a,{}, {...raw,foeSlayer:{...args,ac:'10'}})).toThrow(/non è coerente/);
 a=hit(a,{},raw);
 expect(attackLedger(a)[0]).toMatchObject({outcome:'hit',attackTotalModifier:13,foeSlayer:{mode:'attack',before:11,after:15,bonus:4}});
 expect(turnState(a).lastFoeSlayer.target).toBe('Ghoul');
 expect(()=>hit(a,{},raw)).toThrow(/una sola volta/);
 a=m(a,nextRound(a));
 a=hit(a,{}, {outcome:'critical',naturalRoll:20,foeSlayer:{mode:'damage',target:'Ghoul',type:'undead'}, damageRolls:[4,5]});
 expect(attackLedger(a)[0]).toMatchObject({outcome:'critical',damageTotalModifier:7,resolvedWeaponDamage:16,foeSlayer:{mode:'damage',bonus:4}});
});

test('Foe Slayer Tasha only already marked creature and no attack outside own turn; natural 1 remains miss',()=>{
 let a=opt({...base,livello:20,sag:18},'foe');
 const s={mode:'attack',target:'Ghoul',ac:12};
 expect(()=>hit(a,{}, {outcome:'miss',naturalRoll:2,foeSlayer:s})).toThrow(/nemico prescelto/);
 a=hit(a,{mark:true,target:'Ghoul',dealt:8,rolls:[5]});
 expect(foeSlayerInfo(a)?.markedTarget).toBe('Ghoul');
 expect(()=>foeSlayerPlan(a,s,{natural:2,modifier:9,outcome:'miss',creature:true,outside:true})).toThrow(/tuo turno/);
 expect(()=>hit(a,{target:'Lich',dealt:0},{outcome:'miss',naturalRoll:2,foeSlayer:{...s,target:'Lich'}})).toThrow(/contrassegnata/);
 a=hit(a,{target:'Ghoul',dealt:0},{outcome:'miss',naturalRoll:1,foeSlayer:s});
 expect(attackLedger(a)[1]).toMatchObject({outcome:'miss',foeSlayer:{natural:1,outcome:'miss'}});
});

test('Foe Slayer on a verified feat cantrip: same target, +Wis to actual attack or flat damage, a shared turn use',()=>{
 const talent={nome:'Iniziato Alla Magia',automazione:'magic-initiate',classe_talento:'wizard',trucchetti_talento:[{name:fire.name,level:0,id:'ref:'+fire.name}]};
 let a={...base,livello:20,sag:18,talenti:[talent]};
 a=m(a,chooseRangerEnemy(a,{type:'undead'}));
 const options={catalog,id:'bolt',spellAugment:{caster:'feat-magic-initiate',target:'Ghoul',natural:'2',ac:'13',mode:'normal',foeSlayer:{mode:'attack',type:'undead'}},damageRolls:{0:1,1:2,2:3,3:4}};
 expect(spellAttackAugment(a,fire,0,options).event).toMatchObject({outcome:'hit',total:15,foeSlayer:{mode:'attack',bonus:4,before:11,after:15}});
 a=m(a,activateSpell(a,fire,options));
 expect(turnState(a)).toMatchObject({lastFoeSlayer:{mode:'attack',bonus:4},lastSpellDamage:{total:10,outcome:'hit'}});
 expect(()=>hit(a,{}, {foeSlayer:{mode:'damage',target:'Ghoul',type:'undead'}})).toThrow();
 a=m(a,nextRound(a));
 const damage={...options,spellAugment:{...options.spellAugment,natural:'15',foeSlayer:{mode:'damage',type:'undead'}}};
 a=m(a,activateSpell(a,fire,damage));
 expect(turnState(a)).toMatchObject({lastFoeSlayer:{mode:'damage',bonus:4},lastSpellDamage:{total:14,outcome:'hit'}});
});
