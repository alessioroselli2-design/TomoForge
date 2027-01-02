import {spendScribesScroll,scribesState} from "./scribesRules";
import {gameSlots,changeSlot} from "./characterPlay";
import {consumeTurnAction} from "./turnActions";
import {normalizeRuleName as norm} from './transformationState';
import {reviewedSpellCandidates,verifiedSpellMechanics} from './verifiedSpellMechanics';
import {gameRuleset,turnState} from './turnActions';
import {spellClassCandidates,classFeatures,featurePool,adjustClassPool,castArcanum} from './classFeatures';
import {invocationSpell,invocationPactSlot,invocationState} from './warlockInvocations';
const names=new Set(['lentezza','slow']);
const text=x=>typeof x==='string'&&x.trim().length>0&&x.trim().length<=100;
const numeric=(x,min,max)=>typeof x!=='boolean'&&String(x??'').trim()!==''&&Number.isFinite(Number(x))&&Number(x)>=min&&Number(x)<=max;
const integer=(x,min,max)=>numeric(x,min,max)&&Number.isInteger(Number(x));
function save(r,dc){if(!integer(r?.total,-20,100)||typeof r.legendaryResistance!=='boolean'||r.legendaryResistance&&Number(r.total)>=dc)throw Error('Registra il TS Saggezza effettivo; Resistenza Leggendaria solo sul fallimento.');return {total:Number(r.total),legendaryResistance:r.legendaryResistance,success:r.legendaryResistance||Number(r.total)>=dc};}
const validSave=(r,dc)=>r&&Number.isInteger(r.total)&&r.total>=-20&&r.total<=100&&typeof r.legendaryResistance==='boolean'&&(!r.legendaryResistance||r.total<dc)&&r.success===(r.legendaryResistance||r.total>=dc);
// PHB 2014 Slow: https://www.dndbeyond.com/spells/2256-slow.
export function slowSpellProfile(a,card,options={}){
 if(!names.has(norm(card?.name))||gameRuleset(a,options.sourceRefs)!=='2014'||!reviewedSpellCandidates(card,options.catalog).length)return null;
 const m=verifiedSpellMechanics(card,options.catalog);
 return /^3(?:\s*°)?(?:\s*livello)?$/.test(String(m?.attributes?.livello??'').trim())?m:null;
}
export function slowCasterOptions(a,card,options={}){
 const m=slowSpellProfile(a,card,options);return m?spellClassCandidates(a,m,3,{...options,invocation:false}).filter(c=>c.maxKnownLevel>=3&&Number.isInteger(c.dc)):[];
}
export function slowCastPlan(a,card,options={}){
 const inv=options.invocation===true&&invocationSpell(a,card,options.sourceRefs)?.key==='mire-mind',m=slowSpellProfile(a,card,options);
 if(!inv&&!m)return null;
 if(!m)throw Error('Fardello Mentale: fonte verificata richiesta.');
 const candidates=inv?spellClassCandidates(a,m,3,options).filter(c=>c.id==='warlock'):slowCasterOptions(a,card,options);
 const selected=inv?candidates[0]:options.slowCaster?candidates.find(c=>c.id===options.slowCaster):candidates.length===1?candidates[0]:null,dc=selected?.dc;
 if(!Number.isInteger(dc))throw Error(inv?'Fardello Mentale: CD verificata richiesta.':'Lentezza: scegli la classe effettiva del lancio, con CD verificata.');
 let slot;
 if(inv)slot=invocationPactSlot(a,3,options.sourceRefs);
 else if(options.specialCast===true&&options.slot==='free')slot={level:3};
 else if(!options.ritual&&!options.arcanum){const available=gameSlots(a).filter(r=>Number(r.level)>=3&&r.used<r.total).sort((a,b)=>Number(a.level)-Number(b.level)||a.index-b.index);slot=options.slot==null||options.slot==='auto'||options.slot===''?available[0]:available.find(r=>r.index===Number(options.slot));}
 if(!slot)throw Error(inv?'Fardello Mentale: nessuno slot di Magia del Patto disponibile.':'Lentezza: nessuno slot compatibile disponibile.');
 const p=options.slowStart,range=options.metamagic==='distant'?72:36;
 if(!p||!text(p.center)||!numeric(p.centerDistance,0,range)||p.clearPath!==true||!Array.isArray(p.targets)||p.targets.length<1||p.targets.length>6)throw Error('Lentezza: scegli un cubo di 12 m in gittata con percorso libero e fino a sei creature al suo interno.');
 const initial=p.targets.map(r=>{if(!r||!text(r.name)||typeof r.self!=='boolean'||r.inside!==true||r.self&&(r.name!=='Te stesso'||Number(p.centerDistance)>10.4)||!r.self&&norm(r.name)==='te stesso')throw Error('Indica creatura effettivamente dentro il cubo scelto.');return {name:r.name.trim(),self:r.self,initial:save(r,dc)};});if(new Set(initial.map(r=>norm(r.name))).size!==initial.length)throw Error('Creature distinte richieste.');return {version:1,dc,slotLevel:Number(slot.level),...(inv?{}:{caster:selected.id}),range,center:p.center.trim(),centerDistance:Number(p.centerDistance),initial,targets:initial.filter(r=>!r.initial.success).map(r=>({...r,turn:0,last:null}))};
}
export function validSlowEffect(r){const p=r?.slow;if(r?.kind!=='spell'||!names.has(norm(r.name))||r.concentration!==true||r.mode!=='rounds'||!Number.isInteger(r.remaining_rounds)||r.remaining_rounds<1||r.remaining_rounds>20||p?.version!==1||!integer(p.slotLevel,3,9)||p.caster!==undefined&&!text(p.caster)||!integer(p.dc,1,40)||![36,72].includes(p.range)||!text(p.center)||!numeric(p.centerDistance,0,p.range)||!Array.isArray(p.initial)||!p.initial.length||p.initial.length>6||!Array.isArray(p.targets)||!p.targets.length||p.targets.length>p.initial.length)return false;const valid=t=>t&&text(t.name)&&typeof t.self==='boolean'&&(!t.self||t.name==='Te stesso')&&(t.self||norm(t.name)!=='te stesso')&&validSave(t.initial,p.dc);return p.initial.every(valid)&&new Set(p.initial.map(t=>norm(t.name))).size===p.initial.length&&new Set(p.targets.map(t=>norm(t.name))).size===p.targets.length&&p.targets.every(t=>valid(t)&&!t.initial.success&&p.initial.some(z=>norm(z.name)===norm(t.name)&&!z.initial.success)&&integer(t.turn,0,999999)&&(t.turn===0?t.last===null:t.last&&validSave(t.last,p.dc)&&!t.last.success&&t.last.turn===t.turn));}
export function slowEffect(a){return Array.isArray(a?.effetti_attivi)?a.effetti_attivi.find(validSlowEffect)??null:null;}
export function selfSlowed(a){return Boolean(slowEffect(a)?.slow.targets.some(t=>t.self));}
export function slowedTarget(a,name){return Boolean(text(name)&&slowEffect(a)?.slow.targets.some(t=>norm(t.name)===norm(name)));}
export function slowSelfPendingEnd(a){const row=slowEffect(a),t=row?.slow.targets.find(t=>t.self);return Boolean(t&&t.turn!==turnState(a).round);}
export function slowActionBlock(a,kind){const pending=slowPendingCast(a),t=turnState(a);if(pending&&t.round>pending.round&&(kind==='action'||kind==='bonus'))return 'Lancio rallentato in attesa: completa o abbandona prima di agire.';if(!selfSlowed(a))return '';if(kind==='reaction')return 'Lentezza: niente reazioni.';if(kind==='action'&&(t.action||t.bonus)||kind==='bonus'&&(t.action||t.bonus))return 'Lentezza: una sola azione o azione bonus per turno.';return '';}
export function slowSelfAttackAvailable(a){if(!selfSlowed(a))return true;const t=turnState(a);return !(t.attacks??[]).some(r=>!r.foregone);}
export function slowEndSave(a,id,input={}){const rows=a.effetti_attivi??[],row=rows.find(r=>r.id===id);if(!validSlowEffect(row))throw Error('Lentezza non attiva.');const p=row.slow,t=p.targets.find(t=>norm(t.name)===norm(input.target));if(!t||input.turnEnd!==true||!integer(input.turn,1,999999)||Number(input.turn)<=t.turn||t.self&&Number(input.turn)!==turnState(a).round||!t.self&&Number(input.turn)!==t.turn+1)throw Error('Registra il TS una sola volta alla fine del turno effettivo della creatura.');const result={...save(input,p.dc),turn:Number(input.turn)},targets=p.targets.flatMap(x=>x===t?result.success?[]:[{...t,turn:result.turn,last:result}]:[x]);return {effetti_attivi:rows.flatMap(r=>r===row?targets.length?[{...row,slow:{...p,targets}}]:[]:[r]),...(!targets.length?{prove_concentrazione:[]}:{})};}
export function slowExternalPending(a){const s=a?.lentezza_esterni_gioco;if(s==null)return [];if(s.version!==1||!Array.isArray(s.rows)||s.rows.length>50||new Set(s.rows.map(x=>norm(x.name))).size!==s.rows.length||s.rows.some(x=>!x||!text(x.name)||!text(x.spell)||!text(x.source)||!integer(x.turn,1,999999)))throw Error('Registro lanci esterni rallentati non riconosciuto.');return s.rows;}
export function slowExternalTurn(a,id,input={}){const row=slowEffect(a),t=row?.slow.targets.find(t=>norm(t.name)===norm(input.target));if(!row||row.id!==id||!t||t.self||input.confirmTurn!==true||!integer(input.attacks,0,1)||typeof input.action!=='boolean'||typeof input.bonus!=='boolean'||input.action&&input.bonus||input.reaction!==false||!numeric(input.baseSpeed,0,1000)||!numeric(input.moved,0,1000)||Number(input.moved)>Number(input.baseSpeed)/2*(input.dash===true?2:1)||input.dash===true&&!input.action&&!input.bonus)throw Error('Lentezza: metà velocità, al massimo un attacco, azione oppure bonus, nessuna reazione.');
 const spell=input.spell===true,pending=slowExternalPending(a),previous=pending.find(x=>norm(x.name)===norm(t.name)),round=t.turn+1;
 if(previous&&previous.turn>=round)throw Error('Il lancio ritardato non si completa nello stesso turno.');
 if(previous&&typeof input.completeDelayed!=='boolean'||previous&&input.completeDelayed&&(!input.action||spell))throw Error('Indica se il lancio ritardato è completato con l’azione oppure è perso.');
 if(spell&&(!input.action||!integer(input.d20,1,20)||!text(input.spellName)))throw Error('Lancio da un’azione: registra nome dell’incantesimo e d20 del ritardo.');const delayed=spell&&Number(input.d20)>=11;if(delayed&&Number(input.attacks)>0)throw Error('L’incantesimo ritardato non produce attacchi in questo turno.');
 const next=pending.filter(x=>x!==previous);if(delayed)next.push({name:t.name,spell:input.spellName.trim(),source:id,turn:round});
 return {lentezza_esterni_gioco:{version:1,rows:next},turno_gioco:{...turnState(a),lastSlowExternal:{target:t.name,attacks:Number(input.attacks),action:input.action,bonus:input.bonus,moved:Number(input.moved),baseSpeed:Number(input.baseSpeed),spell,delayed,...(previous?{previousSpell:previous.spell,previousResult:input.completeDelayed?'completed':'wasted'}:{})}}};
}
export function finishSlowExternal(a,{target,completed,confirmTurn}={}){const rows=slowExternalPending(a),p=rows.find(x=>norm(x.name)===norm(target));if(!p||slowedTarget(a,target)||typeof completed!=='boolean'||confirmTurn!==true)throw Error('Registra il lancio ritardato esterno alla successiva azione effettiva, dopo il termine di Lentezza.');return {lentezza_esterni_gioco:{version:1,rows:rows.filter(x=>x!==p)},turno_gioco:{...turnState(a),lastSlowExternal:{target:p.name,previousSpell:p.spell,previousResult:completed?'completed':'wasted'}}};}

