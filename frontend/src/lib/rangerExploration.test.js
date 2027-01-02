import {resolveDamageEvent,canResolveDamage} from "./advancedClassRules";
import {landStride} from "./landDruid";
import {multiclassComposition,applyClassFeature} from './classFeatures';
import {rangerExploration,chooseRangerEnemy,chooseRangerTerrain,rangerTravelBenefits} from './rangerExploration';
import {resolveCheck,passiveSkillCheck} from './checkRules';
const base={for:12,des:16,cos:14,int:14,sag:16,car:10,competenze:['Sopravvivenza','Natura'],pf_attuali:18,linguaggi:['Comune']};
const multi=(ranger,other)=>({...base,...multiclassComposition([{classe:'Ladro',livello:other},{classe:'Ranger',livello:ranger}])});
const merge=(a,p)=>({...a,...p});
test('favored enemy and terrain choices are unlocked by Ranger class levels, not total levels',()=>{
 let a=multi(1,12);expect(rangerExploration(a)).toMatchObject({enemyLimit:1,terrainLimit:1});
 a=merge(a,chooseRangerEnemy(a,{type:'undead',language:'Infernale'}));
 expect(a.linguaggi).toEqual(['Comune','Infernale']);
 a=merge(a,chooseRangerTerrain(a,'forest'));
 expect(()=>chooseRangerEnemy(a,{type:'dragon'})).toThrow(/disponibile/);
 expect(()=>chooseRangerTerrain(a,'mountain')).toThrow(/disponibile/);
 expect(rangerExploration(multi(6,1))).toMatchObject({enemyLimit:2,terrainLimit:2});
 expect(rangerExploration(multi(10,1))).toMatchObject({enemyLimit:2,terrainLimit:3});
 expect(rangerExploration(multi(14,1))).toMatchObject({enemyLimit:3,terrainLimit:3});
});
test('humanoid choices require two distinct races, do not allow duplicates at later levels',()=>{
 let a=multi(6,1);
 expect(()=>chooseRangerEnemy(a,{type:'humanoid',race1:'Orco',race2:'Orco'})).toThrow(/distinte/);
 a=merge(a,chooseRangerEnemy(a,{type:'humanoid',race1:'Orco',race2:'Gnoll',language:'Comune'}));
 expect(a.linguaggi).toEqual(['Comune']);
 expect(()=>chooseRangerEnemy(a,{type:'humanoid',race1:'orco',race2:'Goblin'})).toThrow(/già prescelto/);
 expect(()=>chooseRangerTerrain({...a,ranger_esplorazione_gioco:{enemies:'invalid',terrains:[]}},'forest')).toThrow(/disponibile/);
});
test('Ranger favored enemy advantage and natural explorer expertise apply only to the actual subject',()=>{
 let a=multi(3,2);
 a=merge(a,chooseRangerEnemy(a,{type:'undead'}));a=merge(a,chooseRangerTerrain(a,'forest'));
 const input={kind:'skill',skill:'Sopravvivenza',roll:3,second:12,rangerPurpose:'track',rangerEnemyType:'undead',rangerTerrain:'forest'};
 const p=resolveCheck(a,input);
 expect(p.total).toBe(21);expect(p.rollRule.advantage).toContain('Nemico Prescelto');expect(p.parts).toContainEqual({label:'Esploratore Nato',value:6});
 const ordinary=resolveCheck(a,{...input,rangerEnemyType:'dragon',rangerTerrain:'desert'});
 expect(ordinary.total).toBe(9);expect(ordinary.rollRule.mode).toBe('normal');
 const recall=resolveCheck(a,{kind:'skill',skill:'Natura',roll:3,second:12,rangerPurpose:'recall',rangerEnemyType:'undead',rangerTerrain:'forest'});
 expect(recall.total).toBe(20);
 const proficient={...a,maestria_abilita:['Sopravvivenza']};
 expect(resolveCheck(proficient,input).parts.filter(r=>['Maestria','Esploratore Nato','Competenza'].includes(r.label))).toEqual([{label:'Maestria',value:6}]);
 expect(passiveSkillCheck(a,'Sopravvivenza',{rangerTerrain:'forest'}).total).toBe(19);
 expect(resolveCheck(a,{kind:'save',ability:'sag',roll:3,rangerTerrain:'forest',rangerPurpose:'recall',rangerEnemyType:'undead'}).total).toBe(6);
});


