import {tashaSorceryInfo,tashaBonusList,tashaOriginKnown,tashaReplacementOptions,replaceTashaSpell,psionicGrant,startTelepathy,revealFlesh,warpImplosion,createBastion,spendBastionDice,startTrance,tranceActive,clockworkCavalcade,restoreBalance,escapeFlesh} from "./tashaSorcery";
import {knownSpell,grantedFreeSpell,activateSpell,nextRound,addCondition} from "./characterLivingCards";
import {spellClassCandidates} from "./classFeatures";
import {resolveDamageEvent} from "./advancedClassRules";
import {resolveCheck} from "./checkRules";
import {restGame} from "./characterPlay";
const a={classe:"Stregone",sottoclasse:"Mente Aberrante",livello:18,regolamento:"2014",car:18,for:12,des:14,cos:14,sag:12,int:12,punti_ferita:80,pf_attuali:50,slot_incantesimi:[{livello:1,totale:4,usati:0,recupero:"lungo"},{livello:2,totale:3,usati:0,recupero:"lungo"}]};
const clock={...a,sottoclasse:"Anima Meccanica"};
const noMaterial={verbal:true,somatic:true,material:false,materialExempt:true};
const spell=(name,level,school,classes,profile=noMaterial)=>({id:name,name,type:"spell",attributes:{livello:level,tempo_lancio:"1 azione",durata:"Istantanea",concentrazione:"No",classi:classes,scuola:school,casting_components_verified:profile}});
const hadar=spell("Braccia di Hadar",1,"Invocazione",["Warlock"]),whispers=spell("Sussurri Dissonanti",1,"Ammaliamento",["Bardo"]),mind=spell("Scheggia della Mente",0,"Ammaliamento",["Stregone"]),charm=spell("Charme su Persone",1,"Ammaliamento",["Stregone","Mago"]),alarm=spell("Allarme",1,"Abiurazione",["Mago"]),shield=spell("Scudo",1,"Abiurazione",["Mago","Stregone"]),consumable=spell("Consumo",1,"Divinazione",["Mago"],{verbal:true,somatic:true,material:true,materialExempt:false,materialConsumed:true}),expensive=spell("Costoso",1,"Divinazione",["Mago"],{verbal:true,somatic:true,material:true,materialExempt:false,materialConsumed:false});
const cards=[hadar,whispers,mind,charm,alarm,shield,consumable,expensive];
const access=(c,sub)=>({id:sub,name:c.name,parent:"Stregone",subclass:sub,spellLevel:c.attributes.livello,classLevel:1,mode:"prepared",originBonus:true,source:{title:"Tasha",edition:"2014",verification:"owner_table_visual_20261231"}});
const classes={Warlock:"warlock",Bardo:"bard",Stregone:"sorcerer",Mago:"wizard"};
const catalog={edition:"2014",baseSpells:cards,baseSpellAccess:cards.map(c=>({name:c.name,spellLevel:c.attributes.livello,classes:c.attributes.classi.map(v=>classes[v])})),spellAccess:[access(hadar,"Mente Aberrante"),access(whispers,"Mente Aberrante"),access(mind,"Mente Aberrante"),access(alarm,"Anima Meccanica")]};
const merge=(a,p)=>({...a,...p}),round=a=>merge(a,nextRound(a));
test("Verified origin table grants extra spells without ordinary choice; replacement uses same level, school, class progression and removes original",()=>{
 expect(tashaBonusList(a,catalog)).toHaveLength(3);expect(knownSpell(a,hadar,{catalog})).toBe(true);
 expect(spellClassCandidates(a,hadar,1,{catalog}).map(c=>c.id)).toEqual(["sorcerer"]);
 expect(tashaOriginKnown(a,alarm,{catalog})).toBe(false);expect(tashaOriginKnown(clock,alarm,{catalog})).toBe(true);
 expect(tashaReplacementOptions(a,hadar.name,catalog).map(c=>c.name)).toContain(charm.name);
 expect(tashaReplacementOptions(clock,alarm.name,catalog).map(c=>c.name)).toContain(shield.name);
 expect(tashaReplacementOptions(a,hadar.name,catalog).map(c=>c.name)).not.toContain(shield.name);
 const b=merge(a,replaceTashaSpell(a,{original:hadar.name,name:charm.name},catalog));
 expect(knownSpell(b,hadar,{catalog})).toBe(false);expect(knownSpell(b,charm,{catalog})).toBe(true);
 expect(()=>replaceTashaSpell(b,{original:whispers.name,name:consumable.name},catalog)).toThrow();
 expect(tashaReplacementOptions({...b,livello:19},whispers.name,catalog).map(c=>c.name)).toContain(consumable.name);
 expect(tashaBonusList(a,{...catalog,spellAccess:catalog.spellAccess.map(r=>({...r,source:{...r.source,verification:"heading_only"}}))})).toEqual([]);
});
test("Real psionic cast pays exactly spell level in points, no slot; consumed material is not waived",()=>{
 expect(grantedFreeSpell(a,hadar,{catalog})).toMatchObject({available:18,cost:1,psionic:true,componentVerified:true});
 let b=merge(a,activateSpell(a,hadar,{catalog,id:"a",slot:"free",specialCast:true,freeFeature:"sorcery"}));expect(tashaSorceryInfo(b).points).toBe(17);expect(b.slot_incantesimi[0].usati).toBe(0);
 b=merge(a,replaceTashaSpell(a,{original:hadar.name,name:consumable.name},catalog));
 expect(()=>activateSpell(b,consumable,{catalog,id:"c",slot:"free",specialCast:true,freeFeature:"sorcery"})).toThrow(/consuma/);
 expect(tashaSorceryInfo(merge(b,activateSpell(b,consumable,{catalog,id:"c",slot:"free",specialCast:true,freeFeature:"sorcery",psionicMaterialSupplied:true}))).points).toBe(17);
 b=merge(a,replaceTashaSpell(a,{original:hadar.name,name:expensive.name},catalog));expect(psionicGrant(b,expensive,{catalog})).toMatchObject({componentVerified:true,consumed:false});
 expect(tashaSorceryInfo(merge(b,activateSpell(b,expensive,{catalog,id:"e",slot:"free",specialCast:true,freeFeature:"sorcery"}))).points).toBe(17);
});
test("Telepathy actual range and duration, psychic resistance and saving advantage, bodily options and cost",()=>{
 let b=merge(a,startTelepathy(a,{target:"Alleato",distance:9,language:"Comune"}));expect(tashaSorceryInfo(b).state.telepathy).toMatchObject({range:6,remaining:180});
 b=round(b);expect(tashaSorceryInfo(b).state.telepathy.remaining).toBe(179);
 expect(resolveDamageEvent(b,{amount:11,kind:"other",type:"Psichico"}).damage).toBe(5);
 expect(resolveCheck(b,{kind:"save",ability:"sag",roll:2,second:16,against:"fear"}).selected).toBe(16);
 b=merge(b,revealFlesh(b,["flight","swim","flexible"]));expect(tashaSorceryInfo(b)).toMatchObject({points:15,state:{revelation:{remaining:100,options:["flight","swim","flexible"]}}});
 expect(()=>revealFlesh(a,["flight","flight"])).toThrow();
 b=merge(b,addCondition(b,{id:"grab",name:"Afferrato",mode:"manual"}));
 b=merge(b,escapeFlesh(b,{effect:"grab",distance:1.5}));expect(b.effetti_attivi.some(x=>x.id==="grab")).toBe(false);
});
test("Implosion uses actual 3d10 shared roll and creature saves, free first then 5 points",()=>{
 let b=merge(a,warpImplosion(a,{destination:"Porta",distance:36,visible:true,unoccupied:true,rolls:[7,7,9],targets:[{target:"Orco",distance:9,mode:"normal",d1:1,modifier:3},{target:"Gnoll",distance:1,mode:"normal",d1:20,modifier:3}]}));
 expect(tashaSorceryInfo(b).points).toBe(18);expect(tashaSorceryInfo(b).state.last.results).toEqual([{target:"Orco",total:4,success:false,damage:23,pull:true},{target:"Gnoll",total:23,success:true,damage:11,pull:false}]);b=round(b);
 b=merge(b,warpImplosion(b,{destination:"Porta",distance:30,visible:true,unoccupied:true,rolls:[1,1,1],targets:[]}));expect(tashaSorceryInfo(b).points).toBe(13);
});
test("Bastion dice and damage pipeline, balance reaction, Trance floor and actual timer",()=>{
 let b=merge(clock,createBastion(clock,{self:true,dice:3}));expect(tashaSorceryInfo(b).points).toBe(15);
 const hit=resolveDamageEvent(b,{amount:13,kind:"other",type:"Fuoco",clockWardDice:[4,3]});expect(hit.damage).toBe(6);b=merge(b,hit.patch);expect(tashaSorceryInfo(b).state.ward.dice).toBe(1);
 expect(()=>spendBastionDice(b,{self:false,target:"Altro",damage:3,rolls:[2]})).toThrow();
 b=round(b);b=merge(b,startTrance(b));expect(tranceActive(b)).toBe(true);expect(resolveCheck(b,{kind:"ability",ability:"car",roll:2}).die).toBe(10);
 const check=resolveCheck(b,{kind:"ability",ability:"car",roll:4,externalMode:"disadvantage",clockBalance:true});expect(check.rollRule.mode).toBe("normal");expect(check.patch.turno_gioco.reaction).toBe(true);b=merge(b,check.patch);expect(tashaSorceryInfo(b).state.balanceUsed).toBe(1);
 expect(()=>restoreBalance(b,{self:true,mode:"advantage",beforeRoll:true})).toThrow();
 for(let i=0;i<10;i++)b=round(b);expect(tranceActive(b)).toBe(false);
 b=merge(b,restGame(b,"lungo"));expect(tashaSorceryInfo(b).state).toMatchObject({ward:null,balanceUsed:0,tranceUsed:false});
});
test("Clockwork Cavalcade enforces one use/long rest, a real 100 HP budget and verified 6th-level spell ceiling",()=>{
 expect(()=>clockworkCavalcade(clock,{selfHeal:30,allies:[{target:"Altro",inside:true,amount:71}]},catalog)).toThrow();
 let b=merge(clock,clockworkCavalcade(clock,{selfHeal:10,allies:[{target:"Altro",inside:true,amount:90}],repairs:[{name:"Porta",entirelyInside:true}],otherEffects:[{target:"Altro",inside:true,name:alarm.name}]},catalog));
 expect(b.pf_attuali).toBe("60");expect(tashaSorceryInfo(b).state.last.ended).toEqual([{target:"Altro",name:alarm.name}]);
 b=round(b);b=merge(b,clockworkCavalcade(b,{selfHeal:0},catalog));expect(tashaSorceryInfo(b).points).toBe(11);
});
test("Tides applies real advantage before check and respects disadvantage cancellation",()=>{
 let b={...a,sottoclasse:"Magia Selvaggia"};
 const result=resolveCheck(b,{kind:"ability",ability:"car",roll:2,second:16,tides:true});expect(result.die).toBe(16);expect(result.patch.magia_selvaggia_stregone_gioco.tidesUsed).toBe(true);
 const canceled=resolveCheck(b,{kind:"ability",ability:"car",roll:5,tides:true,externalMode:"disadvantage"});expect(canceled.die).toBe(5);expect(canceled.rollRule.mode).toBe("normal");
});

