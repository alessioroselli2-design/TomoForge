import {kenseiWeaponChoices,chooseKenseiWeapon,kenseiWeapon,chooseKenseiTool,kenseiWeaponLimit,startKenseiShot,deftStrike,deftCandidates,sharpenKensei,agileParryBonus,sharpenBonus} from "./kensei";
import {classContext,classFeatures,featurePool} from "./classFeatures";
import {recordClassAttack} from "./combatActions";
import {canUseMartialArts} from "./classPlayCatalog";
import {weaponAttackProfile} from "./weaponAttackRules";
import {weaponProficient} from "./combatFeats";
import {knownToolKeys,trainingGroups} from "./proficiencyRules";
import {combatArmorClass} from "./warMagic";
import {nextRound,elapsedActivityPatch} from "./characterLivingCards";
const a={classe:"Monaco",sottoclasse:"Via del Kensei",livello:17,regolamento:"2014",for:12,des:18,cos:14,int:12,sag:16,car:10,classe_armatura:17,punti_ferita:60,pf_attuali:50,equipaggiamento:["Spada Lunga","Arco Lungo"],equipaggiamento_attivo:{main:{type:"weapon",name:"Spada Lunga",card_id:"s1"}}};
const source={edition:"2014"},sword={id:"s",name:"Spada Lunga",source,category:"guerra_mischia",properties:"Versatile (1d10)",damageDice:"1d8",damageType:"tagliente"},bow={id:"b",name:"Arco Lungo",source,category:"guerra_distanza",properties:"Pesante, Due mani, Munizioni (gittata 45/180 m)",heavy:true,twoHanded:true,damageDice:"1d8",damageType:"perforante"};
const catalog={edition:"2014",classes:[{name:"Monaco",source,progression:[{level:1,label:"Arti Marziali"},{level:5,label:"Attacco Extra"}]}],weapons:[sword,bow,{id:"g",name:"Spadone",source,category:"guerra_mischia",heavy:true,twoHanded:true,properties:"Pesante"},{id:"n",name:"Rete",source,category:"guerra_distanza",properties:"Speciale"},{id:"d",name:"Pugnale",source,category:"semplice_mischia",finesse:true,damageDice:"1d4",damageType:"perforante"}]};
const trained=()=>{const b={...a,...chooseKenseiWeapon(a,"s",catalog)};return {...b,...chooseKenseiWeapon(b,"b",catalog)};};
const hit={weaponId:"s",mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false};
const atk=(x,input={})=>({...x,...recordClassAttack(x,classContext(x),catalog,{...hit,...input})});
const ki=a=>featurePool(a,classFeatures(a).find(f=>f.id==="ki")).available;
test("Kensei chooses melee and ranged at level3, later additions by class level, longbow exception",()=>{
 expect(kenseiWeaponLimit({...a,livello:3})).toBe(2);expect(kenseiWeaponLimit(a)).toBe(5);
 expect(kenseiWeaponChoices(a,catalog).map(w=>w.id)).toEqual(["s","b","d"]);
 const b={...a,...chooseKenseiWeapon(a,"s",catalog)};expect(kenseiWeaponChoices(b,catalog).map(w=>w.id)).toEqual(["b"]);
 const c=trained();expect(kenseiWeapon(c,bow)).toBe(true);expect(weaponProficient(c,sword)).toBe(true);expect(canUseMartialArts(c,bow,"ranged",catalog)).toBe(true);
 expect(weaponAttackProfile(c,bow,{mode:"ranged"},catalog)).toMatchObject({die:10,ability:"des"});
 const d={...c,...chooseKenseiTool(c,"scorte da calligrafo")};expect(knownToolKeys(d)).toContain("scorte da calligrafo");
 expect(trainingGroups(d).find(r=>r.label==="Armi").values).toContain("Spada Lunga");
});
test("Agile Parry +2 AC on unarmed strike during Attack while holding melee Kensei weapon, expires or unequips",()=>{
 const b=atk(trained(),{weaponId:"unarmed",outcome:"miss"});expect(agileParryBonus(b)).toBe(2);expect(combatArmorClass(b)).toBe(19);
 expect(agileParryBonus({...b,equipaggiamento_attivo:{}})).toBe(0);
 expect(agileParryBonus({...b,...nextRound(b)})).toBe(0);
});
test("Kensei Shot real bonus action and d4 damage on ranged attacks, critical doubles; magic selected weapons at 6",()=>{
 const a1=trained(),b={...a1,...startKenseiShot(a1)};
 expect(b.turno_gioco.bonus).toBe(true);
 const c=atk(b,{weaponId:"b",mode:"ranged",outcome:"critical",kenseiShotDice:[2,4]});
 expect(c.turno_gioco.attacks[0]).toMatchObject({kenseiShot:{dice:2,total:6},magicalAttack:true,kenseiWeapon:true});
 expect(()=>atk(b,{weaponId:"b",mode:"ranged"})).toThrow(/d4/);
 const d=atk(trained());expect(d.turno_gioco.attacks[0].magicalAttack).toBe(true);
});
test("Deft Strike real selected weapon hit once own turn costs 1 Ki with crit dice",()=>{
 const b=atk(trained(),{outcome:"critical"});expect(deftCandidates(b).map(r=>r.index)).toEqual([0]);
 const p=deftStrike(b,{index:0,rolls:[5,9]}),c={...b,...p};expect(ki(c)).toBe(16);expect(c.turno_gioco.attacks[0].kenseiDeft.total).toBe(14);
 expect(deftCandidates(atk(c))).toEqual([]);
 expect(deftCandidates(atk(trained(),{channel:"reaction",reactionOutside:true}))).toEqual([]);
});
test("Sharpen Blade real held weapon, Ki and no existing bonus, expires over 10 rounds",()=>{
 const b=trained(),p=sharpenKensei(b,{cardId:"s1",amount:3,noExistingBonus:true},catalog),c={...b,...p};
 expect(ki(c)).toBe(14);expect(sharpenBonus(c,sword)).toBe(3);expect(weaponAttackProfile(c,sword,{mode:"melee"},catalog).attackModifier).toBe(13);
 expect(sharpenBonus({...c,...elapsedActivityPatch(c,10)},sword)).toBe(0);
 expect(()=>sharpenKensei(b,{cardId:"s1",amount:1,noExistingBonus:true},catalog,[],{status:"ready",rows:[{kind:"weapon",name:"Spada Lunga",weaponBonus:1}]})).toThrow();
});
test("Unerring Accuracy once own turn with actual missed d20, reroll and final damage outcome",()=>{
 const b=trained(),c=atk(b,{outcome:"miss",kenseiReroll:{first:3,reroll:18,replace:"first",ac:15}});
 expect(c.turno_gioco.attacks[0]).toMatchObject({outcome:"hit",naturalRoll:18,kenseiAccuracy:{original:3,reroll:18}});
 expect(()=>atk(c,{outcome:"miss",kenseiReroll:{first:3,reroll:18,replace:"first",ac:15}})).toThrow();
 expect(()=>atk(b,{outcome:"miss",kenseiReroll:{first:18,reroll:3,replace:"first",ac:15}})).toThrow(/mancato/);
});
