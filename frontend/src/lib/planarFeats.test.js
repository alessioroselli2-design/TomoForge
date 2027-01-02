import {planarDefinitions,planarOptions,planarKnown,planarScion,planarResistance,planarResources,planarSpellPlan,planarRider,planarSoothe,planarPortal,planarDetect,planarAdapt,planarLastPortal,planarTrigger,planarFlare,planarFlareEffects,planarFlareDamage,planarFlareMove,planarElapsed,configurePlanarScion} from './planarFeats';
import {abilityAdvancePatch,verifiedAdvanceFeats} from './abilityAdvance';
import {classContext,spellClassCandidates,classFeatures,featurePool} from './classFeatures';
import {recordClassAttack} from './combatActions';
import {resolveDamageEvent,damageReactionOptions} from './advancedClassRules';
import {resolveCheck,checkRollMode} from './checkRules';
import {activateSpell,nextRound,knownSpell,grantedFreeSpell} from './characterLivingCards';
import {restGame} from './characterPlay';
const src={edition:'2014',title:'Planescape'},spell=(name,id,level,school='Invocazione')=>({id:'reference:'+id,reference_ids:[id],referenceOnly:true,type:'spell',name,source:src,attributes:{livello:level,durata:'1 minuto',tempo_lancio:'1 azione',concentrazione:'No',scuola:school,gittata:'Incantatore'}});
const spells=[spell('Illusione Minore','illusion',0),spell('Tocco Gelido','chill',0),spell('Fiamma Sacra','flame',0),spell('Guida','guidance',0),spell('Mano Magica','hand',0),spell('Passo Velato','misty',2),spell('Linguaggi','tongues',3)];
const sword={id:'sword',name:'Spada Lunga',source:src,category:'guerra_mischia',damageDice:'1d8',damageType:'tagliente',properties:'Versatile'};
const catalog={edition:'2014',classes:[{name:'Guerriero',source:src,progression:[{level:5,label:'Attacco Extra'}]},{name:'Mago',source:src,progression:[{level:1,label:'Incantesimi'}]}],weapons:[sword],feats:Object.entries(planarDefinitions).map(([id,d])=>({id,name:d.name,source:src})),baseSpells:[],baseSpellAccess:[],planarFeatSpells:spells};
const base={classe:'Guerriero',sottoclasse:'Campione',regolamento:'2014',livello:6,ambientazione_regole:'planescape',for:16,des:14,cos:14,int:12,sag:16,car:14,punti_ferita:'50',pf_attuali:'25',bonus_competenza:'+3',equipaggiamento:['Spada Lunga'],velocita:'9 m'};
const fixture=(plane,id)=>({...base,talenti:[{nome:'Discendente dei Piani Esterni',piano_planare:plane,caratteristica_planare:'sag'},...(id?[{nome:planarDefinitions[id].name,caratteristica:'for'}]:[])]});
const find=(a,id)=>classFeatures(a).find(r=>r.id===id);
const available=(a,id)=>featurePool(a,find(a,id)).available;
const attack=(a,over={})=>recordClassAttack(a,classContext(a),catalog,{weaponId:'sword',mode:'melee',roll:'normal',outcome:'hit',target:'other',targetCreature:true,nearbyEnemy:false,naturalRoll:15,...over});
test('seven verified feats, campaign, immutable planar choice and total level; every scion grants exact resistance and cantrip',()=>{
 expect(planarOptions(catalog)).toHaveLength(5);expect(verifiedAdvanceFeats(base,catalog,6).map(r=>r.id)).toEqual(['planar-scion']);
 expect(verifiedAdvanceFeats({...base,ambientazione_regole:'generic'},catalog,6)).toEqual([]);
 for(const [plane,id,type,spellName] of [['chaotic','planar-chaotic','veleno','Illusione Minore'],['evil','planar-evil','necrotico','Tocco Gelido'],['good','planar-good','radioso','Fiamma Sacra'],['lawful','planar-lawful','forza','Guida'],['outlands','planar-outlands','psichico','Mano Magica']]){
  const a=fixture(plane);expect(planarResistance(a)).toEqual([type]);expect(verifiedAdvanceFeats(a,catalog,3)).toEqual([]);expect(verifiedAdvanceFeats(a,catalog,4).map(r=>r.id).sort()).toEqual([id,'planar-wanderer'].sort());
  const c=spells.find(r=>r.name===spellName);expect(planarSpellPlan(a,c,{catalog})).toMatchObject({cantrip:true,materialFree:true,ability:'sag',dc:14,attack:6});expect(spellClassCandidates(a,c,0,{catalog})[0]).toMatchObject({id:'feat-planar-scion',dc:14});
 }
 const old={...base,background:'Filosofo Planare'},b={...old,...configurePlanarScion(old,catalog,{planarPlane:'lawful',planarAbility:'int'})};expect(planarScion(b)).toMatchObject({configured:true,plane:'lawful',ability:'int'});expect(()=>configurePlanarScion(b,catalog,{planarPlane:'good',planarAbility:'sag'})).toThrow();
});
test('actual level-up scion records choice, no ASI; proper successor feat gains chosen ASI',()=>{
 const a={...base,livello:3};const b={...a,...abilityAdvancePatch(a,{livello:4,punti_ferita:'50',pf_attuali:'25'},{name:'Guerriero',level:4,catalog,choice:{mode:'feat',feat:'planar-scion',planarPlane:'lawful',planarAbility:'sag'}})};
 expect(b.sag).toBe(16);expect(planarScion(b)).toMatchObject({plane:'lawful',ability:'sag'});
 const c={...b,livello:5};const d={...c,...abilityAdvancePatch(c,{livello:6,punti_ferita:'50',pf_attuali:'25'},{name:'Guerriero',level:6,catalog,choice:{mode:'feat',feat:'planar-lawful',ability:'for'}})};expect(Number(d.for)).toBe(17);expect(planarKnown(d,'planar-lawful')).toBe(true);
});
test('stasis and evil grasp actual damage, range, pool, once per turn, heal actual damage only',()=>{
 const a=fixture('lawful','planar-lawful'),facts={target:'Orco',distance:18,visible:true,damageDealt:5,roll:8,save:13};const p=planarRider(a,'planar-lawful',facts);expect(p.talenti_planari_gioco.last).toMatchObject({damage:8,success:false,restrainedUntil:2,dc:14});expect(available({...a,...p},'planar-stasis')).toBe(2);expect(()=>planarRider({...a,...p},'planar-lawful',facts)).toThrow();expect(()=>planarRider(a,'planar-lawful',{...facts,distance:19})).toThrow();
 const evil=fixture('evil','planar-evil'),q=planarRider(evil,'planar-evil',{...facts,roll:6,actualExtra:4});expect(q.talenti_planari_gioco.last).toMatchObject({nominalDamage:9,damage:4,heal:4});expect(q.pf_attuali).toBe('29');
});
test('righteous reaction real damage reduces before resistance, shares use and reaction; ally event',()=>{
 const a=fixture('good','planar-good');expect(damageReactionOptions(a,'other').map(r=>r.key)).toContain('planar-soothe');
 const r=resolveDamageEvent(a,{amount:19,type:'Radioso',kind:'other',reaction:'planar-soothe',planarSootheRoll:6});expect(r.damage).toBe(5);expect(r.patch.talenti_planari_gioco.last).toMatchObject({raw:19,reduced:9,damage:10});expect(available({...a,...r.patch},'planar-soothe')).toBe(2);expect(r.patch.turno_gioco.reaction).toBe(true);
 const q=planarSoothe(a,{target:'Alleato',self:false,distance:9,amount:8,roll:10});expect(q.damage).toBe(0);expect(q.patch.pf_attuali).toBeUndefined();
});
test('outlands spells actual free and normal slot casting independent, same scion ability',()=>{
 const a=fixture('outlands','planar-outlands'),misty=spells[5],tongues=spells[6];expect(planarSpellPlan(a,tongues,{catalog})).toMatchObject({ability:'sag',dc:14,available:1,materialFree:true});expect(spellClassCandidates(a,misty,2,{catalog})[0].id).toBe('feat-planar-outlands');
 expect(knownSpell(a,misty,{catalog})).toBe(true);expect(grantedFreeSpell(a,misty,{catalog,freeFeature:'planar-misty'}).available).toBe(1);
 const p=activateSpell(a,misty,{catalog,slot:'free',specialCast:true,freeFeature:'planar-misty',id:'misty-free'});expect(available({...a,...p},'planar-misty')).toBe(0);expect(available({...a,...p},'planar-tongues')).toBe(1);
 const b={...a,...p,...nextRound({...a,...p}),slot_incantesimi:[{livello:3,totale:1,usati:0}]};const q=activateSpell(b,tongues,{catalog,slot:"0",mentalCastSource:'feat-planar-outlands',id:'tongues-slot'});expect(q.slot_incantesimi[0].usati).toBe(1);expect(available({...b,...q},'planar-tongues')).toBe(1);
});
test('planar wanderer after long rest, portal failed check deals psychic damage with resistance, no retry and detect only spends on detection',()=>{
 const a=fixture('outlands','planar-wanderer');expect(()=>planarAdapt(a,'fuoco')).toThrow();const b={...a,...restGame(a,'lungo')};const c={...b,...planarAdapt(b,'fuoco')};expect(planarResistance(c)).toEqual(['psichico','fuoco']);expect(()=>planarAdapt(c,'acido')).toThrow();
 const facts={target:'Portale A',distance:1.5,aware:true,check:19,action:'open',damageRolls:[5,5,5]},p=planarPortal(c,facts);expect(p.talenti_planari_gioco.last).toMatchObject({success:false,raw:15,damage:7});
 const d={...c,...p,...nextRound({...c,...p})};expect(()=>planarPortal(d,{...facts,check:20})).toThrow();const q=planarPortal(d,{...facts,target:'Portale B',check:20});expect(q.talenti_planari_gioco.portals[0]).toMatchObject({action:'open',remaining:600});
 const e={...d,...q,...nextRound({...d,...q})};expect(e.talenti_planari_gioco.portals[0].remaining).toBe(599);const r=planarDetect(e,{portals:[]});expect(available({...e,...r},'planar-portals')).toBe(1);
 const f={...e,...r,...nextRound({...e,...r})};const u=planarDetect(f,{portals:[{name:'Portale',distance:9,direction:'Nord',cover:false}]});expect(available({...f,...u},'planar-portals')).toBe(0);expect(planarLastPortal(f,{target:'Portale',direction:'Nord',samePlane:true,used:true}).talenti_planari_gioco.lastPortal.samePlane).toBe(true);
});
test('chaos triggers automatically on real attack and saving throw; all four flares and expiry',()=>{
 const a=fixture('chaotic','planar-chaotic');expect(()=>attack(a,{naturalRoll:''})).toThrow();const p=attack(a,{naturalRoll:20,outcome:'critical'});expect(p.talenti_planari_gioco.pendingFlare).toMatchObject({natural:20,kind:'attack'});
 const b={...a,...p,...planarFlare({...a,...p},{roll:1,self:true})};expect(planarFlareEffects(b)).toMatchObject({attackAdvantage:true,checkDisadvantage:true});expect(checkRollMode(b,{kind:'skill',skill:'Atletica'}).mode).toBe('disadvantage');
 expect(planarTrigger(b,b,{kind:'save',natural:1})).toEqual({});const c={...b,...nextRound(b)},d={...c,...nextRound(c)};expect(planarFlareEffects(d).attackAdvantage).toBeFalsy();
 const check=resolveCheck(a,{kind:'save',ability:'des',roll:1});expect(check.patch.talenti_planari_gioco.pendingFlare.kind).toBe('save');
 const pending={...a,...check.patch},two={...pending,...planarFlare(pending,{roll:2})};const f=planarFlareDamage(two,{target:'Orco',distance:1.5,trigger:'start',turn:'Orco1',roll:5});expect(f.talenti_planari_gioco.last.damage).toBe(5);expect(()=>planarFlareDamage({...two,...f},{target:'Orco',distance:1.5,trigger:'start',turn:'Orco1',roll:5})).toThrow();
 const three={...pending,...planarFlare(pending,{roll:3})},m=planarFlareMove(three,{distance:3,remaining:9,destination:'Spazio',visible:true,unoccupied:true});expect(m.talenti_planari_gioco.last.remaining).toBe(6);expect(()=>planarFlareMove({...three,...m},{distance:3,remaining:9,destination:'Spazio',visible:true,unoccupied:true})).toThrow();
 const four={...pending,...planarFlare(pending,{roll:4})};expect(checkRollMode(four,{kind:'save',ability:'sag'}).mode).toBe('disadvantage');
});

