import {gameClassContexts,classIncapacitated} from "./classFeatures";
import {reviewedSpellCandidates,verifiedSpellMechanics} from "./verifiedSpellMechanics";
import {normalizeRuleName as norm} from "./transformationState";
import {actionBlock,consumeTurnAction,turnState} from "./turnActions";

const names=["animare morti","animare i morti","animare non morti","animate dead"];
const validName=v=>typeof v==="string"&&v.trim()&&v.length<=100;
const int=(v,min,max)=>/^\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const duration=14400;
const profiles={skeleton:{label:"Scheletro",hp:13,ac:13,damage:2,attack:4},zombie:{label:"Zombie",hp:22,ac:8,damage:1,attack:3}};
export const animateDeadProfiles=profiles;
export function thrallWizard(a,refs=[]){
 return gameClassContexts(a,refs).find(c=>c.id==="wizard"&&c.edition==="2014"&&c.level>=6&&["scuola di necromanzia","necromancy","school of necromancy"].includes(c.sub))??null;
}
export function animateDeadReference(card,catalog){
 if(!names.includes(norm(card?.name))||!reviewedSpellCandidates(card,catalog).length)return null;
 const mechanics=verifiedSpellMechanics(card,catalog),x=mechanics?.attributes??{};
 return /^(?:3)(?:\s*°)?(?:\s*livello)?$/.test(String(x.livello??"").trim().toLowerCase())&&["necromanzia","necromancy"].includes(norm(x.scuola))&&/^(?:1|un[oa]?|one)\s+(?:minuto|minute|min\.?)(?:\s*)$/.test(norm(x.tempo_lancio))&&/^(?:istantane[ao]|instantaneous)$/.test(norm(x.durata))?mechanics:null;
}
export function animateDeadPlan(a,card,castLevel,{catalog,sourceRefs=[]}={}){
 const contexts=gameClassContexts(a,sourceRefs),wizard=thrallWizard(a,sourceRefs);
 if(!contexts.length||contexts.some(c=>c.edition!=="2014")||!animateDeadReference(card,catalog)||!Number.isInteger(castLevel)||castLevel<3||castLevel>9)return null;
 const total=contexts.reduce((n,c)=>n+c.level,0);
 return {create:1+2*(castLevel-3)+(wizard?1:0),renew:4+2*(castLevel-3),hpBonus:wizard?.level??0,damageBonus:wizard?2+Math.floor((total-1)/4):0,level:castLevel};
}
export function thrallState(a={}){
 const s=a.servitori_non_morti_gioco;
 if(s==null)return {version:1,rows:[]};
 if(s.version!==1||!Array.isArray(s.rows)||s.rows.length>200||new Set(s.rows.map(r=>norm(r?.name))).size!==s.rows.length||s.rows.some(r=>!r||!validName(r.name)||!Object.hasOwn(profiles,r.kind)||!Number.isInteger(r.remaining)||r.remaining<0||r.remaining>duration||!Number.isInteger(r.hpBonus)||r.hpBonus<0||r.hpBonus>20||!Number.isInteger(r.baseHP)||r.baseHP<1||r.baseHP>999||!Number.isInteger(r.current)||r.current<0||r.current>r.baseHP+r.hpBonus||!Number.isInteger(r.damageBonus)||r.damageBonus<0||r.damageBonus>6||typeof r.command!=="string"||r.command.length>160||r.fortitude!==undefined&&(!Number.isInteger(r.fortitude?.dc)||r.fortitude.dc<6||r.fortitude.dc>10004||!Number.isInteger(r.fortitude.total)||r.fortitude.total<-9||r.fortitude.total>50||r.fortitude.success!==(r.fortitude.total>=r.fortitude.dc))))throw Error("Registro dei non morti animati non riconosciuto.");
 return s;
}
const patch=rows=>({servitori_non_morti_gioco:{version:1,rows}});
export function elapseThralls(a,rounds){
 if(a.servitori_non_morti_gioco==null)return {};
 if(!Number.isInteger(rounds)||rounds<0)throw Error("Tempo trascorso non valido.");
 const s=thrallState(a);
 return patch(s.rows.map(r=>({...r,remaining:Math.max(0,r.remaining-rounds),command:r.remaining>rounds?r.command:""})));
}
export function resolveAnimateDead(a,card,castLevel,options={}){
 const plan=animateDeadPlan(a,card,castLevel,options),input=options.animateDead;
 if(!input){if(plan)throw Error("Scegli il tipo di lancio e i bersagli effettivi di Animare Morti.");return null;}
 if(!plan)throw Error("Incantesimo Animare Morti non verificato.");
 const s=thrallState(a);
 if(input.mode==="create"){
  const targets=input.targets;
  if(!Array.isArray(targets)||!targets.length||targets.length>plan.create||targets.some(r=>!validName(r?.name)||!Object.hasOwn(profiles,r?.kind)||r.inRange!==true||(r.baseHP!==undefined&&r.baseHP!==""&&int(r.baseHP,1,999)===null))||new Set(targets.map(r=>norm(r.name))).size!==targets.length||targets.some(t=>s.rows.some(r=>norm(r.name)===norm(t.name)))||s.rows.length+targets.length>200)throw Error("Registra resti distinti di umanoidi effettivamente disponibili entro 3 m, fino al massimo del lancio.");
  const rows=targets.map(t=>{const baseHP=int(t.baseHP,1,999)??profiles[t.kind].hp;return {name:t.name.trim(),kind:t.kind,remaining:duration,hpBonus:plan.hpBonus,baseHP,current:baseHP+plan.hpBonus,damageBonus:plan.damageBonus,command:""};});
  return patch([...s.rows,...rows]);
 }
 if(input.mode==="renew"){
  const targets=input.targets;
  if(!Array.isArray(targets)||!targets.length||targets.length>plan.renew||targets.some(t=>!validName(t?.name)||t.inRange!==true)||new Set(targets.map(t=>norm(t.name))).size!==targets.length||targets.some(t=>!s.rows.some(r=>norm(r.name)===norm(t.name)&&r.remaining>0&&r.current>0)))throw Error("Seleziona non morti vivi e ancora controllati a fine lancio, entro 3 m.");
  const keys=new Set(targets.map(t=>norm(t.name)));
  return patch(s.rows.map(r=>keys.has(norm(r.name))?{...r,remaining:duration}:r));
 }
 throw Error("Scegli se animare nuovi resti o rinnovare il controllo.");
}
export function thrallCommand(a,targets,command){
 const s=thrallState(a),text=String(command??"").trim();
 if(classIncapacitated(a)||actionBlock(a,"bonus")||!text||text.length>160||!Array.isArray(targets)||!targets.length||new Set(targets.map(t=>norm(t?.name))).size!==targets.length||targets.some(t=>!validName(t?.name)||t.inRange!==true||!s.rows.some(r=>norm(r.name)===norm(t.name)&&r.current>0&&r.remaining>0)))throw Error("Serve un’azione bonus, un ordine e creature controllate entro 18 m.");
 const keys=new Set(targets.map(t=>norm(t.name)));
 return {...consumeTurnAction(a,"bonus"),...patch(s.rows.map(r=>keys.has(norm(r.name))?{...r,command:text}:r))};
}
export function thrallVitals(a,name,operation,amount,input={}){
 const s=thrallState(a),r=s.rows.find(r=>norm(r.name)===norm(name)),n=int(amount,1,9999);
 if(!r||n===null||!["damage","heal"].includes(operation)||r.current===0)throw Error("Non morto o quantità di PF non valida.");
 let current=Math.max(0,Math.min(r.baseHP+r.hpBonus,r.current+(operation==="heal"?n:-n))),fortitude=null;
 if(operation==="damage"&&current===0&&r.kind==="zombie"){
  if(!["radiant","critical","normal"].includes(input.kind))throw Error("Indica se il danno che porta a 0 PF è radioso, critico o nessuno dei due.");
  if(input.kind==="normal"){
   const roll=int(input.roll,1,20),modifier=int(input.modifier,-10,30);
   if(roll===null||modifier===null)throw Error("Registra il TS Costituzione effettivo per Tenacia dei Non Morti.");
   const dc=5+n,total=roll+modifier,success=total>=dc;
   fortitude={dc,total,success};if(success)current=1;
  }
 }
 return patch(s.rows.map(x=>x===r?{...x,current,...(fortitude?{fortitude}:{}),...(current===0?{command:""}:{})}:x));
}
export function removeThrall(a,name){
 const s=thrallState(a);
 if(!s.rows.some(r=>norm(r.name)===norm(name)))throw Error("Non morto non registrato.");
 return patch(s.rows.filter(r=>norm(r.name)!==norm(name)));
}
export function thrallDamageBonus(a,r){
 if(!r.damageBonus)return 0;
 const levels=gameClassContexts(a).reduce((n,c)=>n+c.level,0);
 return levels>=1&&levels<=20?2+Math.floor((levels-1)/4):r.damageBonus;
}
// Only an actual weapon hit on the creature's own turn. The hit and any
// resistance are external facts; this calculation does not write enemy HP.
export function thrallDamage(a,name,input={}){
 const r=thrallState(a).rows.find(r=>norm(r.name)===norm(name));
 if(!r||!r.remaining||!r.current||!["hit","critical"].includes(input.outcome)||!Array.isArray(input.rolls)||input.rolls.length!==(input.outcome==="critical"?2:1)||input.rolls.some(v=>int(v,1,6)===null))throw Error("Registra i d6 effettivi di un attacco con arma a segno del non morto controllato.");
 return input.rolls.reduce((n,r)=>n+Number(r),0)+profiles[r.kind].damage+thrallDamageBonus(a,r);
}
