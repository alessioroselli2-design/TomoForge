import {giantStrikeTypes,giantStrikeInfo,giantStrikeEligible,giantStrikeChoice,giantStrikeAttackAvailable,giantStrikeDC,giantCloudInvisible,configureGiantStrike,expireGiantStrike} from "./giantFeatRules";
import {abilityAdvancePatch,verifiedAdvanceFeats} from "./abilityAdvance";
import {classContext,classFeatures} from "./classFeatures";
import {recordClassAttack} from "./combatActions";
import {nextRound,activateSpell} from "./characterLivingCards";
import {restGame} from "./characterPlay";
const source={edition:"2014",title:"Manuale"};
const sword={id:"sword",name:"Spada Lunga",source,category:"guerra_mischia",finesse:false,thrown:false,twoHanded:false,damageDice:"1d8",damageType:"tagliente",properties:"Versatile (1d10)"};
const javelin={id:"javelin",name:"Giavellotto",source,category:"semplice_mischia",finesse:false,thrown:true,twoHanded:false,damageDice:"1d6",damageType:"perforante",properties:"Lancio"};
const bow={id:"bow",name:"Arco Lungo",source,category:"guerra_distanza",finesse:false,thrown:false,twoHanded:true,damageDice:"1d8",damageType:"perforante",properties:"Due mani"};
const catalog={edition:"2014",classes:[{name:"Guerriero",source,progression:[{level:5,label:"Attacco Extra"}]}],weapons:[sword,javelin,bow],feats:[{id:"gs",name:"Colpo dei Giganti",source}]};
const base={classe:"Guerriero",sottoclasse:"Campione",livello:6,regolamento:"2014",for:16,des:14,cos:14,int:12,sag:10,car:10,punti_ferita:50,pf_attuali:50,bonus_competenza:"+3",equipaggiamento:[sword.name,javelin.name,bow.name]};
const acquire=kind=>({...base,...abilityAdvancePatch({...base,livello:5},{livello:6,punti_ferita:50,pf_attuali:50,bonus_competenza:3},{name:"Guerriero",level:6,catalog,choice:{mode:"feat",feat:"gs",giantStrike:kind}})});
const attack=(a,changes)=>recordClassAttack(a,classContext(a),catalog,{weaponId:"sword",mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false,channel:"action",...changes});
test("immutable verified Colpo dei Giganti choice, martial/background prerequisites, PB pool",()=>{
 expect(giantStrikeEligible(base,catalog)).toBe(true);
 expect(giantStrikeEligible({...base,classe:"Mago"},catalog)).toBe(false);
 expect(giantStrikeEligible({...base,classe:"Mago",background:"Gigante trovatello"},catalog)).toBe(true);
 expect(verifiedAdvanceFeats({...base,classe:"Mago"},catalog)).toEqual([]);
 expect(()=>acquire("fake")).toThrow();
 expect(giantStrikeChoice(acquire("cloud"))).toBe("cloud");
 expect(giantStrikeInfo(acquire("fire")).pool.available).toBe(3);
 expect(()=>configureGiantStrike(acquire("cloud"),"fire",catalog)).toThrow();
 expect(configureGiantStrike({...base,talenti:["Colpo dei Giganti"]},"stone",catalog).talenti[0].colpo_giganti).toBe("stone");
});
test("each of the six verified hits uses its actual dice, saves and duration",()=>{
 for(const [kind,spec] of Object.entries(giantStrikeTypes)){
  const a=acquire(kind),p=attack(a,{giantStrike:{target:"Guardia",rolls:[spec.die],ability:"for",saveTotal:11}});
  const b={...a,...p},event=p.turno_gioco.attacks[0].giantStrike;
  expect(event).toMatchObject({kind,damage:spec.die,type:kind==="hill"?"tagliente":spec.type,dc:spec.save?14:null,success:spec.save?false:null});
  if(spec.effect)expect(event.effect).toBe(spec.effect);
  expect(giantStrikeInfo(b).pool.available).toBe(2);
  expect(giantStrikeAttackAvailable(b,{weapon:sword,mode:"melee",outcome:"hit"})).toBeNull();
  const next={...b,...nextRound(b)};expect(giantStrikeAttackAvailable(next,{weapon:sword,mode:"melee",outcome:"hit"})).not.toBeNull();
  expect(next.colpo_giganti_gioco.effects).toEqual([]);
  expect(giantCloudInvisible(b)).toBe(kind==="cloud");expect(giantCloudInvisible(next)).toBe(false);
  expect(giantStrikeInfo({...b,...restGame(b,"breve")}).pool.available).toBe(2);
  expect(giantStrikeInfo({...b,...restGame(b,"lungo")}).pool.available).toBe(3);
 }
});
test("miss and bow are rejected, thrown javelin works, critical rolls doubled, successful save suppresses effect not damage",()=>{
 const a=acquire("frost"),gift={target:"Guardia",rolls:[6],ability:"cos",saveTotal:13};
 expect(()=>attack(a,{outcome:"miss",giantStrike:gift})).toThrow();
 expect(()=>attack(a,{weaponId:"bow",mode:"ranged",giantStrike:gift})).toThrow();
 expect(()=>attack(a,{outcome:"critical",giantStrike:gift})).toThrow();
 const p=attack(a,{weaponId:"javelin",mode:"ranged",outcome:"critical",giantStrike:{...gift,rolls:[6,5]}});
 expect(p.turno_gioco.attacks[0].giantStrike).toMatchObject({damage:11,success:true});
 expect(p.colpo_giganti_gioco.effects).toEqual([]);
});
test("cloud is consumed by next actual attack roll, including own extra attack; no extra activation this turn",()=>{
 const a=acquire("cloud");
 const p=attack(a,{giantStrike:{target:"Guardia",rolls:[3],ability:"for",saveTotal:8}});
 const b={...a,...p};
 expect(giantCloudInvisible(b)).toBe(true);
 const q=attack(b,{outcome:"miss"});
 expect(q.turno_gioco.attacks[1].roll).toBe("advantage");
 expect(giantCloudInvisible({...b,...q})).toBe(false);
 expect(()=>attack(b,{giantStrike:{target:"Guardia",rolls:[3],ability:"for",saveTotal:8}})).toThrow();
});
