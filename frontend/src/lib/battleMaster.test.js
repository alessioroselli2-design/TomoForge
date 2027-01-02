import {resolveDamageEvent,damageReactionOptions,canResolveDamage} from "./advancedClassRules";
import {combatFeatReactionOptions} from "./combatFeats";
import {battleMasterInfo,learnBattleManeuver,applyBattleHit,battleHitOptions,battleRally,rallyAvailable,battleManeuverDC,battleFeint,battleFootworkAvailable,battleFootworkBonus,startBattleFootwork,endBattleFootwork,learnStudentTool,studentToolOptions,beginBattleInitiative,endBattleCombat,battleCombatActive,inspectBattleEnemy,battleSwitch,battleSwitchBonus,battleGrappleOption,battleGrapple} from "./battleMaster";
import {classContext,classFeatures,applyClassFeature,adjustClassPool,gameClassContexts,featurePool} from "./classFeatures";
import {recordClassAttack,attackLedger,recordBattleCommand,battleCommandAvailable,attackRemaining} from "./combatActions";
import {consumeTurnAction,advanceTurn} from "./turnActions";
const source={edition:"2014",title:"Manuale del Giocatore",page:73};
const catalog={edition:"2014",classes:[{name:"Guerriero",source,progression:[{level:5,label:"Attacco Extra"}]}],subclasses:[{name:"Maestro di Battaglia",parent:"Guerriero",source,progression:[{level:3,label:"Superiorità in Combattimento"}]}],weapons:[{id:"stocco",name:"Stocco",source,category:"guerra_mischia",finesse:true,damageDice:"1d8",damageType:"perforante"}]};
const a={classe:"Guerriero",sottoclasse:"Maestro di Battaglia",livello:5,regolamento:"2014",for:16,des:18,cos:14,car:14,punti_ferita:45,pf_attuali:45,equipaggiamento:["Stocco"]};
const merge=(x,p)=>({...x,...p});
const learn=(x,id,replacing)=>merge(x,learnBattleManeuver(x,catalog,id,replacing));
const strike=(x,outcome="hit")=>merge(x,recordClassAttack(x,classContext(x),catalog,{weaponId:"stocco",mode:"melee",roll:"normal",outcome,target:"other",nearbyEnemy:false}));
test("Battle Master dice and known maneuvers follow the fighter level, never total level",()=>{
 for(const [level,total,die,limit] of [[3,4,8,3],[7,5,8,5],[10,5,10,7],[15,6,10,9],[18,6,12,9]])expect(battleMasterInfo({...a,livello:level},catalog)).toMatchObject({die,limit,pool:{total,available:total}});
 expect(battleMasterInfo({...a,sottoclasse:"Campione"},catalog)).toBeNull();
 expect(battleMasterInfo(a,{...catalog,subclasses:[]})).toBeNull();
 const multi={...a,livello:12,livelli_classi:[{classe:"Guerriero",livello:5,sottoclasse:"Maestro di Battaglia"},{classe:"Ladro",livello:7,sottoclasse:"Furfante"}]};
 expect(battleMasterInfo(multi,catalog)).toMatchObject({die:8,limit:3,pool:{total:4}});
 expect(()=>applyClassFeature(a,"superiority",{},[])).toThrow(/manovra/);
});
test("Battle Master learns distinct choices and replaces at most one maneuver at a new grant",()=>{
 let c=learn(learn(learn(a,"trip"),"disarm"),"rally");
 expect(()=>learn(c,"menace")).toThrow();
 expect(()=>learn(c,"trip")).toThrow();
 expect(()=>learn(c,"menace","trip")).toThrow();
 c={...c,livello:7};c=learn(c,"menace","trip");
 expect(battleMasterInfo(c,catalog).known).toEqual(["menace","disarm","rally"]);
 expect(()=>learn(c,"push","menace")).toThrow();
 c=learn(learn(c,"push"),"goad");expect(battleMasterInfo(c,catalog).known).toHaveLength(5);
});
test("Hit maneuvers use actual eligible attacks, one die each, and a single maneuver per attack",()=>{
 let c=learn(learn(a,"disarm"),"trip");
 expect(battleHitOptions(c,catalog)).toEqual([]);
 expect(battleHitOptions(strike(c,"miss"),catalog)).toEqual([]);
 c=strike(c);
 const p=applyBattleHit(c,catalog,{index:0,id:"disarm",dice:[6],ability:"des",save:"failure",item:"Spada"});
 c=merge(c,p);
 expect(battleMasterInfo(c,catalog).pool.available).toBe(3);
 expect(attackLedger(c)[0].maneuver).toMatchObject({damage:6,dc:15,outcome:"Lascia cadere Spada"});
 expect(()=>applyBattleHit(c,catalog,{index:0,id:"trip",dice:[2],ability:"for",save:"failure",size:"medium"})).toThrow();
 expect(battleManeuverDC(c,"for",{status:"ready",scores:{for:20}})).toBe(16);
});
test("Critical hit rolls two superiority damage dice; large target effects respect size and actual save",()=>{
 const c=strike(learn(a,"push"),"critical");
 expect(()=>applyBattleHit(c,catalog,{index:0,id:"push",dice:[4],ability:"for",save:"failure",size:"medium"})).toThrow(/dadi/);
 const p=applyBattleHit(c,catalog,{index:0,id:"push",dice:[4,7],ability:"for",save:"failure",size:"large",pushMeters:3});
 expect(attackLedger(merge(c,p))[0].maneuver).toMatchObject({damage:11,dc:14,outcome:"Spinto di 3 m"});
 const huge=applyBattleHit(c,catalog,{index:0,id:"push",dice:[4,7],size:"huge"});
 expect(attackLedger(merge(c,huge))[0].maneuver).toMatchObject({damage:11,outcome:"Taglia troppo grande per l’effetto, danni aggiuntivi applicati"});
 expect(()=>applyBattleHit(c,catalog,{index:0,id:"push",dice:[4,9],size:"huge"})).toThrow();
});
test("Rally spends exactly one die and the bonus action, preserving the ally's factual temporary HP result",()=>{
 let c=learn(a,"rally");
 expect(rallyAvailable(c,catalog)).toBe(true);
 expect(()=>battleRally(c,catalog,{die:9,ally:"Lia"})).toThrow();
 c=merge(c,battleRally(c,catalog,{die:5,ally:"Lia"}));
 expect(c.turno_gioco).toMatchObject({bonus:true,battleRally:{ally:"Lia",temporaryHP:7}});
 expect(battleMasterInfo(c,catalog).pool.available).toBe(3);
 expect(rallyAvailable(c,catalog)).toBe(false);
 expect(rallyAvailable(merge(c,advanceTurn(c)),catalog)).toBe(true);
 const empty=merge(learn(a,"rally"),adjustClassPool(a,classFeatures(a).find(f=>f.id==="superiority"),4));
 expect(rallyAvailable(empty,catalog)).toBe(false);
 expect(rallyAvailable(merge(learn(a,"rally"),consumeTurnAction(a,"bonus")),catalog)).toBe(false);
});

