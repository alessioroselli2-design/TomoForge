import {applyClassFeature,classFeatures,featurePool,multiclassComposition,sustainRage,classEndActive} from './classFeatures';
import {nextRound,elapsedActivityPatch,spellAttackAugmentPlan,spellAttackAugment} from './characterLivingCards';
import {restGame} from './characterPlay';
import {combatArmorClass} from './warMagic';
import {ownedWeapons} from './classPlayCatalog';
import {weaponAttackProfile} from './weaponAttackRules';
import {resolveDamageEvent} from './advancedClassRules';
import {resolveCheck} from './checkRules';
import {wildBarbState,wildBarbRoll,wildBarbActive,wildBarbInfo,wildBarbArmor,wildBarbRepeat,wildBarbSpiritEnd,wildBarbUnstableAvailable,wildBarbUnstable,wildBarbAwareness,wildBarbBolster,wildBarbBolsterActive,wildBarbAllyRest,wildBarbBolsterDie} from './wildMagicBarbarian';
const source={edition:'2014'},catalog={edition:'2014',classes:[{name:'Barbaro',source,progression:[{level:1,label:'Ira'},{level:5,label:'Attacco Extra'}]},{name:'Mago',source,progression:[]}],subclasses:[{name:'Cammino della Magia Selvaggia',parent:'Barbaro',source}],weapons:[{id:'axe',name:'Ascia',source,category:'marziale_mischia',damageDice:'1d8',damageType:'tagliente'}]};
const base={classe:'Barbaro',sottoclasse:'Cammino della Magia Selvaggia',livello:14,regolamento:'2014',for:16,des:14,cos:16,int:16,sag:12,car:10,classe_armatura:15,punti_ferita:100,pf_attuali:95,equipaggiamento:['Ascia'],equipaggiamento_attivo:{main:{name:'Ascia',type:'weapon',card_id:'axe'}}};
const mix=(b=14,w=2)=>({...base,...multiclassComposition([{classe:'Barbaro',livello:b,sottoclasse:'Cammino della Magia Selvaggia'},{classe:'Mago',livello:w,sottoclasse:w>=2?'Scuola di Invocazione':''}]),slot_incantesimi:[{livello:1,totale:3,usati:2,recupero:'lungo'},{livello:2,totale:2,usati:1,recupero:'lungo'}]});
const m=(a,p)=>({...a,...p}),rage=(a,input)=>m(a,applyClassFeature(a,'rage',{wildBarb:input,catalog})),pool=(a,id)=>featurePool(a,classFeatures(a).find(f=>f.id===id));
const rolls=n=>({dice:[n,n===8?1:n+1],choice:n});
const next=a=>m(a,nextRound(m(a,sustainRage(a))));
const target=(name,save,distance=4)=>({name,distance,visible:true,save});
test('real Barbarian level controls one/two d8; only equal rolls enable any chosen effect and DC uses total level PB',()=>{
 expect(wildBarbRoll(mix(3,3),{dice:[6]})).toMatchObject({effect:6,dc:14});
 expect(()=>wildBarbRoll(mix(13,7),{dice:[1,6],choice:6})).toThrow(/1 risultati/);
 expect(wildBarbRoll(mix(14,6),{dice:[2,6],choice:6})).toMatchObject({effect:6,dc:17});
 expect(()=>wildBarbRoll(mix(14,6),{dice:[2,6],choice:8})).toThrow();
 expect(wildBarbRoll(mix(14,6),{dice:[2,2],choice:8}).effect).toBe(8);
 expect(()=>wildBarbRoll({...base,sottoclasse:'Cammino del Berserker'},{dice:[6]})).toThrow();
});
test('Rage surge 1 validates chosen visible targets and separate temp d12, records only failed save damage, rejects before consuming',()=>{
 const a={...base,pf_temporanei:'7'},input={...rolls(1),targets:[target('Orco',12),target('Goblin',18,9)],damage:9,temporary:6,tempChoice:'keep'};
 const b=rage(a,input);expect(b.pf_temporanei).toBe('7');expect(wildBarbState(b).last.targets).toMatchObject([{name:'Orco',damage:9,success:false},{name:'Goblin',damage:0,success:true}]);expect(pool(b,'rage').used).toBe(1);expect(b.turno_gioco.bonus).toBe(true);
 expect(rage(a,{...input,tempChoice:'replace'}).pf_temporanei).toBe('6');
 expect(()=>rage(a,{...input,targets:[target('Orco',10,10)]})).toThrow();expect(()=>rage(a,{...input,temporary:13})).toThrow();expect(pool(a,'rage').used).toBe(0);
});
test('surge 6 adjusts actual CA; 5 reflects each real hit; 10+ damage permits immediately replacing effect with reaction',()=>{
 const a=rage(mix(),rolls(6));expect(combatArmorClass(a)).toBe(16);expect(wildBarbArmor(a)).toBe(1);
 const hit=resolveDamageEvent(a,{amount:5,kind:'visible-hit',type:'Fuoco'});const b=m(a,hit.patch);expect(b.pf_attuali).toBe('90');expect(wildBarbUnstableAvailable(b)).toBe(true);
 const c=m(b,wildBarbUnstable(b,rolls(5)));expect(wildBarbActive(c).effect).toBe(5);expect(c.turno_gioco.reaction).toBe(true);expect(combatArmorClass(c)).toBe(15);expect(wildBarbUnstableAvailable(c)).toBe(false);
 expect(()=>resolveDamageEvent(c,{amount:5,kind:'visible-hit',type:'Fuoco'})).toThrow(/creatura/);
 const d=resolveDamageEvent(c,{amount:5,kind:'visible-hit',type:'Fuoco',wildBarbRetaliation:{creature:true,target:'Orco',die:4}});expect(d.effects.join(' ')).toMatch(/Orco subisce 4/);expect(d.patch.magia_selvaggia_barbaro_gioco.last.damage).toBe(4);
 const e=m(c,d.patch);expect(resolveDamageEvent(e,{amount:5,kind:'unseen-hit',type:'Forza',wildBarbRetaliation:{creature:true,target:'Orco',die:6}}).patch.magia_selvaggia_barbaro_gioco.last.damage).toBe(6);
 expect(combatArmorClass(m(next(a),classEndActive(next(a),'rage')))).toBe(15);
});
test('surge 2 and 8 repeat only with a bonus action; failed save grants unstable but a successful save does not',()=>{
 const a=rage(base,{...rolls(2),destination:'Alcova',distance:8,free:true,visible:true});expect(wildBarbState(a).last.destination).toBe('Alcova');expect(()=>wildBarbRepeat(a,{destination:'Scala',distance:3,visible:true,free:true})).toThrow();
 const b=next(a);expect(m(b,wildBarbRepeat(b,{destination:'Scala',distance:3,visible:true,free:true})).turno_gioco.bonus).toBe(true);
 const fail=resolveCheck(b,{kind:'save',ability:'cos',roll:2,dc:19});const c=m(b,fail.patch);expect(wildBarbUnstableAvailable(c)).toBe(true);expect(wildBarbUnstableAvailable(m(b,resolveCheck(b,{kind:'save',ability:'cos',roll:20,dc:10}).patch))).toBe(false);
 const d=m(c,wildBarbUnstable(c,{...rolls(8),target:target('Orco',5),damage:4}));expect(wildBarbState(d).last.target).toMatchObject({damage:4,type:'radioso',blindedUntil:3});expect(d.turno_gioco.reaction).toBe(true);
 const e=next(d);expect(wildBarbState(m(e,wildBarbRepeat(e,{target:target('Goblin',20),damage:''}))).last.target).toMatchObject({damage:0,blindedUntil:null});
});
test('surge 3 creates end-turn task; prevents advancing time until all actual saves registered; free slot not used',()=>{
 const a=rage(mix(),{...rolls(3),target:'Orco',distance:6,visible:true,position:'Accanto alla porta',fromTarget:1.5,free:true,form:'pixie'});expect(wildBarbState(a).spirits).toHaveLength(1);
 expect(()=>nextRound(a)).toThrow(/spirito esplosivo/);expect(()=>elapsedActivityPatch(a,10)).toThrow(/spirito esplosivo/);expect(()=>restGame(a,'breve')).toThrow(/spirito esplosivo/);
 const id=wildBarbState(a).spirits[0].id,b=m(a,wildBarbSpiritEnd(a,{id,targets:[target('Orco',4,1),target('Goblin',20,1.5)],damage:6}));expect(wildBarbState(b).last.explosion).toMatchObject([{damage:6,type:'forza'},{damage:0}]);expect(wildBarbState(b).spirits).toHaveLength(0);expect(()=>wildBarbSpiritEnd(b,{id,targets:[]})).toThrow();expect(next(b).turno_gioco.round).toBe(2);
});
test('surge 4 binds exactly held weapon, force damage and light/thrown properties; rage end removes infusion',()=>{
 const a=rage(base,{...rolls(4),weapon:'axe'}),context={id:'barbarian',name:'Barbaro',edition:'2014',level:14};const w=ownedWeapons(a,catalog,context)[0];expect(w).toMatchObject({wildBarbInfused:true,damageType:'forza',light:true,thrown:true});expect(weaponAttackProfile(a,w,{mode:'melee',outcome:'hit'},catalog).damageType).toBe('forza');
 expect(()=>rage({...base,equipaggiamento_attivo:{}},{...rolls(4),weapon:'axe'})).toThrow(/impugnata/);expect(ownedWeapons(m(next(a),classEndActive(next(a),'rage')),catalog,context)[0].wildBarbInfused).toBeUndefined();
});
test('Magia Corroborante: shared PB/long; d3 to checks and attacks, never saves; only one reclaimed spent slot per recipient/long',()=>{
 const a=mix(14,4),b=m(a,wildBarbBolster(a,{self:true,mode:'die'}));expect(wildBarbBolsterActive(b)).toBe(true);expect(pool(b,'wild-barb-bolster').used).toBe(1);
 expect(resolveCheck(b,{kind:'ability',ability:'for',roll:10,wildBarbDie:3}).total).toBe(16);expect(()=>resolveCheck(b,{kind:'save',ability:'for',roll:10,wildBarbDie:3})).toThrow();expect(wildBarbBolsterDie(b,'attack',2)).toBe(2);
 const context={id:'barbarian',name:'Barbaro',edition:'2014',level:14},w=ownedWeapons(b,catalog,context)[0];expect(weaponAttackProfile(b,w,{mode:'melee',wildBarbDie:2},catalog).attackModifier).toBe(11); // +3 STR +6 PB +2
 const c=m(b,nextRound(b)),d=m(c,wildBarbBolster(c,{self:true,mode:'slot',roll:2,level:2,slot:1}));expect(d.slot_incantesimi[1].usati).toBe(0);expect(pool(d,'wild-barb-bolster').used).toBe(2);
 const e=m(d,nextRound(d));expect(()=>wildBarbBolster(e,{self:true,mode:'slot',roll:3,level:1,slot:0})).toThrow(/Una sola/);
 const f=m(e,wildBarbBolster(e,{self:false,target:'Alleato',touched:true,mode:'slot',roll:3,level:3,spent:true}));expect(f.slot_incantesimi).toEqual(e.slot_incantesimi);expect(wildBarbState(f).restored).toHaveLength(2);expect(wildBarbState(m(f,wildBarbAllyRest(f,'Alleato'))).restored).toHaveLength(1);
 const g=m(f,restGame(f,'breve'));expect(wildBarbBolsterActive(g)).toBe(false);expect(pool(g,'wild-barb-bolster').used).toBe(3);expect(wildBarbState(g).restored).toHaveLength(2);
 const h=m(g,restGame(g,'lungo'));expect(pool(h,'wild-barb-bolster').used).toBe(0);expect(wildBarbState(h).restored).toEqual([{target:'Alleato',self:false}]);
});
test('Consapevolezza Magica consumes PB use and persists through end of next turn independently of Rage',()=>{
 const a=mix(),b=m(a,wildBarbAwareness(a));expect(pool(b,'wild-barb-awareness').used).toBe(1);expect(wildBarbInfo(b).aware).toBe(true);expect(()=>wildBarbAwareness(b)).toThrow();const c=m(b,nextRound(b));expect(wildBarbInfo(c).aware).toBe(true);expect(wildBarbInfo(m(c,nextRound(c))).aware).toBe(false);expect(pool(m(c,restGame(c,'breve')),'wild-barb-awareness').used).toBe(1);expect(pool(m(c,restGame(c,'lungo')),'wild-barb-awareness').used).toBe(0);
});

