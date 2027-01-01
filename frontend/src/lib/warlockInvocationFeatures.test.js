import {setTalismanHolder,setTalismanWearer} from "./warlockPacts";
import {beginOneShadows,endOneShadows,oneShadowsActive,shareGaze,cloakFlies,cloakDamage,ghostGaze,tombActive,changeInvocationPage,protectorReady,externalTalismanProtection,talismanBond,talismanRebuke,recordFamiliar,familiarDistance,giftEverLiving,familiarInvocationAction,invocationSmite,hexInvocation,invocationMageArmorBase} from "./warlockInvocationFeatures";
import {classSlots,classFeatures,featurePool,classIncapacitated} from "./classFeatures";
import {turnState,advanceTurn,consumeTurnAction} from "./turnActions";
import {activateSpell,nextRound} from "./characterLivingCards";
import {changeVitals,restGame} from "./characterPlay";
import {checkRollMode,resolveCheck} from "./checkRules";
import {resolveDamageEvent} from "./advancedClassRules";
import {currentWalkingSpeed} from "./effectiveMovement";
import {movementRestriction,applyMovementRestriction,movementDeclaredModes} from "./classMovementSpeed";
import {combatArmorClass} from "./warMagic";
import {invocationReplacementGrant,replaceInvocation,invocationReplacementAvailable} from "./warlockInvocations";
import {attackLedger,recordClassAttack} from "./combatActions";
import {classContext} from "./classFeatures";
import {conjurePactBlade} from "./warlockPacts";
const base=(known,pact="tome",l=15)=>{const a={classe:"Warlock",sottoclasse:"Lama del Sortilegio",livello:l,regolamento:"2014",for:14,des:16,cos:14,int:12,sag:12,car:18,classe_armatura:13,punti_ferita:50,pf_attuali:50,trucchetti:["Deflagrazione Occulta"],incantesimi:["Sortilegio"],suppliche_conosciute:known,privilegi_classe_gioco:{version:1,active:{},marks:{},items:{"warlock-pact":[pact]},short:false,long:false}};return {...a,slot_incantesimi:classSlots(a)};};
const spell=(name,livello,durata="Istantanea")=>({id:name,type:"spell",name,attributes:{livello,tempo_lancio:"1 azione",durata}});
test("shadow invisibility ends on real action and gaze lasts through the next turn",()=>{
 let a=base(["one-shadows","gaze-two-minds"]);
 expect(()=>beginOneShadows(a,{light:"bright"})).toThrow();a={...a,...beginOneShadows(a,{light:"dim"})};expect(oneShadowsActive(a)).toBe(true);expect(turnState(a).action).toBe(true);
 a={...a,...advanceTurn(a)};expect(oneShadowsActive(a)).toBe(true);expect(oneShadowsActive({...a,...consumeTurnAction(a,"reaction")})).toBe(false);expect(oneShadowsActive({...a,...endOneShadows(a)})).toBe(false);
 a={...a,...shareGaze(a,{target:"Alleato",willing:true,humanoid:true,touch:true})};expect(a.suppliche_azioni_gioco.gaze.remaining).toBe(2);
});
test("cloak changes actual Charisma mode and poison does not repeat for a target turn; ghost concentration expires on rest",()=>{
 let a=base(["cloak-flies","ghost-gaze"]);a={...a,...cloakFlies(a,true)};
 expect(checkRollMode(a,{kind:"skill",skill:"Intimidire"}).mode).toBe("advantage");expect(checkRollMode(a,{kind:"skill",skill:"Inganno"}).mode).toBe("disadvantage");
 const d=cloakDamage(a,{target:"Goblin",owner:"Goblin",start:true,distance:1.5,totalCover:false});expect(d.suppliche_azioni_gioco.last.damage).toBe(4);
 expect(()=>cloakDamage({...a,...d},{target:"Goblin",owner:"Goblin",start:true,distance:1.5,totalCover:false})).toThrow();
 a={...a,...ghostGaze(a)};expect(a.effetti_attivi[0]).toMatchObject({concentration:true,remaining_rounds:10});
 expect(()=>ghostGaze({...a,...advanceTurn(a)})).toThrow();expect({...a,...restGame(a,"breve")}.suppliche_azioni_gioco.shortUsed).toEqual([]);
});
test("Levistus absorbs actual damage then fire vulnerability starts and remaining temporary HP expire",()=>{
 let a={...base(["tomb-levistus"],"tome",5),velocita:"9 m, nuotare 3 m"};const r=resolveDamageEvent(a,{amount:12,type:"Fuoco",reaction:"tomb-levistus"});
 a={...a,...r.patch};expect(a.pf_temporanei).toBe("38");expect(a.pf_attuali).toBe("50");expect(tombActive(a)).toBe(true);expect(classIncapacitated(a)).toBe(true);expect(currentWalkingSpeed(a)).toBe(0);expect(movementRestriction(a)).toMatchObject({factor:0,reason:"Tomba di Levistus"});expect(applyMovementRestriction(a,movementDeclaredModes(a).swim)).toBe(0);
 expect(()=>consumeTurnAction(a,"action")).toThrow(/Tomba/);const next=resolveDamageEvent(a,{amount:5,type:"Fuoco"});expect(next.damage).toBe(10);expect(next.patch.pf_temporanei).toBe("28");
 const first={...a,...nextRound(a)},second={...first,...nextRound(first)};expect(currentWalkingSpeed(first)).toBe(0);expect(tombActive(second)).toBe(false);expect(currentWalkingSpeed(second)).toBe(9);expect(second.pf_temporanei).toBe("0");
 const safe={...a,...restGame(a,"breve")};expect(tombActive(safe)).toBe(false);expect(safe.pf_temporanei).toBe("0");expect(currentWalkingSpeed(safe)).toBe(9);
});
test("Levistus expiry does not remove another temporary HP source",()=>{
 let a=base(["tomb-levistus"],"tome",5);a={...a,...resolveDamageEvent(a,{amount:12,type:"Fuoco",reaction:"tomb-levistus"}).patch};
 a={...a,...changeVitals(a,"temporary",3)};expect(a.suppliche_azioni_gioco.tomb.temporary).toBe(false);a={...a,...nextRound(a)};a={...a,...nextRound(a)};expect(tombActive(a)).toBe(false);expect(a.pf_temporanei).toBe("3");
});
test("Tomo page binds sending to a real registered name and protects a self target once, not instant death",()=>{
 let a=base(["far-scribe","gift-protectors"]);
 a={...a,...changeInvocationPage(a,{page:"scribe",name:"Alleato",consenting:true})};
 const sending=spell("Inviare",3,"1 round");expect(()=>activateSpell(a,sending,{id:"s",invocation:true,invocationTarget:{name:"Altro"}})).toThrow(/iscritta/);
 expect(activateSpell(a,sending,{id:"s",invocation:true,invocationTarget:{name:"Alleato",message:"Ci vediamo al ponte.",plane:"same"}}).slot_incantesimi).toBeUndefined();
 a={...a,...changeInvocationPage(a,{page:"protector",name:"Io",self:true,consenting:true})};expect(protectorReady(a)).toBe(true);
 const p=changeVitals(a,"damage",50);expect(p.pf_attuali).toBe("1");expect(p.suppliche_azioni_gioco.protectorUsed).toBe(true);
 const fatal=changeVitals(a,"damage",100);expect(fatal.pf_attuali).toBe("0");expect(fatal.tiri_salvezza_morte.status).toBe("dead");
});
test("talisman independent saving pool, external protection, bond and reaction",()=>{
 let a=base(["protection-talisman","bond-talisman","rebuke-talisman"],"talisman");
 const f=classFeatures(a).find(x=>x.id==="invocation-talisman-protection");expect(featurePool(a,f).total).toBe(5);
 const save=resolveCheck(a,{kind:"save",ability:"cos",roll:5,dc:10,checkFeature:"invocation-talisman-protection",featureRoll:4});expect(save.total).toBe(11);a={...a,...save.patch};expect(featurePool(a,f).available).toBe(4);
 a={...a,...setTalismanWearer(a,"other")};expect(()=>externalTalismanProtection(a,{holder:"Alleato",total:8,dc:12,die:4})).toThrow();a={...a,...setTalismanHolder(a,{name:"Alleato"})};
 const p=externalTalismanProtection(a,{holder:"Alleato",total:8,dc:12,die:4});expect(p.success).toBe(true);expect(featurePool({...a,...p.patch},f).available).toBe(3);
 expect(()=>talismanBond(a,{target:"Altro",samePlane:true,free:true,direction:"self"})).toThrow();const b=talismanBond(a,{target:"Alleato",samePlane:true,free:true,direction:"self"});expect(b.turno_gioco.action).toBe(true);expect(()=>talismanBond(a,{target:"Alleato",samePlane:true,free:true,direction:"other"})).toThrow();expect(talismanBond(a,{target:"Alleato",samePlane:true,free:true,direction:"other",travelerAction:true}).turno_gioco).toBeUndefined();
 expect(()=>talismanRebuke(a,{holder:"Altro",target:"Goblin",distance:9,visible:true,hit:true,push:3})).toThrow();expect(()=>talismanRebuke(a,{holder:"Alleato",target:"Goblin",distance:9,visible:true,hit:false,push:3})).toThrow();const re=talismanRebuke(a,{holder:"Alleato",target:"Goblin",distance:9,visible:true,hit:true,push:3});expect(re.suppliche_azioni_gioco.last).toMatchObject({damage:5,push:3,type:"psichico"});
});
test("familiar distance and actual command, resistance and passive skill/save integration",()=>{
 let a=base(["investment-chain","gift-ever-living","beguiling-influence","eldritch-mind"],"chain");a={...a,...recordFamiliar(a,{name:"Famiglio",movement:"fly",distance:3,form:"Imp"})};expect(giftEverLiving(a)).toBe(true);
 expect(familiarInvocationAction(a,{kind:"attack",target:"Nemico"}).turno_gioco.bonus).toBe(true);const r=familiarInvocationAction(a,{kind:"resist",damage:9,type:"freddo"});expect(r.suppliche_azioni_gioco.last.damage).toBe(4);
 expect(giftEverLiving({...a,...familiarDistance(a,{name:"Famiglio",distance:31})})).toBe(false);
 expect(resolveCheck(a,{kind:"skill",skill:"Inganno",roll:10}).total).toBe(19);expect(checkRollMode(a,{kind:"save",ability:"cos",concentration:true}).mode).toBe("advantage");
});
test("replacement only on actual Warlock level and actual Hex target; armor self changes combat CA",()=>{
 const a=base(["armor","maddening-hex"],"tome",5),catalog={edition:"2014",invocations:[{key:"devil",source:{edition:"2014"}}]};
 const next={...a,livello:6};expect(invocationReplacementGrant(a,next)).toEqual({suppliche_sostituzione_livello:6});expect(invocationReplacementAvailable(a)).toBe(false);expect(replaceInvocation({...next,...invocationReplacementGrant(a,next)},catalog,"armor","devil").suppliche_conosciute).toEqual(["devil","maddening-hex"]);
 const armor=activateSpell(a,spell("Armatura Magica",1,"8 ore"),{invocation:true,id:"armor"});expect(combatArmorClass({...a,...armor})).toBe(16);
 const cursed=spell("Sortilegio",1,"Concentrazione, fino a 1 ora"),cast=activateSpell(a,cursed,{id:"hex",invocationCurseTarget:"Goblin"});const c={...a,...cast,...advanceTurn({...a,...cast})};
 expect(hexInvocation(c,{kind:"maddening-hex",target:"Goblin",distance:4,visible:true}).suppliche_azioni_gioco.last.damage).toBe(4);expect(()=>hexInvocation(c,{kind:"maddening-hex",target:"Altro",distance:4,visible:true})).toThrow();
});

