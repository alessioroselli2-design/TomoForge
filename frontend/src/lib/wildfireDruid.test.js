import {wildfireInfo,wildfireSpiritActive,summonWildfire,wildfireSpiritTurn,wildfireSpiritVitals,wildfireBondPlan,wildfireRecoveryAvailable,createCauterizingFlame,cauterizingFlame} from "./wildfireDruid";
import {nextRound,activateSpell,resolveSpellHealing} from "./characterLivingCards";
import {resolveDamageEvent} from "./advancedClassRules";
import {resolveSpellDamage} from "./spellDamageRules";
import {restGame} from "./characterPlay";
const a={classe:"Druido",sottoclasse:"Circolo della Fiamma",livello:14,regolamento:"2014",sag:18,cos:14,punti_ferita:80,pf_attuali:50,slot_incantesimi:[{livello:1,totale:4,usati:0,recupero:"lungo"},{livello:3,totale:3,usati:0,recupero:"lungo"}]};
const merge=(a,p)=>({...a,...p}),round=a=>merge(a,nextRound(a));
const summon=(a=a0)=>merge(a,summonWildfire(a,{position:"Ponte",distance:9,visible:true,unoccupied:true,targets:[]}));
const a0=a;
test("Wildfire summon uses actual Wild Shape and class-level HP; eruption targets actual Dexterity saves",()=>{
 const b=merge(a,summonWildfire(a,{position:"Ponte",distance:9,visible:true,unoccupied:true,rolls:[5,6],targets:[{target:"Orco",distance:3,d1:1,modifier:3},{target:"Gnoll",distance:1.5,d1:19,modifier:3}]}));
 expect(wildfireInfo(b)).toMatchObject({uses:1,spiritHP:75,dc:17,state:{spirit:{hp:75,remaining:600}}});
 expect(b.circolo_fiamma_gioco.last.results).toEqual([{target:"Orco",total:4,success:false,damage:11},{target:"Gnoll",total:22,success:true,damage:0}]);
 expect(()=>summonWildfire(a,{position:"Ponte",distance:9,visible:true,unoccupied:true,rolls:[2,3],targets:[{target:"Me",self:true,distance:0,d1:5,modifier:0}]})).toThrow();
});
test("Spirit command consumes bonus, actual seed attack and critical, no second turn; Dodge free",()=>{
 let b=summon(a);
 b=merge(b,wildfireSpiritTurn(b,{action:"seed",target:"Orco",distance:18,visible:true,ac:18,d1:20,rolls:[4,6]}));
 expect(b.turno_gioco.bonus).toBe(true);expect(wildfireInfo(b).state.last).toMatchObject({outcome:"critical",damage:15,total:29});
 expect(()=>wildfireSpiritTurn(b,{action:"dodge"})).toThrow();
 b=round(b);b=merge(b,wildfireSpiritTurn(b,{action:"dodge",move:9,position:"Porta"}));expect(b.turno_gioco.bonus).toBe(false);expect(wildfireInfo(b).state.spirit.position).toBe("Porta");
});
test("Explosive Teleport selected willing allies and actually remaining enemies, no fire damage to teleported targets",()=>{
 let b=summon(a);
 const input={action:"teleport",destination:"Piazza A",teleportDistance:4.5,visible:true,unoccupied:true,allies:[{target:"Chierico",distance:1.5,willing:true,destination:"Piazza B",teleportDistance:4.5,visible:true,free:true}],targets:[{target:"Orco",distance:1.5,d1:2,modifier:1},{target:"Gnoll",distance:1,d1:19,modifier:3}],rolls:[6]};
 expect(()=>wildfireSpiritTurn(b,{...input,targets:[{target:"Chierico",distance:1,d1:1,modifier:0}]})).toThrow();
 b=merge(b,wildfireSpiritTurn(b,input));expect(wildfireInfo(b).state.last.results).toEqual([{target:"Orco",total:3,success:false,damage:11},{target:"Gnoll",total:22,success:true,damage:0}]);expect(wildfireInfo(b).state.spirit.position).toBe("Piazza A");
 b=merge(b,wildfireSpiritVitals(b,{kind:"damage",amount:40,type:"fuoco"}));expect(wildfireInfo(b).state.spirit.hp).toBe(75);
 b=merge(b,wildfireSpiritVitals(b,{kind:"damage",amount:75,type:"freddo"}));expect(wildfireSpiritActive(b)).toBe(false);
});
const fire={id:"fire",name:"Palla di Fuoco",type:"spell",attributes:{livello:3,tempo_lancio:"1 azione",durata:"Istantanea",concentrazione:"No",gittata:"45 m",classi:["Druido"],tipi_danno:["fuoco"],danno_dadi_verificati:{count:8,sides:6,up:1,fixed:0,mode:"save",saveSuccess:"half"}}};
const heal={id:"heal",name:"Cura Ferite",type:"spell",attributes:{livello:1,tempo_lancio:"1 azione",durata:"Istantanea",concentrazione:"No",gittata:"Contatto",classi:["Druido"]}};
const c={edition:"2014",baseSpells:[fire,heal],baseSpellAccess:[{name:fire.name,spellLevel:3,classes:["druid"]},{name:heal.name,spellLevel:1,classes:["druid"]}]};
test("Enhanced Bond actual verified fire or heal d8 once, spirit origin retains ordinary slot and caster DC",()=>{
 let b=round(summon({...a,incantesimi:[fire.name,heal.name]}));
 expect(wildfireBondPlan(b,fire,3,{catalog:c})).toMatchObject({fire:true,healing:false,originAllowed:true});
 expect(()=>resolveSpellDamage(b,fire,3,{catalog:c,damageOutcome:"failure",damageRolls:Array(8).fill(3)})).toThrow(/Legame Migliorato/);
 const damage=resolveSpellDamage(b,fire,3,{catalog:c,damageOutcome:"success",damageRolls:Array(8).fill(3),wildfireBondDie:5});expect(damage.total).toBe(14);
 b=merge(b,activateSpell(b,fire,{catalog:c,id:"f",slot:"1",damageOutcome:"failure",damageRolls:Array(8).fill(3),wildfireBondDie:5,wildfireOrigin:"spirit"}));
 expect(b.slot_incantesimi[1].usati).toBe(1);expect(b.turno_gioco.lastSpellDamage.total).toBe(29);expect(wildfireInfo(b).state.last).toMatchObject({spell:fire.name,bonus:5,origin:"spirit"});
 b=round(b);
 const r=resolveSpellHealing(b,heal,1,{catalog:c,healClass:"druid",healTarget:"self",healRoll:4,wildfireBondDie:6});expect(r.amount).toBe(14);
 b=merge(b,activateSpell(b,heal,{catalog:c,id:"h",slot:"0",healClass:"druid",healTarget:"self",healRoll:4,wildfireBondDie:6}));expect(b.pf_attuali).toBe("64");
});
test("Cauterizing flame real death, actual visible entrant and reaction/PB uses",()=>{
 let b=summon(a);
 b=merge(b,createCauterizingFlame(b,{creature:"Orco",position:"Porta",size:"medium",died:true,distance:9,from:"spirit"}));
 b=merge(b,cauterizingFlame(b,{id:1,target:"Me",self:true,visible:true,entered:true,kind:"heal",rolls:[6,5]}));
 expect(b.pf_attuali).toBe("65");expect(b.turno_gioco.reaction).toBe(true);expect(wildfireInfo(b).state).toMatchObject({flameUsed:1,flames:[]});
 expect(()=>cauterizingFlame(b,{id:1,target:"Orco",visible:true,entered:true,kind:"damage",rolls:[3,3]})).toThrow();
 b=merge(b,restGame(b,"lungo"));expect(wildfireInfo(b).state.flameUsed).toBe(0);
});
test("Blazing recovery sacrifices spirit on actual drop to 0, half max HP, once/long and not massive damage",()=>{
 let b=summon(a);expect(wildfireRecoveryAvailable(b)).toBe(true);
 expect(()=>resolveDamageEvent(b,{amount:51,kind:"other",type:"Fuoco",survivalChoice:"wildfire-recovery",wildfireDistance:37})).toThrow();
 const result=resolveDamageEvent(b,{amount:51,kind:"other",type:"Fuoco",survivalChoice:"wildfire-recovery",wildfireDistance:36});
 b=merge(b,result.patch);expect(b.pf_attuali).toBe("40");expect(wildfireInfo(b).state).toMatchObject({spirit:null,recoveryUsed:true});expect(wildfireRecoveryAvailable(b)).toBe(false);
 const massive=resolveDamageEvent(summon(a),{amount:150,kind:"other",type:"Fuoco"});expect(massive.survivalOffer.options.some(r=>r.id==="wildfire-recovery")).toBe(false);
 expect(massive.patch.circolo_fiamma_gioco.spirit).toBeNull();
});

test("Elemental Adept raises the Wildfire Bond damage die and saves the effective bonus",()=>{
 let b=round(summon({...a,incantesimi:[fire.name],talenti:[{nome:"Adepto Elementale",elemento:"fuoco"}]}));
 const opts={catalog:c,id:"f-adept",slot:"1",damageOutcome:"failure",damageRolls:[1,3,3,3,3,3,3,3],wildfireBondDie:1,wildfireOrigin:"spirit"};
 expect(resolveSpellDamage(b,fire,3,opts)).toMatchObject({total:25,onesAdjusted:2,wildfireBond:2,additionalAdeptDice:{wildfire:1}});
 b=merge(b,activateSpell(b,fire,opts));expect(b.turno_gioco.lastSpellDamage.total).toBe(25);expect(wildfireInfo(b).state.last.bonus).toBe(2);
});
