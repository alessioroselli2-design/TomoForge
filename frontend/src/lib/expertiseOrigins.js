import {gameClassContexts} from './classFeatures';
import {normalizeRuleName as norm} from './transformationState';

const titles={rogue:"Ladro",bard:"Bardo"};
const ids=Object.keys(titles);
const tools="arnesi da scasso";
const rawNames=v=>Array.isArray(v)?v:typeof v==="string"?v.split(/[,;\n]/):[];
const names=v=>rawNames(v).map(r=>norm(typeof r==="string"?r:r?.nome??r?.name)).filter(Boolean);
export function expertiseClassCaps(a,refs=[]){
 const contexts=gameClassContexts(a,refs).filter(c=>c.edition==="2014");
 const r=contexts.find(c=>c.id==="rogue")?.level??0,b=contexts.find(c=>c.id==="bard")?.level??0;
 return {rogue:r>=6?4:r>=1?2:0,bard:b>=10?4:b>=3?2:0};
}
// Infer only origins forced by class capacities and the rogue-only tool.
// Never assign an ambiguous legacy skill to a class on the user's behalf.
export function expertiseOriginPlan(a,skills=names(a.maestria_abilita),refs=[]){
 const keys=[...new Set(skills.map(norm))];const caps=expertiseClassCaps(a,refs);
 const raw=a.maestria_origini??{};
 if(!raw||typeof raw!=="object"||Array.isArray(raw)||Object.entries(raw).some(([k,v])=>!keys.includes(k)||!ids.includes(v)))throw Error("Origini della Maestria non riconosciute.");
 if(keys.length>8)throw Error("Troppe competenze di Maestria.");
 const assignments=[];
 function walk(i,current,left){
  if(i===keys.length){assignments.push({...current});return;}
  const k=keys[i],allowed=raw[k]?[raw[k]]:k===tools?["rogue"]:ids;
  for(const id of allowed)if(left[id]>0&&!(k===tools&&id==="bard"))walk(i+1,{...current,[k]:id},{...left,[id]:left[id]-1});
 }
 walk(0,{},caps);
 if(!assignments.length)throw Error("Le Maestrie salvate non rispettano i limiti delle classi. Verifica le competenze registrate.");
 const possibilities=Object.fromEntries(keys.map(k=>[k,ids.filter(id=>assignments.some(x=>x[k]===id))]));
 const certain=Object.fromEntries(keys.filter(k=>possibilities[k].length===1).map(k=>[k,possibilities[k][0]]));
 return {caps,keys,possibilities,certain,assignments};
}
export function expertiseGrantClasses(a,skill,refs=[]){
 const plan=expertiseOriginPlan(a,undefined,refs),k=norm(skill);
 if(!k||plan.keys.includes(k))return [];
 return ids.filter(id=>(k!==tools||id==="rogue")&&plan.assignments.some(x=>Object.values(x).filter(v=>v===id).length<plan.caps[id])).map(id=>({id,label:titles[id]}));
}
export function assignExpertiseOrigin(a,skill,origin,refs=[]){
 const p=expertiseOriginPlan(a,undefined,refs),k=norm(skill);
 if(!p.possibilities[k]?.includes(origin)||p.possibilities[k].length<2)throw Error("Scegli l'origine di una Maestria salvata ancora non attribuita.");
 return {maestria_origini:{...p.certain,[k]:origin}};
}
export function preserveExpertiseOrigins(a,refs=[]){
 if(!names(a.maestria_abilita).length)return {};
 try{const p=expertiseOriginPlan(a,undefined,refs);return {maestria_origini:p.certain};}catch{return {};}
}
