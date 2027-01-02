import {activateSpell,nextRound,spellCastBlock} from './characterLivingCards';
import {restGame} from './characterPlay';
import {classSlots} from './classFeatures';
import {combatArmorClass} from './warMagic';
import {jumpPlan} from './movementRules';
import {elapsePersonalInvocationEffects} from './personalInvocationEffects';
const hero=()=>{const a={classe:'Warlock',livello:9,regolamento:'2014',for:16,des:16,cos:14,car:18,sag:14,int:12,punti_ferita:50,pf_attuali:50,classe_armatura:13,dadi_vita:'9d8',suppliche_conosciute:['armor','leap']};return {...a,slot_incantesimi:classSlots(a)};};
const spell=(name,duration)=>({id:name,name,type:'spell',attributes:{livello:1,tempo_lancio:'1 azione',durata:duration,concentrazione:'No'}});
const armor=spell('Armatura Magica','8 ore'),jump=spell('Salto','1 minuto');
const cast=(a,s,id)=>({...a,...activateSpell(a,s,{invocation:true,id})});
test('Mage Armor uses actual rest time, ends after eight hours, and leaves ordinary spell rows untouched',()=>{
 let a=cast(hero(),armor,'armor');const ordinary={...a.effetti_attivi[0],id:'ordinary'};delete ordinary.invocation_grant;a={...a,effetti_attivi:[...a.effetti_attivi,ordinary]};
 const short={...a,...restGame(a,'breve')};expect(short.effetti_attivi.find(r=>r.id==='armor').remaining_rounds).toBe(4200);expect(combatArmorClass(short)).toBe(16);expect(short.effetti_attivi.find(r=>r.id==='ordinary')).toEqual(ordinary);
 const long={...short,...restGame(short,'lungo')};expect(long.effetti_attivi).toEqual([ordinary]);expect(combatArmorClass(long)).toBe(13);
 // Duration may be extended legitimately: consume the exact stored time.
 const extended={...a.effetti_attivi[0],remaining_rounds:9600};expect(elapsePersonalInvocationEffects([extended],4800)).toEqual([{...extended,remaining_rounds:4800}]);expect(elapsePersonalInvocationEffects([extended],100)[0].remaining_rounds).toBe(9500);
});
test('Jump refreshes one invocation clock only and expires at a real short rest',()=>{
 let a=cast(hero(),jump,'jump1');const ordinary={...a.effetti_attivi[0],id:'ordinary'};delete ordinary.invocation_grant;a={...a,effetti_attivi:[...a.effetti_attivi,ordinary]};a={...a,...nextRound(a)};
 a=cast(a,jump,'jump2');expect(a.effetti_attivi.filter(r=>r.invocation_grant==='leap').map(r=>[r.id,r.remaining_rounds])).toEqual([['jump2',10]]);expect(a.effetti_attivi.find(r=>r.id==='ordinary').remaining_rounds).toBe(9);
 expect(jumpPlan(a,{kind:'long',runUp:3,remaining:30}).maximum).toBe(14.4);const after={...a,...restGame(a,'breve')};expect(after.effetti_attivi.map(r=>r.id)).toEqual(['ordinary']);expect(jumpPlan(after,{kind:'long',runUp:3,remaining:30}).maximum).toBe(4.8);
});
test('a wrong editable duration or action cannot create an invalid invocation clock',()=>{
 const a=hero();for(const bad of [{...armor,attributes:{...armor.attributes,durata:'1 minuto'}},{...jump,attributes:{...jump.attributes,tempo_lancio:'1 azione bonus'}},{...jump,attributes:{...jump.attributes,durata:'Concentrazione, fino a 1 minuto',concentrazione:'Sì'}}]){expect(spellCastBlock(a,bad,{invocation:true,id:'invalid'})).toMatch(/Durata|concentrazione|tempo/);expect(()=>activateSpell(a,bad,{invocation:true,id:'invalid'})).toThrow();}
});
