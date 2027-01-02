import {thiefState,fastHandsObject,thiefMagicEligibility,thiefSecondPending,thiefSecondTurn} from "./thiefRules";
import {resolveCheck,checkRollMode} from "./checkRules";
import {jumpPlan,terrainMovementCost} from "./movementRules";
import {nextRound,activeEffects} from "./characterLivingCards";
import {turnState} from "./turnActions";
import {classContext} from "./classFeatures";
import {recordClassAttack,sneakCandidates} from "./combatActions";
import {endBattleCombat} from "./battleMaster";
const a={classe:"Ladro",sottoclasse:"Furfante",livello:17,regolamento:"2014",for:10,des:18,cos:14,int:12,sag:16,car:14,punti_ferita:100,pf_attuali:50,equipaggiamento:["Stocco"]};
const source={edition:"2014"},w={id:"s",name:"Stocco",source,category:"guerra_mischia",finesse:true,damageDice:"1d8",damageType:"perforante"};
const catalog={edition:"2014",classes:[{name:"Ladro",source,progression:[{level:1,label:"Attacco Furtivo"}]}],weapons:[w],tools:[{id:"thieves",name:"Arnesi da Scasso",key:"arnesi da scasso",source}]};
test("Fast Hands uses bonus action for verified Sleight of Hand, thieves tools or Use an Object, not magic activation",()=>{
 const p=resolveCheck(a,{kind:"skill",skill:"Rapidità di Mano",roll:10,fastHandsPurpose:"sleight"}).patch;expect(p.turno_gioco.bonus).toBe(true);
 expect(()=>resolveCheck({...a,...p},{kind:"skill",skill:"Rapidità di Mano",roll:10,fastHandsPurpose:"sleight"})).toThrow();expect(resolveCheck(a,{kind:"tool",tool:"thieves",ability:"des",roll:10,fastHandsPurpose:"unlock"},[],null,catalog).patch.turno_gioco.bonus).toBe(true);
 expect(()=>fastHandsObject(a,{name:"Bacchetta",mundane:false})).toThrow();expect(fastHandsObject(a,{name:"Corda",mundane:true}).turno_gioco.bonus).toBe(true);
});
test("Second-Story Work adds Dex to running jumps, no extra climbing cost",()=>{
 expect(jumpPlan(a,{kind:"long",runUp:3,remaining:9})).toMatchObject({maximum:4.2,thiefBonus:1.2});expect(jumpPlan(a,{kind:"high",runUp:3,remaining:9}).maximum).toBe(2.1);expect(jumpPlan(a,{kind:"long",runUp:1.5,remaining:9}).maximum).toBe(1.5);
 expect(terrainMovementCost(a,{terrain:"normal",distance:3,climbing:true}).cost).toBe(3);expect(terrainMovementCost({...a,sottoclasse:"Assassino"},{terrain:"normal",distance:3,climbing:true}).cost).toBe(6);expect(terrainMovementCost(a,{terrain:"nonmagical",distance:3,climbing:true}).cost).toBe(6);
});
test("Supreme Sneak only actual movement no more than half, and Use Magic Device does not bypass attunement or other requirements",()=>{
 expect(checkRollMode(a,{kind:"skill",skill:"Furtività",thiefMovement:{speed:9,moved:4.5}}).mode).toBe("advantage");expect(checkRollMode(a,{kind:"skill",skill:"Furtività",thiefMovement:{speed:9,moved:6}}).mode).toBe("normal");
 const item={item:"Oggetto",magic:true,requirements:["class","race","level"],attunementNeeded:true,attuned:false,otherRequirementsMet:false};expect(thiefMagicEligibility(a,item).eligible).toBe(false);expect(thiefMagicEligibility(a,{...item,attuned:true})).toMatchObject({eligible:true,ignored:["class","race","level"]});expect(thiefMagicEligibility(a,{...item,attuned:true,requirements:["class","other"]}).eligible).toBe(false);
});
test("Thief Reflexes requires real surprise and initiative; fresh separate personal turn without decrementing global duration",()=>{
 const initiative={kind:"initiative",roll:15,thiefSurprised:false};expect(()=>resolveCheck(a,{kind:"initiative",roll:15})).toThrow(/sorpreso/);
 const b={...a,...resolveCheck(a,initiative,[],null,catalog).patch};expect(thiefState(b).reflex).toMatchObject({status:"pending",first:19,second:9});expect(thiefSecondPending(b)).toBe(true);
 const c={...b,...recordClassAttack(b,classContext(b),catalog,{weaponId:"s",mode:"melee",roll:"advantage",outcome:"hit",target:"other",nearbyEnemy:false}),effetti_attivi:[{id:"x",name:"Incantesimo",kind:"spell",concentration:false,mode:"rounds",remaining_rounds:5,note:"",duration_label:"5 round"}]};
 expect(sneakCandidates(c)).toHaveLength(1);expect(()=>nextRound(c)).toThrow(/Riflessi/);expect(()=>thiefSecondTurn(c,{initiative:10,reached:true})).toThrow();
 const d={...c,...thiefSecondTurn(c,{initiative:9,reached:true})};expect(turnState(d)).toMatchObject({round:2,action:false,bonus:false,reaction:false});expect(activeEffects(d)[0].remaining_rounds).toBe(5);expect(thiefSecondPending(d)).toBe(false);expect(()=>thiefSecondTurn(d,{initiative:9,reached:true})).toThrow();expect(nextRound(d).effetti_attivi[0].remaining_rounds).toBe(4);expect(thiefState({...d,...endBattleCombat(d)}).reflex).toBeNull();
 const surprised={...a,...resolveCheck(a,{...initiative,thiefSurprised:true},[],null,catalog).patch};expect(thiefSecondPending(surprised)).toBe(false);
});
