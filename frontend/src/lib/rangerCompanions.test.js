import {beastMaster,drakewarden,eligibleBeastCompanions,selectBeastMode,bindClassicBeast,summonPrimalBeast,summonDrake,companionProfile,commandCompanion,companionAttack,companionCheck,companionVitals,recoverCompanionDice,revivePrimalBeast,infuseDrakeStrike,drakeBreath,rideDrake,releaseCompanionGrapple,drakeReflexAvailable,drakeResistance,chooseDrakeLanguage,moveCompanion,companionBloodDrain} from "./rangerCompanions";
import {classContext,classFeatures,featurePool,multiclassComposition,subclassSpellAccess} from "./classFeatures";
import {attackRemaining,recordClassAttack,attackLedger} from "./combatActions";
import {activateSpell,nextRound,knownSpell} from "./characterLivingCards";
import {restGame,changeVitals} from "./characterPlay";
import {resolveDamageEvent} from "./advancedClassRules";
import {mountedAdvantage} from "./grappleMountFeats";
import {trainingGroups} from "./proficiencyRules";
const source={edition:"2014"},base={classe:"Ranger",livello:15,regolamento:"2014",for:13,des:16,cos:14,int:10,sag:16,car:10,punti_ferita:80,pf_attuali:50,classe_armatura:15,equipaggiamento:["Spada Corta"],slot_incantesimi:[{livello:1,totale:4,usati:0,recupero:"lungo"},{livello:3,totale:3,usati:0,recupero:"lungo"}]};
const beast={...base,sottoclasse:"Signore delle Bestie"},drake={...base,sottoclasse:"Guardiano dei Draghi",talenti:["Combattente in Sella"]};
const wolf={id:"wolf",name:"Lupo",source,size:"medium",cr:.25,hp:11,ac:13,hitDice:2,die:8,scores:{for:12,des:15,cos:12,int:3,sag:12,car:6},speed:"12 m",flight:false,swim:false,skills:{"Percezione":3},saves:{"des":4},combatTraits:{packTactics:true,acuteSenses:["smell","hearing"]},attackProfiles:{attacks:[{id:"0",name:"Morso",range:1.5,mode:"melee",count:2,sides:4,fixed:2,attackBonus:4,damageType:"perforante",rider:{kind:"prone",dc:11,ability:"for"}}],multiattack:null}};
const heal={id:"heal",name:"Cura Ferite",type:"spell",attributes:{livello:1,tempo_lancio:"1 azione",durata:"Istantanea",concentrazione:"No",gittata:"Contatto",classi:["Ranger"]}};
const thaum={id:"taum",name:"Taumaturgia",type:"spell",attributes:{livello:0,tempo_lancio:"1 azione",durata:"1 minuto",concentrazione:"No",gittata:"9 m"}};
const catalog={edition:"2014",classes:[{name:"Esploratore",source,progression:[{level:5,label:"Attacco Extra"}]},{name:"Guerriero",source,progression:[{level:5,label:"Attacco Extra"}]}],
 weapons:[{id:"s",name:"Spada Corta",source,category:"guerra_mischia",finesse:true,damageDice:"1d6",damageType:"perforante"}],
 beastCompanions:[wolf],baseSpells:[heal],baseSpellAccess:[{name:heal.name,spellLevel:1,classes:["ranger"]}],subclassSpells:[thaum],spellAccess:[{name:thaum.name,parent:"Esploratore",subclass:"Guardiano dei Draghi",classLevel:3,spellLevel:0,mode:"prepared",source}]};
