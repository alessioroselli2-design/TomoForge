import {toggleDeftExplorer,learnCanny,deftSpeed,deftLanguages,rangerTireless,restDeftExplorer} from './deftExplorer';
import {multiclassComposition,classFeatures,featurePool} from './classFeatures';
import {chooseRangerTerrain,rangerTerrainExpertise,rangerAwarenessRange,rangerExplorationEntries} from './rangerExploration';
import {resolveCheck,passiveSkillCheck} from './checkRules';
import {scoutEffectiveSpeed,scoutMovementModes} from './scoutRogue';
import {terrainMovementCost} from './movementRules';
import {trainingGroups} from './proficiencyRules';
import {restGame} from './characterPlay';
import {turnState} from './turnActions';
const base={...multiclassComposition([{classe:'Ranger',livello:10},{classe:'Guerriero',livello:3}]),for:12,des:16,cos:14,int:12,sag:16,car:10,velocita:'9 m',competenze:['Sopravvivenza'],linguaggi:['Comune'],pf_attuali:50,punti_ferita:50,indebolimento:'2',regolamento:'2014'};
const m=(a,p)=>({...a,...p});
test('Esploratore Esperto replaces terrain bonus without destroying choices; Astuto doubles once and grants two new languages',()=>{
 let a=m({...base,indebolimento:'0'},chooseRangerTerrain(base,'forest'));expect(rangerTerrainExpertise(a,{kind:'skill',key:'sag',rangerTerrain:'forest'})).toBe(true);
 a=m(a,toggleDeftExplorer(a,true));expect(rangerAwarenessRange(a,'forest')).toBe(1);expect(rangerTerrainExpertise(a,{kind:'skill',key:'sag',rangerTerrain:'forest'})).toBe(false);
 expect(()=>learnCanny(a,{skill:'Sopravvivenza',language1:'Comune',language2:'Elfico'})).toThrow();
 a=m(a,learnCanny(a,{skill:'Sopravvivenza',language1:'Nanico',language2:'Elfico'}));
 expect(resolveCheck(a,{kind:'skill',skill:'Sopravvivenza',roll:10}).total).toBe(23);expect(passiveSkillCheck(a,'Sopravvivenza').total).toBe(23);
 expect(deftLanguages(a)).toEqual(['Nanico','Elfico']);expect(trainingGroups(a).find(r=>r.label==='Linguaggi').values).toEqual(['Comune','Nanico','Elfico']);
 expect(rangerExplorationEntries(a).join(' ')).toContain('Astuto: Sopravvivenza');
 a=m(a,toggleDeftExplorer(a,false));expect(deftLanguages(a)).toEqual([]);expect(rangerAwarenessRange(a,'forest')).toBe(6);expect(resolveCheck(a,{kind:'skill',skill:'Sopravvivenza',roll:10}).total).toBe(18);
});
test('Girovago uses class level, not total, and swimming/climbing speed is the effective walk',()=>{
 const a=m({...base,indebolimento:'0'},toggleDeftExplorer(base,true));expect(deftSpeed(a)).toBe(1.5);expect(scoutEffectiveSpeed(a)).toBe(10.5);expect(scoutMovementModes(a)).toEqual({climb:10.5,swim:10.5});
 const tired={...a,indebolimento:'2'};expect(scoutEffectiveSpeed(tired)).toBe(5.25);expect(scoutMovementModes(tired)).toEqual({climb:5.25,swim:5.25});
 expect(terrainMovementCost(a,{terrain:'normal',distance:3,climbing:true}).cost).toBe(3);
 const low={...a,...multiclassComposition([{classe:'Ranger',livello:5},{classe:'Guerriero',livello:8}])};expect(deftSpeed(low)).toBe(0);
});
test('Instancabile spends an action and total-character PB pool, preserves existing temp only if chosen, and ordinary exhaustion falls on short rest',()=>{
 let a=m(base,toggleDeftExplorer(base,true));const f=classFeatures(a).find(r=>r.id==='ranger-tireless');expect(featurePool(a,f).total).toBe(5);
 expect(()=>rangerTireless({...a,pf_temporanei:'12'},{die:5})).toThrow();
 a=m(a,rangerTireless(a,{die:5}));expect(a.pf_temporanei).toBe('8');expect(turnState(a).action).toBe(true);expect(featurePool(a,f).available).toBe(4);
 expect(()=>rangerTireless(a,{die:4,keepExisting:true})).toThrow();
 a=m(a,restGame(a,'breve'));expect(a.indebolimento).toBe('1');expect(featurePool(a,f).available).toBe(4);
 a=m(a,rangerTireless(a,{die:1,keepExisting:true}));expect(a.pf_temporanei).toBe('8');expect(featurePool(a,f).available).toBe(3);
 a=m(a,restGame(a,'lungo'));expect(featurePool(a,f).available).toBe(5);
 const fatigue={...a,indebolimento:'1',cronurgia_gioco:{version:1,shiftUsed:0,stasisUsed:0,stasis:[],fatigue:1,beadUsed:false,bead:null}};expect(restDeftExplorer(fatigue,'breve')).toEqual({});
});

test("Instancabile reads actual equipped Wisdom without inflating the base sheet or trusting a loading item",()=>{
 const a=m(base,toggleDeftExplorer(base,true)),dynamic={status:"ready",scores:{sag:22}};
 const p=rangerTireless(a,{die:5},[],dynamic);
 expect(p.pf_temporanei).toBe("11");expect(p.ranger_esploratore_esperto_gioco.lastTireless.amount).toBe(11);expect(p.sag).toBeUndefined();expect(a.sag).toBe(16);
 expect(rangerTireless(a,{die:5},[],{status:"loading",scores:{sag:22}}).pf_temporanei).toBe("8");
 expect(()=>rangerTireless(a,{die:5},[],{enabled:true,hasActive:true,status:"loading",scores:{sag:22}})).toThrow(/attendi/);
});
