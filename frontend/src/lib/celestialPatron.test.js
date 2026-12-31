import {celestialRecipients,celestialState,searingVengeance,vengeanceInfo} from "./celestialPatron";
import {resolveSpellDamage} from "./spellDamageRules";
import {restGame,changeVitals} from "./characterPlay";
import {nextRound} from "./characterLivingCards";
const a={classe:"Warlock",sottoclasse:"Il Celestiale",livello:14,regolamento:"2014",for:8,des:12,cos:14,int:10,sag:10,car:18,classe_armatura:14,punti_ferita:60,pf_attuali:50};
test("Radiant Soul adds Charisma only to selected single verified fire/radiant roll against named target",()=>{
 const spell={name:"Dardo Tracciante",attributes:{livello:1,tipi_danno:["radioso"],danno_dadi_verificati:{count:4,sides:6,up:1,fixed:0,mode:"attack"}}},input={damageOutcome:"hit",damageRolls:{0:1,1:2,2:3,3:4}};
 expect(resolveSpellDamage(a,spell,1,input).total).toBe(10);
 expect(resolveSpellDamage(a,spell,1,{...input,radiantSoul:true,radiantTarget:"Goblin"}).total).toBe(14);
 expect(()=>resolveSpellDamage(a,spell,1,{...input,radiantSoul:true})).toThrow();
 expect(()=>resolveSpellDamage(a,{...spell,attributes:{...spell.attributes,tipi_danno:["forza"]}},1,{...input,radiantSoul:true,radiantTarget:"Goblin"})).toThrow();
});
test("Celestial resilience awards self and up to five actual visible creatures only at rest",()=>{
 const b={...a,...restGame(a,"breve")};expect(b.pf_temporanei).toBe("18");
 const p=celestialRecipients(b,[{name:"A",visible:true},{name:"B",visible:true}]);
 expect(p.patrono_celestiale_gioco.recipients).toEqual([{name:"A",amount:11},{name:"B",amount:11}]);
 expect(()=>celestialRecipients({...b,...p},[{name:"C",visible:true}])).toThrow();
 expect(()=>celestialRecipients(b,[{name:"A",visible:false}])).toThrow();
});
test("Searing Vengeance replaces only ready death save, restores half maximum and targets within 9m with no action spent",()=>{
 const b={...a,...changeVitals(a,"damage",50)};
 expect(vengeanceInfo(b).ready).toBe(false);
 const c={...b,...nextRound(b)};
 expect(vengeanceInfo(c).ready).toBe(true);
 const p=searingVengeance(c,{roll:10,stand:true,targets:[{name:"Nemico",distance:9}]});
 expect(p.pf_attuali).toBe("30");expect(p.tiri_salvezza_morte).toBeNull();expect(p.turno_gioco).toBeUndefined();
 expect(p.patrono_celestiale_gioco.vengeance).toMatchObject({damage:14,healed:30,targets:[{name:"Nemico",blindedUntil:"end-turn"}]});
 expect(()=>searingVengeance(c,{roll:10,targets:[{name:"Nemico",distance:10}]})).toThrow();
 expect(vengeanceInfo({...c,...p}).pool.available).toBe(0);
});
