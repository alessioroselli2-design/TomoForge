import {rogueBlindsenseAvailable,rogueBlindsenseHearing,rogueBlindsenseLocate,rogueBlindsenseLast} from './rogueBlindsense';
import {multiclassComposition} from './classFeatures';
import {unseenTargetDisadvantage} from './rangerBaseRules';
import {turnState} from './turnActions';
const base={regolamento:'2014',for:14,des:16,cos:14,int:12,sag:14,car:10,punti_ferita:80,pf_attuali:50};
const a={...base,...multiclassComposition([{classe:'Ladro',livello:14,sottoclasse:'Furfante'},{classe:'Guerriero',livello:2}])};
const input={target:'Creatura fittizia',meters:3,hidden:true,invisible:false,canHear:true};
test('class level 14, hidden OR invisible, exact distance and hearing; no automatic sight or spent action',()=>{
 expect(rogueBlindsenseAvailable(a)).toBe(true);expect(rogueBlindsenseAvailable({...base,...multiclassComposition([{classe:'Ladro',livello:13},{classe:'Guerriero',livello:3}])})).toBe(false);
 const p=rogueBlindsenseLocate(a,input),n={...a,...p};expect(rogueBlindsenseLast(n)).toMatchObject({located:true,distance:3,hidden:true});expect(turnState(n)).toEqual(turnState(a));expect(unseenTargetDisadvantage(n,{unseenTarget:true,targetCreature:true})).toBe(true);
 expect(rogueBlindsenseLocate(a,{...input,hidden:false,invisible:true}).percezione_cieca_gioco.last.located).toBe(true);expect(rogueBlindsenseLocate(a,{...input,meters:3.1}).percezione_cieca_gioco.last.located).toBe(false);expect(rogueBlindsenseLocate(a,{...input,hidden:false,invisible:false}).percezione_cieca_gioco.last.located).toBe(false);
});
test('deafness, actual silence or zero HP suppress location; blindness alone does not',()=>{
 for(const name of ['Assordato','Silenzio','Privo di sensi']){const b={...a,effetti_attivi:[{kind:'condition',name}]};expect(rogueBlindsenseHearing(b)).toBe(false);expect(rogueBlindsenseLocate(b,input).percezione_cieca_gioco.last.located).toBe(false);}
 const blinded={...a,effetti_attivi:[{kind:'condition',name:'Accecato'}]};expect(rogueBlindsenseLocate(blinded,input).percezione_cieca_gioco.last.located).toBe(true);expect(rogueBlindsenseLocate(a,{...input,canHear:false}).percezione_cieca_gioco.last.located).toBe(false);expect(rogueBlindsenseLocate({...a,pf_attuali:0},input).percezione_cieca_gioco.last.located).toBe(false);
 expect(()=>rogueBlindsenseLocate(a,{...input,meters:''})).toThrow();
});
