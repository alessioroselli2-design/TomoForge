import {recordFamiliar} from "./warlockInvocationFeatures";
import {pactFamiliarAttackHint,pactFamiliarAttackResult,pactFamiliarAttackProfiles,pactFamiliarFormHasNoAttack} from './pactFamiliarAttacks';
const base={classe:'Warlock',livello:5,regolamento:'2014',car:18,suppliche_conosciute:[],privilegi_classe_gioco:{version:1,active:{},marks:{},items:{'warlock-pact':['chain']},short:false,long:false}};
const invested=()=>{const a={...base,suppliche_conosciute:['investment-chain']};return {...a,...recordFamiliar(a,{name:'Nox',movement:'fly',distance:3})};};
test('PHB Imp attack and secondary poison use stat block, critical doubles attack dice only, poison half rounded down',()=>{
 const input={distance:1.5,first:20,ac:99,rolls:[2,4],saveTotal:11,poisonRolls:[3,4,4]};const p=pactFamiliarAttackResult(base,'Imp',input);expect(p).toMatchObject({outcome:'critical',physical:9,type:'perforante',poison:{dc:11,damage:5,success:true},magical:false,sourcePage:306});
 expect(pactFamiliarAttackResult(base,'Imp',{...input,saveTotal:10}).poison.damage).toBe(11);expect(()=>pactFamiliarAttackResult(base,'Imp',{...input,poisonRolls:[3,4,4,3,4,4]})).toThrow();expect(()=>pactFamiliarAttackResult(base,'Imp',{...input,distance:2})).toThrow();
});
test('Investment makes the attack magical and uses warlock spell DC for a familiar saving throw, not its attack bonus',()=>{
 const a=invested(),p=pactFamiliarAttackResult(a,'Quasit',{distance:1,first:12,ac:16,rolls:[4],saveTotal:14,poisonRolls:[3,4]});expect(p).toMatchObject({total:16,physical:7,magical:true,poison:{dc:15,success:false,damage:7,poisonedRounds:10,repeatSave:true}});
 expect(pactFamiliarAttackResult(a,'Pseudodrago',{attackId:'sting',distance:1,first:12,ac:15,rolls:[2],saveTotal:10}).poison).toMatchObject({unconscious:true,poisonedRounds:600,damage:0});
});
test('Sprite range, actual disadvantage and fixed unconscious threshold; ordinary forms only from verified profiles',()=>{
 const a=invested(),opts={attackId:'bow',distance:13,first:16,second:4,ac:11,saveTotal:5};expect(pactFamiliarAttackHint(a,'Spiritello',opts).rollMode).toBe('disadvantage');expect(pactFamiliarAttackResult(a,'Spiritello',opts).outcome).toBe('miss');const p=pactFamiliarAttackResult(a,'Spiritello',{...opts,ac:10});expect(p).toMatchObject({physical:1,poison:{dc:15,unconscious:true}});expect(pactFamiliarAttackResult(a,'Spiritello',{...opts,ac:10,saveTotal:10}).poison.unconscious).toBe(false);
 expect(pactFamiliarAttackProfiles('Gufo')[0]).toMatchObject({bonus:3,fixed:1,type:'tagliente'});expect(pactFamiliarAttackProfiles('Granchio')[0]).toMatchObject({bonus:0,fixed:1,type:'contundente'});expect(()=>pactFamiliarAttackResult(a,'Granchio',{})).toThrow();expect(pactFamiliarFormHasNoAttack('Rana (rospo)')).toBe(true);expect(()=>pactFamiliarAttackResult(a,'Rana (rospo)',{})).toThrow();
});


test('Owner Monster Manual ordinary forms verified: full-health rule, poison and automatic grapple',()=>{
 const a=invested();const p=pactFamiliarAttackResult(a,'Piovra',{distance:1,first:12,ac:10,rolls:[]});expect(p).toMatchObject({physical:1,grappleDC:10,sourceBook:'MM',sourcePage:330});
 expect(pactFamiliarAttackProfiles('Faina')[0]).toMatchObject({bonus:5,fixed:1});expect(pactFamiliarAttackProfiles('Lucertola')[0]).toMatchObject({bonus:0,fixed:1});expect(pactFamiliarFormHasNoAttack('Cavalluccio marino')).toBe(true);
 const q=pactFamiliarAttackResult(a,'Pesce (quipper)',{distance:1,first:2,second:12,ac:15,targetBelowMax:true,rolls:[]});expect(q).toMatchObject({rollMode:'advantage',physical:1,outcome:'hit'});
 expect(pactFamiliarAttackResult(a,'Ragno',{distance:1,first:12,ac:10,rolls:[],saveTotal:14,poisonRolls:[3]}).poison).toMatchObject({dc:15,damage:3,success:false});
});

test('Learning Investment alone does not invest a previously summoned familiar',()=>{const a={...base,suppliche_conosciute:['investment-chain']};const p=pactFamiliarAttackResult(a,'Imp',{distance:1,first:12,ac:10,rolls:[1],saveTotal:11,poisonRolls:[1,1,1]});expect(p.magical).toBe(false);expect(p.poison.dc).toBe(11);});
test('Investment overcomes only nonmagical weapon defenses, target cover and actual poison defenses remain',()=>{
 const a=invested(),opts={distance:1,first:12,ac:15,rolls:[3],saveTotal:14,poisonRolls:[3,3,4],physicalDefense:'nonmagical-resistant',poisonDefense:'resistant'};
 expect(pactFamiliarAttackResult(a,'Imp',opts)).toMatchObject({physical:6,rawPhysical:6,magical:true,poison:{dc:15,rawDamage:10,damage:5,success:false}});
 expect(pactFamiliarAttackResult(base,'Imp',opts)).toMatchObject({physical:3,magical:false});
 expect(pactFamiliarAttackResult(a,'Imp',{...opts,physicalDefense:'resistant'}).physical).toBe(3);
 expect(pactFamiliarAttackResult(a,'Imp',{...opts,cover:'three-quarters'})).toMatchObject({effectiveAC:20,outcome:'miss',physical:0});
 expect(()=>pactFamiliarAttackResult(a,'Imp',{...opts,cover:'full'})).toThrow();
 expect(pactFamiliarAttackResult(a,'Imp',{...opts,unseenTarget:true,second:1})).toMatchObject({rollMode:'disadvantage',outcome:'miss'});
 expect(pactFamiliarAttackResult(a,'Imp',{...opts,unseenTarget:true,targetCannotSeeFamiliar:true})).toMatchObject({rollMode:'normal',outcome:'hit'});
 const p=pactFamiliarAttackResult(a,'Pseudodrago',{attackId:'sting',distance:1,first:15,ac:15,rolls:[3],saveTotal:5,poisonConditionImmune:true,poisonDefense:'immune'});expect(p.poison).toMatchObject({damage:0,poisonedRounds:0,unconscious:false,conditionImmune:true});
});
