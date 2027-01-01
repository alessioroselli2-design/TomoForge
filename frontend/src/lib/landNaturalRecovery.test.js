import {classFeatures,applyClassFeature,featurePool,multiclassComposition} from './classFeatures';
import {restGame} from './characterPlay';
const base={for:12,des:14,cos:14,int:16,sag:16,car:10,punti_ferita:50,pf_attuali:45,regolamento:'2014'};
const mix=(d,w,sub='Circolo della Terra')=>({...base,...multiclassComposition([{classe:'Druido',livello:d,sottoclasse:sub},{classe:'Mago',livello:w,sottoclasse:w>=2?'Scuola di Divinazione':''}]),slot_incantesimi:[{livello:1,totale:4,usati:3,recupero:'lungo'},{livello:2,totale:3,usati:3,recupero:'lungo'},{livello:3,totale:3,usati:2,recupero:'lungo'}]});
const pool=(a,id)=>featurePool(a,classFeatures(a).find(f=>f.id===id)),m=(a,p)=>({...a,...p});
test('Land Druid Natural Recovery uses actual Druid level, separate Wizard pool, only after short rest, long recovery',()=>{
 let a=mix(4,4);expect(pool(a,'natural-recovery').available).toBe(1);expect(pool(a,'arcane').available).toBe(1);expect(()=>applyClassFeature(a,'natural-recovery',{recover:{1:1}})).toThrow(/riposo breve/);
 a=m(a,restGame(a,'breve'));expect(()=>applyClassFeature(a,'natural-recovery',{recover:{2:1}})).toThrow(/budget/);a=m(a,applyClassFeature(a,'natural-recovery',{recover:{1:1}}));expect(a.slot_incantesimi.map(r=>r.usati)).toEqual([3,2,2]);expect(pool(a,'natural-recovery').available).toBe(0);expect(pool(a,'arcane').available).toBe(1);
 a=m(a,applyClassFeature(a,'arcane',{recover:{0:2}}));expect(a.slot_incantesimi.map(r=>r.usati)).toEqual([1,2,2]);expect(pool(a,'arcane').available).toBe(0);expect(pool(m(a,restGame(a,'breve')),'natural-recovery').available).toBe(0);expect(pool(m(a,restGame(a,'lungo')),'natural-recovery').available).toBe(1);
 const low=m(mix(2,18),restGame(mix(2,18),'breve'));expect(()=>applyClassFeature(low,'natural-recovery',{recover:{1:1}})).toThrow(/budget/);expect(classFeatures(mix(4,4,'Circolo delle Stelle')).some(f=>f.id==='natural-recovery')).toBe(false);
});

test('Land Druid has one natural recovery control and one shared resource at every eligible class level',()=>{
 for(let l=2;l<=20;l++){
  const a={classe:'Druido',sottoclasse:'Circolo della Terra',livello:l,regolamento:'2014',sag:18};
  const rows=classFeatures(a).filter(f=>f.id==='natural-recovery');
  expect(rows).toHaveLength(1);expect(rows[0]).toMatchObject({classId:'druid',mode:'arcane',total:1});
 }
});
