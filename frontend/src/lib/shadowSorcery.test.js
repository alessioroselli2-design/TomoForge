import {shadowInfo,shadowDarknessActive,summonHound,houndAction,damageHound,shadowHoundSave,shadowWalk,umbralActive,umbralForm,umbralWall} from "./shadowSorcery";
import {knownSpell,grantedFreeSpell,activateSpell,nextRound} from "./characterLivingCards";
import {resolveDamageEvent} from "./advancedClassRules";
import {terrainMovementCost} from "./movementRules";
const darkness={id:"dark",name:"Oscurità",type:"spell",attributes:{livello:2,tempo_lancio:"1 azione",durata:"10 minuti",concentrazione:"Sì",classi:["Stregone"]}};
const thunder={id:"thunder",name:"Onda Tonante",type:"spell",attributes:{livello:1,tempo_lancio:"1 azione",durata:"Istantanea",concentrazione:"No",classi:["Stregone"],tipi_danno:["tuono"],danno_dadi_verificati:{count:2,sides:8,up:1,fixed:0,mode:"save",saveSuccess:"half"}}};
const catalog={edition:"2014",baseSpells:[darkness,thunder],baseSpellAccess:[{name:darkness.name,spellLevel:2,classes:["sorcerer"]},{name:thunder.name,spellLevel:1,classes:["sorcerer"]}]};
const a={classe:"Stregone",sottoclasse:"Magia delle Ombre",livello:18,regolamento:"2014",car:18,des:14,cos:14,punti_ferita:80,pf_attuali:50,incantesimi:[thunder.name],slot_incantesimi:[{livello:1,totale:4,usati:0,recupero:"lungo"},{livello:2,totale:3,usati:0,recupero:"lungo"}]};
const merge=(a,p)=>({...a,...p}),round=a=>merge(a,nextRound(a));
test("Automatic Darkness and special casting use actual sorcery pool, not slots",()=>{
 expect(knownSpell(a,darkness,{catalog})).toBe(true);
 expect(grantedFreeSpell(a,darkness,{catalog})).toMatchObject({available:9,cost:2});
 const b=merge(a,activateSpell(a,darkness,{catalog,id:"dark",slot:"free",specialCast:true,freeFeature:"sorcery"}));
 expect(shadowInfo(b).points).toBe(16);expect(shadowDarknessActive(b)).toBe(true);expect(b.slot_incantesimi[1].usati).toBe(0);
});
test("Hound uses real initiative, separate HP, target-only attack and saves",()=>{
 let b=merge(a,summonHound(a,{target:"Orco",targetDistance:30,visible:true,position:"Ponte",spawnDistance:9,unoccupied:true,initiative:12}));expect(shadowInfo(b).points).toBe(15);
 expect(shadowInfo(b).state.hounds[0]).toMatchObject({hp:37,temporary:9,initiative:14,remaining:50});
 expect(()=>houndAction(b,{id:1,target:"Goblin",move:0,attack:true,distance:1,natural:15,ac:12,roll:8,save:5,saveModifier:2})).toThrow();
 b=merge(b,houndAction(b,{id:1,target:"Orco",move:0,attack:true,distance:1,natural:15,ac:12,roll:8,save:5,saveModifier:2}));
 expect(shadowInfo(b).state.last).toMatchObject({hit:true,damage:11,prone:true});
 expect(()=>houndAction(b,{id:1,move:0})).toThrow();
 const houndSave={id:1,target:"Orco",distance:1.5,caster:"sorcerer",d1:18,d2:5,modifier:2,advantage:false};
 expect(shadowHoundSave(b,thunder,{catalog,houndSave})).toMatchObject({natural:5,outcome:"failure",total:7,dc:18});
 const cast=activateSpell(b,thunder,{catalog,id:"thunder",slot:"0",houndSave,damageRolls:[5,5]});expect(cast.slot_incantesimi[0].usati).toBe(1);
 b=merge(b,damageHound(b,{id:1,damage:12}));expect(shadowInfo(b).state.hounds[0]).toMatchObject({hp:34,temporary:0});b=merge(b,damageHound(b,{id:1,targetDead:true}));expect(shadowInfo(b).state.hounds).toEqual([]);
});
test("Shadow step and Umbral form have separate actions, real resistance and timer",()=>{
 let b=merge(a,shadowWalk(a,{destination:"Porta",distance:18,originDim:true,targetDim:true,visible:true,unoccupied:true}));
 expect(()=>umbralForm(b,true)).toThrow();b=round(b);b=merge(b,umbralForm(b,true));expect(umbralActive(b)).toBe(true);expect(shadowInfo(b).points).toBe(12);
 expect(resolveDamageEvent(b,{amount:11,kind:"other",type:"Fuoco"}).damage).toBe(5);expect(resolveDamageEvent(b,{amount:11,kind:"other",type:"Forza"}).damage).toBe(11);
 expect(terrainMovementCost(b,{terrain:"normal",distance:3,phasing:true})).toMatchObject({cost:6,benefit:"Forma Umbratile"});
 b=merge(b,umbralWall(b,4));expect(b.pf_attuali).toBe("46");
 for(let i=0;i<10;i++)b=round(b);expect(umbralActive(b)).toBe(false);
});
