import {gameClassContexts,classIncapacitated,classFeatures,featurePool,adjustClassPool} from "./classFeatures";
import {turnState,actionBlock,consumeTurnAction} from "./turnActions";
import {normalizeRuleName as norm} from "./transformationState";
import {activePolymorph} from "./shapechanger";
import {availableSpellSlots} from "./characterLivingCards";
export const creationBard=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="bard"&&c.edition==="2014"&&["collegio della creazione","college of creation"].includes(c.sub)&&c.level>=3)??null;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.length<=100;
const int=(v,min,max)=>/^-?\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const number=(v,min,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=min&&Number(v)<=max;
const sizes=["tiny","small","medium","large","huge"];
const cha=a=>int(a.car,1,30)===null?null:Math.floor((Number(a.car)-10)/2);
const pb=a=>int(a.livello,1,20)===null?null:2+Math.floor((Number(a.livello)-1)/4);
const able=(a,refs)=>Boolean(creationBard(a,refs)&&!classIncapacitated(a)&&!activePolymorph(a));
export function creationInfo(a,id,refs=[]){const f=classFeatures(a,refs).find(r=>r.id===id);return f?{feature:f,pool:featurePool(a,f)}:null;}
export function creationLimits(a,refs=[]){
 const c=creationBard(a,refs);if(!c||cha(a)===null||pb(a)===null)return null;
 return {maxSize:c.level>=14?"huge":c.level>=6?"large":"medium",maxValue:c.level>=14?null:20*c.level,maxItems:c.level>=14?Math.max(2,cha(a)):1,rounds:600*pb(a)};
}
export function creationState(a){
 const s=a.creazione_bardo_gioco;if(s==null)return {version:1,items:[],dancer:null};
 if(s.version!==1||!Array.isArray(s.items)||s.items.length>10||new Set(s.items.map(r=>norm(r.name))).size!==s.items.length||s.items.some(r=>!text(r.name)||!sizes.includes(r.size)||!Number.isInteger(r.rounds)||r.rounds<1||r.rounds>3600)||s.dancer!==null&&(!text(s.dancer.name)||!Number.isInteger(s.dancer.rounds)||s.dancer.rounds<1||s.dancer.rounds>600||!Number.isInteger(s.dancer.hp)||s.dancer.hp<1||!Number.isInteger(s.dancer.maxHP)||s.dancer.hp>s.dancer.maxHP||s.dancer.maxHP>110))throw Error("Registro Collegio della Creazione non riconosciuto.");
 return s;
}
function pay(a,info,slot,min){
 if(!info)throw Error("Privilegio non disponibile.");
 if(info.pool.available){if(slot!=="")throw Error("Usa prima l’utilizzo gratuito.");return adjustClassPool(a,info.feature,1);}
 const chosen=availableSpellSlots(a,min).find(r=>String(r.index)===String(slot));
 if(!chosen)throw Error("Seleziona uno slot disponibile di almeno livello "+min+".");
 return {slot_incantesimi:a.slot_incantesimi.map((r,i)=>i===chosen.index?{...r,usati:chosen.used+1}:r)};
}
export function performanceCreation(a,{name,size,value,distance,nonmagical,visible,supported,slot="",replace=""}={},refs=[]){
 const s=creationState(a),limits=creationLimits(a,refs),info=creationInfo(a,"performance-creation",refs);
 if(!able(a,refs)||!limits||actionBlock(a,"action")||!text(name)||!sizes.includes(size)||sizes.indexOf(size)>sizes.indexOf(limits.maxSize)||!number(distance,0,3)||nonmagical!==true||visible!==true||supported!==true||limits.maxValue!==null&&!number(value,0,limits.maxValue))throw Error("Compimento della Creazione: oggetto non magico entro 3 m in spazio libero visibile su superficie o liquido che lo sostiene, dimensione e valore consentiti.");
 const replaced=replace&&s.items.find(r=>norm(r.name)===norm(replace));
 if(replace&&!replaced)throw Error("Scegli un oggetto creato presente.");
 const existing=limits.maxItems===1?[]:s.items.filter(r=>r!==replaced);
 if(existing.length>=limits.maxItems||existing.some(r=>norm(r.name)===norm(name))||sizes.indexOf(size)>1&&existing.some(r=>sizes.indexOf(r.size)>1))throw Error("Crescendo Creativo: rispetta il limite degli oggetti attivi; solo uno può superare la taglia Piccola. Sostituisci quello che svanisce.");
 return {...consumeTurnAction(a,"action"),...pay(a,info,slot,2),creazione_bardo_gioco:{...s,items:[...existing,{name:name.trim(),size,value:limits.maxValue===null?null:Number(value),rounds:limits.rounds}]}};
}
export function dancerStats(a,refs=[]){
 const c=creationBard(a,refs);if(!c||c.level<6||pb(a)===null||cha(a)===null)return null;
 return {ac:16,maxHP:10+5*c.level,speed:9,fly:9,hover:true,attack:pb(a)+cha(a),damageBonus:pb(a),damageDie:10,darkvision:18,immuneDamage:["veleno","psichico"],immuneConditions:["affascinato","indebolimento","avvelenato","spaventato"]};
}
export function animateCreation(a,{name,size,distance,visible,nonmagical,unworn,slot=""}={},refs=[]){
 const s=creationState(a),stats=dancerStats(a,refs),info=creationInfo(a,"animating-performance",refs);
 if(!able(a,refs)||!stats||actionBlock(a,"action")||!text(name)||!sizes.includes(size)||sizes.indexOf(size)>3||!number(distance,0,9)||visible!==true||nonmagical!==true||unworn!==true)throw Error("Creazione Animata: oggetto non magico visibile entro 9 m, non indossato né trasportato, Grande o più piccolo.");
 return {...consumeTurnAction(a,"action"),...pay(a,info,slot,3),creazione_bardo_gioco:{...s,dancer:{name:name.trim(),size,rounds:600,hp:stats.maxHP,maxHP:stats.maxHP,commandRound:null,lastActionRound:null,last:null,dance:[]}}};
}
export function dancerCommand(a,refs=[]){
 const s=creationState(a);if(!able(a,refs)||!dancerStats(a,refs)||!s.dancer||actionBlock(a,"bonus")||s.dancer.commandRound===turnState(a).round)throw Error("Comanda l’Oggetto Danzante attivo con un’azione bonus.");
 return {...consumeTurnAction(a,"bonus"),creazione_bardo_gioco:{...s,dancer:{...s.dancer,commandRound:turnState(a).round}}};
}
export function inspirationDancerCommand(a,refs=[]){
 const s=creationState(a);if(!creationBard(a,refs)||!s.dancer||s.dancer.commandRound===turnState(a).round)throw Error("Nessun Oggetto Danzante attivo da comandare con questa Ispirazione.");
 return {creazione_bardo_gioco:{...s,dancer:{...s.dancer,commandRound:turnState(a).round}}};
}
export function dancerAct(a,{kind,target,distance,roll,ca,damage=[],mode="normal",second=""}={},refs=[]){
 const s=creationState(a),d=s.dancer,stats=dancerStats(a,refs),round=turnState(a).round;
 if(!d||!stats||d.lastActionRound===round||!["dodge","dash","disengage","help","hide","search","slam","other"].includes(kind)||d.commandRound!==round&&!classIncapacitated(a)&&kind!=="dodge")throw Error("L’Oggetto Danzante agisce una volta dopo il tuo turno: Schivare salvo comando o bardo incapacitato.");
 let last={kind};
 if(kind==="slam"){
  const first=int(roll,1,20),other=int(second,1,20),armor=int(ca,1,99);
  if(!text(target)||!number(distance,0,1.5)||first===null||armor===null||!["normal","advantage","disadvantage"].includes(mode)||mode!=="normal"&&other===null)throw Error("Registra bersaglio entro 1,5 m, CA e d20 effettivo.");
  const die=mode==="advantage"?Math.max(first,other):mode==="disadvantage"?Math.min(first,other):first,total=die+stats.attack,hit=die===20||die!==1&&total>=armor,critical=die===20;
  if(!Array.isArray(damage)||damage.length!==(hit?critical?2:1:0)||damage.some(n=>int(n,1,10)===null))throw Error("Registra i dadi d10 reali solo se il colpo riesce (due al critico).");
  last={kind,target:target.trim(),die,total,hit,critical,damage:hit?damage.reduce((x,y)=>x+Number(y),stats.damageBonus):0,type:"forza"};
 }
 return {creazione_bardo_gioco:{...s,dancer:{...d,lastActionRound:round,last}}};
}
export function dancerDamage(a,{amount,type}={},refs=[]){
 const s=creationState(a),d=s.dancer,stats=dancerStats(a,refs),n=int(amount,0,9999);
 if(!d||!stats||n===null||!text(type))throw Error("Registra i danni effettivi dell’Oggetto Danzante.");
 const actual=stats.immuneDamage.includes(norm(type))?0:n,hp=Math.max(0,d.hp-actual);
 return {creazione_bardo_gioco:{...s,dancer:hp?{...d,hp}:null,lastDancerDamage:{amount:actual,hp}}};
}
export function dancerDance(a,{target,distance,change,turnOwner,turnNumber,startsTurn,speed}={},refs=[]){
 const s=creationState(a),d=s.dancer,round=turnState(a).round,n=int(turnNumber,1,999999),row=d?.dance??[];
 if(!d||!dancerStats(a,refs)||!text(target)||!text(turnOwner)||n===null||!number(distance,0,3)||!number(speed,0,300)||!["increase","decrease"].includes(change)||startsTurn!==true||row.some(r=>norm(r.target)===norm(target)&&norm(r.turnOwner)===norm(turnOwner)&&r.turnNumber===n)||row.length>=100)throw Error("Danza Irresistibile: creatura entro 3 m all’inizio del suo turno, una scelta per turno.");
 return {creazione_bardo_gioco:{...s,dancer:{...d,dance:[...row,{target:target.trim(),turnOwner:turnOwner.trim(),turnNumber:n,round,speed:Math.max(0,Number(speed)+(change==="increase"?3:-3)),change}]}}};
}
export function elapseCreation(a,rounds){
 if(a.creazione_bardo_gioco==null)return {};const s=creationState(a),d=s.dancer;
 return {creazione_bardo_gioco:{...s,items:s.items.filter(r=>r.rounds>rounds).map(r=>({...r,rounds:r.rounds-rounds})),dancer:d&&d.rounds>rounds?{...d,rounds:d.rounds-rounds,dance:d.dance.filter(r=>r.round>=turnState(a).round+rounds)}:null}};
}
export function moteResult(a,grant,kind,die,{secondDie="",targets}={},refs=[]){
 if(!grant?.creation&&!creationBard(a,refs))return {die,extra:{}};
 if(cha(a)===null||pb(a)===null)throw Error("Carisma e competenza non validi.");
 if(kind==="check"){
  const second=int(secondDie,1,grant.die);if(second===null)throw Error("Granello di Potenziale: registra il secondo dado d’Ispirazione reale.");
  return {die:Math.max(die,second),extra:{mote:{dice:[die,second]}}};
 }
 if(kind==="save")return {die,extra:{mote:{temporary:Math.max(1,die+cha(a))}}};
 if(kind==="attack"){
  const dc=8+pb(a)+cha(a);
  if(!Array.isArray(targets)||targets.length>30||new Set(targets.map(r=>norm(r.name))).size!==targets.length||targets.some(r=>!text(r.name)||!number(r.distance,0,1.5)||int(r.save,-30,99)===null))throw Error("Granello di Potenziale: indica le creature scelte entro 1,5 m dal bersaglio dell’attacco e i TS Costituzione effettivi (anche nessuna).");
  return {die,extra:{mote:{dc,targets:targets.map(r=>({name:r.name.trim(),save:Number(r.save),damage:Number(r.save)>=dc?0:die,type:"tuono"}))}}};
 }
 return {die,extra:{}};
}
