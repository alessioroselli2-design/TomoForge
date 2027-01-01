import {gameSlots} from './characterPlay';
import {normalizeRuleName as norm} from './transformationState';
import {reviewedSpellCandidates,verifiedSpellMechanics} from './verifiedSpellMechanics';
import {gameRuleset} from './turnActions';
import {spellClassCandidates} from './classFeatures';
import {invocationSpell,invocationPactSlot} from './warlockInvocations';
const names=new Set(['anatema','bane']);
const text=x=>typeof x==='string'&&x.trim().length>0&&x.trim().length<=100;
const numeric=(x,min,max)=>typeof x!=='boolean'&&String(x??'').trim()!==''&&Number.isFinite(Number(x))&&Number(x)>=min&&Number(x)<=max;
const integer=(x,min,max)=>numeric(x,min,max)&&Number.isInteger(Number(x));
const validSave=(r,dc)=>r&&Number.isInteger(r.total)&&r.total>=-20&&r.total<=100&&typeof r.legendaryResistance==='boolean'&&(!r.legendaryResistance||r.total<dc)&&r.success===(r.legendaryResistance||r.total>=dc);
// PHB 2014 p.216; https://www.dndbeyond.com/spells/2009-bane. Each failed target subtracts the real d4 from every attack and saving throw.
export function baneSpellProfile(a,card,options={}){
 if(!names.has(norm(card?.name))||gameRuleset(a,options.sourceRefs)!=='2014'||!reviewedSpellCandidates(card,options.catalog).length)return null;
 const mechanics=verifiedSpellMechanics(card,options.catalog);
 return /^1(?:\s*°)?(?:\s*livello)?$/.test(String(mechanics?.attributes?.livello??'').trim())?mechanics:null;
}
export function baneCasterOptions(a,card,options={}){
 const m=baneSpellProfile(a,card,options);return m?spellClassCandidates(a,m,1,{...options,invocation:false}).filter(c=>c.maxKnownLevel>=1&&Number.isInteger(c.dc)):[];
}
export function baneCastPlan(a,card,options={}){
 const inv=options.invocation===true&&invocationSpell(a,card,options.sourceRefs)?.key==='thief-fates',mechanics=baneSpellProfile(a,card,options);
 if(!inv&&!mechanics)return null;
 if(!mechanics)throw Error('Anatema: fonte verificata richiesta.');
 const candidates=inv?spellClassCandidates(a,mechanics,1,options).filter(c=>c.id==='warlock'):baneCasterOptions(a,card,options);
 const selected=inv?candidates[0]:options.baneCaster?candidates.find(c=>c.id===options.baneCaster):candidates.length===1?candidates[0]:null,dc=selected?.dc;
 if(!Number.isInteger(dc))throw Error('Anatema: scegli la classe effettiva del lancio, con CD verificata.');
 let slot;
 if(inv)slot=invocationPactSlot(a,1,options.sourceRefs);
 else if(options.specialCast===true&&options.slot==='free')slot={level:1};
 else if(!options.ritual&&!options.arcanum){const available=gameSlots(a).filter(r=>Number(r.level)>=1&&r.used<r.total).sort((a,b)=>Number(a.level)-Number(b.level)||a.index-b.index);slot=options.slot==null||options.slot==='auto'||options.slot===''?available[0]:available.find(r=>r.index===Number(options.slot));}
 if(!slot)throw Error(inv?'Anatema: nessuno slot di Magia del Patto disponibile.':'Anatema: nessuno slot compatibile disponibile.');
 const p=options.baneStart,range=options.metamagic==='distant'?18:9;
 const count=2+Number(slot.level);
 if(!Array.isArray(p?.targets)||p.targets.length<1||p.targets.length>count)throw Error('Anatema: scegli fino a '+count+' creature visibili entro '+range+' m.');
 const initial=p.targets.map(r=>{if(!r||!text(r.name)||typeof r.self!=='boolean'||r.visible!==true||!numeric(r.distance,0,range)||r.self&&(r.name!=='Te stesso'||Number(r.distance)!==0)||!r.self&&norm(r.name)==='te stesso'||!integer(r.total,-20,100)||typeof r.legendaryResistance!=='boolean'||r.legendaryResistance&&Number(r.total)>=dc)throw Error('Registra creatura visibile in gittata, TS Carisma effettivo e Resistenza Leggendaria solo sul fallimento.');return {name:r.name.trim(),self:r.self,distance:Number(r.distance),initial:{total:Number(r.total),legendaryResistance:r.legendaryResistance,success:r.legendaryResistance||Number(r.total)>=dc}};});
 if(new Set(initial.map(r=>norm(r.name))).size!==initial.length)throw Error('Scegli creature distinte.');return {version:1,dc,slotLevel:Number(slot.level),...(inv?{}:{caster:selected.id}),range,initial,targets:initial.filter(r=>!r.initial.success).map(r=>({...r,events:0,last:null}))};
}
const validEvent=r=>r&&['attack','save'].includes(r.kind)&&integer(r.d4,1,4)&&integer(r.before,-30,100)&&integer(r.dc,0,100)&&r.total===r.before-r.d4&&typeof r.success==='boolean'&&(r.kind==='attack'?integer(r.natural,1,20)&&r.success===(r.natural===20||r.natural!==1&&r.total>=r.dc):r.natural===null&&r.success===(r.total>=r.dc));
export function validBaneEffect(r){const p=r?.bane;if(r?.kind!=='spell'||!names.has(norm(r.name))||r.concentration!==true||r.mode!=='rounds'||!Number.isInteger(r.remaining_rounds)||r.remaining_rounds<1||r.remaining_rounds>20||p?.version!==1||!integer(p.slotLevel,1,9)||p.caster!==undefined&&!text(p.caster)||!integer(p.dc,1,40)||![9,18].includes(p.range)||!Array.isArray(p.initial)||!p.initial.length||p.initial.length>2+p.slotLevel||!Array.isArray(p.targets)||!p.targets.length||p.targets.length>p.initial.length)return false;const valid=t=>t&&text(t.name)&&typeof t.self==='boolean'&&Number.isFinite(t.distance)&&t.distance>=0&&t.distance<=p.range&&validSave(t.initial,p.dc);return p.initial.every(valid)&&new Set(p.initial.map(t=>norm(t.name))).size===p.initial.length&&new Set(p.targets.map(t=>norm(t.name))).size===p.targets.length&&p.targets.every(t=>valid(t)&&!t.initial.success&&p.initial.some(z=>norm(z.name)===norm(t.name)&&!z.initial.success)&&integer(t.events,0,9999)&&(t.events===0?t.last===null:validEvent(t.last)));}
export function baneEffect(a){return Array.isArray(a?.effetti_attivi)?a.effetti_attivi.find(validBaneEffect)??null:null;}
export function selfBaned(a){return Boolean(baneEffect(a)?.bane.targets.some(r=>r.self));}
export function banePenalty(a,kind,value,{preview=false}={}){if(!selfBaned(a)||!['attack','save'].includes(kind)){if(value!==undefined&&String(value??'').trim()!=='')throw Error('Anatema non si applica a questo tiro.');return 0;}if(!integer(value,1,4)){if(preview&&String(value??'').trim()==='')return 0;throw Error('Anatema: registra il d4 reale da sottrarre al tiro.');}return -Number(value);}
export function baneTargetRoll(a,id,input={}){const rows=a.effetti_attivi??[],row=rows.find(r=>r.id===id);if(!validBaneEffect(row))throw Error('Anatema non attivo.');const p=row.bane,t=p.targets.find(x=>norm(x.name)===norm(input.target));if(!t||input.confirmRoll!==true||!['attack','save'].includes(input.kind)||!integer(input.d4,1,4)||!integer(input.before,-30,100)||!integer(input.dc,0,100)||input.kind==='attack'&&!integer(input.natural,1,20)||t.events>=9999)throw Error('Anatema: registra il tiro effettivo, d4 da sottrarre e CA o CD.');const natural=input.kind==='attack'?Number(input.natural):null,before=Number(input.before),d4=Number(input.d4),dc=Number(input.dc),total=before-d4,success=natural===null?total>=dc:natural===20||natural!==1&&total>=dc,last={kind:input.kind,natural,before,d4,dc,total,success};return {effetti_attivi:rows.map(r=>r===row?{...row,bane:{...p,targets:p.targets.map(x=>x===t?{...x,events:x.events+1,last}:x)}}:r)};}