// A delayed action spell reserves its actual source once. It is not applied
// until the next turn; the stored reservation is not refunded if abandoned.
export function slowPendingCast(a){const p=a?.lentezza_lancio_gioco;if(p==null)return null;if(p.version!==1||!text(p.name)||typeof p.cardId!=='string'||!p.cardId||p.cardId.length>200||!integer(p.round,1,999999)||!integer(p.level,0,9)||!['slot','cantrip','invocation','arcanum','free','scroll'].includes(p.source)||p.slotIndex!==null&&!integer(p.slotIndex,0,99)||p.slotIndex===null&&p.slotLevel!==null||p.slotIndex!==null&&!integer(p.slotLevel,1,9)||p.source==='slot'&&p.slotIndex===null||p.source==='cantrip'&&(p.level!==0||p.slotIndex!==null)||p.source==='invocation'&&(typeof p.invocationKey!=='string'||typeof p.once!=='boolean')||p.source!=='invocation'&&(p.invocationKey!==null||p.once!==false)||!Array.isArray(p.resources)||p.resources.length>8||p.resources.some(x=>!x||!text(x.id)||!integer(x.cost,1,100))||typeof p.meta!=='object'||!p.meta||typeof p.meta.metamagic!=='string'||p.meta.slowCaster!==undefined&&!text(p.meta.slowCaster)||p.meta.baneCaster!==undefined&&!text(p.meta.baneCaster)||p.meta.curseCaster!==undefined&&!text(p.meta.curseCaster)||p.meta.confusionCaster!==undefined&&!text(p.meta.confusionCaster)||p.meta.compulsionCaster!==undefined&&!text(p.meta.compulsionCaster)||p.meta.polymorphCaster!==undefined&&!text(p.meta.polymorphCaster)||typeof p.meta.empowered!=='boolean'||typeof p.meta.seeking!=='boolean'||!integer(p.meta.lunarBoonUses,0,10)||['free','scroll'].includes(p.source)&&!text(p.freeFeature)||p.source==='scroll'&&(!p.scroll||typeof p.scroll!=='object'))throw Error('Registro lancio rallentato non riconosciuto.');return p;}
export function slowDelayRollRequired(a,time,options={}){return selfSlowed(a)&&time?.kind==='action'&&options.slowCompletionVerified!==true;}
export function slowDelayRoll(a,time,options={}){if(!slowDelayRollRequired(a,time,options))return null;if(!integer(options.slowCastDie,1,20))throw Error('Lentezza: registra il d20 del lancio da un’azione.');return Number(options.slowCastDie);}
export function abandonSlowCast(a){const p=slowPendingCast(a);if(!p)throw Error('Nessun lancio rallentato in attesa.');return {lentezza_lancio_gioco:null};}

