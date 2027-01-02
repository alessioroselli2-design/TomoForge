import {devilSightSees,ownSenseBlocked,borrowedSensesActive,readAllWriting,seeTrueShape,voiceChainEvent,voiceSenseActive,perceptionSense} from "./warlockSenses";
import {shareGaze} from "./warlockInvocationFeatures";
import {unseenTargetDisadvantage} from "./rangerBaseRules";
import {checkRollMode} from "./checkRules";
import {combatFeatAttackFacts} from "./combatFeats";
import {eldritchBeamPlan,eldritchBeamHint} from "./eldritchBeams";
import {classSlots} from "./classFeatures";
import {nextRound,spellAttackAugmentPlan,spellAttackAugment} from "./characterLivingCards";
import {restGame} from "./characterPlay";
const base=(known,pact="chain",level=15)=>{const a={classe:"Warlock",sottoclasse:"Lama del Sortilegio",livello:level,regolamento:"2014",for:14,des:16,cos:14,int:12,sag:12,car:18,classe_armatura:13,punti_ferita:50,pf_attuali:50,trucchetti:["Deflagrazione Occulta"],incantesimi:["Sortilegio"],suppliche_conosciute:known,privilegi_classe_gioco:{version:1,active:{},marks:{},items:{"warlock-pact":[pact]},short:false,long:false}};return {...a,slot_incantesimi:classSlots(a)};};
const dark={unseenTarget:true,darknessOnly:true,darknessDistance:36},weapon={name:"Stocco",category:"guerra_mischia",properties:"Accurata",damageDice:"1d8",damageType:"tagliente",source:{edition:"2014"}};
test("Devil's Sight removes solely darkness within 36 m, not dim light, invisibility, cover, actual blindness or another disadvantage",()=>{
 const a=base(["devil"]);
 expect(devilSightSees(a,dark)).toBe(true);
 expect(unseenTargetDisadvantage(a,dark)).toBe(false);
 expect(unseenTargetDisadvantage(a,{...dark,darknessDistance:36.1})).toBe(true);
 expect(unseenTargetDisadvantage(a,{...dark,darknessOnly:false})).toBe(true);
 expect(unseenTargetDisadvantage(a,{...dark,blindCover:true})).toBe(true);
 expect(unseenTargetDisadvantage({...a,effetti_attivi:[{kind:"condition",name:"Accecato"}]},dark)).toBe(true);
 expect(combatFeatAttackFacts(a,weapon,{...dark,mode:"melee",targetCreature:true},"hit","normal").rollMode??combatFeatAttackFacts(a,weapon,{...dark,mode:"melee",targetCreature:true},"hit","normal").roll).toBe("normal");
 expect(checkRollMode(a,{kind:"skill",skill:"Percezione",formSense:"sight",darknessOnly:true,darknessDistance:36}).automaticFailure).toBeUndefined();
 expect(checkRollMode(a,{kind:"skill",skill:"Percezione",formSense:"sight",darknessOnly:true,darknessDistance:37}).automaticFailure).toMatch(/fallisce/);
 expect(checkRollMode(a,{kind:"skill",skill:"Percezione",dimLight:true}).mode).toBe("disadvantage");
});
test("Gaze blocks personal sight/hearing until end of next turn, actual borrowed perception only",()=>{
 let a=base(["gaze-two-minds","devil"]);a={...a,...shareGaze(a,{target:"Alleato",touch:true,humanoid:true,willing:true})};
 expect(borrowedSensesActive(a)).toBe(true);expect(ownSenseBlocked(a,"sight")).toBe(true);
 expect(unseenTargetDisadvantage(a,{unseenTarget:false})).toBe(true);expect(unseenTargetDisadvantage(a,{unseenTarget:false,borrowedSight:true})).toBe(false);
 expect(devilSightSees(a,dark)).toBe(false);
 expect(perceptionSense(a,{formSense:"hearing"})).toMatch(/fallisce/);expect(perceptionSense(a,{formSense:"hearing",borrowedSense:true})).toBe("");
 a={...a,...nextRound(a)};expect(borrowedSensesActive(a)).toBe(true);
 a={...a,...nextRound(a)};expect(borrowedSensesActive(a)).toBe(false);
});
test("Rune Eyes and Witch Sight require actual table facts, true shape within 9 m and no fabricated details",()=>{
 const a=base(["rune-eyes","witch-sight"]);
 expect(readAllWriting(a,{writing:"Iscrizione ignota",visible:true}).suppliche_percezioni_gioco.last).toMatchObject({canRead:true});
 expect(()=>readAllWriting(a,{writing:"Iscrizione ignota",visible:false})).toThrow();
 expect(seeTrueShape(a,{target:"Creatura",kind:"illusion",meters:9,lineOfSight:true}).suppliche_percezioni_gioco.last).toMatchObject({target:"Creatura",revealTrueForm:true});
 for(const bad of [{meters:9.1},{lineOfSight:false},{kind:"ordinary"}])expect(()=>seeTrueShape(a,{target:"Creatura",kind:"illusion",meters:9,lineOfSight:true,...bad})).toThrow();
 expect(()=>seeTrueShape(base(["witch-sight"],"chain",14),{target:"Creatura",kind:"illusion",meters:1,lineOfSight:true})).toThrow();
});
test("Voice Chain can communicate on same plane, spends action for perceiving, speaks only during that perception, expires at next start/rest",()=>{
 const a=base(["voice-chain"]),facts={familiar:"Nox",samePlane:true,present:true},communicate=voiceChainEvent(a,{...facts,kind:"communicate"});
 expect(communicate.turno_gioco).toBeUndefined();expect(()=>voiceChainEvent(a,{...facts,kind:"speak"})).toThrow();
 const p=voiceChainEvent(a,{...facts,kind:"perceive"}),b={...a,...p};expect(p.turno_gioco.action).toBe(true);expect(voiceSenseActive(b)).toBe(true);
 expect(ownSenseBlocked(b,"hearing")).toBe(true);expect(unseenTargetDisadvantage(b,{borrowedSight:true})).toBe(false);
 expect(voiceChainEvent(b,{...facts,kind:"speak"}).voce_catena_gioco.last.kind).toBe("speak");
 expect(voiceSenseActive({...b,...nextRound(b)})).toBe(false);
 expect(voiceSenseActive({...b,...restGame(b,"breve")})).toBe(false);
 expect(()=>voiceChainEvent(a,{...facts,kind:"communicate",samePlane:false})).toThrow();
 expect(()=>voiceChainEvent(base(["voice-chain"],"tome"),{...facts,kind:"communicate"})).toThrow();
});
test("Each actual Eldritch Blast beam evaluates darkness separately",()=>{
 const a=base(["devil","spear","agonizing"]),card={id:"blast",type:"spell",name:"Deflagrazione Occulta",attributes:{livello:0,tempo_lancio:"1 azione",durata:"Istantanea",gittata:"36 m",danno_dadi_verificati:{count:1,sides:10,mode:"attack",per:"beam"}}};
 const plan=eldritchBeamPlan(a,card);expect(plan.senses).toBe(true);
 const row={name:"Creatura",distance:36,first:18,second:2,ac:15,extra:0,mode:"normal",unseenTarget:true,darknessOnly:true};
 expect(eldritchBeamHint(a,plan,row).natural).toBe(18);
 expect(eldritchBeamHint(a,plan,{...row,distance:37}).natural).toBe(2);
 expect(eldritchBeamHint(a,plan,{...row,distance:37,second:""})).toBeNull();
});

