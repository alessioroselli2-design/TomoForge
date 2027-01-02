import {monkSpokenLanguages,monkTimelessBody} from './monkPassiveRules';
import {multiclassComposition} from './classFeatures';
import {trainingGroups} from './proficiencyRules';
import {observantLanguages} from './socialFeats';
import {restGame,gameVitals} from './characterPlay';
import {exhaustionLevelPatch} from './exhaustionRules';

const make=(monk,fighter=1)=>({...multiclassComposition([
 {classe:'Guerriero',livello:fighter,sottoclasse:fighter>=3?'Campione':''},
 {classe:'Monaco',livello:monk,sottoclasse:'Via della Mano Aperta'}
]),for:14,des:16,cos:14,sag:16,punti_ferita:'101',pf_attuali:'80',indebolimento:'3',linguaggi:['Comune','Elfico']});

test('Lingua del Sole e della Luna uses the actual Monk class level and does not create literacy or selectable language proficiency',()=>{
 const low=make(12,5),high=make(13,1);
 expect(monkSpokenLanguages(low)).toBe(false);expect(monkSpokenLanguages(high)).toBe(true);
 expect(trainingGroups(low).find(g=>g.label==='Lingue parlate (Ki)')).toBeUndefined();
 expect(trainingGroups(high).find(g=>g.label==='Lingue parlate (Ki)').values[0]).toMatch(/Non conferisce lettura o scrittura/);
 expect(observantLanguages(high)).toEqual(['Comune','Elfico']);
 expect(high.linguaggi).toEqual(['Comune','Elfico']);
 expect(monkSpokenLanguages({...high,regolamento:'2024'})).toBe(false);
});

test('Corpo Senza Tempo meets nutritional requirements only at Monk 15, after a long rest, without a false food confirmation',()=>{
 const low=make(14,3),high=make(15,1);
 expect(monkTimelessBody(low)).toBe(false);expect(monkTimelessBody(high)).toBe(true);
 expect(monkTimelessBody({...high,regolamento:'2024'})).toBe(false);
 expect(restGame(low,'lungo',[],{foodAndWater:false}).indebolimento).toBeUndefined();
 expect(restGame(high,'lungo',[],{foodAndWater:false}).indebolimento).toBe('2');
 expect(restGame(high,'breve',[],{foodAndWater:false}).indebolimento).toBeUndefined();
 expect(restGame(high,'lungo',[],{foodAndWater:true}).indebolimento).toBe('2');
 const exhausted={...high,...exhaustionLevelPatch(high,4)};
 const restored={...exhausted,...restGame(exhausted,'lungo')};
 expect(gameVitals(restored)).toMatchObject({current:101,max:101});
 expect(restored.indebolimento).toBe('3');
});

test('Monk 15 prevents the actual positive magical aging surge, without blocking a distinct rejuvenation event or using total level',()=>{
 const {wildCastOpportunity,resolveWildSurge,resolveWildEffect,wildSorceryInfo}=require('./wildSorcery');
 const spell={id:'thunder',name:'Onda Tonante',type:'spell',attributes:{livello:1,tempo_lancio:'1 azione',durata:'Istantanea',concentrazione:'No',classi:['Stregone']}};
 const catalog={edition:'2014',baseSpells:[spell],baseSpellAccess:[{name:spell.name,spellLevel:1,classes:['sorcerer']}]};
 const trigger=monk=>{
  const a={...multiclassComposition([{classe:'Stregone',livello:3,sottoclasse:'Magia Selvaggia'},{classe:'Monaco',livello:monk,sottoclasse:'Via della Mano Aperta'}]),car:16,des:16,sag:16,punti_ferita:100,pf_attuali:100,incantesimi:[spell.name]};
  const b={...a,...wildCastOpportunity(a,spell,1,{catalog})};return {...b,...resolveWildSurge(b,{kind:'check',check:1,first:35})};
 };
 const high=trigger(15),low=trigger(14);
 expect(wildSorceryInfo({...high,...resolveWildEffect(high,{die:8,age:30},{catalog})}).state).toMatchObject({age:30,lastEffect:{age:30,agingPrevented:true},awaiting:null});
 expect(wildSorceryInfo({...low,...resolveWildEffect(low,{die:8,age:30},{catalog})}).state.age).toBe(38);
 expect(wildSorceryInfo({...high,...resolveWildEffect(high,{die:3,age:30},{catalog})}).state.age).toBe(27);
});
