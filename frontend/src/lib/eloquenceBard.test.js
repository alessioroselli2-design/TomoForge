import {unsettlingWords,unsettlingPending,resolveUnsettlingWords,universalSpeech,eloquenceState,eloquenceInfo} from "./eloquenceBard";
import {resolveCheck} from "./checkRules";
import {grantBardInspiration,useBardInspiration,inspirationState,inspirationInfo,infectiousAvailable,infectiousInspiration} from "./bardInspiration";
import {nextRound} from "./characterLivingCards";
import {restGame} from "./characterPlay";
const a={classe:"Bardo",sottoclasse:"Collegio dell'Eloquenza",livello:14,regolamento:"2014",for:12,des:16,cos:14,int:12,sag:12,car:18,classe_armatura:15,punti_ferita:60,pf_attuali:50,competenze:["Inganno","Persuasione"],slot_incantesimi:[{livello:1,totale:4,usati:0,recupero:"lungo"}]};
const grant={target:"A",distance:18,hears:true,otherCreature:true,noExistingDie:true};
const useDie={target:"A",kind:"check",baseTotal:10,beforeOutcome:true,dc:15};
test("Silver Tongue floors only Deception and Persuasion actual ability checks",()=>{
 expect(resolveCheck(a,{kind:"skill",skill:"Inganno",roll:2}).total).toBe(19);
 expect(resolveCheck(a,{kind:"skill",skill:"Persuasione",roll:1}).die).toBe(10);
 expect(resolveCheck(a,{kind:"skill",skill:"Atletica",roll:2}).die).toBe(2);
 expect(resolveCheck({...a,sottoclasse:"Collegio del Valore"},{kind:"skill",skill:"Inganno",roll:2}).die).toBe(2);
});
test("Unsettling Words pays actual die, bonus action then next save only before next turn",()=>{
 const b={...a,...unsettlingWords(a,{target:"A",distance:18,visible:true,roll:7})};
 expect(inspirationInfo(b).pool.available).toBe(3);expect(b.turno_gioco.bonus).toBe(true);
 expect(unsettlingPending(b).die).toBe(7);
 expect(()=>resolveUnsettlingWords(b,{target:"B",total:14,dc:12})).toThrow();
 const c={...b,...resolveUnsettlingWords(b,{target:"A",total:14,dc:12})};
 expect(eloquenceState(c).lastWords).toMatchObject({total:7,success:false});
 expect(unsettlingPending(c)).toBeNull();expect(unsettlingPending({...b,...nextRound(b)})).toBeNull();
 expect(()=>unsettlingWords(a,{target:"A",distance:19,visible:true,roll:7})).toThrow();
});
test("Unfailing Inspiration retains die for failed confirmed checks including unknown DC",()=>{
 const b={...a,...grantBardInspiration(a,grant)};
 const c={...b,...useBardInspiration(b,{...useDie,roll:3})};
 expect(inspirationState(c).grants).toHaveLength(1);
 expect(inspirationState(c).last).toMatchObject({total:13,success:false,retained:true});
 expect(()=>useBardInspiration(b,{...useDie,roll:3,dc:""})).toThrow();
 expect(useBardInspiration(b,{...useDie,roll:3,dc:"",actualOutcome:"failure"}).ispirazione_bardica_gioco.grants).toHaveLength(1);
 expect(useBardInspiration(c,{...useDie,roll:6}).ispirazione_bardica_gioco.grants).toHaveLength(0);
});
test("Infectious Inspiration consumes own reaction and separate CHA pool only on actual successful recipient in range",()=>{
 const b={...a,...grantBardInspiration(a,grant)};
 const c={...b,...useBardInspiration(b,{...useDie,roll:6})};
 expect(infectiousAvailable(c).trigger).toBe("A");
 const input={...grant,target:"B",triggerDistance:18};
 expect(()=>infectiousInspiration(c,{...input,triggerDistance:19})).toThrow();
 expect(()=>infectiousInspiration(c,{...input,target:"A"})).toThrow();
 const d={...c,...infectiousInspiration(c,input)};
 expect(d.turno_gioco.reaction).toBe(true);
 expect(inspirationInfo(d).pool.available).toBe(3);expect(eloquenceInfo(d,"infectious-inspiration").pool.available).toBe(3);
 expect(inspirationState(d).grants[0]).toMatchObject({target:"B",unfailing:true});
 expect(infectiousAvailable(d)).toBeNull();expect(infectiousAvailable({...c,...nextRound(c)})).toBeNull();
});
test("Universal Speech uses one long-rest free action then actual spell slot, distinct targets and timed effect",()=>{
 const b={...a,...universalSpeech(a,{targets:[{name:"A",distance:18},{name:"B",distance:4}]})};
 expect(eloquenceState(b).speech).toHaveLength(2);expect(eloquenceInfo(b,"universal-speech").pool.available).toBe(0);
 const c={...b,...nextRound(b)};
 expect(eloquenceState(c).speech[0].rounds).toBe(599);
 expect(()=>universalSpeech(c,{targets:[{name:"C",distance:1}]})).toThrow();
 const d={...c,...universalSpeech(c,{targets:[{name:"C",distance:1}],slot:"0"})};
 expect(d.slot_incantesimi[0].usati).toBe(1);expect(eloquenceState(d).speech).toHaveLength(3);
 const e={...d,...restGame(d,"lungo")};expect(eloquenceState(e).speech).toEqual([]);expect(eloquenceInfo(e,"universal-speech").pool.available).toBe(1);
});
