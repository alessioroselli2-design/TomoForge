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
