import {applyClassFeature,multiclassComposition} from './classFeatures';
import {turnState,turnDashBudget,turnDisengaged,recordDashAction,recordDisengageAction} from './turnActions';
import {resolveCheck} from './checkRules';
import {cunningHidePending,cunningLast,cunningAvailable} from './rogueCunning';
import {nextRound} from './characterLivingCards';
const base={...multiclassComposition([{classe:'Ladro',livello:2},{classe:'Guerriero',livello:3}]),regolamento:'2014',for:14,des:16,cos:14,int:12,sag:12,car:10,punti_ferita:40,pf_attuali:35,competenze:['Furtività'],velocita:'9 m'};
const input={target:'Guardia',perception:15,hideAllowed:true};
test('Cunning Dash adds speed; a separate action Dash adds again; Disengage costs one bonus and expires',()=>{
 let a={...base,...applyClassFeature(base,'cunning',{choice:'Scatto'})};expect(turnState(a)).toMatchObject({bonus:true,bonusDash:true,cunning:{kind:'dash',pending:false}});expect(turnDashBudget(a,9)).toEqual({count:1,budget:18});
 a={...a,...recordDashAction(a)};expect(turnDashBudget(a,9)).toEqual({count:2,budget:27});expect(()=>applyClassFeature(a,'cunning',{choice:'Disimpegno'})).toThrow();
 const d={...base,...applyClassFeature(base,'cunning',{choice:'Disimpegno'})};expect(turnDisengaged(d)).toBe(true);expect(turnState(d).action).toBe(false);expect(turnDisengaged({...d,...nextRound(d)})).toBe(false);expect(turnDisengaged({...base,...recordDisengageAction(base)})).toBe(true);
 expect(cunningAvailable({...base,...multiclassComposition([{classe:'Ladro',livello:1},{classe:'Guerriero',livello:4}])})).toBe(false);
});
test('actual Stealth resolution can use the pending Cunning Hide or consume the bonus directly, never twice',()=>{
 const a={...base,...applyClassFeature(base,'cunning',{choice:'Nascondersi'})};expect(cunningHidePending(a)).toBe(true);expect(turnState(a).bonus).toBe(true);
 const q=resolveCheck(a,{kind:'skill',skill:'Furtività',roll:12,cunningHide:input});const b={...a,...q.patch};expect(cunningLast(b)).toMatchObject({target:'Guardia',total:18,success:true});expect(turnState(b)).toMatchObject({bonus:true,action:false,cunning:{kind:'hide',pending:false}});expect(()=>resolveCheck(b,{kind:'skill',skill:'Furtività',roll:10,cunningHide:input})).toThrow();
 const r=resolveCheck(base,{kind:'skill',skill:'Furtività',roll:5,cunningHide:input});expect(cunningLast({...base,...r.patch}).success).toBe(false);expect(r.patch.turno_gioco.bonus).toBe(true);
 expect(()=>resolveCheck(base,{kind:'skill',skill:'Furtività',roll:10,cunningHide:{...input,hideAllowed:false}})).toThrow();expect(()=>resolveCheck(base,{kind:'ability',ability:'des',roll:10,cunningHide:input})).toThrow();
});
