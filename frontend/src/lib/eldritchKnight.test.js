import {bondWeapon,summonBondWeapon,eldritchState,eldritchWarMagicPending,arcaneCharge} from "./eldritchKnight";
import {activateSpell,nextRound} from "./characterLivingCards";
import {recordClassAttack,bonusAttackOptions} from "./combatActions";
import {classContext,applyClassFeature} from "./classFeatures";
const a={classe:"Guerriero",sottoclasse:"Cavaliere Mistico",livello:18,regolamento:"2014",for:16,des:12,int:16,punti_ferita:80,pf_attuali:50,equipaggiamento:["Mazza"],incantesimi:["Dardo di Fuoco","Mani Brucianti"],slot_incantesimi:[{livello:1,totale:4,usati:0}]};
const w={id:"m",name:"Mazza",category:"semplice_mischia",damageDice:"1d6",damageType:"contundente",source:{edition:"2014"}};
const cantrip={id:"f",type:"spell",name:"Dardo di Fuoco",attributes:{livello:0,tempo_lancio:"1 azione",durata:"Istantanea",concentrazione:"No",attacco_incantesimo:"ranged",tipi_danno:["fuoco"],danno_dadi_verificati:{count:1,sides:10,up:0,fixed:0,mode:"attack"}}};
const spell={id:"s",type:"spell",name:"Mani Brucianti",attributes:{livello:1,tempo_lancio:"1 azione",durata:"Istantanea",concentrazione:"No",tipi_danno:["fuoco"],richiede_tiro_salvezza:true,danno_dadi_verificati:{count:3,sides:6,up:1,fixed:0,mode:"save",saveSuccess:"half"}}};
const catalog={edition:"2014",weapons:[w],classes:[{name:"Guerriero",source:{edition:"2014"},progression:[{level:5,label:"Attacco Extra"}]}],baseSpells:[cantrip,spell],baseSpellAccess:[{name:cantrip.name,spellLevel:0,classes:["wizard"],coreIndexed:true},{name:spell.name,spellLevel:1,classes:["wizard"],coreIndexed:true}]};
test("Weapon bond actual owned weapon and completed ritual, summon bonus action",()=>{
 const p=bondWeapon(a,{id:"m",touch:true,completed:true},catalog),b={...a,...p};
 expect(p.turno_gioco.round).toBe(601);expect(eldritchState(b).bonds[0].name).toBe("Mazza");
 expect(summonBondWeapon(b,{id:"m",samePlane:true}).turno_gioco.bonus).toBe(true);
 expect(()=>summonBondWeapon(b,{id:"m",samePlane:false})).toThrow();
 expect(()=>bondWeapon(a,{id:"nonexistent",touch:true,completed:true},catalog)).toThrow();
});
test("War Magic bonus weapon attack after action cast, at level 18 all spells; mark weapon hit and actual disadvantaged next save",()=>{
 const p=activateSpell(a,cantrip,{id:"cast",catalog}),b={...a,...p};
 expect(eldritchWarMagicPending(b).name).toBe(cantrip.name);
 expect(bonusAttackOptions(b,classContext(b),catalog).some(r=>r.key==="eldritch-war-magic")).toBe(true);
 const q=recordClassAttack(b,classContext(b),catalog,{weaponId:w.id,mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false,channel:"bonus",bonusFeature:"eldritch-war-magic",eldritchTarget:"Orco"});
 expect(q.cavaliere_mistico_gioco.marks[0].target).toBe("Orco");
 const c={...b,...q,...nextRound({...b,...q})};
 const r=activateSpell(c,spell,{id:"save",catalog,slot:"0",eldritchSave:{target:"Orco",caster:"fighter",inRange:true,d1:6,d2:20,modifier:2,advantage:false},damageRolls:{0:1,1:1,2:1}});
 expect(r.turno_gioco.lastEldritchSave.outcome).toBe("failure");expect(r.turno_gioco.lastSpellDamage.total).toBe(3);expect(r.cavaliere_mistico_gioco.marks).toHaveLength(0);
 expect(eldritchWarMagicPending({...c,...r}).name).toBe(spell.name);
});
test("Arcane charge requires Action Surge actual and destination within 9m once",()=>{
 const b={...a,...applyClassFeature(a,"surge")};
 const e={destination:"Dietro la porta",distance:9,visible:true,unoccupied:true};
 expect(()=>arcaneCharge(a,e)).toThrow();const p=arcaneCharge(b,e);expect(p.turno_gioco.arcaneCharge.distance).toBe(9);expect(()=>arcaneCharge({...b,...p},e)).toThrow();
});
