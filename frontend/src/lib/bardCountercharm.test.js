import {countercharmActive,countercharmAllySave} from "./bardCountercharm";
import {addCondition,endEffect,nextRound} from "./characterLivingCards";
import {applyClassFeature,classEndActive} from "./classFeatures";
import {checkRollMode} from "./checkRules";
const a={classe:"Bardo",sottoclasse:"Collegio della Sapienza",livello:10,livelli_classi:[{classe:"Bardo",livello:6,sottoclasse:"Collegio della Sapienza"},{classe:"Guerriero",livello:4}],regolamento:"2014",for:14,des:14,cos:14,int:12,sag:12,car:16,punti_ferita:60,pf_attuali:50};
const save={target:"Alleato",distance:9,friendly:true,heard:true,against:"fear",first:3,second:16,modifier:2,dc:15,externalMode:"normal"};
const active=()=>({...a,...applyClassFeature(a,"countercharm")});
test("Countercharm uses Bard action and exact two-turn window, grants real friendly audible save advantage and cancels others' disadvantage",()=>{
 const b=active();expect(b.turno_gioco.action).toBe(true);expect(countercharmActive(b)).toBe(true);expect(countercharmAllySave(b,save).controfascino_gioco.last).toMatchObject({total:18,success:true,mode:"advantage"});
 expect(countercharmAllySave(b,{...save,externalMode:"disadvantage",second:""}).controfascino_gioco.last).toMatchObject({total:5,success:false,mode:"normal"});
 for(const wrong of [{distance:9.1},{friendly:false},{heard:false},{against:"poison"},{second:""}])expect(()=>countercharmAllySave(b,{...save,...wrong})).toThrow();
 expect(checkRollMode(b,{kind:"save",ability:"sag",against:"fear"}).mode).toBe("advantage");
 const deaf={...b,...addCondition(b,{id:"deaf",name:"Assordato",mode:"manual",duration:"manuale"})};expect(checkRollMode(deaf,{kind:"save",ability:"sag",against:"fear"}).mode).toBe("normal");
 let c={...b,...nextRound(b)};expect(countercharmActive(c)).toBe(true);c={...c,...nextRound(c)};expect(countercharmActive(c)).toBe(false);expect(()=>countercharmAllySave(c,save)).toThrow();
});
test("Incapacity, silence and voluntary end stop a performance; ending silence cannot restore it",()=>{
 const b=active(),q={...b,...addCondition(b,{id:"silence",name:"Silenzio",mode:"manual",duration:"manuale"})};
 expect(countercharmActive(q)).toBe(false);expect(()=>applyClassFeature(q,"countercharm")).toThrow();
 const clear={...q,...endEffect(q,"silence")};expect(countercharmActive(clear)).toBe(false);
 const incapable={...b,...addCondition(b,{id:"incap",name:"Incapacitato",mode:"manual",duration:"manuale"})};expect(countercharmActive(incapable)).toBe(false);
 expect(countercharmActive({...b,...classEndActive(b,"countercharm")})).toBe(false);
});
