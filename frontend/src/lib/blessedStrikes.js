import {clericDomain} from "./clericDomainRules";
import {classIncapacitated} from "./classFeatures";
import {attackLedger} from "./combatActions";
import {turnState} from "./turnActions";
import {activePolymorph} from "./shapechanger";
import {reviewedSpellCandidates} from "./verifiedSpellMechanics";
import {normalizeRuleName as norm} from "./transformationState";

const text=(v,max=100)=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=max;
const int=(v,min,max)=>typeof v==="number"&&Number.isInteger(v)&&v>=min&&v<=max;
const number=(v,min,max)=>["string","number"].includes(typeof v)&&String(v).trim()!==""&&int(Number(v),min,max);
export const blessedStrikesEnabled=a=>a.colpi_benedetti_gioco===true;
const eligible=(a,refs)=>clericDomain(a,refs)?.level>=8;
export function blessedStrikesChoose(a,refs=[]){
 if(!eligible(a,refs)||blessedStrikesEnabled(a)||a.colpi_benedetti_gioco!==undefined&&a.colpi_benedetti_gioco!==false||attackLedger(a).length>0||turnState(a).lastSpellDamage||turnState(a).lastTwinnedSaveDamage)throw Error("Colpi Benedetti: scegli la sostituzione del privilegio di dominio dal livello 8 da Chierico, prima di registrare i danni del turno.");
 return {colpi_benedetti_gioco:true};
}
export function blessedCantripEvent(a,card,level,damage,beams,options={},twinned=null){
 if(!blessedStrikesEnabled(a)||!eligible(a,options.sourceRefs)||level!==0||!reviewedSpellCandidates(card,options.catalog).length||!text(options.id,200))return {};
 const rows=blessedCantripEvents(a),newRows=[];
 if(beams?.results&&norm(card.name)==="deflagrazione occulta"){
  for(const [index,b] of beams.results.entries())if(b.outcome!=="miss"&&b.force+b.necrotic>0)newRows.push({id:options.id+":"+index,name:card.name,target:b.name,total:b.force+b.necrotic});
 }else if(twinned?.targets){
  for(const [index,r] of twinned.targets.entries())if(r.damage>0)newRows.push({id:options.id+":"+index,name:card.name,target:r.name,total:r.damage});
 }else if(damage?.total>0&&damage.outcome!=="miss")newRows.push({id:options.id,name:card.name,target:null,total:damage.total});
 if(!newRows.length)return {};
 if(rows.length+newRows.length>24||newRows.some(r=>rows.some(x=>x.id===r.id)))throw Error("Registro dei trucchetti di Colpi Benedetti non valido.");
 return {turno_gioco:{...turnState(a),blessedCantripEvents:[...rows,...newRows]}};
}
export function blessedCantripEvents(a){
 const rows=turnState(a).blessedCantripEvents??[];
 if(!Array.isArray(rows)||rows.length>24||rows.some(r=>!r||!text(r.id,210)||!text(r.name,200)||r.target!==null&&!text(r.target)||!int(r.total,1,9999))||new Set(rows.map(r=>r.id)).size!==rows.length)throw Error("Registro dei trucchetti di Colpi Benedetti non riconosciuto.");
 return rows;
}
export function blessedStrikeCandidates(a,refs=[]){
 if(!eligible(a,refs)||!blessedStrikesEnabled(a)||turnState(a).lastBlessedStrike||classIncapacitated(a)||activePolymorph(a))return [];
 const weapons=attackLedger(a).map((r,index)=>({...r,index})).filter(r=>r.targetCreature===true&&!r.foregone&&!r.sunBolt&&!r.bladesongCantrip&&["hit","critical"].includes(r.outcome)&&(r.meleeWeapon||r.rangedWeapon||["colpo senz’armi","colpo senz armi"].includes(norm(r.weapon))));
 return [...weapons.map(r=>({key:"weapon:"+r.index,label:r.weapon+" · #"+(r.index+1),target:null,kind:"weapon",damage:r.resolvedWeaponDamage??null})),...blessedCantripEvents(a).map((r,i)=>({key:"cantrip:"+i,label:r.name+(r.target?" · "+r.target:""),target:r.target,kind:"cantrip",damage:r.total}))];
}
export function applyBlessedStrike(a,{key,target,damage,roll}={},refs=[]){
 const hit=blessedStrikeCandidates(a,refs).find(r=>r.key===key);
 if(!hit||!text(target)||hit.target&&norm(hit.target)!==norm(target)||!number(damage,1,9999)||!number(roll,1,8))throw Error("Colpi Benedetti: creatura effettivamente danneggiata da un tuo attacco con arma o trucchetto, un d8 radioso, una sola volta prima del prossimo turno.");
 return {turno_gioco:{...turnState(a),lastBlessedStrike:{key,kind:hit.kind,target:target.trim(),triggerDamage:Number(damage),damage:Number(roll),type:"radioso"}}};
}
