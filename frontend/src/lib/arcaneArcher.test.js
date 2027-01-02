import {archerInfo,learnArcaneShot,applyArcherHit,archerySaveArrow,curvingShot,graspingMove,archerInitiative,archerTraining} from "./arcaneArcher";
import {recordClassAttack,attackRemaining} from "./combatActions";
import {classContext} from "./classFeatures";
import {nextRound} from "./characterLivingCards";
import {restGame} from "./characterPlay";
import {resolveCheck} from "./checkRules";
const a={classe:"Guerriero",sottoclasse:"Arciere Arcano",regolamento:"2014",livello:18,des:16,for:10,int:16,punti_ferita:80,pf_attuali:50,equipaggiamento:["Arco Lungo"]};
const w={id:"bow",name:"Arco Lungo",category:"guerra_distanza",damageDice:"1d8",damageType:"perforante",source:{edition:"2014"}},catalog={edition:"2014",classes:[{name:"Guerriero",source:{edition:"2014"},progression:[{level:5,label:"Attacco Extra"}]}],weapons:[w]};
const learn=(attrs,keys)=>keys.reduce((b,k)=>({...b,...learnArcaneShot(b,k)}),attrs);
const attack=(b,outcome="hit")=>recordClassAttack(b,classContext(b),catalog,{weaponId:w.id,mode:"ranged",roll:"normal",outcome,target:"other",nearbyEnemy:false,naturalRoll:outcome==="miss"?3:12,archerTarget:outcome==="miss"?"A":"Orco"});
test("Arcane shot actual hit, 2 uses, once per turn, improved dice, initiative and rest",()=>{
 const b=learn(a,["shadow","grasping"]),c={...b,...attack(b)};
 expect(c.turno_gioco.attacks[0].magicalAttack).toBe(true);
 const p=applyArcherHit(c,{index:0,key:"shadow",target:"Orco",rolls:[1,2,3,4],save:10,immune:false});
 expect(p.arciere_arcano_gioco.lastShot).toMatchObject({damage:10,dc:17,success:false});expect(archerInfo({...c,...p}).available).toBe(1);
 expect(()=>applyArcherHit({...c,...p},{index:0,key:"shadow",target:"Orco",rolls:[1,2,3,4],save:10,immune:false})).toThrow();
 const d={...c,...p,...nextRound({...c,...p})},e={...d,...attack(d)},q=applyArcherHit(e,{index:0,key:"grasping",target:"Orco",rolls:[1,2,3,4]});
 expect(archerInfo({...e,...q}).available).toBe(0);
 expect(archerInfo({...e,...q,...archerInitiative({...e,...q})}).available).toBe(1);
 expect(archerInfo({...e,...q,...restGame({...e,...q},"breve")}).available).toBe(2);
 expect(graspingMove({...e,...q},{target:"Orco",turnOwner:"Orco",moved:true,teleport:false,rolls:[1,2,3,4]}).arciere_arcano_gioco.lastMovement.damage).toBe(10);
});
test("Piercing arrow replaces one actual attack with saves and normal weapon plus arcane damage",()=>{
 const b=learn(a,["piercing"]),p=archerySaveArrow(b,{key:"piercing",weaponId:w.id,weaponRolls:[5],rolls:[2,3],targets:[{name:"A",inLine:true,save:10},{name:"B",inLine:true,save:20}]},catalog);
 expect(p.arciere_arcano_gioco.lastShot.results.map(r=>r.damage)).toEqual([13,6]);expect(attackRemaining({...b,...p},classContext(b),catalog)).toBe(2);
});
test("Curving magical arrow rerolls a miss at different target and consumes bonus; knowledge skill actual",()=>{
 const b={...a,...attack(a,"miss")},p=curvingShot(b,{index:0,target:"B",originalTarget:"A",distance:18,natural:15,ac:18});expect(p.turno_gioco).toMatchObject({bonus:true,attacks:[{outcome:"hit",curvingShot:{target:"B"}}]});
 const c={...a,...archerTraining(a,{skill:"Arcano",cantrip:"Prestidigitazione"})};expect(resolveCheck(c,{kind:"skill",skill:"Arcano",roll:10}).total).toBe(19);
});

