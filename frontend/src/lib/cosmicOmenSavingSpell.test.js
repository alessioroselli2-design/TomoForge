import {rollCosmicOmen,applyCosmicOmen,cosmicOmenPool} from './starryForm';
import {cosmicOmenSavingSpellPlan,cosmicOmenSavingSpell} from './cosmicOmenSavingSpell';
import {activateSpell,spellCastBlock} from './characterLivingCards';
import {multiclassComposition,classSlots} from './classFeatures';
const source={edition:'2014'},flame={id:'flame',name:'Fiamma Sacra',type:'spell',source,attributes:{livello:0,tempo_lancio:'1 azione',durata:'Istantanea',concentrazione:'No',gittata:'18 metri',tiro_salvezza:'destrezza',bersagli_massimi:1,bersagli_solo_creature:true,bersagli_aumento_slot:false,tipi_danno:['radioso'],danno_dadi_verificati:{count:1,sides:8,up:0,mode:'save',saveSuccess:'none',fixed:0}}};
const catalog={edition:'2014',subclasses:[{name:'Circolo delle Stelle',parent:'Druido',source}],baseSpells:[flame],baseSpellAccess:[{name:flame.name,spellLevel:0,classes:['cleric'],coreIndexed:true}]};
const base={...multiclassComposition([{classe:'Druido',livello:6,sottoclasse:'Circolo delle Stelle'},{classe:'Chierico',livello:1}]),sag:18,car:16,punti_ferita:44,pf_attuali:35,regolamento:'2014',incantesimi:[{nome:flame.name,classe_incantatrice:'cleric',livello_incantesimo:0,card_id:flame.id}]};
function omen(roll=3){const initial={...base,slot_incantesimi:classSlots(base)},a={...initial,...rollCosmicOmen(initial,roll,[],catalog)};return {...a,...applyCosmicOmen(a,{event:'save',target:'visible',name:'Orco',distance:6,roll:3,beforeRoll:true},[],catalog).patch};}
const input={id:'flame-cast',catalog,cosmicOmenSave:{name:'Orco',before:16,caster:'cleric'},damageRolls:{0:7,1:5}};
test('predeclared unfavorable Omen changes the actual save and damage, without another reaction or slot',()=>{
 const a=omen(),p=cosmicOmenSavingSpellPlan(a,flame,0,input);
 expect(p).toMatchObject({name:'Orco',modifier:-3,casters:[{id:'cleric',dc:15}]});
 expect(spellCastBlock(a,flame,input)).toBe('');
 const patch=activateSpell(a,flame,input),b={...a,...patch};
 expect(b.presagio_cosmico_gioco.last.applied).toEqual({via:'table',before:16,total:13});
 expect(b.turno_gioco).toMatchObject({reaction:true,action:true,lastSpellDamage:{outcome:'failure',total:12}});expect(cosmicOmenPool(b).available).toBe(2);expect(b.slot_incantesimi).toEqual(a.slot_incantesimi);expect(b.pf_attuali).toBe(35);
 expect(cosmicOmenSavingSpellPlan(b,flame,0,input)).toBeNull();
});
test('favorable Omen may cause success; no damage dice or invented damage',()=>{
 const a=omen(2),opts={...input,cosmicOmenSave:{...input.cosmicOmenSave,before:13},damageRolls:{}};
 const p=activateSpell(a,flame,opts);expect(p.presagio_cosmico_gioco.last.applied.total).toBe(16);expect(p.turno_gioco.lastSpellDamage).toMatchObject({outcome:'success',total:0});
});
test.each([{name:'Goblin'},{before:''},{caster:'druid'},{legendary:true,before:20}])('invalid actual target, save or caster blocks %p',patch=>{const a=omen();expect(spellCastBlock(a,flame,{...input,cosmicOmenSave:{...input.cosmicOmenSave,...patch}})).toMatch(/Presagio|Resistenza/);expect(cosmicOmenPool(a).available).toBe(2);});
test('cannot overwrite a different damage outcome, another save modifier, or an unverified/multi-target spell',()=>{
 const a=omen();expect(()=>cosmicOmenSavingSpell(a,flame,0,{...input,damageOutcome:'success'})).toThrow(/Presagio/);
 expect(()=>cosmicOmenSavingSpell(a,flame,0,{...input,monkStunnedSave:{target:'Orco'}})).toThrow(/Presagio/);
 const area={...flame,attributes:{...flame.attributes,bersagli_massimi:4}};expect(cosmicOmenSavingSpellPlan(a,area,0,{catalog:{...catalog,baseSpells:[area]}})).toBeNull();
 expect(cosmicOmenSavingSpellPlan(a,flame,0,{catalog:{...catalog,baseSpells:[]}})).toBeNull();
});
test('already applied or expired omen cannot be used twice',()=>{
 const a=omen(),result=cosmicOmenSavingSpell(a,flame,0,input);expect(()=>cosmicOmenSavingSpell({...a,...result.patch},flame,0,input)).toThrow(/Presagio/);
 const old={...a,turno_gioco:{...a.turno_gioco,round:a.turno_gioco.round+1}};expect(cosmicOmenSavingSpellPlan(old,flame,0,input)).toBeNull();
});
