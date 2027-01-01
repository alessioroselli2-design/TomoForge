import {steadyAimToggle,activateSteadyAim,steadyAimPending,steadyAimLocked,recordSteadyAimTableAttack} from "./steadyAim";
import {recordClassAttack,attackLedger} from "./combatActions";
import {classContext,multiclassComposition} from "./classFeatures";
import {activateSpell,nextRound,spellAttackAugmentPlan,spellAttackAugment,spellCastBlock} from "./characterLivingCards";
import {jumpPlan,standUpCost,terrainMovementCost} from "./movementRules";
import {eldritchBeamPlan,resolveEldritchBeams} from "./eldritchBeams";
import {wildAttackRollMode} from "./wildAttackRules";
const source={edition:"2014"},w={id:"r",name:"Stocco",source,category:"guerra_mischia",finesse:true,properties:"Accurata"};
const attrs={classe:"Ladro",sottoclasse:"Assassino",livello:3,regolamento:"2014",for:12,des:16,cos:14,int:16,car:16,sag:12,punti_ferita:25,pf_attuali:25,velocita:"9 m",equipaggiamento:["Stocco"]};
const catalog={edition:"2014",classes:[{name:"Ladro",source,progression:[{level:1,label:"Attacco Furtivo"}]}],weapons:[w]};
const ready=a=>({...a,...steadyAimToggle(a,true)}),aim=a=>({...ready(a),...activateSteadyAim(ready(a),0)});
const hit={weaponId:"r",mode:"melee",roll:"normal",outcome:"hit",target:"other",targetCreature:true,nearbyEnemy:false};
test("Mira Ferma consumes one bonus action, blocks movement even after the roll, and ends with the turn",()=>{
 expect(()=>steadyAimToggle({...attrs,livello:2},true)).toThrow();
 expect(()=>activateSteadyAim(attrs,0)).toThrow();
 expect(()=>activateSteadyAim(ready(attrs),1)).toThrow();
 expect(()=>activateSteadyAim(ready(attrs),"")).toThrow();
 let a=aim(attrs);expect(a.turno_gioco).toMatchObject({bonus:true,action:false,steadyAim:{pending:true}});
 expect(jumpPlan(a,{kind:"long",runUp:3,remaining:9}).maximum).toBe(0);
 expect(standUpCost(a,9)).toBeNull();expect(()=>terrainMovementCost(a,{terrain:"normal",distance:1.5})).toThrow(/velocità 0/);
 expect(()=>steadyAimToggle(a,false)).toThrow();
 a={...a,...recordClassAttack(a,classContext(a),catalog,hit)};
 expect(attackLedger(a)[0].roll).toBe("advantage");expect(steadyAimPending(a)).toBe(false);expect(steadyAimLocked(a)).toBe(true);
 a={...a,...nextRound(a)};expect(steadyAimLocked(a)).toBe(false);expect(steadyAimPending(a)).toBe(false);
});
test("outside reaction does not spend the aim; next missed attack still spends it with canceled advantage",()=>{
 let a=aim(attrs);a={...a,...recordClassAttack(a,classContext(a),catalog,{...hit,channel:"reaction",reactionOutside:true,reactionTrigger:"leave",hostileTarget:true})};
 expect(steadyAimPending(a)).toBe(true);expect(attackLedger(a)[0].roll).toBe("normal");
 a={...a,...recordClassAttack(a,classContext(a),catalog,{...hit,roll:"disadvantage",outcome:"miss"})};
 expect(attackLedger(a)[1].roll).toBe("normal");expect(steadyAimPending(a)).toBe(false);
});
const fire={id:"f",type:"spell",name:"Dardo di Fuoco",attributes:{livello:0,tempo_lancio:"1 azione",durata:"Istantanea",gittata:"36 m",attacco_incantesimo:"ranged",tipi_danno:["fuoco"],danno_dadi_verificati:{count:1,sides:10,up:0,fixed:0,mode:"attack"}}};
const spells={...catalog,baseSpells:[fire],baseSpellAccess:[{name:fire.name,spellLevel:0,classes:["wizard"],coreIndexed:true}]};
test("verified single spell attack requires real d20 pair and consumes aim, not on a saving throw",()=>{
 const a=aim({...attrs,...multiclassComposition([{classe:"Ladro",livello:3,sottoclasse:"Assassino"},{classe:"Mago",livello:2,sottoclasse:"Scuola di Invocazione"}]),incantesimi:[{nome:fire.name,classe_incantatrice:"wizard",livello_incantesimo:0,card_id:fire.id}]});
 const options={id:"cast",catalog:spells,spellAugment:{caster:"wizard",target:"Orco",natural:2,second:15,ac:16,mode:"normal"},damageRolls:{0:4,1:5}};
 expect(spellAttackAugmentPlan(a,fire,0,options).steady).toBe(true);
 expect(spellCastBlock(a,fire,{catalog:spells})).toMatch(/Mira Ferma/);
 expect(spellAttackAugment(a,fire,0,options).event).toMatchObject({natural:15,outcome:"hit"});
 expect(()=>spellAttackAugment(a,fire,0,{...options,spellAugment:{...options.spellAugment,second:""}})).toThrow(/d20/);
 const p=activateSpell(a,fire,options);expect(p.turno_gioco.lastSpellAugment.natural).toBe(15);expect(p.turno_gioco.steadyAim.pending).toBe(false);
 const save={...fire,id:"s",name:"Fiamma Sacra",attributes:{...fire.attributes,attacco_incantesimo:"",danno_dadi_verificati:{count:1,sides:8,up:0,fixed:0,mode:"save",saveSuccess:"none"}}};
 const b={...a,incantesimi:[{nome:save.name,classe_incantatrice:"wizard",livello_incantesimo:0,card_id:save.id}]},sc={...spells,baseSpells:[save],baseSpellAccess:[{name:save.name,spellLevel:0,classes:["wizard"],coreIndexed:true}]};
 const q=activateSpell(b,save,{id:"s",catalog:sc,damageOutcome:"failure",damageRolls:{0:3,1:4}});
 expect(q.turno_gioco.steadyAim.pending).toBe(true);
});
test("only first Eldritch Blast beam benefits; next beam resolves with normal roll",()=>{
 const card={...fire,id:"beam",name:"Deflagrazione Occulta",attributes:{...fire.attributes,tipi_danno:["forza"],danno_dadi_verificati:{count:1,sides:10,up:0,fixed:0,mode:"attack",per:"beam"}}};
 const c={...catalog,baseSpells:[card],baseSpellAccess:[{name:card.name,spellLevel:0,classes:["warlock"]}]};
 const a=aim({...attrs,...multiclassComposition([{classe:"Ladro",livello:3,sottoclasse:"Assassino"},{classe:"Warlock",livello:2,sottoclasse:"L'Immondo"}]),incantesimi:[{nome:card.name,classe_incantatrice:"warlock",livello_incantesimo:0,card_id:card.id}]});
 const row={name:"Orco",distance:9,first:2,second:15,ac:15,mode:"normal",extra:0,rolls:[5],hexRolls:[]};
 const o={id:"beam-cast",catalog:c,eldritchBeams:[row,{...row,second:"",rolls:[]}]};
 expect(eldritchBeamPlan(a,card,o)).toMatchObject({steady:true,count:2});expect(resolveEldritchBeams(a,card,o).results.map(r=>r.outcome)).toEqual(["hit","miss"]);
 expect(activateSpell(a,card,o).turno_gioco.steadyAim.pending).toBe(false);
});
test("unsupported table attack can be recorded with dice; wild attack mode also uses the advantage",()=>{
 const a=aim(attrs);
 expect(wildAttackRollMode(a,{mode:"melee"},{rollMode:"normal"}).mode).toBe("advantage");
 expect(wildAttackRollMode(a,{mode:"melee"},{rollMode:"disadvantage"}).mode).toBe("normal");
 expect(()=>recordSteadyAimTableAttack(a,{first:2,circumstances:"normal"})).toThrow();
 expect(recordSteadyAimTableAttack(a,{first:2,second:14,circumstances:"normal"}).turno_gioco.steadyAim).toEqual({pending:false,tableRoll:14});
});

