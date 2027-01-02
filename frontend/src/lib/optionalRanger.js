import {requireFreeConcentration} from "./concentrationGuard";
import {gameClassContexts,classFeatures,featurePool,adjustClassPool,classIncapacitated,classState} from './classFeatures';
import {activeEffects} from './characterLivingCards';
import {activePolymorph} from './shapechanger';
import {normalizeRuleName as norm} from './transformationState';
import {actionBlock,consumeTurnAction,turnState} from './turnActions';
import {reviewedSpellCandidates} from './verifiedSpellMechanics';

// Tasha, Italian pages 64–65 (physical 65–66). These alternatives are
// selected by the campaign, not inferred from total character level.
const mins={foe:1,primal:3,veil:10,focus:2};
const ids={foe:'tf:ranger-favored-foe',veil:'tf:ranger-nature-veil'};
const names={foe:'Avversario Prescelto',veil:'Velo della Natura'};
const integer=(v,min,max)=>['number','string'].includes(typeof v)&&String(v).trim()!==''&&Number.isInteger(Number(v))&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const validName=v=>typeof v==='string'&&v.trim().length>0&&v.trim().length<=100;
const key=v=>norm(v).replace(/[^a-z0-9]+/g,' ').trim();
const level=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==='ranger'&&c.edition==='2014')?.level??0;
export const primalSpells=[
 {at:3,level:1,name:'Parlare con gli Animali',id:'ranger-primal-animals'},
 {at:5,level:2,name:'Percezione delle Bestie',id:'ranger-primal-beasts'},
 {at:9,level:3,name:'Parlare con i Vegetali',id:'ranger-primal-plants'},
 {at:13,level:4,name:'Localizza Creatura',id:'ranger-primal-locate'},
 {at:17,level:5,name:'Comunione con la Natura',id:'ranger-primal-commune'}
];
export function rangerOptionsState(a){
 const s=a.ranger_opzioni_gioco;if(s==null)return {version:1,foe:false,primal:false,veil:false,focus:false};
 if(s.version!==1||Object.keys(mins).some(k=>k!=='focus'&&typeof s[k]!=='boolean'||k==='focus'&&s[k]!==undefined&&typeof s[k]!=='boolean'))throw Error('Registro opzioni Ranger non riconosciuto.');
 return {...s,focus:s.focus===true};
}
export function rangerOption(a,k,refs=[]){try{return Object.hasOwn(mins,k)&&level(a,refs)>=mins[k]&&rangerOptionsState(a)[k]===true;}catch{return false;}}
export function rangerOptionalInfo(a,refs=[]){const l=level(a,refs);return l?{level:l,state:rangerOptionsState(a),die:l>=14?8:l>=6?6:4,primal:primalSpells.filter(r=>r.at<=l)}:null;}
export function validOptionalRangerEffect(r){
 if(r?.kind!=='feature'||r.mode!=='rounds')return false;
 if(r.id===ids.foe)return r.name===names.foe&&r.concentration===true&&integer(r.remaining_rounds,1,10)!==null&&validName(r.rangerFoeTarget);
 if(r.id===ids.veil)return r.name===names.veil&&r.concentration===false&&r.remaining_rounds===1&&r.rangerNatureVeil===true;
 return false;
}
export function setRangerOption(a,k,enabled,refs=[]){
 if(!Object.hasOwn(mins,k)||level(a,refs)<mins[k]||typeof enabled!=='boolean')throw Error('Opzione Ranger non disponibile a questo livello di classe.');
 const s=rangerOptionsState(a),patch={ranger_opzioni_gioco:{...s,[k]:enabled}};
 if(!enabled&&ids[k]){const rows=activeEffects(a),effect=rows.find(r=>r.id===ids[k]);if(effect){patch.effetti_attivi=rows.filter(r=>r!==effect);if(effect.concentration)patch.prove_concentrazione=[];}}
 // Disabling an option retains spent resource rows; a toggle cannot restore uses.
 if(k==='veil'&&enabled&&a.ranger_mimetismo_gioco)patch.ranger_mimetismo_gioco={version:1,stage:"none"};
 if(k==='primal'&&enabled&&a.privilegi_classe_gioco?.active?.awareness){const old=classState(a),active={...old.active};delete active.awareness;patch.privilegi_classe_gioco={...old,active};}
 return patch;
}
export function rangerPrimalKnown(a,card,options={}){
 if(!rangerOption(a,'primal',options.sourceRefs))return false;
 const l=level(a,options.sourceRefs),raw=String(card?.attributes?.livello??card?.attributes?.level??'').trim(),n=integer(raw,1,9);
 const row=primalSpells.find(r=>r.at<=l&&r.level===n&&key(r.name)===key(card?.name));
 return Boolean(row&&reviewedSpellCandidates(card,options.catalog).length);
}
export function rangerPrimalGrant(a,card,options={}){
 if(!rangerPrimalKnown(a,card,options))return null;
 const row=primalSpells.find(r=>key(r.name)===key(card.name)),feature=classFeatures(a,options.sourceRefs).find(f=>f.id===row.id);
 return feature?{feature,...featurePool(a,feature),primal:true}:null;
}
export function favoredFoeActive(a,refs=[]){
 if(!rangerOption(a,'foe',refs))return null;
 return activeEffects(a).find(r=>r.id===ids.foe&&validOptionalRangerEffect(r))??null;
}
export function natureVeilActive(a,refs=[]){
 if(!rangerOption(a,'veil',refs)||activePolymorph(a))return false;
 return activeEffects(a).some(r=>r.id===ids.veil&&validOptionalRangerEffect(r));
}
export function natureVeil(a,refs=[]){
 const f=classFeatures(a,refs).find(r=>r.id==='ranger-nature-veil');
 if(!rangerOption(a,'veil',refs)||!f||!featurePool(a,f).available||classIncapacitated(a)||activePolymorph(a)||actionBlock(a,'bonus')||natureVeilActive(a,refs))throw Error('Velo della Natura: azione bonus e utilizzo disponibili.');
 const rows=activeEffects(a);
 if(rows.length>=50)throw Error('Massimo 50 effetti attivi.');
 const effect={id:ids.veil,kind:'feature',name:names.veil,concentration:false,mode:'rounds',remaining_rounds:1,note:'Tu e l’equipaggiamento siete invisibili fino all’inizio del prossimo turno. Gli attacchi non terminano il velo.',duration_label:'Fino all’inizio del prossimo turno',rangerNatureVeil:true};
 return {...consumeTurnAction(a,'bonus'),...adjustClassPool(a,f,1),effetti_attivi:[...rows,effect]};
}
export function restRangerOptions(a){
 if(!Array.isArray(a.effetti_attivi)||!a.effetti_attivi.some(r=>Object.values(ids).includes(r?.id)))return {};
 const rows=activeEffects(a),removed=rows.filter(r=>Object.values(ids).includes(r.id));if(!removed.length)return {};
 return {effetti_attivi:rows.filter(r=>!removed.includes(r)),...(removed.some(r=>r.concentration)?{prove_concentrazione:[]}:{})};
}
export function validFoeEvent(r){return Boolean(r&&validName(r.target)&&typeof r.marked==='boolean'&&typeof r.outside==='boolean'&&integer(r.dealt,0,9999)!==null&&[4,6,8].includes(r.die)&&[0,1,2].includes(r.dice)&&integer(r.extra,r.dice,r.dice*r.die)!==null&&(!r.outside||!r.dice)&&(!r.dice||r.dealt>0));}
// Runs only from an actual verified attack event. The name is required when
// tracking a marked target; the actual damage is a table fact (resistance and
// immunity can differ from raw dice). No additional action, no rerolling dice.
export function favoredFoeHit(a,{input,outcome,creature=true,outside=false,refs=[]}={}){
 const p=rangerOptionalInfo(a,refs),active=favoredFoeActive(a,refs),enabled=rangerOption(a,'foe',refs);
 if(!enabled){if(input?.mark||input?.rolls?.length)throw Error('Avversario Prescelto non disponibile.');return null;}
 if(outcome==='miss'||!creature){if(input?.mark||input?.rolls?.length)throw Error('Avversario Prescelto richiede un colpo reale a una creatura.');return null;}
 if(!['hit','critical'].includes(outcome))throw Error('Esito dell’attacco non valido.');
 if(!active&&!input?.mark){if(input?.rolls?.length)throw Error('Nessun bersaglio contrassegnato.');return null;}
 if(!validName(input?.target))throw Error('Identifica la creatura effettivamente colpita da Avversario Prescelto.');
 const target=input.target.trim(),mark=input.mark===true,matched=mark||key(active?.rangerFoeTarget)===key(target);
 if(!matched){if(input.rolls?.length)throw Error('Il bersaglio non è quello contrassegnato.');return null;}
 const dealt=integer(input.dealt,0,9999);if(dealt===null)throw Error('Registra i danni effettivi del colpo al bersaglio (anche zero).');
 const t=turnState(a),first=!outside&&dealt>0&&!t.favoredFoeSpent;
 const rolls=input.rolls??[];if(!Array.isArray(rolls))throw Error('Dadi Avversario Prescelto non riconosciuti.');
 const count=rolls.length?outcome==='critical'?2:1:0;
 if(!first&&rolls.length||rolls.length!==count||rolls.some(v=>integer(v,1,p.die)===null))throw Error('Avversario Prescelto: solo il primo colpo dannoso del tuo turno, dadi effettivi del livello Ranger.');
 let patch={};
 if(mark){
  requireFreeConcentration(a);
  const f=classFeatures(a,refs).find(r=>r.id==='ranger-favored-foe');
  if(!f||!featurePool(a,f).available||classState(a).active.rage||activePolymorph(a)||classIncapacitated(a))throw Error('Non puoi contrassegnare: concentrazione o utilizzi non disponibili.');
  const rows=activeEffects(a);if(rows.length>=50)throw Error('Massimo 50 effetti attivi.');
  const effect={id:ids.foe,kind:'feature',name:names.foe,concentration:true,mode:'rounds',remaining_rounds:10,note:'Creatura: '+target,duration_label:'Concentrazione, fino a 1 minuto',rangerFoeTarget:target};
  patch={...adjustClassPool(a,f,1),effetti_attivi:[...rows,effect],prove_concentrazione:[]};
 }
 const event={target,marked:mark,outside:Boolean(outside),dealt,die:p.die,dice:count,extra:rolls.reduce((sum,v)=>sum+Number(v),0)};
 if(first||mark)patch.turno_gioco={...t,...(first?{favoredFoeSpent:true}:{}),lastFavoredFoe:event};
 return {patch,event};
}