test('campaign background bonuses are separate from class ASI, once per milestone, never double-count existing feat',()=>{
 const {campaignBonusMilestones,campaignBonusOptions,campaignBonusFeatPatch}=require('./abilityAdvance');
 const cat={...catalog,feats:[...catalog.feats,{id:'tough',name:'Robusto',source:src},{id:'skilled',name:'Abile',source:src},{id:'alert',name:'Allerta',source:src}]};
 const a={...base,background:'Ac colito'.replace(' ',''),livello:1,punti_ferita:'12',pf_attuali:'12'};
 expect(campaignBonusMilestones(a).map(r=>r.level)).toEqual([1]);expect(campaignBonusOptions(a,cat,1).map(r=>r.id).sort()).toEqual(['skilled','tough']);
 const b={...a,...campaignBonusFeatPatch(a,cat,1,{feat:'tough'})};expect(b.punti_ferita).toBe('14');expect(b.livello).toBe(1);expect(campaignBonusMilestones(b)).toEqual([]);expect(()=>campaignBonusFeatPatch(b,cat,1,{feat:'skilled'})).toThrow();
 const old={...a,livello:6,punti_ferita:'62',pf_attuali:'60',talenti:['Robusto']};const p=campaignBonusFeatPatch(old,cat,1,{feat:'tough',existing:true});expect(p.punti_ferita).toBeUndefined();expect(campaignBonusMilestones({...old,...p})).toEqual([]);
 const dragon={...b,ambientazione_regole:'dragonlance',livello:4};expect(campaignBonusMilestones(dragon).map(r=>r.level)).toEqual([4]);const q=campaignBonusFeatPatch(dragon,cat,4,{feat:'alert'});expect(q.iniziativa).toBe('+7');expect(q.talenti_bonus_campagna).toHaveLength(2);
 const gate={...base,background:'Gate Warden'};expect(planarScion(gate)).toMatchObject({configured:false});expect(campaignBonusMilestones(gate)).toEqual([]);
});
