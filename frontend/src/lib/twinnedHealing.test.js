import {activateSpell,spellCastBlock,twinnedHealingPlan,resolveTwinnedHealing} from './characterLivingCards';
import {classFeatures,classSlots,featurePool,multiclassComposition} from './classFeatures';
const src={edition:'2014'},cure={id:'cure',type:'spell',name:'Cura Ferite',source:src,attributes:{livello:1,tempo_lancio:'1 azione',durata:'Istantanea',concentrazione:'No',gittata:'Contatto',bersagli_massimi:1,bersagli_solo_creature:true,bersagli_aumento_slot:false}},word={...cure,id:'word',name:'Parola Guaritrice',attributes:{...cure.attributes,tempo_lancio:'1 azione bonus',gittata:'18 metri'}};
const catalog={edition:'2014',baseSpells:[cure,word],baseSpellAccess:[{name:cure.name,spellLevel:1,classes:['cleric','druid'],coreIndexed:true},{name:word.name,spellLevel:1,classes:['cleric','druid'],coreIndexed:true}]};
const seed={...multiclassComposition([{classe:'Stregone',livello:3},{classe:'Chierico',livello:6,sottoclasse:'Dominio della Vita'}]),regolamento:'2014',for:12,des:12,cos:14,int:12,sag:16,car:16,punti_ferita:80,pf_attuali:50,metamagia_conosciuta:['twinned'],incantesimi:[{nome:cure.name,classe_incantatrice:'cleric',livello_incantesimo:1,card_id:cure.id},{nome:word.name,classe_incantatrice:'cleric',livello_incantesimo:1,card_id:word.id}]};
const a={...seed,slot_incantesimi:classSlots(seed)},opts={catalog,id:'twin',metamagic:'twinned'},pool=b=>featurePool(b,classFeatures(b).find(f=>f.id==='sorcery')).available;
test('real Twinned Cure Wounds heals self and named ally with one slot and sorcery point, Life bonus each and Blessed Healer once',()=>{
 const o={...opts,twinnedHealing:[{self:true,roll:4},{self:false,name:'Alleato',touched:true,roll:5,missingHP:100}]};expect(twinnedHealingPlan(a,cure,1,o).touch).toBe(true);expect(spellCastBlock(a,cure,o)).toBe('');
 const b={...a,...activateSpell(a,cure,o)};expect(b.turno_gioco.lastTwinnedHealing).toMatchObject({caster:'cleric',targets:[{name:'Me stesso',amount:10},{name:'Alleato',amount:11}],selfAmount:13,selfRestored:13});expect(b.pf_attuali).toBe('63');expect(b.slot_incantesimi[0].usati).toBe(1);expect(pool(b)).toBe(2);expect(b.turno_gioco.action).toBe(true);
 const others={...a,...activateSpell(a,cure,{...opts,twinnedHealing:[{self:false,name:'Uno',touched:true,roll:4,missingHP:100},{self:false,name:'Due',touched:true,roll:5,missingHP:100}]})};expect(others.pf_attuali).toBe('53');expect(others.turno_gioco.lastTwinnedHealing.selfAmount).toBe(3);
});
test('Healing Word validates the actual two distances and no duplicate or undead/construct; slot upcast costs actual level',()=>{
 const rows=[{self:true,roll:5},{self:false,name:'Alleato',distance:18,roll:6,missingHP:100}],o={...opts,slot:1,twinnedHealing:rows};
 const b={...a,...activateSpell(a,word,o)};expect(b.turno_gioco.lastTwinnedHealing).toMatchObject({level:2,targets:[{amount:12},{amount:13}],selfAmount:16});expect(pool(b)).toBe(1);expect(b.slot_incantesimi[1].usati).toBe(1);expect(b.turno_gioco.bonus).toBe(true);
 for(const invalid of [[{...rows[0]},{...rows[1],distance:18.1}],[rows[0],{...rows[1],name:'Me stesso'}],[rows[0],{...rows[1],targetType:'undead'}],[rows[0],rows[0]]])expect(()=>activateSpell(a,word,{...o,twinnedHealing:invalid})).toThrow();
 expect(()=>activateSpell(a,cure,{...opts,twinnedHealing:[{self:true,roll:4},{self:false,name:'A',roll:4,touched:false}]})).toThrow(/contatto/);
});

