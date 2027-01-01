import {avoidMeleeRetaliation} from "./swashbuckler";
import {gameRuleset,turnState,consumeTurnAction} from './turnActions';
import {classIncapacitated,spellClassCandidates} from './classFeatures';
import {reviewedSpellCandidates,verifiedSpellMechanics} from './verifiedSpellMechanics';
import {effectiveAbilityModifier} from './effectiveAbility';
import {normalizeRuleName as norm} from './transformationState';
import {changeVitals} from './characterPlay';
import {resolveAbsorbRider,validAbsorbRiderEvent} from './absorbElementsRules';

// Owner PHB 2014 Italian p.215 and pp.285–286. This is a separate attack
// lifecycle: recasting and repeating an existing spell are not equivalent.
const profiles={
 'arma spirituale':{base:2,kind:'spiritual-weapon',count:1,sides:8,upEvery:2,rangeMeters:18,moveMeters:6,reachMeters:1.5,damageType:'forza',repeatAction:'bonus',abilityDamage:true,healHalf:false,concentration:false},
 'tocco del vampiro':{base:3,kind:'vampiric-touch',count:3,sides:6,upEvery:1,rangeMeters:0,moveMeters:0,reachMeters:1.5,damageType:'necrotico',repeatAction:'action',abilityDamage:false,healHalf:true,concentration:true}
};
const key=v=>({'spiritual weapon':'arma spirituale','vampiric touch':'tocco del vampiro'}[norm(v)]??norm(v));
const int=(v,min,max)=>typeof v==='number'&&Number.isInteger(v)&&v>=min&&v<=max;
const numeric=(v,min,max)=>String(v??'').trim()!==''&&Number.isFinite(Number(v))&&Number(v)>=min&&Number(v)<=max;
const name=v=>typeof v==='string'&&v.trim().length>0&&v.trim().length<=100;
const modes=['normal','advantage','disadvantage'],outcomes=['miss','hit','critical'],defenses=['normal','resistant','immune','vulnerable'];
const profileFor=c=>profiles[key(c?.name)]??null;
export function persistentMeleeProfile(card,catalog){
 const p=profileFor(card);if(!p||catalog?.edition!=='2014'||!reviewedSpellCandidates(card,catalog).length)return null;
 const mechanics=verifiedSpellMechanics(card,catalog),v=mechanics?.attributes?.persistent_melee_verified;
 if(Number(mechanics?.attributes?.livello)!==p.base||!v||Object.entries(p).some(([k,val])=>k!=='base'&&v[k]!==val)||mechanics.attributes.attacco_incantesimo!=='melee')return null;
 return {...p,mechanics};
}
export function persistentMeleeCasters(a,card,options={}){
 const p=persistentMeleeProfile(card,options.catalog);if(!p||gameRuleset(a,options.sourceRefs)!=='2014')return [];
 return spellClassCandidates(a,card,p.base,options).filter(c=>c.maxKnownLevel>=p.base&&int(c.attack,-10,40)&&effectiveAbilityModifier(a,c.ability,options.dynamic)!==null);
}
const diceCount=(p,slot,critical)=> (p.count+Math.floor((slot-p.base)/p.upEvery))*(critical?2:1);
const damageAfter=(n,d)=>d==='immune'?0:d==='resistant'?Math.floor(n/2):d==='vulnerable'?n*2:n;
function rollFacts(input,modifier){
 if(!modes.includes(input.mode)||!numeric(input.first,1,20)||!int(Number(input.first),1,20)||input.mode!=='normal'&&(!numeric(input.second,1,20)||!int(Number(input.second),1,20)))throw Error('Indica i d20 effettivi dell’attacco in mischia con incantesimo.');
 const first=Number(input.first),second=input.mode==='normal'?null:Number(input.second),natural=input.mode==='advantage'?Math.max(first,second):input.mode==='disadvantage'?Math.min(first,second):first,total=natural+modifier;
 const ac=String(input.ac??'').trim()===''?null:Number(input.ac);
 if(ac!==null&&!int(ac,1,100))throw Error('CA del bersaglio non valida.');
 const outcome=natural===1?'miss':natural===20?'critical':ac!==null?(total>=ac?'hit':'miss'):input.outcome;
 if(!outcomes.includes(outcome))throw Error('Indica la CA o l’esito effettivo comunicato al tavolo.');
 return {mode:input.mode,first,second,natural,total,ac,outcome,attackModifier:modifier};
}
export function persistentMeleeAttackHint(a,p,slot,caster,input={},dynamic){
 if(!p||!caster||!int(Number(slot),p.base,9)||!int(caster.attack,-10,40))return null;
 if(input.attack===false&&p.kind==='spiritual-weapon')return {outcome:'none',dice:0,damageType:p.damageType};
 const r=rollFacts(input,caster.attack),mod=effectiveAbilityModifier(a,caster.ability,dynamic);if(mod===null)throw Error('Caratteristica da incantatore non disponibile.');
 return {...r,dice:r.outcome==='miss'?0:diceCount(p,Number(slot),r.outcome==='critical'),damageModifier:p.abilityDamage?mod:0,damageType:p.damageType};
}
function attackEvent(a,p,slot,caster,input,phase,options={}){
 const round=turnState(a).round,move=phase==='repeat'&&p.kind==='spiritual-weapon'?Number(input.move):0;
 if(phase==='repeat'&&p.kind==='spiritual-weapon'&&!numeric(input.move,0,p.moveMeters))throw Error('Arma Spirituale: spostamento effettivo da 0 a 6 metri.');
 if(typeof input.attack!=='boolean'||p.kind==='vampiric-touch'&&!input.attack)throw Error('Indica l’attacco effettivo con incantesimo.');
 if(!input.attack){if(phase==='repeat'&&!move)throw Error('Indica lo spostamento o l’attacco effettivo.');return {version:1,round,phase,move,attack:false};}
 if(!name(input.target)||!numeric(input.distance,0,p.reachMeters))throw Error(p.kind==='spiritual-weapon'?'Indica la creatura entro 1,5 m dall’arma spettrale.':'Indica la creatura effettivamente entro portata (1,5 m ordinari).');
 const hint=persistentMeleeAttackHint(a,p,slot,caster,input,options.dynamic),rolls=Array.isArray(input.rolls)?input.rolls:[];
 if(hint.dice!==rolls.length||rolls.some(v=>!int(v,1,p.sides)))throw Error(`Registra i ${hint.dice}d${p.sides} effettivi del danno.`);
 const defense=hint.outcome==='miss'?'normal':input.defense;if(!defenses.includes(defense))throw Error('Indica la difesa effettiva del bersaglio contro il danno.');
 const raw=hint.outcome==='miss'?0:Math.max(0,rolls.reduce((x,y)=>x+y,0)+hint.damageModifier),damage=damageAfter(raw,defense),healing=p.healHalf?Math.floor(damage/2):0;
 const absorb=resolveAbsorbRider(a,{mode:'melee',outcome:hint.outcome,outside:false},input.absorbRolls);
 const event={version:1,round,phase,move,attack:true,target:input.target.trim(),distance:Number(input.distance),...hint,rolls:[...rolls],defense,raw,damage,healing,...(absorb?{absorbElements:absorb.event}:{})};
 return event;
}
export function persistentMeleeCastPlan(a,card,slotLevel,options={}){
 const p=persistentMeleeProfile(card,options.catalog),input=options.persistentMelee;
 if(!p){if(input)throw Error('Incantesimo persistente non verificato.');return null;}
 if(gameRuleset(a,options.sourceRefs)!=='2014'||!input||!int(Number(slotLevel),p.base,9))throw Error('Registra il lancio persistente verificato e lo slot effettivo.');
 const casters=persistentMeleeCasters(a,card,options),caster=input.caster?casters.find(c=>c.id===input.caster):casters.length===1?casters[0]:null;
 if(!caster||options.wildCaster&&options.wildCaster!==caster.id)throw Error('Scegli la classe effettiva del lancio persistente.');
 if(options.ritual||options.warCaster||options.invocation||options.metamagic&& !['subtle','extended',...(p.kind==='spiritual-weapon'?['distant']:['quickened'])].includes(options.metamagic))throw Error('Questa variante del lancio persistente non è compatibile o non ancora verificata.');
 const range=p.rangeMeters*(options.metamagic==='distant'?2:1);
 if(p.kind==='spiritual-weapon'&&!numeric(input.weaponDistance,0,range))throw Error(`Arma Spirituale: posizione effettiva entro ${range} m.`);
 const event=attackEvent(a,p,Number(slotLevel),caster,input,'cast',options);
 return {profile:p,provenance:{version:1,kind:p.kind,slotLevel:Number(slotLevel),caster:caster.id,createdRound:turnState(a).round,weaponDistance:p.kind==='spiritual-weapon'?Number(input.weaponDistance):null,range,extended:options.metamagic==='extended',last:event}};
}
function validEvent(e,p,slot){
 if(!e||e.version!==1||!int(e.round,1,999999)||!['cast','repeat'].includes(e.phase)||typeof e.move!=='number'||!numeric(e.move,0,e.phase==='repeat'?p.moveMeters:0)||typeof e.attack!=='boolean')return false;
 if(!e.attack)return p.kind==='spiritual-weapon'&&(e.phase==='cast'||e.move>0)&&e.outcome===undefined&&e.target===undefined&&e.damage===undefined;
 if(!name(e.target)||typeof e.distance!=='number'||!numeric(e.distance,0,p.reachMeters)||!modes.includes(e.mode)||!int(e.first,1,20)||(e.mode==='normal'?e.second!==null:!int(e.second,1,20))||!int(e.natural,1,20)||!int(e.attackModifier,-10,40)||e.total!==e.natural+e.attackModifier||!outcomes.includes(e.outcome)||e.ac!==null&&!int(e.ac,1,100)||e.damageType!==p.damageType||!int(e.damageModifier,-10,20)||!p.abilityDamage&&e.damageModifier!==0)return false;
 const n=e.mode==='advantage'?Math.max(e.first,e.second):e.mode==='disadvantage'?Math.min(e.first,e.second):e.first;if(n!==e.natural||n===1&&e.outcome!=='miss'||n===20&&e.outcome!=='critical'||n>1&&n<20&&e.ac!==null&&e.outcome!==(e.total>=e.ac?'hit':'miss'))return false;
 const count=e.outcome==='miss'?0:diceCount(p,slot,e.outcome==='critical');if(e.dice!==count||!Array.isArray(e.rolls)||e.rolls.length!==count||e.rolls.some(r=>!int(r,1,p.sides))||!defenses.includes(e.defense))return false;
 const raw=e.outcome==='miss'?0:Math.max(0,e.rolls.reduce((x,y)=>x+y,0)+e.damageModifier);return e.raw===raw&&e.damage===damageAfter(raw,e.defense)&&e.healing===(p.healHalf?Math.floor(e.damage/2):0)&&(e.absorbElements===undefined||validAbsorbRiderEvent(e.absorbElements,e.outcome));
}
export function validPersistentMeleeEffect(row){
 const s=row?.persistent_melee,p=profileFor(row);
 return Boolean(p&&s?.version===1&&s.kind===p.kind&&row.kind==='spell'&&row.source_card_id&&row.concentration===p.concentration&&row.mode==='rounds'&&typeof s.extended==='boolean'&&int(row.remaining_rounds,1,s.extended?20:10)&&int(s.slotLevel,p.base,9)&&typeof s.caster==='string'&&s.caster.trim()&&s.caster.length<=60&&int(s.createdRound,1,999999)&&[p.rangeMeters,p.rangeMeters*2].includes(s.range)&&(p.kind==='spiritual-weapon'?typeof s.weaponDistance==='number'&&numeric(s.weaponDistance,0,s.range):s.weaponDistance===null)&&validEvent(s.last,p,s.slotLevel)&&s.last.round>=s.createdRound);
}
export function persistentMeleeEffectPlan(a,id,catalog,refs=[],dynamic){
 const row=(a.effetti_attivi??[]).find(r=>r.id===id);if(!validPersistentMeleeEffect(row)||gameRuleset(a,refs)!=='2014')return null;
 const card=[...(catalog?.baseSpells??[]),...(catalog?.subclassSpells??[]),...(catalog?.remainingMagicSpells??[])].find(c=>key(c.name)===key(row.name)&&persistentMeleeProfile(c,catalog));
 const profile=persistentMeleeProfile(card,catalog),caster=profile&&persistentMeleeCasters(a,card,{catalog,sourceRefs:refs,dynamic}).find(c=>c.id===row.persistent_melee.caster);
 return profile&&caster?{row,card,profile,caster,slotLevel:row.persistent_melee.slotLevel}:null;
}
export function persistentMeleeEventPatch(a,delta,provenance,refs=[]){
 const e=provenance?.last;if(!e?.attack)return {};
 let patch={};if(avoidMeleeRetaliation(a,refs)){
  const turn=turnState({...a,...delta}),targets=[...new Map([...(turn.mobileSpellTargets??[]),e.target].map(n=>[norm(n),n])).values()];
  if(targets.length>20)throw Error('Troppi bersagli di attacchi in mischia registrati.');patch.turno_gioco={...turn,mobileSpellTargets:targets};
 }
 if(e.healing)Object.assign(patch,changeVitals({...a,...delta,...patch},'heal',e.healing,{sourceRefs:refs}));
 if(e.absorbElements){const r=resolveAbsorbRider(a,{mode:'melee',outcome:e.outcome,outside:false},e.absorbElements.rolls,{...a,...delta,...patch});Object.assign(patch,r.patch);}
 return patch;
}
export function repeatPersistentMelee(a,id,input={},catalog,refs=[],dynamic){
 const p=persistentMeleeEffectPlan(a,id,catalog,refs,dynamic);if(!p||classIncapacitated(a))throw Error('L’effetto persistente verificato non è disponibile.');
 const event=attackEvent(a,p.profile,p.slotLevel,p.caster,input,'repeat',{sourceRefs:refs,dynamic}),delta=consumeTurnAction(a,p.profile.repeatAction),state={...p.row.persistent_melee,last:event};
 delta.effetti_attivi=a.effetti_attivi.map(r=>r===p.row?{...r,persistent_melee:state}:r);
 return {...delta,...persistentMeleeEventPatch(a,delta,state,refs)};
}
