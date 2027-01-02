import {sandboxMultiCharacter,sandboxCharacter} from "./classSandbox";
import {catalog,source} from "./wildShapeFixtures";
import {applyClassFeature,classFeatures,featurePool} from "./classFeatures";
import {nextRound} from "./characterLivingCards";
import {recordWildAttackAction,wildAttackPlan} from "./wildAttackRules";
import {attackLedger,eligibleSmite,recordClassAttack,stunningStrikeOptions} from "./combatActions";
import {turnState} from "./turnActions";
const merge=(a,p)=>({...a,...p});
const bite={id:"1",name:"Morso",mode:"melee",attackBonus:6,range:1.5,longRange:null,count:1,sides:8,fixed:4,damageType:"perforante",weapon:true,strengthBased:true,manualRider:false};
const claws={...bite,id:"2",name:"Artigli",count:2,sides:6,damageType:"tagliente"};
const bear={...catalog.records[3],combatTraits:{packTactics:false,acuteSenses:[]},scores:{for:19,des:10,cos:16,int:2,sag:13,car:7},attackProfiles:{attacks:[bite,claws],multiattack:["1","2"]}};
const book={...catalog,rules:{...catalog.rules,moon:{...catalog.rules.moon,primalStrike:{source,level:6}}},records:[bear]};
const classes={edition:"2014",classes:[{name:"Druido",source,progression:[]},{name:"Guerriero",source,progression:[{level:5,label:"Attacco Extra"}]},{name:"Paladino",source,progression:[{level:2,label:"Punizione Divina"},{level:5,label:"Attacco Extra"}]}]};
const use=a=>merge(a,applyClassFeature(a,"wild-shape",{catalog:book,recordId:bear.id}));
const next=a=>merge(a,nextRound(a));
const result=(id,more={})=>({profileId:id,roll:12,ac:15,distance:"1.5",targetName:"Creatura A",targetCreature:true,hostileTarget:true,targetType:"other",...more});
test("Moon multiattack exact sequence, one action, source attack and damage, magical, not Attack action",()=>{
 const a=next(use(sandboxCharacter("Druido",6,"Circolo della Luna")));
 const p=recordWildAttackAction(a,{kind:"multiattack",results:[result("1",{damageRolls:[5]}),result("2",{roll:20,damageRolls:[3,4,5,6]})],classCatalog:classes}),b=merge(a,p);
 expect(turnState(b).action).toBe(true);expect(turnState(b).attackAction).toBeUndefined();
 expect(attackLedger(b)).toMatchObject([{formAttack:true,weapon:"Morso",attackTotal:18,resolvedWeaponDamage:9,magicalAttack:true,channel:"multiattack"},{weapon:"Artigli",outcome:"critical",resolvedWeaponDamage:22}]);
 expect(()=>recordWildAttackAction(b,{kind:"attack",results:[result("1")],classCatalog:classes})).toThrow(/utilizzata/);
 expect(()=>recordWildAttackAction(a,{kind:"multiattack",results:[result("2"),result("1")],classCatalog:classes})).toThrow(/sequenza/);
 expect(()=>recordWildAttackAction(a,{kind:"opportunity",results:[result("1"),result("2")]})).toThrow(/numero/i);
 const reaction=merge(a,recordWildAttackAction(a,{kind:"opportunity",results:[result("1",{reactionTrigger:"leave",roll:1,damageRolls:[]})]}));
 expect(turnState(reaction).reaction).toBe(true);expect(turnState(reaction).action).toBe(false);expect(attackLedger(reaction)[0].outcome).toBe("miss");
});
test("multiclass Extra Attack applies to a standard action, consumes one action, natural weapons use printed attack bonus",()=>{
 const a=next(use(sandboxMultiCharacter([{classe:"Druido",livello:2,sottoclasse:"Circolo della Luna"},{classe:"Guerriero",livello:5}])));
 expect(wildAttackPlan(a,[],null,classes).capacity).toBe(2);expect(wildAttackPlan(a,[],null,classes).primal).toBe(false);
 const b=merge(a,recordWildAttackAction(a,{kind:"attack",results:[result("1"),result("2")],classCatalog:classes}));
 expect(turnState(b)).toMatchObject({action:true,attackAction:true,attackActions:1});expect(attackLedger(b).map(r=>r.attackTotal)).toEqual([18,18]);
 expect(()=>recordWildAttackAction(a,{kind:"attack",results:[result("1"),result("1"),result("2")],classCatalog:classes})).toThrow();
 expect(()=>recordClassAttack(a,{},classes,{})).toThrow(/forma assunta/);
});
test("verified strength based attack receives Rage, Brutal Critical and Half-Orc extra die; natural melee hit may trigger relevant smite",()=>{
 let a=next(use({...sandboxMultiCharacter([{classe:"Druido",livello:2,sottoclasse:"Circolo della Luna"},{classe:"Barbaro",livello:9}]),razza:"Mezzorco"}));
 a=merge(a,applyClassFeature(a,"rage"));
 const b=merge(a,recordWildAttackAction(a,{kind:"attack",results:[result("1",{roll:20,damageRolls:[4,4,4,4]})]}));
 expect(attackLedger(b)[0]).toMatchObject({outcome:"critical",resolvedWeaponDamage:23,rageBonus:3,damageFormula:"4d8+7"});
 const pal=next(use(sandboxMultiCharacter([{classe:"Druido",livello:2,sottoclasse:"Circolo della Luna"},{classe:"Paladino",livello:2}])));
 const hit=merge(pal,recordWildAttackAction(pal,{kind:"attack",results:[result("1",{targetType:"undead"})]}));expect(eligibleSmite(hit)).toHaveLength(1);
 const monk=next(use(sandboxMultiCharacter([{classe:"Druido",livello:2,sottoclasse:"Circolo della Luna"},{classe:"Monaco",livello:5}])));
 expect(stunningStrikeOptions(merge(monk,recordWildAttackAction(monk,{kind:"attack",results:[result("1")]})))).toHaveLength(1);
});
test("unverified old form profile does not invent an attack; read-only exact snapshot match can revalidate",()=>{
 const a=next(use(sandboxCharacter("Druido",2,"Circolo della Luna"))),wild=a.privilegi_classe_gioco.active.wild,legacy={...wild,form:{...wild.form}};
 delete legacy.form.attackProfiles;
 const b={...a,privilegi_classe_gioco:{...a.privilegi_classe_gioco,active:{wild:legacy}}};
 expect(wildAttackPlan(b)).toBeNull();expect(wildAttackPlan(b,[],book).profiles).toHaveLength(2);
 expect(wildAttackPlan(b,[],{...book,records:[{...bear,actions:[{nome:"altro"}]}]})).toBeNull();
});

