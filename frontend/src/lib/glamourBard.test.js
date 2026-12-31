import {inspiringMantle,enthrallingPerformance,endGlamourCharm,glamourInfo,glamourState,unbreakableMajesty,majestyAttack,majestyCommand,mantleMajestyActive} from "./glamourBard";
import {inspirationInfo} from "./bardInspiration";
import {nextRound} from "./characterLivingCards";
import {restGame} from "./characterPlay";
const a={classe:"Bardo",sottoclasse:"Collegio Dell'Incanto",livello:14,regolamento:"2014",for:12,des:16,cos:14,int:12,sag:12,car:18,classe_armatura:15,punti_ferita:60,pf_attuali:50};
const recipient={name:"A",distance:18,visible:true,seesBard:true,isSelf:false,reaction:true,move:9,speed:9};
test("Inspiring Mantle grants scaled temporary HP, actual distinct target reactions and never modifies external sheets",()=>{
 const b={...a,...inspiringMantle(a,{targets:[recipient,{...recipient,name:"Io",isSelf:true,distance:0,move:4}]})};
 expect(inspirationInfo(b).pool.available).toBe(3);expect(b.turno_gioco).toMatchObject({bonus:true,reaction:true});expect(b.pf_temporanei).toBe("11");
 expect(glamourState(b).mantle[0]).toMatchObject({temporary:11,move:9,noOpportunity:true});
 expect(inspiringMantle({...a,livello:3},{targets:[recipient]}).incanto_gioco.mantle[0].temporary).toBe(5);
 expect(()=>inspiringMantle(a,{targets:[recipient,{...recipient}]})).toThrow();
 expect(()=>inspiringMantle(a,{targets:[{...recipient,move:10}]})).toThrow();
 expect(()=>inspiringMantle(a,{targets:[{...recipient,reaction:false}]})).toThrow();
});
test("Actual full performance, humanoids, saving throws and removal of charm",()=>{
 const t={name:"A",distance:18,humanoid:true,witnessed:true,save:12};
 const b={...a,...enthrallingPerformance(a,{performed:true,minutes:1,targets:[t,{...t,name:"B",save:17}]})};
 expect(glamourInfo(b,"enthralling-performance").pool.available).toBe(0);
 expect(glamourState(b).lastPerformance.map(r=>r.success)).toEqual([false,true]);
 expect(glamourState(b).charm).toEqual([{target:"A",rounds:600}]);
 expect(glamourState({...b,...endGlamourCharm(b,{target:"A",cause:"damage"})}).charm).toEqual([]);
 expect(glamourState({...b,...nextRound(b)}).charm[0].rounds).toBe(599);
 expect(()=>enthrallingPerformance(a,{performed:true,minutes:0,targets:[t]})).toThrow();
 const c={...b,...restGame(b,"breve")};expect(glamourInfo(c,"enthralling-performance").pool.available).toBe(1);
});
test("Unbreakable Majesty once per short rest, first attempt per attacker turn and real CHA save",()=>{
 const b={...a,...unbreakableMajesty(a)};expect(glamourInfo(b,"unbreakable-majesty").pool.available).toBe(0);
 const input={target:"A",turnOwner:"A",turnNumber:1,save:12,firstAttempt:true};
 const c={...b,...majestyAttack(b,input)};
 expect(glamourState(c).lastAttack).toMatchObject({success:false,dc:17});
 expect(()=>majestyAttack(c,input)).toThrow();
 expect(majestyAttack(c,{...input,turnNumber:2,save:17}).incanto_gioco.lastAttack.success).toBe(true);
 expect(glamourState({...b,...restGame(b,"breve")}).majesty).toBeNull();
});
test("Mantle of Majesty starts real concentration and Command uses bonus action with no slot each turn",()=>{
 const catalog={edition:"2014",baseSpells:[{name:"Comando",type:"spell",attributes:{livello:1,tempo_lancio:"1 azione",durata:"1 round"}}]};
 const input={target:"A",distance:18,visible:true,understands:true,undead:false,directHarm:false,command:"Fuggi",save:12,charmedByBard:false};
 const b={...a,...majestyCommand(a,input,catalog)};
 expect(mantleMajestyActive(b)).toBe(true);expect(glamourInfo(b,"mantle-majesty").pool.available).toBe(0);
 expect(b.turno_gioco.bonus).toBe(true);expect(b.slot_incantesimi).toBeUndefined();
 expect(glamourState(b).lastCommand).toMatchObject({success:false,autoFail:false});
 expect(()=>majestyCommand(b,input,catalog)).toThrow();
 const c={...b,...nextRound(b)},d={...c,...majestyCommand(c,{...input,save:"",charmedByBard:true},catalog)};
 expect(glamourState(d).lastCommand).toMatchObject({autoFail:true,success:false});
 expect(d.effetti_attivi[0].remaining_rounds).toBe(9);
 expect(()=>majestyCommand(c,{...input,undead:true},catalog)).toThrow();
 expect(()=>majestyCommand({...c,effetti_attivi:[]},input,catalog)).toThrow();
});
