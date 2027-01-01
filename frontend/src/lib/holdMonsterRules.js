import {normalizeRuleName as norm} from "./transformationState";
import {reviewedSpellCandidates,verifiedSpellMechanics} from "./verifiedSpellMechanics";
import {gameRuleset,turnState} from "./turnActions";
import {spellClassCandidates} from "./classFeatures";
import {invocationSpell} from "./warlockInvocations";
const names=new Set(["blocca mostri","hold monster"]);
const types=["celestiale","immondo","elementale"];
const text=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
const total=v=>typeof v!=="boolean"&&String(v??"").trim()!==""&&Number.isInteger(Number(v))&&Number(v)>=-20&&Number(v)<=100;
const distance=(v,max)=>typeof v!=="boolean"&&String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
function saveResult(input,dc){
 if(!input||typeof input.immune!=="boolean"||typeof input.legendaryResistance!=="boolean")throw Error("Indica l’immunità o il tiro salvezza effettivo.");
 if(input.immune){if(input.legendaryResistance||String(input.total??"").trim()!=="")throw Error("Una creatura immune non effettua il tiro.");return {total:null,immune:true,legendaryResistance:false,success:true};}
 if(!total(input.total)||input.legendaryResistance&&Number(input.total)>=dc)throw Error("Registra il totale di Saggezza effettivo; Resistenza Leggendaria soltanto su un fallimento.");
 return {total:Number(input.total),immune:false,legendaryResistance:input.legendaryResistance,success:input.legendaryResistance||Number(input.total)>=dc};
}
export function holdMonsterPlan(a,card,options={}){
 if(options.invocation!==true||invocationSpell(a,card,options.sourceRefs)?.key!=="chains-carceri")return null;
 const mechanics=verifiedSpellMechanics(card,options.catalog),p=mechanics?.attributes??{},t=options.invocationTarget,save=options.holdMonsterSave;
 if(gameRuleset(a,options.sourceRefs)!=="2014"||!reviewedSpellCandidates(card,options.catalog).length||!names.has(norm(card.name))||!/^5(?:\s*°)?(?:\s*livello)?$/.test(String(p.livello??"").trim()))throw Error("Blocca Mostri: fonte o edizione non verificata.");
 const dc=spellClassCandidates(a,mechanics,5,options).find(c=>c.id==="warlock")?.dc,range=options.metamagic==="distant"?54:27;
 if(!Number.isInteger(dc)||!t||!text(t.name)||!types.includes(t.kind)||t.visible!==true||t.inRange!==true||!distance(save?.distance,range))throw Error("Catene di Carceri: creatura valida, visibile e distanza effettiva entro "+range+" m.");
 const result=saveResult(save,dc);
 return {version:1,target:t.name.trim(),targetType:t.kind,dc,initial:result,turn:0,last:null};
}
export function validHoldMonsterEffect(row){
 const p=row?.hold_monster;
 const result=r=>r&&typeof r.immune==="boolean"&&typeof r.legendaryResistance==="boolean"&&typeof r.success==="boolean"&&(r.immune?r.total===null&&!r.legendaryResistance&&r.success:Number.isInteger(r.total)&&r.total>=-20&&r.total<=100&&(!r.legendaryResistance||r.total<p.dc)&&r.success===(r.legendaryResistance||r.total>=p.dc));
 return row?.kind==="spell"&&names.has(norm(row.name))&&row.concentration===true&&row.mode==="rounds"&&Number.isInteger(row.remaining_rounds)&&row.remaining_rounds>0&&row.remaining_rounds<=20&&p?.version===1&&text(p.target)&&types.includes(p.targetType)&&Number.isInteger(p.dc)&&p.dc>=1&&p.dc<=40&&result(p.initial)&&!p.initial.success&&Number.isInteger(p.turn)&&p.turn>=0&&p.turn<=100&&(p.turn===0?p.last===null:result(p.last)&&!p.last.success);
}
export function heldMonster(a,target){
 const rows=a?.effetti_attivi;
 return Array.isArray(rows)?rows.find(r=>validHoldMonsterEffect(r)&&(!target||norm(r.hold_monster.target)===norm(target)))??null:null;
}
export function heldMonsterNames(a){return (Array.isArray(a?.effetti_attivi)?a.effetti_attivi:[]).filter(validHoldMonsterEffect).map(r=>r.hold_monster.target);}
export function heldMonsterCritical(a,target,d,outcome){
 return ["hit","critical"].includes(outcome)&&text(target)&&Boolean(heldMonster(a,target))&&distance(d,1.5)?"critical":outcome;
}
export function heldMonsterEndTurn(a,id,input={}){
 const rows=a.effetti_attivi??[],row=rows.find(r=>r.id===id);if(!validHoldMonsterEffect(row))throw Error("Catene di Carceri non attive.");
 const p=row.hold_monster;
 if(input.confirmEndTurn!==true||!Number.isInteger(input.turn)||input.turn!==p.turn+1||input.turn>100)throw Error("Registra la fine effettiva del prossimo turno della creatura.");
 const r=saveResult(input,p.dc);
 if(r.success)return {effetti_attivi:rows.filter(x=>x!==row),prove_concentrazione:[],turno_gioco:{...turnState(a),lastHoldMonsterSave:{target:p.target,dc:p.dc,turn:input.turn,...r}}};
 return {effetti_attivi:rows.map(x=>x===row?{...row,hold_monster:{...p,turn:input.turn,last:r}}:x),turno_gioco:{...turnState(a),lastHoldMonsterSave:{target:p.target,dc:p.dc,turn:input.turn,...r}}};
}

export function heldWeaponTarget(a,input={}){if(!input.heldTarget)return null;const p=heldMonster(a,input.heldTarget)?.hold_monster;if(!p||input.targetCreature===false||!distance(input.heldDistance,1000))throw Error("Scegli una creatura paralizzata e la distanza effettiva dell’attacco.");const named=[input.monkStunnedTarget,input.horizonTarget,input.scoutTarget,input.hunterTarget,input.slayerTarget,input.mobileTarget,input.damageFeatTarget,input.hexTarget,input.foeSlayer?.target,input.favoredFoe?.target,input.rangerRider?.target].filter(Boolean);if(named.some(n=>norm(n)!==norm(p.target)))throw Error("I privilegi devono riferirsi alla stessa creatura effettivamente attaccata.");return {target:p.target,distance:Number(input.heldDistance)};}
