import {shieldSpellPlan,shieldSpellActive,shieldSpellAC,shieldSpellAvailable,validShieldSpellEvent} from './shieldSpellRules';
import {activateSpell,spellCastBlock,nextRound,activeEffects} from './characterLivingCards';
import {combatArmorClass} from './warMagic';
import {resolveDamageEvent,canResolveDamage} from './advancedClassRules';
import {multiclassComposition} from './classFeatures';
import {turnState} from './turnActions';
const source={edition:'2014',title:'Manuale del Giocatore',page:275};
const card={id:'reference:shield',reference_ids:['shield'],referenceOnly:true,type:'spell',name:'Scudo',source,attributes:{livello:1,tempo_lancio:'1 reazione, quando colpito o bersagliato da Dardo Incantato',durata:'1 round',concentrazione:'No',gittata:'Incantatore',scuola:'Abiurazione',casting_components_verified:{verbal:true,somatic:true,material:false,materialExempt:true},shield_spell_verified:{armorBonus:5,magicMissileImmunity:true,duration:'next-turn'}}};
const catalog={edition:'2014',classes:[{name:'Mago',source},{name:'Guerriero',source}],baseSpells:[card],baseSpellAccess:[{name:card.name,spellLevel:1,classes:['wizard'],coreIndexed:true}]};
const a={...multiclassComposition([{classe:'Mago',livello:4},{classe:'Guerriero',livello:2}]),regolamento:'2014',int:16,car:12,for:14,des:14,cos:14,sag:12,punti_ferita:50,pf_attuali:50,classe_armatura:14,incantesimi:[{nome:card.name,reference_id:'shield',classe_incantatrice:'wizard',livello_incantesimo:1}],slot_incantesimi:[{livello:1,totale:4,usati:0,recupero:'lungo'}]};
const opt={catalog,id:'shield-demo',slot:0,reactionOutside:true,shieldSpell:{trigger:'attack',targeted:true,attackTotal:17,natural20:false}};
test('actual reaction Shield changes triggering hit to miss, +5 AC only to next turn, consumes one slot and no action',()=>{
 expect(shieldSpellPlan(a,card,opt)).toMatchObject({beforeAC:14,afterAC:19,prevented:true,trigger:'attack'});
 expect(spellCastBlock(a,card,opt)).toBe('');const b={...a,...activateSpell(a,card,opt)};
 expect(b.slot_incantesimi[0].usati).toBe(1);expect(turnState(b)).toMatchObject({action:false,reaction:true,lastShieldSpell:{prevented:true,afterAC:19}});expect(shieldSpellActive(b)).toBe(true);expect(combatArmorClass(b)).toBe(19);expect(activeEffects(b)[0]).toMatchObject({name:'Scudo',remaining_rounds:1,shield_spell:{prevented:true}});
 expect(canResolveDamage(b)).toBe(true);expect(resolveDamageEvent(b,{amount:15,kind:'melee-hit',attackTotal:17,type:'Tagliente'})).toMatchObject({damage:0,patch:{}});
 expect(resolveDamageEvent(b,{amount:9,kind:'visible-hit',attackTotal:19,type:'Tagliente'}).damage).toBe(9);
 expect(resolveDamageEvent(b,{amount:15,kind:'visible-hit',attackTotal:7,shieldNatural20:true,critical:true,type:'Tagliente'}).damage).toBe(15);
 expect(()=>resolveDamageEvent(b,{amount:10,kind:'visible-hit',type:'Tagliente'})).toThrow(/totale effettivo/);
 const c={...b,...nextRound(b)};expect(shieldSpellActive(c)).toBe(false);expect(combatArmorClass(c)).toBe(14);expect(activeEffects(c)).toEqual([]);expect(turnState(c).reaction).toBe(false);
});
test('actual Magic Missile targeting permits Shield and protects only the specified force spell, not arbitrary force damage',()=>{
 const o={...opt,shieldSpell:{trigger:'missile',targeted:true}},b={...a,...activateSpell(a,card,o)};
 expect(turnState(b).lastShieldSpell).toMatchObject({trigger:'missile',prevented:true,attackTotal:null});expect(resolveDamageEvent(b,{amount:12,kind:'other',type:'Forza',shieldMissile:true})).toMatchObject({damage:0,patch:{}});expect(resolveDamageEvent(b,{amount:12,kind:'other',type:'Forza'}).damage).toBe(12);
 expect(()=>resolveDamageEvent(a,{amount:12,kind:'other',type:'Forza',shieldMissile:true})).toThrow(/Scudo/);
 expect(()=>resolveDamageEvent(b,{amount:12,kind:'other',type:'Fuoco',shieldMissile:true})).toThrow(/Dardo/);
});
test('reject no actual trigger, below current CA, wrong source, and forged effect; natural 20 still hits',()=>{
 expect(spellCastBlock(a,card,{...opt,shieldSpell:null})).toMatch(/indica/);
 expect(spellCastBlock(a,card,{...opt,shieldSpell:{...opt.shieldSpell,attackTotal:13}})).toMatch(/effettivo/);
 expect(shieldSpellPlan(a,card,{...opt,shieldSpell:{...opt.shieldSpell,attackTotal:13,natural20:true}}).prevented).toBe(false);
 expect(shieldSpellAvailable(a,card,{catalog:{...catalog,baseSpells:[]}})).toBe(false);
 const b={...a,...activateSpell(a,card,opt)};expect(validShieldSpellEvent({...turnState(b).lastShieldSpell,afterAC:99})).toBe(false);expect(()=>activeEffects({...b,effetti_attivi:[{...b.effetti_attivi[0],shield_spell:{...b.effetti_attivi[0].shield_spell,afterAC:99}}]})).toThrow(/Effetti/);expect(shieldSpellAC({...b,effetti_attivi:[{...b.effetti_attivi[0],shield_spell:undefined}]})).toBe(0);
 expect(spellCastBlock(b,card,opt)).toMatch(/Scudo è già attivo/);
});
test('occupied weapon and real shield block somatic casting without War Caster, permit with feat',()=>{
 const equipped={...a,equipaggiamento:['Spada','Scudo'],equipaggiamento_attivo:{main:{card_id:'sword',type:'weapon',name:'Spada'},off:{card_id:'shield-armor',type:'armor',name:'Scudo'}}};
 expect(spellCastBlock(equipped,card,opt)).toMatch(/libera una mano/);
 const war={...equipped,talenti:['Incantatore da Guerra']};expect(spellCastBlock(war,card,opt)).toBe('');expect(activateSpell(war,card,opt).turno_gioco.reaction).toBe(true);
});
