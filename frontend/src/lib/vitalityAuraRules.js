import {normalizeRuleName as norm} from './transformationState';
import {reviewedSpellCandidates,verifiedSpellMechanics} from './verifiedSpellMechanics';
import {gameRuleset,actionBlock,consumeTurnAction,turnState} from './turnActions';
import {gameClassContexts,classIncapacitated} from './classFeatures';
import {changeVitals,gameNumber,gameVitals} from './characterPlay';
import {giftEverLiving} from './warlockInvocationFeatures';

// Owner PHB 2014 p.216: the caster's aura follows their actual position;
// each restoration is a later bonus action, not another spell cast or slot.
const sourceId='ref_f739b206f8d7127eca892132f5f8dd30';
const key=v=>norm(v).replace(/[^a-z0-9]+/g,' ').trim();
const name=v=>typeof v==='string'&&v.trim().length>0&&v.trim().length<=100;
const effectId=v=>typeof v==='string'&&v.trim().length>0&&v.length<=160;
const integer=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
const selfName=v=>['self','io','me stesso','me stessa','te stesso','te stessa'].includes(key(v));
export function vitalityAuraProfile(card,catalog){
 if(key(card?.name)!=='aura di vitalita'||catalog?.edition!=='2014')return null;
 const source=reviewedSpellCandidates(card,catalog).find(r=>r.reference_ids?.includes(sourceId)&&r.source?.edition==='2014'&&r.source.title==='Manuale del Giocatore'&&Number(r.source.page)===216);
 const m=verifiedSpellMechanics(card,catalog)?.attributes;
 if(!source||Number(m?.livello)!==3||key(m.tempo_lancio)!=='1 azione'||key(m.durata)!=='concentrazione fino a 1 minuto'||key(m.gittata)!=='incantatore raggio di 9 metri')return null;
 return {version:1,sourceId,range:9,dice:2,sides:6};
}
export function vitalityAuraCast(card,rules,slotLevel,options={}){
 const p=vitalityAuraProfile(card,options.catalog);if(!p)return null;
 if(!integer(slotLevel,3,9)||!rules?.concentration||rules.mode!=='rounds'||![10,20].includes(rules.rounds))throw Error('Aura di Vitalità: livello, durata o concentrazione non verificati.');
 return {...p,level:slotLevel};
}
export function validVitalityAura(row){
 const p=row?.vitality_aura;
 return row?.kind==='spell'&&key(row.name)==='aura di vitalita'&&row.concentration===true&&row.mode==='rounds'&&integer(row.remaining_rounds,1,20)&&p?.version===1&&p.sourceId===sourceId&&p.range===9&&p.dice===2&&p.sides===6&&integer(p.level,3,9)&&(row.cast_level??3)===p.level;
}
export function vitalityAuraInfo(a,id,refs=[]){
 if(gameRuleset(a,refs)!=='2014'||!Array.isArray(a.effetti_attivi))return null;
 const effect=a.effetti_attivi.find(r=>r.id===id&&validVitalityAura(r));if(!effect)return null;
 const life=gameClassContexts(a,refs).find(c=>c.id==='cleric'&&c.edition==='2014'&&c.sub==='dominio della vita');
 return {effect,level:effect.vitality_aura.level,range:9,bonus:life?2+effect.vitality_aura.level:0,maximized:Boolean(life?.level>=17),selfMaximized:giftEverLiving(a,refs),block:classIncapacitated(a)?'Personaggio incapacitato.':actionBlock(a,'bonus')};
}
export function vitalityHealPlan(a,id,input={},refs=[]){
 const p=vitalityAuraInfo(a,id,refs);if(!p)throw Error('Aura di Vitalità verificata non più attiva.');if(p.block)throw Error(p.block);
 const self=input.self===true,target=self?'Me stesso':String(input.name??'').trim(),distance=self?0:Number(input.distance),hp=gameVitals(a);
 if(typeof input.self!=='boolean'||!name(target)||!self&&(selfName(target)||String(input.distance??'').trim()===''||!Number.isFinite(distance)||distance<0||distance>p.range))throw Error('Indica la creatura effettiva entro 9 m dal personaggio.');
 if(self&&(hp.assumed||!Number.isInteger(hp.max)||!Number.isInteger(hp.current)||hp.max<1))throw Error('Completa i PF effettivi del personaggio.');
 const missing=self?Math.max(0,hp.max-hp.current):gameNumber(input.missingHP);if(missing===null||!integer(missing,0,9999))throw Error('Indica i PF mancanti effettivi della creatura.');
 const maxed=p.maximized||self&&p.selfMaximized,rolled=maxed?12:gameNumber(input.roll,12);if(!integer(rolled,2,12)||maxed&&String(input.roll??'').trim()!=='')throw Error(maxed?'I dadi massimizzati non vengono tirati.':'Indica il totale reale dei 2d6.');
 const amount=rolled+p.bonus,restored=Math.min(amount,missing);
 return {version:1,id,target,self,distance,level:p.level,rolled,maxed,bonus:p.bonus,amount,missingHP:missing,restored};
}
export function applyVitalityHeal(a,id,input={},refs=[]){
 const event=vitalityHealPlan(a,id,input,refs),use=consumeTurnAction(a,'bonus'),healing=event.self&&event.restored>0?changeVitals({...a,...use},'heal',event.amount,{sourceRefs:refs}):{};
 // Only the caster's own sheet is mutated. Other actual HP are table facts.
 // Blessed Healer triggers on casting the spell, not on this later action.
 return {...use,...healing,turno_gioco:{...turnState({...a,...use,...healing}),lastVitalityHealing:event}};
}
export function validVitalityEvent(p){
 return p?.version===1&&effectId(p.id)&&name(p.target)&&typeof p.self==='boolean'&&Number.isFinite(p.distance)&&p.distance>=0&&p.distance<=9&&(!p.self||p.target==='Me stesso'&&p.distance===0)&&(p.self||!selfName(p.target))&&integer(p.level,3,9)&&integer(p.rolled,2,12)&&typeof p.maxed==='boolean'&&(!p.maxed||p.rolled===12)&&[0,2+p.level].includes(p.bonus)&&p.amount===p.rolled+p.bonus&&integer(p.missingHP,0,9999)&&p.restored===Math.min(p.amount,p.missingHP);
}
