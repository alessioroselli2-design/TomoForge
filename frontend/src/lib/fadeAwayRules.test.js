import {fadeAwayAvailable,fadeAway,fadeAwayInvisible,fadeAwayState,spellBreaksFadeAway} from "./fadeAwayRules";
import {verifiedAdvanceFeats,abilityAdvancePatch} from "./abilityAdvance";
import {changeVitals,restGame} from "./characterPlay";
import {resolveDamageEvent} from "./advancedClassRules";
import {recordClassAttack,attackLedger} from "./combatActions";
import {combatFeatAttackFacts} from "./combatFeats";
import {consumeTurnAction,turnState} from "./turnActions";
import {classContext,classFeatures,featurePool} from "./classFeatures";
import {nextRound,activateSpell,spellAttackAugmentPlan} from "./characterLivingCards";
const source={title:"Guida Onnicomprensiva di Xanathar",edition:"2014",page:76},feat={id:"fade",name:"Scomparire",source};
const f={classe:"Guerriero",livello:3,regolamento:"2014",razza:"Gnomo",for:16,des:14,cos:14,int:12,sag:10,car:14,punti_ferita:36,pf_attuali:36,classe_armatura:12,talenti:[]};
const a={...f,livello:4,talenti:[feat.name]},merge=(x,p)=>({...x,...p});
const cat={edition:"2014",feats:[feat],weapons:[],classes:[{name:"Guerriero",source,progression:[{level:1,label:"Stile di Combattimento"}]}]};
const pool=x=>featurePool(x,classFeatures(x).find(f=>f.id==="fade-away")).available;
const trigger=x=>merge(x,changeVitals(x,"damage",3));
const activate=x=>merge(x,fadeAway(x));
test("gnome only, including deep gnome, DES/INT improvement and independent short rest pool",()=>{
 expect(verifiedAdvanceFeats(f,cat)).toEqual([feat]);expect(verifiedAdvanceFeats({...f,razza:"Gnomo delle Profondità"},cat)).toEqual([feat]);expect(verifiedAdvanceFeats({...f,razza:"Halfling"},cat)).toHaveLength(0);
 for(const ability of ["des","int"]){const p=abilityAdvancePatch(f,{livello:4,punti_ferita:"40",pf_attuali:"40"},{name:"Guerriero",level:4,catalog:cat,choice:{mode:"feat",feat:feat.id,ability}});expect(p[ability]).toBe(String(f[ability]+1));}
 expect(pool(a)).toBe(1);expect(fadeAwayAvailable(a)).toBe(false);expect(()=>fadeAway(a)).toThrow();
});
test("actual damage includes temp HP but not zero damage, character must be able to react, pending clears on unrelated action",()=>{
 expect(fadeAwayAvailable(merge(a,changeVitals(a,"damage",0)))).toBe(false);
 const b=trigger({...a,pf_temporanei:10});expect(b.pf_attuali).toBe("36");expect(b.pf_temporanei).toBe("7");expect(fadeAwayAvailable(b)).toBe(true);
 expect(fadeAwayAvailable(merge(b,consumeTurnAction(b,"action")))).toBe(false);expect(fadeAwayAvailable(merge(b,nextRound(b)))).toBe(false);
 expect(fadeAwayAvailable(trigger(merge(a,consumeTurnAction(a,"reaction"))))).toBe(false);
 expect(fadeAwayAvailable(trigger({...a,pf_attuali:2}))).toBe(false);
 const immunity={...a,resistenze_danno:"Fuoco"};const hit=resolveDamageEvent(immunity,{amount:3,kind:"other",type:"Fuoco"});expect(hit.damage).toBeGreaterThan(0);
});
test("invisible through end of next turn, no concentration; attacks break on even a miss, short rest restores use",()=>{
 const b=activate(trigger(a));expect(pool(b)).toBe(0);expect(turnState(b).reaction).toBe(true);expect(fadeAwayInvisible(b)).toBe(true);expect(b.effetti_attivi).toBeUndefined();
 expect(combatFeatAttackFacts(b,null,{mode:"melee"},"miss","normal").roll).toBe("advantage");
 expect(combatFeatAttackFacts(b,null,{mode:"melee",shadowSeen:true},"miss","normal").roll).toBe("normal");
 const c=merge(b,nextRound(b));expect(fadeAwayInvisible(c)).toBe(true);expect(fadeAwayInvisible(merge(c,nextRound(c)))).toBe(false);
 const d=merge(c,recordClassAttack(c,classContext(c),cat,{weaponId:"unarmed",mode:"melee",roll:"normal",outcome:"miss",target:"other",nearbyEnemy:false}));expect(attackLedger(d)[0].roll).toBe("advantage");expect(fadeAwayInvisible(d)).toBe(false);
 const e=merge(b,restGame(b,"breve"));expect(fadeAwayInvisible(e)).toBe(false);expect(pool(e)).toBe(1);
});
test("healing and harmless non-attack casting do not break, attack or forced save and actual damage do",()=>{
 const heal={attributes:{durata:"Istantanea",infligge_danno:false}},fire={attributes:{durata:"Istantanea",tiro_salvezza:"Destrezza",infligge_danno:true}},ray={attributes:{attacco_incantesimo:"ranged"}},periodic={attributes:{tiro_salvezza:"Costituzione",danno_periodico_verificato:{mode:"save"}}};
 expect(spellBreaksFadeAway(heal,null)).toBe(false);expect(spellBreaksFadeAway(fire,null)).toBe(true);expect(spellBreaksFadeAway(ray,null)).toBe(true);
 expect(spellBreaksFadeAway(periodic,null)).toBe(false);expect(spellBreaksFadeAway(periodic,{total:3})).toBe(true);
 const b=activate(trigger(a));expect(fadeAwayInvisible(merge(b,changeVitals(b,"heal",2)))).toBe(true);
});