test("Piercing and Seeking resolve named stunned Dexterity saves without a roll and preserve each other target's actual outcome",()=>{
 const actor={...a,livello:12,sag:16,livelli_classi:[{classe:"Guerriero",livello:7,sottoclasse:"Arciere Arcano"},{classe:"Monaco",livello:5,sottoclasse:"Via della Lunga Morte"}],turno_gioco:{version:1,round:2,action:false,bonus:false,reaction:false,bonusSpell:false,otherSpell:false,slotSpell:false,monkStuns:[{target:"Orco",expiresRound:2},{target:"Drago",expiresRound:2}]}};
 const b=learn(actor,["piercing","seeking"]),options={key:"piercing",weaponId:w.id,weaponRolls:[5],rolls:[4],targets:[{name:"Orco",inLine:true},{name:"Goblin",inLine:true,save:20},{name:"Drago",inLine:true,legendaryResistance:true}]};
 const p=archerySaveArrow(b,options,catalog);
 expect(p.arciere_arcano_gioco.lastShot.results).toEqual([{target:"Orco",save:null,success:false,damage:12,monkStunnedSave:{target:"Orco",ability:"Destrezza",outcome:"failure",legendaryResistance:false}},{target:"Goblin",save:20,success:true,damage:6},{target:"Drago",save:null,success:true,damage:6,monkStunnedSave:{target:"Drago",ability:"Destrezza",outcome:"success",legendaryResistance:true}}]);
 expect(()=>archerySaveArrow(b,{...options,targets:[{name:"Goblin",inLine:true}]},catalog)).toThrow();
 expect(()=>archerySaveArrow(b,{...options,targets:[{name:"Goblin",inLine:true,save:20,legendaryResistance:true}]},catalog)).toThrow(/Leggendaria/);
 const seeking=archerySaveArrow(b,{...options,key:"seeking",targets:[{name:"Orco",seenLastMinute:true,path:true,inRange:true}]},catalog);
 expect(seeking.arciere_arcano_gioco.lastShot.results[0]).toMatchObject({success:false,locationRevealed:true,save:null});
 expect(()=>archerySaveArrow(b,{...options,key:"seeking",targets:[{name:"Orco",seenLastMinute:true,path:false,inRange:true}]},catalog)).toThrow(/percorso/);
});

test("curving shot reassesses the actual new creature: exhaustion selects the lower die, stunned advantage cancels",()=>{
 const turn={version:1,round:2,action:false,bonus:false,reaction:false,bonusSpell:false,otherSpell:false,slotSpell:false,monkStuns:[{target:"Orco",expiresRound:2}]};
 const actor={...a,indebolimento:"3",turno_gioco:turn};const b={...actor,...attack(actor,"miss")};
 const input={index:0,originalTarget:"A",target:"Goblin",distance:12,natural:18,second:2,ac:15};
 expect(curvingShot(b,input).turno_gioco.attacks[0].curvingShot).toMatchObject({natural:2,outcome:"miss",roll:"disadvantage",exhaustionDisadvantage:true});
 expect(()=>curvingShot(b,{...input,second:""})).toThrow(/d20/);
 expect(curvingShot(b,{...input,target:"Orco",second:""}).turno_gioco.attacks[0].curvingShot).toMatchObject({natural:18,outcome:"hit",roll:"normal",monkStunnedTarget:"Orco"});
});
test('Arcane Shot real target save from equipped INT and actual weapon ledger',()=>{
 const dynamic={status:'ready',hasActive:true,scores:{int:22}},b=learn(a,['shadow']),c={...b,...attack(b)};
 expect(archerInfo(c,[],dynamic).dc).toBe(20);
 const p=applyArcherHit(c,{index:0,key:'shadow',target:'Orco',rolls:[1,2,3,4],save:19,immune:false},[],dynamic);
 expect(p.arciere_arcano_gioco.lastShot).toMatchObject({dc:20,success:false,damage:10});
 expect(a.int).toBe(16);
});