test("Parry is offered only for incoming melee attacks and shares the reaction and superiority pool",()=>{
 const c=learn(a,"parry");
 expect(canResolveDamage(c)).toBe(true);
 expect(damageReactionOptions(c,"melee-hit-unseen",[],null,catalog).map(r=>r.key)).toContain("battle-parry");
 expect(damageReactionOptions(c,"ranged-weapon-hit",[],null,catalog).map(r=>r.key)).not.toContain("battle-parry");
 const result=resolveDamageEvent(c,{amount:20,kind:"melee-hit",reaction:"battle-parry",parryRoll:5},[],null,catalog);
 expect(result.damage).toBe(11);expect(result.patch.pf_attuali).toBe("34");
 const after=merge(c,result.patch);
 expect(after.turno_gioco.reaction).toBe(true);expect(battleMasterInfo(after,catalog).pool.available).toBe(3);
 expect(()=>resolveDamageEvent(after,{amount:20,kind:"melee-hit",reaction:"battle-parry",parryRoll:5},[],null,catalog)).toThrow();
 expect(()=>resolveDamageEvent(c,{amount:20,kind:"melee-hit",reaction:"battle-parry",parryRoll:9},[],null,catalog)).toThrow();
});
test("Precision adds the actual superiority die to the attack modifier, not damage, and blocks a second maneuver on the same attack",()=>{
 let c=learn(learn(a,"precision"),"trip");
 const input={weaponId:"stocco",mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false,naturalRoll:10,battleManeuver:"precision",battleDice:[6]};
 c=merge(c,recordClassAttack(c,classContext(c),catalog,input));
 const row=attackLedger(c)[0];expect(row).toMatchObject({attackTotalModifier:13,attackTotal:23,damageTotalModifier:4,maneuver:{id:"precision",attackBonus:6,damage:0}});
 expect(battleMasterInfo(c,catalog).pool.available).toBe(3);
 expect(battleHitOptions(c,catalog)).toHaveLength(0);
 expect(()=>recordClassAttack(a,classContext(a),catalog,input)).toThrow(/Manovra/);
 const plain=learn(a,"precision");expect(()=>recordClassAttack(plain,classContext(plain),catalog,{...input,naturalRoll:""})).toThrow(/d20/);
});
test("Riposte consumes a reaction and one superiority die even on a miss, but never stops movement through Sentinel",()=>{
 const c=learn({...a,talenti:["Sentinella"]},"riposte");
 expect(combatFeatReactionOptions(c,classContext(c),catalog).some(r=>r.key==="riposte")).toBe(true);
 const input={weaponId:"stocco",mode:"melee",roll:"normal",outcome:"critical",target:"other",nearbyEnemy:false,channel:"reaction",reactionOutside:true,reactionTrigger:"riposte",battleDice:[3,7]};
 const crit=merge(c,recordClassAttack(c,classContext(c),catalog,input));
 expect(attackLedger(crit)[0].maneuver).toMatchObject({id:"riposte",damage:10});
 expect(attackLedger(crit)[0].targetSpeedZero).toBeUndefined();
 expect(crit.turno_gioco.reaction).toBe(true);expect(battleMasterInfo(crit,catalog).pool.available).toBe(3);
 const miss=merge(c,recordClassAttack(c,classContext(c),catalog,{...input,outcome:"miss",battleDice:[]}));
 expect(attackLedger(miss)[0].maneuver.damage).toBe(0);
 expect(battleMasterInfo(miss,catalog).pool.available).toBe(3);
 expect(()=>recordClassAttack(a,classContext(a),catalog,input)).toThrow(/non disponibile/);
});