test('thrown surge weapon cannot be thrown twice in same turn and returns when turn advances',()=>{
 const {recordClassAttack,attackLedger}=require('./combatActions');const a=rage(base,{...rolls(4),weapon:'axe'}),b=next(a),context={id:'barbarian',name:'Barbaro',edition:'2014',level:14};const input={weaponId:'axe',mode:'ranged',ability:'for',rangeBand:'long',giantThrowDistance:12,roll:'disadvantage',outcome:'hit',target:'other',nearbyEnemy:false,damageRolls:[5]};
 expect(()=>recordClassAttack(b,context,catalog,{...input,giantThrowDistance:19})).toThrow();const c=m(b,recordClassAttack(b,context,catalog,input));expect(attackLedger(c)[0]).toMatchObject({weaponDamageType:'forza',magicalAttack:true});expect(ownedWeapons(c,catalog,context).some(w=>w.id==='axe')).toBe(false);expect(()=>recordClassAttack(c,context,catalog,input)).toThrow();expect(ownedWeapons(next(c),catalog,context)[0]).toMatchObject({id:'axe',wildBarbInfused:true});
});
test('Corroborante is added to real spell attack and to each independent Eldritch Blast beam',()=>{
 const {eldritchBeamPlan,resolveEldritchBeams}=require('./eldritchBeams');const fire={id:'fire',type:'spell',name:'Dardo di Fuoco',source,attributes:{livello:0,tempo_lancio:'1 azione',durata:'Istantanea',gittata:'36 m',scuola:'Invocazione',attacco_incantesimo:'ranged',tipi_danno:['fuoco'],danno_dadi_verificati:{count:1,sides:10,up:0,fixed:0,mode:'attack',cantrip:true}}};
 const cat={...catalog,baseSpells:[fire],baseSpellAccess:[{name:fire.name,spellLevel:0,classes:['wizard'],coreIndexed:true}]};const a={...mix(6,4),trucchetti:[{nome:fire.name,classe_incantatrice:'wizard'}]},b=m(a,wildBarbBolster(a,{self:true,mode:'die'}));const plan=spellAttackAugmentPlan(b,fire,0,{catalog:cat});expect(plan).toMatchObject({wildBarbBoost:true});expect(spellAttackAugment(b,fire,0,{catalog:cat,spellAugment:{caster:'wizard',target:'Orco',natural:8,ac:17,wildBarbDie:3}}).event).toMatchObject({total:18,bonus:3,outcome:'hit'});
 const beam={...fire,id:'beam',name:'Deflagrazione Occulta',attributes:{...fire.attributes,tipi_danno:['forza'],danno_dadi_verificati:{count:1,sides:10,up:0,fixed:0,mode:'attack',per:'beam'}}};const wc={...catalog,baseSpells:[beam],baseSpellAccess:[{name:beam.name,spellLevel:0,classes:['warlock'],coreIndexed:true}]};const raw={...base,...multiclassComposition([{classe:'Barbaro',livello:6,sottoclasse:'Cammino della Magia Selvaggia'},{classe:'Warlock',livello:4,sottoclasse:'Il Genio'}]),car:16,trucchetti:[{nome:beam.name,classe_incantatrice:'warlock'}]};const w=m(raw,wildBarbBolster(raw,{self:true,mode:'die'}));expect(eldritchBeamPlan(w,beam,{catalog:wc})).toMatchObject({count:2,wildBarbBoost:true});const rows=[{name:'Orco',distance:5,first:8,ac:17,mode:'normal',extra:0,wildBarbDie:3,rolls:[5],hexRolls:[]},{name:'Goblin',distance:5,first:8,ac:17,mode:'normal',extra:0,wildBarbDie:1,rolls:[],hexRolls:[]}];const actual=resolveEldritchBeams(w,beam,{catalog:wc,eldritchBeams:rows});expect(actual.results.map(r=>r.outcome)).toEqual(['hit','miss']);
});

