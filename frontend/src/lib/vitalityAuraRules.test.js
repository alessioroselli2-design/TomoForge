import {activateSpell,activeEffects,endEffect,nextRound} from './characterLivingCards';
import {classSlots,multiclassComposition,setOptionalSpellLists} from './classFeatures';
import {turnState} from './turnActions';
import {vitalityAuraProfile,vitalityAuraInfo,applyVitalityHeal,vitalityHealPlan} from './vitalityAuraRules';
const src={title:'Manuale del Giocatore',page:216,edition:'2014'},rid='ref_f739b206f8d7127eca892132f5f8dd30',card={id:'reference:'+rid,reference_ids:[rid],name:'Aura Di Vitalità',type:'spell',source:src,attributes:{livello:3,durata:'Concentrazione, fino a 1 minuto',tempo_lancio:'1 azione',gittata:'Incantatore (raggio di 9 metri)',scuola:'Invocazione'}};
const catalog={edition:'2014',baseSpells:[card],baseSpellAccess:[{name:card.name,spellLevel:3,classes:['paladin'],coreIndexed:true,optionalClasses:['cleric','druid'],optionalIndexed:true}]};
const base={for:16,des:12,cos:14,int:12,sag:16,car:16,punti_ferita:100,pf_attuali:50,classe_armatura:16,velocita:'9 m'};
function make(rows,optional=false){let a={...base,...multiclassComposition(rows),incantesimi:[{nome:card.name,classe_incantatrice:optional?'cleric':'paladin',livello_incantesimo:3,reference_id:rid,preparato:true}]};if(optional)a={...a,...setOptionalSpellLists(a,true,undefined,'cleric')};return {...a,slot_incantesimi:classSlots(a)};}
const seed=()=>make([{classe:'Paladino',livello:10,sottoclasse:'Giuramento di Dedizione'},{classe:'Chierico',livello:6,sottoclasse:'Dominio della Vita'}]);
const cast=(a,level=3)=>({...a,...activateSpell(a,card,{catalog,id:'vitality-fixture',slot:a.slot_incantesimi.findIndex(r=>r.livello===level)})});
test('exact PHB Aura is activated by a real cast, then heals using only bonus action, one slot and Life bonus',()=>{
 const a=seed(),b=cast(a);expect(activeEffects(b)[0]).toMatchObject({name:card.name,concentration:true,remaining_rounds:10,vitality_aura:{level:3,range:9}});expect(turnState(b)).toMatchObject({action:true,otherSpell:true,bonus:false,bonusSpell:false});
 const c={...b,...applyVitalityHeal(b,'vitality-fixture',{self:true,roll:7})};expect(c.pf_attuali).toBe('62');expect(turnState(c)).toMatchObject({action:true,bonus:true,bonusSpell:false,lastVitalityHealing:{amount:12,restored:12,bonus:5}});expect(c.slot_incantesimi).toEqual(b.slot_incantesimi);expect(()=>applyVitalityHeal(c,'vitality-fixture',{self:true,roll:6})).toThrow(/già utilizzata/);
 const d={...c,...nextRound(c)};expect(activeEffects(d)[0].remaining_rounds).toBe(9);const e={...d,...applyVitalityHeal(d,'vitality-fixture',{self:false,name:'Alleato',distance:9,missingHP:1,roll:6})};expect(e.pf_attuali).toBe('62');expect(turnState(e).lastVitalityHealing).toMatchObject({target:'Alleato',amount:11,restored:1});expect(e.slot_incantesimi).toEqual(b.slot_incantesimi);
});
test('exact source, range, real HP, concentration and bonus action gates cannot be bypassed',()=>{
 expect(vitalityAuraProfile(card,catalog)).not.toBeNull();expect(vitalityAuraProfile(card,{...catalog,baseSpells:[{...card,reference_ids:['other']}] })).toBeNull();expect(vitalityAuraProfile({...card,name:'Aura di Vita'},catalog)).toBeNull();
 const b=cast(seed()),o={self:false,name:'Alleato',distance:9,missingHP:0,roll:8};expect(vitalityHealPlan(b,'vitality-fixture',o)).toMatchObject({restored:0,bonus:5});for(const input of [{distance:9.1},{name:'Me stesso'},{missingHP:''},{roll:13},{roll:1}])expect(()=>applyVitalityHeal(b,'vitality-fixture',{...o,...input})).toThrow();
 const ended={...b,...endEffect(b,'vitality-fixture')};expect(vitalityAuraInfo(ended,'vitality-fixture')).toBeNull();expect(()=>applyVitalityHeal(ended,'vitality-fixture',o)).toThrow();
 const corrupted={...b,effetti_attivi:activeEffects(b).map(r=>({...r,vitality_aura:{...r.vitality_aura,level:4}}))};expect(()=>activeEffects(corrupted)).toThrow();
});
test('Supreme Healing is based on actual Life Cleric level and upcast slot, not multiclass total; no Blessed Healer after initial cast',()=>{
 const low=cast(seed(),4);expect(vitalityHealPlan(low,'vitality-fixture',{self:true,roll:6})).toMatchObject({rolled:6,amount:12,bonus:6,maxed:false});
 const a=make([{classe:'Chierico',livello:17,sottoclasse:'Dominio della Vita'},{classe:'Guerriero',livello:2}],true),b=cast(a,4);const c={...b,...applyVitalityHeal(b,'vitality-fixture',{self:false,name:'Alleato',distance:3,missingHP:3})};expect(c.pf_attuali).toBe(a.pf_attuali);expect(turnState(c).lastVitalityHealing).toMatchObject({rolled:12,amount:18,restored:3,maxed:true,bonus:6});expect(()=>applyVitalityHeal(b,'vitality-fixture',{self:true,roll:7})).toThrow(/massimizzati/);
});
