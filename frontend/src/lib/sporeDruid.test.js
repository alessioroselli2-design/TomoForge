import {sporesInfo,activateSymbiotic,symbioticActive,haloSpore,sporeMeleeDamage,raiseFungalZombie,spreadSpores,sporeZoneHit,fungalBody} from "./sporeDruid";
import {changeVitals,restGame} from "./characterPlay";
import {nextRound,addCondition} from "./characterLivingCards";
const a={classe:"Druido",sottoclasse:"Circolo delle Spore",livello:14,regolamento:"2014",sag:18,cos:14,punti_ferita:80,pf_attuali:50};
const merge=(a,p)=>({...a,...p}),round=a=>merge(a,nextRound(a));
test("Symbiosis uses one real Wild Shape, class level temporary HP; ends on exhaustion or replacement",()=>{
 let b=merge(a,activateSymbiotic(a));expect(b.pf_temporanei).toBe("56");expect(sporesInfo(b).uses).toBe(1);expect(symbioticActive(b)).toBe(true);
 b=merge(b,changeVitals(b,"damage",6));expect(b.pf_temporanei).toBe("50");expect(symbioticActive(b)).toBe(true);
 expect(sporeMeleeDamage(b,{weapon:{name:"Bastone"},mode:"melee",outcome:"critical",sporeRolls:[3,4]})).toEqual({count:2,damage:7});
 b=merge(b,changeVitals(b,"temporary",10));expect(symbioticActive(b)).toBe(false);expect(sporesInfo(b).state.zone).toBeNull();
});
test("Halo true reaction, double real dice in Symbiosis; moving spore cube and once-per-turn creature",()=>{
 let b=merge(a,activateSymbiotic(a));
 const roll={target:"Goblin",distance:3,visible:true,trigger:"start",mode:"normal",d1:1,modifier:3,rolls:[7,8]};
 b=merge(b,haloSpore(b,roll));expect(sporesInfo(b).state.last.damage).toBe(15);expect(b.turno_gioco.reaction).toBe(true);expect(()=>haloSpore(b,roll)).toThrow();
 b=round(b);b=merge(b,spreadSpores(b,{position:"Ponte",distance:9}));expect(()=>haloSpore(b,roll)).toThrow();
 const zone={target:"Goblin",owner:"Goblin",inside:true,trigger:"start",mode:"normal",d1:1,modifier:3,rolls:[3,4]};
 b=merge(b,sporeZoneHit(b,zone));expect(sporesInfo(b).state.last.damage).toBe(7);expect(()=>sporeZoneHit(b,zone)).toThrow();
 b=merge(b,changeVitals(b,"damage",56));expect(symbioticActive(b)).toBe(false);expect(sporesInfo(b).state.zone).toBeNull();
});
test("Fungal infestation real death and uses recover on long rest; fungal body condition immunity",()=>{
 let b=merge(a,raiseFungalZombie(a,{target:"Orco",distance:3,type:"humanoid",size:"medium",died:true}));expect(sporesInfo(b).state.zombies[0]).toMatchObject({hp:1,remaining:600});expect(sporesInfo(b).state.infestationUsed).toBe(1);
 expect(fungalBody(b)).toBe(true);expect(()=>addCondition(b,{id:"poison",name:"Avvelenato",mode:"manual"})).toThrow();
 b=merge(b,restGame(b,"lungo"));expect(sporesInfo(b).state.zombies).toEqual([]);expect(sporesInfo(b).state.infestationUsed).toBe(0);
});

test("Fungal body converts real critical to normal damage and not while incapacitated",()=>{
 const {resolveDamageEvent}=require("./advancedClassRules");
 expect(()=>resolveDamageEvent(a,{kind:"melee-hit",amount:17,type:"Contundente",critical:true})).toThrow(/Corpo Fungino/);
 const hit=resolveDamageEvent(a,{kind:"melee-hit",amount:17,type:"Contundente",critical:true,sporeNormalDamage:9});
 expect(hit.damage).toBe(9);expect(hit.patch.pf_attuali).toBe("41");
});
test("Zombie uses owner-verified Schianto +3 and Undead Fortitude +3 actual rolls",()=>{
 const {fungalZombieAttack,fungalZombieDamage}=require("./sporeDruid");
 let b=merge(a,raiseFungalZombie(a,{target:"Orco",distance:3,type:"humanoid",size:"medium",died:true}));
 b=merge(b,fungalZombieAttack(b,{id:1,target:"Nemico",distance:1.5,roll:20,ac:14,rolls:[5,6]}));
 expect(sporesInfo(b).state.last).toMatchObject({outcome:"critical",damage:12,natural:20});
 expect(()=>fungalZombieAttack(b,{id:1,target:"Nemico",distance:1.5,roll:14,ac:14,rolls:[3]})).toThrow();
 b=merge(b,fungalZombieDamage(b,{id:1,damage:6,roll:8}));expect(sporesInfo(b).state.last.fortitude).toMatchObject({dc:11,total:11,success:true});
 b=merge(b,fungalZombieDamage(b,{id:1,damage:2,kind:"radiant"}));expect(sporesInfo(b).state.zombies).toEqual([]);
});
test("Actual weapon attack records necrotic dice and rejects missing rolls",()=>{
 const {recordClassAttack,attackLedger}=require("./combatActions"),{classContext}=require("./classFeatures"),{sandboxCharacter}=require("./classSandbox");
 let b={...sandboxCharacter("Druido",14),sottoclasse:"Circolo delle Spore"};
 b=round(merge(b,activateSymbiotic(b)));
 const source={title:"Manuale del Giocatore",edition:"2014",page:149};
 const wc={edition:"2014",classes:[{name:"Druido",source,progression:[{level:1,label:"Incantesimi"}]}],weapons:[{id:"staff",name:"Bastone Ferrato",source,category:"semplice_mischia",finesse:false,thrown:false,twoHanded:false,damageDice:"1d6",damageType:"contundente"}]};
 const strike=extra=>recordClassAttack(b,classContext(b),wc,{weaponId:"staff",mode:"melee",roll:"normal",outcome:"critical",target:"other",nearbyEnemy:false,...extra});
 expect(()=>strike({})).toThrow(/2d6/);b=merge(b,strike({sporeRolls:[5,4]}));expect(attackLedger(b)[0].sporeDamage).toEqual({dice:2,total:9,type:"necrotico"});
});
