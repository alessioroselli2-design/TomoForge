import {metamagicCharismaCap} from "./effectiveAbility";
import {spellClassCandidates} from './classFeatures';
import {reviewedSpellCandidates,verifiedSpellMechanics} from './verifiedSpellMechanics';
import {normalizeRuleName as norm} from './transformationState';

// 2014 PHB, Metamagic: Careful Spell protects chosen other creatures;
// https://www.dndbeyond.com/sources/dnd/basic-rules-2014/classes#Sorcerer
// Heightened Spell gives one creature disadvantage on its first save.
// A real caster's DC is independent of the slot source or total class level.
const named=(v,max=100)=>typeof v==='string'&&v.trim().length>0&&v.trim().length<=max;
const int=(v,min,max)=>String(v??'').trim()!==''&&Number.isInteger(Number(v))&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const savedInt=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
const saveType=v=>Boolean(v?.richiede_tiro_salvezza===true||[v?.tiro_salvezza,v?.ts,v?.saving_throw,v?.tiri_salvezza].some(x=>named(x)&&!/^[-—–]+$/.test(x.trim())));
export function metamagicSaveChoices(a,card,level,options={}){
 if(!['careful','heightened'].includes(options.metamagic)||options.catalog?.edition!=='2014'||!reviewedSpellCandidates(card,options.catalog).length)return null;
 const mechanics=verifiedSpellMechanics(card,options.catalog);
 if(!saveType(mechanics.attributes))return null;
 const cha=metamagicCharismaCap(a,options.dynamic),casters=spellClassCandidates(a,mechanics,level,options).filter(c=>c.dc!==null&&Number.isInteger(c.dc)&&c.dc>0&&c.maxKnownLevel>=level);
 return {kind:options.metamagic,limit:cha,casters,damageSave:mechanics.attributes.danno_dadi_verificati?.mode==='save',instant:['istantanea','instantaneous'].includes(norm(mechanics.attributes.durata??''))};
}
export function metamagicSaveEvent(a,card,level,options={}){
 const kind=options.metamagic,v=options.metamagicSave;
 if(!['careful','heightened'].includes(kind)){if(v!=null)throw Error('Metamagia del tiro salvezza non selezionata.');return null;}
 const p=metamagicSaveChoices(a,card,level,options);
 if(!p)throw Error('Metamagia del tiro salvezza: riferimento verificato del 2014 richiesto.');
 if(kind==='careful'){
  const targets=Array.isArray(v?.targets)?v.targets:[],keys=targets.map(t=>norm(t));
  if(!p.limit||targets.length<1||targets.length>p.limit||targets.some(t=>!named(t)||['me stesso','me stessa','self','io'].includes(norm(t)))||new Set(keys).size!==targets.length)throw Error('Incantesimo Preciso: indica da una a '+(p.limit??'modificatore di Carisma')+' altre creature effettivamente coinvolte, senza duplicati.');
  return {kind,spell:card.name,targets:targets.map(t=>t.trim()),limit:p.limit,success:true};
 }
 if([options.wildSurgeSave,options.houndSave,options.eldritchSave,options.coronaSave,options.monkStunnedSave,options.magicalAmbush,options.splitEnchantment,options.deathReaper].some(Boolean))throw Error('Incantesimo Intensificato: non duplicare le altre risoluzioni del tiro salvezza; registra questo tiro separatamente.');
 const target=v?.target,mode=v?.mode??'now';if(!named(target)||!['now','later'].includes(mode))throw Error('Incantesimo Intensificato: indica una creatura bersaglio e il primo tiro salvezza.');
 const explicit=v?.caster||options.wildCaster||options.healClass||options.mentalCastSource;
 const caster=explicit?p.casters.find(c=>c.id===explicit):p.casters.length===1?p.casters[0]:null;
 if(!caster||[options.wildCaster,options.healClass,options.mentalCastSource].filter(Boolean).some(id=>id!==caster.id))throw Error('Incantesimo Intensificato: scegli la classe incantatrice effettiva.');
 if(mode==='later'){
  if(p.instant||p.damageSave)throw Error('Registra il primo tiro salvezza effettivo di questo lancio.');
  return {kind,spell:card.name,target:target.trim(),caster:caster.id,dc:caster.dc,pending:true};
 }
 return resolveHeightenedSave({kind,spell:card.name,target:target.trim(),caster:caster.id,dc:caster.dc,pending:true},v);
}
export function resolveHeightenedSave(pending,v={}){
 if(!validMetamagicSave(pending)||pending.kind!=='heightened'||!pending.pending)throw Error('Il primo tiro salvezza è già registrato o non più disponibile.');
 const first=int(v?.first,1,20),advantage=v?.advantage===true,second=advantage?null:int(v?.second,1,20),bonus=int(v?.modifier,-30,30),legendary=v?.legendary===true;
 if(first===null||bonus===null||(!advantage&&second===null)||advantage&&String(v?.second??'').trim()!=='')throw Error('Incantesimo Intensificato: registra i d20 effettivi e il modificatore del primo tiro salvezza. Un vantaggio indipendente annulla lo svantaggio.');
 const die=advantage?first:Math.min(first,second),total=die+bonus,rolledSuccess=total>=pending.dc;
 if(legendary&&rolledSuccess)throw Error('Resistenza Leggendaria si usa soltanto dopo un tiro fallito.');
 return {...pending,pending:false,mode:advantage?'normal':'disadvantage',first,second,modifier:bonus,die,total,rolledSuccess,legendary,success:rolledSuccess||legendary};
}

