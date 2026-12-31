import {startHearth,hearthActive,hiddenPath,hiddenPathsInfo,dreamWalkerPlan,dreamState} from "./dreamDruid";
import {resolveCheck,passiveSkillCheck} from "./checkRules";
import {restGame} from "./characterPlay";
import {activateSpell,grantedFreeSpell,spellCastBlock} from "./characterLivingCards";
import {applyClassFeature,featurePool,classFeatures} from "./classFeatures";
const a={classe:"Druido",sottoclasse:"Circolo dei Sogni",livello:14,regolamento:"2014",des:14,for:10,cos:14,int:12,sag:18,car:10,punti_ferita:60,pf_attuali:50,slot_incantesimi:[{livello:5,totale:2,usati:0,recupero:"lungo"}]};
const source={edition:"2014"},dream={id:"dream",name:"Sogno",type:"spell",attributes:{livello:5,tempo_lancio:"1 minuto",durata:"8 ore",concentrazione:"No"}};
const circle={id:"circle",name:"Cerchio di Teletrasporto",type:"spell",attributes:{livello:5,tempo_lancio:"1 minuto",durata:"1 round",concentrazione:"No"}};
const catalog={edition:"2014",classes:[{name:"Druido",source,progression:[]}],baseSpells:[dream,circle],baseSpellAccess:[{name:dream.name,spellLevel:5,classes:["wizard"]},{name:circle.name,spellLevel:5,classes:["wizard"]}]};
test("Hearth begins with actual rest and grants +5 stealth/perception only until rest completed",()=>{
 const b={...a,...startHearth(a,{name:"Bosco",touched:true,startingRest:true,selfDistance:3})};
 expect(resolveCheck(b,{kind:"skill",skill:"Furtività",roll:10}).total).toBe(17);
 expect(passiveSkillCheck(b,"Percezione").total).toBe(19);
 expect(resolveCheck(b,{kind:"skill",skill:"Atletica",roll:10}).total).toBe(10);
 expect(hearthActive({...b,...restGame(b,"breve")})).toBeNull();
});
test("Hidden Paths self bonus or ally action uses Wisdom shared pool, verifies destination",()=>{
 const b={...a,...hiddenPath(a,{target:"self",destination:"Albero",meters:18,visible:true,unoccupied:true})};
 expect(b.turno_gioco.bonus).toBe(true);expect(hiddenPathsInfo(b).pool.available).toBe(3);
 const p=hiddenPath(b,{target:"ally",name:"A",destination:"Pietra",meters:9,visible:true,unoccupied:true,touched:true,willing:true});expect(p.turno_gioco.action).toBe(true);
 expect(()=>hiddenPath(a,{target:"ally",name:"A",destination:"Pietra",meters:10,visible:true,unoccupied:true,touched:true,willing:true})).toThrow();
});
test("Dream Walker only after short rest, free actual verified cast and long rest location for teleportation circle",()=>{
 const long={...a,...restGame(a,"lungo",[],{dreamRestLocation:"Bosco",dreamRestPlane:"Materiale"})};
 const b={...long,...restGame(long,"breve")};
 expect(grantedFreeSpell(b,dream,{catalog}).available).toBe(1);
 expect(spellCastBlock(b,dream,{catalog,completedLongCast:true})).toMatch(/solo attraverso/);
 const opts={id:"dream-cast",catalog,slot:"free",specialCast:true,freeFeature:"dream-walker",completedLongCast:true};
 const p=activateSpell(b,dream,opts);expect(p.slot_incantesimi).toBeUndefined();expect(p.turno_gioco.round).toBe(11);
 expect(dreamState({...b,...p}).lastWalker.spell).toBe("Sogno");expect(dreamWalkerPlan({...b,...p},dream,{catalog}).pool.available).toBe(0);
 expect(()=>activateSpell(b,circle,{...opts,dreamCurrentPlane:"Astrale"})).toThrow(/stesso piano/);
 expect(activateSpell(b,circle,{...opts,dreamCurrentPlane:"Materiale"}).sogni_druido_gioco.lastWalker.destination).toBe("Bosco");
});
test("Balm external target requires actual range, visible creature and real dice",()=>{
 const f=classFeatures(a).find(f=>f.id==="dreams-balm");
 expect(()=>applyClassFeature(a,"dreams-balm",{target:"ally",dice:2,amount:7})).toThrow();
 const p=applyClassFeature(a,"dreams-balm",{target:"ally",dice:2,amount:7,allyName:"A",allyDistance:36,allyVisible:true});
 expect(p.ultimo_soccorso_classe).toMatchObject({target:"A",amount:7,temporary:2});expect(featurePool({...a,...p},f).available).toBe(12);
});
