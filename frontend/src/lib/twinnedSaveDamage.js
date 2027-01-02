import {heldMonster} from "./holdMonsterRules";
import {spellClassCandidates} from './classFeatures';
import {spellDamagePlan,resolveSpellDamage} from './spellDamageRules';
import {reviewedSpellCandidates,verifiedSpellMechanics} from './verifiedSpellMechanics';
import {normalizeRuleName as norm} from './transformationState';
import {monkStunAdvantage} from './monkStunRules';
import {gameRuleset} from './turnActions';
// 2014: two distinct creatures, one casting, simultaneous damage uses one
// roll. The DM supplies the actual circumstances and defenses of creatures;
// the caster sheet records only their outcomes, not their HP.
const integer=(v,min,max)=>String(v??'').trim()!==''&&Number.isInteger(Number(v))&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const label=v=>norm(v).replace(/[^a-z0-9]+/g,' ').trim();
const levelOf=card=>{const s=String(card?.attributes?.livello??'').trim().toLowerCase(),m=s.match(/^([0-9])(?:\s*°)?(?:\s*livello)?$/);return s==='trucchetto'?0:m?Number(m[1]):null;};
// These damage-save spells have a verified single-creature, numerical-range,
// instantaneous profile. Effects on the DM's map/turns remain external.
const reviewedNames=new Set(['beffa crudele','fiamma sacra','spruzzo velenoso','sussurri dissonanti']);
export function twinnedSaveDamagePlan(a,card,slotLevel,options={}){
 if(options.metamagic!=='twinned'||!reviewedNames.has(label(card?.name)))return null;
 const base=levelOf(card),m=verifiedSpellMechanics(card,options.catalog),v=m?.attributes,r=label(v?.gittata),match=norm(v?.gittata).match(/^(\d+(?:[.,]\d+)?)\s*(?:m|metri)(?:\s|$)/),distance=match?Number(match[1].replace(',','.')):null;
 if(base===null||gameRuleset(a,options.sourceRefs)!=='2014'||options.catalog?.edition!=='2014'||!reviewedSpellCandidates(card,options.catalog).length||!['istantanea','instantaneous'].includes(label(v?.durata))||v?.bersagli_massimi!==1||v.bersagli_solo_creature!==true||slotLevel>base&&v.bersagli_aumento_slot!==false||!(distance>=1.5)||!r)return null;
 const casters=spellClassCandidates(a,m,base,options).filter(c=>c.dc!==null&&Number.isInteger(c.dc)&&c.dc>0&&c.maxKnownLevel>=base),profile=spellDamagePlan(a,m,slotLevel,{...options,damageOutcome:'failure'});
 if(!casters.length||profile?.mode!=='save'||profile.perCount!==1||!profile.damageType)return null;
 const ability=label(v.tiro_salvezza),save=['forza','strength'].includes(ability)?'str':['destrezza','dexterity'].includes(ability)?'dex':['costituzione','constitution'].includes(ability)?'con':['saggezza','wisdom'].includes(ability)?'wis':['intelligenza','intelligence'].includes(ability)?'int':['carisma','charisma'].includes(ability)?'cha':null;
 if(!save)return null;
 return {casters,range:distance,profile,mechanics:m,level:slotLevel,save,spellKey:label(card.name),hearing:label(card.name)==='sussurri dissonanti'?'deaf-success':label(card.name)==='beffa crudele'?'must-hear':null};
}
export function twinnedSaveResult(a,plan,caster,row){
 const name=String(row?.name??'').trim(),distance=Number(row?.distance),mode=row?.mode??'normal';
 if(!caster||!name||name.length>100||['io','self','me stesso','me stessa'].includes(label(name))||String(row?.distance??'').trim()===''||!Number.isFinite(distance)||distance<0||distance>plan.range||row?.creature!==true||!['normal','advantage','disadvantage'].includes(mode))return null;
 const auto=['str','dex'].includes(plan.save)&&(monkStunAdvantage(a,name)||Boolean(name&&heldMonster(a,name))),legendary=row.legendary===true;
 if(plan.hearing==='must-hear'&&row.canHear!==true)return null;
 if(plan.hearing==='deaf-success'&&row.deafened===true){if(legendary)return null;return {name,distance,mode:'deafened',total:null,natural:null,success:true,legendary:false};}
 if(auto)return {name,distance,mode:'automatic',total:null,natural:null,success:legendary,legendary};
 const first=integer(row.first,1,20),second=mode==='normal'?null:integer(row.second,1,20),modifier=integer(row.modifier,-30,30);
 if(first===null||modifier===null||mode!=='normal'&&second===null)return null;
 const natural=mode==='advantage'?Math.max(first,second):mode==='disadvantage'?Math.min(first,second):first,total=natural+modifier,rolledSuccess=total>=caster.dc;
 if(legendary&&rolledSuccess)return null;
 return {name,distance,mode,total,natural,success:legendary||rolledSuccess,legendary};
}
export function resolveTwinnedSaveDamage(a,card,slotLevel,options={}){
 const plan=twinnedSaveDamagePlan(a,card,slotLevel,options),input=options.twinnedSaveDamage;
 if(!plan){if(input||options.metamagic==='twinned'&&reviewedNames.has(label(card?.name)))throw Error('Danno gemellato: incantesimo, fonte o bersaglio non supportati.');return null;}
 const caster=input?.caster?plan.casters.find(c=>c.id===input.caster):plan.casters.length===1?plan.casters[0]:null,rows=input?.targets;
 if(!caster||!Array.isArray(rows)||rows.length!==2)throw Error('Danno gemellato: scegli la classe incantatrice e due creature distinte.');
 const conflict=['damageOutcome','spellAugment','splitEnchantment','deathReaper','moonFire','empowered','seeking','wildBombardment','destructiveWrath','overchannel','graveTouch','hexTarget','radiantSoul','artificerFocus','spiritFocus','wildfireBondKind','wildfireBondDie','powerSurgeSpell','coronaSave','monkStunnedSave','metamagicSave','magicalAmbush','harvest','flegestoAura','spiritGhost','spellBulwarkBanish','scribeMind','scribesDamage','trickeryOrigin'];
 if(conflict.some(k=>Boolean(options[k]))||options.wildfireOrigin==='spirit')throw Error('Danno gemellato: non duplicare modificatori o calcoli a un solo bersaglio.');
 const results=rows.map(r=>twinnedSaveResult(a,plan,caster,r));
 if(results.some(r=>!r)||new Set(results.map(r=>label(r.name))).size!==2)throw Error('Danno gemellato: due creature distinte, entro '+plan.range+' m, e due tiri salvezza effettivi.');
 const cfg={...options,damageOutcome:'failure',clericPotentCaster:caster.id,evocationCaster:caster.id,deathNecroticCaster:caster.id,damageRolls:input.rolls??{},damageRerolls:{}};
 const p=spellDamagePlan(a,plan.mechanics,slotLevel,cfg),need=results.some(r=>!r.success)||p.saveSuccess==='half';
 let full=0,dice=[];
 if(need){const d=resolveSpellDamage(a,plan.mechanics,slotLevel,cfg);full=d.total;dice=d.final;}
 else if(Object.values(input.rolls??{}).some(v=>String(v??'').trim()!==''))throw Error('Nessuna creatura subisce danni: non registrare dadi inutilizzati.');
 const targets=results.map(r=>({...r,damage:r.success?p.saveSuccess==='half'?Math.floor(full/2):0:full}));
 return {spell:card.name,level:slotLevel,caster:caster.id,dc:caster.dc,range:plan.range,save:plan.save,damageType:p.damageType,full,dice,targets,total:targets.reduce((n,r)=>n+r.damage,0)};
}
export function validTwinnedSaveDamage(e){
 return Boolean(e&&typeof e.spell==='string'&&e.spell.trim()&&e.spell.length<=200&&typeof e.caster==='string'&&e.caster.length<=50&&Number.isInteger(e.level)&&e.level>=0&&e.level<=9&&Number.isInteger(e.dc)&&e.dc>=1&&e.dc<=40&&Number.isFinite(e.range)&&e.range>=1.5&&e.range<=1000&&['str','dex','con','wis','int','cha'].includes(e.save)&&typeof e.damageType==='string'&&e.damageType&&Number.isInteger(e.full)&&e.full>=0&&e.full<=9999&&Array.isArray(e.dice)&&e.dice.length<=80&&e.dice.every(d=>Number.isInteger(d)&&d>=1&&d<=12)&&Array.isArray(e.targets)&&e.targets.length===2&&new Set(e.targets.map(t=>label(t?.name))).size===2&&e.targets.every(t=>t&&typeof t.name==='string'&&t.name.trim()&&t.name.length<=100&&Number.isFinite(t.distance)&&t.distance>=0&&t.distance<=e.range&&['normal','advantage','disadvantage','automatic','deafened'].includes(t.mode)&&typeof t.legendary==='boolean'&&typeof t.success==='boolean'&&(t.mode==='automatic'?t.total===null&&t.natural===null&&t.success===t.legendary:t.mode==='deafened'?t.total===null&&t.natural===null&&t.success&&!t.legendary:Number.isInteger(t.total)&&Number.isInteger(t.natural)&&t.natural>=1&&t.natural<=20&&t.success===(t.legendary||t.total>=e.dc))&&Number.isInteger(t.damage)&&(t.success?[0,Math.floor(e.full/2)].includes(t.damage):t.damage===e.full))&&e.total===e.targets.reduce((n,r)=>n+r.damage,0));
}
