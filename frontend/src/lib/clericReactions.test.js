import {clericReactionPool,clericReactionState,wardingFlare,wrathOfStorm,sentinelAtDeathsDoor,eyesOfGrave} from "./clericReactions";
import {restGame} from "./characterPlay";
import {advanceTurn} from "./turnActions";
import {resolveSpellHealing} from "./characterLivingCards";
const a={classe:"Chierico",sottoclasse:"Dominio della Luce",livello:6,regolamento:"2014",sag:16,punti_ferita:50,pf_attuali:35};
const flare={attacker:"Orco",victim:"Compagno",distance:9,ally:true,visible:true,immune:false,pending:true};
test("warding flare before roll, range, blindness immunity, level six ally, reaction and long-rest uses",()=>{
 expect(()=>wardingFlare({...a,livello:5},flare)).toThrow();
 expect(()=>wardingFlare(a,{...flare,immune:true})).toThrow();
 expect(()=>wardingFlare(a,{...flare,pending:false})).toThrow();
 const p=wardingFlare(a,flare),b={...a,...p};
 expect(p.turno_gioco.reaction).toBe(true);
 expect(clericReactionState(b).last).toMatchObject({kind:"ward",target:"Orco",victim:"Compagno",mode:"disadvantage"});
 expect(()=>wardingFlare(b,flare)).toThrow();
 const c={...b,...advanceTurn(b)};expect(clericReactionPool(c,"ward").available).toBe(2);
 expect(clericReactionPool({...c,...restGame(c,"breve")},"ward").available).toBe(2);
 expect(clericReactionPool({...c,...restGame(c,"lungo")},"ward").available).toBe(3);
});
test("wrath of storm exact distance, dice, save, actual hit",()=>{
 const b={...a,sottoclasse:"Dominio della Tempesta"},e={attacker:"Orco",distance:1.5,visible:true,hit:true,type:"fulmine",rolls:[7,8],save:14};
 const p=wrathOfStorm(b,e);expect(p.reazioni_dominio_gioco.last).toMatchObject({damage:7,dc:14,success:true});
 expect(wrathOfStorm(b,{...e,save:13}).reazioni_dominio_gioco.last.damage).toBe(15);
 for(const bad of [{distance:2},{hit:false},{rolls:[9,8]},{type:"fuoco"}])expect(()=>wrathOfStorm(b,{...e,...bad})).toThrow();
});
test("Sentinel cancels actual critical; Eyes filters cover and magical protection, separate pools",()=>{
 const b={...a,sottoclasse:"Dominio della Tomba"},e={attacker:"Orco",victim:"Me stesso",distance:0,visible:true,critical:true};
 expect(()=>sentinelAtDeathsDoor({...b,livello:5},e)).toThrow();
 expect(()=>sentinelAtDeathsDoor(b,{...e,critical:false})).toThrow();
 const p=sentinelAtDeathsDoor(b,e),c={...b,...p};
 expect(p.reazioni_dominio_gioco.last).toMatchObject({outcome:"hit",criticalEffectsCanceled:true});
 const t=eyesOfGrave(c,{targets:[{name:"A",distance:18,covered:false,protected:false},{name:"B",distance:3,covered:true,protected:false},{name:"C",distance:6,covered:false,protected:true}]});
 expect(t.reazioni_dominio_gioco.last.detected).toEqual([{name:"A",distance:18}]);
 expect(t.turno_gioco.action).toBe(true);expect(t.turno_gioco.reaction).toBe(true);
 expect(t.reazioni_dominio_gioco.used).toMatchObject({eyes:1,sentinel:1});
});
test("Circle of Mortality maximizes only healing dice of creature at zero",()=>{
 const b={...a,sottoclasse:"Dominio della Tomba"},card={name:"Cura Ferite",attributes:{livello:1}};
 expect(resolveSpellHealing(b,card,1,{healTarget:"ally",graveTargetZero:true}).amount).toBe(11);
 expect(resolveSpellHealing(b,card,1,{healTarget:"ally",healRoll:2}).amount).toBe(5);
 expect(resolveSpellHealing({...b,pf_attuali:"0"},card,1,{healTarget:"self"}).amount).toBe(11);
 expect(()=>resolveSpellHealing(b,card,1,{healTarget:"ally"})).toThrow();
});
test("Dampen Elements halves one actual permissible damage event, does not stack resistance, uses reaction",()=>{
 const b={...a,sottoclasse:"Dominio della Natura"},e={amount:21,kind:"other",type:"Fuoco",reaction:"dampen-elements"};
 const {resolveDamageEvent}=require("./advancedClassRules"),{dampenElementsAlly}=require("./clericReactions");
 const p=resolveDamageEvent(b,e);expect(p.damage).toBe(10);expect(p.patch.pf_attuali).toBe("25");expect(p.patch.turno_gioco.reaction).toBe(true);
 expect(resolveDamageEvent({...b,resistenze:["Fuoco"]},e).damage).toBe(10);
 expect(()=>resolveDamageEvent(b,{...e,type:"Necrotico"})).toThrow();
 expect(()=>resolveDamageEvent({...b,...p.patch},e)).toThrow();
 const ally={target:"Amico",distance:9,type:"fulmine",damage:21,received:true,alreadyResistant:true,immune:false};
 expect(dampenElementsAlly(b,ally).turno_gioco.lastDampen.damage).toBe(10);
 expect(()=>dampenElementsAlly(b,{...ally,distance:10})).toThrow();
});
test("Sentinel from actual self incoming damage removes critical dice and consumes reaction/long-rest use",()=>{
 const a={classe:"Chierico",sottoclasse:"Dominio della Tomba",livello:6,regolamento:"2014",sag:16,punti_ferita:50,pf_attuali:30};
 const {resolveDamageEvent}=require("./advancedClassRules");
 const e={amount:21,kind:"melee-hit",type:"Tagliente",reaction:"grave-sentinel",critical:true,sentinelAttacker:"Orco",sentinelNormal:13};
 const p=resolveDamageEvent(a,e);expect(p.damage).toBe(13);expect(p.patch.pf_attuali).toBe("17");expect(p.patch.turno_gioco.reaction).toBe(true);
 expect(p.patch.reazioni_dominio_gioco.used.sentinel).toBe(1);
 expect(()=>resolveDamageEvent(a,{...e,critical:false})).toThrow();expect(()=>resolveDamageEvent(a,{...e,sentinelNormal:22})).toThrow();
});
