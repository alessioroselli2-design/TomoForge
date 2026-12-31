import {specterState,specterSummon,specterDamage,specterAttack,nextSpecterTurn} from "./accursedSpecter";
import {startHexCurse,activeHexCurse,hexCurseBonus,hexCurseDeath,chooseHexWeapon,hexWeaponCharisma} from "./hexblade";
import {classFeatures,featurePool,classRoundPatch,classIncapacityPatch,classContext} from "./classFeatures";
import {recordClassAttack} from "./combatActions";
import {weaponAttackProfile,attackAbilityChoices} from "./weaponAttackRules";
import {resolveDamageEvent} from "./advancedClassRules";
import {resolveSpellDamage} from "./spellDamageRules";
import {restGame} from "./characterPlay";
const a={classe:"Warlock",sottoclasse:"Lama del Sortilegio",livello:14,regolamento:"2014",for:8,des:12,cos:14,int:10,sag:10,car:18,classe_armatura:14,punti_ferita:60,pf_attuali:30,equipaggiamento:["Stocco","Spadone"]};
const source={edition:"2014"},w={id:"s",name:"Stocco",category:"guerra_mischia",finesse:true,source,damageDice:"1d8",damageType:"perforante"};
const catalog={edition:"2014",classes:[{name:"Warlock",source,progression:[]}],weapons:[w,{id:"x",name:"Spadone",category:"guerra_mischia",twoHanded:true,source}]};
const cursed=(x=a)=>({...x,...startHexCurse(x,{name:"Bersaglio A",distance:9,visible:true})});
test("Hex Warrior chooses actual one-handed proficient weapon, Charisma not Strength or Dex, resets only after long rest",()=>{
 const b={...a,...chooseHexWeapon(a,"s",catalog)};expect(attackAbilityChoices(b,w,"melee",catalog)).toContain("car");
 expect(weaponAttackProfile(b,w,{mode:"melee",ability:"car"},catalog).attackModifier).toBe(9);
 expect(()=>chooseHexWeapon(a,"x",catalog)).toThrow();
 expect(()=>chooseHexWeapon(b,"s",catalog)).toThrow();
 expect(hexWeaponCharisma({...b,...restGame(b,"breve")},w)).toBe(true);
 expect(hexWeaponCharisma({...b,...restGame(b,"lungo")},w)).toBe(false);
});
test("curse uses actual target, PB, expanded critical and damage rolls; duration and rest respected",()=>{
 const b=cursed({...a,...chooseHexWeapon(a,"s",catalog)});
 expect(hexCurseBonus(b,"Bersaglio A")).toBe(5);expect(hexCurseBonus(b,"altro")).toBe(0);
 const hit={weaponId:"s",mode:"melee",ability:"car",roll:"normal",outcome:"hit",naturalRoll:19,target:"other",nearbyEnemy:false,hexTarget:"Bersaglio A"};
 const r=recordClassAttack(b,classContext(b),catalog,hit);
 expect(r.turno_gioco.attacks[0]).toMatchObject({outcome:"critical",damageTotalModifier:9,hexTarget:"Bersaglio A"});
 expect(()=>recordClassAttack(b,classContext(b),catalog,{...hit,hexTarget:"altro"})).toThrow();
 let t=b;for(let i=0;i<10;i++)t={...t,...classRoundPatch(t)};expect(activeHexCurse(t)).toBeNull();
 expect(activeHexCurse({...b,...classIncapacityPatch(b,"stordito")})).toBeNull();
 const rested={...b,...restGame(b,"breve")};expect(featurePool(rested,classFeatures(rested).find(f=>f.id==="hexblade-curse")).available).toBe(1);
});
test("death heals actual HP, transfer preserves duration and prevents heal; Armor uses actual cursed attacker and reaction",()=>{
 const b=cursed();
 expect(hexCurseDeath(b,{target:"Bersaglio A"}).pf_attuali).toBe("48");
 const t={...b,...hexCurseDeath(b,{target:"Bersaglio A",transferName:"Bersaglio B",distance:5,visible:true})};
 expect(activeHexCurse(t)).toMatchObject({target:"Bersaglio B",rounds:10});expect(t.pf_attuali).toBe(30);
 expect(()=>hexCurseDeath({...b,livello:10},{target:"Bersaglio A",transferName:"B",distance:5,visible:true})).toThrow();
 const hit=resolveDamageEvent(b,{amount:15,kind:"melee-hit",reaction:"hex-armor",hexAttacker:"Bersaglio A",hexArmorRoll:4});
 expect(hit.damage).toBe(0);expect(hit.patch.turno_gioco.reaction).toBe(true);expect(hit.patch.pf_attuali).toBeUndefined();
 expect(resolveDamageEvent(b,{amount:15,kind:"melee-hit",reaction:"hex-armor",hexAttacker:"Bersaglio A",hexArmorRoll:3}).damage).toBe(15);
});
test("verified spell damage against cursed target adds proficiency once and actual natural 19 doubles dice",()=>{
 const b=cursed(),card={name:"Deflagrazione Occulta",attributes:{livello:0,tipi_danno:["forza"],danno_dadi_verificati:{count:1,sides:10,up:0,fixed:0,mode:"attack",per:"beam"}}};
 const r=resolveSpellDamage(b,card,0,{damageOutcome:"hit",hexTarget:"Bersaglio A",hexNatural:19,damageRolls:{0:3,1:4}});
 expect(r).toMatchObject({total:12,hexBonus:5,outcome:"critical",count:2});
 expect(resolveSpellDamage(b,card,0,{damageOutcome:"hit",damageRolls:{0:3}}).total).toBe(3);
});

test("Accursed Specter uses separate actual initiative, temporary HP, defenses and turn; long rest releases it",()=>{
 const b={...a,...specterSummon(a,{name:"Bandito",killedHumanoid:true,initiative:12})};
 expect(specterState(b).active).toMatchObject({hp:22,temp:7,initiative:14,attackBonus:8,turn:1});
 expect(specterDamage(b,{amount:10,type:"fuoco"}).spettro_maledetto_gioco.active).toMatchObject({hp:22,temp:2});
 expect(specterDamage(b,{amount:10,type:"necrotico"}).spettro_maledetto_gioco.active.temp).toBe(7);
 const attack={target:"Nemico",distance:1.5,roll:20,second:12,sunlight:true,externalMode:"normal",ac:14,damageRoll:12,damageDealt:12,save:"failure"};
 const p=specterAttack(b,attack);
 expect(p.spettro_maledetto_gioco.active.lastAttack).toMatchObject({natural:12,outcome:"hit",maxHpReduction:12});
 const c={...b,...p};expect(()=>specterAttack(c,attack)).toThrow();
 expect(specterState({...c,...nextSpecterTurn(c)}).active.turn).toBe(2);
 expect(specterState({...b,...restGame(b,"breve")}).active.hp).toBe(22);
 expect(specterState({...b,...restGame(b,"lungo")})).toMatchObject({active:null,used:false});
 expect(()=>specterSummon(b,{name:"Altro",killedHumanoid:true,initiative:10})).toThrow();
});
