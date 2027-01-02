import {sandboxMultiCharacter,sandboxCharacter} from "./classSandbox";
import {applyClassFeature,classIncapacitated,classState,classEndActive,fanaticalFocusAvailable,rageBeyondDeathActive} from "./classFeatures";
import {changeVitals} from "./characterPlay";
import {nextRound,addCondition,spellCastBlock} from "./characterLivingCards";
import {deathSaveState,deathSaveOptions,resolveDeathSave,stabilizeDeathSave} from "./deathSaves";
import {resolveDamageEvent} from "./advancedClassRules";
import {resolveCheck} from "./checkRules";
import {actionBlock,turnState} from "./turnActions";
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
 const attack=recordClassAttack(a,ctx,catalog,{weaponId:"unarmed",mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false,furyChoice:"radioso",furyRolls:[4]});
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
 const cat={edition:"2014",classes:[{name:"Barbaro",source,progression:[]}],subclasses:[{name:"Cammino Dello Zelota",parent:"Barbaro",source,progression:[{level:6,label:"Concentrazione Fanatica"},{level:14,label:"Ira Imperitura"},{level:3,label:"Guerriero degli Dèi"},{level:3,label:"Furia Divina"},{level:10,label:"Presenza Zelante"}]}]};
 const rows=classRuleCoverage(sandboxCharacter("Barbaro",14,"Cammino Dello Zelota"),cat)[0].entries;
 expect(rows.find(r=>r.label==="Concentrazione Fanatica").status).toBe("linked");expect(rows.find(r=>r.label==="Ira Imperitura").status).toBe("partial");expect(rows.find(r=>r.label==="Guerriero degli Dèi").status).toBe("partial");expect(rows.find(r=>r.label==="Furia Divina").status).toBe("linked");expect(rows.find(r=>r.label==="Presenza Zelante").status).toBe("partial");
});

test("Furia Divina is automatic on the first actual own-turn creature hit; critical doubles only d6 and uses barbarian level",()=>{
 const {divineFuryPlan,chooseDivineFury,resolveDivineFury}=require("./zealotMechanics");
 const {attackLedger}=require("./combatActions");
 let a=start(base(5,"Guerriero",5));const c={...ctx,level:5};
 const event={weaponId:"unarmed",mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false,targetCreature:true,hostileTarget:true};
 expect(()=>recordClassAttack(a,c,catalog,event)).toThrow(/Furia Divina/);
 const outside=recordClassAttack(a,c,catalog,{...event,channel:"reaction",reactionOutside:true,reactionTrigger:"leave"});
 expect(outside.turno_gioco.attacks[0].divineFury).toBeUndefined();a=merge(a,outside);
 a=merge(a,recordClassAttack(a,c,catalog,{...event,outcome:"miss"}));expect(divineFuryPlan(a,{outcome:"hit"},attackLedger(a))).toMatchObject({bonus:2,count:1});
 const p=recordClassAttack(a,c,catalog,{...event,outcome:"critical",furyChoice:"necrotico",furyRolls:[3,5]});
 expect(p.furia_divina_tipo).toBe("necrotico");expect(p.turno_gioco.attacks[2].divineFury).toEqual({type:"necrotico",bonus:2,rolls:[3,5],total:10});
 a=merge(a,p);expect(divineFuryPlan(a,{outcome:"hit"},attackLedger(a))).toBeNull();
 expect(()=>chooseDivineFury(a,"radioso")).toThrow(/permanente/);
 expect(()=>resolveDivineFury(a,{outcome:"hit",furyRolls:[6]},attackLedger(a))).toThrow(/primo colpo/);
 a=next(a);expect(divineFuryPlan(a,{outcome:"hit"},attackLedger(a))).toMatchObject({type:"necrotico",bonus:2});
});
test("striking an object neither triggers Furia Divina nor sustains rage; a later creature hit may apply it",()=>{
 const {attackLedger,eligibleSmite}=require("./combatActions"),{divineFuryPlan}=require("./zealotMechanics");
 const a=start(base(5,"Paladino",4)),c={...ctx,level:5},event={weaponId:"unarmed",mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false};
 const object=merge(a,recordClassAttack(a,c,catalog,{...event,targetCreature:false,hostileTarget:false}));expect(attackLedger(object)[0]).toMatchObject({targetCreature:false,hostileTarget:false});expect(attackLedger(object)[0].divineFury).toBeUndefined();expect(classState(object).active.rage.sustained).toBe(false);expect(eligibleSmite(object)).toEqual([]);
 expect(divineFuryPlan(object,{outcome:"hit"},attackLedger(object))).toMatchObject({count:1,bonus:2});
 const hit=merge(object,recordClassAttack(object,c,catalog,{...event,targetCreature:true,hostileTarget:true,furyChoice:"radioso",furyRolls:[2]}));expect(attackLedger(hit)[1].divineFury.total).toBe(4);expect(classState(hit).active.rage.sustained).toBe(true);
});
test("Presenza Zelante consumes one long-rest use and a bonus action; named recipients and range are validated, expires next start",()=>{
 const {zealousPresenceInfo,activateZealousPresence,zealousPresenceTargets}=require("./zealotMechanics"),{restGame}=require("./characterPlay");
 const a=base(10),targets=[{name:"Thalindor",distance:18,hears:true},{name:"Lea",distance:2,hears:true}];
 const p=activateZealousPresence(a,targets);expect(p.turno_gioco.bonus).toBe(true);expect(p.risorse_gioco[0]).toMatchObject({id:"tf:zealous-presence",usati:1,totale:1});expect(p).not.toHaveProperty("pf_attuali");
 const b=merge(a,p);expect(zealousPresenceTargets(b)).toEqual(targets);expect(zealousPresenceInfo(b).available).toBe(0);expect(()=>activateZealousPresence(b,targets)).toThrow();
 for(const invalid of [[{name:"io",distance:0,hears:true}],[{name:"A",distance:19,hears:true}],[{name:"A",distance:2,hears:false}],[targets[0],{...targets[0],name:" thalindor "}],Array.from({length:11},(_,i)=>({name:"A"+i,distance:1,hears:true}))])expect(()=>activateZealousPresence(a,invalid)).toThrow();
 expect(zealousPresenceTargets(next(b))).toEqual([]);expect(zealousPresenceInfo(merge(b,restGame(b,"breve"))).available).toBe(0);expect(zealousPresenceInfo(merge(b,restGame(b,"lungo"))).available).toBe(1);
 expect(zealousPresenceInfo(base(9))).toBeNull();
});


test("Zealous Presence is a real bonus action and ends active One with Shadows without consuming another spell slot",()=>{
 const {beginOneShadows,oneShadowsActive}=require('./warlockInvocationFeatures'),{activateZealousPresence}=require('./zealotMechanics');
 const hero={...base(10,'Warlock',5),suppliche_conosciute:['one-shadows'],car:16};const shadow=merge(hero,beginOneShadows(hero,{light:'dim'}));expect(oneShadowsActive(shadow)).toBe(true);
 const a=merge(shadow,activateZealousPresence(shadow,[{name:'Alleato',distance:2,hears:true}]));expect(oneShadowsActive(a)).toBe(false);expect(turnState(a).bonus).toBe(true);expect(turnState(a).zealousPresence).toEqual([{name:'Alleato',distance:2,hears:true}]);
});
