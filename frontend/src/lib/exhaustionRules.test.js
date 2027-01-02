import {exhaustionLevel2014,exhaustionAttackDisadvantage,exhaustionAttackMode} from './exhaustionRules';
import {combatFeatAttackFacts} from './combatFeats';
import {spellAttackAugmentPlan,spellAttackAugment,spellCastBlock,activateSpell} from './characterLivingCards';
import {eldritchBeamPlan,resolveEldritchBeams} from './eldritchBeams';
import {returnedMissileFacts} from './returnedMissile';
import {wildAttackRollMode} from './wildAttackRules';
import {sunBoltFacts} from './sunSoul';
import {multiclassComposition,classSlots} from './classFeatures';
const turn={version:1,round:2,action:false,bonus:false,reaction:false,bonusSpell:false,otherSpell:false,slotSpell:false,monkStuns:[{target:'Orco',expiresRound:2}]};
const base={...multiclassComposition([{classe:'Mago',livello:2,sottoclasse:'Scuola di Invocazione'},{classe:'Monaco',livello:5,sottoclasse:'Via della Lunga Morte'}]),regolamento:'2014',for:12,des:16,cos:14,int:16,sag:16,car:16,punti_ferita:50,pf_attuali:50,indebolimento:'3',turno_gioco:turn};
const fire={id:'reference:fire',type:'spell',name:'Dardo di Fuoco',reference_ids:['fire'],attributes:{livello:0,tempo_lancio:'1 azione',durata:'Istantanea',gittata:'36 m',attacco_incantesimo:'ranged',danno_dadi_verificati:{mode:'attack',count:1,sides:10,up:0,fixed:0}}};
const catalog={edition:'2014',baseSpells:[fire],baseSpellAccess:[{name:fire.name,spellLevel:0,classes:['wizard'],coreIndexed:true}]};
const a={...base,incantesimi:[{nome:fire.name,reference_id:'fire',classe_incantatrice:'wizard',livello_incantesimo:0,preparato:true}],slot_incantesimi:classSlots(base)};
test('2014 level-three exhaustion disadvantage cancels advantage rather than stacking; 2024 and level 2 are distinct',()=>{
 expect(exhaustionLevel2014(a)).toBe(3);expect(exhaustionLevel2014({...a,indebolimento:true})).toBeNull();
 expect(exhaustionAttackDisadvantage({...a,indebolimento:'2'})).toBe(false);expect(exhaustionAttackDisadvantage({...a,regolamento:'2024'})).toBe(false);
 expect(exhaustionAttackMode(a,'advantage')).toBe('normal');expect(exhaustionAttackMode(a,'normal')).toBe('disadvantage');
 const input={mode:'melee',targetCreature:true};expect(combatFeatAttackFacts(a,null,input,'hit','normal')).toMatchObject({roll:'disadvantage',exhaustionDisadvantage:true});
 expect(combatFeatAttackFacts(a,null,{...input,monkStunnedTarget:'Orco'},'hit','normal')).toMatchObject({roll:'normal',exhaustionDisadvantage:true,monkStunnedTarget:'Orco'});
 expect(wildAttackRollMode(a,{mode:'melee',strengthBased:false},{targetCreature:true,targetName:'Goblin'}).mode).toBe('disadvantage');
 expect(wildAttackRollMode(a,{mode:'melee',strengthBased:false},{targetCreature:true,targetName:'Orco'}).mode).toBe('normal');
});
test('single verified spell attack automatically imposes exhaustion, selects actual lower die, and cancels named stun advantage',()=>{
 expect(spellAttackAugmentPlan(a,fire,0,{catalog})).toMatchObject({exhausted:true});
 const v={caster:'wizard',target:'Goblin',natural:18,second:2,ac:15,mode:'normal'};
 expect(spellAttackAugment(a,fire,0,{catalog,spellAugment:v}).event).toMatchObject({natural:2,outcome:'miss',roll:'disadvantage',exhaustionDisadvantage:true});
 expect(()=>spellAttackAugment(a,fire,0,{catalog,spellAugment:{...v,second:''}})).toThrow(/entrambi/);
 expect(spellCastBlock(a,fire,{catalog,damageOutcome:'hit'})).toMatch(/Indebolimento/);
 const p=activateSpell(a,fire,{catalog,id:'cast-exhaustion',spellAugment:{...v,target:'Orco',second:''},damageRolls:[4,5]});
 expect(p.turno_gioco.lastSpellAugment).toMatchObject({natural:18,roll:'normal',monkStunnedTarget:'Orco',exhaustionDisadvantage:true});
 expect(p.turno_gioco.lastSpellDamage.total).toBe(9);
});
test('independent Eldritch rays each apply exhaustion and only the named stunned target cancels it',()=>{
 const caster={...base,...multiclassComposition([{classe:'Warlock',livello:2,sottoclasse:'L’Immondo'},{classe:'Monaco',livello:5}]),suppliche_conosciute:[],trucchetti:['Deflagrazione Occulta']};
 const card={id:'beam',type:'spell',name:'Deflagrazione Occulta',attributes:{livello:0,tempo_lancio:'1 azione',durata:'Istantanea',gittata:'36 m',attacco_incantesimo:'ranged',danno_dadi_verificati:{mode:'attack',count:1,sides:10,up:0,fixed:0,per:'beam'}}};
 const c={edition:'2014',baseSpells:[card],baseSpellAccess:[{name:card.name,spellLevel:0,classes:['warlock'],coreIndexed:true}]};
 expect(eldritchBeamPlan(caster,card,{catalog:c})).toMatchObject({count:2,exhausted:true});
 const r=resolveEldritchBeams(caster,card,{catalog:c,eldritchBeams:[{name:'Orco',distance:9,first:18,ac:15,rolls:[5]},{name:'Goblin',distance:9,first:18,second:2,ac:15,rolls:[]}]});
 expect(r.results.map(x=>[x.name,x.natural,x.roll,x.force])).toEqual([['Orco',18,'normal',5],['Goblin',2,'disadvantage',0]]);
});
test('returned projectile and solar bolt use actual lower die when exhausted and cancel against stunned creature',()=>{
 const v={target:'Goblin',distance:6,ac:15,natural:18,second:2,externalMode:'normal'};
 expect(returnedMissileFacts(a,v,{edition:'2014',weapons:[]})).toMatchObject({natural:2,mode:'disadvantage',outcome:'miss',exhaustionDisadvantage:true});
 expect(returnedMissileFacts(a,{...v,target:'Orco',second:''},{edition:'2014',weapons:[]})).toMatchObject({natural:18,mode:'normal',outcome:'hit',monkStunnedTarget:'Orco'});
 const sun={...a,...multiclassComposition([{classe:'Mago',livello:2},{classe:'Monaco',livello:5,sottoclasse:'Via dell’Anima Solare'}])};
 expect(sunBoltFacts(sun,{target:'Goblin',distance:6,ac:15,roll:18,second:2,externalMode:'normal'})).toMatchObject({selected:2,mode:'disadvantage',outcome:'miss'});
 expect(sunBoltFacts(sun,{target:'Orco',distance:6,ac:15,roll:18,externalMode:'normal',damageRolls:[4]})).toMatchObject({selected:18,mode:'normal',outcome:'hit'});
});

