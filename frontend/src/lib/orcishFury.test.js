import {orcishFuryInfo,orcFuryReactionAvailable,orcFuryDamagePlan,orcFuryDamage} from "./orcishFury";
import {verifiedAdvanceFeats,abilityAdvancePatch} from "./abilityAdvance";
import {weaponAttackProfile} from "./weaponAttackRules";
import {recordClassAttack,attackLedger} from "./combatActions";
import {combatFeatReactionOptions} from "./combatFeats";
import {classContext,classFeatures,featurePool} from "./classFeatures";
import {resolveDamageEvent} from "./advancedClassRules";
import {consumeTurnAction,turnState} from "./turnActions";
import {nextRound} from "./characterLivingCards";
import {restGame} from "./characterPlay";
const source={title:"Guida Onnicomprensiva di Xanathar",edition:"2014",page:75},feat={id:"orc-feat",name:"Furia Orchesca",source},w={id:"axe",name:"Ascia Bipenne",source,category:"guerra_mischia",damageDice:"1d12",damageType:"tagliente",twoHanded:true},bow={id:"bow",name:"Arco Corto",source,category:"semplice_distanza",damageDice:"1d6",damageType:"perforante",twoHanded:true};
const cat={edition:"2014",feats:[feat],weapons:[w,bow],classes:[{name:"Guerriero",source,progression:[{level:1,label:"Stile di Combattimento"}]}]};
const f={classe:"Guerriero",livello:3,regolamento:"2014",razza:"Mezzorco",for:16,des:14,cos:14,int:12,sag:10,car:14,punti_ferita:36,pf_attuali:36,classe_armatura:12,talenti:[],equipaggiamento:[w.name,bow.name]};
const a={...f,livello:4,talenti:[feat.name]},merge=(x,p)=>({...x,...p});
const pool=(x,id)=>featurePool(x,classFeatures(x).find(f=>f.id===id)).available;
const hit=(x,id=w.id,more={})=>recordClassAttack(x,classContext(x),cat,{weaponId:id,mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false,grip:"two",...more});
test("Furia Orchesca: half-orc-only advancement +1 STR/CON, independent short-rest pool",()=>{
 expect(verifiedAdvanceFeats(f,cat)).toEqual([feat]);expect(verifiedAdvanceFeats({...f,razza:"Orco"},cat)).toHaveLength(0);
 for(const ability of ["for","cos"]){const p=abilityAdvancePatch(f,{livello:4,punti_ferita:"40",pf_attuali:"40"},{name:"Guerriero",level:4,catalog:cat,choice:{mode:"feat",feat:feat.id,ability}});expect(p[ability]).toBe(String(f[ability]+1));}
 expect(pool(a,"orcish-fury")).toBe(1);expect(pool(a,"relentless-endurance")).toBe(1);
});
test("actual weapon hit consumes once, extra die of same type, critical doubles extra dice; short rest restores only the feat",()=>{
 const profile=weaponAttackProfile(a,w,{mode:"melee",grip:"two"},cat);
 expect(orcFuryDamagePlan(a,w,profile,"hit")).toMatchObject({die:12,count:1,type:"tagliente"});expect(orcFuryDamagePlan(a,w,profile,"critical")).toMatchObject({die:12,count:2});
 expect(orcFuryDamagePlan(a,null,profile,"hit")).toBeNull();expect(orcFuryDamagePlan(a,w,profile,"miss")).toBeNull();
 expect(()=>orcFuryDamage(a,w,profile,"hit",[13])).toThrow();
 const p=hit(a,w.id,{damageRolls:[7],damageRerolls:{},orcFuryRolls:[8]});const b=merge(a,p);expect(pool(b,"orcish-fury")).toBe(0);
 expect(attackLedger(b)[0]).toMatchObject({resolvedWeaponDamage:10,orcFury:{die:12,rolls:[8],total:8,type:"tagliente"}});
 const c=merge(b,nextRound(b));expect(()=>hit(c,w.id,{orcFuryRolls:[8]})).toThrow(/Furia Orchesca/);expect(pool(merge(c,restGame(c,"breve")),"orcish-fury")).toBe(1);
 const crit=merge(a,hit(a,w.id,{outcome:"critical",orcFuryRolls:[3,4]}));expect(attackLedger(crit)[0].orcFury.total).toBe(7);
});
test("only actual Relentless Endurance offers immediate independent weapon reaction; misses consume reaction and never the damage pool",()=>{
 const low={...a,pf_attuali:5,pf_temporanei:2};
 expect(orcFuryReactionAvailable(low)).toBe(false);expect(()=>hit(low,w.id,{channel:"reaction",reactionOutside:true,reactionTrigger:"orc-fury-reaction"})).toThrow();
 const nonlethal=merge(low,resolveDamageEvent(low,{amount:5,kind:"other",type:"Fuoco"}).patch);expect(orcFuryReactionAvailable(nonlethal)).toBe(false);
 const saved=merge(low,resolveDamageEvent(low,{amount:7,kind:"other",type:"Fuoco",survivalChoice:"relentless-endurance"}).patch);
 expect(saved.pf_attuali).toBe("1");expect(turnState(saved).orcFuryReaction).toBe(true);expect(orcFuryReactionAvailable(saved)).toBe(true);expect(pool(saved,"orcish-fury")).toBe(1);
 expect(combatFeatReactionOptions(saved,classContext(saved),cat).some(x=>x.key==="orc-fury-reaction")).toBe(true);
 expect(()=>hit(saved,"unarmed",{channel:"reaction",reactionOutside:true,reactionTrigger:"orc-fury-reaction"})).toThrow();
 const p=hit(saved,bow.id,{mode:"ranged",channel:"reaction",reactionOutside:true,reactionTrigger:"orc-fury-reaction",outcome:"miss"}),b=merge(saved,p);
 expect(turnState(b).reaction).toBe(true);expect(turnState(b).orcFuryReaction).toBeUndefined();expect(attackLedger(b)[0]).toMatchObject({orcFuryReaction:true,outcome:"miss",channel:"reaction",mode:"ranged"});expect(pool(b,"orcish-fury")).toBe(1);
 expect(orcFuryReactionAvailable(merge(saved,nextRound(saved)))).toBe(false);expect(orcFuryReactionAvailable(merge(saved,consumeTurnAction(saved,"bonus")))).toBe(false);
 const rest=merge(saved,restGame(saved,"breve"));expect(orcFuryReactionAvailable(rest)).toBe(false);expect(pool(rest,"relentless-endurance")).toBe(0);
 const used=merge(low,consumeTurnAction(low,"reaction"));const savedUsed=merge(used,resolveDamageEvent(used,{amount:7,kind:"other",type:"Fuoco",survivalChoice:"relentless-endurance"}).patch);expect(orcFuryReactionAvailable(savedUsed)).toBe(false);
});
