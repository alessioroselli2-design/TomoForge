import {chooseWarlockPact,conjurePactBlade,registerPactBladePosition} from './warlockPacts';
import {pactBladeFocusInfo} from './pactBladeFocus';
import {activateSpell,nextRound} from './characterLivingCards';
import {classSlots,multiclassComposition} from './classFeatures';
const src={edition:'2014'},sword={id:'sword',name:'Spada lunga',category:'guerra_mischia',damageDice:'1d8',damageType:'tagliente',source:src};
const spell={id:'spell',name:'Armatura Magica',type:'spell',source:src,attributes:{livello:1,tempo_lancio:'1 azione',durata:'8 ore',concentrazione:false,casting_components_verified:{verbal:true,somatic:true,material:true,materialExempt:true}}};
const catalog={edition:'2014',classes:[{name:'Warlock',source:src,progression:[{level:3,label:'I Doni del Patto'}]},{name:'Mago',source:src,progression:[]}],weapons:[sword],baseSpells:[spell],baseSpellAccess:[{name:spell.name,spellLevel:1,classes:['warlock','wizard'],coreIndexed:true}]};
const initial={classe:'Warlock',sottoclasse:'L’Immondo',livello:5,regolamento:'2014',car:16,for:14,des:12,punti_ferita:40,pf_attuali:40,suppliche_conosciute:['improved-pact-weapon'],incantesimi:[{nome:spell.name,classe_incantatrice:'warlock',livello_incantesimo:1,preparato:true}]};
function base(){let a={...initial,...chooseWarlockPact(initial,catalog,'blade'),slot_incantesimi:classSlots(initial)};a={...a,...conjurePactBlade(a,catalog,'sword','main')};return {...a,...nextRound(a)};}
test('actual held Pact Weapon focus can pay ordinary material components on a Warlock cast and is recorded',()=>{const a=base();expect(pactBladeFocusInfo(a,spell,{catalog})).toMatchObject({available:true,caster:'warlock',weapon:'Spada lunga'});const p=activateSpell(a,spell,{catalog,id:'focus',pactFocus:true,slot:'0'});expect(p.turno_gioco.lastPactFocus).toMatchObject({name:spell.name,weapon:'Spada lunga',caster:'warlock'});expect(p.slot_incantesimi[0].usati).toBe(1);const dropped={...a,...registerPactBladePosition(a,{kind:'drop',distance:1})};expect(()=>activateSpell(dropped,spell,{catalog,id:'bad',pactFocus:true,slot:'0'})).toThrow(/Impugna/);});
test('does not replace costly or consumed materials, or act as a Wizard focus',()=>{const a=base(),costly={...spell,attributes:{...spell.attributes,casting_components_verified:{...spell.attributes.casting_components_verified,materialExempt:false}}},cat={...catalog,baseSpells:[costly]};expect(pactBladeFocusInfo(a,costly,{catalog:cat}).available).toBe(false);expect(()=>activateSpell(a,costly,{catalog:cat,id:'cost',pactFocus:true})).toThrow(/costose/);const multi={...a,...multiclassComposition([{classe:'Warlock',livello:5},{classe:'Mago',livello:2}]),incantesimi:[{nome:spell.name,classe_incantatrice:'wizard',livello_incantesimo:1,preparato:true}]};expect(pactBladeFocusInfo(multi,spell,{catalog,mentalCastSource:'wizard'}).available).toBe(false);});
test('bound magic focus must still match the held verified live card and base weapon',()=>{
 const {bindPactBlade}=require('./warlockPacts');
 const chosen={...initial,...chooseWarlockPact(initial,catalog,'blade'),slot_incantesimi:classSlots(initial),equipaggiamento:[{card_id:'magic',nome:'Spada +2'}],equipaggiamento_attivo:{main:{card_id:'magic',name:'Spada +2',type:'weapon'}}};
 const ref={id:'ref-magic',magic:true,artifact:false,sentient:false,baseName:sword.name}, row={kind:'weapon',slot:'main',card_id:'magic',name:'Spada +2',weaponBonus:2,pactReference:ref},dynamic={status:'ready',rows:[row]};
 const a={...chosen,...bindPactBlade(chosen,catalog,dynamic,{cardId:'magic',baseId:sword.id,minutes:60,completed:true})};
 expect(pactBladeFocusInfo(a,spell,{catalog,dynamic})).toMatchObject({available:true,weapon:'Spada +2'});
 for(const bad of [{status:'loading'},{status:'ready',rows:[]},{status:'ready',rows:[{...row,pactReference:{...ref,id:'wrong'}}]},{status:'ready',rows:[{...row,pactReference:{...ref,sentient:true}}]},{status:'ready',rows:[{...row,pactReference:{...ref,baseName:'Pugnale'}}]}]){
  expect(pactBladeFocusInfo(a,spell,{catalog,dynamic:bad}).available).toBe(false);
  expect(()=>activateSpell(a,spell,{catalog,dynamic:bad,id:'stale',pactFocus:true})).toThrow(/verific/);
 }
 expect(activateSpell(a,spell,{catalog,dynamic,id:'valid',pactFocus:true}).turno_gioco.lastPactFocus.weapon).toBe('Spada +2');
});
