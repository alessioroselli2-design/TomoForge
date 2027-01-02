import {normalizeRuleName as norm} from './transformationState';
import {verifiedSpellMechanics,reviewedSpellCandidates} from './verifiedSpellMechanics';
import {gameRuleset} from './turnActions';
// Owner Italian PHB 2014 pp.259–260. A target selection is a table fact,
// never a manual confirmation of the already verified bonuses.
const names=v=>norm(v).replace(/[^a-z0-9]+/g,' ').trim();
const kindOf=n=>['passo veloce','longstrider'].includes(names(n))?'longstrider':['passare senza tracce','pass without trace'].includes(names(n))?'trace':['respirare sott acqua','respirare sottacqua','water breathing'].includes(names(n))?'water':null;
const label=k=>k==='longstrider'?'Passo Veloce':k==='trace'?'Passare Senza Tracce':'Respirare Sott’Acqua';
const validName=v=>typeof v==='string'&&v.trim().length>0&&v.trim().length<=100;
const numeric=v=>['string','number'].includes(typeof v)&&String(v).trim()!==''&&Number.isFinite(Number(v));
export function travelSpellProfile(card,catalog){
 const kind=kindOf(card?.name);if(!kind||catalog?.edition!=='2014'||!reviewedSpellCandidates(card,catalog).length)return null;
 const c=verifiedSpellMechanics(card,catalog),a=c.attributes||{},level=kind==='longstrider'?1:kind==='trace'?2:3,range=names(a.gittata),duration=names(a.durata);
 if(Number(a.livello)!==level||!(kind==='water'?['24 ore','24 hours','1 giorno','1 day'].includes(duration):duration.includes('1 ora'))||!['1 azione','azione'].includes(names(a.tempo_lancio)))return null;
 if(kind==='water'&&(!['9 m','9 metri','30 ft','30 piedi'].includes(range)||a.concentrazione===true||names(String(a.concentrazione))==='si'))return null;
 if(kind==='longstrider'&&(!['contatto','touch'].includes(range)||duration.includes('concentrazione')||a.concentrazione===true||names(String(a.concentrazione))==='si'))return null;
 if(kind==='trace'&&(!['incantatore','personale','self'].some(x=>range.startsWith(x))||!duration.includes('concentrazione')&&a.concentrazione!==true&&names(String(a.concentrazione))!=='si'))return null;
 return {kind,level,label:label(kind),bonus:kind==='longstrider'?3:kind==='trace'?10:0};
}
function cap(k,slot,twin){return k==='trace'?30:k==='water'?10:slot+(twin?1:0);}
function validTargets(rows,k,slot,twin,distant=false){
 if(!Array.isArray(rows)||rows.length<1||rows.length>cap(k,slot,twin)||twin&&rows.length!==2)return false;
 if(rows.some(r=>!r||typeof r.self!=='boolean'||!validName(r.name)||r.self&&(r.name!=='Te stesso'||r.distance!==0)||!r.self&&(r.name==='Te stesso'||k==='trace'&&(!Number.isFinite(r.distance)||r.distance<0||r.distance>9)||k==='longstrider'&&(!Number.isFinite(r.distance)||r.distance<0||r.distance>(distant?9:0))||k==='water'&&(!Number.isFinite(r.distance)||r.distance<0||r.distance>(distant?18:9)||r.willing!==true||r.visible!==true))))return false;
 return new Set(rows.map(r=>r.self?'self':names(r.name))).size===rows.length;
}
export function travelSpellCast(a,card,slotLevel,options={}){
 const p=travelSpellProfile(card,options.catalog),input=options.travelTargets;
 if(!p||gameRuleset(a,options.sourceRefs)!=='2014'){if(input!=null)throw Error('Effetto di viaggio non verificato per questo incantesimo.');return null;}
 const twin=options.metamagic==='twinned',distant=['longstrider','water'].includes(p.kind)&&options.metamagic==='distant';if(!Number.isInteger(slotLevel)||slotLevel<p.level||slotLevel>9||twin&&(p.kind!=='longstrider'||slotLevel!==1))throw Error('Livello o Gemellato non compatibile con questo effetto.');
 if(!Array.isArray(input))throw Error('Scegli le creature effettivamente coinvolte nell’incantesimo.');
 const targets=input.map(r=>{if(!r||typeof r.self!=='boolean')throw Error('Bersaglio non valido.');if(r.self)return {self:true,name:'Te stesso',distance:0};if(!validName(r.name)||p.kind==='longstrider'&&!distant&&r.touched!==true||(p.kind==='trace'||p.kind==='water'||distant)&&!numeric(r.distance)||p.kind==='water'&&(r.willing!==true||r.visible!==true))throw Error(p.kind==='longstrider'&&!distant?'Indica la creatura effettivamente toccata.':p.kind==='water'?'Indica una creatura consenziente, visibile e a gittata.':'Indica nome e distanza della creatura entro 9 m.');return {self:false,name:r.name.trim(),distance:p.kind==='longstrider'&&!distant?0:Number(r.distance),...(p.kind==='water'?{willing:true,visible:true}:{})};});
 if(!validTargets(targets,p.kind,slotLevel,twin,distant))throw Error(p.kind==='longstrider'?'Passo Veloce: una creatura per livello effettivo dello slot; due distinte se Gemellato.':p.kind==='water'?'Respirare Sott’Acqua: fino a dieci creature consenzienti e visibili entro la gittata.':'Passare Senza Tracce: scegli creature distinte entro 9 m.');
 return {version:1,kind:p.kind,slotLevel,twin,distant,targets};
}
export function validTravelSpellEffect(row){
 const r=row?.travel_spell,k=kindOf(row?.name);return row?.kind==='spell'&&r?.version===1&&r.kind===k&&['longstrider','trace','water'].includes(k)&&row.mode==='rounds'&&row.concentration===(k==='trace')&&Number.isInteger(row.remaining_rounds)&&row.remaining_rounds>0&&row.remaining_rounds<=(k==='water'?14400:1200)&&Number.isInteger(r.slotLevel)&&r.slotLevel>=(k==='water'?3:k==='trace'?2:1)&&r.slotLevel<=9&&typeof r.twin==='boolean'&&typeof r.distant==='boolean'&&(!r.distant||['longstrider','water'].includes(k)&&!r.twin)&&(!r.twin||k==='longstrider'&&r.slotLevel===1)&&validTargets(r.targets,k,r.slotLevel,r.twin,r.distant);
}
export function travelSelfBonuses(a,refs=[]){
 if(gameRuleset(a,refs)!=='2014'||!Array.isArray(a.effetti_attivi))return {speed:0,stealth:0,magicalTrackingOnly:false};
 const self=k=>a.effetti_attivi.some(row=>validTravelSpellEffect(row)&&row.travel_spell.kind===k&&row.travel_spell.targets.some(r=>r.self));
 const trace=self('trace');return {speed:self('longstrider')?3:0,stealth:trace?10:0,magicalTrackingOnly:trace};
}
export function waterBreathingActive(a,refs=[]){return gameRuleset(a,refs)==='2014'&&Array.isArray(a.effetti_attivi)&&a.effetti_attivi.some(row=>validTravelSpellEffect(row)&&row.travel_spell.kind==='water'&&row.travel_spell.targets.some(r=>r.self));}
export function travelEffectNote(r){return label(r.kind)+': '+r.targets.map(t=>t.name).join(', ')+(r.kind==='longstrider'?' · +3 m':r.kind==='water'?' · respirano sott’acqua per 24 ore':' · +10 Furtività; tracce solo con mezzi magici, entro 9 m');}
