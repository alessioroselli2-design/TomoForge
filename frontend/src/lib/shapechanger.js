import {resolveAbsorbSequence,validAbsorbRiderEvent} from "./absorbElementsRules";
import {validSculptorEffect,sculptorSelfEnd} from "./sculptorPolymorph";
import {requireFreeConcentration,concentrationStartBlock} from "./concentrationGuard";
import {clearVigorTemp} from "./vigorTempHp";
import {travelSelfBonuses} from "./travelSpellRules";
import {exhaustionEffectiveHPMax} from "./exhaustionRules";
import {transmuter,transmuterPolymorphReference} from "./transmuterRules";
import {polymorphOptions,validPolymorphForm} from "./wildShapeRules";
import {classIncapacitated,classSpellBlock} from "./classFeatures";
import {actionBlock,consumeTurnAction,turnState} from "./turnActions";
import {activeEffects} from "./characterLivingCards";
import {changeVitals,gameNumber,pendingConcentration} from "./characterPlay";
import {normalizeRuleName as norm} from "./transformationState";
import {skillAbilities} from "./proficiencyRules";
const validName=v=>typeof v==="string"&&v.trim()&&v.length<=100;
const int=(v,min,max)=>/^[+-]?\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const empty=()=>({version:1,used:false,active:null,lastAttack:null});
const patch=s=>({mutarforma_gioco:s});
const generalPolymorphOrigin=r=>["sculptor-flesh","polymorph-spell"].includes(r?.origin);
export function shapechangerState(a={}){
 const s=a.mutarforma_gioco;if(s==null)return empty();
 if(s.version!==1||typeof s.used!=="boolean"||s.active!==null&&(!validPolymorphForm(s.active?.form,generalPolymorphOrigin(s.active)?s.active.maximumCR:1)||generalPolymorphOrigin(s.active)&&!int(s.active.maximumCR,1,20)||!validName(s.active.name)||s.active.name!==s.active.form.name||!Number.isInteger(s.active.hp)||s.active.hp<1||s.active.hp>s.active.form.hp||typeof s.active.id!=="string"||!s.active.id||s.active.id.length>160)||s.lastAttack!==null&&(!Array.isArray(s.lastAttack)||s.lastAttack.length>3||s.lastAttack.some(r=>!validName(r.target)||!validName(r.name)||!["miss","hit","critical"].includes(r.outcome)||!Number.isInteger(r.total)||r.damage!==null&&!Number.isInteger(r.damage)||r.absorbElements!==undefined&&!validAbsorbRiderEvent(r.absorbElements,r.outcome))))throw Error("Registro Mutarforma non riconosciuto.");
 return s;
}
export function activePolymorph(a={}){
 const s=shapechangerState(a),r=s.active;
 return r&&(a.effetti_attivi??[]).some(e=>e.id===r.id&&e.kind==="spell"&&["metamorfosi","polymorph"].includes(norm(e.name))&&(e.concentration===true&&r.origin!=="wild-surge"&&(!generalPolymorphOrigin(r)||validSculptorEffect(e)&&e.sculptor.targets.some(t=>t.self))||r.origin==="wild-surge"&&e.concentration===false&&e.wildSurgePolymorph===true))?r:null;
}
export function shapechangerAvailable(a,refs=[]){
 return Boolean(!concentrationStartBlock(a)&&transmuter(a,refs)?.level>=10&&!shapechangerState(a).used&&!activePolymorph(a)&&!classIncapacitated(a)&&!classSpellBlock(a)&&!actionBlock(a,"action",{spell:true,cantrip:false,spendsSlot:false,ruleset:"2014"}));
}
export function activateShapechanger(a,card,beastCatalog,input={},options={}){
 requireFreeConcentration(a);
 const s=shapechangerState(a),form=polymorphOptions(beastCatalog).find(r=>r.id===input.formId),id=String(input.id??"");
 if(!shapechangerAvailable(a,options.sourceRefs)||!transmuterPolymorphReference(card,options.catalog)||!form||!id||id.length>160)throw Error("Mutarforma richiede un Mago Trasmutatore di livello 10, un utilizzo, un’azione e una bestia verificata di GS ≤1.");
 const rows=activeEffects(a);
 if(rows.length>=50||rows.some(r=>r.id===id))throw Error("Registro effetti pieno.");
 const effect={id,kind:"spell",name:"Metamorfosi",source_card_id:card.id,concentration:true,mode:"rounds",remaining_rounds:600,note:"Mutarforma · "+form.name+" · nessuno slot",duration_label:"Concentrazione, fino a 1 ora"};
 return {...consumeTurnAction(a,"action",{spell:true,cantrip:false,spendsSlot:false,ruleset:"2014"}),...patch({...s,used:true,active:{id,name:form.name,form:{...form},hp:form.hp},lastAttack:null}),effetti_attivi:[...rows,effect],prove_concentrazione:[]};
}
export function activateWildSurgePolymorph(a,card,form){
 // Invoked only by an already rolled and resolved wild-surge 77–78.
 if(![77,78].includes(a.magia_selvaggia_stregone_gioco?.awaiting?.result)||!validPolymorphForm(form)||!["pecora","sheep"].includes(norm(form.name))||!card?.id||norm(card.name)!=="metamorfosi")throw Error("Forma Pecora verificata non disponibile.");
 const s=shapechangerState(a),id="tf:wild-sheep:"+turnState(a).round,rows=activeEffects(a);
 if(activePolymorph(a)||rows.length>=50||rows.some(e=>e.id===id))throw Error("Metamorfosi già attiva o registro pieno.");
 const effect={id,kind:"spell",name:"Metamorfosi",source_card_id:card.id,concentration:false,mode:"rounds",remaining_rounds:600,note:"Impulso di Magia Selvaggia · Pecora",duration_label:"1 ora",wildSurgePolymorph:true};
 return {...patch({...s,active:{id,name:form.name,form:{...form},hp:form.hp,origin:"wild-surge"},lastAttack:null}),effetti_attivi:[...rows,effect]};
}
export function endShapechanger(a){
 const s=shapechangerState(a),r=s.active;if(!r)return {};
 return {...patch({...s,active:null}),effetti_attivi:activeEffects(a).filter(e=>e.id!==r.id),...(r.origin==="wild-surge"?{}:{prove_concentrazione:[]})};
}
export function restShapechanger(a,rest){
 if(a.mutarforma_gioco==null)return {};
 const s=shapechangerState(a),end=activePolymorph(a)?endShapechanger(a):{};
 return {...end,...patch({...s,used:false,active:null})};
}
export function shapechangerVitals(a,kind,n,options={}){
 const s=shapechangerState(a),r=activePolymorph(a);
 if(!r||!Number.isInteger(n)||n<0||n>9999)throw Error("Metamorfosi non attiva o quantità non valida.");
 if(kind==="temporary")return {pf_temporanei:String(n),...clearVigorTemp(a)};
 const maximum=exhaustionEffectiveHPMax(a,r.form.hp,true),current=Math.min(maximum,r.hp);
 if(kind==="heal"||kind==="current"){
  const next=kind==="heal"?Math.min(maximum,current+n):Math.min(maximum,n);
  return next>0?patch({...s,active:{...r,hp:next}}):generalPolymorphOrigin(r)?loseSculptorSelf(a):endShapechanger(a);
 }
 if(kind!=="damage")throw Error("Operazione della forma non valida.");
 const temporary=gameNumber(a.pf_temporanei)??0,absorbed=Math.min(temporary,n),damage=n-absorbed,remaining=current-damage;
 const tempPatch={pf_temporanei:String(temporary-absorbed),...(temporary===absorbed?clearVigorTemp(a):{})};
 if(remaining<=0){const end=generalPolymorphOrigin(r)?loseSculptorSelf(a):endShapechanger(a),working={...a,...end,...tempPatch},fall=remaining<0?changeVitals(working,"damage",-remaining,{...options,skipConcentration:r.origin!=="wild-surge",skipArcaneWard:true}):{},merged={...end,...tempPatch,...fall},next={...a,...merged},concentration=next.effetti_attivi?.find(e=>e.concentration);return {...merged,...(generalPolymorphOrigin(r)&&concentration&&n&&!options.skipConcentration?{prove_concentrazione:[...pendingConcentration(next),{effect:concentration.id,dc:Math.max(10,Math.floor(n/2))}]}:{})};}
 return {...tempPatch,...patch({...s,active:{...r,hp:remaining}}),...(!options.skipConcentration&&n&&a.effetti_attivi?.some(e=>e.concentration)?{prove_concentrazione:[...pendingConcentration(a),{effect:a.effetti_attivi.find(e=>e.concentration).id,dc:Math.max(10,Math.floor(n/2))}]}:{})};
}
const abilities={for:"forza",des:"destrezza",cos:"costituzione",int:"intelligenza",sag:"saggezza",car:"carisma"};
function listed(raw,key,short){
 const entries=typeof raw==="string"?raw.split(/[,;\n]/).flatMap(text=>{const m=text.trim().match(/^(.+?)\s+([+-]\s*\d+)$/);return m?[[m[1],m[2]]]:[];}):Array.isArray(raw)?raw.flatMap(x=>typeof x==="string"?x.split(/[,;\n]/).flatMap(text=>{const m=text.trim().match(/^(.+?)\s+([+-]\s*\d+)$/);return m?[[m[1],m[2]]]:[];}):[]):raw&&typeof raw==="object"?Object.entries(raw):[];
 const value=entries.find(([k])=>norm(k)===norm(key)||norm(k)===norm(short))?.[1];
 return value===undefined?null:int(String(value).replace(/\s/g,""),-10,30);
}
function naturalRoll(input,mode=input.mode??"normal"){
 if(!["normal","advantage","disadvantage"].includes(mode))throw Error("Modalità del tiro non valida.");
 const first=int(input.roll,1,20),second=int(input.second,1,20);
 if(first===null||mode!=="normal"&&second===null)throw Error("Indica i d20 reali della forma.");
 return mode==="advantage"?Math.max(first,second):mode==="disadvantage"?Math.min(first,second):first;
}
export function shapechangerCheck(a,input={}){
 const r=activePolymorph(a),kind=input.kind??"ability",key=kind==="skill"?skillAbilities[input.skill]:kind==="initiative"?"des":input.ability;
 if(!r||!["ability","skill","save","initiative"].includes(kind)||!Object.hasOwn(abilities,key))throw Error("Scegli una prova della forma.");
 const score=r.form.scores[key],base=Math.floor((score-10)/2),bonus=kind==="skill"?listed(r.form.skills,input.skill,input.skill):kind==="save"?listed(r.form.saves,abilities[key],key):null;
 const modifier=(bonus??base)+(kind==="skill"&&norm(input.skill)==="furtivita"?travelSelfBonuses(a).stealth:0),natural=naturalRoll(input),dc=String(input.dc??"").trim()===""?null:int(input.dc,1,99);
 if(input.dc!==undefined&&String(input.dc).trim()!==""&&dc===null)throw Error("CD non valida.");
 return {natural,modifier,total:natural+modifier,dc,success:dc===null?null:natural+modifier>=dc};
}
export function shapechangerConcentration(a,input={}){
 const r=activePolymorph(a),rows=pendingConcentration(a);
 if(!r||!rows.length)throw Error("Nessuna prova di concentrazione pendente per la forma.");
 const res=shapechangerCheck(a,{...input,kind:"save",ability:"cos",dc:rows[0].dc});
 return {...res,patch:res.success?{prove_concentrazione:rows.slice(1)}:r.origin==="wild-surge"?{prove_concentrazione:[],effetti_attivi:activeEffects(a).filter(e=>e.id!==rows[0].effect)}:endShapechanger(a)};
}
export function shapechangerAttackPlan(a){
 const r=activePolymorph(a),p=r?.form?.attackProfiles;
 if(!r||!p||!Array.isArray(p.attacks))return null;
 const attacks=p.attacks.filter(x=>validName(x?.name)&&typeof x.id==="string"&&["melee","ranged"].includes(x.mode)&&Number.isInteger(x.attackBonus)&&Number.isInteger(x.count)&&x.count>=1&&x.count<=20&&[4,6,8,10,12,20].includes(x.sides)&&Number.isInteger(x.fixed)&&Number.isFinite(x.range)&&x.range>0);
 const multi=Array.isArray(p.multiattack)&&p.multiattack.length>1&&p.multiattack.every(id=>attacks.some(x=>x.id===id))?p.multiattack:null;
 return {attacks,multi};
}
export function shapechangerAttack(a,input={}){
 const r=activePolymorph(a),plan=shapechangerAttackPlan(a),kind=input.kind??"attack",rows=input.attacks;
 if(!r||!plan||!["attack","multiattack","opportunity"].includes(kind)||!Array.isArray(rows)||rows.length!==(kind==="multiattack"?plan.multi?.length:1))throw Error("Azione d’attacco della forma non valida.");
 if(kind==="multiattack"&&rows.some((x,i)=>x.profileId!==plan.multi[i]))throw Error("Sequenza Multiattacco non verificata.");
 const results=rows.map(x=>{
  const p=plan.attacks.find(t=>t.id===x.profileId),target=String(x.target??"").trim(),distance=Number(x.distance),ac=String(x.ac??"").trim()===""?null:int(x.ac,1,99);
  if(!p||!validName(target)||String(x.distance??"").trim()===""||!Number.isFinite(distance)||distance<0||distance>(p.mode==="ranged"?p.longRange??p.range:p.range)||String(x.ac??"").trim()!==""&&ac===null||kind==="opportunity"&&(p.mode!=="melee"||x.opportunity!==true))throw Error("Indica bersaglio reale, distanza e attacco consentito.");
  const ext=x.mode??"normal";if(!["normal","advantage","disadvantage"].includes(ext))throw Error("Modalità del tiro non valida.");const adv=ext==="advantage"||Boolean(r.form.combatTraits?.packTactics&&x.packAlly===true&&x.targetCreature!==false),dis=ext==="disadvantage"||p.mode==="ranged"&&(distance>p.range||x.adjacent===true);
  const natural=naturalRoll(x,adv&&dis?"normal":adv?"advantage":dis?"disadvantage":"normal"),total=natural+p.attackBonus,outcome=natural===1?"miss":natural===20?"critical":ac!==null?total>=ac?"hit":"miss":x.outcome;
  if(!["miss","hit","critical"].includes(outcome)||outcome==="critical"&&natural!==20)throw Error("Registra l’esito effettivo del tiro per colpire.");
  const dice=outcome==="miss"?0:p.count*(outcome==="critical"?2:1),rolls=x.damageRolls??[];
  if(!Array.isArray(rolls)||rolls.length&&rolls.length!==dice||Array.from(rolls).some(v=>int(v,1,p.sides)===null))throw Error("Registra i risultati dei dadi effettivi della forma.");
  return {name:p.name,target,modifier:p.attackBonus,total,outcome,dice,sides:p.sides,damage:outcome==="miss"?0:rolls.length?Math.max(0,rolls.reduce((n,v)=>n+Number(v),0)+p.fixed):null,type:p.damageType,natural,rider:p.rider??null};
 });
 if(input.previewOnly===true)return {results,patch:null};
 const absorb=resolveAbsorbSequence(a,results.map((r,i)=>({mode:plan.attacks.find(p=>p.id===rows[i].profileId).mode,outcome:r.outcome,outside:kind==="opportunity"})),rows.map(r=>r.absorbRolls));
 if(absorb)results[absorb.index].absorbElements=absorb.event;
 return {results,patch:{...consumeTurnAction(a,kind==="opportunity"?"reaction":"action"),...patch({...shapechangerState(a),lastAttack:results}),...absorb?.patch}};
}

export function activateSculptorForm(a,id,target,ordinary=false){const s=shapechangerState(a);if(!target?.self||!validPolymorphForm(target.form,target.maximumCR)||activePolymorph(a)||!id)throw Error("Metamorfosi non valida.");return patch({...s,active:{id,name:target.form.name,form:{...target.form},hp:target.form.hp,origin:ordinary?"polymorph-spell":"sculptor-flesh",maximumCR:target.maximumCR},lastAttack:null});}
function loseSculptorSelf(a){const s=shapechangerState(a),r=s.active,targets=generalPolymorphOrigin(r)?sculptorSelfEnd(a,r.id):null;return targets?{...targets,...patch({...s,active:null})}:endShapechanger(a);}
