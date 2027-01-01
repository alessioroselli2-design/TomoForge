import {gameClassContexts,classIncapacitated,classState} from "./classFeatures";
import {equipmentInventory,equipmentState} from "./characterEquipment";
import {actionBlock,consumeTurnAction,turnState} from "./turnActions";
import {activePolymorph} from "./shapechanger";
import {attackLedger} from "./combatActions";
import {normalizeRuleName as norm} from "./transformationState";
const int=(v,min,max)=>/^-?\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
const dist=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const empty=()=>({version:1,learned:[],inscribed:[],used:{},active:{},giant:null,giantUses:0,shieldUses:0,effects:[],growth:null});
export const runeOptions={cloud:{label:"Nube",level:3},fire:{label:"Fuoco",level:3},frost:{label:"Gelo",level:3},stone:{label:"Pietra",level:3},hill:{label:"Collina",level:7},storm:{label:"Tempesta",level:7}};
export function runeKnight(a,refs=[]){return gameClassContexts(a,refs).find(c=>c.id==="fighter"&&c.edition==="2014"&&c.level>=3&&["cavaliere runico","rune knight"].includes(c.sub))??null;}
export function runeState(a){
 const s=a.rune_gioco;if(s==null)return empty();
 if(s.version!==1||!Array.isArray(s.learned)||s.learned.length>5||s.learned.some(k=>!Object.hasOwn(runeOptions,k))||new Set(s.learned).size!==s.learned.length||!Array.isArray(s.inscribed)||s.inscribed.length>5||s.inscribed.some(r=>!s.learned.includes(r.key)&&!(Array.isArray(s.retired)&&s.retired.includes(r.key))||!text(r.item))||s.retired!==undefined&&(!Array.isArray(s.retired)||s.retired.length>5||new Set(s.retired).size!==s.retired.length||s.retired.some(k=>!Object.hasOwn(runeOptions,k)||s.learned.includes(k)||!s.inscribed.some(r=>r.key===k)))||new Set(s.inscribed.map(r=>norm(r.item))).size!==s.inscribed.length||!s.used||Object.entries(s.used).some(([k,v])=>!Object.hasOwn(runeOptions,k)||int(v,0,2)===null)||!s.active||Object.entries(s.active).some(([k,v])=>!["frost","hill","storm"].includes(k)||int(v,1,k==="frost"?100:10)===null)||s.giant!==null&&(int(s.giant.rounds,1,10)===null||typeof s.giant.room!=="boolean")||int(s.giantUses,0,6)===null||int(s.shieldUses,0,6)===null||!Array.isArray(s.effects)||s.effects.length>100||s.effects.some(r=>!text(r.target)||!["fire","stone"].includes(r.key)||int(r.rounds,1,10)===null)||s.growth!==null&&int(s.growth,3,12)===null||s.growthUnit!==undefined&&!["cm","in"].includes(s.growthUnit))throw Error("Registro Cavaliere Runico non riconosciuto.");
 return s;
}
export function runeInfo(a,refs=[]){
 const c=runeKnight(a,refs),level=int(a.livello,1,20),con=int(a.cos,1,30);if(!c||level===null||con===null)return null;
 const s=runeState(a),pb=2+Math.floor((level-1)/4);
 return {level:c.level,pb,dc:8+pb+Math.floor((con-10)/2),known:2+[7,10,15].filter(n=>c.level>=n).length,perRune:c.level>=15?2:1,giantAvailable:Math.max(0,pb-s.giantUses),shieldAvailable:Math.max(0,pb-s.shieldUses),die:c.level>=18?10:c.level>=10?8:6};
}
export function runeItems(a){
 return [...new Map([...equipmentInventory(a).map(r=>typeof r==="string"?r:r?.nome??r?.name),...Object.values(equipmentState(a)).map(r=>r.name)].filter(text).map(n=>[norm(n),n])).values()];
}
export function learnRune(a,key,refs=[]){
 const p=runeInfo(a,refs),s=runeState(a);if(!p||!Object.hasOwn(runeOptions,key)||p.level<runeOptions[key].level||s.learned.includes(key)||s.learned.length>=p.known)throw Error("Runa non disponibile o limite delle rune conosciute raggiunto.");
 return {rune_gioco:{...s,learned:[...s.learned,key]}};
}
// Only a gained Fighter level grants a replacement; levelling another
// class does not. Existing inscriptions last to the next long rest.
export function runeReplacementGrant(before,after,refs=[]){
 const old=runeKnight(before,refs),next=runeKnight(after,refs);
 return old&&next?.level===old.level+1?{runa_sostituzione_livello:next.level}:{};
}
export function runeReplacementOptions(a,refs=[]){
 const c=runeKnight(a,refs),s=runeState(a);
 if(!c||a.runa_sostituzione_livello!==c.level||!s.learned.length)return null;
 const eligible=Object.keys(runeOptions).filter(k=>runeOptions[k].level<=c.level&&!s.learned.includes(k));
 return eligible.length?{from:s.learned,to:eligible}:null;
}
export function replaceRune(a,{from,to}={},refs=[]){
 const p=runeReplacementOptions(a,refs),s=runeState(a);
 if(!p?.from.includes(from)||!p.to.includes(to))throw Error("Sostituzione di una runa non disponibile: occorre un nuovo livello da Cavaliere Runico e una scelta consentita.");
 const learned=s.learned.map(k=>k===from?to:k),retired=s.inscribed.map(r=>r.key).filter(k=>!learned.includes(k));
 return {runa_sostituzione_livello:null,rune_gioco:{...s,learned,retired}};
}
export function inscribeRunes(a,{items}={},refs=[]){
 const p=runeInfo(a,refs),s=runeState(a),owned=runeItems(a);
 if(!p||!classState(a).long||s.inscribed.length||!Array.isArray(items)||items.length!==s.learned.length||!items.length||new Set(items.map(t=>t.key)).size!==items.length||new Set(items.map(t=>norm(t.item))).size!==items.length||items.some(t=>!s.learned.includes(t.key)||!owned.some(n=>norm(n)===norm(t.item))))throw Error("Termina un riposo lungo e inscrivi una runa conosciuta per oggetto posseduto, senza duplicati.");
 return {rune_gioco:{...s,inscribed:items.map(t=>({key:t.key,item:t.item.trim()}))}};
}
export function runeCarried(a,key,refs=[]){return Boolean(runeKnight(a,refs)&&runeState(a).inscribed.some(r=>r.key===key&&runeItems(a).some(n=>norm(n)===norm(r.item))));}
export function runeAvailable(a,key,refs=[]){const p=runeInfo(a,refs);return p&&runeCarried(a,key,refs)?Math.max(0,p.perRune-(runeState(a).used[key]??0)):0;}
const able=a=>!classIncapacitated(a)&&!activePolymorph(a);
function spend(a,key,kind,refs=[]){
 const s=runeState(a);if(!able(a)||!runeAvailable(a,key,refs)||kind&&actionBlock(a,kind))throw Error("Runa, utilizzi o economia del turno non disponibili.");
 return {...(kind?consumeTurnAction(a,kind):{}),rune_gioco:{...s,used:{...s.used,[key]:(s.used[key]??0)+1}}};
}
export function runeSkillAdvantage(a,skill,refs=[]){
 const k=norm(skill);return runeCarried(a,"cloud",refs)&&["rapidita di mano","inganno"].includes(k)||runeCarried(a,"frost",refs)&&["addestrare animali","intimidire"].includes(k)||runeCarried(a,"stone",refs)&&k==="intuizione"||runeCarried(a,"storm",refs)&&k==="arcano";
}
export function runeToolExpertise(a,refs=[]){return runeCarried(a,"fire",refs);}
export function runeFrostBonus(a,refs=[]){return runeKnight(a,refs)&&runeState(a).active.frost>0&&runeCarried(a,"frost",refs)?2:0;}
export function runeHillResistance(a,refs=[]){return Boolean(runeKnight(a,refs)&&runeState(a).active.hill>0);}
export function runeGiantActive(a,refs=[]){return Boolean(runeKnight(a,refs)&&runeState(a).giant&&!activePolymorph(a));}
export function activateRune(a,key,refs=[]){
 if(!["frost","hill","storm"].includes(key)||runeState(a).active[key])throw Error("Runa attiva o non attivabile con azione bonus.");
 const p=spend(a,key,"bonus",refs);return {...p,rune_gioco:{...p.rune_gioco,active:{...p.rune_gioco.active,[key]:key==="frost"?100:10}}};
}
export function giantMight(a,{room}={},refs=[]){
 const p=runeInfo(a,refs),s=runeState(a);if(!p?.giantAvailable||!able(a)||typeof room!=="boolean"||actionBlock(a,"bonus")||s.giant)throw Error("Potenza del Gigante: azione bonus e utilizzi disponibili, spazio effettivo.");
 return {...consumeTurnAction(a,"bonus"),rune_gioco:{...s,giant:{rounds:10,room},giantUses:s.giantUses+1}};
}
export function giantDamageCandidates(a,refs=[]){return runeGiantActive(a,refs)&&!turnState(a).runeGiantDamage?attackLedger(a).map((r,index)=>({...r,index})).filter(r=>["hit","critical"].includes(r.outcome)&&r.targetCreature!==false&&!r.foregone&&!r.sunBolt&&!r.bladesongCantrip&&(r.meleeWeapon||r.rangedWeapon||["colpo senz’armi","colpo senz armi"].includes(norm(r.weapon)))&&!(r.channel==="reaction"&&r.reactionOutside)):[];}
export function giantDamage(a,{index,rolls}={},refs=[]){
 const p=runeInfo(a,refs),r=giantDamageCandidates(a,refs).find(r=>r.index===int(index,0,99)),n=r?.outcome==="critical"?2:1;
 if(!p||!r||!Array.isArray(rolls)||rolls.length!==n||rolls.some(v=>int(v,1,p.die)===null))throw Error("Potenza del Gigante: colpo effettivo nel tuo turno, dadi extra una volta.");
 return {turno_gioco:{...turnState(a),runeGiantDamage:{index:r.index,damage:rolls.reduce((sum,v)=>sum+Number(v),0),dice:n,sides:p.die}}};
}
export function giantStature(a,{rolls}={},refs=[]){
 const p=runeInfo(a,refs),s=runeState(a);if(!(p?.level>=10)||s.growth!==null||!Array.isArray(rolls)||rolls.length!==3||rolls.some(v=>int(v,1,4)===null))throw Error("Statura Torreggiante: una volta dal livello 10, 3d4 centimetri secondo il manuale italiano.");
 return {rune_gioco:{...s,growth:rolls.reduce((n,v)=>n+Number(v),0),growthUnit:"cm"}};
}
export function cloudRune(a,{attacker,original,target,distance,originalDistance,visible,hit,natural,attackBonus,ac}={},refs=[]){
 const d=int(natural,1,20),bonus=int(attackBonus,-30,99),armor=int(ac,1,99);
 if(!text(attacker)||!text(original)||!text(target)||norm(attacker)===norm(target)||norm(original)===norm(target)||!dist(distance,9)||!dist(originalDistance,9)||visible!==true||hit!==true||d===null||d===1||bonus===null||armor===null)throw Error("Runa della Nube: attacco effettivamente riuscito contro creatura visibile entro 9 m; altra creatura entro 9 m, diversa dall’aggressore, stesso tiro.");
 const p=spend(a,"cloud","reaction",refs),total=d+bonus,outcome=d===20?"critical":total>=armor?"hit":"miss";
 return {...p,rune_gioco:{...p.rune_gioco,lastCloud:{attacker:attacker.trim(),original:original.trim(),target:target.trim(),natural:d,total,outcome}}};
}
export function fireRune(a,{index,target,rolls,save}={},refs=[]){
 const p=runeInfo(a,refs),r=attackLedger(a)[Number(index)],ts=int(save,-30,99),count=r?.outcome==="critical"?4:2;
 if(!p||!r||!["hit","critical"].includes(r.outcome)||r.targetCreature===false||r.foregone||!r.weapon||norm(r.weapon)==="colpo senz’armi"||r.fireRune||!text(target)||ts===null||!Array.isArray(rolls)||rolls.length!==count||rolls.some(v=>int(v,1,6)===null))throw Error("Runa del Fuoco: colpo effettivamente riuscito con arma, danni extra e TS Forza reale.");
 const q=spend(a,"fire",null,refs),success=ts>=p.dc,event={target:target.trim(),damage:rolls.reduce((n,v)=>n+Number(v),0),dc:p.dc,save:ts,success,type:"fuoco"};
 return {...q,rune_gioco:{...q.rune_gioco,effects:success?q.rune_gioco.effects:[...q.rune_gioco.effects.filter(x=>x.key!=="fire"||norm(x.target)!==norm(target)),{key:"fire",target:target.trim(),rounds:10}],lastFire:event},turno_gioco:{...turnState(a),attacks:attackLedger(a).map((x,i)=>i===Number(index)?{...x,fireRune:event}:x)}};
}
export function stoneRune(a,{target,distance,visible,endTurn,save,immune}={},refs=[]){
 const p=runeInfo(a,refs),ts=int(save,-30,99);
 if(!p||!text(target)||!dist(distance,9)||visible!==true||endTurn!==true||ts===null||typeof immune!=="boolean")throw Error("Runa della Pietra: creatura visibile entro 9 m alla fine del suo turno, TS Saggezza.");
 const q=spend(a,"stone","reaction",refs),success=immune||ts>=p.dc;
 return {...q,rune_gioco:{...q.rune_gioco,effects:success?q.rune_gioco.effects:[...q.rune_gioco.effects.filter(x=>x.key!=="stone"||norm(x.target)!==norm(target)),{key:"stone",target:target.trim(),rounds:10}],lastStone:{target:target.trim(),save:ts,dc:p.dc,success}}};
}
export function runeEffectEvent(a,{key,target,event,save,rolls,turnOwner}={},refs=[]){
 const p=runeInfo(a,refs),s=runeState(a),r=s.effects.find(x=>x.key===key&&norm(x.target)===norm(target));
 if(!p||!r||!text(turnOwner)||norm(turnOwner)!==norm(target)||!["start","end"].includes(event)||key==="stone"&&event==="start")throw Error("Effetto Runico attivo e turno effettivo della creatura.");
 const mark=turnState(a).round+":"+norm(turnOwner)+":"+event;
 if((event==="start"?r.lastStart:r.lastEnd)===mark)throw Error("Evento già registrato.");
 if(event==="start"){
  if(!Array.isArray(rolls)||rolls.length!==2||rolls.some(v=>int(v,1,6)===null))throw Error("Registra due d6 da fuoco all’inizio del turno.");
  return {rune_gioco:{...s,effects:s.effects.map(x=>x===r?{...x,lastStart:mark}:x),lastEffect:{key,target:r.target,damage:rolls.reduce((n,v)=>n+Number(v),0)}}};
 }
 const ts=int(save,-30,99);if(ts===null)throw Error("Registra il nuovo TS effettivo.");
 return {rune_gioco:{...s,effects:ts>=p.dc?s.effects.filter(x=>x!==r):s.effects.map(x=>x===r?{...x,lastEnd:mark}:x),lastEffect:{key,target:r.target,save:ts,dc:p.dc,success:ts>=p.dc}}};
}
export function stormRuneReaction(a,{target,distance,visible,kind,mode,pending,original,extra,opposite}={},refs=[]){
 const s=runeState(a),first=int(original,1,20),second=int(extra,1,20);
 if(!s.active.storm||!runeCarried(a,"storm",refs)||!able(a)||actionBlock(a,"reaction")||!text(target)||!dist(distance,18)||visible!==true||!["attack","check","save"].includes(kind)||!["advantage","disadvantage"].includes(mode)||pending!==true||first===null||typeof opposite!=="boolean"||!opposite&&second===null)throw Error("Runa della Tempesta attiva: creatura visibile entro 18 m, tiro effettivo e reazione disponibile.");
 const natural=opposite?first:mode==="advantage"?Math.max(first,second):Math.min(first,second);
 return {...consumeTurnAction(a,"reaction"),rune_gioco:{...s,lastStorm:{target:target.trim(),kind,mode:opposite?"normal":mode,natural}}};
}
export function runicShield(a,{target,distance,visible,other,hit,newRoll,modifier,ac}={},refs=[]){
 const p=runeInfo(a,refs),s=runeState(a),d=int(newRoll,1,20),bonus=int(modifier,-30,99),armor=int(ac,1,99);
 if(!(p?.level>=7)||!p.shieldAvailable||!able(a)||actionBlock(a,"reaction")||!text(target)||!dist(distance,18)||visible!==true||other!==true||hit!==true||d===null||bonus===null||armor===null)throw Error("Scudo Runico: altra creatura visibile entro 18 m colpita, nuovo d20 obbligatorio per l’aggressore.");
 const total=d+bonus,outcome=d===1?"miss":d===20?"critical":total>=armor?"hit":"miss";
 return {...consumeTurnAction(a,"reaction"),rune_gioco:{...s,shieldUses:s.shieldUses+1,lastShield:{target:target.trim(),natural:d,total,outcome}}};
}
export function elapseRunes(a,rounds,rest=""){
 if(a.rune_gioco==null)return {};
 const s=runeState(a),active=Object.fromEntries(Object.entries(s.active).filter(([,v])=>v>rounds).map(([k,v])=>[k,v-rounds]));
 return {rune_gioco:{...s,active,giant:s.giant&&s.giant.rounds>rounds?{...s.giant,rounds:s.giant.rounds-rounds}:null,effects:s.effects.filter(r=>r.rounds>rounds).map(r=>({...r,rounds:r.rounds-rounds})),...(rest?{used:{}}:{}),...(rest==="lungo"?{inscribed:[],retired:[],giantUses:0,shieldUses:0}:{})}};
}
