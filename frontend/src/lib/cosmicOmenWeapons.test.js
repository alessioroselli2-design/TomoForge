import {rollCosmicOmen,applyCosmicOmen,cosmicOmenPool} from './starryForm';
import {recordClassAttack,attackLedger,cosmicOmenWeaponPlan} from './combatActions';
import {classContext,gameClassContexts} from './classFeatures';
const source={edition:'2014'}, weapon={id:'staff',name:'Bastone Ferrato',source,category:'semplice_mischia',damageDice:'1d6',damageType:'contundente',properties:'Versatile (1d8)'};
const catalog={edition:'2014',classes:[{name:'Druido',source,progression:[]}],subclasses:[{name:'Circolo delle Stelle',parent:'Druido',source}],weapons:[weapon]};
const base={classe:'Druido',sottoclasse:'Circolo delle Stelle',livello:6,regolamento:'2014',for:14,des:14,cos:14,int:12,sag:18,car:10,punti_ferita:44,pf_attuali:35,equipaggiamento:['Bastone Ferrato']};
const b={...base,...rollCosmicOmen(base,4,[],catalog)},a={...b,...applyCosmicOmen(b,{event:'attack',target:'self',roll:3,beforeRoll:true},[],catalog).patch};
const input={weaponId:'staff',mode:'melee',ability:'for',roll:'normal',naturalRoll:9,outcome:'hit',target:'other',targetCreature:true,nearbyEnemy:false,omenTarget:'Guardia',omenAC:17,damageRolls:[4]};
test('real staff attack derives the final hit from verified weapon modifier + Omen, shares reaction and records once',()=>{
 expect(cosmicOmenWeaponPlan(a,{natural:9,ac:17,target:'Guardia',attackModifier:5})).toMatchObject({outcome:'hit',total:17,modifier:3});
 expect(()=>recordClassAttack(a,classContext(a),catalog,{...input,outcome:'miss'})).toThrow(/esito/);
 expect(()=>recordClassAttack(a,classContext(a),catalog,{...input,omenAC:''})).toThrow();
 const p=recordClassAttack(a,classContext(a),catalog,input),c={...a,...p};
 expect(attackLedger(c)[0]).toMatchObject({outcome:'hit',naturalRoll:9,attackTotal:17,omenModifier:3,omenAC:17,omenTarget:'Guardia'});
 expect(p.presagio_cosmico_gioco.last.applied).toEqual({via:'sheet',total:17});expect(p.turno_gioco).toMatchObject({reaction:true,action:true});expect(cosmicOmenPool(c).available).toBe(2);
 expect(cosmicOmenWeaponPlan(c,{natural:9,ac:17,target:'Guardia',attackModifier:5})).toBeNull();
 expect(()=>recordClassAttack(c,classContext(c),catalog,input)).toThrow(/Presagio/);
});
test('negative or positive Omen cannot change a natural 1/20 critical rule and other complicated corrections require table result',()=>{
 expect(cosmicOmenWeaponPlan(a,{natural:1,ac:1,target:'Guardia',attackModifier:5}).outcome).toBe('miss');
 expect(cosmicOmenWeaponPlan(a,{natural:20,ac:99,target:'Guardia',attackModifier:5}).outcome).toBe('critical');
 expect(()=>recordClassAttack(a,classContext(a),catalog,{...input,luckyRoll:10})).toThrow(/Presagio/);
});
test('actual Wild Shape attack from Stars Druid/Fighter uses Omen only on first bite, in same Attack action',()=>{
 const {sandboxMultiCharacter}=require('./classSandbox'),{catalog:wildBook,source:wildSource}=require('./wildShapeFixtures'),{applyClassFeature}=require('./classFeatures'),{nextRound}=require('./characterLivingCards'),{recordWildAttackAction}=require('./wildAttackRules');
 const bite={id:'1',name:'Morso',mode:'melee',attackBonus:6,range:1.5,longRange:null,count:1,sides:8,fixed:4,damageType:'perforante',weapon:true,strengthBased:true,manualRider:false};
 const wolf={...wildBook.records[0],combatTraits:{packTactics:false,acuteSenses:[]},attackProfiles:{attacks:[bite],multiattack:null}},book={...wildBook,records:[wolf]};
 const a0=sandboxMultiCharacter([{classe:'Druido',livello:6,sottoclasse:'Circolo delle Stelle'},{classe:'Guerriero',livello:5}]);
 const c={...catalog,classes:[{name:'Druido',source:wildSource,progression:[]},{name:'Guerriero',source:wildSource,progression:[{level:5,label:'Attacco Extra'}]}]};
 let x={...a0,...rollCosmicOmen(a0,4,[],c)};x={...x,...applyClassFeature(x,'wild-shape',{catalog:book,recordId:wolf.id})};x={...x,...nextRound(x)};x={...x,...applyCosmicOmen(x,{event:'attack',target:'self',roll:3,beforeRoll:true},[],c).patch};
 const row={profileId:'1',roll:8,ac:17,distance:'1.5',targetName:'Guardia',targetCreature:true,hostileTarget:true,targetType:'other'};
 const p=recordWildAttackAction(x,{kind:'attack',results:[{...row,damageRolls:[5]},row],classCatalog:c});
 const y={...x,...p};expect(attackLedger(y)).toMatchObject([{outcome:'hit',attackTotal:17,omenModifier:3},{outcome:'miss',attackTotal:14}]);expect(attackLedger(y)[1]).not.toHaveProperty('omenModifier');expect(p.presagio_cosmico_gioco.last.applied).toEqual({via:'sheet',total:17});
});
test('Stars Druid/Monk Sun Bolt gets actual pending Omen with effective AC and no extra reaction',()=>{
 const {sandboxMultiCharacter}=require('./classSandbox'),{sunBoltFacts}=require('./sunSoul'),{recordSunBolt}=require('./combatActions');
 const x0={...sandboxMultiCharacter([{classe:'Monaco',livello:3,sottoclasse:"Via dell'Anima Solare"},{classe:'Druido',livello:6,sottoclasse:'Circolo delle Stelle'}]),des:18};
 const c={...catalog,classes:[{name:'Monaco',source,progression:[]},{name:'Druido',source,progression:[]}]};
 const x1={...x0,...rollCosmicOmen(x0,4,[],c)},x={...x1,...applyCosmicOmen(x1,{event:'attack',target:'self',roll:3,beforeRoll:true},[],c).patch};
 const input={target:'Guardia',distance:9,roll:8,ac:18,damageRolls:[3]};expect(sunBoltFacts(x,input)).toMatchObject({outcome:'hit',total:19,omenModifier:3,damage:7});expect(()=>sunBoltFacts(x,{...input,ac:''})).toThrow(/CA/);
 const p=recordSunBolt(x,gameClassContexts(x).find(r=>r.id==="monk"),c,input),y={...x,...p};expect(attackLedger(y)[0]).toMatchObject({sunBolt:true,attackTotal:19,omenModifier:3,sunDamage:7});expect(p.presagio_cosmico_gioco.last.applied).toEqual({via:'sheet',total:19});expect(p.turno_gioco).toMatchObject({action:true,reaction:true});
});
