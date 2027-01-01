import {psiWarriorInfo,psiWarriorState,psiField,psiStrike,telekineticThrust,telekineticMovement,psiLeap,guardedMind,bulwarkOfForce,telekineticMaster,psiMasterPending,recoverPsiWarrior} from "./psiWarrior";
import {recordClassAttack,bonusAttackOptions} from "./combatActions";
import {classContext} from "./classFeatures";
import {restGame} from "./characterPlay";
import {nextRound} from "./characterLivingCards";
import {resolveDamageEvent} from "./advancedClassRules";
import {resolveCheck} from "./checkRules";
import {combatArmorClass} from "./warMagic";
const a={classe:"Guerriero",sottoclasse:"Guerriero Psionico",livello:18,regolamento:"2014",for:16,des:12,cos:14,int:16,punti_ferita:80,pf_attuali:50,classe_armatura:16,velocita:"9 m",equipaggiamento:["Mazza"]};
const w={id:"m",name:"Mazza",category:"semplice_mischia",damageDice:"1d6",damageType:"contundente",source:{edition:"2014"}},spell={id:"s",type:"spell",name:"Telecinesi",attributes:{livello:5,tempo_lancio:"1 azione",durata:"10 minuti",concentrazione:"Sì"}};
const catalog={edition:"2014",classes:[{name:"Guerriero",source:{edition:"2014"},progression:[{level:5,label:"Attacco Extra"}]}],weapons:[w],baseSpells:[spell]};
test("Independent psionic resources, actual incoming protective reduction, short/long recharge",()=>{
 expect(psiWarriorInfo(a)).toMatchObject({available:12,die:12});
 const p=resolveDamageEvent(a,{amount:21,kind:"melee-hit",type:"Tagliente",reaction:"psi-field",psiFieldRoll:8});expect(p.damage).toBe(10);expect(p.patch.pf_attuali).toBe("40");expect(psiWarriorInfo({...a,...p.patch}).available).toBe(11);
 const b={...a,...p.patch,...nextRound({...a,...p.patch})};expect(psiWarriorInfo({...b,...recoverPsiWarrior(b)}).available).toBe(12);
 expect(psiWarriorInfo({...b,...restGame(b,"lungo")}).available).toBe(12);
});
test("Actual weapon hit and damage uses psi die, thrust saving throw, free move and leap",()=>{
 const b={...a,...recordClassAttack(a,classContext(a),catalog,{weaponId:w.id,mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false})};
 const p=psiStrike(b,{index:0,target:"Orco",distance:9,roll:10,damageDealt:true}),c={...b,...p};expect(p.turno_gioco.psiWarriorStrike.damage).toBe(13);
 expect(telekineticThrust(c,{target:"Orco",save:10,choice:"move",distance:3}).turno_gioco.psiWarriorThrust.moved).toBe(3);
 const m={target:"Cassa",type:"object",size:"large",distance:9,move:9,visible:true,loose:true,space:true};
 const q=telekineticMovement(a,m);expect(psiWarriorInfo({...a,...q}).available).toBe(12);expect(psiWarriorInfo({...a,...q,...nextRound({...a,...q}),...telekineticMovement({...a,...q,...nextRound({...a,...q})},m)}).available).toBe(11);
 expect(psiLeap(a).turno_gioco.psiWarriorLeap).toBe(18);
});
test("Guarded Mind actual conditions, Bulwark self cover and Telekinesis free/bonus attack",()=>{
 const b={...a,effetti_attivi:[{id:"f",name:"Spaventato",kind:"condition",concentration:false,mode:"manual",remaining_rounds:null,note:"",duration_label:""}]};
 expect(guardedMind(b).effetti_attivi).toEqual([]);const p=bulwarkOfForce(a,{targets:[{name:"Me stesso",self:true}]});expect(combatArmorClass({...a,...p})).toBe(18);expect(resolveCheck({...a,...p},{kind:"save",ability:"des",roll:10}).total).toBe(13);
 const q=telekineticMaster(a,catalog),c={...a,...q};expect(psiWarriorState(c).master).toBe(true);expect(psiMasterPending(c)).toBe(true);expect(bonusAttackOptions(c,classContext(c),catalog).some(r=>r.key==="psi-master")).toBe(true);
});

test("Telekinesis through Psi Warrior respects restrictions of a multiclass character",()=>{
 const {applyClassFeature}=require("./classFeatures"),{consumeTurnAction}=require("./turnActions");
 const b={...a,livello:19,livelli_classi:[{classe:"Guerriero",livello:18,sottoclasse:"Guerriero Psionico"},{classe:"Barbaro",livello:1}]};
 const raging={...b,...applyClassFeature(b,"rage",{})};
 expect(()=>telekineticMaster(raging,catalog)).toThrow(/Maestro della Telecinesi/);
 const bonusSpell={...b,...consumeTurnAction(b,"bonus",{spell:true,cantrip:false,spendsSlot:false,ruleset:"2014"})};
 expect(()=>telekineticMaster(bonusSpell,catalog)).toThrow(/Maestro della Telecinesi/);
 expect(psiWarriorState(b).master).toBe(false);
});
