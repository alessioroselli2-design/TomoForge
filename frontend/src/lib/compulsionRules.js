import {normalizeRuleName as norm} from "./transformationState";
import {reviewedSpellCandidates,verifiedSpellMechanics} from "./verifiedSpellMechanics";
import {gameRuleset,turnState,consumeTurnAction} from "./turnActions";
import {spellClassCandidates} from "./classFeatures";
import {invocationSpell,invocationPactSlot} from "./warlockInvocations";
import {walkingStatus} from "./walkingLedger";
const names=new Set(["compulsione","compulsion"]);
const text=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
const numeric=(v,min,max)=>typeof v!=="boolean"&&String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=min&&Number(v)<=max;
const integer=(v,min,max)=>numeric(v,min,max)&&Number.isInteger(Number(v));
const round=n=>Math.round(n*100)/100;
function save(input,dc){
 if(!input||typeof input.immune!=="boolean"||typeof input.legendaryResistance!=="boolean")throw Error("Registra immunità all’ammaliamento o tiro salvezza effettivo.");
 if(input.immune){if(input.legendaryResistance||String(input.total??"").trim()!=="")throw Error("Una creatura immune non effettua il tiro.");return {total:null,immune:true,legendaryResistance:false,success:true};}
 if(!integer(input.total,-20,100)||input.legendaryResistance&&Number(input.total)>=dc)throw Error("Indica il totale effettivo di Saggezza; Resistenza Leggendaria soltanto su un fallimento.");
 return {total:Number(input.total),immune:false,legendaryResistance:input.legendaryResistance,success:input.legendaryResistance||Number(input.total)>=dc};
}
const validSave=(r,dc)=>r&&typeof r.immune==="boolean"&&typeof r.legendaryResistance==="boolean"&&typeof r.success==="boolean"&&(r.immune?r.total===null&&!r.legendaryResistance&&r.success:Number.isInteger(r.total)&&r.total>=-20&&r.total<=100&&(!r.legendaryResistance||r.total<dc)&&r.success===(r.legendaryResistance||r.total>=dc));
// 2014 Compulsion: immunity to charm qualifies, but the effect doesn't
// impose the charmed condition. Its movement instruction is per command.
export function compulsionCastPlan(a,card,options={}){
 if(options.invocation!==true||invocationSpell(a,card,options.sourceRefs)?.key!=="bewitching-whispers")return null;
 const mechanics=verifiedSpellMechanics(card,options.catalog),slot=invocationPactSlot(a,4,options.sourceRefs),dc=spellClassCandidates(a,mechanics,4,options).find(c=>c.id==="warlock")?.dc,p=options.compulsionStart;
 if(gameRuleset(a,options.sourceRefs)!=="2014"||!reviewedSpellCandidates(card,options.catalog).length||!names.has(norm(card.name))||!/^4(?:\s*°)?(?:\s*livello)?$/.test(String(mechanics.attributes?.livello??"").trim())||!slot||!Number.isInteger(dc))throw Error("Compulsione: fonte, CD e slot del Patto verificati richiesti.");
 const range=options.metamagic==="distant"?18:9;
 if(!p||!Array.isArray(p.targets)||!p.targets.length||p.targets.length>50)throw Error("Compulsione: indica le creature scelte visibili entro "+range+" m.");
 const initial=p.targets.map(r=>{if(!r||!text(r.name)||typeof r.self!=="boolean"||r.visible!==true||!numeric(r.distance,0,range)||r.self&&(r.name.trim()!=="Te stesso"||Number(r.distance)!==0)||!r.self&&norm(r.name)==="te stesso")throw Error("Bersaglio di Compulsione non valido o fuori gittata.");return {name:r.name.trim(),self:r.self,distance:Number(r.distance),initial:save(r,dc)};});
 if(new Set(initial.map(r=>norm(r.name))).size!==initial.length)throw Error("Scegli creature distinte.");
 const targets=initial.filter(r=>!r.initial.success).map(r=>({...r,processed:0,last:null}));
 return {version:1,dc,slotLevel:Number(slot.level),range,serial:0,direction:null,directionRound:null,initial,targets};
}
export function validCompulsionEffect(row){
 const p=row?.compulsion;
 if(row?.kind!=="spell"||!names.has(norm(row.name))||row.concentration!==true||row.mode!=="rounds"||!Number.isInteger(row.remaining_rounds)||row.remaining_rounds<1||row.remaining_rounds>20||p?.version!==1||![4,5].includes(p.slotLevel)||![9,18].includes(p.range)||!Number.isInteger(p.dc)||p.dc<1||p.dc>40||!Number.isInteger(p.serial)||p.serial<0||p.serial>100||p.serial===0&&(p.direction!==null||p.directionRound!==null)||p.serial>0&&(!text(p.direction)||!Number.isInteger(p.directionRound)||p.directionRound<1)||!Array.isArray(p.targets)||!p.targets.length||p.targets.length>50||new Set(p.targets.map(r=>norm(r.name))).size!==p.targets.length||!Array.isArray(p.initial)||!p.initial.length||p.initial.length>50)return false;
 const validTarget=r=>r&&text(r.name)&&typeof r.self==="boolean"&&Number.isFinite(r.distance)&&r.distance>=0&&r.distance<=p.range&&validSave(r.initial,p.dc);
 if(p.initial.some(r=>!validTarget(r))||new Set(p.initial.map(r=>norm(r.name))).size!==p.initial.length)return false;
 return p.targets.every(r=>validTarget(r)&&p.initial.some(z=>norm(z.name)===norm(r.name)&&!z.initial.success)&&!r.initial.success&&Number.isInteger(r.processed)&&r.processed>=0&&r.processed<=p.serial&&(r.processed===0?r.last===null:r.last&&text(r.last.direction)&&Number.isFinite(r.last.moved)&&Number.isFinite(r.last.available)&&r.last.moved>=0&&r.last.available>=r.last.moved&&r.last.available<=1000&&typeof r.last.hazard==="boolean"&&(r.last.moved===r.last.available||r.last.hazard)&&validSave(r.last.save,p.dc)&&!r.last.save.success));
}
export function compulsionEffect(a){return Array.isArray(a?.effetti_attivi)?a.effetti_attivi.find(validCompulsionEffect)??null:null;}
export function compulsionSelfPending(a){const p=compulsionEffect(a)?.compulsion,r=p?.targets.find(t=>t.self);return Boolean(r&&p.serial>r.processed&&p.directionRound<turnState(a).round);}
export function compulsionDirection(a,id,{direction,horizontal}={}){
 const rows=a.effetti_attivi??[],row=rows.find(r=>r.id===id);
 if(!validCompulsionEffect(row)||!text(direction)||horizontal!==true||row.compulsion.serial>=100)throw Error("Compulsione: indica una direzione orizzontale effettiva.");
 const p=row.compulsion,action=consumeTurnAction(a,"bonus"),next={...p,serial:p.serial+1,direction:direction.trim(),directionRound:turnState(a).round};
 return {...action,effetti_attivi:rows.map(r=>r===row?{...row,compulsion:next}:r)};
}
export function compulsionMoveSave(a,id,input={},refs=[],dynamic,catalog){
 const rows=a.effetti_attivi??[],row=rows.find(r=>r.id===id);if(!validCompulsionEffect(row))throw Error("Compulsione non attiva.");
 const p=row.compulsion,r=p.targets.find(t=>norm(t.name)===norm(input.target));
 if(!r||r.processed>=p.serial||input.serial!==p.serial||input.confirmTurn!==true||r.self&&p.directionRound>=turnState(a).round||!numeric(input.moved,0,1000)||!numeric(input.available,0,1000)||Number(input.moved)>Number(input.available)||typeof input.hazard!=="boolean"||Number(input.moved)<Number(input.available)&&!input.hazard)throw Error("Registra il movimento effettivo verso la direzione indicata nel prossimo turno; non forzare un pericolo evidente.");
 const moved=Number(input.moved),available=Number(input.available),result=save(input,p.dc);
 let turnPatch={};
 if(r.self){const ledger=walkingStatus(a,refs,dynamic,catalog);if(ledger.remaining===null||available>ledger.remaining)throw Error("Il movimento indicato supera quello disponibile sulla scheda.");turnPatch={...turnState(a),compulsionMovementSpent:round((turnState(a).compulsionMovementSpent??0)+moved)};}
 const next=result.success?null:{...r,processed:p.serial,last:{direction:p.direction,moved,available,hazard:input.hazard,save:result}};
 const targets=p.targets.flatMap(x=>x===r?next?[next]:[]:[x]),newRow={...row,compulsion:{...p,targets}};
 if(targets.length&&!validCompulsionEffect(newRow))throw Error("Registro Compulsione non riconosciuto.");
 return {turno_gioco:{...turnState(a),...turnPatch,lastCompulsionMove:{target:r.name,direction:p.direction,moved,available,hazard:input.hazard,dc:p.dc,...result}},effetti_attivi:rows.flatMap(x=>x===row?targets.length?[newRow]:[]:[x]),...(!targets.length?{prove_concentrazione:[]}:{})};
}
