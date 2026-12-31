import {hasAdvanceFeat} from "./abilityAdvance";
import {gameRuleset} from "./turnActions";
import {normalizeRuleName as norm} from "./transformationState";
export const linguisticFeat=(a,refs=[])=>gameRuleset(a,refs)==="2014"&&hasAdvanceFeat(a,"linguist");
export function cipherDC(a,refs=[],dynamic){
 const int=Number(dynamic?.status==="ready"?dynamic.scores?.int??a.int:a.int),level=Number(a.livello);
 return linguisticFeat(a,refs)&&Number.isInteger(int)&&int>=1&&int<=30&&Number.isInteger(level)&&level>=1&&level<=20?int+2+Math.floor((level-1)/4):null;
}
export function cipherRows(a){
 const rows=a.cifrari_gioco??[];
 if(!Array.isArray(rows)||rows.length>30||rows.some(r=>!r||typeof r.name!=="string"||!r.name.trim()||r.name.length>100||!Array.isArray(r.taught)||r.taught.length>30||r.taught.some(v=>typeof v!=="string"||!v.trim()||v.length>100))||new Set(rows.map(r=>norm(r.name))).size!==rows.length)throw Error("Registro cifrari non riconosciuto.");
 return rows;
}
export function createCipher(a,name,refs=[],dynamic){
 const rows=cipherRows(a),label=String(name??"").trim();
 if(cipherDC(a,refs,dynamic)===null||!label||label.length>100||rows.length>=30||rows.some(r=>norm(r.name)===norm(label)))throw Error("Serve Linguista e un nome di cifrario distinto.");
 return {cifrari_gioco:[...rows,{name:label,taught:[]}]};
}
export function teachCipher(a,name,student,refs=[]){
 const rows=cipherRows(a),label=String(student??"").trim(),row=rows.find(r=>r.name===name);
 if(!linguisticFeat(a,refs)||!row||!label||label.length>100||row.taught.length>=30||row.taught.some(v=>norm(v)===norm(label)))throw Error("Indica la creatura a cui hai realmente insegnato il cifrario.");
 return {cifrari_gioco:rows.map(r=>r===row?{...r,taught:[...r.taught,label]}:r)};
}
export function resolveCipher(a,{name,reader,magic=false,total}={},refs=[],dynamic){
 const row=cipherRows(a).find(r=>r.name===name),dc=cipherDC(a,refs,dynamic),person=String(reader??"").trim();
 if(!row||dc===null||!person||person.length>100||typeof magic!=="boolean")throw Error("Indica il cifrario e chi prova a leggerlo.");
 if(row.taught.some(v=>norm(v)===norm(person))||magic)return {decoded:true,dc,reason:magic?"magic":"taught"};
 if(String(total??"").trim()===""||!Number.isInteger(Number(total))||Number(total)<-20||Number(total)>60)throw Error("Registra il totale effettivo della prova di Intelligenza di chi tenta di decifrare.");
 return {decoded:Number(total)>=dc,dc,reason:"check"};
}
