import {fightingStyleGrants,fightingStyleSelections,selectFightingStyle,protectionAvailable,recordProtection} from "./fightingStyles";
import {weaponAttackProfile,resolveWeaponDice,recklessAdvantage} from "./weaponAttackRules";
import {multiclassComposition,applyClassFeature} from "./classFeatures";
import {advanceTurn,turnState} from "./turnActions";
const base={classe:"Guerriero",livello:5,regolamento:"2014",for:16,des:14,punti_ferita:40,pf_attuali:40};
const source={edition:"2014"},w=(name,category,damageDice,extra={})=>({id:name,name,source,category,damageDice,damageType:"tagliente",...extra});
const sword=w("Spada Lunga","guerra_mischia","1d8",{properties:"Versatile (1d10)"}),bow=w("Arco Corto","semplice_distanza","1d6",{twoHanded:true}),axe=w("Ascia Bipenne","guerra_mischia","1d12",{twoHanded:true,heavy:true}),rapier=w("Stocco","guerra_mischia","1d8",{finesse:true});
const cat={edition:"2014",weapons:[sword,bow,axe,rapier],gear:[{name:"Scudo",kind:"shield",source}]};
const learn=(a,g,s)=>({...a,...selectFightingStyle(a,g,s)});
test("style grants follow each individual class and Champion level; no duplicate style across multiclass",()=>{
 let a={...base,...multiclassComposition([{classe:"Guerriero",livello:10,sottoclasse:"Campione"},{classe:"Paladino",livello:2},{classe:"Ranger",livello:2}])};
 expect(fightingStyleGrants(a).map(g=>g.id)).toEqual(["fighter-1","fighter-10","paladin-2","ranger-2"]);
 a=learn(a,"fighter-1","archery");a=learn(a,"fighter-10","defense");
 expect(()=>selectFightingStyle(a,"paladin-2","defense")).toThrow();
 expect(()=>selectFightingStyle(a,"paladin-2","archery")).toThrow();
 expect(fightingStyleSelections(a)).toHaveLength(2);
 expect(fightingStyleGrants({...base,livello:9,sottoclasse:"Campione"}).map(g=>g.id)).toEqual(["fighter-1"]);
});
test("Archery uses ranged weapon attacks, Dueling requires one held melee weapon, and a shield is not a weapon",()=>{
 const archer=learn(base,"fighter-1","archery");
 expect(weaponAttackProfile(archer,bow,{mode:"ranged"},cat)).toMatchObject({attackModifier:7,damageModifier:2});
 expect(weaponAttackProfile(archer,rapier,{mode:"melee",ability:"des"},cat)).toMatchObject({attackModifier:5,damageModifier:2});
 const shielded={...base,equipaggiamento_attivo:{main:{card_id:"sword",name:"Spada Lunga",type:"weapon"},off:{card_id:"shield",name:"Scudo",type:"armor"}}};
 const duelist=learn(shielded,"fighter-1","dueling");
 expect(weaponAttackProfile(duelist,sword,{mode:"melee",grip:"one"},cat)).toMatchObject({attackModifier:6,damageModifier:5,damageFormula:"1d8+5 tagliente"});
 expect(weaponAttackProfile(duelist,sword,{mode:"melee",grip:"two"},cat).damageModifier).toBe(3);
 const both={...duelist,equipaggiamento_attivo:{...duelist.equipaggiamento_attivo,off:{card_id:"rapier",name:"Stocco",type:"weapon"}}};
 expect(weaponAttackProfile(both,sword,{mode:"melee"},cat).damageModifier).toBe(3);
});
test("Great Weapon Fighting rerolls only original 1/2 weapon dice, uses the replacement, and doubles only dice on a critical",()=>{
 const a=learn(base,"fighter-1","greatweapon");
 const p=weaponAttackProfile(a,axe,{mode:"melee",grip:"two",outcome:"critical"},cat);
 expect(p).toMatchObject({diceCount:2,die:12,reroll:true,damageFormula:"2d12+3 tagliente"});
 expect(resolveWeaponDice(p,[1,7],{0:2})).toEqual({values:[2,7],total:12});
 expect(()=>resolveWeaponDice(p,[1,7],{1:8})).toThrow();
 expect(()=>resolveWeaponDice(p,[1,7],{0:13})).toThrow();
 expect(weaponAttackProfile(a,sword,{mode:"melee",grip:"one"},cat).reroll).toBe(false);
});
test("Offhand attack only loses a positive characteristic modifier without the appropriate style",()=>{
 expect(weaponAttackProfile(base,rapier,{mode:"melee",bonusFeature:"two-weapon",ability:"for"},cat).damageModifier).toBe(0);
 const a=learn(base,"fighter-1","twoWeapon");
 expect(weaponAttackProfile(a,rapier,{mode:"melee",bonusFeature:"two-weapon",ability:"for"},cat).damageModifier).toBe(3);
 expect(weaponAttackProfile({...base,for:8},rapier,{mode:"melee",bonusFeature:"two-weapon",ability:"for"},cat).damageModifier).toBe(-1);
});
test("Protection consumes a shared reaction only for a visible attack against another nearby target",()=>{
 const a=learn({...base,equipaggiamento_attivo:{off:{card_id:"shield",type:"armor",name:"Scudo"}}},"fighter-1","protection");
 expect(protectionAvailable(a,cat)).toBe(true);
 const event={targetDistance:1.5,attackerVisible:true,targetSelf:false};
 expect(()=>recordProtection(a,cat,null,{...event,targetSelf:true})).toThrow();
 expect(()=>recordProtection(a,cat,null,{...event,targetDistance:3})).toThrow();
 const p=recordProtection(a,cat,null,event);
 expect(turnState({...a,...p})).toMatchObject({reaction:true,protectedAttack:true});
 expect(protectionAvailable({...a,...p},cat)).toBe(false);
 expect(protectionAvailable({...a,equipaggiamento_attivo:{}},cat)).toBe(false);
});
test("Rage and Reckless Attack use own barbarian level and Strength melee attacks, not thrown or Dexterity attacks",()=>{
 let a={...base,classe:"Barbaro",livello:9};
 a={...a,...applyClassFeature(a,"rage")};
 a={...a,...applyClassFeature(a,"reckless")};
 const input={mode:"melee",ability:"for",channel:"action"};
 expect(recklessAdvantage(a,rapier,input,cat)).toBe(true);
 expect(recklessAdvantage(a,rapier,{...input,ability:"des"},cat)).toBe(false);
 expect(weaponAttackProfile(a,axe,{...input,outcome:"critical"},cat)).toMatchObject({rageBonus:3,diceCount:3,damageModifier:6});
 expect(weaponAttackProfile(a,rapier,{...input,ability:"des"},cat).rageBonus).toBe(0);
 expect(weaponAttackProfile(a,bow,{mode:"ranged"},cat).rageBonus).toBe(0);
 expect(weaponAttackProfile(a,axe,input,cat,{status:"ready",rows:[{kind:"armor",armorCategory:"heavy"}]}).rageBonus).toBe(0);
 expect(recklessAdvantage({...a,...advanceTurn(a)},rapier,input,cat)).toBe(false);
});

