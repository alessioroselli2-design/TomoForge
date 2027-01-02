import {archfeyState,archfeyInfo,feyPresence,mistyEscapeAvailable,mistyEscape,mistyInvisible,endMistyEscape,reflectCharm,activeDelirium,darkDelirium,deliriumDamage} from "./archfeyRules";
import {changeVitals,restGame} from "./characterPlay";
import {nextRound,addCondition} from "./characterLivingCards";
import {classContext} from "./classFeatures";
import {recordClassAttack} from "./combatActions";
const a={classe:"Warlock",sottoclasse:"Il Signore Fatato",livello:14,regolamento:"2014",for:12,des:16,cos:14,int:12,sag:12,car:18,classe_armatura:15,punti_ferita:60,pf_attuali:50,equipaggiamento:["Pugnale"]};
const next=x=>({...x,...nextRound(x)});
test("Fey Presence actual selected area and WIS saves, expires at end of next turn",()=>{
 const b={...a,...feyPresence(a,{mode:"fear",targets:[{name:"A",inCube:true,save:12},{name:"B",inCube:true,save:17}]})};
 expect(archfeyInfo(b,"fey-presence").pool.available).toBe(0);
 expect(archfeyState(b).presence).toEqual([{target:"A",mode:"fear",rounds:2}]);expect(b.turno_gioco.action).toBe(true);
 expect(()=>feyPresence(a,{mode:"fear",targets:[{name:"A",inCube:false,save:12}]})).toThrow();
 expect(archfeyState(next(b)).presence[0].rounds).toBe(1);expect(archfeyState(next(next(b))).presence).toEqual([]);
 expect(archfeyInfo({...b,...restGame(b,"breve")},"fey-presence").pool.available).toBe(1);
});
test("Misty Escape only after actual damage, reaction, destination and invisible ends on attack or next turn",()=>{
 const input={distance:18,visible:true,unoccupied:true};
 expect(()=>mistyEscape(a,input)).toThrow();
 const b={...a,...changeVitals(a,"damage",5)};expect(mistyEscapeAvailable(b).amount).toBe(5);expect(b.pf_attuali).toBe("45");
 expect(()=>mistyEscape(b,{...input,distance:19})).toThrow();
 const c={...b,...mistyEscape(b,input)};expect(c.turno_gioco.reaction).toBe(true);expect(archfeyInfo(c,"misty-escape").pool.available).toBe(0);
 expect(mistyInvisible(c)).toBe(true);expect(mistyInvisible(next(c))).toBe(false);expect(mistyInvisible({...c,...endMistyEscape(c)})).toBe(false);
 const source={edition:"2014"},catalog={edition:"2014",classes:[{name:"Warlock",source,progression:[]}],weapons:[{name:"Pugnale",id:"p",source,category:"semplice_mischia",finesse:true,damageDice:"1d4",damageType:"perforante"}]};
 const d={...c,...recordClassAttack(c,classContext(c),catalog,{weaponId:"p",mode:"melee",roll:"advantage",outcome:"hit",target:"other",nearbyEnemy:false,shadowSeen:false})};
 expect(d.turno_gioco.attacks[0].roll).toBe("advantage");expect(mistyInvisible(d)).toBe(false);
});
test("Beguiling Defenses immunity and real reflection with reaction and one-minute expiry",()=>{
 expect(()=>addCondition(a,{name:"Affascinato"})).toThrow();
 const b={...a,...reflectCharm(a,{target:"A",attemptedCharm:true,save:16})};
 expect(b.turno_gioco.reaction).toBe(true);expect(archfeyState(b).reflected[0]).toEqual({target:"A",rounds:10});
 expect(reflectCharm(a,{target:"A",attemptedCharm:true,save:17}).signore_fatato_gioco.reflected).toEqual([]);
 expect(()=>reflectCharm({...a,livello:9},{target:"A",attemptedCharm:true,save:16})).toThrow();
});
test("Dark Delirium uses actual save and concentration, ends on actual target damage",()=>{
 const b={...a,...darkDelirium(a,{target:"A",distance:18,visible:true,mode:"charm",save:12})};
 expect(activeDelirium(b)).toEqual({target:"A",mode:"charm"});expect(b.effetti_attivi[0].concentration).toBe(true);
 expect(archfeyInfo(b,"dark-delirium").pool.available).toBe(0);
 expect(()=>deliriumDamage(b,{target:"B",amount:1})).toThrow();
 expect(activeDelirium({...b,...deliriumDamage(b,{target:"A",amount:1})})).toBeNull();
 expect(activeDelirium({...b,effetti_attivi:[]})).toBeNull();
 const c={...a,...darkDelirium(a,{target:"A",distance:18,visible:true,mode:"fear",save:18})};expect(activeDelirium(c)).toBeNull();expect(archfeyInfo(c,"dark-delirium").pool.available).toBe(0);
});
test('Fey Presence and charm reflection use verified equipped CHA without changing base or class levels',()=>{
 const b={...a,livelli_classi:[{classe:'Warlock',livello:10,sottoclasse:a.sottoclasse},{classe:'Guerriero',livello:4,sottoclasse:''}]},dynamic={status:'ready',hasActive:true,scores:{car:22}};
 const p=feyPresence(b,{mode:'fear',targets:[{name:'Orco',inCube:true,save:18}]},[],dynamic);
 expect(p.signore_fatato_gioco.lastPresence[0]).toMatchObject({dc:19,save:18,success:false});
 expect(reflectCharm(b,{target:'Incantatore',attemptedCharm:true,save:18},[],dynamic).signore_fatato_gioco.lastReflection).toMatchObject({dc:19,success:false});
 expect(b.car).toBe(18);
 expect(()=>feyPresence(b,{mode:'fear',targets:[{name:'Orco',inCube:true,save:18}]},[],{status:'loading',hasActive:true})).toThrow();
});
