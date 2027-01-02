import {multiclassComposition,gameClassContexts} from "./classFeatures";
import {propulsionArmor,propulsionGauntlet} from "./artificerInfusions";
import {classMovementBonuses,movementWalkingBase,movementSpeedText} from "./classMovementSpeed";
import {ownedWeapons} from "./classPlayCatalog";
import {recordClassAttack} from "./combatActions";
import {weaponAttackProfile} from "./weaponAttackRules";
const key="armatura a propulsione arcana",armor={card_id:"armor",name:"Mezza Armatura",type:"armor"},row={key,target:"armor",item:armor.name,name:"Armatura a Propulsione Arcana",attune:true,attuned:true};
const make=(n=14)=>({...multiclassComposition([{classe:"Guerriero",livello:2},{classe:"Artefice",livello:n,sottoclasse:"Alchimista"}]),for:16,des:14,cos:14,int:18,sag:12,car:10,punti_ferita:80,pf_attuali:80,classe_armatura:16,velocita:"9 m",velocita_base_gioco:{version:1,origin:"entered"},equipaggiamento_attivo:{armor},infusioni_artefice:{version:1,known:[key],active:[row],replacedAt:0}});
const catalog={edition:"2014",classes:[{name:"Guerriero",source:{edition:"2014"},progression:[]}],weapons:[]};
test("actual worn attuned armor at class 14 adds 1.5m to base; no fabricated change to legacy speed or lower class",()=>{
 const a=make();expect(propulsionArmor(a)).not.toBeNull();expect(classMovementBonuses(a)).toMatchObject({propulsion:1.5,total:1.5});expect(movementWalkingBase(a)).toBe(10.5);expect(movementSpeedText(a)).toBe("10,5 m");
 for(const b of [make(13),{...a,equipaggiamento_attivo:{ready1:armor}},{...a,infusioni_artefice:{...a.infusioni_artefice,active:[{...row,attuned:false}]}}]){expect(propulsionArmor(b)).toBeNull();expect(movementWalkingBase(b)).toBe(9);expect(propulsionGauntlet(b)).toBeNull();}
 expect(movementWalkingBase({...a,velocita_base_gioco:undefined})).toBe(9);
});
test("gauntlet weapon one empty hand, 1d8 force, proper attack ability, real range band and magical return",()=>{
 const a=make(),w=propulsionGauntlet(a);expect(w).toMatchObject({damageDice:"1d8",damageType:"forza",thrown:true,range:6,longRange:18,magical:true});expect(ownedWeapons(a,catalog,gameClassContexts(a)[0])).toContainEqual(w);
 expect(weaponAttackProfile(a,w,{mode:"melee",outcome:"hit",ability:"for"},catalog)).toMatchObject({attackModifier:8,damageModifier:3,damageType:"forza"});
 const input={weaponId:w.id,mode:"ranged",rangeBand:"normal",giantThrowDistance:6,roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false,ability:"for",naturalRoll:12,damageRolls:[5]};
 const p=recordClassAttack(a,gameClassContexts(a)[0],catalog,input);
 expect(p.turno_gioco.attacks[0]).toMatchObject({magicalAttack:true,propulsionGauntlet:true,returnedToHand:true,throwDistance:6,weaponDamageType:"forza"});
 expect(()=>recordClassAttack(a,gameClassContexts(a)[0],catalog,{...input,giantThrowDistance:19})).toThrow(/distanza/);
 expect(()=>recordClassAttack(a,gameClassContexts(a)[0],catalog,{...input,giantThrowDistance:12,rangeBand:"normal"})).toThrow(/distanza/);
 expect(propulsionGauntlet({...a,equipaggiamento_attivo:{...a.equipaggiamento_attivo,main:{card_id:"sword",name:"Spada",type:"weapon"}}})).not.toBeNull();
 const b={...a,equipaggiamento_attivo:{...a.equipaggiamento_attivo,main:{card_id:"sword",name:"Spada",type:"weapon"},off:{card_id:"shield",name:"Scudo",type:"armor"}}};expect(propulsionGauntlet(b)).toBeNull();expect(()=>recordClassAttack(b,gameClassContexts(b)[0],catalog,input)).toThrow();
});
