import {gameClassContexts,classIncapacitated} from "./classFeatures";
import {reviewedSpellCandidates,verifiedSpellMechanics} from "./verifiedSpellMechanics";
import {normalizeRuleName as norm} from "./transformationState";
import {actionBlock,consumeTurnAction,turnState} from "./turnActions";

const names=["animare morti","animare i morti","animare non morti","animate dead"];
const createNames=["creare non morti","creare i non morti","create undead"];
const validName=v=>typeof v==="string"&&v.trim()&&v.length<=100;
const int=(v,min,max)=>/^[+-]?\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const duration=14400;
const profiles={
 skeleton:{label:"Scheletro",hp:13,ac:13,damage:2,attack:4,source:"animate"},
 zombie:{label:"Zombie",hp:22,ac:8,damage:1,attack:3,source:"animate"},
 ghoul:{label:"Ghoul",hp:22,ac:12,source:"create"},
 ghast:{label:"Ghast",hp:36,ac:13,source:"create"},
 wight:{label:"Wight",hp:45,ac:14,source:"create"},
 mummy:{label:"Mummia",hp:58,ac:11,source:"create"}
};
const attacks={
 skeleton:[{id:"sword",label:"Spada corta",attack:4,dice:[[1,6,"perforante",2]]},{id:"bow",label:"Arco corto",attack:4,dice:[[1,6,"perforante",2]]}],
 zombie:[{id:"slam",label:"Schianto",attack:3,dice:[[1,6,"contundente",1]]}],
 ghoul:[{id:"bite",label:"Morso",attack:2,dice:[[2,6,"perforante",2]]},{id:"claws",label:"Artigli",attack:4,dice:[[2,4,"tagliente",2]],note:"TS Costituzione CD 10 contro paralisi (eccetto elfi e non morti)."}],
 ghast:[{id:"bite",label:"Morso",attack:3,dice:[[2,8,"perforante",3]]},{id:"claws",label:"Artigli",attack:5,dice:[[2,6,"tagliente",3]],note:"TS Costituzione CD 10 contro paralisi (eccetto non morti)."}],
 wight:[{id:"sword",label:"Spada lunga",attack:4,dice:[[1,8,"tagliente",2]]},{id:"twohand",label:"Spada lunga a due mani",attack:4,dice:[[1,10,"tagliente",2]]},{id:"bow",label:"Arco lungo",attack:4,dice:[[1,8,"perforante",2]]},{id:"drain",label:"Risucchio di vita",attack:4,dice:[[1,6,"necrotico",2]],note:"TS Costituzione CD 13 per evitare riduzione dei PF massimi."}],
 mummy:[{id:"fist",label:"Pugno putrescente",attack:5,dice:[[2,6,"contundente",3],[3,6,"necrotico",0]],note:"TS Costituzione CD 12 per evitare la maledizione."}]
};
export const thrallAttackProfiles=kind=>attacks[kind]??[];
export const thrallSource=r=>r?.source??profiles[r?.kind]?.source;
export const thrallCommandRange=r=>thrallSource(r)==="create"?36:18;
export const animateDeadProfiles=profiles;
export function thrallWizard(a,refs=[]){
 return gameClassContexts(a,refs).find(c=>c.id==="wizard"&&c.edition==="2014"&&c.level>=6&&["scuola di necromanzia","necromancy","school of necromancy"].includes(c.sub))??null;
}
function verifiedCreationReference(card,catalog,source){
 if(!(source==="animate"?names:createNames).includes(norm(card?.name))||!reviewedSpellCandidates(card,catalog).length)return null;
 const mechanics=verifiedSpellMechanics(card,catalog),x=mechanics?.attributes??{},expected=source==="animate"?3:6;
 return new RegExp("^"+expected+"(?:\\s*°)?(?:\\s*livello)?$").test(String(x.livello??"").trim().toLowerCase())&&["necromanzia","necromancy"].includes(norm(x.scuola))&&/^(?:1|un[oa]?|one)\s+(?:minuto|minute|min\.?)(?:\s*)$/.test(norm(x.tempo_lancio))&&/^(?:istantane[ao]|instantaneous)$/.test(norm(x.durata))?mechanics:null;
}
export function animateDeadReference(card,catalog){return verifiedCreationReference(card,catalog,"animate");}
export function animateDeadPlan(a,card,castLevel,options={}){
 const plan=undeadCreationPlan(a,card,castLevel,options);
 return plan?.source==="animate"?plan:null;
}
export function undeadCreationPlan(a,card,castLevel,{catalog,sourceRefs=[]}={}){
 const contexts=gameClassContexts(a,sourceRefs),wizard=thrallWizard(a,sourceRefs);
 if(!contexts.length||contexts.some(c=>c.edition!=="2014")||!Number.isInteger(castLevel)||castLevel>9)return null;
 const source=animateDeadReference(card,catalog)?"animate":verifiedCreationReference(card,catalog,"create")?"create":null;
 if(!source||castLevel<(source==="animate"?3:6))return null;
 const total=contexts.reduce((n,c)=>n+c.level,0),base={source,hpBonus:wizard?.level??0,damageBonus:wizard?2+Math.floor((total-1)/4):0,level:castLevel};
 if(source==="animate")return {...base,create:1+2*(castLevel-3)+(wizard?1:0),renew:4+2*(castLevel-3),groups:[{kinds:["skeleton","zombie"],max:1+2*(castLevel-3)+(wizard?1:0)}]};
 const groups=[{kinds:["ghoul"],max:castLevel-3},...(castLevel>=8?[{kinds:["ghast","wight"],max:castLevel-6}]:[]),...(castLevel===9?[{kinds:["mummy"],max:2}]:[])];
 return {...base,create:groups[0].max,renew:groups[0].max,groups};
}
export function thrallState(a={}){
 const s=a.servitori_non_morti_gioco;
 if(s==null)return {version:1,rows:[]};
 if(s.version!==1||!Array.isArray(s.rows)||s.rows.length>200||new Set(s.rows.map(r=>norm(r?.name))).size!==s.rows.length||s.rows.some(r=>!r||!validName(r.name)||!Object.hasOwn(profiles,r.kind)||r.source!==undefined&&r.source!==profiles[r.kind].source||!Number.isInteger(r.remaining)||r.remaining<0||r.remaining>duration||!Number.isInteger(r.hpBonus)||r.hpBonus<0||r.hpBonus>20||!Number.isInteger(r.baseHP)||r.baseHP<1||r.baseHP>999||!Number.isInteger(r.current)||r.current<0||r.current>r.baseHP+r.hpBonus||!Number.isInteger(r.damageBonus)||r.damageBonus<0||r.damageBonus>6||typeof r.command!=="string"||r.command.length>160||r.attackRound!==undefined&&(!Number.isInteger(r.attackRound)||r.attackRound<1||r.attackRound>999999)||r.lastAttack!==undefined&&!validThrallAttackEvent(r.lastAttack,r.attackRound)||r.lastIncoming!==undefined&&!validThrallIncoming(r.lastIncoming)||r.fortitude!==undefined&&(!Number.isInteger(r.fortitude?.dc)||r.fortitude.dc<6||r.fortitude.dc>10004||!Number.isInteger(r.fortitude.total)||r.fortitude.total<-9||r.fortitude.total>50||r.fortitude.success!==(r.fortitude.total>=r.fortitude.dc))))throw Error("Registro dei non morti animati non riconosciuto.");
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
 const plan=undeadCreationPlan(a,card,castLevel,options),input=options.animateDead;
 if(!input){if(plan)throw Error("Scegli il tipo di lancio e i bersagli effettivi dell’incantesimo.");return null;}
 if(!plan)throw Error("Incantesimo di creazione non morti non verificato.");
 const s=thrallState(a);
 if(plan.source==="create"&&(input.night!==true||input.materials!==true))throw Error("Creare Non Morti richiede notte e componenti materiali effettivamente disponibili.");
 const group=plan.groups.find(g=>g.kinds.includes(input.kind))??(plan.source==="animate"?plan.groups[0]:null);
 if(!group)throw Error("Scegli un gruppo di non morti consentito dal livello effettivo del lancio.");
 if(input.mode==="create"){
  const targets=input.targets;
  if(!Array.isArray(targets)||!targets.length||targets.length>(plan.source==="animate"?plan.create:group.max)||targets.some(r=>!validName(r?.name)||!group.kinds.includes(r?.kind)||r.inRange!==true||(r.baseHP!==undefined&&r.baseHP!==""&&int(r.baseHP,1,999)===null))||new Set(targets.map(r=>norm(r.name))).size!==targets.length||targets.some(t=>s.rows.some(r=>norm(r.name)===norm(t.name)))||s.rows.length+targets.length>200)throw Error("Registra resti distinti di umanoidi effettivamente disponibili entro 3 m, fino al massimo del lancio.");
  if(plan.source==="create"&&int(input.onyx,targets.length,999)===null)throw Error("Serve una pietra di onice nero da 150 mo per ogni cadavere.");
  const rows=targets.map(t=>{const baseHP=int(t.baseHP,1,999)??profiles[t.kind].hp;return {name:t.name.trim(),kind:t.kind,source:plan.source,remaining:duration,hpBonus:plan.hpBonus,baseHP,current:baseHP+plan.hpBonus,damageBonus:plan.damageBonus,command:""};});
  return patch([...s.rows,...rows]);
 }
 if(input.mode==="renew"){
  const targets=input.targets;
  if(!Array.isArray(targets)||!targets.length||targets.length>(plan.source==="animate"?plan.renew:group.max)||targets.some(t=>!validName(t?.name)||t.inRange!==true)||new Set(targets.map(t=>norm(t.name))).size!==targets.length||targets.some(t=>!s.rows.some(r=>norm(r.name)===norm(t.name)&&r.remaining>0&&r.current>0&&thrallSource(r)===plan.source&&group.kinds.includes(r.kind))))throw Error("Seleziona non morti vivi e ancora controllati a fine lancio, entro 3 m.");
  const keys=new Set(targets.map(t=>norm(t.name)));
  return patch(s.rows.map(r=>keys.has(norm(r.name))?{...r,remaining:duration}:r));
 }
 throw Error("Scegli se animare nuovi resti o rinnovare il controllo.");
}
export function thrallCommand(a,targets,command){
 const s=thrallState(a),text=String(command??"").trim();
 const sources=new Set((Array.isArray(targets)?targets:[]).map(t=>thrallSource(s.rows.find(r=>norm(r.name)===norm(t?.name)))));
 if(sources.size!==1||classIncapacitated(a)||actionBlock(a,"bonus")||!text||text.length>160||!Array.isArray(targets)||!targets.length||new Set(targets.map(t=>norm(t?.name))).size!==targets.length||targets.some(t=>!validName(t?.name)||t.inRange!==true||!s.rows.some(r=>norm(r.name)===norm(t.name)&&r.current>0&&r.remaining>0)))throw Error("Serve un’azione bonus, un ordine e creature controllate dallo stesso incantesimo, entro la relativa distanza.");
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
export function thrallDamageResult(a,name,input={}){
 const r=thrallState(a).rows.find(r=>norm(r.name)===norm(name)),profile=r&&(thrallAttackProfiles(r.kind).find(p=>p.id===input.attack)??(!input.attack?thrallAttackProfiles(r.kind)[0]:null));
 if(!r||!r.remaining||!r.current||!profile||!["hit","critical"].includes(input.outcome)||!Array.isArray(input.rolls))throw Error("Registra un attacco con arma effettivamente a segno del non morto controllato.");
 const multiplier=input.outcome==="critical"?2:1,bonus=thrallDamageBonus(a,r);
 const count=profile.dice.reduce((n,[c])=>n+c*multiplier,0);
 if(input.rolls.length!==count)throw Error("Registra tutti i risultati dei dadi effettivi.");
 let offset=0;
 const parts=profile.dice.map(([n,sides,type,fixed],i)=>{
  const dice=input.rolls.slice(offset,offset+n*multiplier);offset+=dice.length;
  if(dice.some(v=>int(v,1,sides)===null))throw Error("Risultati dei dadi di danno non validi.");
  return {type,total:dice.reduce((sum,d)=>sum+Number(d),0)+fixed+(i===0?bonus:0)};
 });
 return {total:parts.reduce((n,p)=>n+p.total,0),parts,note:profile.note??"",bonus};
}
export function thrallDamage(a,name,input={}){return thrallDamageResult(a,name,input).total;}

// PHB/MM 2014 standard skeleton: shortsword 1.5 m, shortbow 24/96 m;
// zombie: slam 1.5 m. The undead rolls its own d20, not the caster's.
// https://www.dndbeyond.com/monsters/17015-skeleton
const weaponRanges={skeleton:{sword:[1.5,1.5],bow:[24,96]},zombie:{slam:[1.5,1.5]}};
const thrallDefenses=["normal","resistant","immune","vulnerable","nonmagical-resistant","nonmagical-immune"];
const distance=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const damageAgainst=(n,d)=>d==="immune"||d==="nonmagical-immune"?0:d==="resistant"||d==="nonmagical-resistant"?Math.floor(n/2):d==="vulnerable"?n*2:n;
function validThrallAttackEvent(e,round){
 return e&&e.round===round&&validName(e.target)&&["sword","bow","slam"].includes(e.attack)&&["normal","advantage","disadvantage"].includes(e.rollMode)&&Number.isInteger(e.natural)&&e.natural>=1&&e.natural<=20&&Number.isInteger(e.total)&&Number.isInteger(e.ac)&&e.ac>=1&&e.ac<=104&&["hit","miss","critical"].includes(e.outcome)&&e.outcome===(e.natural===20?"critical":e.natural===1?"miss":e.total>=e.ac?"hit":"miss")&&Number.isInteger(e.raw)&&e.raw>=0&&e.raw<=100&&thrallDefenses.includes(e.defense)&&e.damage===damageAgainst(e.raw,e.defense)&&(e.outcome!=="miss"||e.raw===0);
}
export function thrallActualAttackHint(a,name,input={}){
 const row=thrallState(a).rows.find(r=>norm(r.name)===norm(name)),profile=row&&thrallAttackProfiles(row.kind).find(p=>p.id===input.attack),range=weaponRanges[row?.kind]?.[profile?.id],cover=input.cover??"none",external=input.mode??"normal";
 if(!row||!row.remaining||!row.current||!profile||!range||!validName(input.target)||!distance(input.distance,range[1])||!["none","half","three-quarters"].includes(cover)||!["normal","advantage","disadvantage"].includes(external))throw Error("Attacco del non morto: bersaglio reale in gittata, senza copertura totale.");
 const adv=external==="advantage"||input.targetCannotSee===true,dis=external==="disadvantage"||input.unseenTarget===true||profile.id==="bow"&&(Number(input.distance)>range[0]||input.adjacentThreat===true),rollMode=adv===dis?"normal":adv?"advantage":"disadvantage";
 const first=int(input.first,1,20),second=int(input.second,1,20),baseAC=int(input.ac,1,99);
 if(first===null||baseAC===null||rollMode!=="normal"&&second===null)throw Error("Registra CA e tutti i d20 effettivi del non morto.");
 const natural=rollMode==="advantage"?Math.max(first,second):rollMode==="disadvantage"?Math.min(first,second):first,total=natural+profile.attack,ac=baseAC+(cover==="half"?2:cover==="three-quarters"?5:0),outcome=natural===20?"critical":natural===1?"miss":total>=ac?"hit":"miss";
 return {row,profile,rollMode,natural,total,ac,outcome,dice:outcome==="miss"?0:profile.dice[0][0]*(outcome==="critical"?2:1),sides:profile.dice[0][1]};
}
export function recordThrallActualAttack(a,name,input={}){
 const h=thrallActualAttackHint(a,name,input),round=turnState(a).round,defense=input.defense??"normal";
 if(h.row.attackRound===round||(!h.row.command&&input.selfDefense!==true)||!thrallDefenses.includes(defense))throw Error("Serve il turno effettivo del non morto, un ordine attivo o difesa di sé, e un solo attacco per turno.");
 const raw=h.outcome==="miss"?0:thrallDamageResult(a,name,{attack:input.attack,outcome:h.outcome,rolls:input.rolls??[]}).total;
 const event={round,target:input.target.trim(),attack:input.attack,rollMode:h.rollMode,natural:h.natural,total:h.total,ac:h.ac,outcome:h.outcome,raw,defense,damage:damageAgainst(raw,defense),type:h.profile.dice[0][2]};
 return patch(thrallState(a).rows.map(r=>norm(r.name)===norm(h.row.name)?{...r,attackRound:round,lastAttack:event}:r));
}
const incomingTypes=["acido","contundente","freddo","fulmine","fuoco","forza","necrotico","perforante","psichico","radioso","tagliente","tuono","veleno"];
export const thrallIncomingTypes=incomingTypes;
function validThrallIncoming(e){return e&&Number.isInteger(e.raw)&&e.raw>=1&&e.raw<=9999&&incomingTypes.includes(e.type)&&typeof e.critical==="boolean"&&typeof e.immune==="boolean"&&typeof e.vulnerable==="boolean"&&e.damage===(e.immune?0:e.vulnerable?2*e.raw:e.raw);}
export function thrallIncomingPlan(a,name,{amount,type,critical=false}={}){
 const row=thrallState(a).rows.find(r=>norm(r.name)===norm(name)),raw=int(amount,1,9999);
 if(!row||!row.current||!["skeleton","zombie"].includes(row.kind)||raw===null||!incomingTypes.includes(type)||typeof critical!=="boolean")throw Error("Danno effettivo allo scheletro o zombie presente.");
 const immune=type==="veleno",vulnerable=row.kind==="skeleton"&&type==="contundente",damage=immune?0:vulnerable?raw*2:raw;
 if(damage>9999)throw Error("Danno risultante oltre il limite del registro.");
 return {row,raw,type,critical,immune,vulnerable,damage,fortitude:row.kind==="zombie"&&damage>=row.current&&type!=="radioso"&&!critical,dc:5+damage};
}
export function recordThrallIncoming(a,name,input={}){
 const p=thrallIncomingPlan(a,name,input),extra=int(input.extra??0,-13,27),roll=p.fortitude?int(input.roll,1,20):null;
 if(p.fortitude&&(roll===null||extra===null))throw Error("Registra il d20 e gli eventuali modificatori aggiuntivi di Tenacia dei Non Morti.");
 const hpPatch=p.damage?thrallVitals(a,name,"damage",p.damage,{kind:p.type==="radioso"?"radiant":p.critical?"critical":"normal",roll,modifier:3+(extra??0)}):{},rows=thrallState({...a,...hpPatch}).rows;
 const event={raw:p.raw,type:p.type,critical:p.critical,immune:p.immune,vulnerable:p.vulnerable,damage:p.damage};
 return patch(rows.map(r=>norm(r.name)===norm(name)?{...r,lastIncoming:event}:r));
}
