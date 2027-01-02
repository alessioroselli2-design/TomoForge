import {chronurgyInfo,chronalShift,convergentFuture,momentaryStasis,damageStasis,releaseChronurgyBead,chronurgyState} from "./chronurgyRules";
import {gravityInfo,gravityEffect,adjustDensity,violentAttraction,eventHorizon,horizonTargetStart,gravityWell,gravityState} from "./gravityRules";
import {resolveCheck,checkRollMode} from "./checkRules";
import {nextRound,activeEffects,castChronurgyBead,activateSpell,chronurgyBeadPlan,endEffect} from "./characterLivingCards";
import {restGame,changeVitals} from "./characterPlay";
import {turnState} from "./turnActions";
import {jumpPlan} from "./movementRules";
const source={edition:"2014",title:"Manuale del Giocatore",page:231};
const detect={id:"reference:detect",referenceOnly:true,reference_ids:["detect"],name:"Individuazione del Magico",type:"spell",source,attributes:{livello:1,tempo_lancio:"1 azione",durata:"Concentrazione, fino a 10 minuti",concentrazione:"Sì"}};
const catalog={edition:"2014",classes:[{name:"Mago",source,progression:[{level:1,label:"Incantesimi"}]}],baseSpells:[detect],baseSpellAccess:[{name:detect.name,spellLevel:1,classes:["wizard"],coreIndexed:true}]};
const base={classe:"Mago",sottoclasse:"Magia della Cronurgia",livello:14,regolamento:"2014",for:10,des:14,cos:14,int:18,sag:12,car:10,punti_ferita:60,pf_attuali:60,pf_temporanei:0,velocita:"9 m",slot_incantesimi:[{livello:1,totale:4,usati:0},{livello:3,totale:2,usati:0},{livello:5,totale:2,usati:0}],incantesimi:[{nome:detect.name,reference_id:"detect",classe_incantatrice:"wizard",livello_incantesimo:1,preparato:true}]};
const grav={...base,sottoclasse:"Magia della Graviturgia"},merge=(a,p)=>({...a,...p}),opt={catalog,sourceRefs:[],slot:0,id:"spell-cast",componentsProvided:true};
test("class-level gate and initiative bonus use INT, including multiclass total",()=>{
 const a={...base,livello:7,livelli_classi:[{classe:"Mago",livello:2,sottoclasse:base.sottoclasse},{classe:"Guerriero",livello:5,sottoclasse:""}]};
 expect(chronurgyInfo(a)).toMatchObject({level:2,dc:15,mod:4});
 const result=resolveCheck(a,{kind:"initiative",roll:10});expect(result.total).toBe(16);expect(result.parts).toContainEqual({label:"Consapevolezza Temporale",value:4});
 expect(()=>momentaryStasis(a,{target:"Orco",size:"medium",visible:true,dist:5,saveTotal:10})).toThrow();
});
test("chronal reaction forces second result after success or failure, twice per long rest, real checks",()=>{
 const first=chronalShift(base,{kind:"attack",target:"Orco",self:false,visible:true,dist:9,original:18,reroll:1,bonus:4,dc:15,afterOutcome:true});
 expect(first.result).toMatchObject({previous:"success",outcome:"failure",total:5});
 let a=merge(base,first.patch);expect(turnState(a).reaction).toBe(true);
 expect(()=>chronalShift(a,{kind:"save",self:true,original:4,reroll:18,bonus:3,dc:15,afterOutcome:true})).toThrow();
 a=merge(a,nextRound(a));const second=resolveCheck(a,{kind:"ability",ability:"int",roll:2,dc:15,checkFeature:"chrono-shift",featureRoll:17});expect(second.total).toBe(21);a=merge(a,second.patch);expect(chronurgyState(a).shiftUsed).toBe(2);
 expect(chronurgyState(merge(a,restGame(a,"breve"))).shiftUsed).toBe(2);expect(chronurgyState(merge(a,restGame(a,"lungo"))).shiftUsed).toBe(0);
});
test("momentary stasis computes wizard DC, tracks actual duration/early damage",()=>{
 expect(()=>momentaryStasis(base,{target:"Orco",size:"huge",visible:true,dist:10,saveTotal:10})).toThrow();
 let a=merge(base,momentaryStasis(base,{target:"Orco",size:"large",visible:true,dist:18,saveTotal:14}));expect(chronurgyState(a).stasis).toHaveLength(1);expect(turnState(a).action).toBe(true);
 a=merge(a,nextRound(a));expect(chronurgyState(a).stasis).toHaveLength(1);expect(chronurgyState(merge(a,nextRound(a))).stasis).toEqual([]);
 expect(()=>damageStasis(a,"Orco",0)).toThrow();expect(chronurgyState(merge(a,damageStasis(a,"Orco",1))).stasis).toEqual([]);
});
test("convergent future replaces die, actual exhaustion and long rest only",()=>{
 let a=merge(base,convergentFuture(base,{kind:"attack",self:false,target:"Orco",visible:true,dist:18,original:17,bonus:7,dc:16,choice:"failure"}).patch);
 expect(chronurgyState(a).lastConvergence.die).toBe(8);expect(a.indebolimento).toBe("1");
 expect(chronurgyState(merge(a,restGame(a,"breve"))).fatigue).toBe(1);
 expect(chronurgyState(merge(a,restGame(a,"lungo",[],{foodAndWater:true}))).fatigue).toBe(0);
 a={...base,indebolimento:"5"};const p=convergentFuture(a,{kind:"save",self:true,original:2,bonus:4,dc:15,choice:"success"}).patch;expect(p.tiri_salvezza_morte.status).toBe("dead");
});
test("arcane bead spends actual slot/action but no concentration or spell effect, expires/release",()=>{
 expect(chronurgyBeadPlan(base,detect,opt)).toBeTruthy();expect(()=>castChronurgyBead(base,detect,{...opt,slot:2})).toThrow();expect(()=>castChronurgyBead(base,detect,{...opt,componentsProvided:false})).toThrow();
 let a=merge(base,castChronurgyBead(base,detect,opt));expect(a.slot_incantesimi[0].usati).toBe(1);expect(turnState(a).action).toBe(true);expect(activeEffects(a)).toEqual([]);expect(chronurgyState(a).bead).toMatchObject({slot:1,remaining:600,dc:17});
 expect(()=>releaseChronurgyBead(a,{self:true,held:true,action:true})).toThrow();
 a=merge(a,releaseChronurgyBead(a,{self:false,holder:"Alleato",held:true,action:true}));expect(chronurgyState(a).bead).toBeNull();expect(chronurgyState(a).lastBead.caster).toBe("Alleato");expect(chronurgyBeadPlan(a,detect,opt)).toBeNull();
 expect(chronurgyState(merge(a,restGame(a,"breve"))).beadUsed).toBe(false);
});
test("density uses shared concentration, modifies actual strength check and jump, loss ends bonuses",()=>{
 let a=merge(grav,adjustDensity(grav,{self:true,type:"creature",size:"medium",mode:"light"}));expect(activeEffects(a)[0].gravityFeature.mode).toBe("light");
 expect(checkRollMode(a,{kind:"save",ability:"for"}).mode).toBe("disadvantage");expect(jumpPlan(a,{kind:"long",runUp:3,remaining:9}).theoretical).toBe(6);
 a=merge(a,nextRound(a));expect(()=>activateSpell(a,detect,opt)).toThrow(/Concentrazione già occupata/);a=merge(a,endEffect(a,"tf:gravity-density"));a=merge(a,activateSpell(a,detect,opt));expect(gravityEffect(a,"density")).toBeNull();expect(activeEffects(a).some(x=>x.concentration)).toBe(true);expect(checkRollMode(a,{kind:"save",ability:"for"}).mode).toBe("normal");
});
test("gravity well is tied to actual cast and target once, violent attraction consumes real reaction",()=>{
 let a=merge(grav,activateSpell(grav,detect,opt));expect(gravityState(a).lastCast.name).toBe(detect.name);
 a=merge(a,gravityWell(a,{target:"Orco",trigger:"willing",freeSpace:true,actuallyTargeted:true}));expect(gravityState(a).lastWell.meters).toBe(1.5);
 expect(()=>gravityWell(a,{target:"Orco",trigger:"willing",freeSpace:true,actuallyTargeted:true})).toThrow();
 a=merge(a,violentAttraction(a,{kind:"fall",target:"Orco",dist:18,baseDamage:4,rolls:[5,6]}));expect(gravityState(a).lastViolent.total).toBe(15);expect(turnState(a).reaction).toBe(true);expect(gravityInfo(a).violentAvailable).toBe(3);
});
test("event horizon first free then real third slot, damage and movement from actual enemy turn",()=>{
 let a=merge(grav,eventHorizon(grav));expect(gravityEffect(a,"horizon")).toBeTruthy();expect(a.slot_incantesimi[1].usati).toBe(0);
 const input={target:"Orco",dist:9,hostile:true,started:true,turn:1,saveTotal:16,rolls:[6,5]};
 a=merge(a,horizonTargetStart(a,input));expect(gravityState(a).lastHorizon).toMatchObject({damage:11,movement:"zero",success:false});expect(()=>horizonTargetStart(a,input)).toThrow();
 a=merge(a,horizonTargetStart(a,{...input,target:"Goblin",saveTotal:18}));expect(gravityState(a).lastHorizon).toMatchObject({damage:5,movement:"triple-cost",success:true});
 a=merge(a,endEffect(a,"tf:gravity-horizon"));a=merge(a,nextRound(a));expect(()=>eventHorizon(a,{slotIndex:0})).toThrow();a=merge(a,eventHorizon(a,{slotIndex:1}));expect(a.slot_incantesimi[1].usati).toBe(1);
 expect(gravityEffect(merge(a,restGame(a,"breve")),"horizon")).toBeNull();
});