const merge=(a,p)=>({...a,...p}),round=a=>merge(a,nextRound(a));
const mode=(a,m)=>merge(a,selectBeastMode(a,m));
const bind=(a=beast,cat=catalog,id="wolf")=>merge(mode(a,"classic"),bindClassicBeast(mode(a,"classic"),{id,name:"Fedele",position:"Porta",nonHostile:true},cat));
const primal=(a=beast,m="land")=>merge(mode(a,m),summonPrimalBeast(mode(a,m),{mode:m,name:"Alleato",position:"Accanto",distance:1.5,free:true}));
const summon=(a=drake,slot="free")=>merge(a,summonDrake(a,{name:"Draco",position:"Ponte",distance:9,free:true,element:"fuoco",slot}));
const pool=(a,id)=>featurePool(a,classFeatures(a).find(f=>f.id===id)).available;
const order=(a,method="bonus",command="attack",cat=catalog)=>merge(a,commandCompanion(a,{command,method},cat));
const weaponHit={weaponId:"s",mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false};
test("classic eligibility, source and numeric scaling by class level with total PB",()=>{
 expect(eligibleBeastCompanions({...catalog,beastCompanions:[wolf,{...wolf,id:"large",size:"large"},{...wolf,id:"cr",cr:.5},{...wolf,id:"old",source:{edition:"2024"}}]})).toEqual([wolf]);
 const a={...base,...multiclassComposition([{classe:"Guerriero",livello:8},{classe:"Ranger",livello:7,sottoclasse:"Signore delle Bestie"}])};
 const b=bind(a);expect(beastMaster(b).level).toBe(7);
 expect(companionProfile(b,catalog)).toMatchObject({maxHP:28,ac:18,pb:5,magical:true,attackProfiles:[{attackBonus:9,fixed:7}]});
 expect(()=>bindClassicBeast(b,{id:"wolf",name:"X",position:"Y",nonHostile:true},catalog)).toThrow();
});
test("classic command preserves just one weapon attack, two companion attacks at Ranger 11 and independent reaction",()=>{
 let b=order(bind(),"attack");
 expect(attackRemaining(b,classContext(b),catalog)).toBe(1);
 expect(attackLedger(b)[0]).toMatchObject({foregone:true,companionAttack:"classic"});
 b=merge(b,recordClassAttack(b,classContext(b),catalog,weaponHit));expect(attackRemaining(b,classContext(b),catalog)).toBe(0);
 const attack={attackId:"0",target:"Orco",distance:1.5,ac:15,d1:14,rolls:[3,4],save:{d1:1,modifier:3}};
 b=merge(b,companionAttack(b,attack,catalog));expect(b.ranger_compagno_gioco.last).toMatchObject({damage:14,prone:true,outcome:"hit"});
 b=merge(b,companionAttack(b,{...attack,target:"Gnoll"},catalog));expect(companionProfile(b,catalog).companion.attacks).toBe(2);
 expect(()=>companionAttack(b,attack,catalog)).toThrow();
 b=merge(b,companionAttack(b,{...attack,reaction:true,leftReach:true},catalog));expect(b.turno_gioco.reaction).toBe(false);
 expect(()=>companionAttack(b,{...attack,reaction:true,leftReach:true},catalog)).toThrow();
});
test("fighter multiclass extra attacks cannot stack classic command beyond one personal attack; primal trades only one",()=>{
 const a={...base,...multiclassComposition([{classe:"Guerriero",livello:11},{classe:"Ranger",livello:4,sottoclasse:"Signore delle Bestie"}])};
 const classic=order(bind(a),"attack"),primalA=order(primal(a),"attack"),context=classContext({...base,classe:"Guerriero",livello:11});
 expect(attackRemaining(classic,context,catalog)).toBe(1);expect(attackRemaining(primalA,context,catalog)).toBe(2);
 expect(companionProfile(primalA,catalog).attackLimit).toBe(1);
});
test("classic check and saves include ranger proficiency only when the beast has printed proficiency",()=>{
 let b=bind();
 b=merge(b,companionCheck(b,{kind:"skill",skill:"Percezione",sense:"smell",d1:2,d2:16},catalog));expect(b.ranger_compagno_gioco.last).toMatchObject({modifier:8,mode:"advantage",total:24});
 b=merge(b,companionCheck(b,{kind:"ability",ability:"for",d1:10},catalog));expect(b.ranger_compagno_gioco.last.total).toBe(11);
 b=merge(b,companionCheck(b,{kind:"save",ability:"des",d1:10},catalog));expect(b.ranger_compagno_gioco.last.total).toBe(19);
});
test("primordial profiles, actual PB on every check and land charge with real STR save",()=>{
 let b=order(primal());
 expect(companionProfile(b,catalog)).toMatchObject({maxHP:80,ac:18,hitDice:15,die:8,attackLimit:2,dc:16});
 b=merge(b,moveCompanion(b,{position:"Verso Orco",distance:6},catalog));
 expect(()=>moveCompanion(b,{position:"Altro",distance:7},catalog)).toThrow();
 b=merge(b,companionAttack(b,{attackId:"land",target:"Orco",distance:1,ac:14,d1:10,rolls:[7],charge:true,straightDistance:6,extraRolls:[5],save:{d1:2,modifier:1}},catalog));
 expect(b.ranger_compagno_gioco.last).toMatchObject({damage:14,extra:5,prone:true});
 b=merge(b,companionCheck(b,{kind:"ability",ability:"for",d1:10},catalog));expect(b.ranger_compagno_gioco.last.total).toBe(17);
 expect(companionProfile(primal(beast,"sky"),catalog)).toMatchObject({maxHP:64,die:6,size:"small",flight:true,flyby:true});
 expect(companionProfile(primal(beast,"sea"),catalog)).toMatchObject({maxHP:80,die:8,grappling:true,amphibious:true,swim:true});
});
test("primordial sea grab prevents attack on another creature until actual escape, revival lasts ten rounds",()=>{
 let b=order(primal(beast,"sea"));
 b=merge(b,companionAttack(b,{attackId:"sea",target:"Orco",distance:1.5,ac:10,d1:12,rolls:[4],damageType:"perforante"},catalog));expect(b.ranger_compagno_gioco.last).toMatchObject({damageType:"perforante",grapple:{target:"Orco",dc:16}});
 expect(()=>companionAttack(b,{attackId:"sea",target:"Gnoll",distance:1,ac:10,d1:12,rolls:[4]},catalog)).toThrow();
 b=merge(b,releaseCompanionGrapple(b,{target:"Orco",escaped:true,d20:17,modifier:0,ability:"for"},catalog));expect(companionProfile(b,catalog).companion.grapple).toBeNull();
 b=merge(b,companionVitals(b,{kind:"damage",amount:80,type:"tagliente"},catalog));expect(companionProfile(b,catalog).alive).toBe(false);
 b=round(b);b=merge(b,revivePrimalBeast(b,{slot:0,touched:true}));expect(b.slot_incantesimi[0].usati).toBe(1);expect(companionProfile(b,catalog).companion.revive).toBe(10);
 for(let i=0;i<9;i++)b=round(b);expect(companionProfile(b,catalog).alive).toBe(false);b=round(b);expect(companionProfile(b,catalog).companion.hp).toBe(80);
});
test("long rest alone permits choosing a new primal form; classic short rest spends real dice",()=>{
 let b=primal();expect(()=>summonPrimalBeast(b,{mode:"sky",name:"Nuovo",position:"Qui",distance:1,free:true})).toThrow();
 b=merge(b,restGame(b,"lungo"));b=merge(b,summonPrimalBeast(b,{mode:"sky",name:"Nuovo",position:"Qui",distance:1,free:true}));expect(companionProfile(b,catalog).mode).toBe("sky");
 let w=bind();w=merge(w,companionVitals(w,{amount:15,kind:"damage",type:"fuoco"},catalog));
 expect(()=>recoverCompanionDice(w,{rolls:[4]},catalog)).toThrow();
 w=merge(w,restGame(w,"breve"));w=merge(w,recoverCompanionDice(w,{rolls:[4]},catalog));expect(companionProfile(w,catalog).companion.hp).toBe(50);expect(companionProfile(w,catalog).companion.diceUsed).toBe(1);
 w=merge(w,restGame(w,"lungo"));expect(companionProfile(w,catalog).companion.hp).toBe(60);expect(companionProfile(w,catalog).companion.diceUsed).toBe(0);
});
test("Drake gift, verified cantrip, actual summoning costs, scaling, mount and bite",()=>{
 expect(drakewarden(drake)?.level).toBe(15);expect(subclassSpellAccess(drake,thaum,0,{catalog})).toHaveLength(1);expect(knownSpell(drake,thaum,{catalog})).toBe(true);
 let b=merge(drake,chooseDrakeLanguage(drake,"Draconico"));expect(trainingGroups(b).find(g=>g.label==="Linguaggi").values).toContain("Draconico");
 b=summon(b);expect(pool(b,"drake-summon")).toBe(0);
 expect(companionProfile(b,catalog)).toMatchObject({maxHP:80,ac:19,extraDice:2,size:"large",flight:true});expect(drakeResistance(b)).toBe("fuoco");
 b=merge(b,rideDrake(b,{mounted:true,size:"medium"}));expect(mountedAdvantage(b,{mode:"melee",targetSize:"medium",unmounted:true})).toBe(true);
 b=round(b);b=order(b);
 b=merge(b,companionAttack(b,{attackId:"bite",target:"Orco",distance:1.5,ac:12,d1:20,rolls:[1,6],extraRolls:[1,2,3,4]},catalog));
 expect(b.ranger_compagno_gioco.last).toMatchObject({damage:12,extra:10,extraType:"fuoco",outcome:"critical"});
 b=round(b);expect(()=>summon(b)).toThrow();b=summon(b,0);expect(b.slot_incantesimi[0].usati).toBe(1);
 const level7=summon({...drake,livello:7});const mounted=merge(level7,rideDrake(level7,{mounted:true,size:"medium"}));expect(companionProfile(mounted,catalog).flight).toBe(false);
});
test("Drake infusion uses its reaction, resistance is not doubled, breath actual saves and slots",()=>{
 let b=summon();b=merge(b,infuseDrakeStrike(b,{attacker:"Alleato",target:"Orco",visible:true,otherCreature:true,weaponHit:true,distance:9,rolls:[6]}));expect(b.ranger_compagno_gioco.last.damage).toBe(6);expect(b.turno_gioco.reaction).toBe(false);
 expect(()=>infuseDrakeStrike(b,{attacker:"Alleato",target:"Orco",visible:true,otherCreature:true,weaponHit:true,distance:9,rolls:[6]})).toThrow();
 expect(drakeReflexAvailable(b)).toBe(true);
 const d=resolveDamageEvent(b,{amount:19,kind:"other",type:"Fuoco",reaction:"drake-reflex",drakeDistance:9});expect(d.damage).toBe(9);expect(d.patch.turno_gioco.reaction).toBe(true);
 b=round(b);b=merge(b,drakeBreath(b,{origin:"drake",type:"freddo",rolls:Array(10).fill(3),targets:[{target:"Orco",inCone:true,distance:5,d1:2,modifier:2},{target:"Gnoll",inCone:true,distance:9,d1:20,modifier:2}]}));expect(b.ranger_compagno_gioco.last.results.map(t=>t.damage)).toEqual([30,15]);expect(pool(b,"drake-breath")).toBe(0);
 b=round(b);b=merge(b,drakeBreath(b,{origin:"self",type:"veleno",slot:1,rolls:Array(10).fill(2),targets:[{target:"Orco",inCone:true,distance:5,d1:2,modifier:2}]}));expect(b.slot_incantesimi[1].usati).toBe(1);
 b=round(b);b=merge(b,companionVitals(b,{kind:"damage",amount:20,type:"fuoco"},catalog));expect(companionProfile(b,catalog).companion.hp).toBe(80);
 b=merge(b,companionVitals(b,{kind:"damage",amount:20,type:"freddo",reflex:true,distance:9},catalog));expect(companionProfile(b,catalog).companion.hp).toBe(70);
});
test("Share Spells heals the ranger and same living beast without a second slot",()=>{
 let b=primal();b=merge(b,companionVitals(b,{kind:"damage",amount:25,type:"fuoco"},catalog));b={...b,incantesimi:[heal.name]};
 const patch=activateSpell(b,heal,{catalog,id:"shared",slot:"0",healTarget:"self",healClass:"ranger",healRoll:6,shareCompanion:{distance:9}});
 expect(patch.pf_attuali).toBe("59");expect(patch.slot_incantesimi[0].usati).toBe(1);expect(companionProfile(merge(b,patch),catalog).companion.hp).toBe(64);
 expect(()=>activateSpell(b,heal,{catalog,id:"shared",slot:"0",healTarget:"self",healClass:"ranger",healRoll:6,shareCompanion:{distance:10}})).toThrow();
});

