import {normalizeRuleName as norm} from './transformationState';
import {reviewedControlSpell} from './controlSpellSource';
import {gameSlots} from './characterPlay';
import {invocationSpell} from './warlockInvocations';
const names=new Set(['invisibilita','invisibility']);
const text=x=>typeof x==='string'&&x.trim().length>0&&x.trim().length<=100;
const numeric=(x,min,max)=>typeof x!=='boolean'&&String(x??'').trim()!==''&&Number.isFinite(Number(x))&&Number(x)>=min&&Number(x)<=max;
const validTargets=(targets,range,count)=>Array.isArray(targets)&&targets.length>0&&targets.length<=count&&new Set(targets.map(r=>norm(r.name))).size===targets.length&&targets.every(r=>r&&text(r.name)&&typeof r.self==='boolean'&&Number.isFinite(r.distance)&&r.distance>=0&&r.distance<=range&&(!r.self||r.name==='Te stesso'&&r.distance===0)&&(r.self||norm(r.name)!=='te stesso'));
// 2014 Invisibility (PHB p.254). At-will invocation is level two, not Pact level;
// normal upcast may add one distinct creature per slot level above two.
const invisConfig={names,tier:2};
export function shroudSpellProfile(a,card,options={}){
 const m=reviewedControlSpell(a,card,options,invisConfig);
 return m&&['contatto','tocco','touch'].includes(norm(m.attributes?.gittata))?m:null;
}
export function shroudCastPlan(a,card,options={}){
 const inv=options.invocation===true&&invocationSpell(a,card,options.sourceRefs)?.key==='shroud-shadow',m=shroudSpellProfile(a,card,options);
 if(!inv&&!m)return null;if(!m)throw Error('Invisibilità: fonte e gittata verificate richieste.');
 let level=2;
 if(!inv&&!(options.specialCast===true&&options.slot==='free')){
  const available=gameSlots(a).filter(r=>Number(r.level)>=2&&r.used<r.total).sort((a,b)=>Number(a.level)-Number(b.level)||a.index-b.index),slot=options.slot==null||options.slot==='auto'||options.slot===''?available[0]:available.find(r=>r.index===Number(options.slot));
  if(!slot||options.ritual||options.arcanum)throw Error('Invisibilità: nessuno slot compatibile disponibile.');level=Number(slot.level);
 }
 if(!Number.isInteger(level)||level<2||level>9)throw Error('Livello effettivo di Invisibilità non verificato.');
 const p=options.shroudTargets,range=options.metamagic==='distant'?9:0,twinned=options.metamagic==='twinned',limit=twinned?2:level-1,count=p?.length;
 if(twinned&&level!==2||!Array.isArray(p)||count<1||count>limit||(inv||twinned)&&count!==limit)throw Error('Scegli '+((inv||twinned)?String(limit):'fino a '+limit)+' creature distinte per Invisibilità.');
 const targets=p.map(r=>{if(!r||!text(r.name)||typeof r.self!=='boolean'||!numeric(r.distance,0,range)||r.self&&(r.name!=='Te stesso'||Number(r.distance)!==0)||!r.self&&(norm(r.name)==='te stesso'||range===0&&r.touched!==true||range>0&&r.inRange!==true))throw Error('Indica bersaglio effettivamente '+(range===0?'toccato':'entro 9 m')+' per Invisibilità.');return {name:r.name.trim(),self:r.self,distance:Number(r.distance)};});
 if(!validTargets(targets,range,count))throw Error('Bersagli di Invisibilità distinti e in gittata richiesti.');return {version:1,range,count,targets,...(inv?{}:{slotLevel:level,twinned})};
}
export function validShroudEffect(r){const p=r?.shroud;return r?.kind==='spell'&&names.has(norm(r.name))&&r.concentration===true&&r.mode==='rounds'&&Number.isInteger(r.remaining_rounds)&&r.remaining_rounds>=1&&r.remaining_rounds<=1200&&p?.version===1&&[0,9].includes(p.range)&&(p.slotLevel===undefined?[1,2].includes(p.count):Number.isInteger(p.slotLevel)&&p.slotLevel>=2&&p.slotLevel<=9&&typeof p.twinned==="boolean"&&Number.isInteger(p.count)&&p.count>=1&&(p.twinned?p.slotLevel===2&&p.count===2:p.count<=p.slotLevel-1))&&validTargets(p.targets,p.range,p.count);}
export function shroudEffect(a){return Array.isArray(a?.effetti_attivi)?a.effetti_attivi.find(validShroudEffect)??null:null;}
export function selfShrouded(a){return Boolean(shroudEffect(a)?.shroud.targets.some(t=>t.self));}
export function endShroudTarget(a,id,target,reason){const rows=a.effetti_attivi??[],row=rows.find(r=>r.id===id);if(!validShroudEffect(row)||!['attack','spell'].includes(reason)||!row.shroud.targets.some(t=>norm(t.name)===norm(target)))throw Error('Registra attacco o lancio effettivo del bersaglio invisibile.');const targets=row.shroud.targets.filter(t=>norm(t.name)!==norm(target));return {effetti_attivi:rows.flatMap(r=>r===row?targets.length?[{...row,shroud:{...row.shroud,targets}}]:[]:[r]),...(!targets.length?{prove_concentrazione:[]}:{})};}
export function endSelfShroud(a,reason='attack',attackId){const row=shroudEffect(a);return row?.shroud.targets.some(t=>t.self)&&(!attackId||row.id===attackId)?endShroudTarget(a,row.id,'Te stesso',reason):{};}
export function shroudIncomingMode(a,{kind,mode,seesInvisible=false,otherAdvantage=false}={}){if(!selfShrouded(a)||!String(kind??'').includes('hit')||!mode)return;if(typeof seesInvisible!=='boolean'||typeof otherAdvantage!=='boolean')throw Error('Visibilità effettiva non riconosciuta.');if(!seesInvisible&&(mode==='advantage'||mode==='normal'&&!otherAdvantage||mode==='disadvantage'&&otherAdvantage))throw Error('Invisibilità: tiro avversario con svantaggio, oppure tiro normale se un vantaggio effettivo lo annulla.');}
