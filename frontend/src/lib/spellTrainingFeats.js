import {normalizeRuleName as norm} from "./transformationState";
import {reviewedSpellCandidates} from "./verifiedSpellMechanics";
import {gameRuleset} from "./turnActions";
import {classFeatures,featurePool,gameClassContexts,classSpellcasting} from "./classFeatures";
const keys={"iniziato alla magia":"magic-initiate","magic initiate":"magic-initiate","incantatore rituale":"ritual-caster","ritual caster":"ritual-caster"};
export const spellTrainingKey=name=>keys[norm(name)]??null;
export const featSpellClasses=[["bard","Bardo","car"],["cleric","Chierico","sag"],["druid","Druido","sag"],["sorcerer","Stregone","car"],["warlock","Warlock","car"],["wizard","Mago","int"]];
const int=(v,min,max)=>/^\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const levelOf=r=>/^trucchetto$/i.test(String(r?.attributes?.livello))?0:Number(String(r?.attributes?.livello??"").match(/^([0-9])(?:\s*°)?(?:\s*livello)?$/i)?.[1]??NaN);
const key=v=>norm(v).replace(/[^a-z0-9]+/g," ").trim();
const rows=catalog=>[...(catalog?.baseSpells??[]),...(catalog?.subclassSpells??[])];
const id=r=>r?.reference_ids?.[0]??r?.reference_id??r?.id;
const list=v=>Array.isArray(v)?v:typeof v==="string"?v.split(/[,;\n]/).filter(Boolean):[];
const yes=r=>r.attributes?.rituale===true||["si","true","yes"].includes(norm(String(r.attributes?.rituale)));
const no=r=>r.attributes?.rituale===false||["no","false"].includes(norm(String(r.attributes?.rituale)));
const ritualVerified=(card,catalog)=>{const matches=reviewedSpellCandidates(card,catalog);return matches.some(yes)&&!matches.some(no);};
export function spellTrainingRow(a,k){return list(a.talenti).find(r=>spellTrainingKey(typeof r==="string"?r:r?.nome??r?.name)===k)??null;}
export function spellTrainingOptions(catalog,cls,level,ritual=false){
 if(catalog?.edition!=="2014"||!featSpellClasses.some(r=>r[0]===cls))return [];
 const seen=new Set(),access=catalog.baseSpellAccess??[];
 return rows(catalog).filter(r=>r.name&&id(r)&&levelOf(r)===level&&access.some(x=>x.spellLevel===level&&key(x.name)===key(r.name)&&x.classes?.includes(cls))&&reviewedSpellCandidates(r,catalog).length&&(!ritual||ritualVerified(r,catalog))&&!seen.has(key(r.name))&&seen.add(key(r.name))).map(r=>({id:id(r),name:r.name,level,ritual:ritualVerified(r,catalog)}));
}
export function spellTrainingClassOptions(catalog,k){
 return featSpellClasses.filter(([cls])=>k==="magic-initiate"?spellTrainingOptions(catalog,cls,0).length>=2&&spellTrainingOptions(catalog,cls,1).length>=1:spellTrainingOptions(catalog,cls,1,true).length>=2).map(([id,name,ability])=>({id,name,ability}));
}
export function spellTrainingSelection(k,catalog,choice){
 const cls=spellTrainingClassOptions(catalog,k).find(r=>r.id===choice.trainingClass);
 if(!cls)throw Error("Scegli una lista di incantesimi verificata per il talento.");
 const free=spellTrainingOptions(catalog,cls.id,1,k==="ritual-caster");
 if(k==="magic-initiate"){
  const cantrips=spellTrainingOptions(catalog,cls.id,0),ids=choice.trainingCantrips,spell=free.find(r=>r.id===choice.trainingSpell);
  if(!Array.isArray(ids)||ids.length!==2||new Set(ids).size!==2||ids.some(i=>!cantrips.some(r=>r.id===i))||!spell)throw Error("Iniziato alla Magia: due trucchetti distinti e un incantesimo di 1° della stessa lista.");
  return {classe_talento:cls.id,trucchetti_talento:ids.map(i=>cantrips.find(r=>r.id===i)),incantesimo_talento:spell};
 }
 const ids=choice.trainingRituals;
 if(!Array.isArray(ids)||ids.length!==2||new Set(ids).size!==2||ids.some(i=>!free.some(r=>r.id===i)))throw Error("Incantatore Rituale: due rituali distinti di 1° dalla stessa lista.");
 return {classe_talento:cls.id,rituali_talento:ids.map(i=>free.find(r=>r.id===i))};
}
function scores(a,row){
 const cls=featSpellClasses.find(r=>r[0]===row?.classe_talento),n=int(a[cls?.[2]],1,30),level=int(a.livello,1,20);if(!cls||n===null||level===null)return null;
 const mod=Math.floor((n-10)/2),pb=2+Math.floor((level-1)/4);
 return {classId:cls[0],className:cls[1],ability:cls[2],dc:8+pb+mod,attack:pb+mod};
}
function verifiedLearned(row,card,catalog,k){
 const level=levelOf(card);
 return row?.name&&Number(row.level)===level&&key(row.name)===key(card.name)&&spellTrainingOptions(catalog,k,level).some(r=>key(r.name)===key(card.name));
}
export function magicInitiateResource(a,refs=[]){
 const r=spellTrainingRow(a,"magic-initiate");
 return gameRuleset(a,refs)==="2014"&&r?.incantesimo_talento&&featSpellClasses.some(c=>c[0]===r.classe_talento)?{id:"magic-initiate",label:"Iniziato alla Magia · "+r.incantesimo_talento.name,level:1,total:1,recovery:"lungo",mode:"spell-event"}:null;
}
export function magicInitiatePlan(a,card,options={}){
 const row=spellTrainingRow(a,"magic-initiate"),catalog=options.catalog;
 if(gameRuleset(a,options.sourceRefs)!=="2014"||!row?.classe_talento||!reviewedSpellCandidates(card,catalog).length)return null;
 const level=levelOf(card),cantrip=level===0&&Array.isArray(row.trucchetti_talento)&&row.trucchetti_talento.some(r=>verifiedLearned(r,card,catalog,row.classe_talento)),first=level===1&&verifiedLearned(row.incantesimo_talento,card,catalog,row.classe_talento);
 if(!cantrip&&!first)return null;
 const p=scores(a,row);if(!p)return null;
 if(cantrip)return {...p,row:{key:"magic-initiate",label:"Iniziato alla Magia · "+p.className},cantrip:true};
 const feature=classFeatures(a,options.sourceRefs).find(f=>f.id==="magic-initiate");if(!feature)return null;
 return {...p,row:{key:"magic-initiate",label:"Iniziato alla Magia · "+p.className},feature,...featurePool(a,feature),cantrip:false};
}
export function magicInitiateSlotAllowed(a,card,options={}){
 const p=magicInitiatePlan(a,card,options);if(!p||p.cantrip)return false;
 const cls=classSpellcasting(a,options.sourceRefs).find(c=>c.id===p.classId&&c.maxSpellLevel>=1);
 if(!cls)return false;
 // A wizard's first-level spell must be in the spellbook and prepared
 // for normal slots. The feat's free casting never needs preparation.
 if(cls.id==="wizard")return list(a.incantesimi).some(r=>typeof r==="object"&&r.classe_incantatrice==="wizard"&&r.preparato!==false&&r.prepared!==false&&key(r.nome??r.name)===key(card.name));
 return true;
}
export function ritualTrainingPlan(a,card,options={}){
 const row=spellTrainingRow(a,"ritual-caster"),catalog=options.catalog,level=levelOf(card),total=int(a.livello,1,20),cap=total===null?0:Math.ceil(total/2);
 if(gameRuleset(a,options.sourceRefs)!=="2014"||!(Number(a.int)>=13||Number(a.sag)>=13)||!row?.classe_talento||!Number.isInteger(level)||level<1||level>cap||!ritualVerified(card,catalog)||!spellTrainingOptions(catalog,row.classe_talento,level,true).some(r=>key(r.name)===key(card.name)))return null;
 const p=scores(a,row);if(!p)return null;const known=Array.isArray(row.rituali_talento)?row.rituali_talento:[];
 return {...p,level,cap,known:known.some(r=>r?.level===level&&key(r.name)===key(card.name)),hours:level*2,cost:level*50};
}
export function copyRitualTraining(a,card,{catalog,hours,cost,copyCompleted,sourceRefs}={}){
 const p=ritualTrainingPlan(a,card,{catalog,sourceRefs}),row=spellTrainingRow(a,"ritual-caster"),known=row?.rituali_talento??[];
 if(!p||p.known||copyCompleted!==true||int(hours,p.hours,9999)===null||int(cost,p.cost,999999)===null||known.length>=100)throw Error("Copia del rituale: testo verificato della lista scelta, livello consentito, almeno "+(p?.hours??"—")+" ore e "+(p?.cost??"—")+" mo di materiali effettivi.");
 const selected=spellTrainingOptions(catalog,row.classe_talento,p.level,true).find(r=>key(r.name)===key(card.name));
 return {talenti:list(a.talenti).map(t=>t===row?{...row,rituali_talento:[...known,selected]}:t)};
}
export function trainingUnconfigured(a){
 return list(a.talenti).flatMap((t,index)=>{const k=spellTrainingKey(typeof t==="string"?t:t?.nome??t?.name);return k&&(!t?.classe_talento||k==="magic-initiate"&&(!t?.incantesimo_talento||!Array.isArray(t?.trucchetti_talento))||k==="ritual-caster"&&!Array.isArray(t?.rituali_talento))?[{index,k,name:typeof t==="string"?t:t.nome??t.name}]:[];});
}
export function configureSpellTraining(a,index,choice,catalog,refs=[]){
 const r=trainingUnconfigured(a).find(x=>x.index===int(index,0,999));
 if(!r||gameRuleset(a,refs)!=="2014")throw Error("Talento non configurabile.");
 const values=spellTrainingSelection(r.k,catalog,choice);
 return {talenti:list(a.talenti).map((t,i)=>i===r.index?{...(typeof t==="object"?t:{}),nome:r.name,automazione:r.k,...values}:t)};
}
