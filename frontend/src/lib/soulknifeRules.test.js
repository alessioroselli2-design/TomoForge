import {soulknifeState,psiDie,psiPool,recoverPsi,psychicWhispers,endPsychicConnection,psychicBlade,psychicBonusAvailable,homingStrike,psychicTeleport,psychicVeil,psychicVeilActive,endPsychicVeil,rendMindCandidates,rendMind,rendMindRepeat} from "./soulknifeRules";
import {resolveCheck} from "./checkRules";
import {recordClassAttack,bonusAttackOptions,sneakCandidates} from "./combatActions";
import {classContext,applyClassFeature} from "./classFeatures";
import {weaponAttackProfile} from "./weaponAttackRules";
import {nextRound} from "./characterLivingCards";
import {restGame} from "./characterPlay";
const a={classe:"Ladro",sottoclasse:"Lama Spirituale",livello:17,regolamento:"2014",for:10,des:18,cos:14,int:12,sag:16,car:10,punti_ferita:100,pf_attuali:50,competenze_abilita:["Percezione"]};
const source={edition:"2014"},catalog={edition:"2014",classes:[{name:"Ladro",source,progression:[{level:1,label:"Attacco Furtivo"}]}],weapons:[]};
const input={weaponId:"tf:psychic-blade",mode:"ranged",rangeBand:"normal",psychicDistance:18,psychicHand:"main",psychicTarget:"Orco",roll:"advantage",outcome:"hit",target:"other",nearbyEnemy:false,targetCreature:true};
test("Psionic energy scales with rogue level and total proficiency; actual once-per-rest recovery",()=>{
 expect(psiDie(a)).toBe(12);expect(psiDie({...a,livello:3})).toBe(6);expect(psiDie({...a,livello:5})).toBe(8);expect(psiDie({...a,livello:11})).toBe(10);expect(psiPool(a).pool.total).toBe(12);
 const b={...a,...psychicWhispers(a,{targets:[{name:"Alleato",visible:true,speaksLanguage:true}],die:3})};expect(psiPool(b).pool.available).toBe(12);expect(soulknifeState(b).whispers.rounds).toBe(1800);
 const c={...b,...nextRound(b)},d={...c,...psychicWhispers(c,{targets:[{name:"Alleato",visible:true,speaksLanguage:true}],die:2})};expect(psiPool(d).pool.available).toBe(11);
 const e={...d,...recoverPsi(d)};expect(psiPool(e).pool.available).toBe(12);expect(psiPool(e,"psi-recovery").pool.available).toBe(0);
 expect(soulknifeState({...e,...endPsychicConnection(e,"Alleato")}).whispers).toBeNull();expect(psiPool({...e,...restGame(e,"breve")},"psi-recovery").pool.available).toBe(1);
});
test("Psi-Bolstered Knack only real failed proficient check and die spent only if succeeds",()=>{
 const b={...a,livello:3};const x={kind:"skill",skill:"Percezione",roll:3,psychicKnack:{die:4,dc:10}};
 const success=resolveCheck(b,x);expect(success.total).toBe(12);expect(psiPool({...b,...success.patch}).pool.available).toBe(3);
 const fail=resolveCheck(b,{...x,psychicKnack:{die:1,dc:15}});expect(psiPool({...b,...fail.patch}).pool.available).toBe(4);
 expect(()=>resolveCheck(b,{...x,skill:"Natura"})).toThrow();expect(()=>resolveCheck(b,{...x,roll:20})).toThrow();
});
test("Psychic blade is a real 1d6 finesse thrown weapon, second bonus 1d4 plus modifier and other hand; no long range",()=>{
 const blade=psychicBlade(a);expect(blade).toMatchObject({damageDice:"1d6",damageType:"psichico",thrown:true,finesse:true});
 const p=recordClassAttack(a,classContext(a),catalog,input),b={...a,...p};expect(p.turno_gioco.attacks[0]).toMatchObject({psychicBlade:true,psychicHand:"main",psychicTarget:"Orco",damageFormula:"1d6+4 psichico"});
 expect(sneakCandidates(b)).toHaveLength(1);expect(psychicBonusAvailable(b,catalog)).toBe(true);
 expect(bonusAttackOptions(b,classContext(b),catalog).some(r=>r.key==="psychic-blade")).toBe(true);
 const second=recordClassAttack(b,classContext(b),catalog,{...input,psychicHand:"off",channel:"bonus",bonusFeature:"psychic-blade"});
 expect(second.turno_gioco.attacks[1]).toMatchObject({psychicBlade:true,psychicHand:"off",damageFormula:"1d4+4 psichico"});
 expect(()=>recordClassAttack(b,classContext(b),catalog,{...input,channel:"bonus",bonusFeature:"psychic-blade"})).toThrow();
 expect(()=>recordClassAttack(a,classContext(a),catalog,{...input,psychicDistance:19})).toThrow();
 expect(()=>recordClassAttack(a,classContext(a),catalog,{...input,rangeBand:"long"})).toThrow();
 expect(weaponAttackProfile(a,blade,{mode:"melee",outcome:"critical",bonusFeature:"psychic-blade"},catalog).diceCount).toBe(2);
});
test("Homing Strike spends only if converts a genuine miss; actual attack becomes hit",()=>{
 const miss={...input,roll:"normal",outcome:"miss",naturalRoll:5,psychicHoming:{die:6,ac:20}};
 const p=recordClassAttack(a,classContext(a),catalog,miss);expect(p.turno_gioco.attacks[0].outcome).toBe("hit");expect(psiPool({...a,...p}).pool.available).toBe(11);expect(p.turno_gioco.attacks[0].psychicHoming).toMatchObject({success:true,total:21});
 const q=recordClassAttack(a,classContext(a),catalog,{...miss,psychicHoming:{die:2,ac:20}});expect(q.turno_gioco.attacks[0].outcome).toBe("miss");expect(psiPool({...a,...q}).pool.available).toBe(12);
 expect(homingStrike(a,{natural:1,modifier:10,ac:10,die:12,initialOutcome:"miss"}).success).toBe(false);
});
test("Teleport spends die, veil free then paid, actual attack damage ends invisibility",()=>{
 const p=psychicTeleport(a,{die:4,distance:12,visible:true,unoccupied:true});expect(psiPool({...a,...p}).pool.available).toBe(11);expect(()=>psychicTeleport(a,{die:4,distance:13,visible:true,unoccupied:true})).toThrow();
 const b={...a,...psychicVeil(a)},c={...b,...nextRound(b)};expect(psychicVeilActive(c)).toBe(true);expect(psiPool(c).pool.available).toBe(12);
 const d={...c,...recordClassAttack(c,classContext(c),catalog,{...input,roll:"normal",outcome:"miss",naturalRoll:2})};expect(psychicVeilActive(d)).toBe(true);expect(d.turno_gioco.attacks[0].roll).toBe("advantage");
 const e={...c,...recordClassAttack(c,classContext(c),catalog,{...input,veilDamageDealt:true})};expect(psychicVeilActive(e)).toBe(false);
 const f={...c,...endPsychicVeil(c,{dismiss:true})},g={...f,...psychicVeil(f)};expect(psiPool(g).pool.available).toBe(11);
});
test("Rend Mind only after real Psychic Blade Sneak Attack, actual Wisdom save and repeat, first use free",()=>{
 const b={...a,...recordClassAttack(a,classContext(a),catalog,input)};expect(rendMindCandidates(b)).toHaveLength(0);
 const c={...b,...applyClassFeature(b,"sneak",{attack:0,catalog})};const d={...c,...rendMind(c,{index:0,save:10})};expect(soulknifeState(d).lastRend).toMatchObject({target:"Orco",dc:18,success:false});expect(soulknifeState(d).stunned).toHaveLength(1);expect(psiPool(d).pool.available).toBe(12);expect(rendMindCandidates(d)).toHaveLength(0);
 const e={...d,...rendMindRepeat(d,{target:"Orco",save:18,endTurn:true})};expect(soulknifeState(e).stunned).toHaveLength(0);
 const f={...d,...nextRound(d)},g={...f,...recordClassAttack(f,classContext(f),catalog,input)},h={...g,...applyClassFeature(g,"sneak",{attack:0,catalog})};expect(psiPool({...h,...rendMind(h,{index:0,save:20})}).pool.available).toBe(9);
});
