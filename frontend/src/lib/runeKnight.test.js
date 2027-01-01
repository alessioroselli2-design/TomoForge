import {learnRune,inscribeRunes,runeAvailable,runeInfo,runeState,activateRune,giantMight,giantDamage,cloudRune,fireRune,stoneRune,runicShield,giantStature} from "./runeKnight";
import {restGame} from "./characterPlay";
import {nextRound} from "./characterLivingCards";
import {resolveCheck} from "./checkRules";
import {recordClassAttack} from "./combatActions";
import {classContext} from "./classFeatures";
import {resolveDamageEvent} from "./advancedClassRules";
const a={classe:"Guerriero",sottoclasse:"Cavaliere Runico",livello:18,regolamento:"2014",for:16,des:12,cos:16,int:12,sag:12,car:10,punti_ferita:80,pf_attuali:50,equipaggiamento:["Mazza","Anello","Cintura","Guanto","Elmo"]};
const w={id:"m",name:"Mazza",category:"semplice_mischia",damageDice:"1d6",damageType:"contundente",source:{edition:"2014"}},catalog={edition:"2014",classes:[{name:"Guerriero",source:{edition:"2014"},progression:[{level:5,label:"Attacco Extra"}]}],weapons:[w]};
const setup=keys=>{const b=keys.reduce((x,k)=>({...x,...learnRune(x,k)}),a),c={...b,...restGame(b,"lungo")};return {...c,...inscribeRunes(c,{items:keys.map((key,i)=>({key,item:a.equipaggiamento[i]}))})};};
test("Rune selection, actual unique inscription, mastery twice per short rest, Frost check bonus and Hill resistance",()=>{
 const b=setup(["frost","hill","cloud","fire","stone"]);expect(runeAvailable(b,"frost")).toBe(2);
 const c={...b,...activateRune(b,"frost")};expect(resolveCheck(c,{kind:"save",ability:"cos",roll:10}).total).toBe(21);
 const d={...c,...nextRound(c)},e={...d,...activateRune(d,"hill")};expect(resolveDamageEvent(e,{amount:21,kind:"other",type:"Tagliente"}).damage).toBe(10);
 const f={...e,...restGame(e,"breve")};expect(runeAvailable(f,"frost")).toBe(2);expect(runeState({...f,...restGame(f,"lungo")}).inscribed).toEqual([]);
});
test("Giant Might PB uses, Strength advantage, crit damage dice, stature",()=>{
 const b={...a,...giantMight(a,{room:true})},r=resolveCheck(b,{kind:"ability",ability:"for",roll:2,second:14});expect(r.die).toBe(14);
 const c={...b,...recordClassAttack(b,classContext(b),catalog,{weaponId:w.id,mode:"melee",roll:"normal",outcome:"critical",target:"other",nearbyEnemy:false})};
 const p=giantDamage(c,{index:0,rolls:[10,8]});expect(p.turno_gioco.runeGiantDamage.damage).toBe(18);expect(()=>giantDamage({...c,...p},{index:0,rolls:[10,8]})).toThrow();
 expect(giantStature(a,{rolls:[1,2,3]}).rune_gioco.growth).toBe(6);
});
test("Cloud reaction same roll redirects, Fire hit actual save, Stone and Runic Shield actual reactions",()=>{
 const b=setup(["cloud","fire","stone"]),p=cloudRune(b,{attacker:"Orco",original:"Amico",target:"B",distance:9,originalDistance:9,visible:true,hit:true,natural:10,attackBonus:5,ac:17});expect(p.rune_gioco.lastCloud.outcome).toBe("miss");
 const c={...b,...recordClassAttack(b,classContext(b),catalog,{weaponId:w.id,mode:"melee",roll:"normal",outcome:"hit",target:"other",nearbyEnemy:false})};
 expect(fireRune(c,{index:0,target:"A",rolls:[2,3],save:10}).rune_gioco.effects[0].target).toBe("A");
 expect(stoneRune(b,{target:"A",distance:9,visible:true,endTurn:true,save:10,immune:false}).rune_gioco.effects[0].key).toBe("stone");
 expect(runicShield(b,{target:"A",distance:18,visible:true,other:true,hit:true,newRoll:1,modifier:5,ac:12}).rune_gioco.lastShield.outcome).toBe("miss");
});

test("a gained Rune Knight class level allows exactly one replacement without erasing today's inscription",()=>{
 const {runeReplacementGrant,runeReplacementOptions,replaceRune}=require("./runeKnight");
 let b=setup(["cloud","fire"]);b={...b,livello:19,...runeReplacementGrant(b,{...b,livello:19})};
 expect(runeReplacementOptions(b)).toMatchObject({from:["cloud","fire"],to:expect.arrayContaining(["stone","hill"])});
 const p=replaceRune(b,{from:"cloud",to:"hill"});b={...b,...p};
 expect(runeState(b)).toMatchObject({learned:["hill","fire"],retired:["cloud"],inscribed:[{key:"cloud",item:"Mazza"},{key:"fire",item:"Anello"}]});
 expect(runeAvailable(b,"cloud")).toBe(2);expect(runeAvailable(b,"hill")).toBe(0);
 expect(()=>replaceRune(b,{from:"fire",to:"stone"})).toThrow(/non disponibile/);
 b={...b,...restGame(b,"lungo")};expect(runeState(b)).toMatchObject({learned:["hill","fire"],retired:[],inscribed:[]});
 expect(runeAvailable(b,"cloud")).toBe(0);
 const multi={...a,livello:10,sottoclasse:"Cavaliere Runico",livelli_classi:[{classe:"Guerriero",livello:7,sottoclasse:"Cavaliere Runico"},{classe:"Ladro",livello:3,sottoclasse:"Furfante"}]};
 expect(runeReplacementGrant(multi,{...multi,livello:11,livelli_classi:[multi.livelli_classi[0],{...multi.livelli_classi[1],livello:4}]})).toEqual({});
 expect(runeReplacementGrant(multi,{...multi,livello:11,livelli_classi:[{...multi.livelli_classi[0],livello:8},multi.livelli_classi[1]]})).toEqual({runa_sostituzione_livello:8});
 expect(giantStature(a,{rolls:[1,2,3]}).rune_gioco).toMatchObject({growth:6,growthUnit:"cm"});
});

test("Rune Knight grants smith tools and Giant language automatically from its own level three",()=>{
 const {knownToolKeys,trainingGroups}=require("./proficiencyRules");
 const b={...a,livello:3};expect(knownToolKeys(b)).toContain("strumenti da fabbro");
 expect(trainingGroups(b).find(r=>r.label==="Linguaggi").values).toContain("Gigante");
 expect(trainingGroups(b).find(r=>r.label==="Strumenti").values).toContain("Strumenti da Fabbro");
});
