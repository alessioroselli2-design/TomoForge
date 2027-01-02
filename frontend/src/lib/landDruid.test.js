import {landDruid,natureSanctuary,natureWardCondition,sanctuaryDC} from "./landDruid";
import {spellSelectionCapacity} from "./spellLearningRules";
import {classSpellcasting} from "./classFeatures";
import {terrainMovementCost} from "./movementRules";
import {checkRollMode} from "./checkRules";
import {resolveDamageEvent} from "./advancedClassRules";
import {addCondition,nextRound} from "./characterLivingCards";
import {restGame} from "./characterPlay";
const a={classe:"Druido",sottoclasse:"Circolo della Terra",livello:14,regolamento:"2014",for:10,des:14,cos:14,int:12,sag:18,car:10,punti_ferita:60,pf_attuali:50};
test("Land bonus cantrip is extra to ordinary Druid progression; land stride protects actual nonmagical terrain",()=>{
 expect(spellSelectionCapacity(a,classSpellcasting(a)[0],0).limit).toBe(5);
 expect(spellSelectionCapacity({...a,sottoclasse:"Circolo della Luna"},classSpellcasting({...a,sottoclasse:"Circolo della Luna"})[0],0).limit).toBe(4);
 expect(terrainMovementCost(a,{terrain:"nonmagical",distance:6})).toMatchObject({cost:6,benefit:"Andatura sul Territorio"});
 expect(terrainMovementCost(a,{terrain:"magical",distance:6}).cost).toBe(12);
 expect(checkRollMode(a,{kind:"save",ability:"des",magicalPlants:true}).mode).toBe("advantage");
 expect(resolveDamageEvent(a,{kind:"other",amount:5,type:"Perforante",mundanePlantMovement:true}).damage).toBe(0);
});
test("Nature Ward blocks actual fey/elemental charm/fear, poison damage and disease, not unrelated charm",()=>{
 expect(natureWardCondition(a,"Affascinato","fey")).toBe(true);
 expect(()=>addCondition(a,{name:"Affascinato",conditionSourceType:"fey",id:"charm",mode:"manual"})).toThrow(/immune/);
 expect(addCondition(a,{name:"Affascinato",conditionSourceType:"",id:"charm",mode:"manual"}).effetti_attivi).toHaveLength(1);
 expect(()=>addCondition(a,{name:"Malattia",id:"d",mode:"manual"})).toThrow(/immune/);
 expect(resolveDamageEvent(a,{amount:15,type:"Veleno"}).damage).toBe(0);
});
test("Nature Sanctuary actual pre-attack save creates 24h immunity, failure other or miss, time elapses on turns and rests",()=>{
 expect(sanctuaryDC(a)).toBe(17);
 expect(natureSanctuary(a,{name:"Lupo",kind:"beast",total:16,choice:"miss"}).terra_druido_gioco.last.outcome).toBe("miss");
 const b={...a,...natureSanctuary(a,{name:"Lupo",kind:"beast",total:17})};
 expect(b.terra_druido_gioco.immune[0].remaining).toBe(14400);
 expect(natureSanctuary(b,{name:"Lupo",kind:"beast"}).terra_druido_gioco.last.outcome).toBe("immune");
 const c={...b,...nextRound(b)};expect(c.terra_druido_gioco.immune[0].remaining).toBe(14399);
 const d={...c,...restGame(c,"lungo")};expect(d.terra_druido_gioco.immune[0].remaining).toBe(9599);
 expect(()=>natureSanctuary(a,{name:"Umano",kind:"other",total:20})).toThrow();
});
