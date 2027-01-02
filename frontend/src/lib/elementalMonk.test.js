import {elementalMonk,elementalKnown,nextElementalMilestone,learnElemental,elementalKi,elementalNonspell,elementalSpellPlan,elementalFangsActive} from "./elementalMonk";
import {classContext,multiclassComposition} from "./classFeatures";
import {recordClassAttack,attackLedger} from "./combatActions";
import {activateSpell,nextRound,knownSpell,grantedFreeSpell} from "./characterLivingCards";
const source={edition:"2014"},a={classe:"Monaco",sottoclasse:"Via dei Quattro Elementi",livello:17,regolamento:"2014",for:8,des:16,cos:14,int:10,sag:20,car:10,punti_ferita:100,pf_attuali:80,classe_armatura:17};
const spell=(name,livello,durata="Istantanea")=>({id:name,type:"spell",name,attributes:{livello,tempo_lancio:"1 azione",durata,concentrazione:durata!=="Istantanea"?"Si":"No"}});
const burning=spell("Mani Brucianti",1),fly=spell("Volare",3,"Concentrazione, fino a 10 minuti"),cone=spell("Cono di Freddo",5);
const c={edition:"2014",classes:[{name:"Monaco",source,progression:[{level:5,label:"Attacco Extra"}]}],weapons:[],gear:[],baseSpells:[burning,fly,cone],baseSpellAccess:[]};
const merge=(a,p)=>({...a,...p}),learn=(a,discipline,replace,replacement)=>merge(a,learnElemental(a,{discipline,replace,replacement})),round=a=>merge(a,nextRound(a));
test("sequential choices and replacement use class level not total, no extra disciplines",()=>{
 expect(elementalMonk(a).level).toBe(17);expect(elementalKnown(a)).toEqual(["attune"]);expect(nextElementalMilestone(a)).toBe(3);expect(()=>learn(a,"winter")).toThrow();
 let b=learn(a,"cinder");expect(nextElementalMilestone(b)).toBe(6);b=learn(b,"waterWhip","attune","fangs");expect(elementalKnown(b)).toEqual(["fangs","cinder","waterWhip"]);b=learn(b,"windRide");b=learn(b,"winter");expect(nextElementalMilestone(b)).toBeNull();expect(()=>learn(b,"airFist")).toThrow();
 const m={...a,...multiclassComposition([{classe:"Monaco",livello:3,sottoclasse:a.sottoclasse},{classe:"Guerriero",livello:14}])};expect(nextElementalMilestone(learn(m,"cinder"))).toBeNull();
});
test("spell Ki level cap and verified access: actual resource, no slots",()=>{
 let b=learn(a,"cinder");expect(elementalSpellPlan(b,burning,{catalog:c,elementalExtraKi:4})).toMatchObject({cost:6,slotLevel:5,maxExtra:4,valid:true});expect(elementalSpellPlan(b,burning,{catalog:c,elementalExtraKi:5}).valid).toBe(false);expect(knownSpell(b,burning,{catalog:c})).toBe(false);
 expect(grantedFreeSpell(b,burning,{catalog:c,elementalExtraKi:2})).toMatchObject({cost:4,slotLevel:3});const opts={catalog:c,slot:"free",specialCast:true,freeFeature:"ki",elementalExtraKi:2,id:"elemental"};
 b=merge(b,activateSpell(b,burning,opts));expect(elementalKi(b).pool.available).toBe(13);expect(b.turno_gioco.action).toBe(true);expect(b.slot_incantesimi).toBeUndefined();expect(()=>activateSpell(round(b),burning,{catalog:c,id:"invalid"})).toThrow();
 const low=learn({...a,livello:3},"cinder");expect(elementalSpellPlan(low,burning,{catalog:c,elementalExtraKi:1}).valid).toBe(false);
});
test("water whip and air fist actual saves, paid extra dice and movement",()=>{
 const b=learn(learn(a,"waterWhip"),"airFist"),f={target:"Orco",distance:9,visible:true,d1:6,modifier:3,extraKi:1,rolls:[5,5,5,5],effect:"pull",movement:7.5};
 const p=elementalNonspell(b,{...f,id:"waterWhip"});expect(p.quattro_elementi_gioco.last).toMatchObject({dc:19,damage:20,movement:7.5,prone:false});expect(elementalKi(merge(b,p)).pool.available).toBe(14);
 expect(elementalNonspell(b,{...f,id:"waterWhip",d1:20}).quattro_elementi_gioco.last).toMatchObject({damage:10,movement:0,prone:false});
 expect(elementalNonspell(b,{...f,id:"airFist",movement:6,prone:true}).quattro_elementi_gioco.last).toMatchObject({damage:20,movement:6,prone:true});
 expect(()=>elementalNonspell(b,{...f,id:"airFist",movement:7})).toThrow();
});
test("fire fangs actual attack action and shared Ki; persists only current own turn",()=>{
 let b=learn(a,"fangs");const attack={weaponId:"unarmed",mode:"melee",ability:"des",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false,damageRolls:[5]};
 b=merge(b,recordClassAttack(b,classContext(b),c,{...attack,elementalFangsStart:true,elementalFangsRolls:[7]}));expect(elementalFangsActive(b)).toBe(true);expect(elementalKi(b).pool.available).toBe(15);expect(attackLedger(b)[0]).toMatchObject({elementalFangs:true,elementalFangsDamage:{total:7,type:"fuoco"},weaponReach:4.5,weaponDamageType:"fuoco"});
 b=merge(b,recordClassAttack(b,classContext(b),c,attack));expect(attackLedger(b)[1]).toMatchObject({elementalFangs:true,weaponDamageType:"fuoco"});
 b=round(b);expect(elementalFangsActive(b)).toBe(false);
});
