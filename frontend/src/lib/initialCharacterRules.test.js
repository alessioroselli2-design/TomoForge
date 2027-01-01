import {fixedCharacterHitPoints,initialCharacterRules} from './initialCharacterRules';
import {CLASS_NAMES,multiclassComposition} from './classFeatures';

test('all thirteen classes have automatic maximum, initial dice and proficiency at level one',()=>{
 const dice=[12,8,8,8,10,8,10,10,8,6,8,6,8];
 CLASS_NAMES.forEach((classe,i)=>expect(initialCharacterRules({classe,livello:1,cos:14})).toMatchObject({bonus_competenza:'+2',dadi_vita:`1d${dice[i]}`,punti_ferita:String(dice[i]+2),pf_attuali:String(dice[i]+2)}));
});
test('level one draconic, hill dwarf and Tough bonuses derive only when maximum is missing',()=>{
 const a={classe:'Stregone',sottoclasse:'Discendenza Draconica',livello:1,cos:14,car:16,razza:'Nano',sottorazza:'Nano delle Colline',talenti:['Robusto']};
 expect(initialCharacterRules(a)).toMatchObject({punti_ferita:'12',pf_attuali:'12',cd_incantesimi:'13',bonus_attacco_incantesimi:'+5',slot_incantesimi:[{livello:1,totale:2,usati:0,recupero:'lungo'}]});
 expect(initialCharacterRules({...a,punti_ferita:'18',pf_attuali:'0',bonus_competenza:'+3',dadi_vita:'1d8',slot_incantesimi:[{livello:1,totale:5,usati:2}]})).not.toHaveProperty('punti_ferita');
 const explicit=initialCharacterRules({...a,punti_ferita:'18',pf_attuali:'0',bonus_competenza:'+3',dadi_vita:'1d8',slot_incantesimi:[{livello:1,totale:5,usati:2}]});
 ['pf_attuali','bonus_competenza','dadi_vita','slot_incantesimi'].forEach(key=>expect(explicit).not.toHaveProperty(key));
});
test('higher levels derive per-class dice and separate ordinary/pact slots but no guessed maximum',()=>{
 const a={...multiclassComposition([{classe:'Mago',livello:5,sottoclasse:''},{classe:'Warlock',livello:3,sottoclasse:''}]),cos:14,int:18,car:16};delete a.bonus_competenza;delete a.dadi_vita;
 const p=initialCharacterRules(a);expect(p).toMatchObject({bonus_competenza:'+3',dadi_vita:'5d6 + 3d8',slot_incantesimi:[{livello:1,totale:4,recupero:'lungo'},{livello:2,totale:3,recupero:'lungo'},{livello:3,totale:2,recupero:'lungo'},{livello:2,totale:2,recupero:'breve',origine:'tf:pact'}]});
 expect(p).not.toHaveProperty('punti_ferita');expect(p).not.toHaveProperty('pf_attuali');expect(p).not.toHaveProperty('cd_incantesimi');
 expect(initialCharacterRules({...a,punti_ferita:'42'}).pf_attuali).toBe('42');
});
test('invalid Constitution, unknown class, explicit other edition and malformed multiclass are not guessed',()=>{
 expect(initialCharacterRules({classe:'Druido',livello:1,cos:''})).not.toHaveProperty('punti_ferita');
 expect(initialCharacterRules({classe:'Custom',livello:1,cos:14})).toEqual({});
 expect(initialCharacterRules({classe:'Guerriero',livello:1,cos:14,regolamento:'2024'})).toEqual({});
 expect(initialCharacterRules({classe:'Mago',livello:1,cos:14,livelli_classi:[{classe:'Mago',livello:2}]})).toEqual({});
});

 test('fixed higher-level HP uses maximum dice solely for the first class and fixed gains thereafter',()=>{
 const a={...multiclassComposition([{classe:'Guerriero',livello:3},{classe:'Mago',livello:4}]),cos:14};
 expect(fixedCharacterHitPoints(a)).toBe(12+2*8+4*6);
 expect(fixedCharacterHitPoints({...a,livelli_classi:[a.livelli_classi[1],a.livelli_classi[0]],classe:'Mago'})).toBe(8+3*6+3*8);
 expect(fixedCharacterHitPoints({...a,razza:'Nano delle Colline',talenti:['Robusto']})).toBe(12+2*8+4*6+7+14);
 expect(initialCharacterRules(a)).not.toHaveProperty('punti_ferita');
 });

test('hill dwarf toughness grows automatically when a class level advances, without changing unrelated races',()=>{
 const {abilityAdvancePatch}=require('./abilityAdvance');const a={classe:'Guerriero',livello:4,razza:'Nano',sottorazza:'Nano delle Colline',punti_ferita:'40',pf_attuali:'36'},base={livello:5,punti_ferita:'48',pf_attuali:'44'};
 expect(abilityAdvancePatch(a,base,{name:'Guerriero',level:5})).toMatchObject({punti_ferita:'49',pf_attuali:'45'});
 expect(abilityAdvancePatch({...a,sottorazza:'Nano delle Montagne'},base,{name:'Guerriero',level:5})).toMatchObject({punti_ferita:'48',pf_attuali:'44'});
});