test("Punizione Occulta after a real pact-weapon critical uses only Pact slot and doubles its dice; Succhiavita is separate necrotic damage",()=>{
 let a=base(["eldritch-smite","lifedrinker"],"blade",12);
 const source={edition:"2014"};const weapon={id:"sword",name:"Spada Lunga",category:"guerra_mischia",properties:"Versatile (1d10)",damageDice:"1d8",damageType:"tagliente",source};
 const catalog={edition:"2014",classes:[{name:"Warlock",source,progression:[]}],weapons:[weapon]};a={...a,...conjurePactBlade(a,catalog,"sword","main"),...advanceTurn(a)};
 const hit=recordClassAttack(a,classContext(a),catalog,{weaponId:"tf:pact:sword",mode:"melee",outcome:"critical",roll:"normal",target:"other",nearbyEnemy:false,ability:"for"});a={...a,...hit};expect(attackLedger(a)[0].lifedrinkerDamage).toBe(4);
 const p=invocationSmite(a,{attackIndex:0,size:"huge",prone:true,rolls:Array(12).fill(3)});expect(p.slot_incantesimi[0].usati).toBe(1);expect(attackLedger({...a,...p})[0].eldritchSmite).toMatchObject({damage:36,dice:12,prone:true,type:"forza"});expect(()=>invocationSmite({...a,...p},{attackIndex:0,size:"huge",rolls:Array(12).fill(3)})).toThrow();
});