test('level-four exhaustion caps current and maximum HP only on a known unreduced base and long rest restores the exact odd maximum',()=>{
 const {exhaustionLevelPatch,exhaustionHPMarker,exhaustionClampPatch}=require('./exhaustionRules');
 const {gameVitals,changeVitals,restGame}=require('./characterPlay');
 const healthy={...base,indebolimento:'3',punti_ferita:'55',pf_attuali:'47',turno_gioco:{...turn,monkStuns:[]}};
 const tired={...healthy,...exhaustionLevelPatch(healthy,4)};
 expect(tired).toMatchObject({punti_ferita:'55',pf_attuali:'27',pf_massimi_base_gioco:{version:1,origin:'normal-max'}});
 expect(gameVitals(tired)).toMatchObject({max:27,current:27});expect(changeVitals({...tired,pf_attuali:'20'},'heal',30).pf_attuali).toBe('27');
 const legacy={...healthy,indebolimento:'4',punti_ferita:'27',pf_attuali:'22'};expect(gameVitals(legacy)).toMatchObject({max:27,current:22});
 const corrected={...legacy,punti_ferita:'55',...exhaustionHPMarker({...legacy,punti_ferita:'55'})};expect(gameVitals(corrected)).toMatchObject({max:27,current:22});
 const shortRecovery={...tired,...exhaustionLevelPatch(tired,3)};expect(gameVitals(shortRecovery)).toMatchObject({max:55,current:27});
 const rest={...tired,...restGame(tired,'lungo',[],{foodAndWater:true})};expect(rest).toMatchObject({punti_ferita:'55',pf_attuali:'55',indebolimento:'3'});expect(gameVitals(rest).max).toBe(55);
 const noFood={...tired,...restGame(tired,'lungo',[],{foodAndWater:false})};expect(gameVitals(noFood)).toMatchObject({max:27,current:27});
 expect(exhaustionClampPatch({...tired,pf_attuali:'50'})).toEqual({pf_attuali:'27'});
});
test('multiclass level-up while exhausted increases the unreduced maximum and current only by effective gain',()=>{
 const {exhaustionLevelPatch}=require('./exhaustionRules'),{gameVitals}=require('./characterPlay'),{multiclassLevelUpPatch}=require('./multiclassLevelUp');
 const normal={...base,...multiclassComposition([{classe:'Monaco',livello:5,sottoclasse:'Via della Lunga Morte'},{classe:'Guerriero',livello:3,sottoclasse:'Campione'}]),indebolimento:'3',punti_ferita:'55',pf_attuali:'23',turno_gioco:{...turn,monkStuns:[]}};
 const tired={...normal,...exhaustionLevelPatch(normal,4)};
 const p=multiclassLevelUpPatch(tired,{name:'Monaco',hpMode:'fixed'},{edition:'2014'},[],{demo:true});
 expect(p.punti_ferita).toBe('62');expect(p.pf_attuali).toBe('27');expect(gameVitals({...tired,...p}).max).toBe(31);
});
test('frenzy increases exhaustion through the same max-HP cap; card presentation does not alter the stored base',()=>{
 const {frenzyEnding}=require('./berserkerRules'),{gameVitals}=require('./characterPlay'),{characterCardPresentation}=require('./characterCardPresentation');
 const actor={classe:'Barbaro',sottoclasse:'Cammino del Berserker',livello:7,regolamento:'2014',for:16,des:14,cos:14,punti_ferita:'71',pf_attuali:'60',indebolimento:'3',privilegi_classe_gioco:{version:1,active:{rage:{name:'Ira',rounds:4,sustained:false,edition:'2014',frenzy:true,frenzyRound:1}},marks:{},items:{},short:false,long:false}};
 const tired={...actor,...frenzyEnding(actor)};expect(gameVitals(tired)).toMatchObject({max:35,current:35});expect(tired.punti_ferita).toBe('71');
 const original={type:'character',attributes:tired},view=characterCardPresentation(original,{status:'ready',rows:[],scores:{}});expect(view.attributes).toMatchObject({punti_ferita:'35',pf_attuali:'35'});expect(original.attributes.punti_ferita).toBe('71');
});