test("Tides on actual weapon attack and Clockwork minimum natural d20; balance preserves both action and reaction",()=>{
 const {recordClassAttack,attackLedger}=require("./combatActions"),{classContext}=require("./classFeatures"),{sandboxCharacter}=require("./classSandbox");
 const wc={edition:"2014",classes:[{name:"Stregone",source:{title:"Manuale del Giocatore",edition:"2014",page:100},progression:[{level:1,label:"Incantesimi"}]}],weapons:[{id:"Dagger",name:"Pugnale",source:{title:"Manuale del Giocatore",edition:"2014",page:149},category:"semplice_mischia",finesse:true,thrown:true,twoHanded:false,damageDice:"1d4",damageType:"perforante"}]};
 const strike=(attrs,extra)=>merge(attrs,recordClassAttack(attrs,classContext(attrs),wc,{weaponId:"Dagger",mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false,...extra}));
 let w={...sandboxCharacter("Stregone",18),sottoclasse:"Magia Selvaggia"};
 w=strike(w,{tides:true,naturalRoll:"1",tidesSecond:"20"});expect(attackLedger(w)[0]).toMatchObject({outcome:"critical",roll:"advantage"});expect(w.magia_selvaggia_stregone_gioco.tidesUsed).toBe(true);
 let c={...sandboxCharacter("Stregone",18),sottoclasse:"Anima Meccanica"};c=merge(c,startTrance(c));
 c=strike(c,{naturalRoll:"1",roll:"disadvantage",clockBalance:true});
 expect(attackLedger(c)[0]).toMatchObject({outcome:"hit",roll:"normal"});
 expect(c.turno_gioco).toMatchObject({action:true,reaction:true});expect(tashaSorceryInfo(c).state.balanceUsed).toBe(1);
});
test("Actual spell attack separately selects Tides dice and Trance counts 1 as 10",()=>{
 const {spellAttackAugment}=require("./characterLivingCards");
 const bolt={...spell("Dardo di Fuoco",0,"Invocazione",["Stregone"]),attributes:{...spell("Dardo di Fuoco",0,"Invocazione",["Stregone"]).attributes,attacco_incantesimo:"ranged",bersagli_massimi:1,bersagli_solo_creature:true,danno_dadi_verificati:{count:1,sides:10,up:0,fixed:0,mode:"attack"}}};
 const c={...catalog,baseSpells:[...cards,bolt],baseSpellAccess:[...catalog.baseSpellAccess,{name:bolt.name,spellLevel:0,classes:["sorcerer"]}]};
 const w={...a,sottoclasse:"Magia Selvaggia",trucchetti:[bolt.name]},t=merge({...clock,trucchetti:[bolt.name]},startTrance({...clock,trucchetti:[bolt.name]}));
 const q=spellAttackAugment(w,bolt,0,{catalog:c,spellAugment:{caster:"sorcerer",target:"Orco",natural:1,second:20,mode:"normal",ac:12,tides:true}});
 expect(q.outcome).toBe("critical");expect(q.patch.magia_selvaggia_stregone_gioco.tidesUsed).toBe(true);
 const r=spellAttackAugment(t,bolt,0,{catalog:c,spellAugment:{caster:"sorcerer",target:"Orco",natural:1,mode:"normal",ac:18}});
 expect(r.event.natural).toBe(10);expect(r.outcome).toBe("hit");
});