test('Martial Versatility follows the actual advancing class ASI, preserves the origin but replaces one known style only',()=>{
 const {martialVersatilityOptions,martialVersatilityPatch}=require('./fightingStyles');
 const {multiclassLevelUpPatch}=require('./multiclassLevelUp');
 let a={...base,cos:14,sag:16,car:16,...multiclassComposition([{classe:'Ranger',livello:3,sottoclasse:'Cacciatore'},{classe:'Paladino',livello:2}])};
 a=learn(a,'ranger-2','archery');a=learn(a,'paladin-2','protection');
 const p=martialVersatilityOptions(a,'Ranger',4);expect(p.from.map(r=>r.grant)).toEqual(['ranger-2','paladin-2']);expect(p.to.map(r=>r.id)).toEqual(['defense','dueling','twoWeapon','blind-fighting','thrown-weapon','druidic-warrior']);
 expect(()=>martialVersatilityPatch(a,'Paladino',3,{styleFrom:'paladin-2',styleTo:'twoWeapon'})).toThrow();expect(()=>martialVersatilityPatch(a,'Ranger',4,{styleFrom:'paladin-2',styleTo:'archery'})).toThrow();
 const advance=multiclassLevelUpPatch(a,{name:'Ranger',asi:{mode:'scores',first:'des',second:'des',styleFrom:'paladin-2',styleTo:'twoWeapon'}},{edition:'2014',classes:[],subclasses:[]});a={...a,...advance};
 expect(fightingStyleSelections(a)).toEqual([{grant:'ranger-2',style:'archery'},{grant:'paladin-2',style:'twoWeapon'}]);expect(a.des).toBe('16');
 expect(weaponAttackProfile(a,rapier,{mode:'melee',bonusFeature:'two-weapon',ability:'for'},cat).damageModifier).toBe(3);
 expect(()=>martialVersatilityPatch(a,'Ranger',5,{styleFrom:'paladin-2',styleTo:'defense'})).toThrow();
});
