import {isPersonalInvocationEffect} from './personalInvocationEffects';
// Only source-proven temporary HP granted by Vigore Immondo. A legacy row
// without provenance, or a malformed/stale marker, never deletes other HP.
export const VIGOR_TEMP_KEY='pf_temporanei_effetto_gioco';
const amount=a=>{const n=Number(a?.pf_temporanei??0);return Number.isSafeInteger(n)&&n>=0?n:null;};
const rowFor=(a,id)=>Array.isArray(a?.effetti_attivi)?a.effetti_attivi.find(r=>r.id===id&&isPersonalInvocationEffect(r,'vigor')&&r.concentration===false&&r.mode==='rounds'&&Number.isInteger(r.remaining_rounds)&&r.remaining_rounds>0):null;
export function vigorTempOwner(a){const m=a?.[VIGOR_TEMP_KEY];return amount(a)>0&&m?.version===1&&typeof m.id==='string'&&m.id&&rowFor(a,m.id)?m.id:null;}
export function clearVigorTemp(a){return a?.[VIGOR_TEMP_KEY]!=null?{[VIGOR_TEMP_KEY]:null}:{};}
export function clearVigorIfHigher(a,n){const old=amount(a);return old!==null&&Number.isSafeInteger(n)&&n>old?clearVigorTemp(a):{};}
export function markVigorTemp(row){if(!isPersonalInvocationEffect(row,'vigor')||row.mode!=='rounds'||row.concentration!==false||!Number.isInteger(row.remaining_rounds)||row.remaining_rounds<1||typeof row.id!=='string'||!row.id)throw Error('Effetto Vigore Immondo non verificato.');return {[VIGOR_TEMP_KEY]:{version:1,id:row.id}};}
// All normal events preserve attribution on damage. An explicit replacement
// calls clearVigorTemp, including a lower or equal accepted new source. A
// zero or higher HP patch also retires the old source as a safety net.
export function reconcileVigorTempPatch(a,p){
 if(!p||a?.[VIGOR_TEMP_KEY]==null||Object.hasOwn(p,VIGOR_TEMP_KEY))return p;
 const id=vigorTempOwner(a);if(!id)return {...p,...clearVigorTemp(a)};
 if(Object.hasOwn(p,'pf_temporanei')){const old=amount(a),next=amount(p);if(next===0||old!==null&&next!==null&&next>old)return {...p,...clearVigorTemp(a)};}
 if(Object.hasOwn(p,'effetti_attivi')&&!rowFor({...a,...p},id))return {...p,pf_temporanei:'0',...clearVigorTemp(a)};
 return p;
}
