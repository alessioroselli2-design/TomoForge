import {drunkenTechnique,drunkenSpeed,drunkenLuckAvailable,redirectAttack,drunkenFrenzyPlan} from "./drunkenMonk";
import {classContext,applyClassFeature,classFeatures,featurePool} from "./classFeatures";
import {recordClassAttack,bonusAttackOptions,attackLedger} from "./combatActions";
import {resolveCheck} from "./checkRules";
import {knownToolKeys,trainingGroups} from "./proficiencyRules";
import {standUpCost} from "./movementRules";
import {nextRound,activateSpell,spellCastBlock} from "./characterLivingCards";
const a={classe:"Monaco",sottoclasse:"Via del Maestro Ubriaco",livello:17,regolamento:"2014",for:12,des:18,cos:14,int:12,sag:16,car:10,classe_armatura:17,punti_ferita:60,pf_attuali:50,velocita:"9 m"};
const source={edition:"2014"},catalog={edition:"2014",classes:[{name:"Monaco",source,progression:[{level:1,label:"Arti Marziali"},{level:5,label:"Attacco Extra"}]}],weapons:[]};
const hit={weaponId:"unarmed",mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false};
const atk=(x,input={})=>({...x,...recordClassAttack(x,classContext(x),catalog,{...hit,...input})});
const ki=x=>featurePool(x,classFeatures(x).find(f=>f.id==="ki")).available;
test("Bonus proficiencies are actual skill/tool training, Tipsy Sway stand 1.5m",()=>{
 expect(knownToolKeys(a)).toContain("scorte da mescitore");expect(trainingGroups(a).find(r=>r.label==="Abilità").values).toContain("Intrattenere");
 expect(resolveCheck(a,{kind:"skill",skill:"Intrattenere",roll:10}).total).toBe(16);
 expect(standUpCost(a,9)).toBe(1.5);expect(standUpCost({...a,livello:3},9)).toBe(4.5);
});
test("Drunken Technique automatically gives Disengage and 3m only after actual Flurry, both entry paths",()=>{
 const b=atk(a),p=applyClassFeature(b,"ki",{choice:"Raffica di Colpi",catalog}),c={...b,...p};
 expect(drunkenTechnique(c)).toBe(true);expect(drunkenSpeed(c)).toBe(3);expect(ki(c)).toBe(16);
 expect(drunkenTechnique({...c,...nextRound(c)})).toBe(false);
 const d=atk(b,{channel:"bonus",bonusFeature:"flurry"});expect(drunkenTechnique(d)).toBe(true);expect(ki(d)).toBe(16);
});
test("Redirect uses real missed melee attack, visible different nearby creature, reaction and 1 Ki",()=>{
 const opts={attacker:"A",target:"B",distance:1.5,meleeMiss:true,visible:true};
 expect(()=>redirectAttack(a,{...opts,target:"A"})).toThrow();expect(()=>redirectAttack(a,{...opts,distance:2})).toThrow();expect(()=>redirectAttack(a,{...opts,visible:false})).toThrow();
 const p=redirectAttack(a,opts);expect(p.turno_gioco.reaction).toBe(true);expect(ki({...a,...p})).toBe(16);expect(p.maestro_ubriaco_gioco.lastRedirect.hit).toBe(true);
});
test("Drunkard's Luck removes effective disadvantage before real check, save or attack, costs exactly 2 Ki",()=>{
 expect(drunkenLuckAvailable(a)).toBe(true);
 const check=resolveCheck(a,{kind:"skill",skill:"Atletica",roll:13,externalMode:"disadvantage",drunkLuck:true});
 expect(check.rollRule.mode).toBe("normal");expect(check.total).toBe(14);expect(ki({...a,...check.patch})).toBe(15);
 const save=resolveCheck(a,{kind:"save",ability:"sag",roll:10,externalMode:"disadvantage",drunkLuck:true});expect(save.rollRule.mode).toBe("normal");
 expect(()=>resolveCheck(a,{kind:"skill",skill:"Atletica",roll:13,drunkLuck:true})).toThrow();
 const b=atk(a,{roll:"disadvantage",drunkLuck:true});expect(attackLedger(b)[0]).toMatchObject({roll:"normal",drunkLuck:true});expect(ki(b)).toBe(15);
 expect(()=>atk(a,{roll:"normal",drunkLuck:true})).toThrow();
});
test("Intoxicated Frenzy commits one Ki/bonus action, up to 5 distinct Flurry targets",()=>{
 const b=atk(a);expect(drunkenFrenzyPlan(b,5)).toBe(5);expect(()=>drunkenFrenzyPlan({...b,livello:16},5)).toThrow();
 let c={...b,...applyClassFeature(b,"ki",{choice:"Raffica di Colpi",drunkenFrenzy:5,catalog})};
 expect(c.turno_gioco.bonusAttack).toMatchObject({remaining:5,drunkenFrenzy:true});expect(ki(c)).toBe(16);
 const opts={channel:"bonus",bonusFeature:"flurry"};
 c=atk(c,{...opts,drunkenTarget:"A"});expect(c.turno_gioco.bonusAttack.remaining).toBe(4);
 expect(()=>atk(c,{...opts,drunkenTarget:"a"})).toThrow(/distinta/);
 for(const name of ["B","C","D","E"])c=atk(c,{...opts,drunkenTarget:name});
 expect(c.turno_gioco.bonusAttack).toBeUndefined();expect(attackLedger(c).filter(r=>r.bonusFeature==="flurry")).toHaveLength(5);expect(ki(c)).toBe(16);
 expect(bonusAttackOptions(c,classContext(c),catalog)).toEqual([]);
});

test("Drunken Luck applies to a verified spell attack when actual disadvantage is recorded",()=>{
 const spell={id:"fire",name:"Dardo di Fuoco",type:"spell",attributes:{livello:0,tempo_lancio:"1 azione",durata:"Istantanea",concentrazione:"No",attacco_incantesimo:"ranged"}};
 const multi={...a,livello:18,int:14,livelli_classi:[{classe:"Monaco",sottoclasse:"Via del Maestro Ubriaco",livello:17},{classe:"Mago",livello:1}],incantesimi:[spell.name]};
 const cat={...catalog,classes:[...catalog.classes,{name:"Mago",source,progression:[]}],baseSpells:[spell],baseSpellAccess:[{name:spell.name,spellLevel:0,classes:["wizard"]}]};
 expect(spellCastBlock(multi,spell,{catalog:cat,drunkSpellLuck:true})).toMatch(/svantaggio/);
 const p=activateSpell(multi,spell,{catalog:cat,id:"fire-cast",drunkSpellLuck:true,drunkSpellDisadvantage:true});
 expect(ki({...multi,...p})).toBe(15);expect(p.turno_gioco.action).toBe(true);
});