test("Zealot divine fury is only first actual weapon hit on own turn and physical dice are recorded; Paladin passive radiant dice and sentinel are real",()=>{
 let a=next(use({...sandboxMultiCharacter([{classe:"Druido",livello:2,sottoclasse:"Circolo della Luna"},{classe:"Barbaro",livello:3,sottoclasse:"Cammino dello Zelota"}]),furia_divina_tipo:"radioso"}));
 a=merge(a,applyClassFeature(a,"rage"));
 const b=merge(a,recordWildAttackAction(a,{kind:"multiattack",results:[result("1",{roll:1}),result("2",{roll:20,furyRolls:[3,4],furyChoice:"radioso"})]}));
 expect(attackLedger(b)[0]).not.toHaveProperty("divineFury");
 expect(attackLedger(b)[1].divineFury).toMatchObject({total:8,type:"radioso"});
 expect(()=>recordWildAttackAction(a,{kind:"multiattack",results:[result("1"),result("2")]})).toThrow(/d6/);
 const pal=next(use(sandboxMultiCharacter([{classe:"Druido",livello:2,sottoclasse:"Circolo della Luna"},{classe:"Paladino",livello:11}])));
 const p=merge(pal,recordWildAttackAction(pal,{kind:"attack",results:[result("1",{roll:20,radiantRolls:[2,6]})]}));
 expect(attackLedger(p)[0].formImprovedSmite).toEqual({dice:2,total:8});
 const sentinel=next(use({...sandboxCharacter("Druido",4,"Circolo della Luna"),talenti:["Sentinella"]}));
 expect(attackLedger(merge(sentinel,recordWildAttackAction(sentinel,{kind:"opportunity",results:[result("1",{reactionTrigger:"leave"})]})))[0].targetSpeedZero).toBe(true);
});

