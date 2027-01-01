import {paladinAuraInfo,paladinAuraBonus,paladinCourageActive,paladinAllySave,paladinAuraLast} from "./paladinAura";
import {resolveCheck} from "./checkRules";
import {classDefenseTraits} from "./classExtensions";
import {gameClassContexts,multiclassComposition,classSlots,classContext} from "./classFeatures";
import {recordClassAttack,attackLedger,eligibleSmite} from "./combatActions";
import {weaponAttackProfile,resolveImprovedSmite} from "./weaponAttackRules";
import {turnState} from "./turnActions";
import {nextRound,addCondition} from "./characterLivingCards";
const base={for:16,des:14,cos:14,int:12,sag:14,car:18,punti_ferita:100,pf_attuali:80,regolamento:"2014",equipaggiamento:["Spada lunga","Pugnale","Arco corto"]};
const multi=(p,f)=>({...base,...multiclassComposition([{classe:"Paladino",livello:p,sottoclasse:"Giuramento di Devozione"},{classe:"Guerriero",livello:f}] )});
const input={target:"Alleato",meters:3,friendly:true,against:"other",first:8,modifier:3,dc:15,mode:"normal"};
test("Paladin aura is strictly class-level, self-only automatic save bonus and ally range/roll with no action spent",()=>{
 const a=multi(6,5);expect(paladinAuraInfo(a)).toMatchObject({level:6,range:3,bonus:4,conscious:true,courage:false});expect(paladinAuraInfo(multi(5,6))).toBeNull();
 const check=resolveCheck(a,{kind:"save",ability:"des",roll:10});expect(check.parts).toContainEqual({label:"Aura di Protezione",value:4});
 const p=paladinAllySave(a,input);expect(paladinAuraLast({...a,...p})).toMatchObject({target:"Alleato",total:15,bonus:4,success:true});expect(turnState({...a,...p})).toEqual(turnState(a));
 expect(()=>paladinAllySave(a,{...input,meters:3.1})).toThrow();expect(()=>paladinAllySave(a,{...input,friendly:false})).toThrow();expect(()=>paladinAllySave({...a,pf_attuali:0},input)).toThrow();
 const other=paladinAllySave(a,{...input,mode:"advantage",second:16,otherAura:5});expect(other.aura_paladino_gioco.last).toMatchObject({natural:16,bonus:5,total:24});expect(paladinAuraBonus({...a,car:8})).toBe(1);
 expect(paladinAuraBonus({...a,effetti_attivi:[{kind:"condition",name:"Privo di sensi"}]})).toBe(0);
});
test("Courage has the class-level range, records immunity without a roll and blocks self frightened",()=>{
 const a=multi(10,8),b=multi(18,2);expect(paladinCourageActive(a)).toBe(true);expect(paladinAuraInfo(a).range).toBe(3);expect(paladinAuraInfo(b).range).toBe(9);
 expect(()=>paladinAllySave(a,{target:"Alleato",meters:9,friendly:true,against:"fear"})).toThrow();const p=paladinAllySave(b,{target:"Alleato",meters:9,friendly:true,against:"fear"});expect(paladinAuraLast({...b,...p})).toMatchObject({immune:true,against:"fear"});
 expect(classDefenseTraits(gameClassContexts(b),b).conditions).toContain("spaventata");expect(()=>addCondition(b,{id:"fear",name:"Spaventata",duration:"1 minuto"})).toThrow(/immune/);
 const unconscious={...b,effetti_attivi:[{kind:"condition",name:"Priva di sensi"}]};expect(paladinCourageActive(unconscious)).toBe(false);expect(classDefenseTraits(gameClassContexts(unconscious),unconscious).conditions).not.toContain("spaventato");
});
const source={edition:"2014",title:"Fixture"};
const w=(id,name,category,damageDice,thrown=false)=>({id,name,source,category,damageDice,damageType:"perforante",thrown,finesse:id==="dagger",twoHanded:false,properties:thrown?"Lancio":""});
const sword=w("sword","Spada lunga","guerra_mischia","1d8"),dagger=w("dagger","Pugnale","semplice_mischia","1d4",true),bow=w("bow","Arco corto","semplice_distanza","1d6");
const catalog={edition:"2014",classes:[{name:"Paladino",source,progression:[{level:5,label:"Attacco Extra"}]}],weapons:[sword,dagger,bow]};
const hit={weaponId:"sword",mode:"melee",roll:"normal",outcome:"hit",target:"other",targetCreature:true,nearbyEnemy:false};
test("Improved Divine Smite automatically records independent damage each Paladin 11 hit and doubles critical dice, no slot spend",()=>{
 let a=multi(11,2);a={...a,slot_incantesimi:classSlots(a)};const original=a.slot_incantesimi;
 const p=recordClassAttack(a,gameClassContexts(a)[0],catalog,{...hit,damageRolls:[5],improvedSmiteRolls:[6]});a={...a,...p};const r=attackLedger(a)[0];expect(r).toMatchObject({resolvedWeaponDamage:8,improvedSmite:{dice:1,type:"radioso",rolls:[6],total:6}});expect(a.slot_incantesimi).toEqual(original);expect(eligibleSmite(a)).toHaveLength(1);
 a={...a,...nextRound(a)};const q=recordClassAttack(a,gameClassContexts(a)[0],catalog,{...hit,outcome:"critical",damageRolls:[3,4],improvedSmiteRolls:[8,2]});expect(attackLedger({...a,...q})[0].improvedSmite).toMatchObject({dice:2,total:10});
 expect(()=>recordClassAttack(a,gameClassContexts(a)[0],catalog,{...hit,outcome:"critical",improvedSmiteRolls:[8]})).toThrow();expect(()=>recordClassAttack(a,gameClassContexts(a)[0],catalog,{...hit,improvedSmiteRolls:[9]})).toThrow();
 const pending=recordClassAttack(a,gameClassContexts(a)[0],catalog,hit);expect(attackLedger({...a,...pending})[0].improvedSmite).toEqual({dice:1,type:"radioso"});
});
test("distinct rules: thrown melee weapon can carry automatic radiant damage, never ordinary ranged weapon, object, miss, or lower Paladin level",()=>{
 const a=multi(11,2),b=multi(10,3);const context=gameClassContexts(a)[0];
 const p=recordClassAttack(a,context,catalog,{...hit,weaponId:"dagger",mode:"ranged",improvedSmiteRolls:[5]});const thrown={...a,...p};expect(attackLedger(thrown)[0].improvedSmite.total).toBe(5);expect(eligibleSmite(thrown)).toHaveLength(0);
 for(const fields of [{weaponId:"bow",mode:"ranged"},{weaponId:"unarmed"},{targetCreature:false},{outcome:"miss"}]){const result=recordClassAttack(a,context,catalog,{...hit,...fields});expect(attackLedger({...a,...result})[0].improvedSmite).toBeUndefined();expect(()=>recordClassAttack(a,context,catalog,{...hit,...fields,improvedSmiteRolls:[4]})).toThrow();}
 expect(weaponAttackProfile(b,sword,hit,catalog).improvedSmite).toBeNull();expect(weaponAttackProfile(a,sword,{...hit,outcome:"miss"},catalog).improvedSmite).toBeNull();
 expect(resolveImprovedSmite(weaponAttackProfile(a,sword,{...hit,damageTypeOverride:"forza"},catalog),[5],"hit")).toMatchObject({type:"forza",total:5});
});

