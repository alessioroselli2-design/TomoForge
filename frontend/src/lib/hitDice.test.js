import {sandboxCharacter,sandboxMultiCharacter} from "./classSandbox";
import {hitDicePools,spendHitDie,hitDiceRecoveryPlan} from "./hitDice";
import {restGame} from "./characterPlay";
const merge=(a,p)=>({...a,...p});
test("Hit dice use the die and levels of the chosen class and Constitution, only after short rest",()=>{
 let a=sandboxMultiCharacter("Ladro",3,2);
 expect(hitDicePools(a).map(p=>[p.id,p.die,p.total])).toEqual([["rogue",8,3],["fighter",10,2]]);
 expect(()=>spendHitDie(a,{classId:"fighter",roll:3})).toThrow();
 a=merge(a,restGame(a,"breve"));
 const r=spendHitDie(a,{classId:"fighter",roll:3});expect(r.healing).toBe(5);expect(r.patch.dadi_vita_spesi.fighter).toBe(1);
 expect(()=>spendHitDie(a,{classId:"rogue",roll:10})).toThrow();
});
test("Durable and Song of Rest change the healing calculation and can only be used as allowed",()=>{
 let a={...sandboxCharacter("Bardo",5),cos:18,talenti:["Tenace"],pf_attuali:1};
 a=merge(a,restGame(a,"breve"));
 let r=spendHitDie(a,{classId:"bard",roll:1,songRoll:4});
 expect(r.healing).toBe(12);a=merge(a,r.patch);
 expect(()=>spendHitDie(a,{classId:"bard",roll:2,songRoll:2})).toThrow();
});
test("Long rest restores only half the total and honors the player's class selection",()=>{
 let a={...sandboxMultiCharacter("Ladro",5,3),dadi_vita_spesi:{rogue:5,fighter:3}};
 expect(hitDiceRecoveryPlan(a)).toMatchObject({budget:4,needsChoice:true});
 expect(()=>restGame(a,"lungo")).toThrow();
 a=merge(a,restGame(a,"lungo",[],{hitDiceRecovery:{rogue:1,fighter:3}}));expect(a.dadi_vita_spesi).toEqual({rogue:4,fighter:0});
});
