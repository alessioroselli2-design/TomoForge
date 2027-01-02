import {activateSpell,nextRound,activeEffects} from './characterLivingCards';
import {illusionDefenseState,dismissMirror,illusionDefenseProfile} from './illusionDefenseRules';
import {resolveDamageEvent,canResolveDamage} from './advancedClassRules';
import {restGame} from './characterPlay';
import {multiclassComposition,classSlots} from './classFeatures';
const mk=(id,name,profile,concentration)=>({id,type:'spell',name,reference_ids:[id],attributes:{livello:2,tempo_lancio:'1 azione',durata:concentration?'Concentrazione, fino a 1 minuto':'1 minuto',gittata:'Incantatore',concentrazione:concentration,illusion_defense_verified:profile}});
const mirror=mk('mirror','Immagine Speculare',{kind:'mirror',duplicates:3,thresholds:[11,8,6],acBase:10},false);
const blur=mk('blur','Sfocatura',{kind:'blur',disadvantage:true},true);
const catalog={edition:'2014',baseSpells:[mirror,blur],baseSpellAccess:[mirror,blur].map(c=>({name:c.name,spellLevel:2,classes:['wizard'],coreIndexed:true}))};
const a={...multiclassComposition([{classe:'Guerriero',livello:1},{classe:'Mago',livello:3,sottoclasse:'Scuola di Invocazione'}]),for:14,des:16,cos:14,int:16,classe_armatura:15,pf_attuali:'38',punti_ferita:'38',incantesimi:[mirror,blur].map(c=>({nome:c.name,reference_id:c.id,classe_incantatrice:'wizard',livello_incantesimo:2,preparato:true}))};
a.slot_incantesimi=classSlots(a);
const merge=(a,p)=>({...a,...p}),cast=(a,c)=>merge(a,activateSpell(a,c,{catalog,id:c.id}));
const hit=(a,input={},other={})=>resolveDamageEvent(a,{kind:'visible-hit',amount:8,type:'Tagliente',attackTotal:14,illusionInput:{sight:'normal',natural:12,redirect:6,...input},...other},[],undefined,catalog);

test('mirror source gated, action and slot once; each actual redirect changes only the duplicate count',()=>{
 let b=cast(a,mirror);expect(canResolveDamage(b)).toBe(true);
 expect(illusionDefenseState(b).mirror.illusion_defense.duplicates).toBe(3);
 expect(b.slot_incantesimi.find(s=>s.livello===2).usati).toBe(1);
 expect(b.turno_gioco.action).toBe(true);
 let r=hit(b,{}, {attackTotal:12});expect(r.damage).toBe(0);expect(r.patch).toEqual({});
 r=hit(b);expect(r.damage).toBe(0);b=merge(b,r.patch);expect(illusionDefenseState(b).mirror.illusion_defense.duplicates).toBe(2);
 expect(()=>hit(b,{}, {reaction:'uncanny-dodge'})).toThrow();
 r=hit(b,{redirect:8,natural:20},{attackTotal:10});b=merge(b,r.patch);expect(illusionDefenseState(b).mirror.illusion_defense.duplicates).toBe(1);
 r=hit(b,{redirect:11},{attackTotal:14});b=merge(b,r.patch);expect(illusionDefenseState(b).mirror).toBeNull();expect(b.pf_attuali).toBe('38');
 expect(illusionDefenseProfile(mirror,{edition:'2014',baseSpells:[]})).toBeNull();
 expect(illusionDefenseProfile(mirror,{...catalog,subclassSpells:[{...mirror,attributes:{...mirror.attributes,illusion_defense_verified:{...mirror.attributes.illusion_defense_verified,duplicates:2}}}]})).toBeNull();
});

test('illusions bypassed by actual senses, no attack roll for damage spells, dismissal consumes action, and rest expires duplicates',()=>{
 let b=cast(a,mirror);
 expect(hit(b,{sight:'sees-through',redirect:''},{attackTotal:17}).damage).toBe(8);
 expect(hit(b,{redirect:5},{attackTotal:12}).damage).toBe(0);
 expect(resolveDamageEvent(b,{amount:7,kind:'other',type:'Fuoco'}).damage).toBe(7);
 expect(()=>dismissMirror(b,'mirror')).toThrow();
 b=merge(b,nextRound(b));expect(dismissMirror(b,'mirror')).toMatchObject({effetti_attivi:[],turno_gioco:{action:true}});
 expect(restGame(b,'breve').effetti_attivi).toEqual([]);
 const forged={...illusionDefenseState(b).mirror,illusion_defense:{version:1,kind:'mirror',duplicates:4}};expect(()=>activeEffects({effetti_attivi:[forged]})).toThrow();
});

