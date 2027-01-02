import {sandboxCharacter} from './classSandbox';
import {rollCosmicOmen,applyCosmicOmen,cosmicOmenState,cosmicOmenPool} from './starryForm';
import {incomingOmenPlan,resolveIncomingOmen} from './cosmicOmenIncoming';
const catalog={edition:'2014',subclasses:[{name:'Circolo delle Stelle',parent:'Druido',source:{edition:'2014'}}]};
const dyn={enabled:true,status:'ready',hasActive:true,ac:16};
function attrs(roll=3){let a={...sandboxCharacter('Druido',6,'Circolo delle Stelle'),classe_armatura:13};a={...a,...rollCosmicOmen(a,roll,[],catalog)};return {...a,...applyCosmicOmen(a,{event:'attack',target:'visible',name:'Orco',distance:6,roll:3,beforeRoll:true},[],catalog).patch};}
const input={name:'Orco',natural:10,before:17};
test('already spent enemy attack Omen uses verified equipped AC and can turn a hit into a miss without changing HP or spending another reaction',()=>{
 const a=attrs();expect(incomingOmenPlan(a,[],dyn)).toMatchObject({name:'Orco',ac:16,modifier:-3});
 const p=resolveIncomingOmen(a,input,[],dyn);expect(p).toMatchObject({before:17,total:14,ac:16,outcome:'miss'});expect(p.patch.pf_attuali).toBeUndefined();expect(p.patch.turno_gioco).toBeUndefined();
 const b={...a,...p.patch};expect(cosmicOmenState(b)).toBeTruthy();expect(b.presagio_cosmico_gioco.last.applied.incoming).toEqual({natural:10,ac:16,criticalThreshold:20,outcome:'miss'});expect(cosmicOmenPool(b).available).toBe(2);expect(incomingOmenPlan(b,[],dyn)).toBeNull();expect(()=>resolveIncomingOmen(b,input,[],dyn)).toThrow(/Presagio/);
});
test('natural one and twenty keep their outcomes; explicit actual expanded critical range and effective AC are respected',()=>{
 const a=attrs();expect(resolveIncomingOmen(a,{...input,natural:1,before:29},[],dyn).outcome).toBe('miss');expect(resolveIncomingOmen(a,{...input,natural:20,before:12},[],dyn).outcome).toBe('critical');expect(resolveIncomingOmen(a,{...input,natural:19,before:12,criticalThreshold:19},[],dyn).outcome).toBe('critical');expect(resolveIncomingOmen(a,{...input,before:20,actualAC:18},[],dyn).outcome).toBe('miss');expect(resolveIncomingOmen(attrs(4),{...input,before:13},[],dyn).outcome).toBe('hit');
});
test('cannot use another target or unknown dynamic CA; malformed saved result fails closed',()=>{
 const a=attrs();expect(()=>resolveIncomingOmen(a,{...input,name:'Goblin'},[],dyn)).toThrow(/Presagio/);expect(incomingOmenPlan(a,[],{...dyn,status:'loading'})).toBeNull();expect(()=>resolveIncomingOmen(a,{...input,natural:''},[],dyn)).toThrow(/Presagio/);
 const p=resolveIncomingOmen(a,input,[],dyn).patch;p.presagio_cosmico_gioco.last.applied.incoming.outcome='hit';expect(()=>cosmicOmenState({...a,...p})).toThrow(/non riconosciuto/);
});

test("Dodge and the visible enemy's already declared Omen resolve the actual lower die once, with opposing advantage cancellation",()=>{
 const {recordDodgeAction}=require("./dodgeRules"),a=attrs(),b={...a,...recordDodgeAction(a)};
 expect(incomingOmenPlan(b,[],dyn).dodge).toBe(true);
 expect(()=>resolveIncomingOmen(b,{name:"Orco",natural:20,before:25},[],dyn)).toThrow(/secondo d20/);
 const p=resolveIncomingOmen(b,{name:"Orco",natural:20,second:5,before:25},[],dyn);
 expect(p).toMatchObject({natural:5,before:10,total:7,outcome:"miss"});
 expect(p.patch.turno_gioco).toBeUndefined();
 expect(p.patch.presagio_cosmico_gioco.last.applied.incoming.dodge).toEqual({first:20,second:5,firstTotal:25,mode:"disadvantage"});
 expect(cosmicOmenState({...b,...p.patch})).toBeTruthy();
 const bad=JSON.parse(JSON.stringify(p.patch));bad.presagio_cosmico_gioco.last.applied.incoming.dodge.second=8;
 expect(()=>cosmicOmenState({...b,...bad})).toThrow();
 expect(resolveIncomingOmen(b,{name:"Orco",natural:20,before:25,externalMode:"advantage"},[],dyn)).toMatchObject({natural:20,total:22,outcome:"critical"});
});