test("Feint spends the bonus action and a die once, targets the next attack against the chosen creature, and cancels disadvantage",()=>{
 let c=learn(a,"feint");c=merge(c,adjustClassPool(c,classFeatures(c).find(f=>f.id==="superiority"),3));
 expect(()=>battleFeint(c,catalog,{target:"Goblin A",distance:3})).toThrow();
 c=merge(c,battleFeint(c,catalog,{target:"Goblin A",distance:1.5}));
 expect(c.turno_gioco.bonus).toBe(true);
 expect(battleMasterInfo(c,catalog).pool.available).toBe(0);
 const input={weaponId:"stocco",mode:"melee",roll:"disadvantage",outcome:"hit",target:"other",nearbyEnemy:false};
 expect(()=>recordClassAttack(c,classContext(c),catalog,input)).toThrow(/bersaglio/);
 c=merge(c,recordClassAttack(c,classContext(c),catalog,{...input,battleTarget:"__other"}));
 expect(c.turno_gioco.battleFeint.used).toBe(false);
 c=merge(c,recordClassAttack(c,classContext(c),catalog,{...input,battleTarget:"Goblin A",battleDice:[6]}));
 expect(attackLedger(c)[1]).toMatchObject({roll:"normal",maneuver:{id:"feint",damage:6}});
 expect(c.turno_gioco.battleFeint.used).toBe(true);
 expect(battleMasterInfo(c,catalog).pool.available).toBe(0);
 expect(merge(c,advanceTurn(c)).turno_gioco.battleFeint).toBeUndefined();
});
test("Lunging Attack adds melee reach during the actor's turn and costs one die on either hit or miss",()=>{
 const c=learn(a,"lunging"),input={weaponId:"stocco",mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false,battleManeuver:"lunging",battleDice:[5]};
 const hit=merge(c,recordClassAttack(c,classContext(c),catalog,input));
 expect(attackLedger(hit)[0].maneuver).toMatchObject({id:"lunging",damage:5,reachBonus:1.5});
 const miss=merge(c,recordClassAttack(c,classContext(c),catalog,{...input,outcome:"miss",battleDice:[]}));
 expect(attackLedger(miss)[0].maneuver.damage).toBe(0);
 expect(battleMasterInfo(miss,catalog).pool.available).toBe(3);
 expect(()=>recordClassAttack(c,classContext(c),catalog,{...input,channel:"reaction",reactionOutside:true})).toThrow(/tuo turno/);
});

