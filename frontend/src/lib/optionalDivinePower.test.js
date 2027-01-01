import {divinePowerClasses,divinePowerEnabled,divinePowerToggle,divinePowerInfo,harnessDivinePower} from './optionalDivinePower';
import {classFeatures,featurePool} from './classFeatures';
import {restGame} from './characterPlay';
import {nextRound} from './characterLivingCards';
import {consumeTurnAction} from './turnActions';
const base=(extra={})=>({classe:'Chierico',sottoclasse:'Dominio della Vita',livello:6,regolamento:'2014',punti_ferita:40,pf_attuali:35,cos:14,sag:16,car:16,for:16,slot_incantesimi:[{livello:1,totale:4,usati:2,recupero:'lungo'},{livello:2,totale:3,usati:1,recupero:'lungo'},{livello:3,totale:3,usati:1,recupero:'lungo'}],...extra});
const enabled=a=>({...a,...divinePowerToggle(a,true)});
const apply=(a,p)=>({...a,...p});
const spent=a=>featurePool(a,classFeatures(a).find(f=>f.id==='channel')).used;
test('cleric level and total proficiency determine the separate daily limit, not the channel pool',()=>{
 let a=base();expect(divinePowerEnabled(a)).toBe(false);expect(()=>harnessDivinePower(a,0)).toThrow(/opzionale/);a=enabled(a);expect(divinePowerInfo(a)).toMatchObject({cap:2,pool:{total:2,used:0},channelPool:{total:2,used:0}});expect(divinePowerInfo(a).slots.map(x=>x.i)).toEqual([0,1]);expect(()=>harnessDivinePower(a,2)).toThrow(/idoneo/);
 a=apply(a,harnessDivinePower(a,1));expect(a.slot_incantesimi[1].usati).toBe(0);expect(a.turno_gioco.bonus).toBe(true);expect(spent(a)).toBe(1);expect(divinePowerInfo(a).pool.used).toBe(1);expect(()=>harnessDivinePower(a,0)).toThrow(/bonus/i);
 a=apply(a,nextRound(a));a=apply(a,harnessDivinePower(a,0));expect(spent(a)).toBe(2);expect(divinePowerInfo(a).pool.used).toBe(2);
 a=apply(a,restGame(a,'breve'));expect(spent(a)).toBe(0);expect(divinePowerInfo(a).pool.used).toBe(2);expect(()=>harnessDivinePower(a,0)).toThrow(/giornalieri/);
 a=apply(a,restGame(a,'lungo'));expect(divinePowerInfo(a).pool.used).toBe(0);expect(spent(a)).toBe(0);expect(a.slot_incantesimi.every(r=>r.usati===0)).toBe(true);
});
test('Paladin thresholds and one shared multiclass pool; actual pact row recovery leaves ordinary row unchanged',()=>{
 const paladin=l=>base({classe:'Paladino',sottoclasse:'Giuramento di Gloria',livello:l});expect([2,3,7,15].map(l=>divinePowerClasses(paladin(l))[0]?.total??0)).toEqual([0,1,2,3]);
 let a=enabled(base({livello:10,sottoclasse:'Dominio della Vita',livelli_classi:[{classe:'Chierico',livello:6,sottoclasse:'Dominio della Vita'},{classe:'Paladino',livello:3,sottoclasse:'Giuramento di Gloria'},{classe:'Warlock',livello:1,sottoclasse:'La Lama del Sortilegio'}],slot_incantesimi:[{livello:1,totale:4,usati:2,recupero:'lungo'},{livello:1,totale:1,usati:1,recupero:'breve',origine:'tf:pact'}]}));expect(divinePowerInfo(a)).toMatchObject({pool:{total:2},channelPool:{total:2},cap:2});a=apply(a,harnessDivinePower(a,1));expect(a.slot_incantesimi.map(r=>r.usati)).toEqual([2,0]);expect(spent(a)).toBe(1);
 a=apply(a,divinePowerToggle(a,false));a=apply(a,divinePowerToggle(a,true));expect(divinePowerInfo(a).pool.used).toBe(1);expect(()=>harnessDivinePower(a,0)).toThrow(/bonus/i);
});
test('does not consume an action or slot for invalid edition, incapacity, spent bonus, invalid or empty selection',()=>{
 const a=enabled(base());expect(()=>harnessDivinePower({...a,pf_attuali:'0'},0)).toThrow(/stato/);expect(()=>harnessDivinePower(apply(a,consumeTurnAction(a,'bonus')),0)).toThrow(/bonus/i);expect(()=>harnessDivinePower(a,'')).toThrow(/idoneo/);expect(divinePowerClasses({...a,regolamento:'2024'})).toEqual([]);expect(()=>divinePowerToggle({...a,livello:1},true)).toThrow(/disponibile/);expect(divinePowerInfo({...a,slot_incantesimi:[{livello:1,totale:1,usati:2,recupero:'lungo'}]}).slots).toEqual([]);
});
