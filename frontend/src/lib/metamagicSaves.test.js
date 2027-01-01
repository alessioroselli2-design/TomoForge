import {metamagicSaveChoices,metamagicSaveEvent,validMetamagicSave} from './metamagicSaves';
import {classFeatures,classSlots,featurePool,multiclassComposition} from './classFeatures';
import {activateSpell,spellCastBlock,activeEffects,resolvePendingMetamagicSave} from './characterLivingCards';
import {turnState} from './turnActions';
const source={edition:'2014',title:'Manuale del Giocatore'},burn={id:'burn',type:'spell',name:'Mani Brucianti',source,attributes:{livello:1,tempo_lancio:'1 azione',durata:'Istantanea',concentrazione:'No',tiro_salvezza:'Destrezza',gittata:'Incantatore (cono 4,5 m)',infligge_danno:true,tipi_danno:['fuoco'],danno_dadi_verificati:{count:3,sides:6,up:1,fixed:0,mode:'save',saveSuccess:'half'}}},hold={id:'hold',type:'spell',name:'Blocca Persone',source,attributes:{livello:2,tempo_lancio:'1 azione',durata:'Concentrazione, fino a 1 minuto',concentrazione:'Sì',tiro_salvezza:'Saggezza',gittata:'18 m'}};
const catalog={edition:'2014',classes:[{name:'Stregone',source,progression:[]},{name:'Mago',source,progression:[]}],baseSpells:[burn,hold],baseSpellAccess:[{name:burn.name,spellLevel:1,classes:['sorcerer','wizard'],coreIndexed:true},{name:hold.name,spellLevel:2,classes:['sorcerer','wizard'],coreIndexed:true}]};
const row=(card,cls)=>({nome:card.name,classe_incantatrice:cls,livello_incantesimo:card.attributes.livello,card_id:card.id});
const seed={...multiclassComposition([{classe:'Stregone',livello:5},{classe:'Mago',livello:2}]),regolamento:'2014',for:10,des:14,cos:14,int:18,sag:12,car:16,punti_ferita:50,pf_attuali:50,incantesimi:[row(burn,'sorcerer'),row(burn,'wizard'),row(hold,'sorcerer')],metamagia_conosciuta:['careful','heightened']};
const a={...seed,slot_incantesimi:classSlots(seed)},opts={catalog,id:'metamagic-test'},pool=b=>featurePool(b,classFeatures(b).find(f=>f.id==='sorcery')).available;
test('Careful selects actual distinct other creatures, spends one shared point, preserves normal enemy damage separately',()=>{
 const o={...opts,metamagic:'careful',metamagicSave:{targets:['Alleato','Compagno']},damageOutcome:'failure',damageRolls:[3,4,5]};
 expect(metamagicSaveChoices(a,burn,1,o).limit).toBe(3);
 expect(spellCastBlock(a,burn,o)).toBe('');
 const patch=activateSpell(a,burn,o),b={...a,...patch};
 expect(turnState(b).lastMetamagicSave).toMatchObject({kind:'careful',targets:['Alleato','Compagno'],limit:3,success:true,baseDamage:6});
 expect(turnState(b).lastSpellDamage.total).toBe(12);expect(pool(b)).toBe(4);expect(b.slot_incantesimi[0].usati).toBe(1);
 for(const targets of [[],['Alleato','alleato'],['Me stesso'],['1','2','3','4']])expect(()=>activateSpell(a,burn,{...o,metamagicSave:{targets}})).toThrow(/Incantesimo Preciso/);
 expect(()=>activateSpell(a,burn,{...o,catalog:{edition:'2014',baseSpells:[]}})).toThrow();
});
test('Heightened requires the true caster when shared, uses lower d20 and actual DC, derives damage and pays three points once',()=>{
 const v={target:'Orco',caster:'wizard',first:6,second:19,modifier:2},o={...opts,metamagic:'heightened',metamagicSave:v,damageRolls:[3,4,5]};
 const p=metamagicSaveEvent(a,burn,1,o);expect(p).toMatchObject({caster:'wizard',dc:15,die:6,total:8,success:false});
 const b={...a,...activateSpell(a,burn,o)};expect(turnState(b).lastMetamagicSave).toEqual(p);expect(turnState(b).lastSpellDamage.total).toBe(12);expect(pool(b)).toBe(2);expect(b.slot_incantesimi[0].usati).toBe(1);
 expect(()=>activateSpell(a,burn,{...o,damageOutcome:'success'})).toThrow(/danni devono/);
 expect(()=>activateSpell(a,burn,{...o,metamagicSave:{...v,caster:''}})).toThrow(/classe incantatrice/);
 expect(()=>activateSpell(a,burn,{...o,metamagicSave:{...v,second:0}})).toThrow(/d20/);
 const success={...a,...activateSpell(a,burn,{...o,metamagicSave:{...v,first:13,second:19}})};expect(turnState(success).lastSpellDamage.total).toBe(6);
 const normal={...a,...activateSpell(a,burn,{...o,metamagicSave:{...v,first:19,second:'',advantage:true}})};expect(turnState(normal).lastMetamagicSave).toMatchObject({mode:'normal',total:21,success:true});
 const resist={...a,...activateSpell(a,burn,{...o,metamagicSave:{...v,legendary:true}})};expect(turnState(resist).lastSpellDamage.total).toBe(6);
 expect(validMetamagicSave({...p,success:true})).toBe(false);
});
test('ongoing non-damage spell keeps the actual named pending first save without inventing an outcome',()=>{
 const v={target:'Guardia',mode:'later'},o={...opts,metamagic:'heightened',metamagicSave:v};
 const b={...a,...activateSpell(a,hold,o)};expect(activeEffects(b)[0].metamagic_save).toMatchObject({target:'Guardia',caster:'sorcerer',dc:14,pending:true});expect(activeEffects(b)[0].note).toContain('svantaggio al primo TS');expect(()=>activateSpell(a,burn,o)).toThrow(); const saved=resolvePendingMetamagicSave(b,opts.id,{first:14,second:4,modifier:2}),c={...b,...saved};expect(activeEffects(c)[0].metamagic_save).toMatchObject({pending:false,die:4,total:6,success:false});expect(pool(c)).toBe(pool(b));expect(c.slot_incantesimi).toEqual(b.slot_incantesimi);expect(()=>resolvePendingMetamagicSave(c,opts.id,{first:20,second:20,modifier:0})).toThrow(/non è in attesa/);
});

test("Careful uses actual equipped Charisma limit and Heightened the equipped class-specific Intelligence DC",()=>{
 const dynamic={status:"ready",hasActive:true,scores:{car:22,int:22}},care={...opts,dynamic,metamagic:"careful",metamagicSave:{targets:["A","B","C","D","E","F"]},damageOutcome:"failure",damageRolls:[3,4,5]};
 expect(metamagicSaveChoices(a,burn,1,care).limit).toBe(6);
 expect(metamagicSaveEvent(a,burn,1,care).targets).toHaveLength(6);
 expect(metamagicSaveEvent(a,burn,1,{...opts,dynamic,metamagic:"heightened",metamagicSave:{target:"Orco",caster:"wizard",first:17,second:16,modifier:0}})).toMatchObject({caster:"wizard",dc:17,total:16,success:false});
 expect(a.car).toBe(16);expect(a.int).toBe(18);
 expect(()=>metamagicSaveEvent(a,burn,1,{...care,dynamic:{status:"loading",hasActive:true}})).toThrow();
});