test("Sweeping Attack damages only a second creature in reach and within 1.5 m of the first, using the same attack roll",()=>{
 const c=strike(learn(a,"sweep"),"critical");
 const event={index:0,id:"sweep",dice:[6],secondTarget:"Goblin B",secondDistance:1.5,secondFromFirst:1.5,secondAC:13,originalTotal:17};
 const p=applyBattleHit(c,catalog,event);
 expect(attackLedger(merge(c,p))[0].maneuver).toMatchObject({damage:0,secondary:{target:"Goblin B",damage:6,hit:true,type:"perforante"}});
 expect(attackLedger(merge(c,applyBattleHit(c,catalog,{...event,secondAC:20})))[0].maneuver.secondary.damage).toBe(0);
 expect(()=>applyBattleHit(c,catalog,{...event,secondDistance:3})).toThrow(/portata/);
 expect(()=>applyBattleHit(c,catalog,{...event,secondFromFirst:3})).toThrow(/portata/);
 expect(()=>applyBattleHit(c,catalog,{...event,dice:[6,5]})).toThrow(/dadi/);
});
test("Commander's Strike trades exactly one attack and the bonus action for an ally's reaction and superiority damage",()=>{
 let c=learn(a,"command");
 expect(battleCommandAvailable(c,classContext(c),catalog)).toBe(true);
 expect(()=>recordBattleCommand(c,classContext(c),catalog,{ally:"Lia",outcome:"hit",dice:[9]})).toThrow();
 c=merge(c,recordBattleCommand(c,classContext(c),catalog,{ally:"Lia",outcome:"critical",dice:[3,7]}));
 expect(c.turno_gioco).toMatchObject({action:true,bonus:true,attackAction:true,attackActions:1});
 expect(attackRemaining(c,classContext(c),catalog)).toBe(1);
 expect(attackLedger(c)[0]).toMatchObject({foregone:true,maneuver:{id:"command",ally:"Lia",allyDamage:10,damage:0}});
 expect(battleMasterInfo(c,catalog).pool.available).toBe(3);
 expect(battleCommandAvailable(c,classContext(c),catalog)).toBe(false);
 c=strike(c);
 expect(attackRemaining(c,classContext(c),catalog)).toBe(0);
 const first=strike(learn(a,"command")),after=merge(first,recordBattleCommand(first,classContext(first),catalog,{ally:"Lia",outcome:"declined",dice:[]}));
 expect(attackRemaining(after,classContext(after),catalog)).toBe(0);
 expect(after.turno_gioco.attacks[1].foregone).toBe(true);
});

test("Evasive Footwork increases AC only during movement, spends one die but no action",()=>{
 let c=learn(a,"evasive");
 expect(battleFootworkAvailable(c,catalog)).toBe(true);
 expect(()=>startBattleFootwork(c,catalog,9)).toThrow();
 expect(()=>startBattleFootwork(a,catalog,5)).toThrow();
 c=merge(c,startBattleFootwork(c,catalog,5));
 expect(battleFootworkBonus(c)).toBe(5);
 expect(c.turno_gioco).toMatchObject({action:false,bonus:false,reaction:false});
 expect(battleMasterInfo(c,catalog).pool.available).toBe(3);
 expect(()=>startBattleFootwork(c,catalog,3)).toThrow();
 expect(battleFootworkBonus(merge(c,advanceTurn(c)))).toBe(0);
 c=merge(c,endBattleFootwork(c));
 expect(battleFootworkBonus(c)).toBe(0);
 expect(battleMasterInfo(c,catalog).pool.available).toBe(3);
});

test("Student of War adds exactly one verified artisan tool, never a musical instrument",()=>{
 const data={...catalog,tools:[{id:"smith",name:"Strumenti da Fabbro",kind:"artisan",source},{id:"cook",name:"Utensili da Cuoco",kind:"artisan",source},{id:"flute",name:"Flauto",kind:"other",source}]};
 const c={...a,strumenti:"Utensili da Cuoco"};
 expect(studentToolOptions(c,data).map(r=>r.id)).toEqual(["smith"]);
 expect(()=>learnStudentTool(c,data,"flute")).toThrow();
 expect(()=>learnStudentTool(c,data,"cook")).toThrow();
 const updated=merge(c,learnStudentTool(c,data,"smith"));
 expect(updated.strumenti).toBe("Utensili da Cuoco, Strumenti da Fabbro");
 expect(()=>learnStudentTool(updated,data,"smith")).toThrow();
});
test("Relentless recovers one superiority die at initiative only when empty, once per combat",()=>{
 const veteran={...a,livello:15},feature=classFeatures(veteran).find(r=>r.id==="superiority");
 const empty=merge(veteran,adjustClassPool(veteran,feature,6));
 let c=merge(empty,beginBattleInitiative(empty,catalog));
 expect(battleCombatActive(c)).toBe(true);
 expect(battleMasterInfo(c,catalog).pool.available).toBe(1);
 c=merge(c,adjustClassPool(c,feature,1));
 expect(beginBattleInitiative(c,catalog)).toEqual({});
 c=merge(c,endBattleCombat(c));
 expect(battleMasterInfo(merge(c,beginBattleInitiative(c,catalog)),catalog).pool.available).toBe(1);
 expect(beginBattleInitiative({...empty,livello:14},catalog).risorse_gioco).toBeUndefined();
});

test("Know Your Enemy requires two distinct traits and one minute outside combat; only records DM comparisons",()=>{
 const c={...a,livello:7},event={target:"Guardia",seconds:60,first:"for",second:"ac",firstResult:"higher",secondResult:"lower",outsideCombat:true};
 expect(inspectBattleEnemy(c,catalog,event).privilegi_classe_gioco.items["battle-enemy"]).toEqual(["Guardia","for:higher","ac:lower"]);
 expect(()=>inspectBattleEnemy(c,catalog,{...event,seconds:59})).toThrow();
 expect(()=>inspectBattleEnemy(c,catalog,{...event,second:"for"})).toThrow();
 expect(()=>inspectBattleEnemy(c,catalog,{...event,outsideCombat:false})).toThrow();
 expect(()=>inspectBattleEnemy(a,catalog,event)).toThrow();
});

