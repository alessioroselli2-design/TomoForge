import {emboldeningBond,peaceState,peaceInfo,peaceSelfRoll,peaceBalm,protectiveBond} from "./peaceCleric";
import {resolveCheck} from "./checkRules";
import {recordClassAttack} from "./combatActions";
import {classContext,classFeatures,featurePool} from "./classFeatures";
import {nextRound} from "./characterLivingCards";
import {restGame} from "./characterPlay";
const a={classe:"Chierico",sottoclasse:"Dominio della Pace",livello:17,regolamento:"2014",for:14,des:12,sag:16,punti_ferita:80,pf_attuali:50,velocita:"9 m",equipaggiamento:["Mazza"]};
const targets=[{name:"Me stesso",self:true},{name:"A",self:false,distance:9,willing:true}];
const die={near:"A",distance:18,die:4,outside:false};
const w={id:"m",name:"Mazza",category:"semplice_mischia",damageDice:"1d6",damageType:"contundente",source:{edition:"2014"}},catalog={edition:"2014",weapons:[w],classes:[{name:"Chierico",source:{edition:"2014"},progression:[{level:1,label:"Incantesimi"}]}]};
test("Emboldening Bond uses total proficiency, actual proximity and once per member per turn across checks and attacks",()=>{
 const b={...a,...emboldeningBond(a,{targets})};expect(peaceInfo(b)).toMatchObject({available:5,remaining:100,radius:18});
 expect(()=>emboldeningBond(a,{targets:[targets[0],{...targets[1],distance:10}]})).toThrow();
 const c={...b,...nextRound(b)},r=resolveCheck(c,{kind:"save",ability:"des",roll:10,peaceRoll:die});expect(r.total).toBe(15);
 const d={...c,...r.patch};expect(()=>peaceSelfRoll(d,die,"attack")).toThrow();
 expect(peaceSelfRoll(d,{...die,outside:true,turnOwner:"Orco"},"save").bonus).toBe(4);
 expect(()=>peaceSelfRoll({...c,livello:16},die,"save")).toThrow();
 const e={...d,...nextRound(d)},p=recordClassAttack(e,classContext(e),catalog,{weaponId:"m",mode:"melee",roll:"normal",outcome:"hit",naturalRoll:10,target:"other",nearbyEnemy:false,peaceRoll:die});
 expect(p.turno_gioco.attacks[0]).toMatchObject({attackTotal:22});expect(peaceState({...e,...p}).spent).toHaveLength(1);
 expect(peaceInfo({...e,...restGame(e,"lungo")}).available).toBe(6);
});
test("Balm consumes channel and actual movement, distinct named beneficiaries and healing dice",()=>{
 const b={...a,...restGame(a,"lungo")},f=classFeatures(b).find(r=>r.id==="channel"),e={movement:9,targets:[{name:"A",self:false,distance:1.5,passed:true,rolls:[1,6]}]};
 const p=peaceBalm(b,e);expect(p.pace_gioco.lastBalm).toMatchObject({healed:[{target:"A",amount:10}],noOpportunity:true});
 expect(featurePool({...b,...p},f).available).toBe(featurePool(b,f).available-1);expect(()=>peaceBalm(b,{...e,movement:10})).toThrow();
});
test("Protective Bond transfers actual damage via a reaction and expansive resistance once",()=>{
 const b={...a,...emboldeningBond(a,{targets})},e={target:"A",protector:"Me stesso",targetSelf:false,protectorSelf:true,distance:18,damage:21,received:true,space:true,alreadyResistant:true,immune:false};
 const p=protectiveBond(b,e);expect(p).toMatchObject({pf_attuali:"40",turno_gioco:{reaction:true},pace_gioco:{lastTransfer:{net:10}}});
 expect(()=>protectiveBond({...b,...p},e)).toThrow();expect(()=>protectiveBond({...b,livello:16},e)).toThrow();
});
test("Peace d4 actual spell attack, derived hit against AC and shared once-per-turn budget",()=>{
 const {activateSpell}=require("./characterLivingCards");
 const spell={id:"g",type:"spell",name:"Dardo Guidante",attributes:{livello:1,tempo_lancio:"1 azione",durata:"Istantanea",concentrazione:"No",attacco_incantesimo:"ranged",tipi_danno:["radioso"],danno_dadi_verificati:{count:4,sides:6,up:1,fixed:0,mode:"attack"}}};
 const cat={edition:"2014",baseSpells:[spell],baseSpellAccess:[{name:spell.name,spellLevel:1,classes:["cleric"],coreIndexed:true}]};
 const base={...a,incantesimi:[spell.name],slot_incantesimi:[{livello:1,totale:4,usati:0}]};
 const b={...base,...emboldeningBond(base,{targets})},c={...b,...nextRound(b)};
 const p=activateSpell(c,spell,{id:"peace",catalog:cat,slot:"0",spellAugment:{target:"A",natural:5,ac:17,caster:"cleric",peace:die},damageRolls:{0:1,1:1,2:1,3:1}});
 expect(p.turno_gioco.lastSpellAugment).toMatchObject({total:18,outcome:"hit",bonus:4});
 expect(p.turno_gioco.lastSpellDamage.total).toBe(4);
 expect(()=>peaceSelfRoll({...c,...p},die,"save")).toThrow();
});
