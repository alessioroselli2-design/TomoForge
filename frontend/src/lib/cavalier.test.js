import {markDamageOther,markDisadvantage,markAttackTargets,cavalierInfo,wardingManeuver,ferociousCharge,vigilantDefender,cavalierTraining,saddleEvent} from "./cavalier";
import {recordClassAttack,bonusAttackOptions} from "./combatActions";
import {classContext} from "./classFeatures";
import {nextRound} from "./characterLivingCards";
import {resolveDamageEvent} from "./advancedClassRules";
import {resolveCheck} from "./checkRules";
const a={classe:"Guerriero",sottoclasse:"Cavaliere Errante",livello:18,regolamento:"2014",for:16,des:12,cos:16,sag:10,punti_ferita:80,pf_attuali:50,classe_armatura:16,equipaggiamento:["Mazza"],equipaggiamento_attivo:{main:{card_id:"c",name:"Mazza",type:"weapon"}}};
const w={id:"m",name:"Mazza",category:"semplice_mischia",damageDice:"1d6",damageType:"contundente",source:{edition:"2014"}},catalog={edition:"2014",classes:[{name:"Guerriero",source:{edition:"2014"},progression:[{level:5,label:"Attacco Extra"}]}],weapons:[w]};
const attack=(a,extra={})=>recordClassAttack(a,classContext(a),catalog,{weaponId:w.id,mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false,...extra});
test("Actual melee hit mark, disadvantage within reach, other damage triggers bonus attack next turn",()=>{
 const b={...a,...attack(a,{cavalierMarkTarget:"Orco"})};expect(markDisadvantage(b,{target:"Orco",distance:1.5,attacksOther:true})).toBe(true);
 const c={...b,...markDamageOther(b,{target:"Orco",victim:"A",damage:3,other:true})};expect(markAttackTargets(c)).toHaveLength(0);
 const d={...c,...nextRound(c)};expect(markAttackTargets(d)).toHaveLength(1);expect(bonusAttackOptions(d,classContext(d),catalog).some(r=>r.key==="cavalier-mark")).toBe(true);
 const p=attack(d,{channel:"bonus",bonusFeature:"cavalier-mark",cavalierTarget:"Orco"});
 expect(p.turno_gioco.attacks[0]).toMatchObject({roll:"advantage",damageTotalModifier:12});expect(cavalierInfo({...d,...p}).markAvailable).toBe(2);
});
test("Warding adds CA then applies resistance once when still hit; actual self and ally",()=>{
 const e={amount:21,kind:"melee-hit",type:"Tagliente",reaction:"cavalier-ward",attackTotal:22,cavalierGuardRoll:2};
 expect(resolveDamageEvent(a,e,[],undefined,catalog).damage).toBe(10);expect(resolveDamageEvent(a,{...e,attackTotal:17},[],undefined,catalog).damage).toBe(0);
 const q=wardingManeuver(a,{target:"A",self:false,distance:1.5,visible:true,hit:true,critical:false,attackTotal:18,ac:16,die:3,damage:20},catalog);
 expect(q.damage).toBe(0);
});
test("Hold line and ferocious charge actual; Vigilant Defender one per other turn, weapon dice and speed zero",()=>{
 const b={...a,...attack(a,{channel:"reaction",reactionOutside:true,reactionTrigger:"cavalier-move",cavalierMove:1.5,cavalierWithin:true})};
 expect(b.turno_gioco.attacks[0].targetSpeedZero).toBe(true);
 expect(ferociousCharge(b,{index:0,target:"A",straight:true,distance:3,save:10,outside:true,turnOwner:"A"}).turno_gioco.cavalierCharges[0].prone).toBe(true);
 const e={weaponId:w.id,target:"A",turnOwner:"A",trigger:"move",visible:true,withinReach:true,moved:1.5,normalReactionUsed:false,natural:15,ac:18,weaponRolls:[5]},p=vigilantDefender(a,e,catalog);
 expect(p.turno_gioco.vigilantDefender[0]).toMatchObject({damage:8,speedZero:true});expect(p.turno_gioco.reaction).toBe(false);expect(()=>vigilantDefender({...a,...p},e,catalog)).toThrow();
 expect(saddleEvent(a,{event:"mount",speed:9}).cavaliere_errante_gioco.lastSaddle.remaining).toBe(7.5);
 const c={...a,...cavalierTraining(a,{kind:"skill",name:"Intuizione"})};expect(resolveCheck(c,{kind:"skill",skill:"Intuizione",roll:10}).total).toBe(16);
});