test("Tasha maneuvers must have their specific verified class feature in the catalog",()=>{
 expect(()=>learnBattleManeuver(a,catalog,"ambush")).toThrow();
 const extended={...catalog,featureInventory:[{name:"Imboscata",parent:"Guerriero",subclass:"Maestro di Battaglia",source:{edition:"2014",title:"Calderone Omnicomprensivo di Tasha",page:43}}]};
 const c=merge(a,learnBattleManeuver(a,extended,"ambush"));
 expect(battleMasterInfo(c,extended).known).toEqual(["ambush"]);
 expect(()=>learnBattleManeuver(c,extended,"commanding-presence")).toThrow();
});

// The supplementary weapon attacks are available only with a reviewed
// maneuver, the real trigger and the correct action economy.
test("Quick Toss consumes the bonus action and a superiority die without requiring an Attack action",()=>{
 const tasha={edition:"2014",title:"Calderone Omnicomprensivo di Tasha",page:43};
 const data={...catalog,featureInventory:[{name:"Lancio Rapido",parent:"Guerriero",subclass:"Maestro di Battaglia",source:tasha}],weapons:[...catalog.weapons,{id:"dagger",name:"Pugnale",source,category:"semplice_mischia",finesse:true,thrown:true,damageDice:"1d4",damageType:"perforante"}]};
 let c={...a,equipaggiamento:["Stocco","Pugnale"]};c=merge(c,learnBattleManeuver(c,data,"quick-toss"));
 const event={weaponId:"dagger",mode:"ranged",channel:"bonus",bonusFeature:"quick-toss",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false,battleDice:[6]};
 expect(()=>recordClassAttack(c,classContext(c),data,{...event,mode:"melee"})).toThrow();
 expect(()=>recordClassAttack(c,classContext(c),data,{...event,battleManeuver:"precision"})).toThrow();
 const result=merge(c,recordClassAttack(c,classContext(c),data,event));
 expect(result.turno_gioco).toMatchObject({bonus:true,action:false});
 expect(attackLedger(result)[0].maneuver).toMatchObject({id:"quick-toss",damage:6});
 expect(battleMasterInfo(result,data).pool.available).toBe(3);
 expect(()=>recordClassAttack(result,classContext(result),data,event)).toThrow();
});

test("Brace uses a wielded melee weapon and the reaction, not an opportunity attack",()=>{
 const data={...catalog,featureInventory:[{name:"Preparazione",parent:"Guerriero",subclass:"Maestro di Battaglia",source:{edition:"2014",title:"Calderone Omnicomprensivo di Tasha",page:43}}]};
 let c=merge({...a,talenti:["Sentinella"]},learnBattleManeuver(a,data,"brace"));
 const input={weaponId:"stocco",mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false,channel:"reaction",reactionOutside:true,reactionTrigger:"brace",battleDice:[4]};
 expect(()=>recordClassAttack(c,classContext(c),data,input)).toThrow();
 c={...c,equipaggiamento_attivo:{main:{card_id:"owned-stocco",name:"Stocco",type:"weapon"}}};
 const result=merge(c,recordClassAttack(c,classContext(c),data,input));
 expect(result.turno_gioco.reaction).toBe(true);
 expect(attackLedger(result)[0].maneuver).toMatchObject({id:"brace",damage:4});
 expect(attackLedger(result)[0].targetSpeedZero).toBeUndefined();
 expect(battleMasterInfo(result,data).pool.available).toBe(3);
 expect(()=>recordClassAttack(result,classContext(result),data,input)).toThrow();
});

test("Bait and Switch consumes movement and a die, shares the AC bonus without taking an action, and expires next turn",()=>{
 const data={...catalog,featureInventory:[{name:"Scambio",parent:"Guerriero",subclass:"Maestro di Battaglia",source:{edition:"2014",title:"Calderone Omnicomprensivo di Tasha",page:43}}]};
 let c=merge(a,learnBattleManeuver(a,data,"switch"));
 const event={ally:"Thalindor",distance:1.5,remaining:4.5,status:"willing",recipient:"self",die:5};
 expect(()=>battleSwitch(c,data,{...event,status:"unwilling"})).toThrow();
 expect(()=>battleSwitch(c,data,{...event,remaining:1})).toThrow();
 expect(()=>battleSwitch(c,data,{...event,distance:2})).toThrow();
 c=merge(c,battleSwitch(c,data,event));expect(c.turno_gioco).toMatchObject({action:false,bonus:false,reaction:false,battleSwitch:[{recipient:"self",bonus:5,remaining:3}]});
 expect(battleSwitchBonus(c)).toBe(5);expect(battleMasterInfo(c,data).pool.available).toBe(3);
 c=merge(c,battleSwitch(c,data,{...event,remaining:3,die:3}));expect(battleSwitchBonus(c)).toBe(5);
 c=merge(c,battleSwitch(c,data,{...event,remaining:1.5,recipient:"ally",die:8}));expect(battleSwitchBonus(c)).toBe(5);expect(battleMasterInfo(c,data).pool.available).toBe(1);
 expect(battleSwitchBonus(merge(c,advanceTurn(c)))).toBe(0);
});