test("Ghost Gaze only reveals a solid obstacle up to 9m while concentration and own vision remain available",()=>{
 const {ghostGazeInspection}=require('./warlockSenses'),{ghostGaze}=require('./warlockInvocationFeatures');let a=base(['ghost-gaze']);
 const input={target:'Muro',meters:9,solid:true};expect(()=>ghostGazeInspection(a,input)).toThrow();
 a={...a,...ghostGaze(a)};expect(ghostGazeInspection(a,input).suppliche_percezioni_gioco.last).toMatchObject({canSeeThrough:true,target:'Muro'});
 expect(()=>ghostGazeInspection(a,{...input,meters:9.1})).toThrow();expect(()=>ghostGazeInspection(a,{...input,solid:false})).toThrow();
 expect(()=>ghostGazeInspection({...a,effetti_attivi:[]},input)).toThrow();
});
test("Gift of the Depths provides swim equal to walk without reducing a greater existing swim and removes extra swimming cost",()=>{
 const {movementDeclaredModes,movementSpeedText}=require('./classMovementSpeed'),{terrainMovementCost}=require('./movementRules');
 const a={...base(['gift-depths']),velocita:'9 m'};
 expect(movementDeclaredModes(a)).toMatchObject({walk:9,swim:9});expect(movementSpeedText(a)).toBe('9 m, nuoto 9 m');
 const b={...a,velocita:'9 m, nuoto 12 m'};expect(movementDeclaredModes(b).swim).toBe(12);expect(movementSpeedText(b)).toBe(b.velocita);
 expect(terrainMovementCost(a,{terrain:'normal',distance:3,swimming:true}).cost).toBe(3);
 expect(terrainMovementCost(a,{terrain:'magical',distance:3,swimming:true}).cost).toBe(6);
 expect(terrainMovementCost({...a,suppliche_conosciute:[]},{terrain:'normal',distance:3,swimming:true}).cost).toBe(6);
 expect(()=>terrainMovementCost(a,{terrain:'normal',distance:3,swimming:true,climbing:true})).toThrow();
});


