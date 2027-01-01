import {baseSavingThrowBonus} from "./checkRules";
import {clearVigorTemp} from "./vigorTempHp";
import {gameClassContexts,classIncapacitated} from "./classFeatures";
import {normalizeRuleName as norm} from "./transformationState";
import {consumeTurnAction,turnState} from "./turnActions";
import {steadyAimLocked} from "./steadyAim";
// Explorer's Guide to Wildemount, printed pp.183–185. Echoes are magical images,
// not additional creatures or turns. Positions and events are actual table facts.
const key=v=>norm(v).replace(/[^a-z0-9]+/g," ").trim();
const num=(v,max=10000)=>["string","number"].includes(typeof v)&&String(v).trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max?Number(v):null;
const int=(v,min,max)=>num(v,max)!==null&&Number.isInteger(Number(v))&&Number(v)>=min?Number(v):null;
const label=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
export const echoKnight=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="fighter"&&c.edition==="2014"&&c.level>=3&&["cavaliere dell eco","echo knight"].includes(key(c.sub)))??null;
const initial=()=>({version:1,echoes:[],unleashUsed:0,martyrUsed:false,reclaimUsed:0,avatar:null,serial:0});
export function echoState(a){
 const s=a.eco_gioco;if(s==null)return initial();
 if(s.version!==1||!Array.isArray(s.echoes)||s.echoes.length>2||s.echoes.some(r=>!r||int(r.id,1,999999)===null||num(r.distance)===null||int(r.movedRound,0,999999)===null||num(r.moved,9)===null)||new Set(s.echoes.map(r=>r.id)).size!==s.echoes.length||int(s.serial,0,999999)===null||s.echoes.some(r=>r.id>s.serial)||int(s.unleashUsed,0,10)===null||int(s.reclaimUsed,0,10)===null||typeof s.martyrUsed!=="boolean"||s.avatar!=null&&(!s.echoes.some(r=>r.id===s.avatar.id)||int(s.avatar.remaining,1,100)===null))throw Error("Registro Cavaliere dell’Eco non riconosciuto.");
 return s;
}
export function echoInfo(a,refs=[]){
 const c=echoKnight(a,refs),con=int(a.cos,1,30),level=int(a.livello,1,20);if(!c||con===null||level===null)return null;
 const mod=Math.floor((con-10)/2),max=Math.max(1,mod),state=echoState(a);
 return {level:c.level,mod,max,state,ac:14+2+Math.floor((level-1)/4),unleashAvailable:Math.max(0,max-state.unleashUsed),reclaimAvailable:Math.max(0,max-state.reclaimUsed)};
}
const requireEcho=(a,id,refs)=>{const p=echoInfo(a,refs),r=p?.state.echoes.find(r=>r.id===Number(id));if(!p||!r||classIncapacitated(a))throw Error("Eco presente e personaggio cosciente richiesti.");return {p,r};};
const statePatch=s=>({eco_gioco:s});
const avatarIds=["tf:echo-avatar-blind","tf:echo-avatar-deaf"];
// Keep these separate from real table conditions (do not remove a preexisting
// blinded/deafened condition). Conditions are synchronized only on avatar changes.
export function syncEchoAvatar(a){
 if(a.eco_gioco==null)return {};
 const s=echoState(a),rows=Array.isArray(a.effetti_attivi)?a.effetti_attivi:[];
 const base=rows.filter(r=>!avatarIds.includes(r.id));
 if(!s.avatar)return rows.length===base.length?{}:{effetti_attivi:base};
 const effects=avatarIds.map((id,i)=>({id,kind:"condition",name:i?"Assordato":"Accecato",concentration:false,mode:"rounds",remaining_rounds:s.avatar.remaining,note:"Avatar dell’Eco · sensi del proprio corpo",duration_label:"Avatar dell’Eco"}));
 if(base.length+2>50)throw Error("Limite degli effetti attivi.");
 return {effetti_attivi:[...base,...effects]};
}
const change=(a,s,other={})=>({...other,...statePatch(s),...syncEchoAvatar({...a,...other,...statePatch(s)})});
export function manifestEcho(a,{distances,visible,clear,distinct}={},refs=[]){
 const p=echoInfo(a,refs);if(!p||classIncapacitated(a)||!Array.isArray(distances)||distances.length<1||distances.length>(p.level>=18?2:1)||distances.some(v=>num(v,4.5)===null)||visible!==true||clear!==true||distances.length===2&&distinct!==true||p.state.serial+distances.length>999999)throw Error("Manifestare Eco: spazio libero visibile entro 4,5 m, azione bonus.");
 let s=p.state;const max=p.level>=18?2:1,existing=s.echoes.length+distances.length>max?[]:s.echoes;
 const echoes=[...existing,...distances.map((d,i)=>({id:s.serial+i+1,distance:Number(d),movedRound:turnState(a).round,moved:0}))];
 s={...s,echoes,serial:s.serial+distances.length,avatar:existing.some(r=>r.id===s.avatar?.id)?s.avatar:null};
 return change(a,s,consumeTurnAction(a,"bonus"));
}
export function moveEcho(a,id,{movement,distance,clear}={},refs=[]){
 const {p,r}=requireEcho(a,id,refs),round=turnState(a).round,m=num(movement,9),d=num(distance),spent=r.movedRound===round?r.moved:0;
 if(m===null||d===null||spent+m>9+1e-6||Math.abs(r.distance-d)>m+1e-6||clear!==true)throw Error("Eco: massimo 9 m per turno, spazio di arrivo libero.");
 return statePatch({...p.state,echoes:p.state.echoes.map(x=>x===r?{...x,distance:d,movedRound:round,moved:spent+m}:x)});
}
export function updateEchoDistance(a,id,{distance,casterMovement}={},refs=[]){
 const {p,r}=requireEcho(a,id,refs),d=num(distance),m=num(casterMovement);
 if(d===null||m===null||Math.abs(r.distance-d)>m+1e-6)throw Error("Indica lo spostamento effettivo del Guerriero.");
 return statePatch({...p.state,echoes:p.state.echoes.map(x=>x===r?{...x,distance:d}:x)});
}
export function swapEcho(a,id,{remaining,clear,otherDistances={}}={},refs=[]){
 const {p,r}=requireEcho(a,id,refs),budget=num(remaining);
 if(budget===null||budget<4.5||clear!==true||steadyAimLocked(a)||a.effetti_attivi?.some(x=>x.kind==="condition"&&["afferrato","afferrata","trattenuto","trattenuta","grappled","restrained"].includes(norm(x.name))))throw Error("Scambio con l’Eco: azione bonus, almeno 4,5 m di movimento disponibile.");
 const echoes=p.state.echoes.map(x=>{if(x===r)return x;const d=num(otherDistances[x.id]);if(d===null||Math.abs(x.distance-r.distance)>d+1e-6||d>x.distance+r.distance+1e-6)throw Error("Registra la nuova distanza dell’altro Eco.");return {...x,distance:d};});
 return change(a,{...p.state,echoes,lastSwap:{id:r.id,movementCost:4.5,remaining:budget-4.5,round:turnState(a).round}},consumeTurnAction(a,"bonus"));
}
export function removeEcho(a,id,{reason,damage,reclaimRolls}={},refs=[]){
 const {p,r}=requireEcho(a,id,refs);if(!["dismiss","damage","destroyed"].includes(reason)||reason==="damage"&&int(damage,1,9999)===null)throw Error("Registra la causa reale della rimozione.");
 let s={...p.state,echoes:p.state.echoes.filter(x=>x!==r),avatar:p.state.avatar?.id===r.id?null:p.state.avatar},patch=reason==="dismiss"?consumeTurnAction(a,"bonus"):{};
 if(reclaimRolls!=null){if(reason!=="damage"||p.level<15||!p.reclaimAvailable||Number(a.pf_temporanei??0)!==0||!Array.isArray(reclaimRolls)||reclaimRolls.length!==2||reclaimRolls.some(v=>int(v,1,6)===null))throw Error("Recuperare Potenziale: Eco distrutto da danni, nessun PF temporaneo e utilizzo disponibile.");
 const hp=Math.max(0,reclaimRolls.map(Number).reduce((x,y)=>x+y,0)+p.mod);s={...s,reclaimUsed:s.reclaimUsed+1,lastReclaim:hp};patch.pf_temporanei=String(hp);Object.assign(patch,clearVigorTemp(a));}
 return change(a,s,patch);
}
// A separate Echo save: do not call the character's check engine, transfer
// its conditions, or consume its own resources. Any situational modifier
// belongs to the actual Echo save, rather than the owner's own event.
export function recordEchoSave(a,id,{ability,roll,second,mode="normal",extra=0,dc}={},refs=[],dynamic){
 const {p,r}=requireEcho(a,id,refs),bonus=baseSavingThrowBonus(a,ability,refs,dynamic),first=int(roll,1,20),other=mode==="normal"?null:int(second,1,20),target=int(dc,1,99),adjust=typeof extra==="number"||typeof extra==="string"&&extra.trim()?Number(extra):null;
 if(!bonus||first===null||!["normal","advantage","disadvantage"].includes(mode)||mode!=="normal"&&other===null||!Number.isInteger(adjust)||adjust<-20||adjust>20||target===null)throw Error("Eco: registra il tiro salvezza effettivo, i dadi richiesti e la CD.");
 const die=mode==="advantage"?Math.max(first,other):mode==="disadvantage"?Math.min(first,other):first,total=die+bonus.total+adjust;
 return statePatch({...p.state,lastSave:{id:r.id,ability,first,second:other,mode,die,bonus:bonus.total,extra:adjust,dc:target,total,success:total>=target}});
}
export function startEchoAvatar(a,id,refs=[]){
 const {p,r}=requireEcho(a,id,refs);if(p.level<7||p.state.avatar)throw Error("Avatar dell’Eco non disponibile.");
 return change(a,{...p.state,avatar:{id:r.id,remaining:100}},consumeTurnAction(a,"action"));
}
export function endEchoAvatar(a){const s=echoState(a);return s.avatar?change(a,{...s,avatar:null}):{};}
export function shadowMartyr(a,id,{target,otherCreature,visible,beforeAttack,freeSpace,targetDistance,distance}={},refs=[]){
 const {p,r}=requireEcho(a,id,refs),d=num(distance);if(p.level<10||p.state.martyrUsed||!label(target)||otherCreature!==true||visible!==true||beforeAttack!==true||freeSpace!==true||num(targetDistance,1.5)===null||d===null)throw Error("Martire d’Ombra: prima del tiro contro un’altra creatura visibile, spazio libero entro 1,5 m dal bersaglio.");
 return {...consumeTurnAction(a,"reaction"),eco_gioco:{...p.state,martyrUsed:true,echoes:p.state.echoes.map(x=>x===r?{...x,distance:d}:x),lastMartyr:{id:r.id,target:target.trim(),armor:p.ac,round:turnState(a).round}}};
}
export function echoAttackAvailable(a,group,entries,refs=[]){
 const p=echoInfo(a,refs);return Boolean(p?.unleashAvailable&&p.state.echoes.length&&!p.state.avatar&&group>0&&entries.some(r=>(r.channel??"action")==="action"&&(r.attackActionIndex??1)===group&&!r.echoExtra)&&!entries.some(r=>r.echoExtra&&(r.attackActionIndex??1)===group)&&!classIncapacitated(a));
}
export function echoAttackPlan(a,{id,extra=false,channel,trigger,mode,target,distance,inRange,visible,departed,reactionOutside,group,entries=[]}={},refs=[]){
 if(id===undefined||id===null||id===""){if(extra||trigger==="echo-leave")throw Error("Scegli un Eco presente.");return null;}
 const {p,r}=requireEcho(a,id,refs);
 if(!label(target)||inRange!==true||num(distance)===null||p.state.avatar)throw Error("Attacco dall’Eco: bersaglio reale entro portata; termina prima l’Avatar.");
 if(channel==="reaction"){if(extra||trigger!=="echo-leave"||mode!=="melee"||visible!==true||num(distance,1.5)===null||num(departed)===null||Number(departed)<1.5||typeof reactionOutside!=="boolean")throw Error("Opportunità dell’Eco: creatura visibile entro 1,5 m che si allontana di almeno 1,5 m.");}
 else if(channel!=="action"||extra&&(mode!=="melee"||!echoAttackAvailable(a,group,entries,refs)))throw Error("Incarnazione Scatenata: un attacco aggiuntivo in mischia per azione Attaccare, con utilizzo disponibile.");
 return {row:{echoOrigin:r.id,echoTarget:target.trim(),echoDistance:Number(distance),...(extra?{echoExtra:true}:{})},patch:extra?statePatch({...p.state,unleashUsed:p.state.unleashUsed+1}):{}};
}
export function elapseEcho(a,rounds=1){
 if(a.eco_gioco==null)return {};
 const s=echoState(a),avatar=s.avatar&&s.avatar.remaining>rounds?{...s.avatar,remaining:s.avatar.remaining-rounds}:null;
 const echoes=classIncapacitated(a)?[]:s.echoes.filter(r=>r.distance<=(avatar?.id===r.id?300:9));
 return statePatch({...s,echoes,avatar:echoes.some(r=>r.id===avatar?.id)?avatar:null});
}
export function endEchoOnIncapacity(a){
 if(a.eco_gioco==null)return {};
 return statePatch({...echoState(a),echoes:[],avatar:null});
}
export function restEcho(a,rest){
 if(a.eco_gioco==null)return {};const s=echoState(a);
 return statePatch({...s,echoes:s.echoes.filter(r=>r.distance<=9),avatar:null,martyrUsed:false,...(rest==="lungo"?{unleashUsed:0,reclaimUsed:0}:{})});
}
export function echoInitiative(a,refs=[]){const p=echoInfo(a,refs);return p?.level>=18&&p.unleashAvailable===0?statePatch({...p.state,unleashUsed:Math.max(0,p.max-1)}):{};}
