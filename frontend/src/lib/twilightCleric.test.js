import {twilightState,activateTwilightSanctuary,twilightGrant,twilightCover,vigilBlessing,twilightFlight,twilightFlightInfo,shareEyes} from "./twilightCleric";
import {nextRound} from "./characterLivingCards";
import {restGame,changeVitals} from "./characterPlay";
import {resolveCheck} from "./checkRules";
import {combatArmorClass} from "./warMagic";
import {classFeatures,featurePool} from "./classFeatures";
const a={classe:"Chierico",sottoclasse:"Dominio del Crepuscolo",livello:17,regolamento:"2014",for:10,des:14,cos:14,sag:16,car:10,punti_ferita:90,pf_attuali:50,classe_armatura:16,velocita:"9 m",slot_incantesimi:[{livello:1,totale:4,usati:0}]};
test("Sanctuary spends channel, grants actual end-turn temp HP no stacking, expires and grants cover automatically",()=>{
 const b={...a,...activateTwilightSanctuary(a)},f=classFeatures(a).find(r=>r.id==="channel");
 expect(featurePool(b,f).available).toBe(featurePool(a,f).available-1);expect(twilightCover(b)).toBe(2);expect(combatArmorClass(b)).toBe(18);
 expect(resolveCheck(b,{kind:"save",ability:"des",roll:10}).total).toBe(14);
 const e={self:true,endTurn:true,kind:"temporary",die:4,replace:true},p=twilightGrant(b,e),c={...b,...p};
 expect(p.pf_temporanei).toBe("21");expect(()=>twilightGrant(c,e)).toThrow();
 expect(twilightGrant({...c,...nextRound(c)},{...e,die:1,replace:false}).pf_temporanei).toBe("21");
 expect(twilightCover({...c,...changeVitals(c,"damage",150)})).toBe(0);
 let d=c;for(let i=0;i<10;i++)d={...d,...nextRound(d)};expect(twilightState(d).aura).toBe(0);
});
test("Vigil initiative advantage used once; Steps of Night uses total proficiency and duration",()=>{
 let b={...a,...vigilBlessing(a,{self:true})};
 const r=resolveCheck(b,{kind:"initiative",roll:3,second:16});expect(r.die).toBe(16);expect(r.patch.crepuscolo_gioco.vigil).toBeNull();
 b={...a,...twilightFlight(a,{lighting:"dark"})};expect(twilightFlightInfo(b)).toMatchObject({walking:9,active:10,available:5,total:6});
 expect(()=>twilightFlight(a,{lighting:"bright"})).toThrow();
 const c={...b,...restGame(b,"lungo")};expect(twilightFlightInfo(c)).toMatchObject({active:0,available:6});
});
test("Eyes of Night requires willing visible creatures, range, wisdom cap, reuse with slot",()=>{
 const targets=[{name:"Alleato",distance:3,visible:true,willing:true}],b={...a,...shareEyes(a,{targets})};
 expect(twilightState(b)).toMatchObject({eyes:600,eyesUsed:true,eyeTargets:["Alleato"]});
 const c={...b,...nextRound(b)};expect(()=>shareEyes(c,{targets})).toThrow();
 expect(shareEyes(c,{targets,slot:"0"}).slot_incantesimi[0].usati).toBe(1);
 expect(()=>shareEyes(a,{targets:[{...targets[0],distance:4}]})).toThrow();
});
