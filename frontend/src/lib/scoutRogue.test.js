import {scoutRogue,scoutSkirmisher,scoutEffectiveSpeed,scoutMovementModes,scoutAmbush,beginScoutCombat,scoutSpellAttack} from "./scoutRogue";
import {classContext,applyClassFeature} from "./classFeatures";
import {bonusAttackOptions,recordClassAttack,sneakCandidates} from "./combatActions";
import {resolveCheck,passiveSkillCheck,expertiseLimit,expertiseOptions,learnExpertise} from "./checkRules";
import {nextRound} from "./characterLivingCards";
import {restGame} from "./characterPlay";
const a={classe:"Ladro",sottoclasse:"Esploratore (Ladro)",livello:17,regolamento:"2014",for:12,des:16,cos:14,int:12,sag:16,car:10,classe_armatura:15,punti_ferita:60,pf_attuali:50,velocita:"9 m",competenze:["Furtività"],equipaggiamento:["Spada Corta"]};
const source={edition:"2014"},catalog={edition:"2014",classes:[{name:"Ladro",source,progression:[{level:1,label:"Attacco Furtivo"}]}],weapons:[{name:"Spada Corta",id:"s",source,category:"guerra_mischia",finesse:true,damageDice:"1d6",damageType:"perforante"}]};
const hit={weaponId:"s",mode:"melee",roll:"advantage",outcome:"hit",target:"other",nearbyEnemy:false};
const atk=(x,input={})=>({...x,...recordClassAttack(x,classContext(x),catalog,{...hit,...input})});
const sneak=(x,index)=>({...x,...applyClassFeature(x,"sneak",{attack:index,catalog})});
test("Survivalist automatic proficiency and expertise do not consume selectable expertise",()=>{
 expect(scoutRogue(a)?.level).toBe(17);
 expect(resolveCheck(a,{kind:"skill",skill:"Natura",roll:10}).total).toBe(23); // reliable talent + INT + double PB
 expect(passiveSkillCheck(a,"Sopravvivenza").total).toBe(25);
 expect(expertiseLimit(a)).toBe(4);expect(expertiseOptions(a)).not.toContain("Natura");expect(expertiseOptions(a)).toContain("Furtività");
 expect(()=>learnExpertise(a,"Natura")).toThrow();
 expect(learnExpertise(a,"Furtività").maestria_abilita).toEqual(["furtivita"]);
});
test("Skirmisher reaction occurs at end of enemy turn within 1.5 m, half actual movement and terrain",()=>{
 expect(scoutEffectiveSpeed(a)).toBe(12);
 expect(scoutMovementModes({...a,velocita:"9 m, scalare 6 m, nuotare 3 m"})).toEqual({climb:9,swim:6});
 const p=scoutSkirmisher(a,{target:"A",distance:1.5,enemyEndedTurn:true,moved:6});
 expect(p.turno_gioco.reaction).toBe(true);expect(p.esploratore_ladro_gioco.lastSkirmisher).toMatchObject({moved:6,noOpportunity:true});
 expect(()=>scoutSkirmisher(a,{target:"A",distance:2,enemyEndedTurn:true,moved:6})).toThrow();
 expect(()=>scoutSkirmisher(a,{target:"A",distance:1,enemyEndedTurn:true,moved:4,terrain:"magical"})).toThrow();
 expect(scoutSkirmisher(a,{target:"A",distance:1,enemyEndedTurn:true,moved:3,terrain:"magical"}).esploratore_ladro_gioco.lastSkirmisher.maximum).toBe(3);
 expect(()=>scoutSkirmisher({...a,...p},{target:"A",distance:1,enemyEndedTurn:true,moved:1})).toThrow();
});
test("Ambush Master grants actual initiative advantage and marks first hit until next turn",()=>{
 expect(resolveCheck(a,{kind:"initiative",roll:4,second:12}).die).toBe(12);
 const b={...a,...beginScoutCombat(a)};
 const c=atk(b,{scoutTarget:"A",roll:"normal"});expect(scoutAmbush(c)).toMatchObject({target:"A"});
 expect(bonusAttackOptions(c,classContext(c),catalog).some(r=>r.key==="sudden-strike")).toBe(true);
 const d=atk(c,{scoutTarget:"A",roll:"normal",channel:"bonus",bonusFeature:"sudden-strike"});
 expect(d.turno_gioco.attacks[1].roll).toBe("advantage");
 expect(scoutAmbush({...d,...nextRound(d)})).toBeNull();
 expect(scoutAmbush({...c,...restGame(c,"breve")})).toBeNull();
});
test("Sudden Strike allows two sneak attacks only against distinct real targets in either selection order",()=>{
 const b=atk(a,{scoutTarget:"A"});
 const c=atk(b,{scoutTarget:"B",channel:"bonus",bonusFeature:"sudden-strike"});
 expect(sneakCandidates(c).map(r=>r.key)).toEqual(["sneak","sneak-scout"]);
 expect(sneakCandidates(sneak(c,0)).map(r=>r.index)).toEqual([1]);
 const d=sneak(sneak(c,1),0);expect(sneakCandidates(d)).toEqual([]);expect(d.turno_gioco.attacks.map(r=>r.sneakApplied)).toEqual(["sneak","sneak-scout"]);
 const same=atk(b,{scoutTarget:"a",channel:"bonus",bonusFeature:"sudden-strike"});
 expect(sneakCandidates(sneak(same,0))).toEqual([]);
 expect(sneakCandidates(sneak(same,1))).toEqual([]);
});
test("Verified spell attacks mark the actual first creature hit, not a save spell",()=>{
 const b={...a,...beginScoutCombat(a)},spell={name:"Dardo",attributes:{livello:0,tempo_lancio:"1 azione",durata:"Istantanea",attacco_incantesimo:"ranged"}},opts={catalog:{edition:"2014",baseSpells:[spell]}};
 expect(()=>scoutSpellAttack(b,spell,opts)).toThrow();
 expect(scoutSpellAttack(b,spell,{...opts,scoutSpellTarget:"A",scoutSpellOutcome:"miss"})).toEqual({});
 expect(scoutSpellAttack(b,spell,{...opts,scoutSpellTarget:"A",scoutSpellOutcome:"hit"}).esploratore_ladro_gioco.ambush.target).toBe("A");
 expect(scoutSpellAttack(b,{attributes:{}},{})).toEqual({});
});
