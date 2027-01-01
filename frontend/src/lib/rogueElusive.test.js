import {elusiveActive,incomingAdvantageBlocked,resolveDamageEvent} from './advancedClassRules';
import {multiclassComposition} from './classFeatures';
const base={for:12,des:18,cos:14,int:12,sag:12,car:10,punti_ferita:100,pf_attuali:85,regolamento:'2014'};
const mix=(rogue,fighter)=>({...base,...multiclassComposition([{classe:'Ladro',livello:rogue,sottoclasse:'Furfante'},{classe:'Guerriero',livello:fighter,sottoclasse:fighter>=3?'Campione':''}])});
const a=mix(18,2),lower=mix(17,3),event={kind:'visible-hit',amount:12,type:'Perforante'};
test('Elusive uses actual Rogue 18 not total level and rejects only a real incoming roll with advantage',()=>{
 expect(elusiveActive(a)).toBe(true);expect(incomingAdvantageBlocked(a)).toBe(true);expect(elusiveActive(lower)).toBe(false);expect(()=>resolveDamageEvent(a,{...event,incomingAttackMode:'advantage'})).toThrow(/Inafferrabile/);expect(resolveDamageEvent(lower,{...event,incomingAttackMode:'advantage'}).damage).toBe(12);
 for(const mode of ['normal','disadvantage',''])expect(resolveDamageEvent(a,{...event,incomingAttackMode:mode}).damage).toBe(12);
 expect(()=>resolveDamageEvent(a,{kind:'fall',amount:12,type:'Contundente',incomingAttackMode:'advantage'})).toThrow(/non valida/);
});
test('incapacitation disables Elusive; no unwarranted benefit against real roll',()=>{
 const b={...a,effetti_attivi:[{id:'incap',name:'Stordito',kind:'condition',mode:'manual',remaining_rounds:null,concentration:false,note:'',duration_label:''}]};expect(elusiveActive(b)).toBe(false);expect(resolveDamageEvent(b,{...event,incomingAttackMode:'advantage'}).damage).toBe(12);
});
