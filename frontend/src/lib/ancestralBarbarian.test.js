import {ancestralMark,ancestralAttack,ancestralProtection,spiritShield,spiritShieldDice,consultSpiritsPlan} from "./ancestralBarbarian";
import {classContext,applyClassFeature} from "./classFeatures";
import {nextRound,activateSpell,grantedFreeSpell,spellCastBlock,knownSpell} from "./characterLivingCards";
import {recordClassAttack} from "./combatActions";
import {restGame} from "./characterPlay";
const a={classe:"Barbaro",sottoclasse:"Cammino del Guardiano Ancestrale",livello:14,regolamento:"2014",for:18,des:16,cos:14,int:12,sag:16,car:12,classe_armatura:15,punti_ferita:60,pf_attuali:50,equipaggiamento:["Ascia"]};
const rage=()=>({...a,...applyClassFeature(a,"rage")});
const source={edition:"2014"},augury={id:"aug",name:"Presagio",type:"spell",attributes:{livello:2,tempo_lancio:"1 minuto",durata:"Istantanea",concentrazione:"No"}},clair={id:"clair",name:"Chiaroveggenza",type:"spell",attributes:{livello:3,tempo_lancio:"10 minuti",durata:"10 minuti",concentrazione:"Sì"}};
const catalog={edition:"2014",classes:[{name:"Barbaro",source,progression:[]}],baseSpells:[augury,clair],weapons:[{name:"Ascia",id:"a",source,category:"guerra_mischia",damageDice:"1d8",damageType:"tagliente"}]};
test("First actual creature hit in own rage turn designates only one target and protection",()=>{
 const b=rage();expect(ancestralAttack(b,{target:"A",outcome:"miss"})).toEqual({});
 expect(ancestralAttack(b,{target:"A",outcome:"hit",outside:true})).toEqual({});
 const c={...b,...recordClassAttack(b,classContext(b),catalog,{weaponId:"a",mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false,targetCreature:true,ancestralTarget:"A"})};
 expect(ancestralMark(c).target).toBe("A");
 expect(ancestralAttack(c,{target:"B",outcome:"hit"})).toEqual({});
 expect(ancestralProtection(c,{attacker:"A",allyTarget:"Ally",damage:9})).toMatchObject({attackDisadvantage:true,damage:4,resisted:5});
 expect(ancestralMark({...c,...nextRound(c)})).toBeNull();
});
test("Spirit Shield real reaction 2/3/4d6, damage prevention and Vengeful Ancestors reflect only prevented damage",()=>{
 expect(spiritShieldDice({...a,livello:6})).toBe(2);expect(spiritShieldDice({...a,livello:10})).toBe(3);
 const b=rage(),input={target:"Ally",distance:9,visible:true,otherCreature:true,damage:12,dice:[6,6,6,6],fromAttack:true,attacker:"A"};
 const c={...b,...spiritShield(b,input)};expect(c.turno_gioco.reaction).toBe(true);
 expect(c.antenati_gioco.lastShield).toMatchObject({prevented:12,remaining:0,force:12});
 expect(()=>spiritShield(c,input)).toThrow();expect(()=>spiritShield(b,{...input,distance:10})).toThrow();
 expect(spiritShield(b,{...input,fromAttack:false}).antenati_gioco.lastShield.force).toBeUndefined();
 expect(()=>spiritShield(a,input)).toThrow();
});
test("Consult Spirits verified spell choices share one short-rest pool and actual no-slot casts",()=>{
 expect(consultSpiritsPlan(a,augury,{catalog}).available).toBe(1);expect(knownSpell(a,clair,{catalog})).toBe(true);
 expect(grantedFreeSpell(a,augury,{catalog}).consult).toBe(true);
 expect(spellCastBlock(a,augury,{catalog})).toMatch(/privilegio/);
 const opts={catalog,slot:"free",specialCast:true,freeFeature:"consult-spirits",completedLongCast:true,id:"consult"};
 const b={...a,...activateSpell(a,augury,opts)};
 expect(consultSpiritsPlan(b,clair,{catalog}).available).toBe(0);
 expect(spellCastBlock(b,clair,{...opts,id:"consult2"})).toMatch(/esauriti/);
 expect(consultSpiritsPlan({...b,...restGame(b,"breve")},clair,{catalog}).available).toBe(1);
 expect(spellCastBlock(rage(),augury,opts)).toBeTruthy();
});