test('Relentless Hex checks geometric distances, allows target at 10.5m with destination at 9m, and requires bonus action',()=>{
 const a=base(['relentless-hex','maddening-hex'],'tome',7),cast=activateSpell(a,spell('Sortilegio',1,'Concentrazione, fino a 1 ora'),{id:'hex',invocationCurseTarget:'Goblin'}),b={...a,...cast,...advanceTurn({...a,...cast})};
 const input={kind:'relentless-hex',target:'Goblin',distance:10.5,visible:true,destinationDistance:9,nearTarget:1.5,free:true};
 const p=hexInvocation(b,input);expect(p.suppliche_azioni_gioco.last).toMatchObject({target:'Goblin',teleport:9});expect(p.turno_gioco.bonus).toBe(true);
 expect(()=>hexInvocation(b,{...input,distance:10.6})).toThrow();expect(()=>hexInvocation(b,{...input,nearTarget:1})).toThrow();expect(()=>hexInvocation(b,{...input,free:false})).toThrow();expect(()=>hexInvocation({...b,...p},input)).toThrow();
 expect(()=>hexInvocation(b,{kind:'maddening-hex',target:'Goblin',distance:9.1,visible:true})).toThrow();
});

test('Far Scribe writes 25-word maximum with no slot and the actual page reply disappears in ten rounds',()=>{
 const {recordScribeReply,invocationFeatureState,elapseInvocationFeatures}=require('./warlockInvocationFeatures');let a=base(['far-scribe'],'tome',9);a={...a,...changeInvocationPage(a,{page:'scribe',name:'Alleato',consenting:true})};const sending=spell('Inviare',3,'1 round');const options={id:'message',invocation:true,invocationTarget:{name:'Alleato',message:'Raggiungici al ponte.',plane:'same'}};expect(()=>activateSpell(a,sending,{...options,invocationTarget:{...options.invocationTarget,message:Array(26).fill('parola').join(' ')}})).toThrow();let b={...a,...activateSpell(a,sending,options)};expect(invocationFeatureState(b).scribeMessages[0]).toMatchObject({target:'Alleato',message:'Raggiungici al ponte.',reply:null,remaining:1});expect(b.slot_incantesimi).toEqual(a.slot_incantesimi);expect(invocationFeatureState({...b,...elapseInvocationFeatures(b,1)}).scribeMessages).toEqual([]);b={...b,...recordScribeReply(b,{index:'0',reply:'Arrivo subito.'})};expect(invocationFeatureState(b).scribeMessages[0]).toMatchObject({reply:'Arrivo subito.',remaining:10});expect(()=>recordScribeReply(b,{index:0,reply:'Risposta ripetuta'})).toThrow();expect(invocationFeatureState({...b,...elapseInvocationFeatures(b,9)}).scribeMessages[0].remaining).toBe(1);expect(invocationFeatureState({...b,...elapseInvocationFeatures(b,10)}).scribeMessages).toEqual([]);
});