test("Aspect of the Moon rejects imposed sleep but not unconsciousness from injury",()=>{
 const {addCondition}=require('./characterLivingCards'),a=base(['aspect-moon'],'tome');
 const input={id:'sleep',name:'Privo di sensi',mode:'manual',duration:'manuale'};
 expect(()=>addCondition(a,{...input,conditionCause:'sleep'})).toThrow(/Aspetto della Luna/);
 expect(addCondition(a,input).effetti_attivi[0].name).toBe('Privo di sensi');
 expect(addCondition({...a,suppliche_conosciute:[]},{...input,conditionCause:'sleep'}).effetti_attivi[0].name).toBe('Privo di sensi');
});


test("Incoming unseen damage contradicts Devil Sight if darkness alone and in range, not real invisibility or blindness",()=>{
 const {resolveDamageEvent,canResolveDamage}=require('./advancedClassRules'),a=base(['devil']),o={amount:5,kind:'unseen-hit',incomingDarknessOnly:true,incomingDarknessDistance:36};
 expect(canResolveDamage(a)).toBe(true);expect(()=>resolveDamageEvent(a,o)).toThrow(/come visibile/);expect(()=>resolveDamageEvent(a,{...o,incomingDarknessDistance:''})).toThrow(/distanza/);
 expect(resolveDamageEvent(a,{...o,incomingDarknessDistance:37}).damage).toBe(5);expect(resolveDamageEvent(a,{...o,incomingDarknessOnly:false}).damage).toBe(5);expect(resolveDamageEvent({...a,effetti_attivi:[{kind:'condition',name:'Accecato'}]},o).damage).toBe(5);
});

