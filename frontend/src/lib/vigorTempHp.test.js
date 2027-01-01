import {activateSpell,elapsedActivityPatch,nextRound,endEffect} from './characterLivingCards';
import {changeVitals,restGame} from './characterPlay';
import {classSlots,multiclassComposition} from './classFeatures';
import {activateTwilightSanctuary,twilightGrant} from './twilightCleric';
import {recordInspiringSpeech} from './inspiringLeader';
import {vigorTempOwner,VIGOR_TEMP_KEY,reconcileVigorTempPatch} from './vigorTempHp';
const spell={id:'false-life',type:'spell',name:'Vita Falsata',attributes:{livello:1,tempo_lancio:'1 azione',durata:'1 ora',concentrazione:'No'}};
const hero=(extra={})=>{const a={classe:'Warlock',livello:5,regolamento:'2014',for:14,des:16,cos:14,int:12,sag:16,car:16,punti_ferita:40,pf_attuali:40,dadi_vita:'5d8',suppliche_conosciute:['vigor'],...extra};return {...a,slot_incantesimi:classSlots(a)};};
const cast=(a,id,roll=4,choice='auto')=>({...a,...activateSpell(a,spell,{id,invocation:true,invocationTempRoll:roll,invocationTempChoice:choice})});
const step=(a,p)=>({...a,...p});
test('Vigor is a one-hour source of temporary HP; damage uses it and clock expiry clears only remaining HP',()=>{
 let a=cast(hero(),'vigor');expect(a.pf_temporanei).toBe('8');expect(vigorTempOwner(a)).toBe('vigor');expect(a.effetti_attivi[0].remaining_rounds).toBe(600);
 a=step(a,changeVitals(a,'damage',3));expect(a.pf_temporanei).toBe('5');expect(a.pf_attuali).toBe('40');expect(vigorTempOwner(a)).toBe('vigor');
 a=step(a,elapsedActivityPatch(a,599));expect(a.pf_temporanei).toBe('5');expect(a.effetti_attivi[0].remaining_rounds).toBe(1);
 a=step(a,nextRound(a));expect(a.pf_temporanei).toBe('0');expect(a.pf_attuali).toBe('40');expect(a[VIGOR_TEMP_KEY]).toBeNull();expect(a.effetti_attivi).toEqual([]);
 const b=cast(hero(),'consumed'),c=step(b,changeVitals(b,'damage',8));expect(c.pf_temporanei).toBe('0');expect(c[VIGOR_TEMP_KEY]).toBeNull();
});
test('equal recast renews one source, lower offer does not override unless explicitly accepted, higher offer can be declined',()=>{
 let a=cast(hero(),'first');a=step(a,elapsedActivityPatch(a,300));a=cast(a,'equal',4);expect(a.effetti_attivi.map(r=>[r.id,r.remaining_rounds])).toEqual([['equal',600]]);expect(vigorTempOwner(a)).toBe('equal');
 a=step(a,nextRound(a));a=cast(a,'lower',1);expect(a.pf_temporanei).toBe('8');expect(a.effetti_attivi.map(r=>r.id)).toEqual(['equal']);
 a=step(a,nextRound(a));a=cast(a,'replace',1,'replace');expect(a.pf_temporanei).toBe('5');expect(vigorTempOwner(a)).toBe('replace');expect(a.effetti_attivi.map(r=>r.id)).toEqual(['replace']);
 a=step(a,nextRound(a));a=cast(a,'decline-higher',4,'keep');expect(a.pf_temporanei).toBe('5');expect(vigorTempOwner(a)).toBe('replace');expect(a.effetti_attivi.map(r=>r.id)).toEqual(['replace']);
});
test('another source replaces equal HP, or a stale marker is ignored; rest or dispelling never deletes the unrelated HP',()=>{
 const a=cast(hero(),'vigor'),b=step(a,changeVitals(a,'temporary',8));expect(b[VIGOR_TEMP_KEY]).toBeNull();expect(step(b,endEffect(b,'vigor')).pf_temporanei).toBe('8');expect(step(b,restGame(b,'breve')).pf_temporanei).toBe('8');
 expect(step(a,endEffect(a,'vigor')).pf_temporanei).toBe('0');expect(step(a,restGame(a,'breve')).pf_temporanei).toBe('0');
 const stale={...a,effetti_attivi:[]};expect(reconcileVigorTempPatch(stale,{turno_gioco:{round:2}})).toEqual({turno_gioco:{round:2},[VIGOR_TEMP_KEY]:null});
 const legacy={...a,[VIGOR_TEMP_KEY]:null};expect(step(legacy,restGame(legacy,'breve')).pf_temporanei).toBe('8');
});
test('multiclass Twilight Sanctuary explicit lower replacement is not erased when Vigor expires',()=>{
 const multiclass=multiclassComposition([{classe:'Warlock',livello:2},{classe:'Chierico',livello:2,sottoclasse:'Dominio del Crepuscolo'}]);let a=cast(hero({...multiclass,dadi_vita:'4d8'}),'vigor');a=step(a,nextRound(a));a=step(a,activateTwilightSanctuary(a));
 const event={self:true,endTurn:true,kind:'temporary',die:1,replace:false},kept=step(a,twilightGrant(a,event));expect(vigorTempOwner(kept)).toBe('vigor');expect(kept.pf_temporanei).toBe('8');
 const replaced=step(a,twilightGrant(a,{...event,replace:true}));expect(replaced.pf_temporanei).toBe('3');expect(replaced[VIGOR_TEMP_KEY]).toBeNull();const after=step(replaced,restGame(replaced,'breve'));expect(after.pf_temporanei).toBe('3');expect(after.effetti_attivi.some(r=>r.id==='vigor')).toBe(false);
});
test('Inspiring Leader uses temporary HP still present after the real ten-minute speech, not expired vigor',()=>{
 let a=cast(hero({livello:2,car:13,dadi_vita:'2d8',talenti:['Condottiero Ispiratore']}),'vigor');a=step(a,elapsedActivityPatch(a,550));const b=step(a,recordInspiringSpeech(a,{completed:true,targets:[{self:true}]}));expect(b.pf_temporanei).toBe('3');expect(b[VIGOR_TEMP_KEY]).toBeNull();expect(b.effetti_attivi).toEqual([]);
});

test('an actually extended stored Vigor clock survives one normal short rest, not two',()=>{
 let a=cast(hero(),'extended');a={...a,effetti_attivi:a.effetti_attivi.map(r=>({...r,remaining_rounds:1200}))};
 a=step(a,restGame(a,'breve'));expect(a.pf_temporanei).toBe('8');expect(vigorTempOwner(a)).toBe('extended');expect(a.effetti_attivi[0].remaining_rounds).toBe(600);
 a=step(a,restGame(a,'breve'));expect(a.pf_temporanei).toBe('0');expect(a[VIGOR_TEMP_KEY]).toBeNull();
});