test("Far Scribe across planes checks the actual percentile; a failed message cannot have a reply",()=>{
 const {recordScribeReply,invocationFeatureState}=require('./warlockInvocationFeatures');let a=base(['far-scribe'],'tome',9);a={...a,...changeInvocationPage(a,{page:'scribe',name:'Alleato',consenting:true})};const sending=spell('Inviare',3,'1 round'),cast=(plane,percent)=>activateSpell(a,sending,{id:'message',invocation:true,invocationTarget:{name:'Alleato',message:'Raggiungici al ponte.',plane,percent}});expect(()=>cast('',undefined)).toThrow(/piano/);expect(()=>cast('different','')).toThrow(/d100/);const fail={...a,...cast('different',5)};expect(invocationFeatureState(fail).scribeMessages[0]).toMatchObject({delivery:'failed',plane:'different',percent:5});expect(()=>recordScribeReply(fail,{index:0,reply:'Arrivo.'})).toThrow();const b={...a,...cast('different',6)};expect(invocationFeatureState(b).scribeMessages[0]).toMatchObject({delivery:'delivered',percent:6});expect(invocationFeatureState({...b,...recordScribeReply(b,{index:0,reply:'Arrivo.'})}).scribeMessages[0].remaining).toBe(10);
});

test('Armor of Shadows renews only one self effect, survives a shield, ends on body armor, and never reappears after removal',()=>{
 const {equipCard,unequipCard}=require('./characterEquipment'),{invocationMageArmorActive}=require('./warlockInvocationFeatures');
 const armorSpell=spell('Armatura Magica',1,'8 ore'),shield={id:'shield-a',type:'armor',name:'Scudo'},bodyArmor={id:'body-a',type:'armor',name:'Cotta di Maglia'};
 let a={...base(['armor'],'tome',5),equipaggiamento:['Scudo','Cotta di Maglia']};
 a={...a,...activateSpell(a,armorSpell,{invocation:true,id:'first'})};expect(invocationMageArmorActive(a)).toBe(true);
 const ordinary={...a.effetti_attivi[0],id:'ally-armor'};delete ordinary.invocation_grant;a={...a,effetti_attivi:[...a.effetti_attivi,ordinary],...advanceTurn(a)};
 a={...a,...activateSpell(a,armorSpell,{invocation:true,id:'renewed'})};expect(a.effetti_attivi.filter(x=>x.invocation_grant==='armor').map(x=>x.id)).toEqual(['renewed']);expect(a.effetti_attivi.some(x=>x.id==='ally-armor')).toBe(true);
 a={...a,...equipCard(a,'off',shield)};expect(invocationMageArmorActive(a)).toBe(true);
 const stale={...a,equipaggiamento_attivo:{...a.equipaggiamento_attivo,armor:{card_id:bodyArmor.id,name:bodyArmor.name,type:'armor'}}};expect(unequipCard(stale,'armor').effetti_attivi.some(x=>x.invocation_grant==='armor')).toBe(false);
 a={...a,...equipCard(a,'armor',bodyArmor)};expect(invocationMageArmorActive(a)).toBe(false);expect(a.effetti_attivi.map(x=>x.id)).toContain('ally-armor');expect(()=>activateSpell({...a,...advanceTurn(a)},armorSpell,{invocation:true,id:'invalid'})).toThrow(/armatur/i);
 a={...a,...unequipCard(a,'armor')};expect(invocationMageArmorActive(a)).toBe(false);
});