test('Actual familiar presence gates healing and shared senses, dismissal and recall cost actions',()=>{
 const {familiarDistance,familiarLifecycle,giftEverLiving,recordFamiliar,familiarInvocationAction}=require('./warlockInvocationFeatures');let a=base(['gift-ever-living','voice-chain','investment-chain']);
 a={...a,...recordFamiliar(a,{name:'Nox',movement:'fly',distance:3})};expect(giftEverLiving(a)).toBe(true);
 a={...a,...voiceChainEvent(a,{kind:'perceive',familiar:'Nox',present:true,samePlane:true})};expect(voiceSenseActive(a)).toBe(true);
 expect(()=>familiarLifecycle(a,{kind:'stow'})).toThrow(/azione/);
 a={...a,...familiarLifecycle(a,{kind:'other-plane'})};expect(giftEverLiving(a)).toBe(false);expect(voiceSenseActive(a)).toBe(false);expect(()=>familiarInvocationAction(a,{kind:'resist',damage:7})).toThrow();expect(()=>voiceChainEvent(a,{kind:'communicate',familiar:'Nox',present:true,samePlane:true})).toThrow();
 a={...a,...familiarLifecycle(a,{kind:'return-plane',distance:30})};expect(giftEverLiving(a)).toBe(true);
 a={...a,...nextRound(a)};a={...a,...familiarLifecycle(a,{kind:'stow'})};expect(a.turno_gioco.action).toBe(true);expect(giftEverLiving(a)).toBe(false);expect(()=>familiarDistance(a,{name:'Nox',distance:3})).toThrow();
 a={...a,...nextRound(a)};expect(()=>familiarLifecycle(a,{kind:'recall',distance:10,free:true})).toThrow();expect(()=>familiarLifecycle(a,{kind:'recall',distance:6,free:false})).toThrow();a={...a,...familiarLifecycle(a,{kind:'recall',distance:9,free:true})};expect(a.turno_gioco.action).toBe(true);expect(giftEverLiving(a)).toBe(true);
 a={...a,...familiarLifecycle(a,{kind:'zero-hp'})};expect(giftEverLiving(a)).toBe(false);expect(()=>familiarInvocationAction(a,{kind:'attack',target:'Orco'})).toThrow();
});
test('Voice Chain alone records a real familiar without inventing distance or flight; re-casting familiar clears stale sense link',()=>{
 const {clearInvocationFamiliar,invocationFeatureInfo,giftEverLiving}=require('./warlockInvocationFeatures');let a=base(['voice-chain','gift-ever-living']);a={...a,...voiceChainEvent(a,{kind:'perceive',familiar:'Nox',samePlane:true,present:true})};
 expect(invocationFeatureInfo(a).familiar).toEqual({name:'Nox',movement:null,distance:null,presence:'present'});expect(voiceSenseActive(a)).toBe(true);expect(giftEverLiving(a)).toBe(false);
 expect(()=>voiceChainEvent(a,{kind:'communicate',familiar:'Altro',samePlane:true,present:true})).toThrow();a={...a,...clearInvocationFamiliar(a)};expect(voiceSenseActive(a)).toBe(false);expect(invocationFeatureInfo(a).familiar).toBeNull();
});

test('Ghost Gaze grants darkvision within 9m while concentrating, does not see magical darkness or negate cover',()=>{
 const {ghostGaze}=require('./warlockInvocationFeatures'),{ghostDarkvisionSees,ghostGazeActive}=require('./warlockSenses'),{resolveDamageEvent}=require('./advancedClassRules');let a=base(['ghost-gaze']);a={...a,...ghostGaze(a)};
 const dark={unseenTarget:true,darknessOnly:true,darknessNonmagical:true,darknessDistance:9};expect(ghostGazeActive(a)).toBe(true);expect(ghostDarkvisionSees(a,dark)).toBe(true);expect(unseenTargetDisadvantage(a,dark)).toBe(false);expect(unseenTargetDisadvantage(a,{...dark,darknessDistance:9.1})).toBe(true);expect(unseenTargetDisadvantage(a,{...dark,darknessNonmagical:false})).toBe(true);expect(unseenTargetDisadvantage(a,{...dark,cover:'full'})).toBe(true);
 const check={kind:'skill',skill:'Percezione',formSense:'sight',...dark};expect(checkRollMode(a,check).mode).toBe('disadvantage');expect(checkRollMode(a,check).automaticFailure).toBeUndefined();expect(checkRollMode(a,{...check,darknessNonmagical:false}).automaticFailure).toMatch(/fallisce/);expect(checkRollMode(a,{...check,darknessOnly:false,dimLight:true}).mode).toBe('normal');expect(checkRollMode(a,{...check,darknessOnly:false,dimLight:true,darknessDistance:9.1}).mode).toBe('disadvantage');
 const d={amount:5,kind:'unseen-hit',incomingDarknessOnly:true,incomingDarknessNonmagical:true,incomingDarknessDistance:9};expect(()=>resolveDamageEvent(a,d)).toThrow(/come visibile/);expect(resolveDamageEvent(a,{...d,incomingDarknessNonmagical:false}).damage).toBe(5);expect(resolveDamageEvent(a,{...d,incomingDarknessDistance:10}).damage).toBe(5);
 const ended={...a,effetti_attivi:[]};expect(ghostGazeActive(ended)).toBe(false);expect(unseenTargetDisadvantage(ended,dark)).toBe(true);expect(checkRollMode(ended,check).automaticFailure).toMatch(/fallisce/);
});