test("fixed damage is not doubled by a critical, separate poison save works, dual crab grips stay distinct",()=>{
 const snake={...wolf,id:"snake",name:"Serpente",attackProfiles:{attacks:[{id:"0",name:"Morso",range:1.5,mode:"melee",count:0,sides:0,fixed:1,attackBonus:4,damageType:"perforante",rider:{kind:"poison",ability:"cos",count:1,sides:4,fixed:0,dc:9,success:"none"}}],multiattack:null}};
 let cat={...catalog,beastCompanions:[snake]},b=order(bind(beast,cat,"snake"),"attack","attack",cat);
 b=merge(b,companionAttack(b,{attackId:"0",target:"Orco",distance:1.5,ac:10,d1:20,rolls:[],save:{d1:1,modifier:0},riderRolls:[3]},cat));expect(b.ranger_compagno_gioco.last).toMatchObject({damage:6,extra:8,outcome:"critical"});
 b=merge(b,companionAttack(b,{attackId:"0",target:"Orco",distance:1.5,ac:10,d1:14,rolls:[],save:{d1:20,modifier:0},riderRolls:[3]},cat));expect(b.ranger_compagno_gioco.last.extra).toBe(0);
 const crab={...wolf,id:"crab",name:"Granchio",attackProfiles:{attacks:[{id:"0",name:"Chela",range:1.5,mode:"melee",count:1,sides:6,fixed:1,attackBonus:3,damageType:"contundente",grapple:{dc:11,limit:2,restrained:false}}],multiattack:null}};
 cat={...catalog,beastCompanions:[crab]};b=order(bind(beast,cat,"crab"),"attack","attack",cat);
 for(const target of ["Orco","Gnoll"])b=merge(b,companionAttack(b,{attackId:"0",target,distance:1,ac:10,d1:12,rolls:[5]},cat));
 expect(companionProfile(b,cat).companion.grapples.map(g=>g.target)).toEqual(["Orco","Gnoll"]);
 b=round(b);b=order(b,"attack","attack",cat);expect(()=>companionAttack(b,{attackId:"0",target:"Altro",distance:1,ac:10,d1:12,rolls:[5]},cat)).toThrow();
 b=merge(b,releaseCompanionGrapple(b,{target:"Orco",escaped:false},cat));expect(companionProfile(b,cat).companion.grapples.map(g=>g.target)).toEqual(["Gnoll"]);
});
test("Panther Pounce produces exactly one bonus bite without consuming Ranger bonus action",()=>{
 const panther={...wolf,id:"panther",name:"Pantera",combatTraits:{pounce:{distance:6,attackId:"1",dc:12,bonusId:"0"}},attackProfiles:{attacks:[
  {id:"0",name:"Morso",range:1.5,mode:"melee",count:1,sides:6,fixed:2,attackBonus:4,damageType:"perforante"},
  {id:"1",name:"Artigli",range:1.5,mode:"melee",count:1,sides:4,fixed:2,attackBonus:4,damageType:"tagliente"}],multiattack:null}};
 const c={...catalog,beastCompanions:[panther]};let b=order(bind(beast,c,"panther"),"attack","attack",c);
 b=merge(b,companionAttack(b,{attackId:"1",target:"Orco",distance:1,ac:10,d1:12,rolls:[3],pounce:true,straightDistance:6,save:{d1:2,modifier:0}},c));
 expect(b.ranger_compagno_gioco.last.prone).toBe(true);
 expect(()=>companionAttack(b,{attackId:"0",target:"Altro",distance:1,ac:10,d1:12,rolls:[4],bonusAttack:true},c)).toThrow();
 b=merge(b,companionAttack(b,{attackId:"0",target:"Orco",distance:1,ac:10,d1:12,rolls:[4],bonusAttack:true},c));
 expect(b.turno_gioco.bonus).toBe(false);expect(companionProfile(b,c).companion.attacks).toBe(1);
 expect(()=>companionAttack(b,{attackId:"0",target:"Orco",distance:1,ac:10,d1:12,rolls:[4],bonusAttack:true},c)).toThrow();
});
test("stirge blood drain one per own turn and detached after ten actual HP lost",()=>{
 const stirge={...wolf,id:"stirge",name:"Uccello Stigeo",attackProfiles:{attacks:[{id:"0",name:"Risucchio di Sangue",range:1.5,mode:"melee",count:1,sides:4,fixed:3,attackBonus:5,damageType:"perforante",bloodDrain:{count:1,sides:4,fixed:3,limit:10}}],multiattack:null}};
 const c={...catalog,beastCompanions:[stirge]};let b=order(bind(beast,c,"stirge"),"attack","attack",c);
 b=merge(b,companionAttack(b,{attackId:"0",target:"Orco",distance:1,ac:10,d1:12,rolls:[3]},c));
 expect(()=>companionBloodDrain(b,{rolls:[4]},c)).toThrow();
 b=round(b);b=merge(b,companionBloodDrain(b,{rolls:[4]},c));expect(b.ranger_compagno_gioco.last).toMatchObject({damage:7,total:7,detached:false});
 expect(()=>companionBloodDrain(b,{rolls:[3]},c)).toThrow();
 b=round(b);b=merge(b,companionBloodDrain(b,{rolls:[3]},c));expect(b.ranger_compagno_gioco.last).toMatchObject({damage:6,total:13,detached:true});
 expect(companionProfile(b,c).companion.attached).toBeNull();
});
test("boar Relentless actual lethal low damage once, refreshed on rest; mounted Drake feat applies actual Dexterity save damage",()=>{
 const boar={...wolf,id:"boar",name:"Cinghiale",combatTraits:{relentless:{threshold:7,hp:1}}};
 const c={...catalog,beastCompanions:[boar]};let b=bind(beast,c,"boar");
 b=merge(b,companionVitals(b,{amount:55,kind:"damage",type:"freddo"},c));b=merge(b,companionVitals(b,{amount:5,kind:"damage",type:"freddo"},c));
 expect(companionProfile(b,c).companion.hp).toBe(1);
 b=merge(b,restGame(b,"breve"));expect(companionProfile(b,c).companion.relentlessUsed).toBe(false);
 let d=summon();d=merge(d,rideDrake(d,{mounted:true,size:"medium"}));
 d=merge(d,companionVitals(d,{amount:20,kind:"damage",type:"freddo",dexSave:"failure",reflex:true,distance:0},catalog));expect(companionProfile(d,catalog).companion.hp).toBe(75);
});

test("Drake and primordial companion vanish only on actual ranger death, classic beast remains",()=>{
 const b=summon(),unconscious=merge(b,changeVitals(b,"damage",50));expect(companionProfile(unconscious,catalog).alive).toBe(true);
 const death=merge(b,changeVitals(b,"damage",150));expect(death.tiri_salvezza_morte.status).toBe("dead");expect(death.ranger_compagno_gioco.companion).toBeNull();
 const c=bind(),classicDead=merge(c,changeVitals(c,"damage",150));expect(classicDead.ranger_compagno_gioco.companion.hp).toBe(60);
 const p=primal(),primalDead=merge(p,changeVitals(p,"damage",150));expect(primalDead.ranger_compagno_gioco.companion).toBeNull();
});
