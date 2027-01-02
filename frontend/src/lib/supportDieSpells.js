import {normalizeRuleName as norm} from './transformationState';
import {reviewedSpellCandidates,verifiedSpellMechanics} from './verifiedSpellMechanics';
import {gameRuleset} from './turnActions';
// Owner PHB 2014 pp.240 and 270: a real d4 on a chosen check/save; use ends the spell.
const names=v=>norm(v).replace(/[^a-z0-9]+/g,' ').trim();
const kindOf=n=>['guida','guidance'].includes(names(n))?'guidance':['resistenza','resistance'].includes(names(n))?'resistance':null;
const label=k=>k==='guidance'?'Guida':'Resistenza';
const name=v=>typeof v==='string'&&v.trim().length>0&&v.trim().length<=100;
const num=v=>['number','string'].includes(typeof v)&&String(v).trim()!==''&&Number.isFinite(Number(v));
export function supportDieProfile(card,catalog){
 const kind=kindOf(card?.name);if(!kind||catalog?.edition!=='2014'||!reviewedSpellCandidates(card,catalog).length)return null;
 const a=verifiedSpellMechanics(card,catalog).attributes||{},duration=names(a.durata);
 if(!['0','trucchetto'].includes(names(String(a.livello)))||!['contatto','tocco','touch'].includes(names(a.gittata))||!duration.includes('1 minuto')||!duration.includes('concentrazione')&&a.concentrazione!==true&&names(String(a.concentrazione))!=='si'||!['1 azione','azione'].includes(names(a.tempo_lancio)))return null;
 return {kind,label:label(kind),check:kind==='guidance'?'ability':'save'};
}
export function supportDieRange(mechanics,meta){
 const range=names(mechanics?.attributes?.gittata),m=range.match(/^(\d+) (?:m|metri)$/);
 const base=m?Number(m[1]):['contatto','tocco','touch'].includes(range)?0:null;
 return base===null?null:meta==='distant'?(base===0?9:base*2):base;
}
function validTargets(rows,count,range){return Array.isArray(rows)&&rows.length===count&&rows.every(r=>r&&typeof r.self==='boolean'&&name(r.name)&&Number.isFinite(r.distance)&&r.distance>=0&&r.distance<=range&&(!r.self||r.name==='Te stesso'&&r.distance===0)&&!(r.self===false&&r.name==='Te stesso'))&&new Set(rows.map(r=>r.self?'self':names(r.name))).size===count;}
export function supportDieCast(a,card,mechanics,options={}){
 const p=supportDieProfile(card,options.catalog),rows=options.supportTargets;
 if(!p||gameRuleset(a,options.sourceRefs)!=='2014'){if(rows!=null)throw Error('Trucchetto di supporto non verificato.');return null;}
 const range=supportDieRange(mechanics,options.metamagic),count=options.metamagic==='twinned'?2:1;
 if(range===null||![0,9,18,36].includes(range)||p.kind==='resistance'&&range>9||!Array.isArray(rows)||rows.length!==count)throw Error(count===2?'Scegli due creature distinte consenzienti.':'Scegli una creatura consenziente.');
 const targets=rows.map(r=>{if(!r||typeof r.self!=='boolean')throw Error('Bersaglio non valido.');if(r.self)return {self:true,name:'Te stesso',distance:0};if(!name(r.name)||r.willing!==true||range===0&&r.touched!==true||range>0&&!num(r.distance))throw Error('Indica la creatura consenziente effettivamente '+(range===0?'toccata.':'entro gittata.'));return {self:false,name:r.name.trim(),distance:range===0?0:Number(r.distance)};});
 if(!validTargets(targets,count,range))throw Error('Bersaglio non valido o fuori gittata.');
 return {version:1,kind:p.kind,range,twin:count===2,targets};
}
export function validSupportDieEffect(row){const r=row?.support_die,k=kindOf(row?.name);return row?.kind==='spell'&&r?.version===1&&r.kind===k&&['guidance','resistance'].includes(k)&&row.concentration===true&&row.mode==='rounds'&&Number.isInteger(row.remaining_rounds)&&row.remaining_rounds>0&&row.remaining_rounds<=20&&[0,9,18,36].includes(r.range)&&(k!=='resistance'||r.range<=9)&&typeof r.twin==='boolean'&&validTargets(r.targets,r.twin?2:1,r.range);}
export function supportDieAvailable(a,kind,refs=[]){if(gameRuleset(a,refs)!=='2014'||!Array.isArray(a.effetti_attivi))return null;const k=kind==='save'?'resistance':['ability','skill','tool','initiative'].includes(kind)?'guidance':null;if(!k)return null;
 const row=a.effetti_attivi.find(r=>validSupportDieEffect(r)&&r.support_die.kind===k&&r.support_die.targets.some(t=>t.self));return row?{id:row.id,label:label(k),kind:k}:null;}
export function supportDieUse(a,kind,die,refs=[]){
 if(die===null||die===undefined||String(die).trim()==='')return null;
 const p=supportDieAvailable(a,kind,refs),n=Number(die);if(!p||!/^\d+$/.test(String(die).trim())||!Number.isInteger(n)||n<1||n>4)throw Error('Indica il d4 reale di un trucchetto di supporto ancora attivo.');
 return {label:p.label,value:n,patch:{effetti_attivi:a.effetti_attivi.filter(r=>r.id!==p.id),...(Array.isArray(a.prove_concentrazione)?{prove_concentrazione:[]}:{})}};
}
export function supportDieEffectNote(r){return label(r.kind)+': '+r.targets.map(t=>t.name).join(', ')+' · un d4 '+(r.kind==='guidance'?'alla prova di caratteristica':'al tiro salvezza')+'; termina con l’utilizzo.';}
