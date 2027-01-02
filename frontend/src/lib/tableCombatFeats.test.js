import {eldritchBeamPlan,resolveEldritchBeams} from './eldritchBeams';
import {poisonerKnown,gunnerKnown,poisonerState,poisonerCraft,poisonerCoat} from './tableCombatFeats';
import {verifiedAdvanceFeats,abilityAdvancePatch} from './abilityAdvance';
import {combatFeatAttackFacts,weaponProficient} from './combatFeats';
import {recordClassAttack,attackLedger} from './combatActions';
import {classContext} from './classFeatures';
import {sandboxCharacter} from './classSandbox';
import {spellAttackAugmentPlan,spellAttackAugment,elapsedActivityPatch} from './characterLivingCards';
import {restGame} from './characterPlay';
import {resolveSpellDamage} from './spellDamageRules';
const source={title:'Synthetic tabletop rules',edition:'2014'};
const sword={id:'sword',name:'Spada Lunga',source,category:'guerra_mischia',damageDice:'1d8',damageType:'tagliente',properties:'Versatile'};
const ranged={id:'fantasy-ranged',name:'Arma immaginaria',source,category:'guerra_distanza',firearm:true,loading:true,ammunition:true,damageDice:'1d6',damageType:'perforante',properties:'Ricarica'};
const cat={edition:'2014',classes:[{name:'Guerriero',source,progression:[{level:5,label:'Attacco Extra'}]}],weapons:[sword,ranged],feats:[{id:'p',name:'Maestria dei Veleni',source},{id:'g',name:'Pistolero',source}]};
const base={...sandboxCharacter('Guerriero',5),equipaggiamento:['Spada Lunga','Arma immaginaria']};
const actor={...base,talenti:['Maestria dei Veleni']};
const craft=()=>({...actor,...poisonerCraft(actor,{kitPresent:true,hourCompleted:true,gameGoldSpent:true})});
const coat=(w='sword')=>{const a=craft();return {...a,...poisonerCoat(a,cat,w)};};
const hit=(a,w,extra={})=>({...a,...recordClassAttack(a,classContext(a),cat,{weaponId:w,mode:w==='sword'?'melee':'ranged',roll:'normal',outcome:'hit',target:'other',nearbyEnemy:false,targetCreature:true,...extra})});
test('both feats are verified only in 2014, known by canonical names',()=>{
 expect(verifiedAdvanceFeats(base,cat,6).map(f=>f.id)).toEqual(expect.arrayContaining(['p','g']));
 expect(poisonerKnown(actor)).toBe(true);
 expect(gunnerKnown({...base,talenti:['Pistolero']})).toBe(true);
 expect(poisonerKnown({...actor,regolamento:'2024'})).toBe(false);
});
test('advancement adds only the verified proficiency and Gunner DEX increase',()=>{
 const a={...base,livello:5,des:14},b={livello:6,punti_ferita:'50',pf_attuali:'50'};
 const gunner=abilityAdvancePatch(a,b,{name:'Guerriero',level:6,catalog:cat,choice:{mode:'feat',feat:'g'}});
 expect(gunner.des).toBe('15');expect(gunner.competenze_armi).toContain('Armi da fuoco');
 const poisoner=abilityAdvancePatch(a,b,{name:'Guerriero',level:6,catalog:cat,choice:{mode:'feat',feat:'p'}});
 expect(poisoner.strumenti).toContain('Sostanze da Avvelenatore');expect(poisoner).not.toHaveProperty('des');
});
test('tabletop doses require completed hour and game material record, PB doses and no stacking',()=>{
 expect(()=>poisonerCraft(actor,{kitPresent:true,gameGoldSpent:true})).toThrow();
 const a=craft();expect(poisonerState(a)).toMatchObject({doses:3,spentGold:50});
 expect(a.turno_gioco.round).toBe(601);
 const b={...a,...poisonerCoat(a,cat,'sword')};
 expect(b.turno_gioco.bonus).toBe(true);
 expect(poisonerState(b)).toMatchObject({doses:2,coats:[{weaponId:'sword',remaining:10}]});
 expect(()=>poisonerCoat(b,cat,'sword')).toThrow();
 expect(poisonerState({...b,...elapsedActivityPatch(b,10)}).coats).toEqual([]);
 expect(poisonerState({...b,...restGame(b,'breve')}).doses).toBe(2);
});
test('actual hit consumes dose, ignores resistance but never immunity, critical does not double dice',()=>{
 const a=coat(),event={target:'Creatura fittizia',damageDealt:true,save:'failure',dice:[1,8],defense:'resistant',conditionImmune:false};
 const result=hit(a,'sword',{outcome:'critical',poisonerHit:event});
 expect(poisonerState(result).coats).toEqual([]);
 expect(attackLedger(result)[0].poisoner).toMatchObject({damage:9,poisoned:true,resistanceIgnored:true,expiresRound:a.turno_gioco.round+1});
 const immune=hit(a,'sword',{poisonerHit:{...event,defense:'immune',conditionImmune:true}});
 expect(attackLedger(immune)[0].poisoner).toMatchObject({damage:0,poisoned:false});
 expect(()=>hit(a,'sword')).toThrow();
 expect(poisonerState(hit(a,'sword',{outcome:'miss'})).coats).toHaveLength(1);
 expect(poisonerState(hit(a,'sword',{poisonerHit:{target:'Creatura',damageDealt:false}})).coats).toHaveLength(0);
});
test('Pistolero game proficiency and adjacency only; loading applies per Attack action group',()=>{
 const g={...base,talenti:['Pistolero']};
 expect(weaponProficient(base,ranged)).toBe(false);
 expect(weaponProficient(g,ranged)).toBe(true);
 expect(combatFeatAttackFacts(base,ranged,{mode:'ranged',adjacentThreat:true},'hit','normal').roll).toBe('disadvantage');
 expect(combatFeatAttackFacts(g,ranged,{mode:'ranged',adjacentThreat:true},'hit','normal').roll).toBe('normal');
 expect(combatFeatAttackFacts(g,ranged,{mode:'ranged',rangeBand:'long',adjacentThreat:true},'hit','normal').roll).toBe('disadvantage');
 const first=hit(base,'fantasy-ranged');expect(()=>hit(first,'fantasy-ranged')).toThrow(/Ricarica/);
 const second=hit(hit(g,'fantasy-ranged'),'fantasy-ranged');expect(attackLedger(second)).toHaveLength(2);
});
test('spell damage resistance ignored for poison only, no extra die floor',()=>{
 const card={name:'Synthetic poison spell',attributes:{livello:0,tipi_danno:['veleno'],danno_dadi_verificati:{count:1,sides:10,up:0,fixed:0,mode:'attack'}}};
 const opts={damageOutcome:'hit',damageRolls:{0:1,1:3}};
 expect(resolveSpellDamage(actor,card,0,{...opts,elementalTargetDefense:'resistant'})).toMatchObject({total:4,poisonResistance:true,resistanceIgnored:true});
 expect(resolveSpellDamage(actor,card,0,{...opts,elementalTargetDefense:'immune'}).total).toBe(0);
 expect(resolveSpellDamage(actor,card,0,{...opts,elementalTargetDefense:'vulnerable'}).total).toBe(8);
});