test('Primeval Awareness uses a real ordinary spell slot and six miles only in chosen terrain',()=>{
 let a=multi(3,2);a=merge(a,chooseRangerTerrain(a,'forest'));a.slot_incantesimi=[{livello:1,totale:2,usati:0,recupero:'lungo'},{livello:2,totale:1,usati:0,recupero:'breve'}];
 const p=applyClassFeature(a,'awareness',{slot:0,terrain:'forest'});
 expect(p.slot_incantesimi[0].usati).toBe(1);expect(p.slot_incantesimi[1].usati).toBe(0);
 expect(p.privilegi_classe_gioco.active.awareness).toMatchObject({name:'Consapevolezza Primordiale · 6 miglia',rounds:10});
 expect(applyClassFeature(a,'awareness',{slot:0,terrain:'desert'}).privilegi_classe_gioco.active.awareness.name).toContain('1 miglio');
 expect(()=>applyClassFeature(a,'awareness',{slot:1,terrain:'forest'})).toThrow(/slot/);
});


test("Andatura grants advantage only for a saving throw against magical movement-impeding plants after Ranger 8",()=>{
 const a=multi(8,2),lower=multi(2,8);
 expect(resolveCheck(a,{kind:"save",ability:"for",roll:3,second:16,magicalPlants:true}).rollRule.advantage).toContain("Andatura sul Territorio");
 expect(resolveCheck(lower,{kind:"save",ability:"for",roll:3,magicalPlants:true}).rollRule.mode).toBe("normal");
 expect(resolveCheck(a,{kind:"ability",ability:"for",roll:3,magicalPlants:true}).rollRule.mode).toBe("normal");
});

 test('Ranger 8 shares the actual thorn traversal immunity with Land Druid, not other hits or lower Ranger levels',()=>{
 const a={...multi(8,2),punti_ferita:50,pf_attuali:18},lower={...multi(7,3),punti_ferita:50,pf_attuali:18};expect(landStride(a)).toBe(true);expect(landStride(lower)).toBe(false);expect(canResolveDamage(a)).toBe(true);
 expect(resolveDamageEvent(a,{kind:'other',type:'Perforante',amount:5,mundanePlantMovement:true}).damage).toBe(0);expect(resolveDamageEvent(a,{kind:'other',type:'Perforante',amount:5}).damage).toBe(5);expect(()=>resolveDamageEvent(lower,{kind:'other',type:'Perforante',amount:5,mundanePlantMovement:true})).toThrow(/piante/);
});

test("Natural Explorer travel uses chosen terrain, actual sixty minutes and facts; applies forage and solo benefits without inventing a world result",()=>{
 let a=merge(multi(3,2),chooseRangerTerrain(multi(3,2),"forest"));
 const facts={terrain:"forest",minutes:60,solo:true,activity:"forage",normalFood:3};
 expect(rangerTravelBenefits(a,facts)).toMatchObject({eligible:true,ignoreDifficult:true,protectedFromNonmagicalLoss:true,alertWhileOccupied:true,normalPaceStealth:true,forageMultiplier:2,food:6,trackingFacts:[]});
 expect(rangerTravelBenefits(a,{...facts,minutes:59})).toMatchObject({eligible:false,food:3,ignoreDifficult:false});
 expect(rangerTravelBenefits(a,{...facts,terrain:"desert"})).toMatchObject({eligible:false,food:3});
 expect(rangerTravelBenefits(a,{terrain:"forest",minutes:120,solo:false,activity:"tracking"})).toMatchObject({eligible:true,normalPaceStealth:false,food:null,trackingFacts:["numero esatto","taglie","tempo trascorso dal passaggio"]});
 const {toggleDeftExplorer}=require("./deftExplorer");
 expect(rangerTravelBenefits({...a,...toggleDeftExplorer(a,true)},facts)).toMatchObject({eligible:false,food:3});
 expect(()=>rangerTravelBenefits(a,{...facts,normalFood:"NaN"})).toThrow();
 expect(()=>rangerTravelBenefits(a,{...facts,minutes:""})).toThrow();
});