export function reserveSlowCast(a,card,level,options,slot,invPlan,metaPatch={},grant=null){
 if(slowPendingCast(a)||options.bladesingerCantrip||invPlan?.invocation.perTarget||invPlan?.invocation.namedScribe)throw Error('Lentezza: il lancio ritardato deve avere una fonte verificata e distinta.');
 const source=invPlan?'invocation':options.arcanum?'arcanum':options.specialCast&&options.slot==='free'?(grant?.scribeScroll?'scroll':'free'):level===0?'cantrip':'slot',reserved=invPlan?.slot??(source==='slot'?slot:null);
 if(source==='slot'&&!reserved)throw Error('Slot non disponibile per il lancio rallentato.');
 const patch=consumeTurnAction(a,'action',{spell:true,cantrip:level===0,spendsSlot:Boolean(reserved),ruleset:'2014'});if(reserved)Object.assign(patch,changeSlot(a,reserved.index,1));
 const once=Boolean(invPlan?.invocation.once);if(once){const st=invocationState(a);Object.assign(patch,{suppliche_gioco:{...st,used:[...st.used,invPlan.invocation.key]}});}
 if(Object.keys(metaPatch).some(k=>k!=='risorse_gioco'))throw Error('Lentezza: Metamagia ritardata con questa risorsa speciale non verificabile.');
 Object.assign(patch,metaPatch);let scroll=null;
 if(source==='arcanum')Object.assign(patch,castArcanum({...a,...patch},card,level,options.sourceRefs));
 if(source==='free'){if(!grant||grant.wizard||!grant.feature)throw Error('Lentezza: fonte gratuita speciale non verificabile per il ritardo.');const pool=featurePool({...a,...patch},grant.feature);if(!pool)throw Error('Risorsa gratuita non verificabile.');if(pool.total!==Infinity)Object.assign(patch,adjustClassPool({...a,...patch},grant.feature,grant.cost??1));}
 if(source==='scroll'){scroll=scribesState(a).scroll;Object.assign(patch,spendScribesScroll({...a,...patch},card,options));}
 const resources=[];for(const feature of classFeatures(a,options.sourceRefs)){let before,after;try{before=featurePool(a,feature);after=featurePool({...a,...patch},feature);}catch{continue;}if(before&&after&&Number.isFinite(before.total)&&after.used>before.used&&!resources.some(x=>x.id===feature.id))resources.push({id:feature.id,cost:after.used-before.used});}
 return {...patch,lentezza_lancio_gioco:{version:1,name:card.name,cardId:card.id,round:turnState(a).round,level,source,slotIndex:reserved?.index??null,slotLevel:reserved?Number(reserved.level):null,invocationKey:invPlan?.invocation.key??null,once,resources,freeFeature:options.freeFeature??null,scroll,meta:{metamagic:options.metamagic??'',...(options.slowCaster?{slowCaster:options.slowCaster}:{}),...(options.baneCaster?{baneCaster:options.baneCaster}:{}),...(options.curseCaster?{curseCaster:options.curseCaster}:{}),...(options.confusionCaster?{confusionCaster:options.confusionCaster}:{}),...(options.compulsionCaster?{compulsionCaster:options.compulsionCaster}:{}),...(options.polymorphCaster?{polymorphCaster:options.polymorphCaster}:{}),empowered:options.empowered===true,seeking:options.seeking===true,lunarBoonUses:Number(options.lunarBoonUses??0)}}};
}
export function restoreSlowCast(a,card,options={}){
 const p=slowPendingCast(a);if(!p||card?.id!==p.cardId||norm(card?.name)!==norm(p.name)||turnState(a).round!==p.round+1||turnState(a).action||turnState(a).bonus)throw Error('Completa lo stesso incantesimo rallentato con l’azione del turno successivo.');const virtual={...a,lentezza_lancio_gioco:null};
 if(p.slotIndex!==null){const slot=gameSlots(a).find(s=>s.index===p.slotIndex&&Number(s.level)===p.slotLevel);if(!slot||slot.used<1)throw Error('Lo slot riservato del lancio ritardato non è più riconoscibile.');Object.assign(virtual,changeSlot(a,p.slotIndex,-1));}
 if(p.once){const st=invocationState(a);if(!st.used.includes(p.invocationKey))throw Error('Utilizzo della supplica riservato non riconoscibile.');virtual.suppliche_gioco={...st,used:st.used.filter(k=>k!==p.invocationKey)};}
 if(p.source==='invocation'&&invocationSpell(virtual,card,options.sourceRefs)?.key!==p.invocationKey)throw Error('Supplica del lancio ritardato non più riconoscibile.');
 for(const row of p.resources){const f=classFeatures(virtual,options.sourceRefs).find(f=>f.id===row.id);if(!f||featurePool(virtual,f).used<row.cost)throw Error('Risorsa riservata non riconoscibile.');Object.assign(virtual,adjustClassPool(virtual,f,-row.cost));}
 if(p.source==='scroll'){const s=scribesState(virtual);if(s.scroll!==null)throw Error('Pergamena riservata non più riconoscibile.');virtual.scribi_gioco={...s,scroll:p.scroll};}
 return {virtual,options:{...options,slowComplete:false,slowCompletionVerified:true,slowCastDie:undefined,invocation:p.source==='invocation',slot:['free','scroll'].includes(p.source)?'free':p.slotIndex??'auto',specialCast:['free','scroll'].includes(p.source),freeFeature:p.freeFeature??undefined,arcanum:p.source==='arcanum',...p.meta}};
}


export function slowExternalTargets(a){return slowEffect(a)?.slow.targets.filter(t=>!t.self).map(t=>t.name)??[];}
export function recordSlowTargetRoll(a,id,input={}){const row=slowEffect(a),t=row?.slow.targets.find(t=>norm(t.name)===norm(input.target));if(!row||row.id!==id||!t||input.confirmRoll!==true||!['incoming','dex-save'].includes(input.kind)||!integer(input.before,-20,100)||!integer(input.dc,0,100))throw Error('Indica un tiro effettivo contro la CA o TS Destrezza della creatura rallentata.');const before=Number(input.before),dc=Number(input.dc),total=input.kind==='dex-save'?before-2:before,effectiveDC=input.kind==='incoming'?dc-2:dc,natural=input.kind==='incoming'?Number(input.natural):null;if(input.kind==='incoming'&&!integer(input.natural,1,20))throw Error('d20 reale dell’attacco richiesto.');return {turno_gioco:{...turnState(a),lastSlowRoll:{target:t.name,kind:input.kind,before,dc,total,effectiveDC,success:natural===null?total>=effectiveDC:natural===20||natural!==1&&total>=effectiveDC}}};}