test('Blur concentrates and requires actual disadvantage or cancellation; Mirror redirect resolves first',()=>{
 let b=cast(a,blur);
 expect(illusionDefenseState(b).blur.concentration).toBe(true);
 expect(()=>hit(b,{redirect:''},{incomingAttackMode:'normal',attackTotal:17})).toThrow(/svantaggio/);
 expect(hit(b,{redirect:''},{incomingAttackMode:'disadvantage',attackTotal:17}).damage).toBe(8);
 expect(hit(b,{redirect:''},{incomingAttackMode:'normal',incomingOtherAdvantage:true,attackTotal:17}).damage).toBe(8);
 expect(hit(b,{redirect:'',sight:'sees-through'},{incomingAttackMode:'normal',attackTotal:17}).damage).toBe(8);
 b=merge(b,nextRound(b));b=cast(b,mirror);
 expect(hit(b,{redirect:6},{incomingAttackMode:'normal',attackTotal:14}).damage).toBe(0);
 expect(illusionDefenseState(b).blur).not.toBeNull();
 expect(restGame(b,'breve').effetti_attivi).toEqual([]);
});

test('actual Wild Shape Dexterity controls duplicate AC rather than the stored humanoid score',()=>{
 const {applyClassFeature}=require('./classFeatures'),beasts=require('./wildShapeFixtures').catalog;
 const body={...a,...multiclassComposition([{classe:'Mago',livello:3,sottoclasse:'Scuola di Invocazione'},{classe:'Druido',livello:2,sottoclasse:'Circolo della Luna'}]),des:18,sag:16};
 body.slot_incantesimi=classSlots(body);
 let b=cast(body,mirror);b=merge(b,nextRound(b));
 b=merge(b,applyClassFeature(b,'wild-shape',{catalog:beasts,recordId:'Lupo'}));
 const result=hit(b,{}, {attackTotal:12});
 expect(result.damage).toBe(0);
 expect(result.effects[0]).toContain('CA 12');
 expect(illusionDefenseState(merge(b,result.patch)).mirror.illusion_defense.duplicates).toBe(2);
});

test('Among the Dead prevents targeting before a duplicate is destroyed, and a successful save remains recorded even on redirection',()=>{
 const body={...a,...multiclassComposition([{classe:'Mago',livello:3,sottoclasse:'Scuola di Invocazione'},{classe:'Warlock',livello:1,sottoclasse:"L'Imperituro"}]),car:16};
 body.slot_incantesimi=classSlots(body);
 const b=cast(body,mirror),ward={target:'Zombi',undead:true,targeted:true,modifier:0};
 const failed=hit(b,{}, {undyingWard:{...ward,save:2}});
 expect(failed).toMatchObject({damage:0,targetPrevented:true,patch:{patrono_imperituro_gioco:{last:{success:false}}}});
 expect(illusionDefenseState(merge(b,failed.patch)).mirror.illusion_defense.duplicates).toBe(3);
 const passed=hit(b,{}, {undyingWard:{...ward,save:20}});
 expect(passed).toMatchObject({damage:0,illusionPrevented:true,patch:{patrono_imperituro_gioco:{last:{success:true}}}});
 expect(illusionDefenseState(merge(b,passed.patch)).mirror.illusion_defense.duplicates).toBe(2);
});

