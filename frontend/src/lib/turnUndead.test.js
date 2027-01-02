import {turnUndead,turnUndeadInfo,turnUndeadState,turnUndeadDamage,destroyUndeadCR,undeadChallenge} from './turnUndead';
import {classFeatures,featurePool,multiclassComposition} from './classFeatures';
import {restGame} from './characterPlay';
import {nextRound,elapsedActivityPatch} from './characterLivingCards';
const base={for:16,des:14,cos:14,int:12,sag:16,car:14,punti_ferita:50,pf_attuali:50,regolamento:'2014'};
const mix=(...c)=>({...base,...(c.length===1?{classe:c[0][0],livello:c[0][1],sottoclasse:c[0][2]??''}:multiclassComposition(c.map(([classe,livello,sottoclasse=''])=>({classe,livello,sottoclasse}))))}),m=(a,p)=>({...a,...p}),pool=a=>featurePool(a,classFeatures(a).find(f=>f.id==='channel'));
const row=(name,cr,saveTotal,extra={})=>({name,cr,saveTotal,distance:6,undead:true,perceives:true,...extra});
test('cleric-only level determines Destroy Undead, total character level determines cleric DC; one shared action and pool',()=>{
 const a=mix(['Chierico',5,'Dominio della Vita'],['Guerriero',8,'Campione']);expect(turnUndeadInfo(a)).toMatchObject({classLevel:5,dc:16,destroy:.5,total:1,available:1});
 const p=turnUndead(a,[row('Scheletro A','1/2',15),row('Spettro B','1',15),row('Mummia C','3',16),row('Non morto D','1/2',11,{legendaryResistance:true}),row('Immune E','1','',{immune:true})]);const b=m(a,p),state=turnUndeadState(b);
 expect(state.last.results.map(r=>r.outcome)).toEqual(['destroyed','turned','saved','saved','immune']);expect(state.turned).toEqual([{name:'Spettro B',remaining:10}]);expect(pool(b).available).toBe(0);expect(b.turno_gioco.action).toBe(true);
 expect(()=>turnUndead(b,[])).toThrow(/esaurit[oi]|Azione/);expect(pool(m(b,restGame(b,'breve'))).available).toBe(1);
 expect(turnUndeadInfo(mix(['Paladino',6,'Giuramento di Dedizione']))).toBeNull();
});
test('thresholds are exact class tiers, correct fractional CRs and named actual targets required',()=>{
 expect([2,4,5,7,8,11,14,17,20].map(destroyUndeadCR)).toEqual([null,null,.5,.5,1,2,3,4,4]);expect(['1/8','1/4','1/2',0,4,'0.5','2.3','31',''].map(undeadChallenge)).toEqual([.125,.25,.5,0,4,.5,null,null,null]);
 const a=mix(['Chierico',6,'Dominio della Vita'],['Paladino',3,'Giuramento di Dedizione']);expect(turnUndeadInfo(a).total).toBe(2);
 for(const extra of [{distance:10},{undead:false},{perceives:false},{saveTotal:''},{cr:''},{legendaryResistance:true,saveTotal:30}])expect(()=>turnUndead(a,[row('Non morto','1/2',10,extra)])).toThrow();
 expect(()=>turnUndead(a,[row('Scheletro','1',10),row('Scheletro','1',10)])).toThrow(/distinti/);
 const low=mix(['Chierico',4,'Dominio della Vita']);expect(turnUndeadState(m(low,turnUndead(low,[row('Scheletro','0',1)]))).last.results[0].outcome).toBe('turned');
});
test('turning expires after ten rounds, or ends only for the actual damaged target',()=>{
 let a=mix(['Chierico',8,'Dominio della Vita']);a=m(a,turnUndead(a,[row('Spettro A',2,1),row('Spettro B',2,1)]));expect(turnUndeadState(a).turned).toHaveLength(2);
 expect(()=>turnUndeadDamage(a,{target:'Spettro A',amount:0})).toThrow();a=m(a,turnUndeadDamage(a,{target:'Spettro A',amount:1}));expect(turnUndeadState(a).turned.map(x=>x.name)).toEqual(['Spettro B']);
 a=m(a,elapsedActivityPatch(a,9));expect(turnUndeadState(a).turned[0].remaining).toBe(1);a=m(a,nextRound(a));expect(turnUndeadState(a).turned).toEqual([]);
});
