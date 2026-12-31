import {tempestLightningEvents,thunderboltStrike,stormbornFlight} from "./tempestCleric";
import {wrathOfStorm} from "./clericReactions";
import {activateSpell} from "./characterLivingCards";
const a={classe:"Chierico",sottoclasse:"Dominio della Tempesta",livello:17,regolamento:"2014",sag:16,punti_ferita:80,pf_attuali:50,velocita:"9 m",slot_incantesimi:[{livello:3,totale:3,usati:0}],incantesimi:["Fulmine"]};
test("Actual lightning damage event, target size, distance and once per target",()=>{
 const b={...a,...wrathOfStorm(a,{attacker:"Orco",distance:1.5,visible:true,hit:true,type:"fulmine",rolls:[7,8],save:10})};
 const event=tempestLightningEvents(b)[0],e={event:event.key,target:"Orco",size:"large",push:3};
 const p=thunderboltStrike(b,e);expect(p.turno_gioco.thunderboltStrikes[0]).toMatchObject({target:"Orco",push:3});
 expect(()=>thunderboltStrike({...b,...p},e)).toThrow();expect(()=>thunderboltStrike(b,{...e,size:"huge"})).toThrow();expect(()=>thunderboltStrike(b,{...e,target:"Altro"})).toThrow();
 expect(stormbornFlight(a,{outdoors:true})).toBe(9);expect(stormbornFlight(a,{outdoors:false})).toBeNull();expect(stormbornFlight({...a,livello:16},{outdoors:true})).toBeNull();
});
test("Actual spell damage type from verified source is stored and enables lightning push",()=>{
 const s={id:"f",type:"spell",name:"Fulmine",attributes:{livello:3,tempo_lancio:"1 azione",durata:"Istantanea",concentrazione:"No",tipi_danno:["fulmine"],danno_dadi_verificati:{count:8,sides:6,up:1,fixed:0,mode:"save",saveSuccess:"half"}}};
 const catalog={edition:"2014",baseSpells:[s],baseSpellAccess:[{name:s.name,spellLevel:3,classes:["cleric"],coreIndexed:true}]};
 const p=activateSpell(a,s,{id:"cast",catalog,slot:"0",damageOutcome:"failure",damageRolls:{0:1,1:1,2:1,3:1,4:1,5:1,6:1,7:1}});
 expect(p.turno_gioco.lastSpellDamage).toMatchObject({damageType:"fulmine",total:8});
 expect(tempestLightningEvents({...a,...p})[0].damage).toBe(8);
});
test("Destructive Wrath maximizes actual verified spell and reaction dice and spends shared channel, not on a miss",()=>{
 const {classFeatures,featurePool}=require("./classFeatures"),f=classFeatures(a).find(r=>r.id==="channel");
 const s={id:"f",type:"spell",name:"Fulmine",attributes:{livello:3,tempo_lancio:"1 azione",durata:"Istantanea",concentrazione:"No",tipi_danno:["fulmine"],danno_dadi_verificati:{count:8,sides:6,up:1,fixed:0,mode:"save",saveSuccess:"half"}}};
 const catalog={edition:"2014",baseSpells:[s],baseSpellAccess:[{name:s.name,spellLevel:3,classes:["cleric"],coreIndexed:true}]};
 const p=activateSpell(a,s,{id:"max",catalog,slot:"0",damageOutcome:"failure",destructiveWrath:true});
 expect(p.turno_gioco.lastSpellDamage.total).toBe(48);expect(featurePool({...a,...p},f).available).toBe(featurePool(a,f).available-1);
 expect(()=>activateSpell(a,s,{id:"bad",catalog,slot:"0",damageOutcome:"failure",destructiveWrath:true,damageRolls:{0:1}})).toThrow();
 const q=wrathOfStorm(a,{attacker:"Orco",distance:1.5,visible:true,hit:true,type:"tuono",rolls:[],save:30,maximize:true});
 expect(q.reazioni_dominio_gioco.last.damage).toBe(8);expect(featurePool({...a,...q},f).available).toBe(featurePool(a,f).available-1);
});
