import {applyClassFeature,classFeatures,featurePool,multiclassComposition} from "./classFeatures";
import {checkRollMode,resolveCheck} from "./checkRules";
import {resolveDamageEvent} from "./advancedClassRules";
import {dodgeActive,reconcileDodgePatch,patientDefenseHealAvailable,dodgeActionHealAvailable,recordDodgeAction} from "./dodgeRules";
import {dwarvenDodge} from "./racialTalentRules";
import {nextRound,addCondition,endEffect} from "./characterLivingCards";
import {turnState} from "./turnActions";
// Basic Rules 2014, Monk Patient Defense; Combat Dodge:
// https://www.dndbeyond.com/sources/dnd/basic-rules-2014/classes
// https://www.dndbeyond.com/sources/dnd/basic-rules-2014/combat
const base={...multiclassComposition([{classe:"Guerriero",livello:3,sottoclasse:"Campione"},{classe:"Monaco",livello:2}]),for:16,des:16,cos:14,int:12,sag:16,car:10,velocita:"9 m",punti_ferita:40,pf_attuali:24,classe_armatura:15,razza:"Nano delle Colline",talenti:["Tempra Nanica"]};
const activate=a=>({...a,...applyClassFeature(a,"ki",{choice:"Difesa Paziente"})});
const ki=a=>featurePool(a,classFeatures(a).find(f=>f.id==="ki"));
test("Patient Defense spends one class Ki and only bonus; Dexterity save advantage and actual visible incoming attack mode until next turn",()=>{
 const a=activate(base);expect(ki(a)).toMatchObject({available:1,total:2});
 expect(turnState(a)).toMatchObject({bonus:true,action:false,dodge:true,patientDefense:true});
 expect(dodgeActive(a)).toBe(true);
 expect(checkRollMode(a,{kind:"save",ability:"des"}).mode).toBe("advantage");
 expect(checkRollMode(a,{kind:"save",ability:"des",externalMode:"disadvantage"}).mode).toBe("normal");
 expect(checkRollMode(a,{kind:"save",ability:"cos"}).mode).toBe("normal");
 expect(resolveCheck(a,{kind:"save",ability:"des",roll:4,second:16}).selected).toBe(16);
 const event={amount:5,kind:"visible-hit",type:"Tagliente"};
 expect(()=>resolveDamageEvent(a,event)).toThrow(/Schivare/);
 expect(()=>resolveDamageEvent(a,{...event,incomingAttackMode:"normal"})).toThrow(/svantaggio/);
 expect(resolveDamageEvent(a,{...event,incomingAttackMode:"disadvantage"}).damage).toBe(5);
 expect(resolveDamageEvent(a,{...event,incomingAttackMode:"normal",incomingOtherAdvantage:true}).damage).toBe(5);
 expect(resolveDamageEvent(a,{...event,kind:"unseen-hit"}).damage).toBe(5);
 const next={...a,...nextRound(a)};expect(dodgeActive(next)).toBe(false);expect(checkRollMode(next,{kind:"save",ability:"des"}).mode).toBe("normal");
 expect(()=>activate({...base,...multiclassComposition([{classe:"Guerriero",livello:4},{classe:"Monaco",livello:1}])})).toThrow();
});
test("Dodge benefit permanently ends this turn on actual zero speed/incapacity, and loses nothing for an unseen attack",()=>{
 const a=activate(base);
 const restrained=addCondition(a,{id:"restr",name:"Trattenuto",mode:"manual",rounds:null,note:"",duration_label:"Finché dura"});
 const b={...a,...reconcileDodgePatch(a,restrained)};
 expect(dodgeActive(b)).toBe(false);expect(turnState(b).dodge).toBe(false);expect(turnState(b).patientDefense).toBe(true);
 const c={...b,...endEffect(b,"restr")};expect(dodgeActive(c)).toBe(false);
 expect(dodgeActive({...a,pf_attuali:0})).toBe(false);
 expect(dodgeActive({...a,velocita:"0 m"})).toBe(false);
 expect(dodgeActive({...a,velocita:"0 m, nuoto 9 m"})).toBe(true);
});
test("Dwarf multiclass may heal from the actual Patient Defense once without consuming ordinary action; regular Dodge remains distinct",()=>{
 const a=activate(base);expect(patientDefenseHealAvailable(a)).toBe(true);
 const patch=dwarvenDodge(a,{classId:"fighter",roll:6,usePatientDefense:true}),b={...a,...patch};
 expect(b.pf_attuali).toBe("32");expect(b.dadi_vita_spesi.fighter).toBe(1);
 expect(turnState(b)).toMatchObject({action:false,bonus:true,patientDefenseHealed:true,dodge:true});
 expect(patientDefenseHealAvailable(b)).toBe(false);
 expect(()=>dwarvenDodge(b,{classId:"fighter",roll:6,usePatientDefense:true})).toThrow();
 const c={...b,...dwarvenDodge(b,{classId:"monk",roll:4})};
 expect(turnState(c)).toMatchObject({action:true,bonus:true,dodgeAction:true});
 expect(c.dadi_vita_spesi).toMatchObject({fighter:1,monk:1});
 expect(dodgeActive(c)).toBe(true);
});

test("Ordinary Dodge action is also tracked; Dwarven Fortitude consumes its own existing Dodge receipt once",()=>{
 const a={...base,...recordDodgeAction(base)};
 expect(turnState(a)).toMatchObject({action:true,dodgeAction:true,dodge:true});
 expect(dodgeActionHealAvailable(a)).toBe(true);
 const b={...a,...dwarvenDodge(a,{classId:"fighter",roll:6,useDodgeAction:true})};
 expect(b.pf_attuali).toBe("32");expect(turnState(b).dodgeActionHealed).toBe(true);
 expect(()=>dwarvenDodge(b,{classId:"fighter",roll:6,useDodgeAction:true})).toThrow();
 expect(dodgeActive(b)).toBe(true);
});

test("A temporary obligation not to move does not reduce speed to zero, but real restraint still ends Dodge",()=>{
 const a=activate(base),blocked={...a,turno_gioco:{...turnState(a),confusionTurnEnded:true}};
 expect(dodgeActive(blocked)).toBe(true);
 const restraint=addCondition(blocked,{id:"r2",name:"Trattenuto",mode:"manual",rounds:null,note:"",duration_label:"Finché dura"});
 expect(dodgeActive({...blocked,...restraint})).toBe(false);
});