test('Stars Druid Chalice triggers once on a Twinned slot spell, after two base cures, without another slot or action',()=>{
 const {activateStarryForm}=require('./starryForm');const multi={...seed,...multiclassComposition([{classe:'Stregone',livello:3},{classe:'Chierico',livello:6,sottoclasse:'Dominio della Vita'},{classe:'Druido',livello:2,sottoclasse:'Circolo delle Stelle'}])};let b={...multi,slot_incantesimi:classSlots(multi)};b={...b,...activateStarryForm(b,'chalice')};
 const c={...b,...activateSpell(b,cure,{...opts,twinnedHealing:[{self:true,roll:4},{self:false,name:'Alleato',touched:true,roll:5,missingHP:100}],chaliceTarget:'self',chaliceRoll:5})};expect(c.pf_attuali).toBe('71');expect(c.turno_gioco.lastTwinnedHealing.selfRestored).toBe(13);expect(c.slot_incantesimi[0].usati).toBe(1);expect(pool(c)).toBe(2);expect(c.turno_gioco.action).toBe(true);expect(c.turno_gioco.bonus).toBe(true);
});

test('verified sixth-level Heal twinned reaches two actual recipients with fixed restoration and real 6-point cost',()=>{
 const heal={...word,id:'heal',name:'Guarigione',attributes:{...word.attributes,livello:6,tempo_lancio:'1 azione'}};
 const cat={...catalog,baseSpells:[...catalog.baseSpells,heal],baseSpellAccess:[...catalog.baseSpellAccess,{name:heal.name,spellLevel:6,classes:['cleric','druid'],coreIndexed:true}]};
 const c={...seed,...multiclassComposition([{classe:'Stregone',livello:6},{classe:'Chierico',livello:11,sottoclasse:'Dominio della Vita'}]),incantesimi:[{nome:heal.name,classe_incantatrice:'cleric',livello_incantesimo:6,card_id:heal.id}]};
 const start={...c,slot_incantesimi:classSlots(c)},o={...opts,catalog:cat,twinnedHealing:[{self:true},{self:false,name:'Alleato',distance:18,missingHP:100}]};
 const b={...start,...activateSpell(start,heal,o)};expect(b.turno_gioco.lastTwinnedHealing).toMatchObject({level:6,targets:[{amount:78},{amount:78}],selfAmount:86,selfRestored:30});expect(b.pf_attuali).toBe('80');expect(pool(b)).toBe(0);
});


test('Twinned healing records actual external missing HP and only grants Blessed Healer once when any receives actual HP',()=>{
 const o={...opts,twinnedHealing:[{self:true,roll:4},{self:false,name:'Alleato',touched:true,roll:5,missingHP:0}]};
 const full={...a,...activateSpell(a,cure,o)};expect(full.pf_attuali).toBe('60');expect(full.turno_gioco.lastTwinnedHealing).toMatchObject({selfAmount:10,targets:[{self:true},{self:false,missingHP:0,restored:0}]});
 const injured={...a,...activateSpell(a,cure,{...o,twinnedHealing:[o.twinnedHealing[0],{...o.twinnedHealing[1],missingHP:1}]})};expect(injured.pf_attuali).toBe('63');expect(injured.turno_gioco.lastTwinnedHealing.targets[1]).toMatchObject({missingHP:1,restored:1});
 const twoFull={...a,...activateSpell(a,cure,{...opts,twinnedHealing:[{self:false,name:'Uno',touched:true,roll:4,missingHP:0},{self:false,name:'Due',touched:true,roll:5,missingHP:0}]})};expect(Number(twoFull.pf_attuali)).toBe(50);
 expect(()=>activateSpell(a,cure,{...o,twinnedHealing:[o.twinnedHealing[0],{...o.twinnedHealing[1],missingHP:undefined}]})).toThrow(/PF mancanti/);
});
