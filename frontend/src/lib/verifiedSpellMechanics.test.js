import {verifiedSpellMechanics} from './verifiedSpellMechanics';

const profile={types:['acido','freddo','fulmine','fuoco','tuono'],sides:6,up:1,resistance:'next-turn',rider:'first-melee-hit-next-turn'};
const card={id:'personal',type:'spell',name:'Assorbire Elementi',attributes:{livello:1,tempo_lancio:'1 reazione',durata:'1 round',absorb_elements_verified:profile}};
const reviewed={...card,id:'reference:original'};
test('Assorbire Elementi accepts only the coherent 2014 reviewed projection, never editable automation metadata',()=>{
 expect(verifiedSpellMechanics(card,null).attributes.absorb_elements_verified).toBeUndefined();
 expect(verifiedSpellMechanics(card,{edition:'2024',baseSpells:[reviewed]}).attributes.absorb_elements_verified).toBeUndefined();
 expect(verifiedSpellMechanics(card,{edition:'2014',baseSpells:[reviewed]}).attributes.absorb_elements_verified).toEqual(profile);
 expect(verifiedSpellMechanics(card,{edition:'2014',baseSpells:[reviewed],subclassSpells:[{...reviewed,attributes:{...reviewed.attributes,absorb_elements_verified:{...profile,sides:8}}}]}).attributes).toEqual({livello:1});
});