test('voluntarily dismissing the invocation Mage Armor uses the actual action and can be blocked if already spent',()=>{
 const {dismissInvocationMageArmor}=require('./characterLivingCards'),armorSpell=spell('Armatura Magica',1,'8 ore');let a=base(['armor'],'tome',5);
 a={...a,...activateSpell(a,armorSpell,{invocation:true,id:'armor'})};expect(()=>dismissInvocationMageArmor(a,'armor')).toThrow();
 a={...a,...advanceTurn(a)};const patch=dismissInvocationMageArmor(a,'armor');expect(patch.turno_gioco.action).toBe(true);expect(patch.effetti_attivi).toEqual([]);expect(()=>dismissInvocationMageArmor(a,'wrong')).toThrow(/non attiva/);
});


test('Armor of Shadows uses its exact eight-hour clock, no spell slot, and only the self target, including shield CA',()=>{
 const {elapsedActivityPatch}=require('./characterLivingCards'),{invocationMageArmorActive}=require('./warlockInvocationFeatures');
 const a=base(['armor'],'tome',5),armor=spell('Armatura Magica',1,'8 ore');
 expect(()=>activateSpell(a,armor,{invocation:true,id:'other',invocationSelf:false})).toThrow(/te stesso/);
 const patch=activateSpell(a,armor,{invocation:true,id:'armor'}),b={...a,...patch};
 expect(patch.slot_incantesimi).toBeUndefined();expect(b.effetti_attivi[0]).toMatchObject({remaining_rounds:4800,concentration:false});
 expect(combatArmorClass(b)).toBe(16);
 const shield={enabled:true,status:'ready',hasActive:true,ac:15,scores:{des:16},rows:[{kind:'shield',extraAc:0}]};
 expect(combatArmorClass(b,[],shield)).toBe(18);
 const almost={...b,...elapsedActivityPatch(b,4799)};expect(almost.effetti_attivi[0].remaining_rounds).toBe(1);expect(invocationMageArmorActive(almost)).toBe(true);
 const expired={...almost,...elapsedActivityPatch(almost,1)};expect(invocationMageArmorActive(expired)).toBe(false);expect(combatArmorClass(expired,[],shield)).toBe(15);
});
test('Gift of Protectors self is exclusively automatic, external and self share one use, long rest only',()=>{
 const {protectInvocationTarget,invocationFeatureState}=require('./warlockInvocationFeatures'),{multiclassComposition}=require('./classFeatures');
 let a={...base(['gift-protectors'],'tome',9),...multiclassComposition([{classe:'Warlock',livello:9},{classe:'Guerriero',livello:2}])};
 a={...a,...changeInvocationPage(a,{page:'protector',name:'Io',self:true,consenting:true})};expect(turnState(a).action).toBe(true);expect(()=>protectInvocationTarget(a,{name:'Io',reachedZero:true,alive:true})).toThrow();
 a={...a,...advanceTurn(a)};for(const name of ['Alleato 1','Alleato 2','Alleato 3'])a={...a,...changeInvocationPage(a,{page:'protector',name,consenting:true})};expect(turnState(a).action).toBe(false);expect(()=>changeInvocationPage(a,{page:'protector',name:'Quinto',consenting:true})).toThrow();
 expect(()=>protectInvocationTarget(a,{name:'Alleato 1',reachedZero:false,alive:true})).toThrow();expect(()=>protectInvocationTarget(a,{name:'Alleato 1',reachedZero:true,alive:false})).toThrow();
 const external={...a,...protectInvocationTarget(a,{name:'Alleato 1',reachedZero:true,alive:true})};expect(external.pf_attuali).toBe(50);expect(turnState(external).action).toBe(false);expect(invocationFeatureState(external).protectorUsed).toBe(true);expect(()=>protectInvocationTarget(external,{name:'Alleato 2',reachedZero:true,alive:true})).toThrow();
 expect(changeVitals(external,'damage',50).pf_attuali).toBe('0');expect(invocationFeatureState({...external,...restGame(external,'breve')}).protectorUsed).toBe(true);
 const refreshed={...external,...restGame(external,'lungo')};expect(invocationFeatureState(refreshed).protectorUsed).toBe(false);const p=changeVitals(refreshed,'damage',50);expect(p.pf_attuali).toBe('1');expect(p.suppliche_azioni_gioco.protectorUsed).toBe(true);expect(changeVitals(refreshed,'damage',100).tiri_salvezza_morte.status).toBe('dead');
 const removed={...a,...changeInvocationPage(a,{page:'protector',name:'Alleato 2',remove:true})};expect(turnState(removed).action).toBe(true);expect(()=>protectInvocationTarget(removed,{name:'Alleato 2',reachedZero:true,alive:true})).toThrow();
});

