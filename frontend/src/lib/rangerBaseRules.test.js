import {prepareRangerCamouflage,rangerCamouflageState,rangerCamouflageEligible,rangerVanishEligible,feralSenses,feralLocate,leaveRangerTrail,unseenTargetDisadvantage} from './rangerBaseRules';
import {resolveCheck,passiveSkillCheck} from './checkRules';
import {consumeTurnAction,advanceTurn,resetTurnAfterRest} from './turnActions';
import {setRangerOption} from './optionalRanger';
import {multiclassComposition} from './classFeatures';
import {combatFeatAttackFacts} from './combatFeats';
const base={classe:'Ranger',livello:18,regolamento:'2014',for:12,des:16,cos:14,int:12,sag:16,car:10,punti_ferita:120,pf_attuali:120,competenze:['Furtività']};
const hide={kind:'skill',skill:'Furtività',roll:7};
test('camouflage and Vanish use Ranger class level, not total multiclass level',()=>{
 const a={...base,...multiclassComposition([{classe:'Ranger',livello:9},{classe:'Guerriero',livello:9}])};expect(rangerCamouflageEligible(a)).toBe(false);expect(rangerVanishEligible(a)).toBe(false);expect(feralSenses(a)).toBe(false);
});
test('camouflage takes a minute with actual materials, requires a valid surface, and +10 lasts until action or movement',()=>{
 expect(()=>prepareRangerCamouflage(base,{materials:false,minuteElapsed:true})).toThrow();
 let a={...base,...prepareRangerCamouflage(base,{materials:true,minuteElapsed:true})};expect(a.turno_gioco.round).toBe(11);expect(rangerCamouflageState(a).stage).toBe('ready');
 expect(()=>resolveCheck(a,{...hide,rangerHide:{mode:'surface',surface:false}})).toThrow();
 const check=resolveCheck(a,{...hide,rangerHide:{mode:'surface',surface:true}});expect(check.total).toBe(26);a={...a,...check.patch};expect(a.turno_gioco.action).toBe(true);expect(passiveSkillCheck(a,'Furtività').total).toBe(29);expect(resolveCheck(a,hide).total).toBe(26);
 expect(resolveCheck(a,{kind:'skill',skill:'Percezione',roll:10}).parts.some(x=>x.value===10)).toBe(false);
 a={...a,...advanceTurn(a)};expect(rangerCamouflageState(a).stage).toBe('hidden');
 for(const k of ['action','bonus','reaction'])expect(rangerCamouflageState({...a,...consumeTurnAction(a,k)}).stage).toBe('none');
 expect(rangerCamouflageState({...a,...resetTurnAfterRest(a)}).stage).toBe('none');expect(rangerCamouflageState({...a,...setRangerOption(a,'veil',true)}).stage).toBe('none');
});
test('Vanish consumes a bonus action, cannot repeat in same turn, is independent of Nature Veil',()=>{
 let a={...base,...setRangerOption(base,'veil',true)};
 const c=resolveCheck(a,{...hide,rangerHide:{mode:'vanish'}});expect(c.total).toBe(16);a={...a,...c.patch};expect(a.turno_gioco.bonus).toBe(true);expect(()=>resolveCheck(a,{...hide,rangerHide:{mode:'vanish'}})).toThrow();expect(()=>resolveCheck(base,{kind:'skill',skill:'Percezione',roll:10,rangerHide:{mode:'vanish'}})).toThrow();expect(leaveRangerTrail(a,true)).toEqual({ranger_lascia_tracce_gioco:true});expect(()=>leaveRangerTrail({...base,livello:13},true)).toThrow();
});
test('Feral Senses: invisible not hidden within 9 m, no removal of independent disadvantages',()=>{
 expect(feralLocate(base,{distance:9,invisible:true,hidden:false})).toBe(true);expect(feralLocate(base,{distance:9.1,invisible:true,hidden:false})).toBe(false);expect(feralLocate(base,{distance:1,invisible:true,hidden:true})).toBe(false);expect(feralLocate(base,{distance:1,invisible:false,hidden:false})).toBe(false);
 expect(unseenTargetDisadvantage(base,{unseenTarget:true,targetCreature:true})).toBe(false);expect(unseenTargetDisadvantage(base,{unseenTarget:true,targetCreature:false})).toBe(true);expect(unseenTargetDisadvantage({...base,livello:17},{unseenTarget:true})).toBe(true);
 expect(combatFeatAttackFacts(base,null,{mode:'melee',unseenTarget:true,targetCreature:true},'hit','normal').roll).toBe('normal');expect(combatFeatAttackFacts(base,null,{mode:'melee',unseenTarget:true,targetCreature:true},'hit','disadvantage').roll).toBe('disadvantage');expect(combatFeatAttackFacts({...base,livello:17},null,{mode:'melee',unseenTarget:true},'hit','advantage').roll).toBe('normal');
});
test('actual named hide attempt records success or failure, no duplicate bonus, no guessed target facts',()=>{
 const input={mode:'vanish',target:'Guardia',perception:20,hideAllowed:true};
 const miss=resolveCheck(base,{...hide,rangerHide:input});expect(miss.patch.ranger_nascondersi_gioco.last).toMatchObject({target:'Guardia',total:16,perception:20,success:false});const a={...base,...miss.patch};
 expect(()=>resolveCheck(a,{...hide,rangerHide:input})).toThrow();
 expect(()=>resolveCheck(base,{...hide,rangerHide:{...input,hideAllowed:false}})).toThrow();
 const p=resolveCheck(base,{...hide,roll:12,rangerHide:{...input,perception:20}});
 expect(p.patch.ranger_nascondersi_gioco.last).toMatchObject({success:true,total:21});expect(p.patch.turno_gioco.bonus).toBe(true);
});
test('Vanish tracking and Feral Senses do not invent detection or consume an action',()=>{
 const {rangerTrailEvent,rangerTrailLast,feralLocationEvent,feralLocationLast}=require('./rangerBaseRules');
 const a={...base,...rangerTrailEvent(base,{tracker:'Cacciatore',kind:'nonmagical'})};expect(rangerTrailLast(a).blocked).toBe(true);
 expect(rangerTrailEvent(a,{tracker:'Mago',kind:'magical'}).ranger_tracce_gioco.last.blocked).toBe(false);
 expect(rangerTrailEvent({...a,...leaveRangerTrail(a,true)},{tracker:'Cacciatore',kind:'nonmagical'}).ranger_tracce_gioco.last.blocked).toBe(false);
 const input={target:'Creatura invisibile',position:'Accanto alla porta',distance:9,invisible:true,hidden:false},p=feralLocationEvent(base,input);
 expect(feralLocationLast({...base,...p})).toMatchObject({located:true,position:'Accanto alla porta'});expect(p).not.toHaveProperty('turno_gioco');
 expect(()=>feralLocationEvent(base,{...input,distance:9.1})).toThrow();
 expect(feralLocationEvent(base,{...input,distance:9.1,position:''}).ranger_sensi_ferini_gioco.last.located).toBe(false);
 expect(feralLocationEvent(base,{...input,hidden:true,position:''}).ranger_sensi_ferini_gioco.last.located).toBe(false);
 expect(feralLocationEvent({...base,effetti_attivi:[{id:'d',kind:'condition',name:'Assordato',concentration:false,mode:'manual',remaining_rounds:null,note:'',duration_label:''}]},{...input,position:''}).ranger_sensi_ferini_gioco.last.located).toBe(false);
});