export function validMetamagicSave(e){
 if(!e||!named(e.spell,200))return false;
 if(e.kind==='careful')return savedInt(e.limit,1,10)&&Array.isArray(e.targets)&&e.targets.length>=1&&e.targets.length<=e.limit&&e.targets.every(t=>named(t))&&new Set(e.targets.map(norm)).size===e.targets.length&&e.success===true&&(e.baseDamage===undefined||savedInt(e.baseDamage,0,9999));
 if(e.kind!=='heightened'||!named(e.target)||!named(e.caster,50)||!savedInt(e.dc,1,40)||typeof e.pending!=='boolean')return false;
 if(e.pending)return true;
 return ['normal','disadvantage'].includes(e.mode)&&savedInt(e.first,1,20)&&(e.mode==='normal'?e.second===null:savedInt(e.second,1,20))&&savedInt(e.modifier,-30,30)&&e.die===(e.mode==='normal'?e.first:Math.min(e.first,e.second))&&e.total===e.die+e.modifier&&e.rolledSuccess===(e.total>=e.dc)&&typeof e.legendary==='boolean'&&(!e.legendary||!e.rolledSuccess)&&e.success===(e.rolledSuccess||e.legendary);
}
export const metamagicSaveLabel=e=>e.kind==='careful'?`TS superato automaticamente: ${e.targets.join(', ')}${e.baseDamage===undefined?'':` · ${e.baseDamage} danni ciascuno, prima di difese individuali`}`:e.pending?`${e.target}: svantaggio al primo TS, CD ${e.dc}`:`${e.target}: TS ${e.total} / CD ${e.dc} · ${e.success?'superato':'fallito'}${e.legendary?' (Resistenza Leggendaria)':''}`;

export function metamagicSaveDamageOptions(event,card,options={}){
 if(event?.kind!=='heightened'||event.pending||card?.attributes?.danno_dadi_verificati?.mode!=='save')return options;
 const outcome=event.success?'success':'failure';
 if(options.damageOutcome&&options.damageOutcome!==outcome)throw Error('Incantesimo Intensificato: i danni devono usare il tiro salvezza effettivo della creatura scelta.');
 return {...options,damageOutcome:outcome};
}

// The same rolled area damage is used for all of the protected creatures.
// Do not infer individual defenses or reuse one-target riders.
export function carefulSaveDamage(event,plan,result,options={}){
 if(event?.kind!=='careful'||plan?.mode!=='save')return event;
 if(plan.saveSuccess==='none')return {...event,baseDamage:0};
 if(plan.saveSuccess!=='half'||!result||!['success','failure'].includes(result.outcome)||[options.elementalTargetDefense,options.deathTargetDefense,options.radiantSoul,options.artificerFocus,options.spiritFocus,options.wildfireBondKind,options.wildBombardment,options.dragonResistance,options.hexTarget].some(Boolean))return event;
 const baseDamage=result.outcome==='success'?result.total:Math.floor(result.total/2);
 return savedInt(baseDamage,0,9999)?{...event,baseDamage}:event;
}
