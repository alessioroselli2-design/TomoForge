import {normalizeRuleName as norm} from "./transformationState";
const keys={"adepto marziale":"martial-adept","martial adept":"martial-adept","rudimenti da guerriero":"fighting-initiate","iniziato al combattimento":"fighting-initiate","fighting initiate":"fighting-initiate","adepto occulto":"eldritch-adept","eldritch adept":"eldritch-adept"};
export const martialTalentKey=name=>keys[norm(name)]??null;
export function martialTalent(a,key){
 const rows=Array.isArray(a.talenti)?a.talenti:typeof a.talenti==="string"?a.talenti.split(/[,;\n]/).filter(Boolean):[];
 return rows.find(t=>martialTalentKey(typeof t==="string"?t:t?.nome??t?.name)===key)??null;
}
export function updateMartialTalent(a,key,values){
 const rows=Array.isArray(a.talenti)?a.talenti:typeof a.talenti==="string"?a.talenti.split(/[,;\n]/).filter(Boolean):[];
 const i=rows.findIndex(t=>martialTalentKey(typeof t==="string"?t:t?.nome??t?.name)===key);
 if(i<0)throw Error("Talento non posseduto.");
 return {talenti:rows.map((r,j)=>i===j?{...(typeof r==="object"?r:{nome:r.trim()}),automazione:key,...values}:r)};
}
export const martialAdeptKnown=a=>{const t=martialTalent(a,"martial-adept");return Array.isArray(t?.manovre)?[...new Set(t.manovre)].slice(0,2):[];};
