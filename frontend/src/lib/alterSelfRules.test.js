import {alterSelfProfile,moonAlterSelfKnown,alterSelfActive,changeAlterAppearance,validAlterSelfEffect} from './alterSelfRules';
import {knownSpell,grantedFreeSpell,activateSpell,nextRound,endEffect} from './characterLivingCards';
import {movementDeclaredModes} from './classMovementSpeed';
import {weaponAttackProfile,resolveWeaponDice} from './weaponAttackRules';
import {classFeatures,featurePool,multiclassComposition} from './classFeatures';
const src={edition:'2014',title:'Fixture'},spell={id:'reference:alter',reference_ids:['alter'],type:'spell',name:'Alterare Se Stesso',source:src,attributes:{livello:2,tempo_lancio:'1 azione',gittata:'Incantatore',durata:'Concentrazione, fino a 1 ora',concentrazione:'Sì',scuola:'Trasmutazione'}};
const catalog={edition:'2014',baseSpells:[spell],baseSpellAccess:[{name:spell.name,spellLevel:2,classes:['wizard','sorcerer'],coreIndexed:true}]};
const base={for:16,des:14,cos:14,int:12,sag:16,car:10,punti_ferita:100,pf_attuali:95,classe_armatura:15,velocita:'9 m',regolamento:'2014',slot_incantesimi:[{livello:2,totale:3,usati:1,recupero:'lungo'}]};
const mix=(druid,fighter,sub='Circolo della Luna')=>({...base,...multiclassComposition([{classe:'Druido',livello:druid,sottoclasse:sub},{classe:'Guerriero',livello:fighter,sottoclasse:fighter>=3?'Campione':''}]),slot_incantesimi:base.slot_incantesimi});
const a=mix(14,2),o={catalog,id:'alter-fixture',slot:'free',specialCast:true,freeFeature:'moon-alter-self'},m=(a,p)=>({...a,...p});
test('Moon 14 grants verified at-will Alter Self independently of total level or other circles; no slot spent',()=>{
 expect(alterSelfProfile(spell,catalog)).toMatchObject({level:2});expect(moonAlterSelfKnown(a,spell,{catalog})).toBe(true);expect(knownSpell(a,spell,{catalog})).toBe(true);expect(grantedFreeSpell(a,spell,{catalog})).toMatchObject({available:Infinity,total:Infinity});expect(featurePool(a,classFeatures(a).find(f=>f.id==='moon-alter-self')).available).toBe(Infinity);
 for(const low of [mix(13,3),mix(14,2,'Circolo delle Stelle')])expect(()=>activateSpell(low,spell,{...o,alterSelfChoice:{mode:'aquatic'}})).toThrow();
 expect(()=>activateSpell(a,spell,{...o,alterSelfChoice:{mode:'unknown'}})).toThrow();expect(()=>activateSpell(a,spell,{catalog,id:'normal',slot:'auto',alterSelfChoice:{mode:'aquatic'}})).toThrow(/Mille Forme/);
 const b=m(a,activateSpell(a,spell,{...o,alterSelfChoice:{mode:'aquatic'}}));expect(b.slot_incantesimi).toEqual(a.slot_incantesimi);expect(b.turno_gioco.action).toBe(true);expect(alterSelfActive(b)).toMatchObject({concentration:true,remaining_rounds:600,alter_self:{mode:'aquatic'}});expect(movementDeclaredModes(b).swim).toBe(movementDeclaredModes(b).walk);expect(movementDeclaredModes(m(b,endEffect(b,'alter-fixture'))).swim).toBeNull();
});
test('natural weapon is magical unarmed melee with its selected 1d6 type, +1 attack and damage; nothing on held or expired effect',()=>{
 const b=m(a,activateSpell(a,spell,{...o,alterSelfChoice:{mode:'natural',damageType:'perforante'}}));const p=weaponAttackProfile(b,null,{mode:'melee',outcome:'hit'},catalog);
 expect(p).toMatchObject({attackModifier:9,damageModifier:4,damageType:'perforante',die:6,diceCount:1});expect(resolveWeaponDice(p,[4]).total).toBe(8);const c=m(b,endEffect(b,'alter-fixture'));expect(weaponAttackProfile(c,null,{mode:'melee',outcome:'hit'},catalog)).toMatchObject({attackModifier:8,damageModifier:3,damageType:'contundente'});
 expect(()=>activateSpell(a,spell,{...o,alterSelfChoice:{mode:'natural',damageType:'fuoco'}})).toThrow();
});
test('appearance is cosmetic, changes again only as action while same effect is active; ordinary wizard may choose same spell with slot',()=>{
 const wiz={...base,classe:'Mago',livello:4,sottoclasse:'Scuola di Trasmutazione',incantesimi:[{nome:spell.name,reference_id:'alter',livello_incantesimo:2,classe_incantatrice:'wizard',preparato:true}]};const a2=m(wiz,activateSpell(wiz,spell,{catalog,id:'normal',slot:0,alterSelfChoice:{mode:'appearance',appearance:'Viandante con barba'}}));
 expect(a2.slot_incantesimi[0].usati).toBe(2);expect(a2.for).toBe(wiz.for);expect(()=>changeAlterAppearance(a2,'normal','Altro aspetto')).toThrow();const b=m(a2,nextRound(a2)),c=m(b,changeAlterAppearance(b,'normal','Viandante senza barba'));expect(c.turno_gioco.action).toBe(true);expect(alterSelfActive(c).alter_self.appearance).toBe('Viandante senza barba');expect(validAlterSelfEffect({...alterSelfActive(c),alter_self:{version:1,mode:'appearance',appearance:'',extra:true}})).toBe(false);
});
test('Master of Myriad Forms gives the same verified transformation at Warlock 15, with no pact or ordinary slot spent',()=>{
 const w={...base,...multiclassComposition([{classe:'Warlock',livello:15,sottoclasse:'L’Immondo'},{classe:'Guerriero',livello:2,sottoclasse:''}]),suppliche_conosciute:['master-myriad'],slot_incantesimi:[...base.slot_incantesimi,{livello:5,totale:3,usati:1,recupero:'breve',origine:'tf:pact'}]};
 const opt={catalog,id:'master-myriad',invocation:true,invocationSelf:true,alterSelfChoice:{mode:'aquatic'}};
 const b=m(w,activateSpell(w,spell,opt));expect(b.slot_incantesimi).toEqual(w.slot_incantesimi);expect(b.turno_gioco.action).toBe(true);expect(alterSelfActive(b)).toMatchObject({remaining_rounds:600,concentration:true,alter_self:{mode:'aquatic'}});expect(movementDeclaredModes(b).swim).toBe(movementDeclaredModes(b).walk);
 expect(()=>activateSpell(w,spell,{...opt,invocationSelf:false})).toThrow(/te stesso/);
 const tooLow={...w,...multiclassComposition([{classe:'Warlock',livello:14,sottoclasse:'L’Immondo'},{classe:'Guerriero',livello:3,sottoclasse:'Campione'}])};expect(()=>activateSpell(tooLow,spell,opt)).toThrow();
 const c=m(m(b,nextRound(b)),endEffect(b,'master-myriad'));const d=m(c,activateSpell(c,spell,{...opt,alterSelfChoice:{mode:'natural',damageType:'tagliente'}}));expect(d.slot_incantesimi).toEqual(w.slot_incantesimi);expect(weaponAttackProfile(d,null,{mode:'melee',outcome:'hit'},catalog)).toMatchObject({damageType:'tagliente',die:6,damageModifier:4});
});
