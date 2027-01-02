import {echoInfo,echoState,manifestEcho,moveEcho,updateEchoDistance,swapEcho,removeEcho,startEchoAvatar,endEchoAvatar,shadowMartyr,echoInitiative} from "./echoKnight";
import {classContext} from "./classFeatures";
import {recordClassAttack,attackLedger,attackRemaining,echoExtraAvailable} from "./combatActions";
import {consumeTurnAction,grantExtraAction,turnState} from "./turnActions";
import {nextRound,addCondition,activeEffects} from "./characterLivingCards";
import {restGame,changeVitals} from "./characterPlay";
import {resolveCheck} from "./checkRules";
const source={title:"Manuale del Giocatore",edition:"2014",page:149};
const catalog={edition:"2014",classes:[{name:"Guerriero",source,progression:[{level:5,label:"Attacco Extra"}]}],weapons:[{id:"sword",name:"Spada Lunga",source,category:"guerra_mischia",finesse:false,thrown:false,twoHanded:false,properties:"Versatile"}]};
const a={classe:"Guerriero",sottoclasse:"Cavaliere dell’Eco",livello:5,regolamento:"2014",for:16,des:14,cos:14,int:12,sag:12,car:10,punti_ferita:40,pf_attuali:40,pf_temporanei:0,equipaggiamento:["Spada Lunga"]};
const merge=(v,p)=>({...v,...p});
const spawn=(v=a)=>merge(v,manifestEcho(v,{distances:[4.5],visible:true,clear:true}));
const hit=(v,extra={})=>merge(v,recordClassAttack(v,classContext(v),catalog,{weaponId:"sword",mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false,targetCreature:true,...extra}));
const origin={id:1,target:"Orco",distance:1.5,inRange:true};
test("class level and total-level proficiency, spawn uses actual bonus action",()=>{
 const multi={...a,livello:9,livelli_classi:[{classe:"Guerriero",livello:3,sottoclasse:a.sottoclasse},{classe:"Mago",livello:6,sottoclasse:""}]};
 expect(echoInfo(multi)).toMatchObject({level:3,ac:18,max:2});
 expect(echoInfo({...a,livello:2})).toBeNull();
 expect(()=>manifestEcho(a,{distances:[4.6],visible:true,clear:true})).toThrow();
 expect(()=>manifestEcho(a,{distances:[4],visible:true,clear:false})).toThrow();
 const b=spawn();expect(turnState(b).bonus).toBe(true);
 expect(()=>manifestEcho(b,{distances:[4],visible:true,clear:true})).toThrow();
});
test("no-action movement shares 9 m per echo and end-turn distance, not earlier",()=>{
 let b=spawn();b=merge(b,moveEcho(b,1,{movement:5,distance:9.5,clear:true}));expect(echoState(b).echoes[0].distance).toBe(9.5);
 expect(()=>moveEcho(b,1,{movement:5,distance:8,clear:true})).toThrow();
 b=merge(b,moveEcho(b,1,{movement:1,distance:8.5,clear:true}));b=merge(b,nextRound(b));expect(echoState(b).echoes).toHaveLength(1);
 b=merge(b,updateEchoDistance(b,1,{distance:10,casterMovement:1.5}));expect(echoState(merge(b,nextRound(b))).echoes).toEqual([]);
});
test("swap costs bonus and 4.5m actual remaining; a second echo has a new distance",()=>{
 let b=merge({...a,livello:18},manifestEcho({...a,livello:18},{distances:[3,4],visible:true,clear:true,distinct:true}));b=merge(b,nextRound(b));
 expect(()=>swapEcho(b,1,{remaining:4,clear:true,otherDistances:{2:4}})).toThrow();
 expect(()=>swapEcho(b,1,{remaining:9,clear:true,otherDistances:{2:9}})).toThrow();
 const c=merge(b,swapEcho(b,1,{remaining:9,clear:true,otherDistances:{2:4.5}}));expect(echoState(c).lastSwap.remaining).toBe(4.5);expect(turnState(c).bonus).toBe(true);
});
test("each ordinary attack can originate independently; one additional melee per actual Attack action, CON uses",()=>{
 let b=spawn();expect(echoExtraAvailable(b,classContext(b),catalog)).toBe(false);
 b=hit(b,{echoAttack:origin});expect(attackLedger(b)[0]).toMatchObject({echoOrigin:1,echoTarget:"Orco",attackActionIndex:1});expect(attackRemaining(b,classContext(b),catalog)).toBe(1);
 expect(()=>hit(b,{echoExtra:true,echoAttack:{...origin,distance:3}})).toThrow();
 b=hit(b,{echoExtra:true,echoAttack:origin});expect(echoState(b).unleashUsed).toBe(1);expect(attackRemaining(b,classContext(b),catalog)).toBe(1);
 expect(()=>hit(b,{echoExtra:true,echoAttack:origin})).toThrow();
 b=hit(b);expect(attackRemaining(b,classContext(b),catalog)).toBe(0);
 b=merge(b,grantExtraAction(b));b=hit(b);b=hit(b,{echoAttack:origin,echoExtra:true});expect(echoState(b).unleashUsed).toBe(2);expect(echoExtraAvailable(b,classContext(b),catalog)).toBe(false);expect(attackLedger(b).at(-1).attackActionIndex).toBe(2);expect(attackRemaining(b,classContext(b),catalog)).toBe(1);
 expect(echoState(merge(b,restGame(b,"breve"))).unleashUsed).toBe(2);expect(echoState(merge(b,restGame(b,"lungo"))).unleashUsed).toBe(0);
});
test("real opportunity from echo position consumes reaction, not Attack action",()=>{
 const b=spawn(),opt={channel:"reaction",reactionTrigger:"echo-leave",reactionOutside:true,echoAttack:{...origin,visible:true,departed:1.5}};
 expect(()=>hit(b,{...opt,echoAttack:{...opt.echoAttack,departed:1}})).toThrow();
 const c=hit(b,opt);expect(turnState(c).reaction).toBe(true);expect(turnState(c).action).toBe(false);expect(attackLedger(c)[0]).toMatchObject({echoOrigin:1,reactionTrigger:"echo-leave"});expect(()=>hit(c,opt)).toThrow();
});
test("avatar adds real conditions, extends range, clears on end and incapacity",()=>{
 let b=spawn({...a,livello:7});b=merge(b,startEchoAvatar(b,1));expect(turnState(b).action).toBe(true);expect(activeEffects(b).map(r=>r.name)).toEqual(["Accecato","Assordato"]);
 b=merge(b,updateEchoDistance(b,1,{distance:120,casterMovement:120}));b=merge(b,nextRound(b));expect(echoState(b).avatar.remaining).toBe(99);expect(activeEffects(b)[0].remaining_rounds).toBe(99);expect(echoState(b).echoes).toHaveLength(1);
 let c=merge(b,endEchoAvatar(b));expect(activeEffects(c)).toEqual([]);expect(echoState(merge(c,nextRound(c))).echoes).toEqual([]);
 c=merge(b,changeVitals(b,"damage",40));expect(echoState(c).echoes).toEqual([]);expect(activeEffects(c)).toEqual([]);
 c=merge(b,addCondition(b,{id:"stun",name:"Stordito",mode:"manual",note:"",duration_label:""}));expect(echoState(c).echoes).toEqual([]);expect(activeEffects(c).map(r=>r.name)).toEqual(["Stordito"]);
});
test("martyr reaction before attack redirects to echo, rest resets; reclaim only on damage with no temp HP",()=>{
 let b=spawn({...a,livello:15});const opt={target:"Alleato",otherCreature:true,visible:true,beforeAttack:true,freeSpace:true,targetDistance:1.5,distance:9};
 expect(()=>shadowMartyr(b,1,{...opt,beforeAttack:false})).toThrow();b=merge(b,shadowMartyr(b,1,opt));expect(turnState(b).reaction).toBe(true);expect(echoState(b).lastMartyr).toMatchObject({target:"Alleato",armor:19});
 expect(()=>removeEcho({...b,pf_temporanei:1},1,{reason:"damage",damage:1,reclaimRolls:[3,4]})).toThrow();
 expect(()=>removeEcho(b,1,{reason:"destroyed",reclaimRolls:[3,4]})).toThrow();
 b=merge(b,removeEcho(b,1,{reason:"damage",damage:1,reclaimRolls:[3,4]}));expect(b.pf_temporanei).toBe("9");expect(echoState(b).reclaimUsed).toBe(1);expect(echoState(b).echoes).toEqual([]);
 expect(echoState(merge(b,restGame(b,"breve"))).martyrUsed).toBe(false);
});
test("legion can maintain two, third replaces both; exhausted resource restored once at initiative",()=>{
 let b=spawn({...a,livello:18});b=merge(b,nextRound(b));b=merge(b,manifestEcho(b,{distances:[3],visible:true,clear:true}));expect(echoState(b).echoes.map(x=>x.id)).toEqual([1,2]);
 b=merge(b,nextRound(b));b=merge(b,manifestEcho(b,{distances:[3],visible:true,clear:true}));expect(echoState(b).echoes.map(x=>x.id)).toEqual([3]);
 b={...b,eco_gioco:{...b.eco_gioco,unleashUsed:2}};const c=merge(b,echoInitiative(b));expect(echoInfo(c).unleashAvailable).toBe(1);expect(echoInitiative(c)).toEqual({});
});

