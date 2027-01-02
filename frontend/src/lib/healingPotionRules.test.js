import {potionPanelEligible,potionInventory,healingPotionPlan,drinkHealingPotion,receivedHealingPlan,receiveHealingDice} from "./healingPotionRules";
import {advanceTurn,turnState} from "./turnActions";
import {classState,multiclassComposition} from "./classFeatures";
import {familiarDistance} from "./warlockInvocationFeatures";
const base={classe:"Guerriero",livello:3,regolamento:"2014",for:14,des:12,cos:14,int:12,sag:12,car:14,punti_ferita:"40",pf_attuali:"10",equipaggiamento:["Pozione di Guarigione",{nome:"Pozione di Guarigione Maggiore",quantita:"2"},"Mazza"],equipaggiamento_attivo:{ready1:{card_id:"p",name:"Pozione di Guarigione",type:"item"}}};
const merge=(a,p)=>({...a,...p}),next=a=>merge(a,advanceTurn(a));
test("Actual 2014 potion consumes one item and action, physical dice and capped healing; keeps collection card untouched",()=>{
 expect(potionInventory(base).map(x=>[x.kind,x.quantity])).toEqual([["basic",1],["greater",2]]);
 const p=drinkHealingPotion(base,{mode:"self",index:0,rolls:[1,3]});expect(p.equipaggiamento).toEqual([{nome:"Pozione di Guarigione Maggiore",quantita:"2"},"Mazza"]);expect(p.equipaggiamento_attivo).toEqual({});expect(p.pf_attuali).toBe("16");expect(p.turno_gioco.action).toBe(true);expect(p.turno_gioco.bonus).toBe(false);expect(turnState({...base,...p}).lastHealingPotion).toMatchObject({amount:6,gained:6,maximized:false});
 const a=next(merge(base,p)),d=drinkHealingPotion(a,{mode:"self",index:0,rolls:[4,4,4,4]});expect(d.pf_attuali).toBe("36");expect(d.equipaggiamento[0].quantita).toBe("1");
 expect(()=>drinkHealingPotion(merge(base,p),{mode:"self",index:0,rolls:[4,4,4,4]})).toThrow(/azione/);
 const capped=drinkHealingPotion({...base,pf_attuali:"39"},{mode:"self",index:0,rolls:[4,4]});expect(capped.turno_gioco.lastHealingPotion.gained).toBe(1);
 expect(()=>drinkHealingPotion(base,{mode:"self",index:0,rolls:[4,5]})).toThrow(/d4/);
 expect(()=>drinkHealingPotion(base,{mode:"self",index:2,rolls:[4,4]})).toThrow(/disponibile/);
});
test("Thief Fast Hands does not activate a magic potion as bonus; legacy string type and other target unchanged",()=>{
 let a={...base,classe:"Ladro",sottoclasse:"Furfante",equipaggiamento:"Mazza, Pozione di Guarigione\nCorda"};
 const p=drinkHealingPotion(a,{mode:"administer",index:1,other:"Alleato",adjacent:true,rolls:[2,4]});
 expect(p.equipaggiamento).toBe("Mazza\nCorda");expect(p.pf_attuali).toBeUndefined();expect(p.turno_gioco).toMatchObject({action:true,bonus:false,lastHealingPotion:{amount:8,gained:8,mode:"administer"}});
 expect(()=>drinkHealingPotion(a,{mode:"administer",index:1,other:"Alleato",rolls:[2,4]})).toThrow(/portata/);
 expect(potionPanelEligible({...a,regolamento:"2024"})).toBe(false);
});
function gift(){
 let a={...base,...multiclassComposition([{classe:"Guerriero",livello:2},{classe:"Warlock",livello:3,sottoclasse:"L’Immondo"}]),livello:5,suppliche_conosciute:["gift-ever-living"],privilegi_classe_gioco:{...classState(base),items:{"warlock-pact":["chain"]}}};
 return merge(a,familiarDistance(a,{name:"Nox",form:"Imp",distance:30}));
}
test("Fighter Warlock Gift maxes every self dice including other creature's potion, never outgoing healing",()=>{
 const a=gift();expect(healingPotionPlan(a,{mode:"self",index:1})).toMatchObject({maximized:true,count:4,fixed:4});
 const p=drinkHealingPotion(a,{mode:"self",index:1});expect(p.pf_attuali).toBe("30");expect(p.turno_gioco.lastHealingPotion).toMatchObject({amount:20,maximized:true,rolls:[4,4,4,4]});
 const other=drinkHealingPotion(a,{mode:"administer",index:0,other:"Alleato",adjacent:true,rolls:[1,2]});expect(other.turno_gioco.lastHealingPotion).toMatchObject({amount:5,maximized:false});expect(other.pf_attuali).toBeUndefined();
 const external=drinkHealingPotion(a,{mode:"external",kind:"supreme",other:"Lia",adjacent:true});
 expect(external.equipaggiamento).toBeUndefined();expect(external.turno_gioco).toMatchObject({action:false,bonus:false,lastHealingPotion:{amount:60,gained:30,maximized:true,consumed:false}});
 expect(()=>drinkHealingPotion(merge(a,external),{mode:"received",index:0,other:"LIA",adjacent:true})).toThrow(/già registrato/);
 const second=drinkHealingPotion(merge(a,external),{mode:"received",index:0,other:"Lia",adjacent:true,extraAction:true});expect(second.turno_gioco.potionExternalEvents).toHaveLength(2);expect(second.equipaggiamento).toHaveLength(2);
 expect(()=>drinkHealingPotion(merge(a,external),{mode:"external",kind:"basic",other:"Lia",adjacent:true})).toThrow();
 const far=merge(a,familiarDistance(a,{name:"Nox",distance:31}));expect(healingPotionPlan(far,{mode:"self",index:0}).maximized).toBe(false);
 expect(()=>drinkHealingPotion(far,{mode:"self",index:0})).toThrow(/d4/);
});

test("Gift maximizes external healing dice, leaves fixed modifier and own actions/slots untouched",()=>{
 const a=gift(),input={source:"Cura Ferite di Lia",count:2,sides:8,modifier:3};
 expect(receivedHealingPlan(a,input).maximized).toBe(true);
 const p=receiveHealingDice(a,input);expect(p.pf_attuali).toBe("29");expect(p.turno_gioco).toMatchObject({action:false,bonus:false,reaction:false,lastReceivedHealing:{amount:19,gained:19,rolled:16,maximized:true}});expect(p.slot_incantesimi).toBeUndefined();expect(turnState({...a,...p}).lastReceivedHealing).toEqual(p.turno_gioco.lastReceivedHealing);
 const far=merge(a,familiarDistance(a,{name:"Nox",distance:31}));expect(receivedHealingPlan(far,input).maximized).toBe(false);expect(receiveHealingDice(far,{...input,rollTotal:7}).pf_attuali).toBe("20");
 expect(()=>receiveHealingDice(far,{...input,rollTotal:17})).toThrow(/somma/);
 expect(()=>receiveHealingDice(a,{...input,source:"Pozione di Guarigione"})).toThrow(/pozioni/);
 expect(()=>receiveHealingDice(base,input)).toThrow(/fonte/);
});
