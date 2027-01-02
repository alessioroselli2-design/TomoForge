import {absorbResistance,absorbRider,absorbRiderPlan,resolveAbsorbRider,absorbElementsAvailability,validAbsorbElementsEffect} from './absorbElementsRules';
import {activateSpell,spellCastBlock,nextRound,activeEffects} from './characterLivingCards';
import {resolveDamageEvent,canResolveDamage,damageReactionOptions} from './advancedClassRules';
import {multiclassComposition} from './classFeatures';
import {turnState} from './turnActions';
const source={edition:'2014',title:'Guida Onnicomprensiva di Xanathar',page:151};
const card={id:'reference:absorb',reference_ids:['absorb'],referenceOnly:true,type:'spell',name:'Assorbire Elementi',source,attributes:{livello:1,tempo_lancio:'1 reazione',durata:'1 round',concentrazione:false,gittata:'Incantatore',scuola:'Abiurazione',casting_components_verified:{verbal:false,somatic:true,material:false,materialExempt:true},absorb_elements_verified:{types:['acido','freddo','fulmine','fuoco','tuono'],sides:6,up:1,resistance:'next-turn',rider:'first-melee-hit-next-turn'}}};
const catalog={edition:'2014',classes:[{name:'Druido',source},{name:'Guerriero',source,progression:[{level:5,label:'Attacco Extra'}]}],baseSpells:[card],baseSpellAccess:[{name:card.name,spellLevel:1,classes:['druid','ranger','sorcerer','wizard'],coreIndexed:true}]};
const a={...multiclassComposition([{classe:'Druido',livello:4},{classe:'Guerriero',livello:2}]),regolamento:'2014',int:12,car:12,for:14,des:14,cos:14,sag:16,punti_ferita:50,pf_attuali:50,classe_armatura:14,incantesimi:[{nome:card.name,reference_id:'absorb',classe_incantatrice:'druid',livello_incantesimo:1}],slot_incantesimi:[{livello:1,totale:4,usati:0,recupero:'lungo'},{livello:2,totale:3,usati:0,recupero:'lungo'}]};
const e={amount:13,kind:'other',type:'Fuoco',reaction:'absorb-elements',absorbInput:{slot:1,outside:true}};
const hit=(actor,event=e)=>resolveDamageEvent(actor,event,[],undefined,catalog);
test('actual incoming elemental damage consumes reaction and chosen slot, then same-type resistance and only next-turn rider',()=>{
 expect(canResolveDamage(a,[],undefined,catalog)).toBe(true);expect(damageReactionOptions(a,'other',[],undefined,catalog,'Fuoco').map(x=>x.key)).toContain('absorb-elements');
 const r=hit(a),b={...a,...r.patch};expect(r.damage).toBe(6);expect(Number(b.pf_attuali)).toBe(44);expect(b.slot_incantesimi[1].usati).toBe(1);expect(b.slot_incantesimi[0].usati).toBe(0);expect(turnState(b)).toMatchObject({reaction:true,action:false});
 expect(activeEffects(b)[0]).toMatchObject({name:card.name,remaining_rounds:2,absorb_elements:{type:'fuoco',slotLevel:2,triggerDamage:13,caster:'druid'}});expect(absorbResistance(b)).toBe('fuoco');expect(absorbRider(b)).toBeNull();
 expect(hit(b,{amount:11,type:'Fuoco'}).damage).toBe(5);expect(hit(b,{amount:11,type:'Freddo'}).damage).toBe(11);expect(()=>hit(b)).toThrow(/reazione/i);
 const c={...b,...nextRound(b)};expect(absorbResistance(c)).toBe('');expect(absorbRider(c)).toBeTruthy();expect(hit(c,{amount:11,type:'Fuoco'}).damage).toBe(11);
 expect(absorbRiderPlan(c,{mode:'ranged',outcome:'hit'})).toBeNull();expect(absorbRiderPlan(c,{mode:'melee',outcome:'miss'})).toBeNull();expect(absorbRiderPlan(c,{mode:'melee',outcome:'hit',outside:true})).toBeNull();
 expect(()=>resolveAbsorbRider(c,{mode:'melee',outcome:'critical'},[1,2])).toThrow(/4d6/);const rider=resolveAbsorbRider(c,{mode:'melee',outcome:'critical'},[1,2,3,4]);expect(rider.event).toEqual({type:'fuoco',slotLevel:2,rolls:[1,2,3,4],total:10});expect(absorbRider({...c,...rider.patch})).toBeNull();
 expect(activeEffects({...c,...nextRound(c)})).toEqual([]);
});
test('existing resistance never stacks; successful Dex save first, no false trigger at zero damage or wrong type',()=>{
 const resistant={...a,resistenze:['Fuoco']};expect(hit(resistant).damage).toBe(6);
 expect(hit(a,{...e,kind:'dex-success'}).damage).toBe(3);
 expect(()=>hit(a,{...e,amount:0})).toThrow(/annullato/);expect(()=>hit(resistant,{...e,amount:1})).toThrow(/annullato/);
 expect(()=>hit(a,{...e,type:'Forza'})).toThrow(/reazione/);expect(spellCastBlock(a,card,{catalog,id:'fake',slot:0})).toMatch(/Registra danni/);
 expect(absorbElementsAvailability({...a,incantesimi:[]},catalog)).toBeNull();expect(absorbElementsAvailability({...a,regolamento:'2024'},catalog)).toBeNull();
 const noProfile={...catalog,baseSpells:[{...card,attributes:{...card.attributes,absorb_elements_verified:undefined}}]};expect(absorbElementsAvailability(a,noProfile)).toBeNull();
 const b={...a,...hit(a).patch};expect(validAbsorbElementsEffect({...b.effetti_attivi[0],absorb_elements:{...b.effetti_attivi[0].absorb_elements,slotLevel:10}})).toBe(false);
});

