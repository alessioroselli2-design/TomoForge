import {bountifulAvailable,bountifulLuck,halflingLuckyAllowed,halflingLuckyBlocked,halflingLuckyReroll,bountifulState} from "./bountifulLuck";
import {verifiedAdvanceFeats,abilityAdvancePatch} from "./abilityAdvance";
import {turnState} from "./turnActions";
import {nextRound} from "./characterLivingCards";
import {restGame} from "./characterPlay";
import {resolveCheck} from "./checkRules";
const source={title:"Guida Onnicomprensiva di Xanathar",edition:"2014",page:75},feat={id:"bountiful",name:"Fortuna Generosa",source},cat={edition:"2014",feats:[feat]};
const f={classe:"Guerriero",livello:3,regolamento:"2014",razza:"Halfling",for:16,des:14,cos:14,int:12,sag:10,car:14,punti_ferita:36,pf_attuali:36,talenti:[]};
const a={...f,livello:4,talenti:[feat.name]},merge=(x,p)=>({...x,...p});
const event={target:"Alleato",kind:"save",distance:9,original:1,replacement:7,visible:true};
test("Halfling only feat without ASI, actual visible ally natural 1 and within 9m required, reaction only",()=>{
 expect(verifiedAdvanceFeats(f,cat)).toEqual([feat]);expect(verifiedAdvanceFeats({...f,razza:"Gnomo"},cat)).toHaveLength(0);
 const p=abilityAdvancePatch(f,{livello:4,punti_ferita:"40",pf_attuali:"40"},{name:"Guerriero",level:4,catalog:cat,choice:{mode:"feat",feat:feat.id}});expect(p.talenti[0]).toMatchObject({automazione:"bountiful-luck"});
 expect(p).not.toHaveProperty("des");expect(bountifulAvailable(a)).toBe(true);
 for(const x of [{distance:9.1},{original:2},{visible:false},{target:"Me stesso"},{replacement:0}])expect(()=>bountifulLuck(a,{...event,...x})).toThrow();
 const b=merge(a,bountifulLuck(a,event));expect(turnState(b).reaction).toBe(true);expect(bountifulAvailable(b)).toBe(false);expect(bountifulState(b).last).toEqual({target:"Alleato",kind:"save",distance:9,original:1,replacement:7});expect(b.risorse_gioco).toBeUndefined();
});
test("personal Lucky blocked through the end of next turn; no pool, subsequent reaction allowed and block refreshes",()=>{
 const b=merge(a,bountifulLuck(a,event));expect(halflingLuckyBlocked(b)).toBe(true);expect(halflingLuckyAllowed(b)).toBe(false);
 const c=merge(b,nextRound(b));expect(bountifulAvailable(c)).toBe(true);expect(halflingLuckyBlocked(c)).toBe(true);
 const d=merge(c,nextRound(c));expect(halflingLuckyAllowed(d)).toBe(true);expect(halflingLuckyAllowed(merge(b,restGame(b,"breve")))).toBe(true);
});
test("actual Halfling ability/save rolls reroll one natural 1, use replacement even if another 1; separate from selected d20",()=>{
 expect(halflingLuckyReroll(f,{first:1,mode:"normal",reroll:{which:"first",value:1}}).selected).toBe(1);
 expect(halflingLuckyReroll(f,{first:1,second:12,mode:"advantage",reroll:{which:"first",value:4}}).selected).toBe(12);
 expect(halflingLuckyReroll(f,{first:14,second:1,mode:"disadvantage",reroll:{which:"second",value:17}}).selected).toBe(14);
 expect(()=>halflingLuckyReroll(f,{first:5,mode:"normal",reroll:{which:"first",value:15}})).toThrow();
 const input={kind:"ability",ability:"for",roll:1,halflingReroll:{which:"first",value:12}};const check=resolveCheck(f,input);expect(check.total).toBe(15);expect(check.patch.turno_gioco.lastHalflingLuck).toMatchObject({original:1,replacement:12});
 const b=merge(a,bountifulLuck(a,event));expect(()=>resolveCheck(b,input)).toThrow(/Fortunato/);
});
