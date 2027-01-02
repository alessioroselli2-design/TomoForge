import {activateSpell,spellCastBlock,endEffect,nextRound} from './characterLivingCards';
import {restGame} from './characterPlay';
import {classSlots} from './classFeatures';
import {ghostGaze} from './warlockInvocationFeatures';
import {concentrationStartBlock,restConcentrationPatch} from './concentrationGuard';
const base=()=>{const a={classe:'Warlock',livello:9,regolamento:'2014',for:14,des:16,cos:14,car:18,sag:14,int:12,punti_ferita:40,pf_attuali:40,dadi_vita:'9d8',suppliche_conosciute:['ghost-gaze'],incantesimi:['Sortilegio','Deflagrazione Occulta']};return {...a,slot_incantesimi:classSlots(a)};};
const hex={id:'hex',name:'Sortilegio',type:'spell',attributes:{livello:1,tempo_lancio:'1 azione bonus',durata:'Concentrazione, fino a 1 ora',concentrazione:'Sì'}};
const bolt={id:'blast',name:'Deflagrazione Occulta',type:'spell',attributes:{livello:0,tempo_lancio:'1 azione',durata:'Istantanea',concentrazione:'No'}};
const add=(a,p)=>({...a,...p});
test('approved 2014 protection blocks a second concentration SPELL or voluntary concentration FEATURE before actions or slots are spent',()=>{
 let a=add(base(),activateSpell(base(),hex,{id:'hex'}));a=add(a,nextRound(a));
 expect(concentrationStartBlock(a)).toMatch(/Concentrazione già occupata/);expect(spellCastBlock(a,hex,{id:'new'})).toMatch(/Concentrazione già occupata/);expect(()=>activateSpell(a,hex,{id:'new'})).toThrow(/Concentrazione già occupata/);expect(()=>ghostGaze(a)).toThrow(/Concentrazione già occupata/);
 expect(a.slot_incantesimi[0].usati).toBe(1);expect(a.turno_gioco.action).toBe(false);expect(a.effetti_attivi.map(r=>r.id)).toEqual(['hex']);
 const ordinary=activateSpell(a,bolt,{id:'bolt'});expect(ordinary.turno_gioco.action).toBe(true);expect(ordinary.effetti_attivi).toBeUndefined();
 const ended=add(a,endEffect(a,'hex'));expect(ended.slot_incantesimi).toEqual(a.slot_incantesimi);expect(ended.turno_gioco).toEqual(a.turno_gioco);expect(ghostGaze(ended).effetti_attivi[0].invocation_grant).toBe('ghost-gaze');
});
test('actual resting advances finite concentration once, eliminates expired blocks and preserves non-concentration effects',()=>{
 const clock={id:'long',kind:'spell',name:'Sortilegio',concentration:true,mode:'rounds',remaining_rounds:1200,note:'',duration_label:'2 ore'};
 const other={id:'other',kind:'spell',name:'Armatura Magica',concentration:false,mode:'rounds',remaining_rounds:4800,note:'',duration_label:'8 ore'};
 const a={...base(),effetti_attivi:[clock,other]};const b=add(a,restGame(a,'breve'));expect(b.effetti_attivi).toEqual([{...clock,remaining_rounds:600},other]);
 const c=add(b,restGame(b,'breve'));expect(c.effetti_attivi).toEqual([other]);expect(concentrationStartBlock(c)).toBe('');
 const already={effetti_attivi:[{...clock,remaining_rounds:600},other]};expect(restConcentrationPatch(a,already,600)).toEqual({});
 let g=add(base(),ghostGaze(base()));g=add(g,restGame(g,'breve'));expect(g.effetti_attivi).toEqual([]);expect(concentrationStartBlock(g)).toBe('');
});