test("Grappling Strike follows the latest successful melee hit, compares Athletics and consumes bonus action with one superiority die",()=>{
 const data={...catalog,featureInventory:[{name:"Colpo Afferrante",parent:"Guerriero",subclass:"Maestro di Battaglia",source:{edition:"2014",title:"Calderone Omnicomprensivo di Tasha",page:43}}]};
 let c=merge({...a,taglia:"Media",competenze:["Atletica"]},learnBattleManeuver(a,data,"grapple-strike"));
 expect(battleGrappleOption(c,data)).toBeNull();c=strike(c);
 const input={index:0,target:"Creatura",distance:1.5,targetSize:"large",freeHand:true,roll:10,die:5,targetTotal:20};
 expect(()=>battleGrapple(c,data,{...input,targetSize:"huge"})).toThrow();
 expect(()=>battleGrapple(c,data,{...input,freeHand:false})).toThrow();
 const tie=merge(c,battleGrapple(c,data,{...input,targetTotal:21}));expect(attackLedger(tie)[0].maneuver.grapple.success).toBe(false);
 const result=merge(c,battleGrapple(c,data,input));expect(result.turno_gioco.bonus).toBe(true);
 expect(attackLedger(result)[0].maneuver.grapple).toMatchObject({total:21,success:true});
 expect(battleMasterInfo(result,data).pool.available).toBe(3);
 expect(battleGrappleOption(result,data)).toBeNull();
 expect(result.prese_gioco.targets).toEqual([{name:"Creatura",pinned:false}]);
 expect(result.prese_gioco.last).toMatchObject({target:"Creatura",total:21,targetTotal:20,success:true});
 const {releaseGrapple}=require("./grappleMountFeats");
 expect(merge(result,releaseGrapple(result,"Creatura")).prese_gioco.targets).toEqual([]);
 const named={...c,turno_gioco:{...c.turno_gioco,attacks:c.turno_gioco.attacks.map(r=>({...r,grappleFeatTarget:"Creatura"}))}};
 expect(()=>battleGrapple(named,data,{...input,target:"Altra creatura"})).toThrow(/stessa creatura/);
 expect(()=>battleGrapple({...named,prese_gioco:result.prese_gioco},data,input)).toThrow(/non già afferrata/);
 expect(tie.prese_gioco.targets).toEqual([]);
});

test("Battle Master/Divine Soul can apply Prescelto dagli Dèi after a miss even after Precision Attack",()=>{
 let c=learn({...a,livello:6,livelli_classi:[{classe:"Guerriero",livello:5,sottoclasse:"Maestro di Battaglia"},{classe:"Stregone",livello:1,sottoclasse:"Anima Divina"}]},"precision");
 const context=gameClassContexts(c)[0];
 const input={weaponId:"stocco",mode:"melee",ability:"des",roll:"normal",outcome:"miss",target:"other",nearbyEnemy:false,naturalRoll:5,battleManeuver:"precision",battleDice:[4],favoredDice:[2,3],favoredAC:18};
 const p=merge(c,recordClassAttack(c,context,catalog,input));
 expect(attackLedger(p)[0]).toMatchObject({outcome:"hit",naturalRoll:5,attackTotal:21,favoredBonus:5,maneuver:{id:"precision",attackBonus:4}});
 expect(battleMasterInfo(p,catalog).pool.available).toBe(3);
 expect(featurePool(p,classFeatures(p).find(f=>f.id==="favored-gods")).available).toBe(0);
 expect(()=>recordClassAttack(c,context,catalog,{...input,favoredAC:16})).toThrow(/già colpito/);
});

