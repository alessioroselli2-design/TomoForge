import {tricksterBlessing,invokeDuplicity,moveDuplicates,duplicateAdvantage,duplicateActive,trickeryCloak,trickeryInvisible,trickeryState} from "./trickeryCleric";
import {nextRound} from "./characterLivingCards";
import {changeVitals} from "./characterPlay";
import {classContext,classFeatures,featurePool} from "./classFeatures";
import {recordClassAttack} from "./combatActions";
const a={classe:"Chierico",sottoclasse:"Dominio dell'Inganno",livello:6,regolamento:"2014",for:14,des:12,sag:16,punti_ferita:50,pf_attuali:50,equipaggiamento:["Mazza"]};
const position={location:"Accanto all'orco",distance:9,visible:true,unoccupied:true};
const w={id:"m",name:"Mazza",category:"semplice_mischia",damageDice:"1d6",damageType:"contundente",source:{edition:"2014"}},catalog={edition:"2014",classes:[{name:"Chierico",source:{edition:"2014"},progression:[{level:1,label:"Incantesimi"}]}],weapons:[w]};
test("Blessing other willing touched creature, replaced after next action",()=>{
 expect(()=>tricksterBlessing(a,{target:"Io",willing:true,touch:true,other:false})).toThrow();
 const p=tricksterBlessing(a,{target:"Amico",willing:true,touch:true,other:true}),b={...a,...p};expect(p.inganno_gioco.blessing.rounds).toBe(600);expect(trickeryState({...b,...nextRound(b)}).blessing.rounds).toBe(599);
});
test("Duplicate uses concentration, actual range and advantage, improved four positions",()=>{
 const p=invokeDuplicity(a,{positions:[position]}),b={...a,...p},f=classFeatures(a).find(r=>r.id==="channel");
 expect(duplicateActive(b)).toBe(true);expect(featurePool(b,f).available).toBe(featurePool(a,f).available-1);
 expect(()=>invokeDuplicity(a,{positions:[{...position,distance:10}]})).toThrow();
 const m=moveDuplicates(b,{positions:[{...position,moved:9,distance:18}]});expect(m.turno_gioco.bonus).toBe(true);
 const c={...b,...m,...nextRound({...b,...m})};
 const input={index:0,target:"Orco",casterDistance:1.5,duplicateDistance:1.5,visible:true};
 expect(duplicateAdvantage(c,input)).toBe(true);
 expect(()=>duplicateAdvantage(c,{...input,duplicateDistance:2})).toThrow();
 expect(recordClassAttack(c,classContext(c),catalog,{weaponId:w.id,mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false,trickeryDuplicate:input}).turno_gioco.attacks[0].roll).toBe("advantage");
 expect(duplicateActive({...c,...changeVitals(c,"damage",150)})).toBe(false);
 expect(invokeDuplicity({...a,livello:17},{positions:[position]}).inganno_gioco.duplicates).toHaveLength(1);
 expect(invokeDuplicity({...a,livello:17},{positions:Array.from({length:4},(_,i)=>({...position,location:"P"+i}))}).inganno_gioco.duplicates).toHaveLength(4);
});
test("Cloak ends on any attack or end of next turn",()=>{
 const b={...a,...trickeryCloak(a)},c={...b,...nextRound(b)};
 expect(trickeryInvisible(c)).toBe(true);
 const p=recordClassAttack(c,classContext(c),catalog,{weaponId:w.id,mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false});
 expect(p.turno_gioco.attacks[0].roll).toBe("advantage");expect(trickeryInvisible({...c,...p})).toBe(false);expect(trickeryInvisible({...c,...nextRound(c)})).toBe(false);
});
