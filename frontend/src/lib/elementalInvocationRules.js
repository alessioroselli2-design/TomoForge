import {normalizeRuleName as norm} from './transformationState';
import {turnState} from './turnActions';
// 2014 Conjure Elemental: https://www.dndbeyond.com/sources/dnd/basic-rules-2014/spells#ConjureElemental
const elements=['aria','terra','fuoco','acqua'];
const text=x=>typeof x==='string'&&x.trim()!==''&&x.trim().length<=100;
const number=(x,min,max)=>typeof x!=='boolean'&&String(x??'').trim()!==''&&Number.isFinite(Number(x))&&Number(x)>=min&&Number(x)<=max;
const integer=(x,min,max)=>number(x,min,max)&&Number.isInteger(Number(x));
export function elementalInitial(input,range=27){
 if(!input||!elements.includes(input.element)||!number(input.areaDistance,0,range)||!number(input.cube,3,1000)||!number(input.appearDistance,0,3)||input.unoccupied!==true||input.appropriate!==true||!integer(input.initiative,-10,50))throw Error('Servitori del Caos: verifica elemento in un cubo di almeno 3 m in gittata, spazio libero entro 3 m dalla zona, creatura appropriata e iniziativa effettiva.');
 return {version:1,element:input.element,range,areaDistance:Number(input.areaDistance),cube:Number(input.cube),appearDistance:Number(input.appearDistance),initiative:Number(input.initiative),elapsed:0,command:null,lastTurn:null};
}
const validHit=r=>r&&text(r.target)&&integer(r.natural,1,20)&&integer(r.modifier,-20,50)&&integer(r.ac,0,100)&&integer(r.damage,0,9999)&&typeof r.hit==='boolean'&&r.hit===(r.natural===20||r.natural!==1&&r.natural+r.modifier>=r.ac)&&(r.hit||r.damage===0);
const validTurn=t=>t===null||t&&integer(t.round,1,999999)&&['command','defend','hostile','idle'].includes(t.mode)&&number(t.moved,0,1000)&&text(t.event)&&Array.isArray(t.attacks)&&t.attacks.length<=20&&t.attacks.every(validHit)&&(t.mode!=='idle'||t.attacks.length===0);
export function validElementalRecord(r){const e=r?.elemental;if(e===undefined)return true;return r.key==='elemental'&&r.slotLevel===5&&r.cr!==null&&r.cr<=5&&e?.version===1&&elements.includes(e.element)&&[27,54].includes(e.range)&&number(e.areaDistance,0,e.range)&&number(e.cube,3,1000)&&number(e.appearDistance,0,3)&&integer(e.initiative,-10,50)&&integer(e.elapsed,0,5256000)&&(e.command===null||e.command&&text(e.command.text)&&integer(e.command.round,1,999999))&&validTurn(e.lastTurn);}
export function elementalStatus(a,r){if(!r.elemental)return null;return (a.effetti_attivi??[]).some(e=>e.id===r.castId)?'active':r.elemental.elapsed>=600?'ended':'hostile';}
export function elementalCommandPlan(a,r,input){
 if(elementalStatus(a,r)!=='active'||!text(input?.text)||input?.spoken!==true||input.heard!==true)throw Error('Comando verbale effettivamente udito, soltanto mentre l’elementale è sotto controllo. Non costa un’azione.');
 return {...r,elemental:{...r.elemental,command:{text:input.text.trim(),round:turnState(a).round}}};
}
export function elementalTurnPlan(a,r,input){
 const state=elementalStatus(a,r),e=r.elemental,round=turnState(a).round;
 if(!e||!['active','hostile'].includes(state)||r.hp===0||r.remaining===0||e.lastTurn?.round===round||input?.confirmTurn!==true||!number(input.moved,0,1000)||!text(input.event)||!Array.isArray(input.attacks)||input.attacks.length>20)throw Error('Registra il turno indipendente reale dell’elementale, una volta per round.');
 if(state==='hostile'?input.mode!=='hostile':!['command','defend','idle'].includes(input.mode)||input.mode==='command'&&!e.command)throw Error('Senza comando l’elementale può solo difendersi o restare inattivo; se ostile agisce sotto il DM.');
 if(input.mode==='idle'&&(input.attacks.length||Number(input.moved)!==0)||input.mode==='defend'&&input.defense!==true)throw Error('Conferma autodifesa da creatura ostile o nessun movimento/attacco.');
 const attacks=input.attacks.map(x=>{if(!text(x?.target)||!integer(x.natural,1,20)||!integer(x.modifier,-20,50)||!integer(x.ac,0,100)||!integer(x.damage,0,9999))throw Error('Registra d20, modificatore del mostro, CA e danno effettivo dopo difese.');const natural=Number(x.natural),modifier=Number(x.modifier),ac=Number(x.ac),damage=Number(x.damage),hit=natural===20||natural!==1&&natural+modifier>=ac;if(!hit&&damage!==0)throw Error('Un attacco mancato non applica danno al bersaglio.');return {target:x.target.trim(),natural,modifier,ac,damage,hit};});
 return {...r,elemental:{...e,lastTurn:{round,mode:input.mode,moved:Number(input.moved),event:input.event.trim(),attacks}}};
}
