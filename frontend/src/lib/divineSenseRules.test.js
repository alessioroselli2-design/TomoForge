import {divineSenseActive,divineSenseDetect,divineSenseLast} from './divineSenseRules';
import {applyClassFeature,multiclassComposition,classFeatures,featurePool} from './classFeatures';
import {nextRound} from './characterLivingCards';
import {turnState} from './turnActions';
const base={...multiclassComposition([{classe:'Paladino',livello:1},{classe:'Guerriero',livello:3}]),regolamento:'2014',for:14,des:14,cos:14,car:16,punti_ferita:30,pf_attuali:30};
const active={...base,...applyClassFeature(base,'divine-sense')};
const input={kind:'undead',meters:18,totalCover:false,position:'Dietro il bancone'};
test('requires activated actual Paladin feature and respects radius, cover, type, anonymity and two turns',()=>{
 expect(()=>divineSenseDetect(base,input)).toThrow();expect(divineSenseActive(active)).toBe(true);expect(turnState(active).action).toBe(true);
 const p=divineSenseDetect(active,input),n={...active,...p};expect(divineSenseLast(n)).toEqual({detected:true,kind:'undead',position:'Dietro il bancone',round:1});expect(turnState(n)).toEqual(turnState(active));expect(featurePool(n,classFeatures(n).find(f=>f.id==='divine-sense')).used).toBe(1);
 for(const data of [{meters:18.1},{totalCover:true},{kind:'other'}])expect(divineSenseDetect(active,{...input,...data}).percezione_divina_gioco.last).toMatchObject({detected:false,kind:null,position:null});
 const next={...n,...nextRound(n)};expect(divineSenseActive(next)).toBe(true);expect(divineSenseActive({...next,...nextRound(next)})).toBe(false);
});
test('consecrated or desecrated place/object reveals presence only, never identity or precise location',()=>{
 expect(divineSenseDetect(active,{kind:'consecrated',meters:18,totalCover:true,position:'Non mostrare'}).percezione_divina_gioco.last).toMatchObject({detected:true,kind:'consecrated',position:null});
 expect(divineSenseDetect(active,{kind:'desecrated',meters:19,totalCover:false}).percezione_divina_gioco.last.detected).toBe(false);expect(()=>divineSenseDetect(active,{...input,position:''})).toThrow();
});