test("wolf pack tactics uses actual eligible ally and physical distance, bite's actual save records prone",()=>{
 const profile={...bite,id:"w",attackBonus:4,damageType:"perforante",count:2,sides:4,fixed:2,strengthBased:false,rider:{kind:"prone",ability:"for",dc:11}};
 const wolf={...catalog.records[0],combatTraits:{packTactics:true,acuteSenses:["hearing","smell"]},attackProfiles:{attacks:[profile],multiattack:null}};
 const a=next(merge(sandboxCharacter("Druido",4,"Circolo delle Stelle"),applyClassFeature(sandboxCharacter("Druido",4,"Circolo delle Stelle"),"wild-shape",{catalog:{...catalog,records:[wolf]},recordId:wolf.id})));
 const input=result("w",{packAlly:true,roll:2,second:16,riderSave:"failure",damageRolls:[3,4]});
 const b=merge(a,recordWildAttackAction(a,{kind:"attack",results:[input]}));
 expect(attackLedger(b)[0]).toMatchObject({roll:"advantage",naturalRoll:16,attackTotal:20,formRider:{kind:"prone",ability:"for",dc:11,save:"failure",prone:true},resolvedWeaponDamage:9,styleNotes:["Tattiche del branco"]});
 expect(()=>recordWildAttackAction(a,{kind:"attack",results:[{...input,distance:2}]})).toThrow(/portata/);
 expect(()=>recordWildAttackAction(a,{kind:"attack",results:[{...input,riderSave:""}]})).toThrow(/tiro salvezza/);
 const canceled=merge(a,recordWildAttackAction(a,{kind:"attack",results:[{...input,roll:15,rollMode:"disadvantage",second:"",riderSave:"success"}]}));
 expect(attackLedger(canceled)[0]).toMatchObject({roll:"normal",formRider:{prone:false}});
});
test("spider poison after real Constitution save rolls separately from critical weapon damage",()=>{
 const profile={...bite,id:"s",attackBonus:5,fixed:3,rider:{kind:"poison",ability:"cos",dc:11,count:2,sides:8,fixed:0},manualRider:true};
 const spider={...bear,attackProfiles:{attacks:[profile],multiattack:null}};
 const a=next(merge(sandboxCharacter("Druido",2,"Circolo della Luna"),applyClassFeature(sandboxCharacter("Druido",2,"Circolo della Luna"),"wild-shape",{catalog:{...book,records:[spider]},recordId:spider.id})));
 const input=result("s",{roll:20,damageRolls:[5,4],riderSave:"success",riderRolls:[5,4]});
 const r=attackLedger(merge(a,recordWildAttackAction(a,{kind:"attack",results:[input]})))[0];
 expect(r).toMatchObject({outcome:"critical",resolvedWeaponDamage:12,formRider:{kind:"poison",ability:"cos",dc:11,save:"success",total:4},formManualRider:true});
 expect(()=>recordWildAttackAction(a,{kind:"attack",results:[{...input,riderRolls:[5,4,8,8]}]})).toThrow(/veleno/);
 const immune=attackLedger(merge(a,recordWildAttackAction(a,{kind:"attack",results:[{...input,riderSave:"immune",riderRolls:[]}]})))[0];
 expect(immune.formRider.total).toBe(0);
});
test("actual ranged form attack long range and close threat impose disadvantage, beyond range blocked",()=>{
 const ranged={...bite,id:"r",name:"Spine",mode:"ranged",range:9,longRange:18,strengthBased:false};
 const creature={...bear,attackProfiles:{attacks:[ranged],multiattack:null}};
 const a=next(merge(sandboxCharacter("Druido",2,"Circolo della Luna"),applyClassFeature(sandboxCharacter("Druido",2,"Circolo della Luna"),"wild-shape",{catalog:{...book,records:[creature]},recordId:creature.id})));
 const input=result("r",{distance:12,roll:18,second:2,ac:15});
 expect(attackLedger(merge(a,recordWildAttackAction(a,{kind:"attack",results:[input]})))[0]).toMatchObject({roll:"disadvantage",naturalRoll:2,outcome:"miss"});
 expect(()=>recordWildAttackAction(a,{kind:"attack",results:[{...input,distance:19}]})).toThrow(/gittata/);
 expect(attackLedger(merge(a,recordWildAttackAction(a,{kind:"attack",results:[{...input,distance:5,adjacentThreat:true}]})))[0].roll).toBe("disadvantage");
 expect(attackLedger(merge(a,recordWildAttackAction(a,{kind:"attack",results:[{...input,rollMode:"advantage",second:""}]})))[0].roll).toBe("normal");
});
test("Assassin retains Assassinare in actual wild form; surprise critically hits and Death Strike uses the form's Dexterity",()=>{
 const a=next(use(sandboxMultiCharacter([{classe:"Druido",livello:2,sottoclasse:"Circolo della Luna"},{classe:"Ladro",livello:17,sottoclasse:"Assassino"}])));
 const input=result("1",{assassinStatus:"surprised",roll:3,second:12,damageRolls:[4,5],deathStrike:{total:13}});
 const hit=attackLedger(merge(a,recordWildAttackAction(a,{kind:"attack",results:[input]})))[0];
 expect(hit).toMatchObject({roll:"advantage",outcome:"critical",naturalRoll:12,resolvedWeaponDamage:13,assassinAttack:{status:"surprised"},deathStrike:{dc:14,multiplier:2}});
 expect(()=>recordWildAttackAction(a,{kind:"attack",results:[{...input,deathStrike:undefined}]})).toThrow(/TS Costituzione/);
 const missed=attackLedger(merge(a,recordWildAttackAction(a,{kind:"attack",results:[{...input,roll:2,second:3,damageRolls:[],deathStrike:undefined}]})))[0];expect(missed.outcome).toBe("miss");
});
test("Portento replaces real form attack and cannot substitute twice in one Multiattack",()=>{
 const {recordPortentDice}=require("./portent");
 let a=next(use(sandboxMultiCharacter([{classe:"Druido",livello:2,sottoclasse:"Circolo della Luna"},{classe:"Mago",livello:2,sottoclasse:"Scuola di Divinazione"}])));
 a=merge(a,recordPortentDice(a,[20,1]));
 const first=result("1",{roll:undefined,portent:{index:0},damageRolls:[4,5]});
 const p=recordWildAttackAction(a,{kind:"attack",results:[first]});
 expect(attackLedger(merge(a,p))[0]).toMatchObject({naturalRoll:20,portent:20,outcome:"critical",resolvedWeaponDamage:13});
 expect(p.portento_gioco.spent).toHaveLength(1);
 expect(()=>recordWildAttackAction(a,{kind:"multiattack",results:[first,result("2",{roll:undefined,portent:{index:1}})]})).toThrow(/già usato/);
});