test('Oath of Devotion immunity to charm starts at Paladin 7 and expands only at Paladin 18; unconscious stops it',()=>{
 const a=multi(7,6),b=multi(18,2),other={...a,...multiclassComposition([{classe:'Paladino',livello:7,sottoclasse:'Giuramento di Vendetta'},{classe:'Guerriero',livello:6}])};
 expect(paladinAuraInfo(a)).toMatchObject({devotion:true,courage:false,range:3});expect(paladinAuraInfo(multi(6,7)).devotion).toBe(false);expect(paladinAuraInfo(other).devotion).toBe(false);
 const p=paladinAllySave(a,{target:'Alleato',meters:3,friendly:true,against:'charm'});expect(paladinAuraLast({...a,...p})).toMatchObject({immune:true,against:'charm'});
 expect(()=>paladinAllySave(a,{target:'Alleato',meters:9,friendly:true,against:'charm'})).toThrow();expect(paladinAllySave(b,{target:'Alleato',meters:9,friendly:true,against:'charm'}).aura_paladino_gioco.last.immune).toBe(true);
 expect(()=>addCondition(a,{id:'charm',name:'Affascinata',duration:'1 minuto'})).toThrow(/immune/);const asleep={...a,effetti_attivi:[{kind:'condition',name:'Incosciente'}]};expect(classDefenseTraits(gameClassContexts(asleep),asleep).conditions).not.toContain('affascinata');
});