test('Echo saves inherit multiclass base bonuses, not character conditions or resources',()=>{
 const {recordEchoSave}=require('./echoKnight');
 const {multiclassComposition}=require('./classFeatures');
 const b=spawn({...a,...multiclassComposition([{classe:'Ladro',livello:3},{classe:'Guerriero',livello:3,sottoclasse:a.sottoclasse}]),livello:6,des:16,for:14,cos:14,talenti:[{nome:'Resiliente',caratteristica:'cos'}]});
 const result=recordEchoSave(b,1,{ability:'des',roll:5,second:13,mode:'advantage',dc:19});
 expect(result.eco_gioco.lastSave).toMatchObject({bonus:6,die:13,total:19,success:true});
 expect(result).not.toHaveProperty('turno_gioco');expect(result).not.toHaveProperty('risorse_gioco');
 expect(recordEchoSave(b,1,{ability:'for',roll:8,dc:11,extra:-1}).eco_gioco.lastSave).toMatchObject({bonus:2,total:9,success:false});
 expect(recordEchoSave(b,1,{ability:'cos',roll:12,dc:15}).eco_gioco.lastSave.bonus).toBe(5);
 expect(()=>recordEchoSave(b,2,{ability:'des',roll:12,dc:15})).toThrow();
 expect(()=>recordEchoSave(b,1,{ability:'des',roll:12,mode:'advantage',dc:15})).toThrow();
});
