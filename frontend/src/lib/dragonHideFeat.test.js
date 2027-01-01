import {racialFeatEligible,racialTalent} from "./racialTalentRules";
import {verifiedAdvanceFeats,abilityAdvancePatch} from "./abilityAdvance";
import {deriveEquipment} from "./dynamicEquipment";
import {weaponAttackProfile,resolveWeaponDice} from "./weaponAttackRules";
import {classContext} from "./classFeatures";
import {recordClassAttack,attackLedger} from "./combatActions";
const source={title:"Guida Onnicomprensiva di Xanathar",edition:"2014",page:76},feat={id:"dragon-hide",name:"Pelle di Drago",source};
const cat={edition:"2014",feats:[feat],weapons:[],classes:[{name:"Guerriero",source,progression:[{level:1,label:"Stile di Combattimento"}]}]};
const f={classe:"Guerriero",livello:3,regolamento:"2014",razza:"Dragonide",for:16,des:14,cos:14,int:12,sag:10,car:14,punti_ferita:36,pf_attuali:36,classe_armatura:12,talenti:[]};
const a={...f,livello:4,talenti:[feat.name],equipaggiamento_attivo:{}};
test("2014 Dragonborn only, correct three ASI choices, no duplicate",()=>{
 expect(verifiedAdvanceFeats(f,cat)).toEqual([feat]);expect(verifiedAdvanceFeats({...f,razza:"Coboldo"},cat)).toHaveLength(0);expect(verifiedAdvanceFeats({...f,regolamento:"2024"},{...cat,edition:"2024"})).toHaveLength(0);
 for(const ability of ["for","cos","car"]){const p=abilityAdvancePatch(f,{livello:4,punti_ferita:"40",pf_attuali:"40"},{name:"Guerriero",level:4,catalog:cat,choice:{mode:"feat",feat:feat.id,ability}});expect(p[ability]).toBe(String(f[ability]+1));expect(p.talenti[0]).toMatchObject({automazione:"dragon-hide",caratteristica:ability});}
 expect(verifiedAdvanceFeats(a,cat)).toHaveLength(0);expect(racialTalent({...a,razza:"Umano"},"dragon-hide")).toBe(false);expect(racialFeatEligible({...a,razza:"Dragonborn"},"dragon-hide")).toBe(true);
});
const shield={id:"shield",name:"Scudo",type:"armor",attributes:{categoria_armatura:"scudo",classe_armatura:"+2 alla CA"}},leather={id:"leather",name:"Armatura di cuoio",type:"armor",attributes:{categoria_armatura:"leggera",classe_armatura:"11 + modificatore di Des"}};
const slot=c=>({card_id:c.id,name:c.name,type:c.type});
test("natural 13+DEX is an alternative, shield allowed, armor replaces it; never stacks with another base",()=>{
 expect(deriveEquipment(a).ac).toBe(15);expect(deriveEquipment({...a,razza:"Umano"}).ac).toBe(12);
 const shielded={...a,equipaggiamento_attivo:{off:slot(shield)}},load={shield:{card:shield},leather:{card:leather}};
 expect(deriveEquipment(shielded,load).ac).toBe(17);
 expect(deriveEquipment({...shielded,equipaggiamento_attivo:{...shielded.equipaggiamento_attivo,armor:slot(leather)}},load).ac).toBe(15);
 const barb={...a,classe:"Barbaro",cos:20};expect(deriveEquipment(barb).ac).toBe(17);expect(deriveEquipment({...barb,equipaggiamento_attivo:shielded.equipaggiamento_attivo},load).ac).toBe(19);
});
test("choose claws instead of ordinary unarmed strike; damage and critical use real d4, inappropriate race or weapon rejected",()=>{
 expect(weaponAttackProfile(a,null,{mode:"melee"},cat)).toMatchObject({damageFormula:"1+3 contundente",diceCount:0});
 const p=weaponAttackProfile(a,null,{mode:"melee",dragonClaws:true},cat);expect(p).toMatchObject({dragonClaws:true,damageFormula:"1d4+3 tagliente",diceCount:1,die:4});expect(resolveWeaponDice(p,[4]).total).toBe(7);
 expect(weaponAttackProfile(a,null,{mode:"melee",dragonClaws:true,outcome:"critical"},cat)).toMatchObject({damageFormula:"2d4+3 tagliente",diceCount:2});
 expect(()=>weaponAttackProfile({...a,razza:"Umano"},null,{mode:"melee",dragonClaws:true},cat)).toThrow(/Pelle di Drago/);
 expect(()=>weaponAttackProfile(a,{name:"Pugnale",category:"semplice_mischia"},{mode:"melee",dragonClaws:true},cat)).toThrow(/Pelle di Drago/);
 const m={...a,classe:"Monaco",livello:5};expect(weaponAttackProfile(m,null,{mode:"melee",dragonClaws:true},cat)).toMatchObject({die:6,damageType:"tagliente"});
});
test("actual attack ledger records a claw hit with calculated damage, not a weapon attack",()=>{
 const p=recordClassAttack(a,classContext(a),cat,{weaponId:"unarmed",mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false,dragonClaws:true,damageRolls:[3],damageRerolls:{}});
 expect(attackLedger({...a,...p})[0]).toMatchObject({dragonClaws:true,resolvedWeaponDamage:6,weaponDamageType:"tagliente",meleeWeapon:false});
});
