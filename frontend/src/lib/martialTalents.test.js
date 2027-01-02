import {abilityAdvancePatch,featCombatChoices,verifiedAdvanceFeats} from "./abilityAdvance";
import {battleMasterInfo,battleParry,battleRally} from "./battleMaster";
import {fightingStyleSelections,fightingStyleAttack} from "./fightingStyles";
import {knownInvocations,invocationLimit,invocationClassLimit,invocationSpell,selectFeatInvocation,learnInvocation,featInvocationOptions} from "./warlockInvocations";
import {activateSpell} from "./characterLivingCards";
import {restGame} from "./characterPlay";
const a={classe:"Guerriero",livello:5,regolamento:"2014",for:16,des:16,cos:14,int:13,sag:15,car:14,punti_ferita:40,pf_attuali:30,bonus_competenza:"+3",equipaggiamento:["Ascia"]};
const base={livello:6,punti_ferita:"48",pf_attuali:"38",bonus_competenza:3};
const source={edition:"2014"},w={id:"a",name:"Ascia",source,category:"guerra_mischia",damageDice:"1d8",damageType:"tagliente"};
const feats=["Adepto Marziale","Rudimenti da Guerriero","Adepto Occulto"].map((name,i)=>({name,id:"f"+i,source}));
const catalog={edition:"2014",feats,classes:[{name:"Guerriero",source,progression:[{level:5,label:"Attacco Extra"}]}],subclasses:[{name:"Maestro di Battaglia",parent:"Guerriero",source,progression:[{level:3,label:"Superiorità in Combattimento"}]}],weapons:[w],invocations:[{key:"armor",name:"Armatura delle Ombre",source},{key:"agonizing",name:"Deflagrazione Agonizzante",source},{key:"devil",name:"Vista del Diavolo",source}]};
const advance=(attrs,feat,combatChoices,name="Guerriero",n=6)=>({...attrs,...abilityAdvancePatch(attrs,{...base,livello:n},{name,level:n,catalog,choice:{mode:"feat",feat,combatChoices}})});
test("Martial Adept works even without Fighter class features and restores independent d6 at short rest",()=>{
 const b=advance(a,"f0",["parry","rally"]);
 expect(battleMasterInfo(b,catalog)).toMatchObject({isBattleMaster:false,known:["parry","rally"],die:6,pool:{available:1,total:1}});
 expect(battleParry(b,catalog,6).reduction).toBe(9);
 const c={...b,...battleRally(b,catalog,{die:5,ally:"Alleato"})};
 expect(c.turno_gioco.battleRally.temporaryHP).toBe(7);expect(battleMasterInfo(c,catalog).pool.available).toBe(0);
 expect(battleMasterInfo({...c,...restGame(c,"breve")},catalog).pool.available).toBe(1);
 expect(()=>advance(a,"f0",["parry","parry"])).toThrow();
});
test("Battle Master + Martial Adept keeps class and feat dice separate, actual class dice then d6",()=>{
 const master={...a,sottoclasse:"Maestro di Battaglia",privilegi_classe_gioco:{version:1,active:{},marks:{},items:{"battle-maneuvers":["trip","menace","disarm"]},short:false,long:false}};
 expect(featCombatChoices(master,catalog,"martial-adept").map(r=>r.id)).not.toContain("trip");
 let b=advance(master,"f0",["parry","precision"]);
 expect(battleMasterInfo(b,catalog)).toMatchObject({classKnown:["trip","menace","disarm"],featKnown:["parry","precision"],die:8,classPool:{available:4},featPool:{available:1}});
 for(let i=0;i<4;i++){const p=battleParry(b,catalog,8).patch;b={...b,...p};}
 expect(battleMasterInfo(b,catalog)).toMatchObject({die:6,classPool:{available:0},featPool:{available:1}});
 expect(()=>battleParry(b,catalog,8)).toThrow();
 expect(battleMasterInfo({...b,...battleParry(b,catalog,6).patch},catalog).pool.available).toBe(0);
});
test("Fighting Initiate requires martial proficiency and grants a nonduplicate fighter style",()=>{
 const b=advance(a,"f1",["dueling"]);
 expect(fightingStyleSelections(b)).toContainEqual({grant:"feat-fighting-initiate",style:"dueling"});
 expect(fightingStyleAttack(b,w,"melee","one",catalog,"").damage).toBe(2);
 expect(featCombatChoices({...a,classe:"Mago"},catalog,"fighting-initiate")).toEqual([]);
 const already={...a,privilegi_classe_gioco:{version:1,active:{},marks:{},items:{"fighting-styles":["fighter-1:dueling"]},short:false,long:false}};
 expect(()=>advance(already,"f1",["dueling"])).toThrow();
});
test("Eldritch Adept permits no-prerequisite invocations for non-warlock caster, at-will spell and replacement on level",()=>{
 const mage={...a,classe:"Mago",livello:3};
 expect(featInvocationOptions(mage,catalog).map(r=>r.key)).toEqual(["armor","devil"]);
 expect(verifiedAdvanceFeats(a,catalog).some(r=>r.id==="f2")).toBe(false);
 const b=advance(mage,"f2",["armor"],"Mago",4),spell={id:"armor",type:"spell",name:"Armatura Magica",attributes:{livello:1,tempo_lancio:"1 azione",durata:"8 ore"}};
 expect(invocationLimit(b)).toBe(1);expect(invocationClassLimit(b)).toBe(0);expect(knownInvocations(b)).toEqual(["armor"]);
 expect(invocationSpell(b,spell).name).toBe("Armatura delle Ombre");
 expect(activateSpell(b,spell,{invocation:true,id:"i"})).not.toHaveProperty("slot_incantesimi");
 expect(()=>selectFeatInvocation(b,catalog,"devil")).toThrow();
 expect(knownInvocations({...b,livello:5,...selectFeatInvocation({...b,livello:5},catalog,"devil")})).toEqual(["devil"]);
 expect(()=>learnInvocation(b,catalog,"devil")).toThrow();
});

