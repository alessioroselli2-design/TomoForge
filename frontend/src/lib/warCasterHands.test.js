import {somaticHandsPlan} from './warCasterHands';
import {spellCastBlock,activateSpell} from './characterLivingCards';
const source={edition:'2014',title:'Manuale del Giocatore',page:242};
const fire={id:'reference:wc-fire',reference_ids:['wc-fire'],referenceOnly:true,type:'spell',name:'Dardo di Fuoco',source,attributes:{livello:0,tempo_lancio:'1 azione',durata:'Istantanea',gittata:'36 m',concentrazione:'No',casting_components_verified:{verbal:true,somatic:true,material:false,materialExempt:true}}};
const material={...fire,id:'reference:wc-mat',reference_ids:['wc-mat'],name:'Incantesimo materiale dimostrativo',attributes:{...fire.attributes,casting_components_verified:{verbal:true,somatic:true,material:true,materialExempt:true}}};
const catalog={edition:'2014',baseSpells:[fire,material],baseSpellAccess:[{name:fire.name,spellLevel:0,classes:['wizard','sorcerer'],coreIndexed:true},{name:material.name,spellLevel:0,classes:['wizard'],coreIndexed:true}]};
const hands={main:{card_id:'staff',name:'Bastone Ferrato',type:'weapon'},off:{card_id:'shield',name:'Scudo',type:'armor'}};
const a={classe:'Mago',livello:4,regolamento:'2014',for:12,des:14,cos:14,int:16,sag:12,car:12,punti_ferita:30,pf_attuali:30,incantesimi:[{nome:fire.name,classe_incantatrice:'wizard',livello_incantesimo:0,reference_id:'wc-fire'}],equipaggiamento:['Bastone Ferrato','Scudo'],equipaggiamento_attivo:hands};
const opt={catalog,id:'somatic-cast'};
test('verified S-only ordinary spell blocked with actual two occupied hands, not mere inventory; War Caster waives without changing equipment',()=>{
 expect(somaticHandsPlan(a,fire,opt).block).toMatch(/libera una mano/);
 expect(spellCastBlock(a,fire,opt)).toMatch(/Componenti somatiche/);
 const open={...a,equipaggiamento_attivo:{main:hands.main}};
 expect(somaticHandsPlan(open,fire,opt)).toBeNull();
 expect(spellCastBlock(open,fire,opt)).toBe('');
 const feat={...a,talenti:['Incantatore da Guerra']};
 expect(spellCastBlock(feat,fire,opt)).toBe('');
 const cast=activateSpell(feat,fire,opt);
 expect(cast.turno_gioco).toMatchObject({action:true,lastSomaticCasting:{spell:fire.name,method:'war-caster',hands:['Bastone Ferrato','Scudo']}});
 expect(cast).not.toHaveProperty('equipaggiamento_attivo');
 expect(feat.equipaggiamento_attivo).toEqual(hands);
});
test('materiel-active and special casts use their own rule; two arbitrary held objects cannot be treated as weapons',()=>{
 expect(somaticHandsPlan(a,material,opt)).toBeNull();
 expect(somaticHandsPlan(a,fire,{...opt,specialCast:true})).toBeNull();
 const b={...a,talenti:['Incantatore da Guerra'],equipaggiamento_attivo:{main:{card_id:'book',name:'Libro',type:'item'},off:{card_id:'gem',name:'Gemma',type:'item'}}};
 expect(somaticHandsPlan(b,fire,opt).block).toMatch(/libera una mano/);
 const shield={...b,equipaggiamento_attivo:{...b.equipaggiamento_attivo,off:{card_id:'sh',name:'Protezione degli Antichi',type:'item'}}};
 expect(somaticHandsPlan(shield,fire,{...opt,dynamic:{status:'ready',rows:[{card_id:'sh',kind:'shield'}]}}).method).toBe('war-caster');
});
test('known Subtle Spell waives somatic hands but does not grant itself or rewrite inventory',()=>{
 const b={...a,classe:'Stregone',livello:4,car:16,metamagia_conosciuta:['subtle'],incantesimi:[{nome:fire.name,classe_incantatrice:'sorcerer',livello_incantesimo:0,reference_id:'wc-fire'}]};
 expect(somaticHandsPlan(b,fire,{...opt,metamagic:'subtle'}).method).toBe('subtle');
 expect(spellCastBlock(b,fire,{...opt,metamagic:'subtle'})).toBe('');
 expect(somaticHandsPlan({...b,metamagia_conosciuta:[]},fire,{...opt,metamagic:'subtle'}).block).toMatch(/libera una mano/);
});