test('Moon Ranger Favored Foe follows sequential natural multiattack, real first damage only even when shape does not consume normal weapon action',()=>{
 const {setRangerOption,favoredFoeActive}=require('./optionalRanger');
 let a=next(use(sandboxMultiCharacter([{classe:'Druido',livello:2,sottoclasse:'Circolo della Luna'},{classe:'Ranger',livello:6}])));a=merge(a,setRangerOption(a,'foe',true));
 const p=recordWildAttackAction(a,{kind:'multiattack',results:[result('1',{damageRolls:[5],favoredFoe:{mark:true,dealt:9,rolls:[5]}}),result('2',{damageRolls:[3,4],favoredFoe:{dealt:11}})]});const b=merge(a,p);
 expect(attackLedger(b)[0].favoredFoe.extra).toBe(5);expect(attackLedger(b)[1].favoredFoe.extra).toBe(0);expect(favoredFoeActive(b).rangerFoeTarget).toBe('Creatura A');expect(turnState(b).action).toBe(true);
 expect(()=>recordWildAttackAction(a,{kind:'multiattack',results:[result('1',{favoredFoe:{mark:true,dealt:4,rolls:[2]}}),result('2',{favoredFoe:{dealt:6,rolls:[3]}})]})).toThrow(/primo colpo/);
});

