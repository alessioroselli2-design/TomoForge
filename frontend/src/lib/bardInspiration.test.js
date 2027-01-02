import {magicInspirationToggle,magicInspirationOptions,grantBardInspiration,useBardInspiration,inspirationState,inspirationInfo,elapseBardInspiration,valorMagicPending} from "./bardInspiration";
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
const magicSpell=(id,name,level,attributes={})=>({id,name,attributes:{livello:level,tempo_lancio:"1 azione",durata:"Istantanea",...attributes}});
const fire=magicSpell("fire","Palla di Fuoco",3,{infligge_danno:true,danno_dadi_verificati:{mode:"save"}}),heal=magicSpell("heal","Cura Ferite",1),periodic=magicSpell("moon","Bagliore Lunare",2,{infligge_danno:true,durata:"1 minuto",danno_periodico_verificato:{count:2}});
const magicCatalog={...catalog,baseSpells:[spell,fire,heal,periodic]};
test("optional Magic Inspiration uses exactly one received die on a reviewed direct spell's real target, not a bard action",()=>{
 const opt={...a,...magicInspirationToggle(a,true)},b={...opt,...grantBardInspiration(opt,grant)};
 expect(inspirationState(b).grants[0]).toMatchObject({magic:true,combat:true});
 expect(magicInspirationOptions(magicCatalog,"spell-damage").map(r=>r.id)).toEqual(["fire"]);
 expect(magicInspirationOptions(magicCatalog,"spell-heal").map(r=>r.id)).toEqual(["heal"]);
 const use={target:"A",kind:"spell-damage",roll:6,baseTotal:22,spellTarget:"Orco",spellId:"fire",catalog:magicCatalog};
 const result=useBardInspiration(b,use);
 expect(result.ispirazione_bardica_gioco.last).toMatchObject({spell:"Palla di Fuoco",spellTarget:"Orco",total:28,kind:"spell-damage"});
 expect(Object.keys(result)).toEqual(["ispirazione_bardica_gioco"]);expect(inspirationState({...b,...result}).grants).toEqual([]);
 expect(inspirationInfo({...b,...result}).pool.available).toBe(3);
 expect(()=>useBardInspiration({...b,...result},use)).toThrow();
 expect(()=>useBardInspiration(granted(),use)).toThrow();
 for(const wrong of [{spellId:"moon"},{spellId:"heal"},{spellId:"light"},{spellTarget:""},{baseTotal:0},{roll:11},{catalog:{...magicCatalog,edition:"2024"}}])expect(()=>useBardInspiration(b,{...use,...wrong})).toThrow();
 const h=useBardInspiration(b,{...use,kind:"spell-heal",spellId:"heal",spellTarget:"Alleato",baseTotal:8});
 expect(h.ispirazione_bardica_gioco.last).toMatchObject({spell:"Cura Ferite",total:14,spellTarget:"Alleato"});
 expect(()=>magicInspirationToggle({...a,livello:1},true)).toThrow();
 const multiclass={...a,livello:5,livelli_classi:[{classe:"Bardo",livello:1},{classe:"Mago",livello:4}]};
 expect(()=>magicInspirationToggle(multiclass,true)).toThrow();
 // A toggle never fabricates a magic die retroactively.
 const oldGrant={...granted(),...magicInspirationToggle(a,true)};expect(()=>useBardInspiration(oldGrant,use)).toThrow();
});
test("conflicting duplicate reviewed spell mechanics do not grant eligibility",()=>{
 const conflicting={...magicCatalog,subclassSpells:[{...fire,attributes:{...fire.attributes,infligge_danno:false}}]};
 expect(magicInspirationOptions(conflicting,"spell-damage")).toEqual([]);
});

test("Bardic die and Font of Inspiration use class level, including minimum one use and correct rest",()=>{
 for(const [level,die,recovery] of [[1,6,"lungo"],[4,6,"lungo"],[5,8,"breve"],[9,8,"breve"],[10,10,"breve"],[14,10,"breve"],[15,12,"breve"]]){
  const sub=level>=3?"Collegio del Valore":"",b={...a,sottoclasse:sub,livello:20,car:16,livelli_classi:[{classe:"Bardo",livello:level,sottoclasse:sub},{classe:"Guerriero",livello:20-level,sottoclasse:20-level>=3?"Campione":""}]};
  const info=inspirationInfo(b);expect(info.die).toBe(die);expect(info.pool.total).toBe(3);expect(info.feature.recovery).toBe(recovery);
  const c={...b,...grantBardInspiration(b,grant)};expect(inspirationInfo(c).pool.available).toBe(2);
  expect(inspirationInfo({...c,...restGame(c,"breve")}).pool.available).toBe(recovery==="breve"?3:2);
  expect(inspirationInfo({...c,...restGame(c,"lungo")}).pool.available).toBe(3);
 }
 expect(inspirationInfo({...a,livello:1,sottoclasse:"",car:8}).pool.total).toBe(1);
});
