import {giantTraining,giantState,giantReach,giantSize,giantHeldWeapons,giantChangeElement,giantForce} from "./giantBarbarian";
import {classContext,applyClassFeature,classEndActive,multiclassComposition,sustainRage} from "./classFeatures";
import {ownedWeapons} from "./classPlayCatalog";
import {recordClassAttack,attackLedger} from "./combatActions";
import {nextRound,knownSpell,activateSpell} from "./characterLivingCards";
const source={edition:"2014"},a={classe:"Barbaro",sottoclasse:"Via del Gigante",livello:14,regolamento:"2014",for:18,des:13,cos:14,int:10,sag:14,car:10,punti_ferita:100,pf_attuali:80,classe_armatura:15,equipaggiamento:["Ascia"],equipaggiamento_attivo:{main:{card_id:"axe-card",name:"Ascia",type:"weapon"}}};
const cantrip={id:"taum",type:"spell",name:"Taumaturgia",attributes:{livello:0,tempo_lancio:"1 azione",durata:"1 minuto",concentrazione:"No"}};
const c={edition:"2014",classes:[{name:"Barbaro",source,progression:[{level:5,label:"Attacco Extra"}]}],weapons:[{id:"axe",name:"Ascia",source,category:"guerra_mischia",damageDice:"1d8",damageType:"tagliente",properties:""}],baseSpells:[cantrip],baseSpellAccess:[{name:cantrip.name,spellLevel:0,classes:["cleric"]}]};
const merge=(a,p)=>({...a,...p}),round=a=>{const b=merge(a,sustainRage(a));return merge(b,nextRound(b));};
const rage=(a,overrides={})=>merge(a,applyClassFeature(a,"rage",{catalog:c,giantRoom:true,giantSize:"huge",giantWeaponId:"axe",giantElement:"fuoco",...overrides}));
test("Giant actual rage grows and infuses held weapon, thrown ranges, strength rage damage and actual critical dice",()=>{
 let b=rage(a);expect(giantReach(b)).toBe(3);expect(giantSize(b)).toBe("huge");
 expect(ownedWeapons(b,c,classContext(b))[0]).toMatchObject({damageType:"fuoco",thrown:true,giantRangeNormal:6,giantRangeLong:18});
 b=round(b);const input={weaponId:"axe",mode:"ranged",ability:"for",rangeBand:"long",giantThrowDistance:15,roll:"disadvantage",outcome:"critical",target:"other",nearbyEnemy:false,giantRolls:[1,2,3,4],damageRolls:[4,5]};
 expect(()=>recordClassAttack(b,classContext(b),c,{...input,giantThrowDistance:19})).toThrow();
 b=merge(b,recordClassAttack(b,classContext(b),c,input));expect(attackLedger(b)[0]).toMatchObject({rageBonus:3,giantCleave:{dice:4,total:10,type:"fuoco"},weaponDamageType:"fuoco",damageTotalModifier:7,weaponReach:4.5});
 b=merge(b,giantChangeElement(b,{element:"freddo"},c));expect(b.turno_gioco.bonus).toBe(true);expect(giantState(b).infusion.element).toBe("freddo");
 b=round(b);b=merge(b,classEndActive(b,"rage"));expect(giantReach(b)).toBe(0);expect(giantState(b).infusion).toBeNull();
});
test("Giant size limited by class level and available space; only actually held weapon",()=>{
 const b=rage({...a,livello:6},{giantRoom:false,giantSize:"large"});expect(giantReach(b)).toBe(1.5);expect(giantSize(b)).toBeNull();
 expect(()=>rage({...a,livello:6},{giantSize:"huge"})).toThrow();
 expect(()=>rage({...a,equipaggiamento_attivo:{}})).toThrow();
 const m={...a,...multiclassComposition([{classe:"Barbaro",livello:6,sottoclasse:"Via del Gigante"},{classe:"Guerriero",livello:8}])};
 expect(giantReach(rage(m,{giantSize:"large"}))).toBe(1.5);
});
test("Mighty Impel actual nonwilling strength save and fall, ally can move willingly",()=>{
 let b=round(rage(a));const v={target:"Orco",targetSize:"large",distance:4.5,destination:"Ponte",destinationDistance:9,visible:true,free:true,willing:false,d1:1,modifier:2,supported:false,fallDistance:6,fallRolls:[3,4]};
 b=merge(b,giantForce(b,v));expect(b.turno_gioco.bonus).toBe(true);expect(giantState(b).last).toMatchObject({moved:true,save:{dc:17,success:false},fall:{damage:7,prone:true}});
 b=round(b);b=merge(b,giantForce(b,{...v,d1:20}));expect(giantState(b).last.moved).toBe(false);
 expect(()=>giantForce(round(b),{...v,targetSize:"huge"})).toThrow();
});
test("Giant power learns verified cantrip without ordinary spellcasting or slot",()=>{
 const b=merge(a,giantTraining(a,{language:"Gigante",cantrip:"Taumaturgia"}));
 expect(knownSpell(b,cantrip,{catalog:c})).toBe(true);expect(activateSpell(b,cantrip,{catalog:c,id:"taum-cast"}).turno_gioco.action).toBe(true);
});
