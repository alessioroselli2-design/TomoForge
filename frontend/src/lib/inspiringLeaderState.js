import {normalizeRuleName as norm} from "./transformationState";
export const leaderTargetKey=(self,name)=>self?"self":"ally:"+norm(name);
export function leaderRecipients(a){
 const state=a.condottiero_ispiratore_gioco;
 if(state===null||state===undefined)return [];
 if(state.version!==1||!Array.isArray(state.recipients)||state.recipients.length>50||new Set(state.recipients.map(r=>r?.key)).size!==state.recipients.length||state.recipients.some(r=>!r||typeof r.self!=="boolean"||typeof r.name!=="string"||!r.name.trim()||r.name.length>100||r.key!==leaderTargetKey(r.self,r.name)||!Number.isInteger(r.amount)||r.amount<1||r.amount>30||!Number.isInteger(r.round)||r.round<1||r.round>999999))throw Error("Registro di Condottiero Ispiratore non riconosciuto.");
 return state.recipients;
}
export function clearOwnLeadership(a){
 if(a.condottiero_ispiratore_gioco==null)return {};
 const rows=leaderRecipients(a);
 return rows.some(r=>r.self)?{condottiero_ispiratore_gioco:{version:1,recipients:rows.filter(r=>!r.self)}}:{};
}
