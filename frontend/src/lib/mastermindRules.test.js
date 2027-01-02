import {mastermindState,mastermindGamingOptions,chooseMastermindTraining,mastermindMimic,mastermindHelp,insightfulManipulator,mastermindMisdirection,soulOfDeceit} from "./mastermindRules";
import {knownToolKeys,trainingGroups} from "./proficiencyRules";
import {resolveCheck} from "./checkRules";
import {resolveDamageEvent} from "./advancedClassRules";
const a={classe:"Ladro",sottoclasse:"Pianificatore",livello:17,regolamento:"2014",for:10,des:18,cos:14,int:12,sag:16,car:14,punti_ferita:100,pf_attuali:50,linguaggi:["Comune"],strumenti:["Set di Dadi"],competenze_abilita:["Inganno"]};
const source={edition:"2014"},catalog={edition:"2014",tools:[{id:"cards",key:"carte da gioco",name:"Carte da Gioco",source}]};
test("Master of Intrigue automatic disguise and forgery, one new game and two new distinct languages",()=>{
 expect(knownToolKeys(a)).toEqual(expect.arrayContaining(["trucchi per il camuffamento","arnesi da falsario"]));
 expect(mastermindGamingOptions(a,catalog).map(r=>r.id)).not.toContain("dice");
 const p=chooseMastermindTraining(a,{game:"cards",languages:["Elfico","Nanico"]},catalog),b={...a,...p};
 expect(p.linguaggi).toEqual(["Comune","Elfico","Nanico"]);expect(trainingGroups(b).find(r=>r.label==="Strumenti").values).toContain("Carte da Gioco");
 expect(resolveCheck(b,{kind:"tool",tool:"cards",ability:"des",roll:10},[],null,catalog).parts.some(r=>r.label==="Competenza")).toBe(true);
 expect(()=>chooseMastermindTraining(b,{game:"dragonchess",languages:["Goblin","Orchesco"]},catalog)).toThrow();
 expect(()=>chooseMastermindTraining(a,{game:"cards",languages:["Comune","Elfico"]},catalog)).toThrow();
 expect(()=>mastermindMimic(a,{target:"A",language:"Elfico",heard:true,seconds:60})).toThrow();
 expect(mastermindMimic(b,{target:"A",language:"Elfico",heard:true,seconds:60}).pianificatore_gioco.lastMimic.target).toBe("A");
});
test("Master of Tactics actual Help attack within 9 m using bonus or action, does not invent ally roll",()=>{
 const input={kind:"attack",ally:"Alleato",target:"Orco",distance:9,seenOrHeard:true,action:"bonus"};const p=mastermindHelp(a,input);
 expect(p.turno_gioco.bonus).toBe(true);expect(p.pianificatore_gioco.lastHelp).toMatchObject({ally:"Alleato",target:"Orco",advantage:true});
 expect(()=>mastermindHelp(a,{...input,seenOrHeard:false})).toThrow();expect(()=>mastermindHelp({...a,...p},input)).toThrow();expect(mastermindHelp(a,{kind:"check",ally:"Alleato",canHelp:true,action:"action"}).turno_gioco.action).toBe(true);
});
test("Insightful Manipulator two distinct comparisons after real 60 seconds outside combat",()=>{
 const input={target:"A",seconds:60,observed:true,first:"int",second:"levels",firstResult:"higher",secondResult:"lower"};
 expect(insightfulManipulator(a,input).pianificatore_gioco.lastManipulator.comparisons).toHaveLength(2);expect(()=>insightfulManipulator(a,{...input,seconds:59})).toThrow();expect(()=>insightfulManipulator(a,{...input,second:"int"})).toThrow();
});
test("Misdirection uses real creature granting cover and reaction; redirects damage before it applies",()=>{
 const input={target:"Creatura",distance:1.5,grantingCover:true,targeted:true};expect(mastermindMisdirection(a,input).turno_gioco.reaction).toBe(true);
 expect(()=>mastermindMisdirection(a,{...input,grantingCover:false})).toThrow();
 const resolved=resolveDamageEvent(a,{amount:19,kind:"melee-hit",reaction:"mastermind-misdirection",misdirectionTarget:"Creatura",misdirectionDistance:1.5,misdirectionCover:true,misdirectionTargeted:true});
 expect(resolved.damage).toBe(0);expect(resolved.patch).toMatchObject({turno_gioco:{reaction:true},pianificatore_gioco:{lastMisdirection:{target:"Creatura"}}});expect(resolved.patch).not.toHaveProperty("pf_attuali");
});
test("Soul of Deceit actual mind-reading consent, false thoughts contested, truthful indicator and compulsion immunity",()=>{
 expect(soulOfDeceit(a,{kind:"mind"}).pianificatore_gioco.lastSoul.readingAllowed).toBe(false);expect(soulOfDeceit(a,{kind:"mind",allowRead:true}).pianificatore_gioco.lastSoul.readingAllowed).toBe(true);
 expect(soulOfDeceit(a,{kind:"truth",appearTruthful:true}).pianificatore_gioco.lastSoul.appearsTruthful).toBe(true);expect(soulOfDeceit(a,{kind:"compulsion"}).pianificatore_gioco.lastSoul.compelled).toBe(false);
 expect(soulOfDeceit(a,{kind:"false-thoughts",target:"A",opposingInsight:10,roll:20}).pianificatore_gioco.lastSoul.success).toBe(true);expect(soulOfDeceit(a,{kind:"false-thoughts",target:"A",opposingInsight:99,roll:20}).pianificatore_gioco.lastSoul.success).toBe(false);expect(mastermindState(a).training).toBeNull();
});