test('Ranger 18 retains the unseen-creature attack benefit while wild shaped, not against objects or on an unseen opportunity attack',()=>{
 const a=next(use(sandboxMultiCharacter([{classe:'Druido',livello:2,sottoclasse:'Circolo della Luna'},{classe:'Ranger',livello:18}])));
 const x=result('1',{unseenTarget:true,roll:12,ac:17});
 const b=merge(a,recordWildAttackAction(a,{kind:'attack',results:[x]}));expect(attackLedger(b)[0]).toMatchObject({formUnseen:true,feralUnseen:true,roll:'normal',outcome:'hit',styleNotes:['Sensi Ferini']});
 const object={...x,targetCreature:false,hostileTarget:false,second:2},c=merge(a,recordWildAttackAction(a,{kind:'attack',results:[object]}));expect(attackLedger(c)[0]).toMatchObject({formUnseen:true,feralUnseen:false,roll:'disadvantage',outcome:'miss'});
 const other=merge(a,recordWildAttackAction(a,{kind:'attack',results:[{...x,rollMode:'disadvantage',second:2}]}));expect(attackLedger(other)[0].roll).toBe('disadvantage');
 expect(()=>recordWildAttackAction(a,{kind:'opportunity',results:[{...x,reactionTrigger:'leave'}]})).toThrow(/creatura che puoi vedere/);
 const lower=next(use(sandboxMultiCharacter([{classe:'Druido',livello:2,sottoclasse:'Circolo della Luna'},{classe:'Ranger',livello:17},{classe:'Guerriero',livello:1}])));
 expect(()=>recordWildAttackAction(lower,{kind:'attack',results:[x]})).toThrow(/d20/);expect(attackLedger(merge(lower,recordWildAttackAction(lower,{kind:'attack',results:[{...x,second:2}]})))[0].roll).toBe('disadvantage');
});
test('Fortunato in multiclass Wild Shape resolves each natural attack and spends shared points once, including opposing cancellation',()=>{
 const raw={...sandboxMultiCharacter([{classe:'Druido',livello:2,sottoclasse:'Circolo della Luna'},{classe:'Guerriero',livello:5}]),talenti:['Fortunato']};const a=next(use(raw)),rows=[result('1',{roll:1,lucky:{extra:20,choice:'extra'},damageRolls:[3,4]}),result('2',{roll:20,rollMode:'disadvantage',second:1,lucky:{opposingLuck:true,extra:'',choice:'original'}})];
 const b=merge(a,recordWildAttackAction(a,{kind:'attack',results:rows,classCatalog:classes}));expect(attackLedger(b)[0]).toMatchObject({naturalRoll:20,outcome:'critical',luckyUsed:true,formLucky:{extra:20}});expect(attackLedger(b)[1]).toMatchObject({naturalRoll:1,outcome:'miss',luckyOpposing:true,formLucky:{opposingLuck:true,extra:null}});expect(featurePool(b,classFeatures(b).find(f=>f.id==='lucky')).available).toBe(1);expect(turnState(b).attackActions).toBe(1);
 const depleted={...a,risorse_gioco:[...(a.risorse_gioco??[]).filter(r=>r.id!=='tf:lucky'),{id:'tf:lucky',nome:'Fortunato',totale:3,usati:2,recupero:'lungo'}]};expect(()=>recordWildAttackAction(depleted,{kind:'attack',results:rows,classCatalog:classes})).toThrow(/fortuna insufficienti/);
});
test('Warlock Devil Sight remains in Druid natural form, including genuinely visible opportunity attack in darkness',()=>{
 const raw={...sandboxMultiCharacter([{classe:'Druido',livello:2,sottoclasse:'Circolo della Luna'},{classe:'Warlock',livello:2}]),suppliche_conosciute:['devil']};const a=next(use(raw)),row=result('1',{unseenTarget:true,darknessOnly:true,roll:12,damageRolls:[5]});const b=merge(a,recordWildAttackAction(a,{kind:'attack',results:[row],classCatalog:classes}));expect(attackLedger(b)[0]).toMatchObject({formUnseen:true,formSight:'devil',roll:'normal',naturalRoll:12,outcome:'hit'});
 const q=merge(a,recordWildAttackAction(a,{kind:'opportunity',results:[{...row,reactionTrigger:'leave'}],classCatalog:classes}));expect(attackLedger(q)[0]).toMatchObject({formSight:'devil',channel:'reaction'});expect(()=>recordWildAttackAction(a,{kind:'opportunity',results:[{...row,darknessOnly:false,reactionTrigger:'leave'}],classCatalog:classes})).toThrow(/richiede una creatura che puoi vedere/);
});