test("Gaze continuation uses the existing real humanoid, no second touch or target re-entry, exact action and expiry",()=>{
 const {multiclassComposition}=require('./classFeatures'),{ownSenseBlocked,borrowedSensesActive}=require('./warlockSenses');let a={...base(['gaze-two-minds'],'tome',5),...multiclassComposition([{classe:'Warlock',livello:5},{classe:'Guerriero',livello:2}])};a={...a,...shareGaze(a,{target:'Alleato',willing:true,humanoid:true,touch:true})};expect(ownSenseBlocked(a,'sight')).toBe(true);expect(ownSenseBlocked(a,'hearing')).toBe(true);expect(()=>shareGaze(a,{continueGaze:true,samePlane:true})).toThrow();a={...a,...nextRound(a)};expect(a.suppliche_azioni_gioco.gaze.remaining).toBe(1);expect(()=>shareGaze(a,{continueGaze:true,samePlane:false})).toThrow();expect(()=>shareGaze(a,{continueGaze:true,samePlane:true,target:'Altro'})).toThrow();a={...a,...shareGaze(a,{continueGaze:true,samePlane:true})};expect(a.suppliche_azioni_gioco.gaze).toEqual({target:'Alleato',remaining:2});expect(turnState(a).action).toBe(true);a={...a,...nextRound(a)};expect(borrowedSensesActive(a)).toBe(true);a={...a,...nextRound(a)};expect(borrowedSensesActive(a)).toBe(false);expect(()=>shareGaze(a,{continueGaze:true,samePlane:true})).toThrow();
});

