import {multiclassComposition} from "./classFeatures";
import {awarenessHelmet,awarenessSurpriseImmune} from "./artificerInfusions";
import {checkRollMode,resolveCheck,initiativeSurpriseImmune} from "./checkRules";
import {turnState,actionBlock} from "./turnActions";
const key="elmo della consapevolezza",helmet={card_id:"helm",name:"Elmo",type:"item"},row={key,target:"helm",item:"Elmo",name:"Elmo della Consapevolezza",attune:true,attuned:true};
const make=(n=10)=>({...multiclassComposition([{classe:"Guerriero",livello:2},{classe:"Artefice",livello:n,sottoclasse:"Alchimista"}]),for:14,des:16,cos:14,int:16,sag:12,car:10,punti_ferita:50,pf_attuali:50,equipaggiamento_attivo:{worn:helmet},infusioni_artefice:{version:1,known:[key],active:[row],replacedAt:0}});
test("actual worn attuned helm at Artificer 10 gives advantage and prevents surprise without Alert +5",()=>{
 const a=make();expect(awarenessHelmet(a)).not.toBeNull();expect(awarenessSurpriseImmune(a)).toBe(true);
 expect(checkRollMode(a,{kind:"initiative"})).toMatchObject({mode:"advantage"});
 const p=resolveCheck(a,{kind:"initiative",roll:3,second:12,thiefSurprised:true});
 expect(p.total).toBe(15);expect(p.selected).toBe(12);
 expect(turnState({...a,...p.patch}).surprised).toBeUndefined();expect(actionBlock({...a,...p.patch},"action")).toBe("");
 expect(p.parts.some(r=>r.label==="Allerta")).toBe(false);
});
test("not worn, not attuned, or class level nine does not grant the benefits; incapacitation prevents immunity",()=>{
 const a=make();for(const b of [make(9),{...a,equipaggiamento_attivo:{ready1:helmet}},{...a,infusioni_artefice:{...a.infusioni_artefice,active:[{...row,attuned:false}]}}]){
  expect(awarenessHelmet(b)).toBeNull();expect(initiativeSurpriseImmune(b)).toBe(false);expect(checkRollMode(b,{kind:"initiative"})).toMatchObject({mode:"normal"});
  const p=resolveCheck(b,{kind:"initiative",roll:3,thiefSurprised:true});expect(turnState({...b,...p.patch}).surprised).toBe(true);
 }
 const c={...a,pf_attuali:0};expect(awarenessSurpriseImmune(c)).toBe(false);
 expect(checkRollMode(a,{kind:"initiative",externalMode:"disadvantage"})).toMatchObject({mode:"normal"});
});