test('weapon ledger spends the charged rider automatically on first actual hit, with critical dice, not on a miss or thrown attack',()=>{
 const {recordClassAttack,attackLedger}=require('./combatActions');const {gameClassContexts}=require('./classFeatures');
 const d={...a,...multiclassComposition([{classe:'Druido',livello:4},{classe:'Guerriero',livello:5}]),equipaggiamento:['Pugnale']};
 const cat={...catalog,weapons:[{id:'Pugnale',name:'Pugnale',source,category:'semplice_mischia',finesse:true,thrown:true,light:true,properties:'Accurata, Lancio, Leggera'}]};
 const active={...d,...hit(d).patch},ready={...active,...nextRound(active)};
 const attack=(x,input)=>({...x,...recordClassAttack(x,gameClassContexts(x).find(c=>c.id==='druid'),cat,{weaponId:'Pugnale',mode:'melee',roll:'normal',outcome:'hit',target:'other',nearbyEnemy:false,...input})});
 const missed=attack(ready,{outcome:'miss'});expect(absorbRider(missed)).toBeTruthy();expect(attackLedger(missed)[0].absorbElements).toBeUndefined();
 const thrown=attack(ready,{mode:'ranged'});expect(absorbRider(thrown)).toBeTruthy();
 expect(()=>attack(missed,{})).toThrow(/2d6/);const spent=attack(missed,{absorbRolls:[3,5]});expect(attackLedger(spent)[1].absorbElements).toEqual({type:'fuoco',slotLevel:2,rolls:[3,5],total:8});expect(absorbRider(spent)).toBeNull();
 const crit=attack(ready,{outcome:'critical',absorbRolls:[1,2,3,4]});expect(attackLedger(crit)[0].absorbElements.total).toBe(10);
});
test('verified melee spell hit consumes the rider and records extra elemental dice separately',()=>{
 const whip={id:'reference:whip',reference_ids:['whip'],type:'spell',name:'Frusta di Spine',attributes:{livello:0,tempo_lancio:'1 azione',durata:'Istantanea',concentrazione:false,gittata:'9 metri',scuola:'Trasmutazione',attacco_incantesimo:'melee',danno_dadi_verificati:{count:1,sides:6,up:0,fixed:0,mode:'attack',saveSuccess:null},tipi_danno:['perforante'],infligge_danno:true}};
 const cat={...catalog,baseSpells:[card,whip],baseSpellAccess:[...catalog.baseSpellAccess,{name:whip.name,spellLevel:0,classes:['druid'],coreIndexed:true}]};
 const d={...a,incantesimi:[...a.incantesimi,{nome:whip.name,reference_id:'whip',classe_incantatrice:'druid',livello_incantesimo:0}]};
 const active={...d,...hit(d).patch},ready={...active,...nextRound(active)};
 const opt={catalog:cat,id:'whip-hit',damageOutcome:'hit',damageRolls:[2,3],absorbRolls:[3,4]};
 expect(spellCastBlock(ready,whip,{...opt,absorbRolls:[]})).toMatch(/2d6/);
 const b={...ready,...activateSpell(ready,whip,opt)};expect(turnState(b).lastAbsorbSpellRider).toMatchObject({name:'Frusta di Spine',total:7,type:'fuoco',outcome:'hit'});expect(absorbRider(b)).toBeNull();
});