test('Superior Technique grants one separate d6 and one maneuver to non-Battle Master, shares action and recovers on rest',()=>{
 const {selectFightingStyle}=require('./fightingStyles'),{selectTechniqueManeuver}=require('./battleMaster'),{restGame}=require('./characterPlay');
 let c=merge({...a,sottoclasse:'Campione'},selectFightingStyle({...a,sottoclasse:'Campione'},'fighter-1','superior-technique'));
 expect(battleMasterInfo(c,catalog)).toMatchObject({hasTechnique:true,isBattleMaster:false,die:6,limit:1,pool:{available:1,total:1}});
 c=merge(c,selectTechniqueManeuver(c,catalog,'precision'));
 expect(()=>selectTechniqueManeuver(c,catalog,'trip')).toThrow();
 c=merge(c,recordClassAttack(c,classContext(c),catalog,{weaponId:'stocco',mode:'melee',ability:'des',roll:'normal',naturalRoll:7,outcome:'hit',target:'other',nearbyEnemy:false,battleManeuver:'precision',battleDice:[5]}));
 expect(attackLedger(c)[0]).toMatchObject({attackTotalModifier:12,maneuver:{id:'precision',attackBonus:5}});
 expect(battleMasterInfo(c,catalog).techniquePool.available).toBe(0);
 c=merge(c,restGame(c,'breve'));expect(battleMasterInfo(c,catalog).techniquePool.available).toBe(1);
});

test('Superior Technique and Battle Master use separate dice pools, any known maneuver and selected die size',()=>{
 const {selectFightingStyle}=require('./fightingStyles'),{selectTechniqueManeuver,selectBattleDieSource}=require('./battleMaster');
 let c=merge(a,selectFightingStyle(a,'fighter-1','superior-technique'));
 c=merge(c,selectTechniqueManeuver(c,catalog,'rally'));c=learn(c,'trip');expect(()=>learn(c,'rally')).toThrow();
 expect(battleMasterInfo(c,catalog)).toMatchObject({die:8,limit:4,classPool:{available:4},techniquePool:{available:1}});
 c=merge(c,selectBattleDieSource(c,catalog,'technique'));
 expect(battleMasterInfo(c,catalog)).toMatchObject({source:'technique',die:6});
 c=strike(c);
 expect(()=>applyBattleHit(c,catalog,{index:0,id:'trip',dice:[8],ability:'des',save:'failure',size:'medium'})).toThrow();
 c=merge(c,applyBattleHit(c,catalog,{index:0,id:'trip',dice:[6],ability:'des',save:'failure',size:'medium'}));
 expect(battleMasterInfo(c,catalog)).toMatchObject({source:'class',die:8,classPool:{available:4},techniquePool:{available:0}});
});

test('Superior Technique Parry enables the real damage resolution panel even on a base Fighter',()=>{
 const {selectFightingStyle}=require('./fightingStyles'),{selectTechniqueManeuver}=require('./battleMaster');
 let c={...a,sottoclasse:'Campione'};
 c=merge(c,selectFightingStyle(c,'fighter-1','superior-technique'));c=merge(c,selectTechniqueManeuver(c,catalog,'parry'));
 expect(canResolveDamage(c)).toBe(true);
 expect(damageReactionOptions(c,'melee-hit',[],null,catalog).map(r=>r.key)).toContain('battle-parry');
 const d=resolveDamageEvent(c,{amount:12,kind:'melee-hit',reaction:'battle-parry',parryRoll:6},[],null,catalog);expect(d.damage).toBe(2); // d6 + DES 4
 expect(battleMasterInfo(merge(c,d.patch),catalog).techniquePool.available).toBe(0);
});

test("Strength-save maneuvers use the named stunned hit automatically, not a Wisdom save or unrelated creature",()=>{
 let c=learn(learn(learn(a,"push"),"trip"),"menace");
 c={...c,livello:10,sag:16,livelli_classi:[{classe:"Guerriero",livello:5,sottoclasse:"Maestro di Battaglia"},{classe:"Monaco",livello:5,sottoclasse:"Via della Lunga Morte"}],turno_gioco:{version:1,round:2,action:false,bonus:false,reaction:false,bonusSpell:false,otherSpell:false,slotSpell:false,monkStuns:[{target:"Orco uno",expiresRound:2},{target:"Orco due",expiresRound:2}]}};
 const hit=merge(c,recordClassAttack(c,gameClassContexts(c)[0],catalog,{weaponId:"stocco",mode:"melee",roll:"normal",outcome:"hit",target:"other",targetCreature:true,nearbyEnemy:false,monkStunnedTarget:"Orco uno"}));
 const input={index:0,id:"push",dice:[5],ability:"des",size:"medium",pushMeters:3};
 expect(attackLedger(merge(hit,applyBattleHit(hit,catalog,input)))[0].maneuver).toMatchObject({save:"failure",outcome:"Spinto di 3 m",monkStunnedSave:{target:"Orco uno",ability:"Forza",legendaryResistance:false}});
 expect(attackLedger(merge(hit,applyBattleHit(hit,catalog,{...input,stunLegendaryResistance:true})))[0].maneuver).toMatchObject({save:"success",monkStunnedSave:{outcome:"success",legendaryResistance:true}});
 expect(()=>applyBattleHit(hit,catalog,{...input,stunnedTarget:"Orco due"})).toThrow(/effettivamente colpito/);
 expect(()=>applyBattleHit(hit,catalog,{index:0,id:"menace",dice:[5],ability:"des"})).toThrow(/esito/);
 expect(attackLedger(merge(hit,applyBattleHit(hit,catalog,{...input,size:"huge"})))[0].maneuver.monkStunnedSave).toBeUndefined();
 const unnamed=merge(c,recordClassAttack(c,gameClassContexts(c)[0],catalog,{weaponId:"stocco",mode:"melee",roll:"normal",outcome:"hit",target:"other",targetCreature:true,nearbyEnemy:false}));
 expect(attackLedger(merge(unnamed,applyBattleHit(unnamed,catalog,{...input,stunnedTarget:"Orco due"})))[0].maneuver.monkStunnedSave.target).toBe("Orco due");
 expect(()=>applyBattleHit(unnamed,catalog,{...input,stunnedTarget:"Goblin"})).toThrow(/effettivamente colpito/);
});