test('Fighting Initiate can replace only its own style at an actual nonmartial class ASI',()=>{
 const original={...a,classe:'Mago',livello:3,talenti:[{nome:'Rudimenti da Guerriero',automazione:'fighting-initiate',stile:'dueling'}]};
 const choice={mode:'scores',first:'int',second:'int',featStyleTo:'archery'};
 const patch=abilityAdvancePatch(original,{...base,livello:4},{name:'Mago',level:4,catalog,choice});
 const next={...original,...patch};expect(next.int).toBe('15');
 expect(fightingStyleSelections(next)).toEqual([{grant:'feat-fighting-initiate',style:'archery'}]);
 expect(next.talenti[0].stile).toBe('archery');
 expect(()=>abilityAdvancePatch(original,{...base,livello:4},{name:'Mago',level:4,catalog,choice:{...choice,featStyleTo:'dueling'}})).toThrow();
 expect(()=>abilityAdvancePatch(original,{...base,livello:4},{name:'Mago',level:5,catalog,choice})).toThrow();
});

test('Fighting Initiate replacement preserves other class style and refuses using same grant twice',()=>{
 const original={...a,...require('./classFeatures').multiclassComposition([{classe:'Ladro',livello:3,sottoclasse:'Furfante'},{classe:'Guerriero',livello:3,sottoclasse:'Maestro di Battaglia'}]),livello:6,talenti:[{nome:'Rudimenti da Guerriero',automazione:'fighting-initiate',stile:'archery'}],privilegi_classe_gioco:{version:1,active:{},marks:{},items:{'fighting-styles':['fighter-1:dueling'],'battle-maneuvers':['trip','disarm','rally']},short:false,long:false}};
 const choice={mode:'scores',first:'int',second:'int',featStyleTo:'defense'};
 const advancement={...base,...require('./classFeatures').multiclassComposition([{classe:'Ladro',livello:4,sottoclasse:'Furfante'},{classe:'Guerriero',livello:3,sottoclasse:'Maestro di Battaglia'}])};
 const patch=abilityAdvancePatch(original,advancement,{name:'Ladro',level:4,catalog,choice});
 expect(fightingStyleSelections({...original,...patch})).toEqual([{grant:'fighter-1',style:'dueling'},{grant:'feat-fighting-initiate',style:'defense'}]);
 expect(patch.privilegi_classe_gioco.items['battle-maneuvers']).toEqual(['trip','disarm','rally']);
 expect(()=>abilityAdvancePatch(original,{...base,livello:7},{name:'Ladro',level:4,catalog,choice:{...choice,featStyleTo:'dueling'}})).toThrow();
 expect(()=>abilityAdvancePatch(original,{...base,livello:7},{name:'Guerriero',level:4,catalog,choice:{...choice,styleFrom:'feat-fighting-initiate',styleTo:'protection'}})).toThrow();
});
