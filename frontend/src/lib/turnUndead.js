import {gameClassContexts,classFeatures,featurePool,applyClassFeature,classIncapacitated} from './classFeatures';
import {actionBlock,turnState} from './turnActions';
import {normalizeRuleName as norm} from './transformationState';
// 2014 Basic Rules, Cleric: Channel Divinity (Turn Undead) and Destroy Undead.
// Official source: https://www.dndbeyond.com/sources/dnd/basic-rules-2014/classes
// The opponent's type, perception, saving throw and damage received are table
// facts. This player sheet never rolls for an external creature or invents HP.
const name=v=>typeof v==='string'&&v.trim().length>0&&v.trim().length<=100;
const number=v=>['string','number'].includes(typeof v)&&String(v).trim()!==''&&Number.isFinite(Number(v));
const integer=(v,min,max)=>number(v)&&Number.isInteger(Number(v))&&Number(v)>=min&&Number(v)<=max?Number(v):null;
export function destroyUndeadCR(level){return level>=17?4:level>=14?3:level>=11?2:level>=8?1:level>=5?0.5:null;}
export function undeadChallenge(value){const raw=String(value??'').trim();const fractions={'1/8':0.125,'1/4':0.25,'1/2':0.5};const n=fractions[raw]??(number(value)?Number(value):NaN);return Number.isInteger(n)&&n>=0&&n<=30||[0.125,0.25,0.5].includes(n)?n:null;}
export function turnUndeadState(a){
 const s=a.scacciare_non_morti_gioco;if(s==null)return {version:1,turned:[],last:null};
 if(s.version!==1||!Array.isArray(s.turned)||s.turned.length>50||s.turned.some(r=>!name(r.name)||!Number.isInteger(r.remaining)||r.remaining<1||r.remaining>10)||new Set(s.turned.map(r=>norm(r.name))).size!==s.turned.length||s.last!==null&&(!s.last||!Number.isInteger(s.last.dc)||s.last.dc<1||s.last.dc>30||!Array.isArray(s.last.results)||s.last.results.length>50||s.last.results.some(r=>!r||!name(r.name)||!["immune","saved","destroyed","turned"].includes(r.outcome)||!Number.isFinite(r.distance)||r.distance<0||r.distance>9||r.outcome!=="immune"&&(integer(r.save,-20,99)===null||r.dc!==s.last.dc))))throw Error('Registro Scacciare Non Morti non riconosciuto.');return s;
}
export function turnUndeadInfo(a,refs=[]){
 const c=gameClassContexts(a,refs).find(c=>c.id==='cleric'&&c.edition==='2014'&&c.level>=2);if(!c)return null;
 const wis=integer(a.sag,1,30),level=integer(a.livello,1,20),f=classFeatures(a,refs).find(f=>f.id==='channel'),pool=f?featurePool(a,f):null;
 return {classLevel:c.level,dc:wis===null||level===null?null:8+2+Math.floor((level-1)/4)+Math.floor((wis-10)/2),destroy:destroyUndeadCR(c.level),available:pool?.available??0,total:pool?.total??0,block:classIncapacitated(a)?'Personaggio incapacitato.':!pool||pool.available<1?'Incanalare Divinità esaurito.':actionBlock(a,'action')};
}
export function turnUndead(a,targets,refs=[]){
 const p=turnUndeadInfo(a,refs);if(!p||p.dc===null||p.block)throw Error(p?.block||'Scacciare Non Morti richiede almeno 2 livelli da Chierico e Saggezza valida.');
 if(!Array.isArray(targets)||targets.length>50)throw Error('Indica i non morti effettivamente entro 9 m.');
 const seen=new Set(),results=targets.map(r=>{
  if(!r||!name(r.name)||seen.has(norm(r.name))||!number(r.distance)||Number(r.distance)<0||Number(r.distance)>9||r.undead!==true||r.perceives!==true)throw Error('Bersagli distinti: non morti entro 9 m che possono vederti o sentirti.');
  seen.add(norm(r.name));const target=r.name.trim(),distance=Number(r.distance);if(r.immune===true)return {name:target,distance,outcome:'immune'};
  const save=integer(r.saveTotal,-20,99);if(save===null)throw Error('Registra il totale reale del TS Saggezza.');
  const fail=save<p.dc,lr=r.legendaryResistance===true;if(lr&&!fail)throw Error('La resistenza leggendaria si usa solo dopo un TS fallito.');
  const cr=undeadChallenge(r.cr);if(fail&&!lr&&p.destroy!==null&&cr===null)throw Error('Indica il GS reale del non morto per verificare Distruggere Non Morti.');
  return {name:target,distance,save,dc:p.dc,...(cr===null?{}:{cr}),...(lr?{legendaryResistance:true}:{}),outcome:!fail||lr?'saved':p.destroy!==null&&cr<=p.destroy?'destroyed':'turned'};
 });
 const state=turnUndeadState(a),by=new Map(state.turned.map(t=>[norm(t.name),t]));for(const r of results){if(r.outcome==='destroyed')by.delete(norm(r.name));if(r.outcome==='turned')by.set(norm(r.name),{name:r.name,remaining:10});}
 if(by.size>50)throw Error('Troppi bersagli nel registro.');
 return {...applyClassFeature(a,'channel',{choice:'Scacciare Non Morti'},refs),scacciare_non_morti_gioco:{...state,turned:[...by.values()],last:{round:turnState(a).round,dc:p.dc,destroyThreshold:p.destroy,results}}};
}
export function turnUndeadDamage(a,{target,amount}={}){const s=turnUndeadState(a),r=s.turned.find(x=>norm(x.name)===norm(target));if(!r||integer(amount,1,9999)===null)throw Error('Indica il danno effettivamente subito dal non morto scacciato.');return {scacciare_non_morti_gioco:{...s,turned:s.turned.filter(x=>x!==r),lastEnd:{name:r.name,damage:Number(amount),round:turnState(a).round}}};}
export function elapseTurnUndead(a,rounds){if(a.scacciare_non_morti_gioco==null)return {};if(!Number.isInteger(rounds)||rounds<0)throw Error('Tempo non valido.');const s=turnUndeadState(a);return {scacciare_non_morti_gioco:{...s,turned:s.turned.filter(r=>r.remaining>rounds).map(r=>({...r,remaining:r.remaining-rounds}))}};}
