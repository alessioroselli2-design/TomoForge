import {scorchingRayPlan,resolveScorchingRays} from './scorchingRays';
import {multiclassComposition} from './classFeatures';
const source={edition:'2014'},card={id:'reference:ray',type:'spell',name:'Raggio Rovente',source,referenceOnly:true,reference_ids:['ray'],attributes:{livello:2,tempo_lancio:'1 azione',durata:'Istantanea',concentrazione:'No',gittata:'36 m',attacco_incantesimo:'ranged',infligge_danno:true,scuola:'Invocazione',tipi_danno:['fuoco'],danno_dadi_verificati:{count:2,sides:6,up:0,fixed:0,mode:'attack',saveSuccess:null,per:'ray'}}};
const catalog={edition:'2014',baseSpells:[card],baseSpellAccess:[{name:card.name,spellLevel:2,classes:['wizard','sorcerer'],coreIndexed:true}]};
const a={...multiclassComposition([{classe:'Mago',livello:3},{classe:'Stregone',livello:2}]),regolamento:'2014',int:16,car:14,for:10,des:14,cos:14,sag:12,punti_ferita:40,pf_attuali:40,talenti:[{nome:'Adepto Elementale',elemento:'fuoco'}],incantesimi:[{nome:card.name,reference_id:'ray',classe_incantatrice:'wizard',livello_incantesimo:2}],slot_incantesimi:[{livello:2,totale:3,usati:0,recupero:'lungo'},{livello:3,totale:2,usati:0,recupero:'lungo'}]};
const row=(name,first,rolls,defense='normal')=>({name,distance:18,ac:15,first,mode:'normal',extra:0,rolls,hexRolls:[],defense});
const rays=[row('A',20,[1,2,3,4],'resistant'),row('B',1,[]),row('C',12,[1,1],'immune'),row('D',12,[2,3],'vulnerable')];
test('verified upcast four independent rays, critical dice, miss, resistance bypass and immunity',()=>{
 const p=scorchingRayPlan(a,card,3,{catalog});expect(p).toMatchObject({count:4,caster:'wizard',attack:6,adept:true});
 const r=resolveScorchingRays(a,card,3,{catalog,scorchingRays:rays});expect(r.results.map(x=>[x.outcome,x.fire])).toEqual([['critical',11],['miss',0],['hit',0],['hit',10]]);expect(r.total).toBe(21);
 expect(()=>resolveScorchingRays(a,card,3,{catalog,scorchingRays:rays.slice(0,3)})).toThrow();
 expect(()=>resolveScorchingRays(a,card,3,{catalog,scorchingRays:[{...rays[0],rolls:[1,2]},...rays.slice(1)]})).toThrow();
 expect(()=>resolveScorchingRays(a,card,3,{catalog,scorchingRays:rays,damageOutcome:'hit'})).toThrow();
});
test('unverified source and unavailable caster are not offered',()=>{
 expect(scorchingRayPlan(a,card,3,{catalog:{...catalog,baseSpells:[]}})).toBeNull();
 expect(scorchingRayPlan(a,card,3,{catalog,rayCaster:'sorcerer'}).caster).toBeNull();
 expect(()=>resolveScorchingRays(a,card,3,{catalog,rayCaster:'sorcerer',scorchingRays:rays})).toThrow();
});
test('actual multiclass cast consumes one selected high slot and one action, retains distinct attack records',()=>{
 const {activateSpell}=require('./characterLivingCards'),{turnState}=require('./turnActions');
 const p=activateSpell(a,card,{catalog,id:'actual-rays',slot:1,scorchingRays:rays});const b={...a,...p};
 expect(b.slot_incantesimi.map(r=>r.usati)).toEqual([0,1]);expect(turnState(b).action).toBe(true);
 expect(turnState(b).lastScorchingRays).toHaveLength(4);expect(turnState(b).lastSpellDamage).toMatchObject({name:card.name,total:21,per:null,level:3});
 expect(()=>activateSpell(b,card,{catalog,id:'again',slot:1,scorchingRays:rays})).toThrow();
});
test('Fortunato is spent individually on real rays and stored without mutating Deflagrazione ledger',()=>{
 const {activateSpell}=require('./characterLivingCards'),{classFeatures,featurePool}=require('./classFeatures'),{turnState}=require('./turnActions');
 const b={...a,talenti:[...a.talenti,'Fortunato']};
 const rows=[{...row('A',1,[1,2]),lucky:{extra:13,choice:'extra'}},row('B',1,[]),{...row('C',2,[1,3]),lucky:{extra:14,choice:'extra'}}];
 const p=activateSpell(b,card,{catalog,id:'luck-rays',slot:0,scorchingRays:rows});const next={...b,...p},f=classFeatures(next).find(x=>x.id==='lucky');
 expect(featurePool(next,f).available).toBe(1);expect(turnState(next).lastScorchingRays.map(r=>r.outcome)).toEqual(['hit','miss','hit']);expect(turnState(next).lastEldritchBeams).toBeUndefined();
 expect(()=>resolveScorchingRays(b,card,2,{catalog,scorchingRays:[{...rows[0],rolls:[]},...rows.slice(1)]})).toThrow();
});
test('Empowered rerolls are shared across rays, then Elemental Adept acts on new ones',()=>{
 const b={...a,...multiclassComposition([{classe:'Stregone',livello:3},{classe:'Mago',livello:3}]),car:16,metamagia_conosciuta:['empowered','subtle']};
 const rows=[{...row('A',12,[6,2]),empoweredRerolls:{0:1}},row('B',1,[]),{...row('C',12,[2,2]),empoweredRerolls:{1:3}}];
 const r=resolveScorchingRays(b,card,2,{catalog,scorchingRays:rows,metamagic:'empowered'});expect(r.rerolled).toBe(2);expect(r.results.map(v=>v.fire)).toEqual([4,0,5]);expect(r.total).toBe(9);
 const {activateSpell}=require('./characterLivingCards'),{classFeatures,featurePool}=require('./classFeatures');
 const p=activateSpell(b,card,{catalog,id:'empowered-rays',slot:0,scorchingRays:rows,metamagic:'empowered'});const next={...b,...p};expect(p.slot_incantesimi[0].usati).toBe(1);expect(featurePool(next,classFeatures(next).find(f=>f.id==='sorcery')).available).toBe(2);expect(p.turno_gioco.lastSpellDamage.total).toBe(9);

 expect(()=>resolveScorchingRays({...b,car:10},card,2,{catalog,scorchingRays:rows,metamagic:'empowered'})).toThrow(/Potenziato/);
 expect(()=>resolveScorchingRays(b,card,2,{catalog,scorchingRays:rows})).toThrow(/Potenziato/);
});

