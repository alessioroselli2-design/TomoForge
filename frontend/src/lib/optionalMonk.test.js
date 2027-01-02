import {setMonkOption,monkOption,dedicatedWeapon,dedicatedWeaponChoices,quickenedHealing,kiFueledAvailable,focusedAimPlan} from './optionalMonk';
import {gameClassContexts,classContext,classFeatures,featurePool,multiclassComposition,classSlots} from './classFeatures';
import {restGame} from './characterPlay';
import {canUseMartialArts} from './classPlayCatalog';
import {weaponAttackProfile} from './weaponAttackRules';
import {recordClassAttack,bonusAttackOptions,attackLedger,stunningStrike} from './combatActions';
import {turnState} from './turnActions';
import {nextRound,activateSpell,spellAttackAugmentPlan,spellCastBlock} from './characterLivingCards';
const src={edition:'2014',title:'Fixture Tasha',page:56};
const w=(id,name,category,extra={})=>({id,name,category,source:src,damageDice:'1d8',damageType:'tagliente',...extra});
const longsword=w('long','Spada Lunga','guerra_mischia',{properties:'Versatile (1d10)'}),shortbow=w('bow','Arco Corto','semplice_distanza',{twoHanded:true,damageDice:'1d6'}),heavy=w('heavy','Ascia Bipenne','guerra_mischia',{heavy:true,twoHanded:true}),net=w('net','Rete','guerra_distanza',{properties:'Speciale'}),staff=w('staff','Bastone Ferrato','semplice_mischia');
const fire={id:'fire',name:'Dardo di Fuoco',type:'spell',source:src,attributes:{livello:0,tempo_lancio:'1 azione',durata:'Istantanea',attacco_incantesimo:'ranged',danno_dadi_verificati:{count:1,sides:10,up:0,fixed:0,mode:'attack'},tipi_danno:['fuoco']}};
const catalog={edition:'2014',classes:[{name:'Monaco',source:src,progression:[{level:5,label:'Attacco Extra'}]},{name:'Guerriero',source:src,progression:[{level:5,label:'Attacco Extra'}]},{name:'Mago',source:src,progression:[{level:1,label:'Incantesimi'}]}],weapons:[longsword,shortbow,heavy,net,staff],baseSpells:[fire],baseSpellAccess:[{name:fire.name,spellLevel:0,classes:['wizard'],coreIndexed:true}]};
const base={classe:'Monaco',livello:5,regolamento:'2014',for:12,des:16,cos:14,int:16,sag:16,car:10,punti_ferita:40,pf_attuali:20,equipaggiamento:['Spada Lunga','Arco Corto','Ascia Bipenne','Rete','Bastone Ferrato']};
const m=(a,p)=>({...a,...p}),opt=(a,k)=>m(a,setMonkOption(a,k,true)),pool=a=>featurePool(a,classFeatures(a).find(f=>f.id==='ki')).available;
const ctx=a=>gameClassContexts(a)[0];
const hit=(a,input={})=>m(a,recordClassAttack(a,ctx(a),catalog,{weaponId:'unarmed',mode:'melee',target:'other',targetCreature:true,nearbyEnemy:false,roll:'normal',outcome:'hit',...input}));
test('Dedicated Weapon is selected only at the end of a real rest, proficient owned non-heavy non-special weapon becomes monk weapon until replaced',()=>{
 let a=opt({...base,...multiclassComposition([{classe:'Monaco',livello:5},{classe:'Guerriero',livello:1}])},'dedicated');
 expect(dedicatedWeaponChoices(a,catalog).map(r=>r.id)).toEqual(['long','bow','staff']);
 expect(()=>restGame(a,'breve',[],{catalog,monkDedicated:{weaponId:'long',touched:false}})).toThrow(/tocca/);
 expect(()=>restGame(a,'breve',[],{catalog,monkDedicated:{weaponId:'heavy',touched:true}})).toThrow(/competente/);
 a=m(a,restGame(a,'breve',[],{catalog,monkDedicated:{weaponId:'long',touched:true}}));expect(dedicatedWeapon(a,longsword)).toBe(true);expect(canUseMartialArts(a,longsword,'melee',catalog)).toBe(true);expect(weaponAttackProfile(a,longsword,{mode:'melee'},catalog).ability).toBe('des');
 a=m(a,restGame(a,'lungo',[],{catalog,monkDedicated:{weaponId:'bow',touched:true}}));expect(dedicatedWeapon(a,longsword)).toBe(false);expect(canUseMartialArts(a,shortbow,'ranged',catalog)).toBe(true);
 expect(dedicatedWeaponChoices(opt(base,'dedicated'),catalog).map(r=>r.id)).toEqual(['bow','staff']);
 expect(canUseMartialArts({...a,equipaggiamento_attivo:{armor:{name:'Cuoio',type:'armor',card_id:'armor'}}},shortbow,'ranged',catalog)).toBe(false);
});
test('Quickened Healing spends 2 shared Ki and real action with class Martial Arts die and total PB, so a genuine Ki-Fueled bonus attack is eligible without Attack action',()=>{
 let a=opt(opt({...base,...multiclassComposition([{classe:'Monaco',livello:5},{classe:'Guerriero',livello:4}])},'healing'),'fueled');
 a=m(a,quickenedHealing(a,5));expect(a.pf_attuali).toBe('29');expect(pool(a)).toBe(3);expect(turnState(a).action).toBe(true);expect(kiFueledAvailable(a)).toBe(true);
 expect(bonusAttackOptions(a,ctx(a),catalog).some(r=>r.key==='ki-fueled')).toBe(true);
 a=hit(a,{channel:'bonus',bonusFeature:'ki-fueled'});expect(turnState(a).bonus).toBe(true);expect(attackLedger(a)[0].bonusFeature).toBe('ki-fueled');expect(pool(a)).toBe(3);expect(kiFueledAvailable(a)).toBe(false);
 a=m(a,nextRound(a));expect(kiFueledAvailable(a)).toBe(false);expect(()=>quickenedHealing(a,7)).toThrow();
});
test('Focused Aim actually increases a missed natural attack total, consumes 1–3 Ki and enables only the real action-dependent bonus attack',()=>{
 let a=opt(opt(base,'aim'),'fueled');
 expect(()=>focusedAimPlan(a,{points:2,natural:10,modifier:6,ac:12,initialOutcome:'miss'})).toThrow(/fallito/);
 a=hit(a,{outcome:'miss',naturalRoll:2,focusedAim:{points:2,ac:12}});expect(attackLedger(a)[0]).toMatchObject({outcome:'hit',attackTotal:12,focusedAim:{points:2,before:8,after:12}});expect(pool(a)).toBe(3);expect(kiFueledAvailable(a)).toBe(true);
 const b=hit(opt(base,'aim'),{outcome:'miss',naturalRoll:1,focusedAim:{points:3,ac:8}});expect(attackLedger(b)[0].outcome).toBe('miss');expect(pool(b)).toBe(2);
 const c=hit(opt(base,'fueled'));const stunned=stunningStrike(c,0,'failure');expect(kiFueledAvailable(m(c,stunned.patch))).toBe(true);
 expect(kiFueledAvailable(opt(base,'fueled'))).toBe(false);
});
test('Focused Aim also resolves verified real spell attack without another action or slot and records actual Ki as part of the cast',()=>{
 let a=opt(opt({...base,...multiclassComposition([{classe:'Monaco',livello:5},{classe:'Mago',livello:1}]),incantesimi:[{nome:fire.name,classe_incantatrice:'wizard',livello_incantesimo:0}]},'aim'),'fueled');a.slot_incantesimi=classSlots(a);
 const opts={catalog,id:'fire',spellAugment:{caster:'wizard',target:'Orco',natural:'3',ac:'13',mode:'normal',focusedAim:{points:2}},damageRolls:{0:3,1:4}};
 expect(spellAttackAugmentPlan(a,fire,0,opts).aim).toBe(true);expect(spellCastBlock(a,fire,opts)).toBe('');a=m(a,activateSpell(a,fire,opts));expect(pool(a)).toBe(3);expect(kiFueledAvailable(a)).toBe(true);expect(turnState(a).lastSpellAugment).toMatchObject({outcome:'hit',total:13,focusedAim:{points:2}});
});
