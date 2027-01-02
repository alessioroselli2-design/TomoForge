import {goodberryState,eatGoodberry,transferGoodberries,goodberryPlan,ageGoodberries} from './goodberryRules';
import {activateSpell,nextRound,elapsedActivityPatch} from './characterLivingCards';
import {restGame} from './characterPlay';
import {multiclassComposition} from './classFeatures';
const source={edition:'2014',title:'Manuale del Giocatore',page:246},berry={id:'berry',name:'Bacche Benefiche',type:'spell',source,attributes:{livello:1,tempo_lancio:'1 azione',durata:'Istantanea',concentrazione:'No'}};
const catalog={edition:'2014',baseSpells:[berry],baseSpellAccess:[{name:berry.name,spellLevel:1,classes:['druid','ranger']}]};
const base={classe:'Druido',livello:6,sottoclasse:'Circolo delle Stelle',regolamento:'2014',sag:18,punti_ferita:44,pf_attuali:35,incantesimi:[{nome:berry.name,classe_incantatrice:'druid',livello_incantesimo:1,card_id:berry.id}],slot_incantesimi:[{livello:1,totale:4,usati:0,recupero:'lungo'}]};
test('verified cast creates ten berries, costs the actual slot, no immediate healing, one action to eat, no double action',()=>{
 const p=activateSpell(base,berry,{id:'cast',catalog}),a={...base,...p};expect(p.slot_incantesimi[0].usati).toBe(1);expect(goodberryState(a).batches[0]).toMatchObject({quantity:10,per:1,remaining:14400});expect(p.pf_attuali).toBeUndefined();expect(()=>eatGoodberry(a,{batchId:1,self:true,ate:true})).toThrow();
 const b={...a,...nextRound(a)},q=eatGoodberry(b,{batchId:1,self:true,ate:true}),c={...b,...q};expect(goodberryState(c).batches[0]).toMatchObject({quantity:9,remaining:14399});expect(Number(c.pf_attuali)).toBe(36);expect(c.turno_gioco.action).toBe(true);
 expect(()=>eatGoodberry(c,{batchId:1,self:true,ate:true})).toThrow();expect(()=>eatGoodberry({...b,pf_attuali:0},{batchId:1,self:true,ate:true})).toThrow();
 const external=eatGoodberry(c,{batchId:1,self:false,target:'Alleato',ate:true});expect(external).not.toHaveProperty('turno_gioco');expect(external.bacche_benefiche_gioco.last).toMatchObject({target:'Alleato',amount:1,self:false});expect(external).not.toHaveProperty('pf_attuali');
});
test('Life Cleric/Druid verified 2014 level one and level two batches keep their distinct actual potency and expire with game time',()=>{
 const a={...base,...multiclassComposition([{classe:'Druido',livello:5,sottoclasse:'Circolo delle Stelle'},{classe:'Chierico',livello:1,sottoclasse:'Dominio della Vita'}]),slot_incantesimi:[{livello:1,totale:4,usati:0,recupero:'lungo'},{livello:2,totale:3,usati:0,recupero:'lungo'}]};
 let b={...a,...activateSpell(a,berry,{id:'one',catalog,goodberryCount:7})};expect(goodberryState(b).batches[0]).toMatchObject({quantity:7,per:4,life:true});
 b={...b,...nextRound(b)};b={...b,...activateSpell(b,berry,{id:'two',catalog,slot:'1'})};expect(goodberryState(b).batches.map(x=>[x.per,x.quantity])).toEqual([[4,7],[5,10]]);
 const q=transferGoodberries(b,{batchId:1,target:'Alleato',quantity:2,transferred:true});b={...b,...q};expect(goodberryState(b).batches[0].quantity).toBe(5);expect(q.bacche_benefiche_gioco.last).toMatchObject({kind:'transfer',amount:0,quantity:2});
 b={...b,...restGame(b,'lungo')};expect(goodberryState(b).batches.map(x=>x.remaining)).toEqual([9599,9600]);const c={...b,...elapsedActivityPatch(b,9599)};expect(goodberryState(c).batches.map(x=>x.per)).toEqual([5]);expect(goodberryState({...c,...nextRound(c)}).batches).toEqual([]);
 expect(goodberryPlan({...a,regolamento:'2024'},berry,1,{catalog})).toBeNull();expect(goodberryPlan(a,berry,1,{catalog:{edition:'2014',baseSpells:[]}})).toBeNull();
});