test('attached Seeking cannot spend points on a disconnected attack while resolving multiple rays',()=>{
 const b={...a,...multiclassComposition([{classe:'Stregone',livello:3},{classe:'Mago',livello:3}]),car:16,metamagia_conosciuta:['subtle','seeking']};
 expect(()=>resolveScorchingRays(b,card,3,{catalog,scorchingRays:rays,metamagic:'subtle',seeking:true,seekingOriginal:1,seekingReroll:20,seekingAC:15})).toThrow(/Raggio Rovente/);
});
test('Mirato rerolls the actual missed ray, not another attack; one combined metamagic cost',()=>{
 const {activateSpell}=require('./characterLivingCards'),{turnState}=require('./turnActions'),{classFeatures,featurePool}=require('./classFeatures');
 const b={...a,...multiclassComposition([{classe:'Stregone',livello:3},{classe:'Mago',livello:3}]),car:16,metamagia_conosciuta:['subtle','seeking']};
 const rows=[{...row('A',1,[1,2,3,4]),seeking:{reroll:20,replace:'first'}},row('B',1,[]),row('C',12,[2,3])];
 const options={catalog,scorchingRays:rows,metamagic:'subtle',seeking:true};
 const r=resolveScorchingRays(b,card,2,options);expect(r.results.map(v=>[v.outcome,v.fire])).toEqual([['critical',11],['miss',0],['hit',5]]);expect(r.seekingAttack).toMatchObject({original:1,reroll:20,selected:20,outcome:'critical'});
 const p=activateSpell(b,card,{...options,id:'seeking-rays',slot:0}),next={...b,...p};expect(p.slot_incantesimi[0].usati).toBe(1);expect(featurePool(next,classFeatures(next).find(f=>f.id==='sorcery')).available).toBe(0);expect(turnState(next).lastScorchingRays[0].seeking.selected).toBe(20);
 expect(()=>turnState({...next,turno_gioco:{...next.turno_gioco,lastScorchingRays:[{...next.turno_gioco.lastScorchingRays[0],seeking:{...r.seekingAttack,selected:19}},...next.turno_gioco.lastScorchingRays.slice(1)]}})).toThrow(/Mirato/);
 expect(()=>resolveScorchingRays(b,card,2,{...options,scorchingRays:[{...rows[0],first:20},...rows.slice(1)]})).toThrow();
 expect(()=>resolveScorchingRays(b,card,2,{...options,scorchingRays:[rows[0],{...rows[1],seeking:{reroll:1}},rows[2]]})).toThrow(/Mirato/);
 expect(()=>resolveScorchingRays(b,card,2,{...options,scorchingRays:[{...rows[0],seeking:null},...rows.slice(1)]})).toThrow(/Mirato/);
 expect(()=>resolveScorchingRays(b,card,2,{...options,seeking:false,scorchingRays:rows})).toThrow(/Mirato/);
});
test('Mirato respects an actual second d20 and forced disadvantage, including remaining miss',()=>{
 const b={...a,...multiclassComposition([{classe:'Stregone',livello:3},{classe:'Mago',livello:3}]),car:16,metamagia_conosciuta:['subtle','seeking']};
 const rows=[{...row('A',20,[2,3]),second:1,mode:'disadvantage',seeking:{replace:'second',reroll:10}},row('B',1,[]),row('C',12,[2,3])];
 const options={catalog,scorchingRays:rows,metamagic:'seeking'};const r=resolveScorchingRays(b,card,2,options);expect(r.seekingAttack).toMatchObject({original:1,selected:10,mode:'disadvantage',replace:'second',outcome:'hit'});
 const bad={...rows[0],rolls:[],seeking:{replace:'first',reroll:20}};expect(resolveScorchingRays(b,card,2,{...options,scorchingRays:[bad,...rows.slice(1)]}).seekingAttack.outcome).toBe('miss');
});
test('Tramutato changes every ray to verified cold, applies cold Adept only, spends once',()=>{
 const {activateSpell}=require('./characterLivingCards'),{turnState}=require('./turnActions'),{classFeatures,featurePool}=require('./classFeatures');
 const b={...a,...multiclassComposition([{classe:'Stregone',livello:3},{classe:'Mago',livello:3}]),car:16,metamagia_conosciuta:['transmuted','seeking'],talenti:[{nome:'Adepto Elementale',elemento:'freddo'}]};
 const opts={catalog,metamagic:'transmuted',transmuteTo:'freddo',scorchingRays:rays};expect(scorchingRayPlan(b,card,3,opts)).toMatchObject({damageType:'freddo',adept:true,flames:false});
 const result=resolveScorchingRays(b,card,3,opts);expect(result.results.map(r=>[r.damageType,r.fire])).toEqual([['freddo',11],['freddo',0],['freddo',0],['freddo',10]]);
 const p=activateSpell(b,card,{...opts,id:'transmuted-rays',slot:1}),next={...b,...p};expect(p.slot_incantesimi[1].usati).toBe(1);expect(featurePool(next,classFeatures(next).find(f=>f.id==='sorcery')).available).toBe(2);expect(turnState(next).lastSpellDamage.damageType).toBe('freddo');expect(turnState(next).lastScorchingRays.every(r=>r.damageType==='freddo')).toBe(true);
 expect(resolveScorchingRays({...b,talenti:a.talenti},card,3,opts).results[0].fire).toBe(5);expect(()=>resolveScorchingRays(b,card,3,{...opts,transmuteTo:'forza'})).toThrow();expect(()=>resolveScorchingRays(b,card,3,{...opts,transmuteTo:'fuoco'})).toThrow();expect(()=>resolveScorchingRays(b,card,3,{...opts,destructiveWrath:true})).toThrow();
});
test('Tramutato into poison honors Poisoner resistance only, not immunity or fire talent',()=>{
 const b={...a,...multiclassComposition([{classe:'Stregone',livello:3},{classe:'Mago',livello:3}]),car:16,metamagia_conosciuta:['transmuted','seeking'],talenti:[...a.talenti,'Maestria dei Veleni']};
 const opts={catalog,metamagic:'transmuted',transmuteTo:'veleno',scorchingRays:rays};expect(scorchingRayPlan(b,card,3,opts)).toMatchObject({damageType:'veleno',adept:false,poisonResistance:true,flames:false});expect(resolveScorchingRays(b,card,3,opts).results.map(r=>r.fire)).toEqual([10,0,0,10]);
});
test('Tempest transmuted lightning maximizes actual selected rays, spends channel per roll, and pushes only real damaged targets',()=>{
 const {activateSpell}=require('./characterLivingCards'),{turnState}=require('./turnActions'),{classFeatures,featurePool}=require('./classFeatures'),{tempestLightningEvents,thunderboltStrike}=require('./tempestCleric');
 const b={...a,...multiclassComposition([{classe:'Stregone',livello:3},{classe:'Mago',livello:3},{classe:'Chierico',livello:6,sottoclasse:'Dominio della Tempesta'}]),car:16,metamagia_conosciuta:['transmuted','seeking'],talenti:[]};
 const rows=[{...row('A',20,[],'resistant'),destructive:true},row('B',1,[]),{...row('C',12,[],'immune'),destructive:true},row('D',12,[2,3],'vulnerable')];
 const options={catalog,metamagic:'transmuted',transmuteTo:'fulmine',scorchingRays:rows};expect(scorchingRayPlan(b,card,3,options)).toMatchObject({damageType:'fulmine',destructiveAvailable:2});
 const r=resolveScorchingRays(b,card,3,options);expect(r.destructiveCount).toBe(2);expect(r.results.map(v=>v.fire)).toEqual([12,0,0,10]);
 const p=activateSpell(b,card,{...options,id:'tempest-rays',slot:1}),next={...b,...p};expect(p.slot_incantesimi[1].usati).toBe(1);expect(featurePool(next,classFeatures(next).find(f=>f.id==='channel')).available).toBe(0);expect(turnState(next).lastScorchingCastId).toBe('tempest-rays');
 const events=tempestLightningEvents(next);expect(events.map(e=>[e.key,e.target,e.damage])).toEqual([['ray:tempest-rays:0','A',12],['ray:tempest-rays:3','D',10]]);
 expect(()=>thunderboltStrike(next,{event:events[0].key,target:'B',size:'medium',push:3})).toThrow();const push=thunderboltStrike(next,{event:events[0].key,target:'A',size:'medium',push:3});expect(push.turno_gioco.thunderboltStrikes[0]).toMatchObject({target:'A',push:3});expect(()=>thunderboltStrike({...next,...push},{event:events[0].key,target:'A',size:'medium',push:3})).toThrow();
 expect(()=>resolveScorchingRays(b,card,3,{...options,scorchingRays:[rows[0],{...rows[1],destructive:true},rows[2],rows[3]]})).toThrow(/Ira Distruttiva/);
 expect(()=>resolveScorchingRays(b,card,3,{...options,scorchingRays:[{...rows[0],rolls:[1,2,3,4]},...rows.slice(1)]})).toThrow();
 expect(()=>resolveScorchingRays(b,card,3,{...options,transmuteTo:'freddo'})).toThrow(/Ira Distruttiva/);
});