test("a named stunned target gives automatic advantage to a verified spell attack; no effect on a different creature or object",()=>{
 const a={...attrs,...multiclassComposition([{classe:"Monaco",livello:5,sottoclasse:""},{classe:"Mago",livello:2,sottoclasse:"Scuola di Invocazione"}]),incantesimi:[{nome:fire.name,classe_incantatrice:"wizard",livello_incantesimo:0,card_id:fire.id}],turno_gioco:{...require("./turnActions").turnState({}),monkStuns:[{target:"Orco",expiresRound:2}]}};
 const opts={id:"spell-stun",catalog:spells,spellAugment:{caster:"wizard",target:"Orco",natural:2,second:15,ac:16,mode:"normal",targetCreature:true},damageRolls:{0:4,1:5}};
 expect(spellAttackAugmentPlan(a,fire,0,opts).stunned).toBe(true);
 expect(spellAttackAugment(a,fire,0,opts).event).toMatchObject({natural:15,outcome:"hit",monkStunnedTarget:"Orco",roll:"advantage"});
 expect(()=>spellAttackAugment(a,fire,0,{...opts,spellAugment:{...opts.spellAugment,second:""}})).toThrow(/d20/);
 expect(spellAttackAugment(a,fire,0,{...opts,spellAugment:{...opts.spellAugment,mode:"disadvantage",second:""}}).event).toMatchObject({natural:2,roll:"normal",outcome:"miss"});
 expect(spellAttackAugment(a,fire,0,{...opts,spellAugment:{...opts.spellAugment,target:"Goblin",second:""}}).event.natural).toBe(2);
 expect(spellAttackAugment(a,fire,0,{...opts,spellAugment:{...opts.spellAugment,targetCreature:false,second:""}}).event.natural).toBe(2);
 const p=activateSpell(a,fire,opts);expect(p.turno_gioco.lastSpellAugment.monkStunnedTarget).toBe("Orco");
});
test("stunning strike enables individual Eldritch Blast rays even without an invocation; only the named target has advantage",()=>{
 const card={...fire,id:"beam",name:"Deflagrazione Occulta",attributes:{...fire.attributes,tipi_danno:["forza"],danno_dadi_verificati:{count:1,sides:10,up:0,fixed:0,mode:"attack",per:"beam"}}};
 const c={...catalog,baseSpells:[card],baseSpellAccess:[{name:card.name,spellLevel:0,classes:["warlock"]}]};
 const a={...attrs,...multiclassComposition([{classe:"Monaco",livello:5,sottoclasse:""},{classe:"Warlock",livello:2,sottoclasse:"L'Immondo"}]),incantesimi:[{nome:card.name,classe_incantatrice:"warlock",livello_incantesimo:0,card_id:card.id}],turno_gioco:{...require("./turnActions").turnState({}),monkStuns:[{target:"Orco",expiresRound:2}]}};
 const row={name:"Orco",distance:9,first:2,second:15,ac:15,mode:"normal",extra:0,rolls:[5],hexRolls:[]};
 const o={id:"beam-stun",catalog:c,eldritchBeams:[row,{...row,name:"Goblin",second:"",rolls:[]}]};
 expect(eldritchBeamPlan(a,card,o)).toMatchObject({stunned:true,count:2});
 expect(resolveEldritchBeams(a,card,o).results).toMatchObject([{natural:15,outcome:"hit",roll:"advantage",monkStunnedTarget:"Orco"},{natural:2,outcome:"miss"}]);
 expect(()=>resolveEldritchBeams(a,card,{...o,eldritchBeams:[{...row,second:""},o.eldritchBeams[1]]})).toThrow(/d20/);
 const p=activateSpell(a,card,o);expect(p.turno_gioco.lastEldritchBeams[0].monkStunnedTarget).toBe("Orco");
});