test('self chosen in surge 1 receives real damage before temporary HP; self in delayed spirit explosion receives real damage',()=>{
 const a={...base,pf_temporanei:'3'},b=rage(a,{...rolls(1),targets:[{...target('Me stesso',2,0),self:true}],damage:7,temporary:6,tempChoice:'keep'});expect(b.pf_attuali).toBe('91');expect(b.pf_temporanei).toBe('6');expect(wildBarbState(b).last.targets[0]).toMatchObject({self:true,actualDamage:7});
 const c=rage(base,{...rolls(3),target:'Orco',distance:2,visible:true,position:'Accanto',fromTarget:1,free:true,form:'flumph'});const d=m(c,wildBarbSpiritEnd(c,{id:wildBarbState(c).spirits[0].id,targets:[{...target('Me stesso',2,1.5),self:true}],damage:5}));expect(d.pf_attuali).toBe('90');expect(wildBarbState(d).last.explosion[0]).toMatchObject({actualDamage:5});
});

test('invalid d3 on per-beam preview fails closed, not a render exception',()=>{
 const {eldritchBeamHint}=require('./eldritchBeams');const a=m(mix(6,4),wildBarbBolster(mix(6,4),{self:true,mode:'die'}));const plan={distance:36,attack:7,wildBarbBoost:true};const r={name:'Orco',distance:3,first:12,ac:15,extra:0,mode:'normal',wildBarbDie:4};expect(eldritchBeamHint(a,plan,r)).toBeNull();expect(eldritchBeamHint(a,plan,{...r,wildBarbDie:3}).attack).toBe(22);
});

test('Unstable Backlash triggers on an actual failed save even when damage is fully prevented',()=>{
 const a=rage(base,rolls(6)),result=resolveDamageEvent(a,{amount:0,kind:'dex-failure',type:'Fuoco'});expect(result.damage).toBe(0);const b=m(a,result.patch);expect(wildBarbUnstableAvailable(b)).toBe(true);expect(wildBarbState(b).trigger.kind).toBe('save');
 const c=m(a,resolveDamageEvent(a,{amount:0,kind:'dex-success',type:'Fuoco'}).patch);expect(wildBarbUnstableAvailable(c)).toBe(false);
});
