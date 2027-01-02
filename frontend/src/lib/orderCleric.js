import {clericDomain} from "./clericDomainRules";
import {classFeatures,featurePool,adjustClassPool,classIncapacitated} from "./classFeatures";
import {turnState,actionBlock,consumeTurnAction} from "./turnActions";
import {activePolymorph} from "./shapechanger";
import {normalizeRuleName as norm} from "./transformationState";
import {reviewedSpellCandidates,verifiedSpellMechanics} from "./verifiedSpellMechanics";
import {attackLedger} from "./combatActions";
const int=(v,min,max)=>/^-?\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
const dist=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const empty=()=>({version:1,lawUsed:0,charmed:[]});
export function orderContext(a,refs=[]){const c=clericDomain(a,refs);return c?.domain==="order"?c:null;}
export function orderState(a){
 const s=a.ordine_gioco;if(s==null)return empty();
 if(s.version!==1||int(s.lawUsed,0,10)===null||!Array.isArray(s.charmed)||s.charmed.length>100||s.charmed.some(t=>!text(t.target)||int(t.rounds,1,2)===null))throw Error("Registro Dominio dell’Ordine non riconosciuto.");
 return s;
}
export function lawInfo(a,refs=[]){
 const c=orderContext(a,refs),wis=int(a.sag,1,30);
 if(!(c?.level>=6)||wis===null)return null;
 const s=orderState(a),total=Math.max(1,Math.floor((wis-10)/2));
 return {available:Math.max(0,total-s.lawUsed),total};
}
const slotCast=(level,o)=>Number.isInteger(level)&&level>=1&&!o.ritual&&!o.arcanum&&!o.invocation&&!o.specialCast&&o.slot!=="free";
export function orderLawPlan(a,card,level,options={},time){
 const p=lawInfo(a,options.sourceRefs);
 if(!p||!slotCast(level,options)||time?.kind!=="action"||!reviewedSpellCandidates(card,options.catalog).length||!["ammaliamento","enchantment"].includes(norm(verifiedSpellMechanics(card,options.catalog)?.attributes?.scuola)))return null;
 return {...p};
}
export function orderLawPatch(a,card,level,options,time){
 if(!options.orderLaw)return {};
 const p=orderLawPlan(a,card,level,options,time);
 if(!p?.available||classIncapacitated(a)||activePolymorph(a)||options.metamagic==="quickened")throw Error("Incarnazione della Legge richiede un incantesimo di ammaliamento con slot, tempo 1 azione e utilizzi disponibili.");
 const s=orderState(a);
 return {ordine_gioco:{...s,lawUsed:s.lawUsed+1}};
}
export function orderVoiceEvent(a,card,level,options={}){
 const v=options.orderVoice;
 if(!v)return null;
 if(!orderContext(a,options.sourceRefs)||!slotCast(level,options)||!reviewedSpellCandidates(card,options.catalog).length||!text(v.ally)||!text(v.enemy)||v.allyTargeted!==true||v.visible!==true||v.reactionReady!==true||norm(v.ally)===norm(v.enemy)||!["pending","hit","critical","miss","declined"].includes(v.outcome))throw Error("Voce dell’Autorità richiede un incantesimo con slot che bersaglia effettivamente un alleato, nemico visibile e reazione dell’alleato disponibile.");
 return {ally:v.ally.trim(),enemy:v.enemy.trim(),outcome:v.outcome,spell:card.name};
}
export function orderVoicePatch(a,row){return row?{ordine_gioco:{...orderState(a),lastVoice:row}}:{};}
export function orderDemand(a,{targets}={},refs=[]){
 const c=orderContext(a,refs),s=orderState(a),f=classFeatures(a,refs).find(r=>r.id==="channel"),wis=int(a.sag,1,30),level=int(a.livello,1,20);
 if(!(c?.level>=2)||classIncapacitated(a)||activePolymorph(a)||!f||!featurePool(a,f).available||actionBlock(a,"action")||wis===null||level===null||!Array.isArray(targets)||!targets.length||targets.length>100||new Set(targets.map(t=>norm(t.name))).size!==targets.length||targets.some(t=>!text(t.name)||!dist(t.distance,9)||typeof t.sees!=="boolean"||typeof t.hears!=="boolean"||typeof t.immune!=="boolean"||int(t.save,-30,99)===null||typeof t.drop!=="boolean"))throw Error("Pretesa dell’Ordine: creature entro 9 m che possono vederti o sentirti, TS Saggezza effettivi.");
 const dc=10+Math.floor((level-1)/4)+Math.floor((wis-10)/2),results=targets.map(t=>({target:t.name.trim(),save:Number(t.save),success:Number(t.save)>=dc||!t.sees&&!t.hears||t.immune,drop:t.drop&&(t.sees||t.hears)&&!t.immune&&Number(t.save)<dc})),keys=new Set(results.map(t=>norm(t.target)));
 return {...consumeTurnAction(a,"action"),...adjustClassPool(a,f,1),ordine_gioco:{...s,charmed:[...s.charmed.filter(t=>!keys.has(norm(t.target))),...results.filter(t=>!t.success).map(t=>({target:t.target,rounds:2}))],lastDemand:{dc,results}}};
}
export function orderDemandDamage(a,target,refs=[]){
 const s=orderState(a);
 if(!orderContext(a,refs)||!s.charmed.some(t=>norm(t.target)===norm(target)))throw Error("Creatura non affascinata da Pretesa dell’Ordine.");
 return {ordine_gioco:{...s,charmed:s.charmed.filter(t=>norm(t.target)!==norm(target))}};
}
export function orderWrath(a,{ally,target,hit,rolls}={},refs=[]){
 const c=orderContext(a,refs),turn=turnState(a),rows=attackLedger(a),row=rows.find(r=>r.clericDivineStrike?.orderTarget&&norm(r.clericDivineStrike.orderTarget)===norm(target));
 if(!(c?.level>=17)||!row||turn.orderWrath||!text(ally)||!text(target)||hit!==true||!Array.isArray(rolls)||rolls.length!==2||rolls.some(r=>int(r,1,8)===null))throw Error("Ira dell’Ordine: un alleato colpisce effettivamente la creatura maledetta dal tuo Colpo Divino, entro l’inizio del tuo prossimo turno.");
 return {turno_gioco:{...turn,orderWrath:{ally:ally.trim(),target:target.trim(),damage:rolls.reduce((n,r)=>n+Number(r),0),type:"psichico"}}};
}
export function elapseOrder(a,rounds,rest=""){
 if(a.ordine_gioco==null)return {};
 const s=orderState(a);
 // Charm expires at the end of the next personal turn (two transitions).
 return {ordine_gioco:{...s,charmed:s.charmed.filter(t=>t.rounds>rounds).map(t=>({...t,rounds:t.rounds-rounds})),...(rest==="lungo"?{lawUsed:0}:{})}};
}
