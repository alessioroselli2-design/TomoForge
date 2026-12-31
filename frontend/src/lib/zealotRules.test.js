import {sandboxMultiCharacter,sandboxCharacter} from "./classSandbox";
import {applyClassFeature,classIncapacitated,classState,classEndActive,fanaticalFocusAvailable,rageBeyondDeathActive} from "./classFeatures";
import {changeVitals} from "./characterPlay";
import {nextRound,addCondition,spellCastBlock} from "./characterLivingCards";
import {deathSaveState,deathSaveOptions,resolveDeathSave,stabilizeDeathSave} from "./deathSaves";
import {resolveDamageEvent} from "./advancedClassRules";
import {resolveCheck} from "./checkRules";
import {actionBlock} from "./turnActions";
import {recordClassAttack} from "./combatActions";
const merge=(a,p)=>({...a,...p});
const base=(level=14,other="Guerriero",otherLevel=2)=>({...sandboxMultiCharacter([{classe:"Barbaro",livello:level,sottoclasse:"Cammino dello Zelota"},{classe:other,livello:otherLevel}]),punti_ferita:100,pf_attuali:5,pf_temporanei:0,car:16});
const start=(a=base())=>merge(a,applyClassFeature(a,"rage"));
const down=(a=start())=>merge(a,changeVitals(a,"damage",5));
const next=a=>merge(a,nextRound(a));
const save=(a,roll,more={})=>merge(a,resolveDeathSave(a,{roll,...more}).patch);
const catalog={edition:"2014",classes:[{name:"Barbaro",source:{edition:"2014"},progression:[{level:5,label:"Attacco Extra"}]}]};
const ctx={id:"barbarian",name:"Barbaro",level:14,edition:"2014",sub:"cammino dello zelota"};
test("Zealot 14 stays conscious at zero with real Rage, retains attacks after the required death save, and still cannot cast",()=>{
 let a=down();expect(a.pf_attuali).toBe("0");expect(rageBeyondDeathActive(a)).toBe(true);expect(classIncapacitated(a)).toBe(false);expect(classState(a).active.rage.sustained).toBe(true);
 expect(spellCastBlock(a,{name:"Luce",attributes:{livello:0,tempo_lancio:"1 azione",durata:"1 ora"}})).toMatch(/Ira/);
 a=next(a);expect(actionBlock(a,"action")).toMatch(/tiro salvezza contro morte/);
 a=save(a,10);expect(actionBlock(a,"action")).toBe("");
 const attack=recordClassAttack(a,ctx,catalog,{weaponId:"unarmed",mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false});
 expect(attack.turno_gioco.attacks).toHaveLength(1);expect(attack.privilegi_classe_gioco.active.rage.sustained).toBe(true);
 expect(classIncapacitated(down(start(base(13))))).toBe(true);
});
test("third failure is deferred until Rage ends; stabilization alone cannot cancel it; healing preserves rage",()=>{
 let a=down();a=save(next(a),1);expect(deathSaveState(a).failures).toBe(2);
 a=merge(a,resolveDamageEvent(a,{kind:"melee-hit",amount:1,critical:false}).patch);
 expect(deathSaveState(a)).toMatchObject({status:"deferred",failures:3,cause:"failed"});expect(classIncapacitated(a)).toBe(false);expect(deathSaveOptions(a)).toBeNull();
 expect(()=>stabilizeDeathSave(a)).toThrow();
 const healed=merge(a,changeVitals(a,"heal",1));expect(healed.pf_attuali).toBe("1");expect(healed.tiri_salvezza_morte).toBeNull();expect(classState(healed).active.rage).toBeTruthy();
 const ended=merge(a,classEndActive(a,"rage"));expect(deathSaveState(ended).status).toBe("dead");expect(classIncapacitated(ended)).toBe(true);
 expect(deathSaveState(merge(healed,classEndActive(healed,"rage")))).toBeNull();
 const secondWind=merge(a,applyClassFeature(a,"second-wind",{amount:1}));expect(secondWind.pf_attuali).toBe("3");expect(secondWind.tiri_salvezza_morte).toBeNull();expect(classState(secondWind).active.rage).toBeTruthy();
});
test("massive damage still kills immediately, and actual unconscious condition or expiry ends delayed death",()=>{
 let a=down();a=merge(a,changeVitals(a,"damage",100));expect(deathSaveState(a)).toMatchObject({status:"dead",cause:"massive"});expect(classState(a).active.rage).toBeUndefined();
 let b=down();b=save(next(b),1);b=merge(b,changeVitals(b,"damage",1));expect(deathSaveState(b).status).toBe("deferred");
 const unconscious=merge(b,addCondition(b,{id:"sleep",name:"Privo di sensi",mode:"rounds",rounds:2}));expect(deathSaveState(unconscious).status).toBe("dead");expect(classState(unconscious).active.rage).toBeUndefined();
 const state=classState(b),end={...b,privilegi_classe_gioco:{...state,active:{...state.active,rage:{...state.active.rage,rounds:1}}}};
 expect(deathSaveState(next(end)).status).toBe("dead");
 const stable=merge(down(),stabilizeDeathSave(down()));expect(deathSaveState(stable).status).toBe("stable");expect(classIncapacitated(stable)).toBe(false);
 const st=classState(stable),exp={...stable,privilegi_classe_gioco:{...st,active:{...st.active,rage:{...st.active.rage,rounds:1}}}};expect(classIncapacitated(next(exp))).toBe(true);expect(deathSaveState(next(exp)).status).toBe("stable");
});
test("fanatical focus shares one actual reroll per rage between ordinary and death saves, resets only when starting a new rage",()=>{
 let a=start();expect(fanaticalFocusAvailable(a)).toBe(true);
 const res=resolveCheck(a,{kind:"save",ability:"sag",roll:1,dc:15,checkFeature:"fanatical-focus",featureRoll:20});expect(res.total).toBeGreaterThanOrEqual(15);
 a=merge(a,res.patch);expect(fanaticalFocusAvailable(a)).toBe(false);
 a=down(a);a=next(a);expect(deathSaveOptions(a).options.some(r=>r.id==="fanatical-focus")).toBe(false);
 const b=next(down());const result=resolveDeathSave(b,{roll:1,feature:"fanatical-focus",featureRoll:20});expect(result.result).toBe("revived");expect(fanaticalFocusAvailable(merge(b,result.patch))).toBe(false);
 let revived=merge(b,result.patch);revived=merge(revived,classEndActive(revived,"rage"));revived=next(revived);revived=merge(revived,applyClassFeature(revived,"rage"));expect(fanaticalFocusAvailable(revived)).toBe(true);
});
test("the conscious Zealot/Paladin gets its own protection aura at 0 HP, unlike an unconscious paladin",()=>{
 const a=next(down(start(base(14,"Paladino",6))));expect(deathSaveOptions(a).aura).toBe(3);expect(resolveDeathSave(a,{roll:7}).result).toBe("success");
 const ordinary={...sandboxCharacter("Paladino",6),pf_attuali:0,car:16};expect(deathSaveOptions(ordinary).aura).toBe(0);
 const dynamic={status:"ready",scores:{car:20}};expect(deathSaveOptions(a,[],dynamic).aura).toBe(5);
});

test("the coverage audit matches the verified Italian catalogue titles and does not overstate the entire subclass",()=>{
 const {classRuleCoverage}=require("./classRuleCoverage");const source={edition:"2014",title:"Xanathar"};
 const cat={edition:"2014",classes:[{name:"Barbaro",source,progression:[]}],subclasses:[{name:"Cammino Dello Zelota",parent:"Barbaro",source,progression:[{level:6,label:"Concentrazione Fanatica"},{level:14,label:"Ira Imperitura"},{level:3,label:"Guerriero degli Dèi"}]}]};
 const rows=classRuleCoverage(sandboxCharacter("Barbaro",14,"Cammino Dello Zelota"),cat)[0].entries;
 expect(rows.find(r=>r.label==="Concentrazione Fanatica").status).toBe("linked");expect(rows.find(r=>r.label==="Ira Imperitura").status).toBe("partial");expect(rows.find(r=>r.label==="Guerriero degli Dèi").status).toBe("pending");
});
