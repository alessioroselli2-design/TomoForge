import {spellDamagePlan,resolveSpellDamage} from "./spellDamageRules";
const actor={livello:11,car:16},spell=(level,profile)=>({name:"Prova",attributes:{livello:level,danno_dadi_verificati:profile}}),attack=(count,sides,up=0,per)=>({count,sides,up,mode:"attack",saveSuccess:null,fixed:0,...(per?{per}:{})}),save=(count,sides,up=0,saveSuccess="half",fixed=0)=>({count,sides,up,mode:"save",saveSuccess,fixed});
test("Cantrips scale on total level, critical doubles dice and misses do not deal damage",()=>{
 const c=spell(0,attack(1,10));
 expect(spellDamagePlan(actor,c,0,{damageOutcome:"hit"}).count).toBe(3);
 expect(spellDamagePlan(actor,c,0,{damageOutcome:"critical"}).count).toBe(6);
 expect(resolveSpellDamage(actor,c,0,{damageOutcome:"miss"}).total).toBe(0);
 expect(resolveSpellDamage(actor,c,0,{damageOutcome:"hit",damageRolls:[10,8,7]}).total).toBe(25);
 expect(spellDamagePlan(actor,spell(0,attack(1,10,0,"beam")),0).perCount).toBe(3);
 expect(spellDamagePlan(actor,spell(2,attack(2,6,0,"ray")),4)).toMatchObject({baseCount:2,perCount:5});
});
test("Saving throw damage applies actual upcast dice and floors half, preserving fixed damage",()=>{
 const c=spell(3,save(8,6,1)),rolls=Array(9).fill(5);
 expect(resolveSpellDamage(actor,c,4,{damageOutcome:"success",damageRolls:rolls}).total).toBe(22);
 expect(resolveSpellDamage(actor,c,4,{damageOutcome:"failure",damageRolls:rolls}).total).toBe(45);
 const dis=spell(6,save(10,6,3,"none",40));
 expect(resolveSpellDamage(actor,dis,6,{damageOutcome:"success"}).total).toBe(0);
 expect(resolveSpellDamage(actor,dis,6,{damageOutcome:"failure",damageRolls:Array(10).fill(6)}).total).toBe(100);
});
test("Empowered Spell replaces at most Charisma modifier dice, forces new results even when worse",()=>{
 const c=spell(1,attack(4,6,1)),input={damageOutcome:"hit",damageRolls:[6,5,4,3],metamagic:"empowered"};
 expect(resolveSpellDamage(actor,c,1,{...input,damageRerolls:{0:1,2:6}})).toMatchObject({total:15,rerolled:2,final:[1,5,6,3]});
 expect(()=>resolveSpellDamage(actor,c,1,{...input,damageRerolls:{0:2,1:2,2:2,3:2}})).toThrow();
 expect(()=>resolveSpellDamage(actor,c,1,{...input,damageRerolls:{0:7}})).toThrow();
 expect(()=>resolveSpellDamage(actor,c,1,{...input,metamagic:"",damageRerolls:{0:1}})).toThrow();
 expect(()=>resolveSpellDamage(actor,c,1,input)).toThrow();
 expect(()=>resolveSpellDamage(actor,c,1,{...input,damageRolls:[6,5],damageRerolls:{0:1}})).toThrow();
});

test("Elemental Adept raises final rolled ones on chosen single-type spell and bypasses resistance, not immunity",()=>{
 const a={classe:"Mago",livello:5,regolamento:"2014",talenti:[{nome:"Adepto Elementale",elemento:"fuoco"}]};
 const card={name:"Dardo di Fuoco",attributes:{livello:0,tipi_danno:["fuoco"],danno_dadi_verificati:{count:1,sides:10,up:0,fixed:0,mode:"attack"}}};
 const input={damageOutcome:"hit",damageRolls:{0:1,1:3}};
 expect(resolveSpellDamage(a,card,0,{...input,elementalTargetDefense:"resistant"})).toMatchObject({total:5,onesAdjusted:1,resistanceIgnored:true,final:[1,3],adjusted:[2,3]});
 expect(resolveSpellDamage(a,card,0,{...input,elementalTargetDefense:"immune"}).total).toBe(0);
 expect(resolveSpellDamage(a,card,0,{...input,elementalTargetDefense:"vulnerable"}).total).toBe(10);
 expect(resolveSpellDamage(a,{...card,attributes:{...card.attributes,tipi_danno:["freddo"]}},0,input).total).toBe(4);
 expect(resolveSpellDamage(a,{...card,attributes:{...card.attributes,tipi_danno:["fuoco","freddo"]}},0,input).total).toBe(4);
});
