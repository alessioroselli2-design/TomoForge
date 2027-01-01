import {recordWalkingMovement,walkingStatus,walkingJumpPlan} from './walkingLedger';
import {applyClassFeature,multiclassComposition} from './classFeatures';
import {recordDashAction,turnState,advanceTurn} from './turnActions';
import {steadyAimToggle,activateSteadyAim} from './steadyAim';
import {prepareRangerCamouflage,rangerCamouflageState} from './rangerBaseRules';
import {resolveCheck} from './checkRules';
const base={...multiclassComposition([{classe:'Ladro',livello:3},{classe:'Guerriero',livello:3}]),regolamento:'2014',for:12,des:16,cos:14,int:12,sag:12,car:10,punti_ferita:40,pf_attuali:35,velocita:'9 m'};
const walk=(a,distance,terrain='normal',otherSpent=0)=>({...a,...recordWalkingMovement(a,{distance,terrain,otherSpent})});
test('records actual walking cost, multiple Dash budgets and resets next turn; no extra action for movement',()=>{
 let a=walk(base,3,'nonmagical');expect(walkingStatus(a)).toMatchObject({distance:3,cost:6,budget:9,remaining:3,segments:1});
 expect(turnState(a)).toMatchObject({action:false,bonus:false,reaction:false});expect(()=>walk(a,4)).toThrow();
 a={...a,...applyClassFeature(a,'cunning',{choice:'Scatto'})};expect(walkingStatus(a)).toMatchObject({budget:18,remaining:12});
 a={...a,...recordDashAction(a)};expect(walkingStatus(a)).toMatchObject({budget:27,remaining:21});
 a=walk(a,11,'normal',2);expect(walkingStatus(a)).toMatchObject({distance:14,cost:19,remaining:8,segments:2});a={...a,...advanceTurn(a)};expect(walkingStatus(a)).toMatchObject({distance:0,cost:0,budget:9,remaining:9});
});
test('recorded movement actually blocks Mira Ferma even if zero entered; after aim, actual walk prevented',()=>{
 let a={...base,...steadyAimToggle(base,true)};expect(()=>activateSteadyAim(walk(a,1),0)).toThrow();a={...a,...activateSteadyAim(a,0)};expect(()=>walk(a,1)).toThrow();
});
test('actual walking breaks Ranger camouflage rather than leaving stale automatic Stealth bonus',()=>{
 let a={...base,livello:10,classe:'Esploratore',livelli_classi:undefined,competenze:['Furtività']};a={...a,...prepareRangerCamouflage(a,{materials:true,minuteElapsed:true})};a={...a,...resolveCheck(a,{kind:'skill',skill:'Furtività',roll:7,rangerHide:{mode:'surface',surface:true}}).patch};expect(rangerCamouflageState(a).stage).toBe('hidden');a=walk(a,1);expect(rangerCamouflageState(a).stage).toBe('none');
});
test('a prone creature crawling through difficult terrain pays three metres per metre',()=>{
 const a={...base,effetti_attivi:[{id:'p',kind:'condition',name:'Prono',concentration:false,mode:'manual',remaining_rounds:null,note:'',duration_label:''}]};
 const b=walk(a,2,'nonmagical');expect(walkingStatus(b)).toMatchObject({prone:true,distance:2,cost:6,remaining:3});
});


test('jump uses actual shared walking and Dash budget automatically, and a declared remainder cannot increase it',()=>{
 const input={kind:'long',runUp:3,remaining:''};
 expect(()=>walkingJumpPlan(base,input)).toThrow(/rincorsa/);
 expect(walkingJumpPlan(base,{...input,remaining:100}).available).toBe(6);
 let a=walk({...base,for:18},3);expect(walkingJumpPlan(a,input)).toMatchObject({available:6,maximum:5.4,ledgerRemaining:6,declared:false});
 expect(walkingJumpPlan(a,{...input,remaining:100}).available).toBe(6);expect(walkingJumpPlan(a,{...input,remaining:2}).maximum).toBe(2);
 a={...a,...recordDashAction(a)};expect(walkingJumpPlan(a,input)).toMatchObject({available:15,maximum:5.4});
 const unknown={...base,velocita:''};expect(()=>walkingJumpPlan(unknown,input)).toThrow();expect(walkingJumpPlan(unknown,{...input,remaining:3}).maximum).toBe(3);
 const prone={...a,effetti_attivi:[{id:'p',kind:'condition',name:'Prono',concentration:false,mode:'manual',remaining_rounds:null,note:'',duration_label:''}]};expect(()=>walkingJumpPlan(prone,{...input,remaining:20})).toThrow(/Rialzati/);
});
