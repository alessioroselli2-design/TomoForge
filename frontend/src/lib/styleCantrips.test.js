import {styleCantripInfo,learnStyleCantrips,styleCantripKnown,replaceStyleCantripAtLevel} from './styleCantrips';
import {selectFightingStyle,martialVersatilityPatch} from './fightingStyles';
import {multiclassComposition,spellClassCandidates} from './classFeatures';
import {knownSpell,activateSpell,additionalSpellClassChoices} from './characterLivingCards';
import {multiclassLevelUpPatch} from './multiclassLevelUp';
import {turnState} from './turnActions';
const source={edition:'2014'};
const spell=(id,name)=>({id:'reference:'+id,reference_ids:[id],name,source,type:'spell',attributes:{livello:0,tempo_lancio:'1 azione',durata:'Istantanea'}});
const guidance=spell('guide','Guida'),flame=spell('flame','Produrre Fiamma'),shillelagh=spell('shillelagh','Randello Incantato'),sacred=spell('sacred','Fiamma Sacra'),thaum=spell('thaum','Taumaturgia');
const cat={edition:'2014',classes:[],subclasses:[],baseSpells:[guidance,flame,shillelagh,sacred,thaum],baseSpellAccess:[{name:guidance.name,spellLevel:0,classes:['druid','cleric']},...([flame,shillelagh].map(c=>({name:c.name,spellLevel:0,classes:['druid']}))),...([sacred,thaum].map(c=>({name:c.name,spellLevel:0,classes:['cleric']})))]};
const base={regolamento:'2014',for:16,des:16,cos:14,int:12,sag:16,car:14,punti_ferita:40,pf_attuali:40};
const m=(a,p)=>({...a,...p}),learn=(a,g,s)=>m(a,selectFightingStyle(a,g,s));
test('class-verified Druidic and Blessed Warrior choices remain separate, grant exactly two cantrips and correct caster abilities',()=>{
 let a={...base,...multiclassComposition([{classe:'Ranger',livello:3,sottoclasse:'Cacciatore'},{classe:'Paladino',livello:2}])};
 a=learn(a,'ranger-2','druidic-warrior');a=learn(a,'paladin-2','blessed-warrior');
 expect(styleCantripInfo(a,cat).map(p=>p.choices.map(r=>r.id))).toEqual([['guide','flame','shillelagh'],['guide','sacred','thaum']]);
 expect(()=>learnStyleCantrips(a,cat,'ranger',['guide','sacred'])).toThrow();
 a=m(a,learnStyleCantrips(a,cat,'ranger',['guide','flame']));a=m(a,learnStyleCantrips(a,cat,'paladin',['guide','sacred']));
 expect(()=>learnStyleCantrips(a,cat,'ranger',['guide','shillelagh'])).toThrow();
 expect(knownSpell(a,flame,{catalog:cat})).toBe(true);
 expect(styleCantripKnown(a,guidance,{catalog:cat})).toEqual(['ranger','paladin']);
 expect(spellClassCandidates(a,guidance,0,{catalog:cat}).map(c=>[c.id,c.ability,c.dc,c.attack])).toEqual([['ranger','sag',14,6],['paladin','car',13,5]]);
 expect(spellClassCandidates(a,sacred,0,{catalog:cat}).map(c=>c.id)).toEqual(['paladin']);
 const cast=m(a,activateSpell(a,flame,{catalog:cat,id:'flame'}));expect(turnState(cast).action).toBe(true);
 const advance=multiclassLevelUpPatch(a,{name:'Ranger',asi:{mode:'scores',first:'des',second:'des'},styleCantrip:{from:'flame',to:'shillelagh'}},cat);
 a=m(a,advance);expect(styleCantripKnown(a,flame,{catalog:cat})).toEqual([]);expect(knownSpell(a,shillelagh,{catalog:cat})).toBe(true);expect(styleCantripKnown(a,sacred,{catalog:cat})).toEqual(['paladin']);
 expect(()=>replaceStyleCantripAtLevel(a,a,cat,'Paladino',3,{from:'sacred',to:'thaum'})).toThrow();
 expect(()=>replaceStyleCantripAtLevel(a,a,cat,'Ranger',5,{from:'shillelagh',to:'guide'})).toThrow();
});
test('Paladin martial versatility removes only style-granted cantrips; independent known spells survive',()=>{
 let a=learn({...base,classe:'Paladino',livello:3,incantesimi:[{nome:'Guida',classe_incantatrice:'cleric',livello_incantesimo:0}]},'paladin-2','blessed-warrior');a=m(a,learnStyleCantrips(a,cat,'paladin',['guide','sacred']));
 const p=martialVersatilityPatch(a,'Paladino',4,{styleFrom:'paladin-2',styleTo:'defense'});a=m({...a,livello:4},p);
 expect(a.trucchetti_stile_gioco.paladin).toEqual([]);expect(styleCantripKnown(a,sacred,{catalog:cat})).toEqual([]);expect(a.incantesimi).toHaveLength(1);
});

test('Caster style cantrip and blind fighting across different classes respect actual visibility and independent disadvantage',()=>{
 const {spellAttackAugment}=require('./characterLivingCards');
 const ranged={...flame,attributes:{...flame.attributes,attacco_incantesimo:'ranged',danno_dadi_verificati:{mode:'attack',count:1,sides:8,up:0,fixed:0}}};
 const catalog={...cat,baseSpells:cat.baseSpells.map(c=>c.name===flame.name?ranged:c)};
 let a={...base,...multiclassComposition([{classe:'Ranger',livello:2},{classe:'Guerriero',livello:1}])};
 a=learn(a,'ranger-2','druidic-warrior');a=learn(a,'fighter-1','blind-fighting');a=m(a,learnStyleCantrips(a,catalog,'ranger',['guide','flame']));
 const v={caster:'ranger',target:'Orco',natural:'13',ac:'12',mode:'normal',unseenTarget:true,targetCreature:true,blindDistance:'3',blindHidden:false,blindCover:false};
 expect(spellAttackAugment(a,ranged,0,{catalog,spellAugment:v}).event.natural).toBe(13);
 expect(()=>spellAttackAugment(a,ranged,0,{catalog,spellAugment:{...v,blindDistance:'3.1'}})).toThrow(/d20/);
 expect(spellAttackAugment(a,ranged,0,{catalog,spellAugment:{...v,mode:'disadvantage',second:'3'}}).event.natural).toBe(3);
});