test('opposing Lucky on a Scorching Ray cancels the extra die, leaving the true miss',()=>{
 const {activateSpell}=require('./characterLivingCards'),{classFeatures,featurePool}=require('./classFeatures');const b={...a,talenti:[...a.talenti,'Fortunato']};const rows=[{...row('A',20,[]),mode:'disadvantage',second:1,lucky:{opposingLuck:true,extra:'',choice:'original'}},row('B',12,[2,3]),row('C',1,[])];const opts={catalog,scorchingRays:rows};const r=resolveScorchingRays(b,card,2,opts);expect(r.results[0]).toMatchObject({natural:1,outcome:'miss',fire:0,lucky:{opposingLuck:true,extra:null}});const p=activateSpell(b,card,{...opts,id:'cancel-scorch',slot:0});expect(featurePool({...b,...p},classFeatures(b).find(f=>f.id==='lucky')).available).toBe(2);
});
test('Crossbow Expert applies to ranged spell rays in close combat, not other disadvantage',()=>{
 const b={...a,talenti:[...a.talenti,'Esperto di Balestre']},opts={catalog};expect(scorchingRayPlan(b,card,2,opts)).toMatchObject({gunner:true,closeRangeFeat:'Esperto di Balestre'});const rows=[{...row('A',12,[2,3]),adjacentThreat:true},row('B',1,[]),{...row('C',12,[]),adjacentThreat:true,mode:'disadvantage',second:1}];expect(resolveScorchingRays(b,card,2,{...opts,scorchingRays:rows}).results.map(r=>r.outcome)).toEqual(['hit','miss','miss']);
});

