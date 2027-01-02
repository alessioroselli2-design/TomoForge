import {artificerLevel,infusionState,infusionEndingState} from "./artificerInfusions";
import {equipmentState} from "./characterEquipment";
import {effectiveAbilityModifier} from "./effectiveAbility";
// Owner Tasha printed p.12 / Eberron physical p.58: each infusion lasts
// indefinitely until, among other events, its artificer dies. From the
// actual death event, wait the current Intelligence modifier in days
// (minimum one). Never start a timer merely from reaching zero HP.
export const roundsPerDay=14400;
const validModifier=v=>Number.isInteger(v)&&v>=-5&&v<=10;
const timer=(mod,elapsed=0)=>({days:Math.max(1,mod),remaining:Math.max(0,Math.max(1,mod)*roundsPerDay-elapsed)});
const pending=f=>f?.pending===true;
function validFade(f){
 if(!f||typeof f!=="object")return false;
 return pending(f)?Number.isSafeInteger(f.elapsed)&&f.elapsed>=0&&f.elapsed<=9999999:Number.isInteger(f.days)&&f.days>=1&&f.days<=10&&Number.isInteger(f.remaining)&&f.remaining>0&&f.remaining<=f.days*roundsPerDay;
}
function stateWithFade(a){const s=infusionState(a);if(s.active.some(r=>r.deathFade!=null&&!validFade(r.deathFade)))throw Error("Registro dello svanimento delle infusioni non riconosciuto.");return s;}
export function infusionDeathFadeInfo(a){
 const s=stateWithFade(a);return {active:s.active.filter(r=>r.deathFade),last:Array.isArray(s.lastDeathFade)?s.lastDeathFade:[]};
}
export function markInfusionDeathTransition(before,patch,refs=[],dynamic){
 if(before.tiri_salvezza_morte?.status==="dead"||patch?.tiri_salvezza_morte?.status!=="dead"||artificerLevel(before,refs)<2||before.infusioni_artefice==null)return patch;
 let s;try{s=stateWithFade({...before,...patch});}catch{return patch;}
 if(!s.active.some(r=>!r.deathFade))return patch;
 // A missing projection with active equipment cannot establish the exact
 // Intelligence at death. Capture that fact rather than guess a deadline.
 let mod=null;try{if(dynamic||!Object.keys(equipmentState(before)).length)mod=effectiveAbilityModifier(before,"int",dynamic);}catch{}
 const fade=validModifier(mod)?timer(mod):{pending:true,elapsed:0};
 return {...patch,infusioni_artefice:{...s,active:s.active.map(r=>r.deathFade?r:{...r,deathFade:{...fade}})}};
}
export function elapseInfusionDeath(a,rounds){
 if(!Array.isArray(a.infusioni_artefice?.active)||!a.infusioni_artefice.active.some(r=>r?.deathFade!=null))return {};
 if(!Number.isSafeInteger(rounds)||rounds<1||rounds>999999)throw Error("Tempo trascorso non valido.");
 const s=stateWithFade(a);if(!s.active.some(r=>r.deathFade))return {};
 const removed=[],active=s.active.flatMap(r=>{
  const f=r.deathFade;if(!f)return [r];
  if(pending(f))return [{...r,deathFade:{pending:true,elapsed:Math.min(9999999,f.elapsed+rounds)}}];
  if(f.remaining<=rounds){removed.push({key:r.key,target:r.target,name:r.name,item:r.item});return [];}
  return [{...r,deathFade:{...f,remaining:f.remaining-rounds}}];
 });
 return {infusioni_artefice:{...infusionEndingState(s,active,"death"),...(removed.length?{lastDeathFade:removed}:{})}};
}
export function resolveInfusionDeathModifier(a,value){
 const n=typeof value==="number"||typeof value==="string"&&/^[+-]?\d+$/.test(value.trim())?Number(value):NaN;
 if(!validModifier(n))throw Error("Registra il modificatore di Intelligenza effettivo al momento del decesso, da -5 a +10.");
 const s=stateWithFade(a);if(!s.active.some(r=>pending(r.deathFade)))throw Error("Nessuno svanimento in attesa del modificatore.");
 const removed=[],active=s.active.flatMap(r=>{
  if(!pending(r.deathFade))return [r];const f=timer(n,r.deathFade.elapsed);
  if(!f.remaining){removed.push({key:r.key,target:r.target,name:r.name,item:r.item});return [];}
  return [{...r,deathFade:f}];
 });
 return {infusioni_artefice:{...infusionEndingState(s,active,"death"),...(removed.length?{lastDeathFade:removed}:{})}};
}
export function infusionFadeLabel(f){
 if(pending(f))return "Modificatore INT del decesso da registrare";
 const days=Math.floor(f.remaining/roundsPerDay),hours=Math.floor((f.remaining%roundsPerDay)/600),minutes=Math.floor((f.remaining%600)/10),seconds=(f.remaining%10)*6;
 return [days?days+" g":"",hours?hours+" h":"",minutes?minutes+" min":"",seconds?seconds+" s":""].filter(Boolean).join(" ");
}