test("Cloak of Flies cannot duplicate a target by changing owner; poison defenses, actual extra turn and incapacity",()=>{
 let a=base(["cloak-flies"]);a={...a,...cloakFlies(a,true)};
 const input={target:"Goblin",distance:1.5,start:true,totalCover:false};
 const d=cloakDamage(a,{...input,owner:"First",defense:"resistant"});let b={...a,...d};
 expect(d.suppliche_azioni_gioco.last).toMatchObject({damage:2,raw:4,ordinal:1,defense:"resistant"});
 expect(()=>cloakDamage(b,{...input,owner:"Different"})).toThrow(/una volta/);
 expect(cloakDamage(a,{...input,extraTurn:true}).suppliche_azioni_gioco.last.ordinal).toBe(2);
 expect(()=>cloakDamage(a,{...input,totalCover:true})).toThrow();
 b={...b,...cloakDamage(b,{...input,extraTurn:true,defense:"immune"})};
 expect(b.turno_gioco.cloakEvents.map(r=>r.damage)).toEqual([2,0]);
 expect(()=>cloakDamage(b,{...input,extraTurn:true})).toThrow();
 const c={...b,...cloakDamage(b,{...input,target:"Lupo",defense:"vulnerable"})};expect(c.suppliche_azioni_gioco.last.damage).toBe(8);
 expect(c.turno_gioco.bonus).toBe(true);expect(c.turno_gioco.action).toBe(false);
 const next={...c,...advanceTurn(c)};expect(cloakDamage(next,input).suppliche_azioni_gioco.last.damage).toBe(4);
 const {classIncapacityPatch}=require("./classFeatures"),inc={...next,...classIncapacityPatch(next)};expect(inc.suppliche_azioni_gioco.cloak).toBe(false);expect(()=>cloakDamage(inc,input)).toThrow();
});