test('rests expire both phases, even if the round counter is not advanced; first hit in a multiattack alone receives the rider',()=>{
 const {restGame}=require('./characterPlay'),{resolveAbsorbSequence}=require('./absorbElementsRules');
 const active={...a,...hit(a).patch},ready={...active,...nextRound(active)};
 expect(absorbResistance({...active,...restGame(active,'breve')})).toBe('');expect(absorbRider({...ready,...restGame(ready,'lungo')})).toBeNull();
 const ev=[{mode:'melee',outcome:'miss'},{mode:'ranged',outcome:'hit'},{mode:'melee',outcome:'hit'},{mode:'melee',outcome:'critical'}];
 const r=resolveAbsorbSequence(ready,ev,[undefined,undefined,[2,6],undefined]);expect(r.index).toBe(2);expect(r.event.total).toBe(8);expect(absorbRider({...ready,...r.patch})).toBeNull();
 expect(()=>resolveAbsorbSequence(ready,ev,[undefined,undefined,[2,6],[1,2,3,4]])).toThrow(/primo colpo/);
});

test('each verified normal class uses its own knowledge source and shared listed slot, not a noncasting multiclass level',()=>{
 for(const [name,id] of [['Druido','druid'],['Ranger','ranger'],['Stregone','sorcerer'],['Mago','wizard'],['Artefice','artificer']]){
  const cat={...catalog,classes:[{name,source},{name:'Guerriero',source}],baseSpellAccess:[{name:card.name,spellLevel:1,classes:['druid','ranger','sorcerer','wizard','artificer'],coreIndexed:true}]};
  const hero={...a,...multiclassComposition([{classe:name,livello:3},{classe:'Guerriero',livello:2}]),incantesimi:[{nome:card.name,reference_id:'absorb',classe_incantatrice:id,livello_incantesimo:1}],...(id==='artificer'?{equipaggiamento:['Arnesi da Scasso'],equipaggiamento_attivo:{main:{card_id:'tools',name:'Arnesi da Scasso',type:'item'},off:{card_id:'shield',name:'Scudo',type:'armor'}}}:{})};
  const result=resolveDamageEvent(hero,e,[],undefined,cat),b={...hero,...result.patch};expect(result.damage).toBe(6);expect(b.effetti_attivi[0].absorb_elements.caster).toBe(id);if(id==='artificer'){expect(b.effetti_attivi[0].absorb_elements.focus).toEqual({kind:'tool',id:'tools',name:'Arnesi da Scasso',held:true});expect(()=>resolveDamageEvent({...hero,equipaggiamento_attivo:{}},e,[],undefined,cat)).toThrow(/impugna/);}
 }
});
test('Subtle Spell pays a sorcery point and permits the occupied hands only on the real trigger',()=>{
 const caster={...a,...multiclassComposition([{classe:'Stregone',livello:4},{classe:'Guerriero',livello:2}]),car:16,metamagia_conosciuta:['subtle'],incantesimi:[{nome:card.name,reference_id:'absorb',classe_incantatrice:'sorcerer',livello_incantesimo:1}],risorse_gioco:[{id:'tf:sorcery',nome:'Punti Stregoneria',totale:4,usati:0,recupero:'lungo'}],equipaggiamento:['Spada','Scudo'],equipaggiamento_attivo:{main:{card_id:'sword',name:'Spada',type:'weapon'},off:{card_id:'shield',name:'Scudo',type:'armor'}}};
 const cat={...catalog,classes:[{name:'Stregone',source},{name:'Guerriero',source}]};
 expect(()=>resolveDamageEvent(caster,e,[],undefined,cat)).toThrow(/libera una mano/);
 const result=resolveDamageEvent(caster,{...e,absorbInput:{...e.absorbInput,subtle:true}},[],undefined,cat);expect(result.damage).toBe(6);expect(result.patch.risorse_gioco.find(r=>r.id==='tf:sorcery').usati).toBe(1);expect(result.patch.slot_incantesimi[1].usati).toBe(1);
});
