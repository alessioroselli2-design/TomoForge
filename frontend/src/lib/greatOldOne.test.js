import {awakenedMind,entropicWard,entropicInfo,entropicAdvantage,createThrall,removeThrall,thrallState} from "./greatOldOne";
import {recordClassAttack} from "./combatActions";
import {classContext} from "./classFeatures";
import {resolveDamageEvent} from "./advancedClassRules";
import {nextRound,activateSpell} from "./characterLivingCards";
const a={classe:"Warlock",sottoclasse:"Il Grande Antico",livello:14,regolamento:"2014",for:8,des:12,cos:14,int:10,sag:10,car:18,classe_armatura:14,punti_ferita:60,pf_attuali:50,equipaggiamento:["Pugnale"],trucchetti:["Deflagrazione Occulta"]};
const source={edition:"2014"},spell={id:"blast",type:"spell",name:"Deflagrazione Occulta",attributes:{livello:0,tempo_lancio:"1 azione",durata:"Istantanea",concentrazione:"No",attacco_incantesimo:"ranged",tipi_danno:["forza"],danno_dadi_verificati:{count:1,sides:10,up:0,fixed:0,mode:"attack",per:"beam"}}};
const catalog={edition:"2014",classes:[{name:"Warlock",source,progression:[]}],baseSpells:[spell],baseSpellAccess:[{name:spell.name,spellLevel:0,classes:["warlock"]}],weapons:[{id:"p",name:"Pugnale",source,category:"semplice_mischia",finesse:true,damageDice:"1d4",damageType:"perforante"}]};
const ward=(x=a)=>({...x,...entropicWard(x,{target:"Nemico",roll:19,second:4,modifier:5})});
test("Awakened Mind requires actual sight, range and comprehension, thrall same plane overrides range",()=>{
 expect(awakenedMind(a,{target:"Goblin",distance:9,visible:true,understandsLanguage:true}).available).toBe(true);
 expect(awakenedMind(a,{target:"Goblin",distance:10,visible:true,understandsLanguage:true}).available).toBe(false);
 const b={...a,...createThrall(a,{name:"Goblin",humanoid:true,incapacitated:true,touched:true})};expect(thrallState(b).name).toBe("Goblin");
 expect(awakenedMind(b,{target:"Goblin",samePlane:true}).available).toBe(true);
 expect(thrallState({...b,...removeThrall(b,{name:"Goblin",reason:"remove-curse"})})).toBeNull();
});
test("Entropic Ward consumes actual reaction and short-rest use; next attack against exact creature only",()=>{
 const b=ward();expect(b.turno_gioco.reaction).toBe(true);expect(entropicInfo(b).last.outcome).toBe("miss");expect(entropicInfo(b).pool.available).toBe(0);
 expect(entropicAdvantage(b,"altro")).toBe(false);expect(entropicAdvantage(b,"Nemico")).toBe(true);
 const p=recordClassAttack(b,classContext(b),catalog,{weaponId:"p",mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false,entropicTarget:"Nemico"});
 expect(p.turno_gioco.attacks[0].roll).toBe("advantage");expect(entropicAdvantage({...b,...p},"Nemico")).toBe(false);
 const c={...b,...nextRound(b)},d={...c,...nextRound(c)};expect(entropicAdvantage(c,"Nemico")).toBe(true);expect(entropicAdvantage(d,"Nemico")).toBe(false);
});
test("next verified spell attack consumes entropic advantage in same real casting action",()=>{
 const b=ward(),p=activateSpell(b,spell,{id:"cast",catalog,entropicSpell:{target:"Nemico",externalMode:"normal",roll:2,second:17,ac:15},damageRolls:{0:7}});
 expect(p.turno_gioco.lastSpellDamage).toMatchObject({outcome:"hit",total:7});
 expect(entropicAdvantage({...b,...p},"Nemico")).toBe(false);
});
test("Thought Shield resists psychic damage and reflects the actual post-resistance amount only",()=>{
 const p=resolveDamageEvent(a,{amount:19,type:"Psichico",thoughtSource:"Nemico"});
 expect(p.damage).toBe(9);expect(p.patch.pf_attuali).toBe("41");expect(p.reflection).toEqual({target:"Nemico",damage:9});
 expect(resolveDamageEvent(a,{amount:19,type:"Fuoco",thoughtSource:"Nemico"}).reflection).toBeUndefined();
});
