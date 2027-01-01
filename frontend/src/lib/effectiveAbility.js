// A verified live equipment projection is read-only. Pending active cards
// must not silently fall back to stale scores in an automated calculation.
export const abilityKeys=["for","des","cos","int","sag","car"];
export function effectiveAbilityScore(a,key,dynamic){
 if(!abilityKeys.includes(key)||dynamic?.hasActive&&dynamic.status!=="ready")return null;
 const raw=dynamic?.status==="ready"?dynamic.scores?.[key]??a?.[key]:a?.[key];
 if(!["number","string"].includes(typeof raw)||!/^\d+$/.test(String(raw).trim()))return null;
 const n=Number(raw);return Number.isInteger(n)&&n>=1&&n<=30?n:null;
}
export function effectiveAbilityModifier(a,key,dynamic){
 const n=effectiveAbilityScore(a,key,dynamic);return n===null?null:Math.floor((n-10)/2);
}
export function metamagicCharismaCap(a,dynamic){
 const mod=effectiveAbilityModifier(a,"car",dynamic);return mod===null?null:Math.max(1,mod);
}
