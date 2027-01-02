import {applyDamageTalent,applyPiercerReroll,damageTalentHits,crusherAdvantage} from "./damageTalentRules";
import {weaponAttackProfile} from "./weaponAttackRules";
import {recordClassAttack} from "./combatActions";
import {classContext} from "./classFeatures";
import {nextRound} from "./characterLivingCards";
const a={classe:"Guerriero",livello:5,regolamento:"2014",for:16,des:16,cos:14,int:13,sag:15,car:14,punti_ferita:40,pf_attuali:30,taglia:"Media",equipaggiamento:["Mazza","Spada","Lancia"]};
const source={edition:"2014"},w=(id,name,damageType)=>({id,name,damageType,damageDice:"1d8",source,category:"guerra_mischia"});
const club=w("c","Mazza","contundente"),sword=w("s","Spada","tagliente"),spear=w("p","Lancia","perforante");
const catalog={edition:"2014",classes:[{name:"Guerriero",source,progression:[{level:5,label:"Attacco Extra"}]}],weapons:[club,sword,spear]};
const attack=(a,weaponId,outcome="hit",extra={})=>({...a,...recordClassAttack(a,classContext(a),catalog,{weaponId,mode:"melee",roll:"normal",outcome,target:"other",nearbyEnemy:false,targetCreature:true,damageFeatTarget:"Nemico",...extra})});
test("Crusher critical registers actual target advantage, movement limited size and once per turn",()=>{
 const b=attack({...a,talenti:["Martello Vivente"]},"c","critical");expect(crusherAdvantage(b,"Nemico")).toBe(true);
 const c=attack(b,"c");expect(c.turno_gioco.attacks[1].roll).toBe("advantage");
 const move={key:"crusher",index:0,target:"Nemico",targetSize:"large",distance:1.5,unoccupied:true};
 expect(()=>applyDamageTalent(c,{...move,targetSize:"huge"})).toThrow();
 const d={...c,...applyDamageTalent(c,move)};expect(d.turno_gioco.lastDamageTalent.move).toBe(1.5);expect(damageTalentHits(d,"crusher")).toEqual([]);
 expect(crusherAdvantage({...d,...nextRound(d)},"Nemico")).toBe(false);
});
test("Slasher records speed reduction and critical disadvantage for actual target",()=>{
 const b=attack({...a,talenti:["Bisturi da Battaglia"]},"s","critical");
 expect(b.turno_gioco.damageTalentCritical).toEqual([{key:"slasher",target:"Nemico",effect:"disadvantage",untilRound:2}]);
 const c={...b,...applyDamageTalent(b,{key:"slasher",index:0,target:"Nemico"})};expect(c.turno_gioco.lastDamageTalent.speedPenalty).toBe(3);
 expect(()=>applyDamageTalent(c,{key:"slasher",index:0,target:"Nemico"})).toThrow();
});
test("Piercer critical adds die, actual recorded reroll replaces exactly one result, once per turn",()=>{
 const b={...a,talenti:["Stile Penetrante"]};
 expect(weaponAttackProfile(b,spear,{mode:"melee",outcome:"critical"},catalog).diceCount).toBe(3);
 expect(weaponAttackProfile(b,spear,{mode:"melee",outcome:"critical",damageTypeOverride:"forza"},catalog).diceCount).toBe(2);
 const c=attack(b,"p","critical",{damageRolls:[1,3,7]});expect(c.turno_gioco.attacks[0].resolvedWeaponDamage).toBe(14);
 const d={...c,...applyPiercerReroll(c,{index:0,dieIndex:0,replacement:5})};
 expect(d.turno_gioco.attacks[0].resolvedWeaponDamage).toBe(18);expect(d.turno_gioco.attacks[0].weaponDamageRolls.values).toEqual([5,3,7]);
 expect(()=>applyPiercerReroll(d,{index:0,dieIndex:1,replacement:7})).toThrow();
});
