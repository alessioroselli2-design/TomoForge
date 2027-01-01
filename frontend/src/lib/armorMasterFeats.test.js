import {deriveEquipment} from './dynamicEquipment';
import {checkRollMode,resolveCheck} from './checkRules';
import {resolveDamageEvent} from './advancedClassRules';
import {multiclassComposition,classSlots} from './classFeatures';
import {multiclassLevelUpPatch} from './multiclassLevelUp';
import {auditRuleCoverage2014} from './classRuleCoverage';
const src={edition:'2014',title:'Manuale del Giocatore'},medium={id:'medium',name:'Mezza Armatura',type:'armor',attributes:{categoria_armatura:'media',classe_armatura:'15 + modificatore di Des (max 2)',svantaggio_furtivita:true}},heavy={id:'heavy',name:'Armatura di piastre',type:'armor',attributes:{categoria_armatura:'pesante',classe_armatura:'18',svantaggio_furtivita:true}},slot=c=>({card_id:c.id,name:c.name,type:c.type});
const a={...multiclassComposition([{classe:'Guerriero',livello:3,sottoclasse:'Campione'},{classe:'Ladro',livello:2}]),regolamento:'2014',for:16,des:16,cos:14,int:12,sag:12,car:12,punti_ferita:50,pf_attuali:50,competenze:['Furtività'],classe_armatura:12};
const equip=(attrs,armor)=>{const x={...attrs,equipaggiamento_attivo:{armor:slot(armor)}};return deriveEquipment(x,{[armor.id]:{card:armor}});};
const mediumFeat={...a,talenti:[{nome:'Maestro delle Armature Medie'}]},heavyFeat={...a,talenti:[{nome:'Maestro delle Armature Pesanti'}]};
test('medium armor master applies the +3 Dex cap and removes medium armor stealth disadvantage only',()=>{
 let d=equip(a,medium);expect(d.ac).toBe(17);expect(checkRollMode(a,{kind:'skill',skill:'Furtività'},[],d).mode).toBe('disadvantage');
 d=equip(mediumFeat,medium);expect(d.ac).toBe(18);expect(d.rows[0].stealthDisadvantage).toBe(false);expect(checkRollMode(mediumFeat,{kind:'skill',skill:'Furtività'},[],d).mode).toBe('normal');expect(resolveCheck(mediumFeat,{kind:'skill',skill:'Furtività',roll:12},[],d).selected).toBe(12);
 const low={...mediumFeat,des:14};d=equip(low,medium);expect(d.ac).toBe(17);expect(d.rows[0].stealthDisadvantage).toBe(false);expect(equip({...mediumFeat,des:20},medium).ac).toBe(18);
 d=equip(mediumFeat,heavy);expect(d.ac).toBe(18);expect(d.rows[0].stealthDisadvantage).toBe(true);expect(checkRollMode(mediumFeat,{kind:'skill',skill:'Furtività'},[],d).mode).toBe('disadvantage');
 d=equip(mediumFeat,medium);expect(checkRollMode({...mediumFeat,indebolimento:1},{kind:'skill',skill:'Furtività'},[],d).mode).toBe('disadvantage');
});
test('heavy armor master reduces only nonmagical weapon damage by 3 before resistance; never falls, spell or other sources',()=>{
 const dh=equip(heavyFeat,heavy),dm=equip(heavyFeat,medium),event={amount:13,kind:'melee-hit',type:'Tagliente',nonmagicalAttack:true,weaponAttack:true};expect(resolveDamageEvent(heavyFeat,event,[],dh).damage).toBe(10);expect(resolveDamageEvent(heavyFeat,{...event,weaponAttack:false},[],dh).damage).toBe(13);expect(resolveDamageEvent(heavyFeat,{...event,nonmagicalAttack:false},[],dh).damage).toBe(13);expect(resolveDamageEvent(heavyFeat,{...event,kind:'fall',type:'Contundente'},[],dh).damage).toBe(13);expect(resolveDamageEvent(heavyFeat,{...event,kind:'ranged-weapon-hit',weaponAttack:false},[],dh).damage).toBe(10);expect(resolveDamageEvent(heavyFeat,{...event,type:'Fuoco'},[],dh).damage).toBe(13);expect(resolveDamageEvent(heavyFeat,event,[],dm).damage).toBe(13);expect(resolveDamageEvent(heavyFeat,{...event,amount:2},[],dh).damage).toBe(0);
 const resistant={...heavyFeat,resistenze:['Tagliente']};expect(resolveDamageEvent(resistant,event,[],dh).damage).toBe(5);
});
test('Fighter class advancement applies the verified prerequisite and +1 Strength only for Heavy Armor Master',()=>{
 const catalog={edition:'2014',classes:[{name:'Guerriero',source:src,progression:[]},{name:'Ladro',source:src,progression:[]}],subclasses:[],feats:[{id:'heavy-feat',name:'Maestro delle Armature Pesanti',source:src},{id:'medium-feat',name:'Maestro delle Armature Medie',source:src}]};
 const hero={...a,slot_incantesimi:classSlots(a)},h=multiclassLevelUpPatch(hero,{name:'Guerriero',asi:{mode:'feat',feat:'heavy-feat'}},catalog);expect(h.for).toBe('17');expect(h.talenti[0].nome).toBe('Maestro delle Armature Pesanti');const m=multiclassLevelUpPatch(hero,{name:'Guerriero',asi:{mode:'feat',feat:'medium-feat'}},catalog);expect(m.for).toBeUndefined();expect(m.talenti[0].nome).toBe('Maestro delle Armature Medie');
 const audit=auditRuleCoverage2014({edition:'2014',classes:[],featInventory:[...catalog.feats,{id:'duelist',name:'Duellante Difensivo',source:src},{id:'shield',name:'Maestro Degli Scudi',source:src},{id:'gwm',name:'Maestro D’Armi Possenti',source:src},{id:'sharp',name:'Tiratore Scelto',source:src}]});expect(audit.feats.map(f=>f.status)).toEqual(['linked','linked','linked','linked','linked','linked']);
});
