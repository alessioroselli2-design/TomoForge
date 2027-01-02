import {resolveDamageEvent} from "./advancedClassRules";
import {samuraiConscious,samuraiDeathState} from "./samuraiDeath";
import {classIncapacitated} from "./classFeatures";
import {nextRound} from "./characterLivingCards";
import {restGame,changeVitals} from "./characterPlay";
import {resolveDeathSave} from "./deathSaves";
const a={classe:"Guerriero",sottoclasse:"Samurai",livello:18,regolamento:"2014",for:16,des:12,cos:16,sag:12,punti_ferita:80,pf_attuali:5};
test("Samurai actual nonmassive drop to zero, reaction and immediate conscious extra turn, death save then ends",()=>{
 const p=resolveDamageEvent(a,{amount:6,kind:"melee-hit",type:"Tagliente",survivalChoice:"samurai-death"}),b={...a,...p.patch};
 expect(b.pf_attuali).toBe("0");expect(b.turno_gioco.round).toBe(2);expect(samuraiConscious(b)).toBe(true);expect(classIncapacitated(b)).toBe(false);
 const save=resolveDeathSave(b,{roll:10}),c={...b,...save.patch},d={...c,...nextRound(c)};
 expect(samuraiConscious(d)).toBe(false);expect(classIncapacitated(d)).toBe(true);
 const healed={...d,...changeVitals(d,"heal",5)};expect(samuraiDeathState({...healed,...restGame(healed,"lungo")}).used).toBe(false);
 expect(()=>resolveDamageEvent(a,{amount:100,kind:"melee-hit",type:"Tagliente",survivalChoice:"samurai-death"})).toThrow();
});

test('Samurai proficiency offers only new permanent training and languages, gated by class level',()=>{
 const {multiclassComposition}=require('./classFeatures'),{samuraiTrainingOptions,chooseSamuraiTraining}=require('./samuraiDeath'),{trainingGroups}=require('./proficiencyRules');
 const hero={...a,...multiclassComposition([{classe:'Guerriero',livello:3,sottoclasse:'Samurai'},{classe:'Ladro',livello:2}]),competenze:['Storia','Intuizione'],linguaggi:['Comune','Elfico']};
 expect(samuraiTrainingOptions(hero).skills).toEqual(['Intrattenere','Persuasione']);expect(()=>chooseSamuraiTraining(hero,{kind:'skill',name:'Storia'})).toThrow(/non ancora/);expect(()=>chooseSamuraiTraining(hero,{kind:'language',name:'Elvish'})).toThrow(/non ancora/);expect(()=>chooseSamuraiTraining(hero,{kind:'language',name:'gergo ladresco'})).toThrow(/non ancora/);
 const trained={...hero,...chooseSamuraiTraining(hero,{kind:'skill',name:'Persuasione'})};expect(trainingGroups(trained).find(g=>g.label==='Abilità').values).toContain('Persuasione');expect(samuraiTrainingOptions(trained).skills).toEqual([]);expect(()=>chooseSamuraiTraining(trained,{kind:'language',name:'Nanico'})).toThrow();
 const language={...hero,...chooseSamuraiTraining(hero,{kind:'language',name:'Nanico'})};expect(trainingGroups(language).find(g=>g.label==='Linguaggi').values).toContain('Nanico');
});
