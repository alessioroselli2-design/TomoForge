import {sandboxCharacter} from "./classSandbox";
import {catalog} from "./wildShapeFixtures";
import {applyClassFeature,classEndActive} from "./classFeatures";
import {nextRound} from "./characterLivingCards";
import {restGame} from "./characterPlay";
import {wildWebPlan,recordWebAttack,rollWebRecharge,actualWebs,resolveWebEscape,damageWeb} from "./wildWeb";
import {attackLedger} from "./combatActions";
import {turnState} from "./turnActions";
const merge=(a,p)=>({...a,...p});
const web={id:"web",kind:"web",name:"Ragnatela",attackBonus:5,range:9,longRange:18,rechargeMin:5,escapeDC:12,objectAc:10,objectHp:5,immunity:["contundente","veleno","psichico"],vulnerability:["fuoco"]};
const spider={...catalog.records[3],id:"spider",name:"Ragno Gigante",specialProfiles:[web]};
const book={...catalog,records:[spider]};
const next=a=>merge(a,nextRound(a));
const shape=()=>{const a=sandboxCharacter("Druido",6,"Circolo della Luna");return next(merge(a,applyClassFeature(a,"wild-shape",{catalog:book,recordId:spider.id})));};
const hit=(a,input={})=>merge(a,recordWebAttack(a,{id:"w1",target:"Goblin",distance:8,hostileTarget:true,roll:12,ac:15,...input}));
test("Web consumes special action and charge even on miss, recharge only once at start of actual later turns",()=>{
 let a=shape();expect(wildWebPlan(a).ready).toBe(true);
 a=hit(a);expect(actualWebs(a)).toEqual([{id:"w1",target:"Goblin",hp:5,round:turnState(a).round}]);
 expect(turnState(a).action).toBe(true);expect(turnState(a).attackAction).toBeUndefined();expect(attackLedger(a)[0]).toMatchObject({formWeb:true,outcome:"hit",channel:"special"});
 expect(wildWebPlan(a).ready).toBe(false);expect(()=>rollWebRecharge(a,6)).toThrow(/successivo/);
 a=next(a);expect(wildWebPlan(a).canRecharge).toBe(true);a=merge(a,rollWebRecharge(a,4).patch);expect(wildWebPlan(a).ready).toBe(false);expect(()=>rollWebRecharge(a,6)).toThrow(/successivo/);
 a=next(a);a=merge(a,rollWebRecharge(a,5).patch);expect(wildWebPlan(a).ready).toBe(true);expect(turnState(a).action).toBe(false);
 a=hit(a,{id:"w2",target:"Orco",roll:1});expect(wildWebPlan(a).ready).toBe(false);expect(actualWebs(a)).toHaveLength(1);
 const later=next(a),alreadyActed={...later,turno_gioco:{...turnState(later),action:true}};
 expect(()=>rollWebRecharge(alreadyActed,6)).toThrow(/successivo/);
});
test("Web object has actual HP, fire vulnerability, immunity, and escape is a Strength check not a save",()=>{
 const a=hit(shape());
 expect(damageWeb(a,"w1",{amount:99,type:"Contundente"})).toEqual({damage:0,destroyed:false,patch:{}});
 const b=merge(a,damageWeb(a,"w1",{amount:2,type:"Tagliente"}).patch);
 expect(actualWebs(b)[0].hp).toBe(3);
 expect(resolveWebEscape(b,"w1",{roll:20,modifier:-10})).toEqual({total:10,success:false,patch:{}});
 expect(resolveWebEscape(b,"w1",{roll:1,modifier:12}).success).toBe(true);
 const c=merge(b,damageWeb(b,"w1",{amount:2,type:"Fuoco"}).patch);expect(actualWebs(c)).toEqual([]);
 const normal=merge(next(a),classEndActive(next(a),"wild"));expect(wildWebPlan(normal)).toBeNull();expect(actualWebs(normal)).toHaveLength(1);
});
test("short rest restores recharge while active form survives, previously created webs persist, long range disadvantage is automatic",()=>{
 let a=hit(shape(),{distance:12,roll:18,second:2,ac:10});expect(attackLedger(a)[0].roll).toBe("disadvantage");expect(actualWebs(a)).toHaveLength(0);
 let b=hit(shape());b=merge(b,restGame(b,"breve"));expect(wildWebPlan(b).ready).toBe(true);expect(actualWebs(b)).toHaveLength(1);
 expect(()=>hit(shape(),{distance:19})).toThrow(/18 m/);
});
test("Assassin advantage applies to no-damage spider web with surprise but creates no fake damage",()=>{
 const {sandboxMultiCharacter}=require("./classSandbox");
 let a=sandboxMultiCharacter([{classe:"Druido",livello:6,sottoclasse:"Circolo della Luna"},{classe:"Ladro",livello:3,sottoclasse:"Assassino"}]);
 a=next(merge(a,applyClassFeature(a,"wild-shape",{catalog:book,recordId:spider.id})));
 const b=hit(a,{assassinStatus:"surprised",roll:2,second:12});
 const row=attackLedger(b)[0];expect(row).toMatchObject({roll:"advantage",outcome:"critical",formWeb:true,assassinAttack:{surprised:true}});
 expect(row).not.toHaveProperty("resolvedWeaponDamage");expect(actualWebs(b)).toHaveLength(1);
});
test("Portento can substitute Spider Web's actual attack without adding damage",()=>{
 const {sandboxMultiCharacter}=require("./classSandbox"),{recordPortentDice}=require("./portent");
 let a=sandboxMultiCharacter([{classe:"Druido",livello:6,sottoclasse:"Circolo della Luna"},{classe:"Mago",livello:2,sottoclasse:"Scuola di Divinazione"}]);
 a=next(merge(a,applyClassFeature(a,"wild-shape",{catalog:book,recordId:spider.id})));a=merge(a,recordPortentDice(a,[15,2]));
 const b=hit(a,{roll:undefined,portent:{index:0}}),row=attackLedger(b)[0];
 expect(row).toMatchObject({portent:15,naturalRoll:15,outcome:"hit",formWeb:true});
 expect(row).not.toHaveProperty("resolvedWeaponDamage");expect(actualWebs(b)).toHaveLength(1);
});