test("Scambio uses the verified walking remainder, shares movement with normal segments, and refuses overspending",()=>{
 const {walkingStatus,recordWalkingMovement}=require("./walkingLedger");
 const data={...catalog,featureInventory:[{name:"Scambio",parent:"Guerriero",subclass:"Maestro di Battaglia",source:{edition:"2014",title:"Calderone Omnicomprensivo di Tasha",page:43}}]};
 let c=merge({...a,velocita:"9 m"},learnBattleManeuver(a,data,"switch"));
 c=merge(c,recordWalkingMovement(c,{distance:6,terrain:"normal"},[],null,data));
 expect(walkingStatus(c,[],null,data).remaining).toBe(3);
 const input={ally:"Compagno",distance:1.5,status:"willing",recipient:"self",die:4};
 expect(()=>battleSwitch(c,data,{...input,remaining:4},[],null)).toThrow();
 c=merge(c,battleSwitch(c,data,input,[],null));
 expect(c.turno_gioco.battleSwitch[0]).toMatchObject({remaining:1.5,cost:1.5});
 expect(walkingStatus(c,[],null,data).remaining).toBe(1.5);
 expect(()=>recordWalkingMovement(c,{distance:3,terrain:"normal"},[],null,data)).toThrow();
 c=merge(c,battleSwitch(c,data,input,[],null));expect(walkingStatus(c,[],null,data).remaining).toBe(0);
 expect(()=>battleSwitch(c,data,input,[],null)).toThrow();
 expect(battleMasterInfo(c,data).pool.available).toBe(2);
 expect(walkingStatus(merge(c,advanceTurn(c)),[],null,data).remaining).toBe(9);
 const missing=merge({...a,velocita:"9 m"},learnBattleManeuver(a,data,"switch"));
 const adjusted=merge(missing,battleSwitch(missing,data,{...input,remaining:3},[],null));
 expect(walkingStatus(adjusted,[],null,data).remaining).toBe(1.5);
});

test("Only actual creature hits allow post-hit maneuvers and Grappling Strike; Precision cannot target an object",()=>{
 const data={...catalog,featureInventory:[{name:"Colpo Afferrante",parent:"Guerriero",subclass:"Maestro di Battaglia",source:{edition:"2014",title:"Calderone Omnicomprensivo di Tasha",page:43}}]};
 let c=learn(a,"trip");c=merge(c,learnBattleManeuver(c,data,"grapple-strike"));c=learn(c,"precision");
 const input={weaponId:"stocco",mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false,targetCreature:false,hostileTarget:false};
 const object=merge(c,recordClassAttack(c,classContext(c),data,input));
 expect(battleHitOptions(object,data)).toEqual([]);expect(battleGrappleOption(object,data)).toBeNull();
 expect(()=>recordClassAttack(c,classContext(c),data,{...input,naturalRoll:10,battleManeuver:"precision",battleDice:[4]})).toThrow(/creatura/);
 const creature=merge(c,recordClassAttack(c,classContext(c),data,{...input,targetCreature:true,hostileTarget:true}));
 expect(battleHitOptions(creature,data)).toHaveLength(1);expect(battleGrappleOption(creature,data)).not.toBeNull();
 const {BATTLE_MANEUVERS}=require("./battleMaster");
 expect(BATTLE_MANEUVERS.find(r=>r.id==="rally")).toMatchObject({name:"Incoraggiamento",aliases:["Radunare"]});
 expect(BATTLE_MANEUVERS.find(r=>r.id==="riposte").name).toBe("Replica");
});
