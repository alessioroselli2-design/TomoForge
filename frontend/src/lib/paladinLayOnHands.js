import {normalizeRuleName as norm} from './transformationState';
// 2014 Basic Rules, Paladin: Lay on Hands. The sheet updates only its own
// creature; an external target's identity, contact and afflictions are facts
// supplied by the table. https://www.dndbeyond.com/sources/dnd/basic-rules-2014/classes
const clean=v=>String(v??'').trim();
const name=v=>typeof v==='string'&&v.trim().length>0&&v.trim().length<=100;
const number=v=>['number','string'].includes(typeof v)&&clean(v)!==''&&Number.isInteger(Number(v))&&Number(v)>=1&&Number(v)<=100?Number(v):null;
const forbidden=v=>['non morto','non morta','undead','costrutto','construct'].includes(norm(v));
function isInvalidSelf(a){return forbidden(a.tipo_creatura??a.creature_type)||['autognomo','autognome'].includes(norm(a.razza));}
function ailment(row){
 if(row?.kind!=='condition'||typeof row.id!=='string'||!row.id||row.id.length>160||typeof row.name!=='string'||!row.name.trim()||row.name.length>160)return null;
 const n=norm(row.name);if(['malattia','disease'].includes(n)||/^(malattia|disease):\s*\S/.test(n))return 'disease';
 if(['avvelenato','avvelenata','poisoned','veleno','poison'].includes(n)||/^(veleno|poison):\s*\S/.test(n))return 'poison';
 return null;
}
export function layCureOptions(a){return (Array.isArray(a.effetti_attivi)?a.effetti_attivi:[]).flatMap(r=>{const kind=ailment(r);return kind?[{id:r.id,name:r.name,kind}]:[];});}
const split=v=>typeof v==='string'?v.split(/\r?\n/).map(x=>x.trim()).filter(Boolean):[];
export function layOnHandsPlan(a,input={}){
 const mode=input.layMode??'heal',target=input.target??'self';if(!['heal','cure'].includes(mode)||!['self','ally'].includes(target))throw Error('Scegli una modalità e un bersaglio validi.');
 const self=target==='self';let label='Te stesso';
 if(self){if(isInvalidSelf(a))throw Error('Imposizione delle Mani non agisce su non morti e costrutti.');}
 else{if(!name(input.layTarget)||input.layTouched!==true||!['eligible','undead','construct'].includes(input.layType))throw Error('Indica la creatura effettivamente toccata e il suo tipo.');if(input.layType!=='eligible')throw Error('Imposizione delle Mani non agisce su non morti e costrutti.');label=input.layTarget.trim();}
 if(mode==='heal'){const cost=number(input.amount);if(cost===null)throw Error('Indica i punti da spendere.');return {cost,healSelf:self,patch:{ultimo_imposizione_mani_gioco:{mode,target:label,self,points:cost}}};}
 let cured,patch={};
 if(self){const chosen=input.layEffects,options=layCureOptions(a);if(!Array.isArray(chosen)||!chosen.length||chosen.length>20||new Set(chosen).size!==chosen.length||chosen.some(id=>!options.some(r=>r.id===id)))throw Error('Scegli le malattie o i veleni realmente registrati sul personaggio.');cured=chosen.map(id=>options.find(r=>r.id===id));patch.effetti_attivi=a.effetti_attivi.filter(r=>!chosen.includes(r.id));}
 else{cured=[...split(input.layDiseases).map(n=>({name:n,kind:'disease'})),...split(input.layPoisons).map(n=>({name:n,kind:'poison'}))];if(!cured.length||cured.length>20||cured.some(r=>!name(r.name))||new Set(cured.map(r=>r.kind+':'+norm(r.name))).size!==cured.length)throw Error('Registra ogni malattia o veleno effettivo una sola volta.');}
 const cost=5*cured.length;return {cost,healSelf:false,patch:{...patch,ultimo_imposizione_mani_gioco:{mode,target:label,self,points:cost,cured}}};
}

export function layLastResult(a){const r=a.ultimo_imposizione_mani_gioco;if(!r||!name(r.target)||!['heal','cure'].includes(r.mode)||number(r.points)===null)return null;if(r.mode==='cure'&&(!Array.isArray(r.cured)||r.cured.length<1||r.cured.length>20||r.cured.some(x=>typeof x?.name!=='string'||!x.name.trim()||x.name.length>160)))return null;return r;}
