import {gameClassContexts,classIncapacitated} from './classFeatures';
import {gameRuleset,actionBlock,consumeTurnAction,turnState} from './turnActions';
import {reviewedSpellCandidates,verifiedSpellMechanics} from './verifiedSpellMechanics';
import {changeVitals,gameVitals} from './characterPlay';
import {normalizeRuleName as norm} from './transformationState';
// 2014 PHB/Basic Rules: at most ten berries, one action per berry, 24h.
// https://www.dndbeyond.com/sources/dnd/basic-rules-2014/spells
// 2019 Sage Advice Compendium p.15: Disciple of Life applies to each
// berry, including Druid/Cleric multiclass casts at spell level 1.
// https://media.wizards.com/2019/dnd/downloads/SA-Compendium.pdf#page=15
export const GOODBERRY_ROUNDS=14400;
const names=['bacche benefiche','goodberry'];
const named=v=>typeof v==='string'&&v.trim().length>0&&v.trim().length<=100;
const int=(v,min,max)=>String(v??'').trim()!==''&&Number.isInteger(Number(v))&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const validInt=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
export function goodberryPlan(a,card,slotLevel,options={}){
 const name=norm(card?.name??''),count=int(options.goodberryCount??10,1,10),level=int(slotLevel,1,9);
 if(!names.includes(name)||gameRuleset(a,options.sourceRefs)!=='2014'||!reviewedSpellCandidates(card,options.catalog).length){if(options.goodberryCount!==undefined)throw Error('Bacche Benefiche richiede il riferimento verificato del 2014.');return null;}
 const mechanics=verifiedSpellMechanics(card,options.catalog),v=mechanics?.attributes;
 if(Number(v?.livello)!==1||!['istantanea','instantaneous'].includes(norm(v?.durata??''))||!['1 azione','1 action'].includes(norm(v?.tempo_lancio??''))||['si','yes','true'].includes(norm(v?.concentrazione??''))){if(options.goodberryCount!==undefined)throw Error('Fonte Bacche Benefiche non coerente con le regole 2014.');return null;}
 if(!count||!level)throw Error('Bacche Benefiche: scegli da una a dieci bacche e un livello di lancio valido.');
 const life=gameClassContexts(a,options.sourceRefs).some(c=>c.id==='cleric'&&c.edition==='2014'&&c.level>=1&&['dominio della vita','life domain'].includes(c.sub));
 return {quantity:count,level,life,per:life?3+level:1,remaining:GOODBERRY_ROUNDS};
}
export function goodberryState(a){const s=a.bacche_benefiche_gioco;if(s==null)return {version:1,serial:0,batches:[],last:null};if(s.version!==1||!Number.isSafeInteger(s.serial)||s.serial<0||!Array.isArray(s.batches)||s.batches.length>50||new Set(s.batches.map(r=>r?.id)).size!==s.batches.length||s.batches.some(r=>!r||!Number.isInteger(r.id)||r.id<1||r.id>s.serial||!validInt(r.quantity,1,10)||!validInt(r.level,1,9)||typeof r.life!=='boolean'||r.per!==(r.life?3+r.level:1)||!validInt(r.remaining,1,GOODBERRY_ROUNDS)))throw Error('Registro Bacche Benefiche non riconosciuto.');const last=s.last;if(last!==null&&(!last||!['eat','transfer'].includes(last.kind)||!named(last.target)||!validInt(last.quantity,1,10)||!validInt(last.amount,0,12)||last.kind==='transfer'&&last.amount!==0||last.kind==='eat'&&(last.quantity!==1||last.amount<1)||typeof last.self!=='boolean'||last.restored!==undefined&&(!last.self||last.kind!=='eat'||!validInt(last.restored,0,last.amount))||last.kind==='transfer'&&(!validInt(last.per,1,12)||!validInt(last.remaining,1,GOODBERRY_ROUNDS))))throw Error('Ultima bacca non riconosciuta.');return s;}
export function createGoodberries(a,card,slotLevel,options={}){const p=goodberryPlan(a,card,slotLevel,options);if(!p)return {};const s=goodberryState(a);if(s.batches.length>=50||s.serial>=999999999)throw Error('Registro delle bacche pieno; registra il tempo effettivo o il consumo.');const id=s.serial+1;return {bacche_benefiche_gioco:{...s,serial:id,batches:[...s.batches,{id,...p}]}};}
export function ageGoodberries(a,rounds){if(a.bacche_benefiche_gioco==null)return {};if(!Number.isSafeInteger(rounds)||rounds<0)throw Error('Tempo delle bacche non valido.');const s=goodberryState(a);return {bacche_benefiche_gioco:{...s,batches:s.batches.filter(b=>b.remaining>rounds).map(b=>({...b,remaining:b.remaining-rounds}))}};}
function take(a,batchId,quantity){const s=goodberryState(a),id=int(batchId,1,999999999),batch=s.batches.find(r=>r.id===id);if(!batch||!int(quantity,1,batch.quantity))throw Error('Bacche non disponibili in questo lancio.');return {s,batch,batches:s.batches.flatMap(r=>r.id!==id?[r]:r.quantity>quantity?[{...r,quantity:r.quantity-quantity}]:[])};}
export function eatGoodberry(a,{batchId,self,target,ate}={},refs=[]){
 if(typeof self!=='boolean'||ate!==true||!self&&!named(target))throw Error('Registra chi ha realmente mangiato una bacca usando la propria azione.');
 const {s,batch,batches}=take(a,batchId,1);
 if(self&&(classIncapacitated(a)||gameVitals(a).current<=0||actionBlock(a,'action')))throw Error('Per mangiare una bacca serve la propria azione, mentre sei cosciente.');
 const result=self?{...consumeTurnAction(a,'action'),...changeVitals(a,'heal',batch.per)}:{},restored=self?Math.max(0,gameVitals({...a,...result}).current-gameVitals(a).current):null;
 return {...result,bacche_benefiche_gioco:{...s,batches,last:{kind:'eat',target:self?'Me stesso':target.trim(),quantity:1,amount:batch.per,self,...(self?{restored}: {})}}};
}
export function transferGoodberries(a,{batchId,target,quantity,transferred}={}){
 if(!named(target)||transferred!==true||classIncapacitated(a))throw Error('Registra una consegna effettiva, non un consumo o una guarigione.');
 const n=int(quantity,1,10),{s,batch,batches}=take(a,batchId,n);
 return {bacche_benefiche_gioco:{...s,batches,last:{kind:'transfer',target:target.trim(),quantity:n,amount:0,self:false,per:batch.per,remaining:batch.remaining}}};
}