test('Shield AC protects the caster but does not raise duplicate CA; a natural 1 never removes a duplicate',()=>{
 const shield={id:'reference:shield',type:'spell',name:'Scudo',attributes:{livello:1,tempo_lancio:'1 reazione',durata:'1 round',concentrazione:false,shield_spell_verified:{armorBonus:5,magicMissileImmunity:true,duration:'next-turn'}}};
 const c={...catalog,baseSpells:[...catalog.baseSpells,shield],baseSpellAccess:[...catalog.baseSpellAccess,{name:'Scudo',spellLevel:1,classes:['wizard'],coreIndexed:true}]};
 let b=cast({...a,incantesimi:[...a.incantesimi,{nome:'Scudo',classe_incantatrice:'wizard',livello_incantesimo:1}]},mirror);
 b=merge(b,activateSpell(b,shield,{catalog:c,id:'shield',slot:0,reactionOutside:true,shieldSpell:{trigger:'attack',targeted:true,attackTotal:18,natural20:false}}));
 expect(hit(b,{natural:1},{attackTotal:99}).patch).toEqual({});
 expect(hit(b,{redirect:5},{attackTotal:17})).toMatchObject({damage:0,patch:{}});
 const duplicate=hit(b,{redirect:6},{attackTotal:13});expect(duplicate.damage).toBe(0);expect(illusionDefenseState(merge(b,duplicate.patch)).mirror.illusion_defense.duplicates).toBe(2);
});

test('Wild Magic Mirror Image creates a verified three-duplicate effect without slot, action or lost concentration; a new cast replaces it',()=>{
 const {wildCastOpportunity,resolveWildSurge,resolveWildEffect}=require('./wildSorcery');
 const triggers={id:'thunder',name:'Onda Tonante',type:'spell',attributes:{livello:1,tempo_lancio:'1 azione',durata:'Istantanea',concentrazione:false,classi:['Stregone']}};
 const c={...catalog,baseSpells:[mirror,blur,triggers],baseSpellAccess:[...catalog.baseSpellAccess.map(r=>({...r,classes:['sorcerer']})),{name:triggers.name,spellLevel:1,classes:['sorcerer'],coreIndexed:true}]};
 const body={...a,...multiclassComposition([{classe:'Stregone',livello:3,sottoclasse:'Magia Selvaggia'},{classe:'Guerriero',livello:1}]),car:16,incantesimi:[mirror,blur,triggers].map(m=>({nome:m.name,classe_incantatrice:'sorcerer',livello_incantesimo:m.attributes.livello,preparato:true}))};body.slot_incantesimi=classSlots(body);
 let b=merge(body,activateSpell(body,blur,{catalog:c,id:'blur'}));
 b=merge(b,nextRound(b));b=merge(b,wildCastOpportunity(b,triggers,1,{catalog:c}));b=merge(b,resolveWildSurge(b,{kind:'check',check:1,first:85}));
 const before=JSON.stringify(b.slot_incantesimi),turn=b.turno_gioco;
 b=merge(b,resolveWildEffect(b,{}, {catalog:c}));
 expect(illusionDefenseState(b).mirror.illusion_defense.duplicates).toBe(3);
 expect(illusionDefenseState(b).blur).not.toBeNull();expect(JSON.stringify(b.slot_incantesimi)).toBe(before);expect(b.turno_gioco).toEqual(turn);
 b=merge(b,hit(b).patch);expect(illusionDefenseState(b).mirror.illusion_defense.duplicates).toBe(2);
 b=merge(b,activateSpell(b,mirror,{catalog:c,id:'new-mirror'}));expect(illusionDefenseState(b).mirror.illusion_defense.duplicates).toBe(3);
 expect(activeEffects(b).filter(r=>r.illusion_defense?.kind==='mirror')).toHaveLength(1);
});

test("Dodge protects the actual character, not a redirected Mirror Image duplicate",()=>{
 const {recordDodgeAction}=require("./dodgeRules");
 let b=cast(a,mirror);b=merge(b,nextRound(b));b=merge(b,recordDodgeAction(b));
 const redirected=hit(b,{redirect:11},{incomingAttackMode:"normal",attackTotal:14});
 expect(redirected.damage).toBe(0);
 expect(illusionDefenseState(merge(b,redirected.patch)).mirror.illusion_defense.duplicates).toBe(2);
 expect(()=>hit(b,{redirect:5},{incomingAttackMode:"normal",attackTotal:17})).toThrow(/Schivare/);
 expect(hit(b,{redirect:5},{incomingAttackMode:"disadvantage",attackTotal:17}).damage).toBe(8);
 // Even a miss against the real character must have used the correct dice.
 expect(()=>hit(b,{redirect:5},{incomingAttackMode:"normal",attackTotal:12})).toThrow(/Schivare/);
});
