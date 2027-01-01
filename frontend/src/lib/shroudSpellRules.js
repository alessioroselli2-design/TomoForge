import {normalizeRuleName as norm} from './transformationState';
import {reviewedSpellCandidates,verifiedSpellMechanics} from './verifiedSpellMechanics';
import {gameRuleset} from './turnActions';
import {invocationSpell} from './warlockInvocations';
const names=new Set(['invisibilita','invisibility']);
const text=x=>typeof x==='string'&&x.trim().length>0&&x.trim().length<=100;
const numeric=(x,min,max)=>typeof x!=='boolean'&&String(x??'').trim()!==''&&Number.isFinite(Number(x))&&Number(x)>=min&&Number(x)<=max;
const validTargets=(targets,range,count)=>Array.isArray(targets)&&targets.length>0&&targets.length<=count&&new Set(targets.map(r=>norm(r.name))).size===targets.length&&targets.every(r=>r&&text(r.name)&&typeof r.self==='boolean'&&Number.isFinite(r.distance)&&r.distance>=0&&r.distance<=range&&(!r.self||r.name==='Te stesso'&&r.distance===0)&&(r.self||norm(r.name)!=='te stesso'));
// 2014 Invisibility (PHB p.254). At-will invocation is level two, not Pact level.
export function shroudCastPlan(a,card,options={}){
 if(options.invocation!==true||invocationSpell(a,card,options.sourceRefs)?.key!=='shroud-shadow')return null;
 const mechanics=verifiedSpellMechanics(card,options.catalog),m=mechanics.attributes??{},n=norm(m.gittata),p=options.shroudTargets,range=options.metamagic==='distant'?9:0,count=options.metamagic==='twinned'?2:1;
 if(gameRuleset(a,options.sourceRefs)!=='2014'||!reviewedSpellCandidates(card,options.catalog).length||!names.has(norm(card.name))||!/^2(?:\s*°)?(?:\s*livello)?$/.test(String(m.livello??'').trim())||!['contatto','tocco','touch'].includes(n))throw Error('Sudario delle Ombre: fonte e gittata verificate richieste.');
 if(!Array.isArray(p)||p.length!==count)throw Error('Scegli '+count+' creatura'+(count===2?'e distinte':'')+' per Invisibilità.');
 const targets=p.map(r=>{if(!r||!text(r.name)||typeof r.self!=='boolean'||!numeric(r.distance,0,range)||r.self&&(r.name!=='Te stesso'||Number(r.distance)!==0)||!r.self&&(norm(r.name)==='te stesso'||range===0&&r.touched!==true||range>0&&r.inRange!==true))throw Error('Indica bersaglio effettivamente '+(range===0?'toccato':'entro 9 m')+' per Invisibilità.');return {name:r.name.trim(),self:r.self,distance:Number(r.distance)};});
 if(!validTargets(targets,range,count))throw Error('Bersagli di Invisibilità distinti e in gittata richiesti.');return {version:1,range,count,targets};
}
export function validShroudEffect(r){const p=r?.shroud;return r?.kind==='spell'&&names.has(norm(r.name))&&r.concentration===true&&r.mode==='rounds'&&Number.isInteger(r.remaining_rounds)&&r.remaining_rounds>=1&&r.remaining_rounds<=1200&&p?.version===1&&[0,9].includes(p.range)&&[1,2].includes(p.count)&&validTargets(p.targets,p.range,p.count);}
export function shroudEffect(a){return Array.isArray(a?.effetti_attivi)?a.effetti_attivi.find(validShroudEffect)??null:null;}
export function selfShrouded(a){return Boolean(shroudEffect(a)?.shroud.targets.some(t=>t.self));}
export function endShroudTarget(a,id,target,reason){const rows=a.effetti_attivi??[],row=rows.find(r=>r.id===id);if(!validShroudEffect(row)||!['attack','spell'].includes(reason)||!row.shroud.targets.some(t=>norm(t.name)===norm(target)))throw Error('Registra attacco o lancio effettivo del bersaglio invisibile.');const targets=row.shroud.targets.filter(t=>norm(t.name)!==norm(target));return {effetti_attivi:rows.flatMap(r=>r===row?targets.length?[{...row,shroud:{...row.shroud,targets}}]:[]:[r]),...(!targets.length?{prove_concentrazione:[]}:{})};}
export function endSelfShroud(a,reason='attack',attackId){const row=shroudEffect(a);return row?.shroud.targets.some(t=>t.self)&&(!attackId||row.id===attackId)?endShroudTarget(a,row.id,'Te stesso',reason):{};}
export function shroudIncomingMode(a,{kind,mode,seesInvisible=false,otherAdvantage=false}={}){if(!selfShrouded(a)||!String(kind??'').includes('hit')||!mode)return;if(typeof seesInvisible!=='boolean'||typeof otherAdvantage!=='boolean')throw Error('Visibilità effettiva non riconosciuta.');if(!seesInvisible&&(mode==='advantage'||mode==='normal'&&!otherAdvantage||mode==='disadvantage'&&otherAdvantage))throw Error('Invisibilità: tiro avversario con svantaggio, oppure tiro normale se un vantaggio effettivo lo annulla.');}
