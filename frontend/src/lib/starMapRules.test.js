import {starMapChange,starMapHeld,starMapForms} from './starMapRules';
import {classFeatures,featurePool,subclassSpellAccess} from './classFeatures';
import {grantedFreeSpell,knownSpell,activateSpell,nextRound} from './characterLivingCards';
import {rollCosmicOmen,applyCosmicOmen} from './starryForm';
import {restGame} from './characterPlay';
const source={edition:'2014'},bolt={id:'bolt',name:'Dardo Tracciante',type:'spell',attributes:{livello:1,tempo_lancio:'1 azione',durata:'Istantanea',concentrazione:'No'}},guide={id:'guide',name:'Guida',type:'spell',attributes:{livello:0,tempo_lancio:'1 azione',durata:'1 minuto',concentrazione:'Sì'}};
const catalog={edition:'2014',subclasses:[{name:'Circolo delle Stelle',parent:'Druido',source}],spellAccess:[{name:bolt.name,parent:'Druido',subclass:'Circolo delle Stelle',classLevel:2,spellLevel:1,mode:'prepared',source,requires:'star-map',freeFeature:'star-bolt'},{name:guide.name,parent:'Druido',subclass:'Circolo delle Stelle',classLevel:2,spellLevel:0,mode:'prepared',source,requires:'star-map'}]};
const a={classe:'Druido',sottoclasse:'Circolo delle Stelle',livello:6,sag:18,punti_ferita:44,pf_attuali:35,regolamento:'2014',incantesimi:[],slot_incantesimi:[{livello:1,totale:4,usati:0}]};
const grant=(a)=>grantedFreeSpell(a,bolt,{catalog});
test('Star Map loss/put-away removes only actual map spells and holding returns them without replenishing charges',()=>{
 let b={...a,...starMapChange(a,'form',{form:starMapForms[4]})};expect(starMapHeld(b)).toBe(true);expect(knownSpell(b,guide,{catalog})).toBe(true);expect(grant(b).available).toBe(3);
 b={...b,...activateSpell(b,bolt,{catalog,slot:'free',specialCast:true,freeFeature:'star-bolt',id:'cast'})};b={...b,...nextRound(b)};expect(grant(b).available).toBe(2);
 const stowed={...b,...starMapChange(b,'stow')};expect(starMapHeld(stowed)).toBe(false);expect(knownSpell(stowed,guide,{catalog})).toBe(false);expect(grant(stowed)).toBeNull();
 expect(knownSpell({...stowed,incantesimi:['Guida']},guide,{catalog})).toBe(true);
 expect(grant({...stowed,...starMapChange(stowed,'hold')}).available).toBe(2);
 const lost={...b,...starMapChange(b,'lose')};expect(()=>starMapChange(lost,'hold')).toThrow();expect(()=>starMapChange(lost,'recreate',{minutes:59})).toThrow(/un’ora/);
 const rebuilt={...lost,...starMapChange(lost,'recreate',{minutes:60})};expect(grant(rebuilt).available).toBe(2);expect(grant({...rebuilt,...restGame(rebuilt,'lungo')}).available).toBe(3);
});
test('consultation requires held map, already determined Omen remains available until next long rest',()=>{
 const lost={...a,...starMapChange(a,'lose')};expect(()=>rollCosmicOmen(lost,2,[],catalog)).toThrow(/Carta Celeste/);
 const omen={...a,...rollCosmicOmen(a,2,[],catalog)},lostAfter={...omen,...starMapChange(omen,'lose')};expect(applyCosmicOmen(lostAfter,{event:'attack',target:'self',roll:4,beforeRoll:true},[],catalog).modifier).toBe(4);
 expect(()=>starMapChange({...a,livello:1},'lose')).toThrow();expect(()=>starMapChange({...a,regolamento:'2024'},'lose')).toThrow();
});

test('one hour of actual map recreation expires timed effects and berries without restoring uses; previously registered rest time is not counted twice',()=>{
 const {turnState}=require('./turnActions');
 let b={...a,...activateSpell(a,bolt,{catalog,slot:'free',specialCast:true,freeFeature:'star-bolt',id:'map-cast'})};b={...b,...starMapChange(b,'lose')};
 const lost={...b,effetti_attivi:[{id:'one-hour',name:'Effetto dimostrativo',kind:'spell',concentration:false,mode:'rounds',remaining_rounds:600,note:'',duration_label:'1 ora'}]};
 // Use the real schema from the cast engine (not a synthetic guessed batch).
 const {createGoodberries}=require('./goodberryRules');const berry={id:'berry',name:'Bacche Benefiche',type:'spell',attributes:{livello:1,tempo_lancio:'1 azione',durata:'Istantanea',concentrazione:'No'}},bc={edition:'2014',baseSpells:[berry],baseSpellAccess:[{name:berry.name,spellLevel:1,classes:['druid']}]};
 const original={...lost,bacche_benefiche_gioco:undefined};const p=createGoodberries(original,berry,1,{catalog:bc,goodberryCount:2});p.bacche_benefiche_gioco.batches[0].remaining=500;const seeded={...original,...p};
 const c={...seeded,...starMapChange(seeded,'recreate',{minutes:60})};expect(turnState(c).round).toBe(turnState(seeded).round+600);expect(c.effetti_attivi).toEqual([]);expect(c.bacche_benefiche_gioco.batches).toEqual([]);expect(grant(c).available).toBe(2);expect(c.slot_incantesimi).toEqual(seeded.slot_incantesimi);
 const d={...seeded,...starMapChange(seeded,'recreate',{minutes:60,alreadyTracked:true})};expect(turnState(d).round).toBe(turnState(seeded).round);expect(d.effetti_attivi).toEqual(seeded.effetti_attivi);expect(d.bacche_benefiche_gioco).toEqual(seeded.bacche_benefiche_gioco);expect(grant(d).available).toBe(2);
});
