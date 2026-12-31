import {grantBardInspiration,useBardInspiration,inspirationState,inspirationInfo,elapseBardInspiration,valorMagicPending} from "./bardInspiration";
import {classContext,applyClassFeature} from "./classFeatures";
import {nextRound,activateSpell,spellCastBlock} from "./characterLivingCards";
import {restGame} from "./characterPlay";
import {bonusAttackOptions,recordClassAttack} from "./combatActions";
import {weaponProficient} from "./combatFeats";
const a={classe:"Bardo",sottoclasse:"Collegio del Valore",livello:14,regolamento:"2014",for:12,des:16,cos:14,int:14,sag:12,car:18,classe_armatura:15,punti_ferita:60,pf_attuali:50,equipaggiamento:["Spada Corta"],incantesimi:["Luce"]};
const source={edition:"2014"},w={name:"Spada Lunga",id:"s",source,category:"guerra_mischia",damageDice:"1d8",damageType:"tagliente"};
const spell={id:"light",name:"Luce",type:"spell",attributes:{livello:0,tempo_lancio:"1 azione",durata:"1 ora",concentrazione:"No"}};
const catalog={edition:"2014",classes:[{name:"Bardo",source,progression:[]},{name:"Mago",source,progression:[]}],subclasses:[{name:"Collegio del Valore",parent:"Bardo",source,progression:[{level:6,label:"Attacco Extra"}]}],weapons:[{...w,name:"Spada Corta"}],baseSpells:[spell],baseSpellAccess:[{name:"Luce",spellLevel:0,classes:["bard","wizard"]}]};
const grant={target:"A",distance:18,hears:true,otherCreature:true,noExistingDie:true};
const granted=()=>({...a,...grantBardInspiration(a,grant)});
test("Bard grants actual recipient pool, bonus action and ten-minute duration without double grant",()=>{
 const b=granted();expect(inspirationInfo(b).pool.available).toBe(3);expect(inspirationState(b).grants).toEqual([{target:"A",die:10,rounds:100,combat:true}]);expect(b.turno_gioco.bonus).toBe(true);
 expect(()=>applyClassFeature(a,"inspiration")).toThrow();
 expect(()=>grantBardInspiration(a,{...grant,distance:19})).toThrow();
 expect(()=>grantBardInspiration(a,{...grant,noExistingDie:false})).toThrow();
 const c={...b,...nextRound(b)};expect(inspirationState(c).grants[0].rounds).toBe(99);expect(()=>grantBardInspiration(c,grant)).toThrow();
 expect(elapseBardInspiration(c,99).ispirazione_bardica_gioco.grants).toEqual([]);
 expect(inspirationState({...b,...restGame(b,"breve")}).grants).toEqual([]);
});
test("Actual recipient uses die once, normal Bardic check, save or attack; natural 1/20 respected",()=>{
 const b=granted(),check=useBardInspiration(b,{target:"A",kind:"check",roll:6,baseTotal:10,dc:15,beforeOutcome:true});
 expect(check.ispirazione_bardica_gioco.last).toMatchObject({total:16,success:true});
 expect(()=>useBardInspiration({...b,...check},{target:"A",kind:"check",roll:6,baseTotal:10,beforeOutcome:true})).toThrow();
 expect(useBardInspiration(b,{target:"A",kind:"attack",roll:10,baseTotal:8,dc:15,beforeOutcome:true,naturalRoll:1}).ispirazione_bardica_gioco.last.success).toBe(false);
 expect(()=>useBardInspiration(b,{target:"A",kind:"save",roll:6,baseTotal:10})).toThrow();
});
test("Combat Inspiration adds to real weapon damage or ally reaction CA, no bard reaction consumed",()=>{
 const b=granted(),d=useBardInspiration(b,{target:"A",kind:"damage",roll:4,baseTotal:9,weaponDamage:true});
 expect(d.ispirazione_bardica_gioco.last.total).toBe(13);
 const defense=useBardInspiration(b,{target:"A",kind:"ac",roll:4,baseTotal:15,dc:18,naturalRoll:13,beforeOutcome:true,allyReaction:true});
 expect(defense.ispirazione_bardica_gioco.last).toMatchObject({total:19,success:true});expect(defense.turno_gioco).toBeUndefined();
 expect(()=>useBardInspiration(b,{target:"A",kind:"ac",roll:4,baseTotal:15,dc:18,naturalRoll:13,beforeOutcome:true})).toThrow();
 const lore={...a,sottoclasse:"Collegio della Sapienza"},c={...lore,...grantBardInspiration(lore,grant)};
 expect(()=>useBardInspiration(c,{target:"A",kind:"damage",roll:4,baseTotal:9,weaponDamage:true})).toThrow();
});
test("Valor Battle Magic is a real action cast of known verified Bard spell and one weapon bonus attack",()=>{
 expect(weaponProficient(a,w)).toBe(true);
 const b={...a,...activateSpell(a,spell,{id:"light-cast",catalog})};
 expect(b.turno_gioco.action).toBe(true);expect(valorMagicPending(b)).toEqual({name:"Luce"});
 expect(bonusAttackOptions(b,classContext(b),catalog).some(r=>r.key==="battle-magic")).toBe(true);
 const c={...b,...recordClassAttack(b,classContext(b),catalog,{weaponId:"s",mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false,channel:"bonus",bonusFeature:"battle-magic"})};
 expect(c.turno_gioco.bonus).toBe(true);expect(valorMagicPending(c)).toBeNull();
 expect(()=>recordClassAttack(b,classContext(b),catalog,{weaponId:"unarmed",mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false,channel:"bonus",bonusFeature:"battle-magic"})).toThrow();
});
test("Multiclass ambiguous known spell requires actual caster selection, wizard cast does not qualify",()=>{
 const b={...a,livello:15,livelli_classi:[{classe:"Bardo",sottoclasse:"Collegio del Valore",livello:14},{classe:"Mago",livello:1}]};
 expect(spellCastBlock(b,spell,{catalog})).toMatch(/classe effettiva/);
 expect(activateSpell(b,spell,{id:"wiz",catalog,valorCaster:"wizard"}).turno_gioco.valorMagic).toBeUndefined();
 expect(activateSpell(b,spell,{id:"bard",catalog,valorCaster:"bard"}).turno_gioco.valorMagic).toEqual({name:"Luce"});
});
