
test('2014 Druidic and Thieves Cant are derived once from whichever class is present, including old and multiclass sheets',()=>{
 const {classSecretLanguages,trainingGroups}=require('./proficiencyRules');
 const a={classe:'Druido',sottoclasse:'Circolo delle Stelle',livello:3,regolamento:'2014',linguaggi:'Comune'};
 expect(classSecretLanguages(a)).toEqual(['Druidico']);expect(trainingGroups(a).find(r=>r.label==='Linguaggi').values).toEqual(['Comune','Druidico']);
 const b={...a,livello:4,livelli_classi:[{classe:'Druido',livello:3,sottoclasse:'Circolo delle Stelle'},{classe:'Ladro',livello:1,sottoclasse:''}]};expect(trainingGroups(b).find(r=>r.label==='Linguaggi').values).toEqual(['Comune','Druidico','Gergo Ladresco']);
 const c={...b,linguaggi:['Comune','Druidic',"Thieves' Cant"]};expect(classSecretLanguages(c)).toEqual([]);expect(trainingGroups(c).find(r=>r.label==='Linguaggi').values).toEqual(c.linguaggi);
 expect(classSecretLanguages({...a,regolamento:'2024'})).toEqual([]);expect(a.linguaggi).toBe('Comune');
});
