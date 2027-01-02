import {fathomlessInfo,tentacleAttack,guardianCoil,fathomlessPlunge} from "./fathomlessPatron";
import {resolveDamageEvent} from "./advancedClassRules";
import {activateSpell,nextRound,knownSpell,grantedFreeSpell,activeEffects} from "./characterLivingCards";
import {changeVitals,restGame,pendingConcentration} from "./characterPlay";
const a={classe:"Warlock",sottoclasse:"L'Insondabile",livello:14,regolamento:"2014",car:18,cos:14,punti_ferita:80,pf_attuali:50,slot_incantesimi:[{livello:5,totale:3,usati:0,recupero:"breve",origine:"tf:pact"}]};
const card={name:"Tentacoli neri di Evard",id:"evard",type:"spell",attributes:{livello:4,tempo_lancio:"1 azione",durata:"1 minuto",concentrazione:"Sì"}};
const catalog={edition:"2014",baseSpells:[card],baseSpellAccess:[{name:card.name,spellLevel:4,classes:["wizard"]}]};
const merge=(a,p)=>({...a,...p}),round=a=>merge(a,nextRound(a));
test("Tentacle summon uses true bonus and PB, actual hit cold and speed penalty; independent guardian reaction",()=>{
 const p=tentacleAttack(a,{create:true,position:"A",distance:18,visible:true,target:"Orco",targetDistance:3,natural:20,ac:18,roll:20});
 let b=merge(a,p);expect(p.turno_gioco.bonus).toBe(true);expect(fathomlessInfo(b)).toMatchObject({available:4,dice:2,state:{tentacle:{remaining:10},last:{damage:20,speedPenalty:3}}});
 expect(()=>tentacleAttack(b,{create:true,position:"B",distance:1,visible:true})).toThrow();
 const q=resolveDamageEvent(b,{amount:21,kind:"other",type:"Fuoco",reaction:"guardian-coil",coilDistance:3,coilRoll:12});
 expect(q.damage).toBe(9);expect(q.patch.pf_attuali).toBe("41");expect(q.patch.turno_gioco.reaction).toBe(true);
 b=round(merge(b,q.patch));expect(fathomlessInfo(b).state.tentacle.remaining).toBe(9);
 expect(resolveDamageEvent(b,{amount:11,kind:"other",type:"Freddo"}).damage).toBe(5);
 const moved=tentacleAttack(b,{create:false,position:"B",move:9,target:"",targetDistance:""});expect(moved.patrono_insondabile_gioco.tentacle.position).toBe("B");
 const ally=guardianCoil(b,{target:"A",self:false,distance:3,visible:true,received:true,damage:10,roll:7});expect(ally.damage).toBe(3);
});
test("Evard granted by actual class level, free cast uses pool, temp HP and damage concentration protection",()=>{
 expect(knownSpell(a,card,{catalog})).toBe(true);expect(grantedFreeSpell(a,card,{catalog}).available).toBe(1);
 const p=activateSpell(a,card,{catalog,id:"evard-1",slot:"free",specialCast:true,freeFeature:"grasping-tentacles"});
 const b=merge(a,p);expect(p.pf_temporanei).toBe("14");expect(p.slot_incantesimi).toBeUndefined();expect(activeEffects(b)[0]).toMatchObject({fathomlessEvard:true,concentration:true});
 expect(grantedFreeSpell(b,card,{catalog}).available).toBe(0);
 expect(pendingConcentration(merge(b,changeVitals(b,"damage",18)))).toEqual([]);
});
test("Immersione teleports actual named willing creatures within range, short rest restores use",()=>{
 const p=fathomlessPlunge(a,{destination:"Lago",miles:1,known:true,waterSize:true,guests:[{name:"A",distance:9,willing:true}]});
 expect(p.turno_gioco.action).toBe(true);expect(p.patrono_insondabile_gioco.lastPlunge.guests).toEqual(["A"]);
 const b=merge(a,p);expect(()=>fathomlessPlunge(round(b),{destination:"Lago",miles:1,known:true,waterSize:true})).toThrow();
 expect(fathomlessInfo(merge(b,restGame(b,"breve"))).state.plungeUsed).toBe(false);
});
