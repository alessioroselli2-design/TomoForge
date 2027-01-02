import {beginGloomCombat,gloomFirstTurn,gloomSpeed,shadowSight,shadowDodge} from "./gloomStalker";
import {classContext} from "./classFeatures";
import {recordClassAttack,attackRemaining,gloomExtraAttack,gloomFlurryAvailable} from "./combatActions";
import {nextRound} from "./characterLivingCards";
import {resolveCheck} from "./checkRules";
const a={classe:"Esploratore",sottoclasse:"Cacciatore delle Tenebre",livello:15,regolamento:"2014",for:12,des:16,cos:14,int:10,sag:16,car:10,classe_armatura:15,punti_ferita:60,pf_attuali:50,equipaggiamento:["Spada Corta"]};
const source={edition:"2014"},catalog={edition:"2014",classes:[{name:"Esploratore",source,progression:[{level:5,label:"Attacco Extra"}]}],weapons:[{name:"Spada Corta",id:"s",source,category:"guerra_mischia",finesse:true,damageDice:"1d6",damageType:"perforante"}]};
const hit={weaponId:"s",mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false};
const atk=(x,input=hit)=>({...x,...recordClassAttack(x,classContext(x),catalog,input)});
test("encounter marker adds speed and an extra actual weapon attack only on first turn, critical doubles d8",()=>{
 const b={...a,...beginGloomCombat(a)};expect(gloomSpeed(b)).toBe(3);expect(attackRemaining(b,classContext(b),catalog)).toBe(3);
 const c=atk(atk(b));expect(gloomExtraAttack(c,classContext(c),catalog)).toBe(true);
 expect(()=>atk(c)).toThrow(/d8/);
 const d=atk(c,{...hit,outcome:"critical",gloomDice:[3,7]});expect(d.turno_gioco.attacks[2].gloomAmbush).toEqual({dice:2,total:10,type:"perforante"});
 expect(attackRemaining(d,classContext(d),catalog)).toBe(0);
 const e={...d,...nextRound(d)};expect(gloomFirstTurn(e)).toBe(false);expect(attackRemaining(e,classContext(e),catalog)).toBe(2);
 expect(()=>beginGloomCombat(d)).toThrow();
});
test("Flurry adds one weapon attack after actual miss in current action; does not consume base attacks",()=>{
 const b=atk(a,{...hit,outcome:"miss"});expect(gloomFlurryAvailable(b,classContext(b),catalog)).toBe(true);
 const c=atk(b,{...hit,gloomFlurry:true});expect(c.turno_gioco.attacks[1].gloomFlurry).toBe(true);
 expect(attackRemaining(c,classContext(c),catalog)).toBe(1);expect(gloomFlurryAvailable(c,classContext(c),catalog)).toBe(false);
 expect(()=>atk(c,{...hit,gloomFlurry:true})).toThrow();
 expect(attackRemaining(atk(c),classContext(c),catalog)).toBe(0);
});
test("Wisdom save proficiency, shadow sight actual range, no advantage on Shadow Dodge incoming attack",()=>{
 expect(resolveCheck(a,{kind:"save",ability:"sag",roll:10}).total).toBe(18);
 expect(shadowSight(a,{baseDarkvision:0,darkness:true,reliesOnDarkvision:true})).toEqual({darkvision:18,invisible:true});
 expect(shadowSight(a,{baseDarkvision:18,darkness:false,reliesOnDarkvision:true})).toEqual({darkvision:27,invisible:false});
 expect(shadowDodge(a,{target:"Goblin",roll:19,second:4,modifier:5}).cacciatore_tenebre_gioco.lastDodge.outcome).toBe("miss");
 expect(()=>shadowDodge(a,{target:"Goblin",roll:19,second:4,modifier:5,externalMode:"advantage"})).toThrow();
});

test("Dodge cancels actual opposing advantage before Shadow Dodge; added disadvantage cannot stack",()=>{
 const {recordDodgeAction}=require("./dodgeRules"),b={...a,...recordDodgeAction(a)},ev={target:"Goblin",roll:19,second:4,modifier:5};
 expect(()=>shadowDodge(b,ev)).toThrow(/vedere/);
 expect(()=>shadowDodge(b,{...ev,attackerVisible:false,externalMode:"advantage"})).toThrow(/vantaggio/);
 const c=shadowDodge(b,{...ev,attackerVisible:true,externalMode:"advantage",second:""});
 expect(c.turno_gioco.reaction).toBe(true);
 expect(c.cacciatore_tenebre_gioco.lastDodge).toMatchObject({natural:19,mode:"normal",dodge:true,outcome:"hit"});
 expect(shadowDodge(b,{...ev,attackerVisible:true}).cacciatore_tenebre_gioco.lastDodge).toMatchObject({natural:4,dodge:true,mode:"disadvantage",outcome:"miss"});
});
