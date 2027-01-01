import {classFeatures,featurePool,applyClassFeature,classState,multiclassComposition} from './classFeatures';
import {classDefenseTraits} from './classExtensions';
import {gameClassContexts} from './classFeatures';
import {passiveClassRules} from './advancedClassRules';
import {addCondition,nextRound,elapsedActivityPatch} from './characterLivingCards';
import {restGame} from './characterPlay';
const base={for:16,des:14,cos:14,int:12,sag:12,car:16,punti_ferita:50,pf_attuali:50,regolamento:'2014'};
const mix=(...c)=>({...base,...multiclassComposition(c.map(([classe,livello,sottoclasse=''])=>({classe,livello,sottoclasse})))}),m=(a,p)=>({...a,...p}),pool=a=>featurePool(a,classFeatures(a).find(f=>f.id==='divine-sense'));
test('Divine Sense has its actual CHA pool, action, two turns and long rest recovery; independent of multiclass level',()=>{
 let a=mix(['Paladino',3,'Giuramento di Dedizione'],['Guerriero',8,'Campione']);expect(pool(a)).toMatchObject({total:4,available:4});expect(pool({...a,car:10}).total).toBe(1);expect(pool({...a,car:8}).total).toBe(0);
 a=m(a,applyClassFeature(a,'divine-sense'));expect(a.turno_gioco.action).toBe(true);expect(pool(a).available).toBe(3);expect(classState(a).active['divine-sense'].rounds).toBe(2);expect(()=>applyClassFeature(a,'divine-sense')).toThrow();
 a=m(a,nextRound(a));expect(classState(a).active['divine-sense'].rounds).toBe(1);a=m(a,nextRound(a));expect(classState(a).active['divine-sense']).toBeUndefined();expect(pool(m(a,restGame(a,'breve'))).available).toBe(3);expect(pool(m(a,restGame(a,'lungo'))).available).toBe(4);
 const later=m(a,applyClassFeature(a,'divine-sense'));expect(classState(m(later,elapsedActivityPatch(later,2))).active['divine-sense']).toBeUndefined();
});
test('only actual Paladin level 3 grants disease immunity, not poison immunity or total level',()=>{
 const at2=mix(['Paladino',2],['Guerriero',8,'Campione']),at3=mix(['Paladino',3,'Giuramento di Dedizione'],['Guerriero',8,'Campione']);const options={name:'Malattia',mode:'manual',id:'disease-fixture'};
 expect(classDefenseTraits(gameClassContexts(at2),at2).conditions).not.toContain('malattia');expect(addCondition(at2,options).effetti_attivi[0].name).toBe('Malattia');
 expect(classDefenseTraits(gameClassContexts(at3),at3).conditions).toContain('malattia');expect(()=>addCondition(at3,options)).toThrow(/immune/);expect(()=>addCondition(at3,{...options,name:'Malattia: febbre'})).toThrow(/immune/);expect(()=>addCondition(at3,{...options,name:'Avvelenato'})).not.toThrow();expect(passiveClassRules(at3).some(r=>r.name==='Salute Divina')).toBe(true);
});
