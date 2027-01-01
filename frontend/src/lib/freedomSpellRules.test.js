import {freedomActive,freedomBlocksCondition,validFreedomEffect,freedomSuppressesCondition} from "./freedomSpellRules";
import {activateSpell,addCondition,nextRound,activeEffects} from "./characterLivingCards";
import {restGame} from "./characterPlay";
import {multiclassComposition} from "./classFeatures";
import {terrainMovementCost} from "./movementRules";
import {movementRestriction} from "./classMovementSpeed";
import {walkingStatus,freedomEscape,recordWalkingMovement} from "./walkingLedger";
import {checkRollMode} from "./checkRules";
const spell={id:"freedom",type:"spell",name:"Libertà di Movimento",attributes:{livello:4,scuola:"Abiurazione",tempo_lancio:"1 azione",durata:"1 ora",gittata:"Contatto",concentrazione:false}};
const catalog={edition:"2014",baseSpells:[spell],baseSpellAccess:[{name:spell.name,spellLevel:4,classes:["druid"],coreIndexed:true}]};
const base={...multiclassComposition([{classe:"Warlock",livello:7,sottoclasse:"L’Immondo"},{classe:"Guerriero",livello:2}]),livello:9,regolamento:"2014",car:18,for:14,des:14,cos:14,int:12,sag:12,punti_ferita:60,pf_attuali:60,velocita:"9 m",suppliche_conosciute:["tricksters-escape"],slot_incantesimi:[{livello:4,totale:2,usati:0,recupero:"breve"}]};
const m=(a,p)=>({...a,...p}),cast=(a,id="freedom")=>activateSpell(a,spell,{catalog,id,invocation:true,invocationSelf:true}),condition=(a,name,origin,id=name)=>addCondition(a,{name,id,mode:"manual",conditionOrigin:origin});
test("Trickster's Escape uses no slot, once long rest, suppresses known magical restraint and blocks magic paralysis rather than unrelated conditions",()=>{
 const restrained=m(base,condition(base,"Trattenuto","magic","net"));let a=m(restrained,cast(restrained));expect(freedomActive(a)).toBe(true);expect(a.slot_incantesimi).toEqual(base.slot_incantesimi);expect(activeEffects(a).find(r=>r.id==="freedom").remaining_rounds).toBe(600);
 expect(freedomSuppressesCondition(a,activeEffects(a)[0])).toBe(true);expect(movementRestriction(a).factor).toBe(1);expect(checkRollMode(a,{kind:"save",ability:"des"}).mode).not.toBe("disadvantage");
 expect(()=>condition(a,"Paralizzato","magic")).toThrow(/impedisce/);expect(()=>condition(a,"Paralizzato","unknown")).toThrow(/indica/);
 expect(()=>condition(a,"Paralizzato","nonmagical")).not.toThrow();expect(()=>condition(a,"Avvelenato","magic")).not.toThrow();
 expect(()=>cast(m(a,nextRound(a)),"again")).toThrow();expect(freedomActive(m(a,restGame(a,"breve")))).toBe(false);expect(()=>cast(m(a,restGame(a,"breve")),"short")).toThrow();expect(()=>cast(m(a,restGame(a,"lungo")),"long")).not.toThrow();
});
test("Freedom removes difficult terrain and swimming extra cost, retains climbing, spends real 1.5m to escape without inventing distance or action",()=>{
 let a=m(base,cast(base));expect(terrainMovementCost(a,{terrain:"magical",distance:3}).cost).toBe(3);expect(terrainMovementCost(a,{terrain:"nonmagical",distance:3,swimming:true}).cost).toBe(3);expect(terrainMovementCost(a,{terrain:"normal",distance:3,climbing:true}).cost).toBe(6);
 a=m(a,nextRound(a));a=m(a,condition(a,"Afferrato","nonmagical","grip"));expect(movementRestriction(a).factor).toBe(0);
 expect(()=>freedomEscape(a,{id:"grip",nonmagical:false})).toThrow();expect(()=>freedomEscape(a,{id:"grip",nonmagical:true,otherSpent:8})).toThrow(/1,5 m/);
 a=m(a,freedomEscape(a,{id:"grip",nonmagical:true}));expect(movementRestriction(a).factor).toBe(1);expect(a.turno_gioco.action).toBe(false);expect(a.turno_gioco.freedomEscapeSpent).toBe(1.5);expect(walkingStatus(a).remaining).toBe(7.5);expect(a.turno_gioco.walkingMovement).toBeUndefined();
 expect(()=>recordWalkingMovement(a,{distance:9,terrain:"magical"})).toThrow();a=m(a,recordWalkingMovement(a,{distance:7.5,terrain:"magical"}));expect(walkingStatus(a).remaining).toBe(0);
 expect(m(a,nextRound(a)).turno_gioco.freedomEscapeSpent).toBeUndefined();
 expect(validFreedomEffect({...activeEffects(a)[0],freedom_movement:{version:1,self:false,origin:"tricksters-escape"}})).toBe(false);
});
test("recorded magical speed reduction is suppressed only while Freedom lasts, ordinary slowing remains",()=>{
 const slowed=m(base,addCondition(base,{name:"Riduzione velocità",id:"slow",mode:"manual",conditionOrigin:"magic",movementReduction:{kind:"factor",value:0.5}}));
 expect(walkingStatus(slowed).speed).toBe(4.5);let a=m(slowed,cast(slowed));expect(walkingStatus(a).speed).toBe(9);a={...a,effetti_attivi:activeEffects(a).filter(r=>r.id!=="freedom")};expect(walkingStatus(a).speed).toBe(4.5);
 const ordinary=m(base,addCondition(base,{name:"Riduzione velocità",id:"ordinary",mode:"manual",conditionOrigin:"nonmagical",movementReduction:{kind:"flat",value:3}}));expect(walkingStatus(m(ordinary,cast(ordinary))).speed).toBe(6);
 expect(()=>addCondition(base,{name:"Riduzione velocità",id:"unknown",mode:"manual",conditionOrigin:"unknown",movementReduction:{kind:"factor",value:0.5}})).toThrow();
});