test('Pistolero ignores only proximity for verified game spell attacks, including distinct beams',()=>{
 const spell={id:'fixture-fire',name:'Dardo di Fuoco',type:'spell',source,attributes:{livello:0,tempo_lancio:'1 azione',durata:'Istantanea',gittata:'36 m',attacco_incantesimo:'ranged',tipi_danno:['fuoco'],danno_dadi_verificati:{count:1,sides:10,up:0,fixed:0,mode:'attack'}}};
 const spellCat={edition:'2014',baseSpells:[spell],baseSpellAccess:[{name:spell.name,spellLevel:0,classes:['wizard'],coreIndexed:true}]};
 const mage={...base,classe:'Mago',sottoclasse:'',int:16,talenti:['Pistolero'],incantesimi:[{nome:spell.name,classe_incantatrice:'wizard',livello_incantesimo:0,card_id:spell.id}]};
 const options={catalog:spellCat,spellAugment:{caster:'wizard',target:'Creatura fittizia',natural:15,ac:15,mode:'normal',adjacentThreat:true}};
 expect(spellAttackAugmentPlan(mage,spell,0,options)).toMatchObject({gunner:true,ranged:true});
 expect(spellAttackAugment(mage,spell,0,options).event).toMatchObject({natural:15,outcome:'hit',gunnerIgnoredProximity:true,roll:'normal'});
 expect(spellAttackAugment(mage,spell,0,{...options,spellAugment:{...options.spellAugment,mode:'disadvantage',second:2}}).event).toMatchObject({natural:2,outcome:'miss',roll:'disadvantage'});
 const cross={...mage,talenti:['Esperto di Balestre']};expect(spellAttackAugmentPlan(cross,spell,0,options)).toMatchObject({gunner:true,closeRangeFeat:'Esperto di Balestre'});expect(spellAttackAugment(cross,spell,0,options).event).toMatchObject({natural:15,outcome:'hit',gunnerIgnoredProximity:true,roll:'normal'});expect(spellAttackAugment(cross,spell,0,{...options,spellAugment:{...options.spellAugment,mode:'disadvantage',second:2}}).event.outcome).toBe('miss');
 const beam={...spell,id:'fixture-beam',name:'Deflagrazione Occulta',attributes:{...spell.attributes,tipi_danno:['forza'],danno_dadi_verificati:{count:1,sides:10,up:0,fixed:0,mode:'attack',per:'beam'}}};
 const beamCat={edition:'2014',baseSpells:[beam],baseSpellAccess:[{name:beam.name,spellLevel:0,classes:['warlock'],coreIndexed:true}]};
 const warlock={...mage,classe:'Warlock',car:16,incantesimi:[{nome:beam.name,classe_incantatrice:'warlock',livello_incantesimo:0,card_id:beam.id}]};
 const row={name:'Creatura',distance:3,first:15,ac:15,extra:0,mode:'normal',adjacentThreat:true,rolls:[5],hexRolls:[]};
 const opts={catalog:beamCat,eldritchBeams:[row,{...row,mode:'disadvantage',second:2,rolls:[]}]};
 expect(eldritchBeamPlan(warlock,beam,opts)).toMatchObject({gunner:true,count:2});
 expect(resolveEldritchBeams(warlock,beam,opts).results.map(r=>[r.outcome,r.gunnerIgnoredProximity])).toEqual([['hit',true],['miss',true]]);
});
