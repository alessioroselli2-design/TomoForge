import {racialFeatEligible,racialTalent,elvenAccuracy,dwarvenDodge,secondChance,secondChanceInfo} from "./racialTalentRules";
import {verifiedAdvanceFeats,abilityAdvancePatch} from "./abilityAdvance";
import {checkRollMode,initiativeRecovery,resolveCheck} from "./checkRules";
import {classDefenseTraits} from "./classExtensions";
import {classContext,gameClassContexts} from "./classFeatures";
import {recordClassAttack} from "./combatActions";
import {restGame} from "./characterPlay";
import {trainingGroups} from "./proficiencyRules";
const a={classe:"Guerriero",livello:5,regolamento:"2014",for:16,des:16,cos:14,int:13,sag:15,car:14,punti_ferita:40,pf_attuali:30,bonus_competenza:"+3",velocita:"9 m",equipaggiamento:["Stocco"],competenze:["Atletica"]};
const base={livello:6,punti_ferita:"48",pf_attuali:"38",bonus_competenza:3};
const source={edition:"2014"},w={id:"r",name:"Stocco",source,category:"guerra_mischia",finesse:true,damageDice:"1d8",damageType:"perforante"};
const feats=["Costituzione Infernale","Tempra Nanica","Precisione Elfica","Seconda Possibilità","Agilità Tarchiata","Prodigio"].map((name,i)=>({name,id:"f"+i,source}));
const catalog={edition:"2014",feats,classes:[{name:"Guerriero",source,progression:[{level:5,label:"Attacco Extra"}]}],weapons:[w],tools:[{id:"t",name:"Strumenti da Fabbro",key:"strumenti da fabbro",source}]};
const advance=(race,feat,ability,options={})=>({...a,razza:race,...abilityAdvancePatch({...a,razza:race},base,{name:"Guerriero",level:6,catalog,choice:{mode:"feat",feat,ability,...options}})});
test("Racial feat prerequisites and independent Infernal Constitution defensive traits",()=>{
 expect(verifiedAdvanceFeats({...a,razza:"Tiefling"},catalog).map(r=>r.id)).toEqual(["f0"]);
 expect(racialFeatEligible({razza:"Mezzelfo"},"prodigy")).toBe(true);
 expect(racialFeatEligible({razza:"Mezz’Orco"},"prodigy")).toBe(true);
 expect(()=>advance("Umano","f0","cos")).toThrow();
 const b=advance("Tiefling","f0","cos");expect(b.cos).toBe("15");
 expect(classDefenseTraits(gameClassContexts(b),b).resistance).toEqual(expect.arrayContaining(["freddo","veleno"]));
 expect(checkRollMode(b,{kind:"save",ability:"cos",against:"poison"}).mode).toBe("advantage");
 expect(checkRollMode(b,{kind:"save",ability:"cos",against:"fear"}).mode).toBe("normal");
});
test("Dwarven Fortitude uses actual class Hit Die once when Dodging, Elven Accuracy rerolls one advantage die",()=>{
 const b=advance("Nano delle Colline","f1","cos"),c={...b,...dwarvenDodge(b,{classId:"fighter",roll:6})};
 expect(c.turno_gioco.action).toBe(true);expect(c.dadi_vita_spesi.fighter).toBe(1);expect(c.pf_attuali).toBe("46");
 expect(()=>dwarvenDodge(c,{classId:"fighter",roll:6})).toThrow();
 const d=advance("Elfo dei Boschi","f2","des");
 expect(elvenAccuracy(d,{ability:"des",mode:"advantage",first:5,second:12,replacement:18}).selected).toBe(18);
 expect(()=>elvenAccuracy(d,{ability:"for",mode:"advantage",first:5,second:12,replacement:18})).toThrow();
 const p=recordClassAttack(d,classContext(d),catalog,{weaponId:"r",ability:"des",mode:"melee",roll:"advantage",outcome:"hit",target:"other",nearbyEnemy:false,elfAccuracy:{first:5,second:12,replacement:20}});
 expect(p.turno_gioco.attacks[0]).toMatchObject({outcome:"critical",naturalRoll:20,elvenAccuracy:{selected:20}});
});
test("Second Chance actual reroll replaces hit, consumes reaction and resets on initiative/rest",()=>{
 const b=advance("Halfling","f3","des"),c={...b,...secondChance(b,{target:"A",visible:true,hit:true,raw:4,bonus:3,ac:16})};
 expect(c.seconda_possibilita_gioco.outcome).toBe("miss");expect(c.turno_gioco.reaction).toBe(true);
 expect(secondChanceInfo(c).pool.available).toBe(0);
 expect(secondChanceInfo({...c,...initiativeRecovery(c,[],catalog)}).pool.available).toBe(1);
 expect(secondChanceInfo({...c,...restGame(c,"breve")}).pool.available).toBe(1);
});
test("Squat Nimbleness actual new skill, speed, advantage only on grappling escape; Prodigy grants four independent choices",()=>{
 const b=advance("Nano","f4","des",{racialSkill:"Acrobazia"});expect(b.velocita).toBe("10.5 m");expect(b.competenze).toContain("Acrobazia");
 expect(checkRollMode(b,{kind:"skill",skill:"Acrobazia",grappleEscape:true}).mode).toBe("advantage");
 expect(checkRollMode(b,{kind:"skill",skill:"Acrobazia"}).mode).toBe("normal");
 const c=advance("Umano","f5",undefined,{skillExpertNew:"Percezione",skillExpertMaestria:"Percezione",prodigyTool:"t",prodigyLanguage:"Elfico"});
 expect(c.strumenti).toContain("Strumenti da Fabbro");expect(c.linguaggi).toContain("Elfico");expect(trainingGroups(c).find(x=>x.label==="Maestria").values).toContain("Percezione");
 expect(resolveCheck(c,{kind:"skill",skill:"Percezione",roll:10}).total).toBe(18);
});
