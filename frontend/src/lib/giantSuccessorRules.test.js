import {giantSuccessors,giantSuccessorEligible,giantSuccessorInfo,giantSuccessorResistance,giantStoneThrow,stoneDarkvision,giantStormActive,giantStormStart,giantStormTarget,giantStormTargetStart,giantHillBulwark} from "./giantSuccessorRules";
import {verifiedAdvanceFeats,abilityAdvancePatch} from "./abilityAdvance";
import {classContext,classFeatures} from "./classFeatures";
import {recordGiantFireBurst,recordClassAttack,attackRemaining} from "./combatActions";
import {resolveDamageEvent,damageReactionOptions,incomingAdvantageBlocked} from "./advancedClassRules";
import {restGame} from "./characterPlay";
import {spendHitDie} from "./hitDice";
import {nextRound,addCondition} from "./characterLivingCards";
const source={edition:"2014",title:"Manuale"};
const sword={id:"sword",name:"Spada Lunga",source,category:"guerra_mischia",finesse:false,thrown:false,twoHanded:false,damageDice:"1d8",damageType:"tagliente",properties:"Versatile (1d10)"};
const catalog={edition:"2014",classes:[{name:"Guerriero",source,progression:[{level:5,label:"Attacco Extra"}]}],weapons:[sword],feats:Object.entries(giantSuccessors).map(([id,p])=>({id,name:p.name,source}))};
const base={classe:"Guerriero",sottoclasse:"Campione",livello:6,regolamento:"2014",for:16,des:14,cos:14,int:12,sag:16,car:14,punti_ferita:50,pf_attuali:20,bonus_competenza:"+3",equipaggiamento:[sword.name]};
const acquire=kind=>{const key="giant-"+kind,p=giantSuccessors[key],a={...base,livello:5,talenti:[{nome:"Colpo dei Giganti",colpo_giganti:kind}]};return {...a,...abilityAdvancePatch(a,{livello:6,punti_ferita:50,pf_attuali:20,bonus_competenza:3},{name:"Guerriero",level:6,catalog,choice:{mode:"feat",feat:key,ability:p.stats[0]}})};};
test("six successors match immutable prerequisite and level four, only permitted ASI",()=>{
 for(const [key,p] of Object.entries(giantSuccessors)){
  const a={...base,livello:3,talenti:[{nome:"Colpo dei Giganti",colpo_giganti:p.kind}]};
  expect(giantSuccessorEligible(a,key,3)).toBe(false);expect(giantSuccessorEligible(a,key,4)).toBe(true);
  expect(verifiedAdvanceFeats(a,catalog,4).map(r=>r.id)).toEqual([key]);
  expect(verifiedAdvanceFeats({...a,talenti:[]},catalog,4)).toEqual([]);
  const b=acquire(p.kind),info=giantSuccessorInfo(b,key);expect(Number(b.for)).toBe(17);
  expect(info).toMatchObject({ability:"for",dc:14,pb:3});
  if(p.resource)expect(info.pool.available).toBe(3);
 }
});
test("fire replaces actual single attack, damage and blind on failures, same turn blocked, fire resistance",()=>{
 const a=acquire("fire"),c=classContext(a),targets=[{target:"Orco",distance:4.5,saveTotal:12},{target:"Gnoll",distance:3,saveTotal:14}];
 expect(giantSuccessorResistance(a)).toContain("fuoco");
 const p=recordGiantFireBurst(a,c,catalog,{targets,roll:6});
 expect(p.talenti_giganti_gioco.last.results).toEqual([{target:"Orco",save:12,dc:14,success:false,damage:9,blindUntil:2},{target:"Gnoll",save:14,dc:14,success:true,damage:4,blindUntil:null}]);
 const b={...a,...p};expect(p.turno_gioco.attacks[0].foregone).toBe(true);expect(attackRemaining(b,c,catalog)).toBe(1);
 expect(()=>recordGiantFireBurst(b,c,catalog,{targets,roll:6})).toThrow();
 expect(recordClassAttack(b,c,catalog,{weaponId:"sword",mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false}).turno_gioco.attacks).toHaveLength(2);
 expect(giantSuccessorInfo({...b,...restGame(b,"lungo")},"giant-fire").pool.available).toBe(3);
});
test("stone exact spell attack, critical, actual STR save and darkvision additive",()=>{
 const a=acquire("stone");
 expect(stoneDarkvision(a,0)).toBe(18);expect(stoneDarkvision(a,18)).toBe(36);
 const p=giantStoneThrow(a,{target:"Orco",distance:18,first:20,ac:30,rolls:[5,6],saveTotal:13});
 expect(p.turno_gioco.bonus).toBe(true);expect(p.talenti_giganti_gioco.last).toMatchObject({outcome:"critical",damage:11,prone:true,dc:14,total:26});
 expect(giantSuccessorInfo({...a,...p},"giant-stone").pool.available).toBe(2);
 expect(()=>giantStoneThrow({...a,...p},{target:"Orco",distance:18,first:20,ac:30,rolls:[5,6],saveTotal:13})).toThrow();
 const q=giantStoneThrow(a,{target:"Orco",distance:5,first:1,ac:5});expect(q.talenti_giganti_gioco.last.damage).toBe(0);
});
test("frost after real damage and cloud resist only once + destination, both use reaction/pool",()=>{
 const frost=acquire("frost"),cloud=acquire("cloud");
 expect(giantSuccessorResistance(frost)).toContain("freddo");
 expect(damageReactionOptions(frost,"visible-hit").map(r=>r.key)).toContain("giant-frost");
 expect(damageReactionOptions(frost,"unseen-hit").map(r=>r.key)).not.toContain("giant-frost");
 const p=resolveDamageEvent(frost,{amount:10,type:"Tagliente",kind:"visible-hit",reaction:"giant-frost",giantFrostInput:{target:"Orco",distance:9,roll:5,saveTotal:13}});
 expect(p.damage).toBe(10);expect(p.patch.turno_gioco.reaction).toBe(true);expect(p.patch.talenti_giganti_gioco.last.damage).toBe(8);
 expect(()=>resolveDamageEvent({...frost,resistenze:["fuoco"]},{amount:1,type:"Fuoco",kind:"visible-hit",reaction:"giant-frost",giantFrostInput:{target:"Orco",distance:9,roll:5,saveTotal:13}})).toThrow();
 const q=resolveDamageEvent({...cloud,resistenze:["fuoco"]},{amount:11,type:"Fuoco",kind:"visible-hit",reaction:"giant-cloud",giantCloudInput:{target:"Guardia",destination:"Dietro la porta",distance:9,spaceVisible:true,unoccupied:true}});
 expect(q.damage).toBe(5);expect(q.patch.turno_gioco.reaction).toBe(true);expect(q.patch.talenti_giganti_gioco.last.destination).toBe("Dietro la porta");
});
test("storm aura actual bonus, resistance, incoming advantage blocked; target still slowed until its next turn",()=>{
 const a=acquire("storm"),b={...a,...giantStormStart(a)};
 expect(giantStormActive(b)).toBe(true);const incapacitated={...b,...addCondition(b,{id:"incap",name:"Incapacitato",mode:"manual"})};expect(incapacitated.talenti_giganti_gioco.stormUntil).toBeNull();expect(giantSuccessorResistance(b)).toEqual(["fulmine","tuono"]);expect(incomingAdvantageBlocked(b)).toBe(true);
 expect(resolveDamageEvent(b,{amount:11,type:"Fulmine",kind:"other"}).damage).toBe(5);
 expect(()=>resolveDamageEvent(b,{amount:11,type:"Fuoco",kind:"visible-hit",incomingAttackMode:"advantage"})).toThrow(/Aura/);
 const p=giantStormTarget(b,{target:"Orco",distance:3,beganTurn:true,totalCover:false,saveTotal:13});
 expect(p.talenti_giganti_gioco.last.halfSpeed).toBe(true);
 expect(()=>giantStormTarget({...b,...p},{target:"Orco",distance:3,beganTurn:true,totalCover:false,saveTotal:13})).toThrow();
 const next={...b,...p,...nextRound({...b,...p})};expect(giantStormActive(next)).toBe(false);expect(next.talenti_giganti_gioco.stormTargets).toHaveLength(1);
 expect(giantStormTargetStart(next,"Orco").talenti_giganti_gioco.stormTargets).toEqual([]);
});
test("hill bulwark reacts and one meal bonus per completed short rest with actual spent hit die",()=>{
 const a=acquire("hill"),p=giantHillBulwark(a,{forcedDistance:1.5,prone:true});
 expect(p.turno_gioco.reaction).toBe(true);expect(p.talenti_giganti_gioco.last).toMatchObject({prevented:1.5,pronePrevented:true});
 const b={...a,...restGame(a,"breve")},q=spendHitDie(b,{classId:"fighter",roll:5,hillMeal:true});
 expect(q.healing).toBe(12);expect(q.patch.talenti_giganti_gioco.mealUsed).toBe(true);
 expect(()=>spendHitDie({...b,...q.patch},{classId:"fighter",roll:5,hillMeal:true})).toThrow();
 const c={...b,...q.patch,...restGame({...b,...q.patch},"breve")};expect(spendHitDie(c,{classId:"fighter",roll:2,hillMeal:true}).healing).toBe(9);
});
