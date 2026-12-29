import {gameNumber} from "./characterPlay";
import {classContext} from "./classFeatures";
import {normalizeRuleName as norm} from "./transformationState";
export const abilityOptions=[["for","Forza"],["des","Destrezza"],["cos","Costituzione"],["int","Intelligenza"],["sag","Saggezza"],["car","Carisma"]];
const validAbilities=abilityOptions.map(r=>r[0]);
const standard=[4,8,12,16,19];
export function abilityAdvanceDue(name,level,edition="2014"){
 const c=classContext({classe:name,livello:1,regolamento:edition});
 if(!c||edition!=="2014")return false;
 return [...standard,...(c.id==="fighter"?[6,14]:c.id==="rogue"?[10]:[])].includes(Number(level));
}
const talentList=a=>Array.isArray(a.talenti)?a.talenti:typeof a.talenti==="string"?a.talenti.split(/[,;\n]/).filter(Boolean):[];
const talentName=t=>norm(typeof t==="string"?t:t?.nome||t?.name);
const supportedFeats={"robusto":"tough","tough":"tough","allerta":"alert","alert":"alert","resiliente":"resilient","osservatore":"observant","atleta":"athlete","mente acuta":"keen","attore":"actor","fortunato":"lucky"};
const featStats={resilient:validAbilities,observant:["int","sag"],athlete:["for","des"],keen:["int"],actor:["car"]};
export const advanceFeatAbilities=feat=>featStats[supportedFeats[norm(feat?.name)]]||[];
export function resilientAbility(a){const t=talentList(a).find(row=>supportedFeats[talentName(row)]==="resilient"&&validAbilities.includes(row?.caratteristica));return t?.caratteristica??null;}
export function hasAdvanceFeat(a,key){return talentList(a).some(t=>supportedFeats[talentName(t)]===key);}
export function verifiedAdvanceFeats(a,catalog){
 if(catalog?.edition!=="2014")return [];
 return (catalog.feats||[]).filter(f=>f.source?.edition==="2014"&&supportedFeats[norm(f.name)]&&!hasAdvanceFeat(a,supportedFeats[norm(f.name)]));
}
const mod=value=>Math.floor((Number(value)-10)/2);
const numeric=value=>/^[-+]?\d+$/.test(String(value??"").trim())?Number(value):null;
const fmt=n=>n>=0?"+"+n:String(n);
const abilityKey=value=>abilityOptions.find(([k,n])=>[norm(k),norm(n)].includes(norm(value)))?.[0];
export function abilityAdvancePatch(a,base,{name,level,edition="2014",choice,catalog,increaseCurrent=true}){
 const result={...base},newTotal=gameNumber(base.livello,20);
 if(!newTotal)throw Error("Livello complessivo non valido.");
 const addHP=n=>{
  if(!n)return;
  const hp=gameNumber(result.punti_ferita),current=gameNumber(result.pf_attuali);
  if(hp===null||current===null||hp+n>9999)throw Error("PF non validi.");
  result.punti_ferita=String(hp+n);if(current>0&&increaseCurrent)result.pf_attuali=String(Math.min(hp+n,current+n));
 };
 if(hasAdvanceFeat(a,"tough"))addHP(2);
 if(!abilityAdvanceDue(name,level,edition))return result;
 if(!choice?.mode)throw Error("Scegli l’aumento di caratteristica o un talento verificato.");
 if(choice.mode==="feat"){
  const item=verifiedAdvanceFeats(a,catalog).find(f=>f.id===choice.feat);
  if(!item)throw Error("Talento non disponibile, già conosciuto o non verificato.");
  const key=supportedFeats[norm(item.name)];
  const eligible=advanceFeatAbilities(item),ability=eligible.length===1?eligible[0]:choice.ability;
  if(eligible.length&&(!eligible.includes(ability)||!gameNumber(a[ability],19)))throw Error("Scegli una caratteristica valida per il talento (massimo 20).");
  result.talenti=[...talentList(a),{nome:item.name,reference_id:item.id,automazione:key,...(eligible.length?{caratteristica:ability}:{})}];
  if(eligible.length)result[ability]=String(Number(a[ability])+1);
  if(key==="observant"){const previous=numeric(a.percezione_passiva);if(previous!==null)result.percezione_passiva=String(previous+5+(ability==="sag"?mod(result.sag)-mod(a.sag):0));}
  if(eligible.length){const conDiff=result.cos===undefined?0:mod(result.cos)-mod(a.cos);addHP(conDiff*newTotal);if(result.des!==undefined&&numeric(a.iniziativa)!==null)result.iniziativa=fmt(numeric(a.iniziativa)+mod(result.des)-mod(a.des));
   const castKey=abilityKey(a.caratteristica_incantatore),oldMod=numeric(a.modificatore_incantatore),oldProf=numeric(a.bonus_competenza)??2+Math.floor((Number(a.livello)-1)/4),newProf=numeric(result.bonus_competenza)??oldProf;
   if(castKey===ability&&oldMod===mod(a[ability])){const m=mod(result[ability]);result.modificatore_incantatore=fmt(m);if(numeric(a.cd_incantesimi)===8+oldProf+oldMod)result.cd_incantesimi=String(8+newProf+m);if(numeric(a.bonus_attacco_incantesimi)===oldProf+oldMod)result.bonus_attacco_incantesimi=fmt(newProf+m);}
  }
  if(key==="tough")addHP(2*newTotal);
  if(key==="alert"){const old=numeric(a.iniziativa);if(old!==null)result.iniziativa=fmt(old+5);else if(!String(a.iniziativa??"").trim()&&gameNumber(a.des,30)!==null)result.iniziativa=fmt(mod(a.des)+5);}
  return result;
 }
 if(choice.mode!=="scores"||!validAbilities.includes(choice.first)||!validAbilities.includes(choice.second))throw Error("Scegli i due punti di caratteristica.");
 for(const key of [choice.first,choice.second]){
  const old=gameNumber(result[key]??a[key],30);
  if(old===null||old<1||old>=20)throw Error("La caratteristica scelta deve essere compilata e non può superare 20.");
  result[key]=String(old+1);
 }
 const conDiff=result.cos===undefined?0:mod(result.cos)-mod(a.cos);
 addHP(conDiff*newTotal);
 if(result.des!==undefined&&numeric(a.iniziativa)!==null)result.iniziativa=fmt(numeric(a.iniziativa)+mod(result.des)-mod(a.des));
 const key=abilityKey(a.caratteristica_incantatore);
 if(key&&result[key]!==undefined){
  const oldMod=numeric(a.modificatore_incantatore),oldProf=numeric(a.bonus_competenza)??2+Math.floor((Number(a.livello)-1)/4),newProf=numeric(result.bonus_competenza)??oldProf;
  if(oldMod===mod(a[key])){
   const nextMod=mod(result[key]);
   result.modificatore_incantatore=fmt(nextMod);
   if(numeric(a.cd_incantesimi)===8+oldProf+oldMod)result.cd_incantesimi=String(8+newProf+nextMod);
   if(numeric(a.bonus_attacco_incantesimi)===oldProf+oldMod)result.bonus_attacco_incantesimi=fmt(newProf+nextMod);
  }
 }
 return result;
}
