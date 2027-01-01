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
test("Song of Rest scales by Bard class and records a distinct real friendly recipient once per short rest",()=>{
 const {songOfRestAllies,songOfRestAlly,songOfRestDie}=require("./hitDice");
 for(const [level,die] of [[1,0],[2,6],[8,6],[9,8],[12,8],[13,10],[16,10],[17,12]])expect(songOfRestDie(sandboxCharacter("Bardo",level))).toBe(die);
 let a=sandboxMultiCharacter([{classe:"Bardo",livello:9},{classe:"Guerriero",livello:8}]);
 const actual={name:"Alleato",heard:true,spent:true,recovered:true,roll:8};
 expect(songOfRestDie(a)).toBe(8);expect(()=>songOfRestAlly(a,actual)).toThrow();
 a={...a,...restGame(a,"breve")};
 for(const wrong of [{heard:false},{spent:false},{recovered:false},{roll:9},{roll:""},{name:" "}])expect(()=>songOfRestAlly(a,{...actual,...wrong})).toThrow();
 const p=songOfRestAlly(a,actual);expect(p).not.toHaveProperty("pf_attuali");a={...a,...p};
 expect(songOfRestAllies(a)).toEqual([{name:"Alleato",die:8,heal:8}]);expect(()=>songOfRestAlly(a,{...actual,name:"alleato"})).toThrow();
 a={...a,...songOfRestAlly(a,{...actual,name:"Altra amica",roll:1})};expect(songOfRestAllies(a)).toHaveLength(2);
 a={...a,...restGame(a,"breve")};expect(songOfRestAllies(a)).toEqual([]);expect(()=>songOfRestAlly(a,actual)).not.toThrow();
});

test("When hit dice already healed actual HP, own Song can be applied later without a second die",()=>{
 const {songOfRestSelf,songOfRestSelfAvailable}=require("./hitDice");
 let a={...sandboxCharacter("Bardo",9),pf_attuali:1};
 a={...a,...restGame(a,"breve")};expect(songOfRestSelfAvailable(a)).toBe(false);expect(()=>songOfRestSelf(a,{roll:8})).toThrow();
 a={...a,...spendHitDie(a,{classId:"bard",roll:1}).patch};expect(songOfRestSelfAvailable(a)).toBe(true);
 const p=songOfRestSelf(a,{roll:8});expect(p.healing).toBe(8);expect(p.patch.dadi_vita_spesi).toBeUndefined();a={...a,...p.patch};
 expect(a.dadi_vita_spesi.bard).toBe(1);expect(()=>songOfRestSelf(a,{roll:8})).toThrow();
 a={...a,...restGame(a,"breve")};expect(songOfRestSelfAvailable(a)).toBe(false);
});