test("equipped casting ability changes ray hit outcomes without overwriting base Intelligence",()=>{
 const dynamic={status:"ready",hasActive:true,scores:{int:22,car:20}};
 expect(scorchingRayPlan(a,card,2,{catalog,dynamic}).attack).toBe(9);
 const r=resolveScorchingRays(a,card,2,{catalog,dynamic,scorchingRays:[row("A",8,[3,4]),row("B",1,[]),row("C",1,[])]});
 expect(r.results[0]).toMatchObject({attack:17,outcome:"hit",fire:7});expect(a.int).toBe(16);
 expect(scorchingRayPlan(a,card,2,{catalog,dynamic:{status:"loading",hasActive:true}})).toBeNull();
});
test("Saturazione Magica maximizes each actual successful Wizard ray, including critical dice, while recording one cast and recoil",()=>{
 const {activateSpell,nextRound,spellCastBlock}=require("./characterLivingCards"),{restGame}=require("./characterPlay"),{overchannelUses}=require("./overchannelState");
 const b={...a,...multiclassComposition([{classe:"Mago",livello:14,sottoclasse:"Scuola di Invocazione"},{classe:"Stregone",livello:3}]),int:18,resistenze:["Necrotico"],incantesimi:[...a.incantesimi,{...a.incantesimi[0],classe_incantatrice:"sorcerer"}]};
 const rows=[row("A",20,[],"resistant"),row("B",1,[]),row("C",12,[],"vulnerable")],opts={catalog,id:"max-rays",slot:0,rayCaster:"wizard",overchannelCaster:"wizard",overchannel:true,scorchingRays:rows};
 expect(scorchingRayPlan(b,card,2,opts)).toMatchObject({maximized:true,overchannel:{uses:0,validCaster:true,recoilDice:0}});
 const r=resolveScorchingRays(b,card,2,opts);expect(r.results.map(v=>[v.outcome,v.fire])).toEqual([["critical",28],["miss",0],["hit",24]]);expect(r.total).toBe(52);
 const p=activateSpell(b,card,opts);expect(p.slot_incantesimi[0].usati).toBe(1);expect(p.turno_gioco).toMatchObject({lastSpellDamage:{total:52},lastOverchannel:{uses:1,damage:0}});
 const now={...b,...p,...nextRound({...b,...p})};
 const next={...opts,id:"max-rays2",overchannelRolls:[3,3,3,3]};
 expect(spellCastBlock(now,card,{...next,overchannelRolls:[]})).toMatch(/4d12/);
 const q=activateSpell(now,card,next);expect(q.slot_incantesimi[0].usati).toBe(2);expect(q).toMatchObject({pf_attuali:"28",saturazione_magica_gioco:{uses:2},turno_gioco:{lastOverchannel:{uses:2,damage:12},lastSpellDamage:{total:52}}});
 expect(overchannelUses({...now,...q,...restGame({...now,...q},"lungo")})).toBe(0);
});
test("Saturazione does not maximize missed rays or allow unrelated rerolls, dice, or an alternate caster",()=>{
 const b={...a,...multiclassComposition([{classe:"Mago",livello:14,sottoclasse:"Scuola di Invocazione"},{classe:"Stregone",livello:3}]),int:18,incantesimi:[...a.incantesimi,{...a.incantesimi[0],classe_incantatrice:"sorcerer"}]};
 const rows=[row("A",1,[]),row("B",1,[]),row("C",1,[])],o={catalog,rayCaster:"wizard",overchannelCaster:"wizard",overchannel:true,scorchingRays:rows};
 expect(resolveScorchingRays(b,card,2,o).total).toBe(0);
 expect(()=>resolveScorchingRays(b,card,2,{...o,rayCaster:"sorcerer"})).toThrow(/Saturazione/);
 expect(()=>resolveScorchingRays(b,card,2,{...o,scorchingRays:null})).toThrow(/Registra tutti i raggi/i);
 expect(()=>resolveScorchingRays(b,card,2,{...o,scorchingRays:[row("A",20,[6,6,6,6]),...rows.slice(1)]})).toThrow(/Registra 0d6/);
 expect(()=>resolveScorchingRays(b,card,2,{...o,scorchingRays:[{...row("A",20,[]),destructive:true},...rows.slice(1)]})).toThrow(/Ira Distruttiva/);
 expect(()=>resolveScorchingRays(b,card,2,{...o,metamagic:"empowered"})).toThrow(/Potenziato/);
});