test('direct class healing and Moon form healing cannot bypass the reduced maximum',()=>{
 const {exhaustionLevelPatch}=require('./exhaustionRules'),{applyClassFeature}=require('./classFeatures'),{gameVitals,changeVitals}=require('./characterPlay');
 const fighter={classe:'Guerriero',sottoclasse:'Campione',livello:5,regolamento:'2014',for:16,des:14,cos:14,punti_ferita:'55',pf_attuali:'20',indebolimento:'3'};
 const tired={...fighter,...exhaustionLevelPatch(fighter,4)};const heal=applyClassFeature(tired,'second-wind',{amount:10});expect(heal.pf_attuali).toBe('27');
 expect(()=>applyClassFeature({...tired,pf_attuali:'27'},'second-wind',{amount:10})).toThrow(/già al massimo/);
 const {catalog,source}=require('./wildShapeFixtures'),{moonHealingPlan,moonCombatHeal}=require('./moonWildShape'),{advanceTurn}=require('./turnActions');
 const druid={classe:'Druido',sottoclasse:'Circolo della Luna',livello:4,regolamento:'2014',sag:16,cos:14,for:12,des:14,punti_ferita:'40',pf_attuali:'34',indebolimento:'3'};
 const normal={...druid,slot_incantesimi:classSlots(druid),...exhaustionLevelPatch(druid,4)};
 const verified={...catalog,rules:{...catalog.rules,moon:{...catalog.rules.moon,healing:{source,action:'bonus',sides:8,dicePerSlot:1}}}};
 const form={...normal,...applyClassFeature(normal,'wild-shape',{catalog:verified,recordId:'Lupo'})};const ready={...form,...advanceTurn(form)};
 const max=gameVitals(ready).max;expect(moonHealingPlan(ready).max).toBe(max);expect(moonHealingPlan(ready).current).toBe(max);
 const slot=moonHealingPlan(ready).slots.find(r=>r.level===1);expect(()=>moonCombatHeal(ready,{slot:slot.i,dice:[8]})).toThrow(/già ai PF massimi/);
 const injured={...ready,...changeVitals(ready,'damage',2)};const healed=moonCombatHeal(injured,{slot:slot.i,dice:[8]});expect(healed.amount).toBe(2);expect(gameVitals({...injured,...healed.patch}).current).toBe(max);
});
