import {classFeatures,featurePool,adjustClassPool} from "./classFeatures";
import {clericDomain} from "./clericDomainRules";
import {classIncapacitated} from "./classFeatures";
import {activePolymorph} from "./shapechanger";
import {actionBlock,consumeTurnAction,turnState} from "./turnActions";
const int=(v,min,max)=>/^-?\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
const dist=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const features={ward:"light",wrath:"tempest",sentinel:"grave",eyes:"grave"};
const minimum={ward:1,wrath:1,sentinel:6,eyes:1};
const ability=a=>{const wis=int(a.sag,1,30);return wis===null?null:Math.floor((wis-10)/2);};
export function clericReactionState(a){
 const s=a.reazioni_dominio_gioco;
 if(s==null)return {version:1,used:{ward:0,wrath:0,sentinel:0,eyes:0},last:null};
 if(s.version!==1||!s.used||Object.keys(features).some(k=>int(s.used[k],0,10)===null)||s.last!==null&&(!s.last||!Object.hasOwn(features,s.last.kind)||!text(s.last.target)||int(s.last.round,1,999999)===null))throw Error("Registro reazioni del dominio non riconosciuto.");
 return s;
}
export function clericReactionPool(a,key,refs=[]){
 const c=clericDomain(a,refs),wis=ability(a);
 if(!c||!Object.hasOwn(features,key)||c.domain!==features[key]||c.level<minimum[key]||wis===null)return null;
 const used=clericReactionState(a).used[key],total=Math.max(1,wis);
 return {total,used,available:Math.max(0,total-used),allowed:!classIncapacitated(a)&&!activePolymorph(a)&&!actionBlock(a,key==="eyes"?"action":"reaction")};
}
function spend(a,key,target,event,refs){
 const pool=clericReactionPool(a,key,refs);
 if(!pool?.allowed||!pool.available||!text(target))throw Error("Privilegio, utilizzi o economia del turno non disponibili.");
 const s=clericReactionState(a),kind=key==="eyes"?"action":"reaction";
 return {...consumeTurnAction(a,kind),reazioni_dominio_gioco:{...s,used:{...s.used,[key]:pool.used+1},last:{kind:key,target:target.trim(),round:turnState(a).round,...event}}};
}
export function wardingFlare(a,{attacker,victim,distance,ally,visible,immune,pending}={},refs=[]){
 const c=clericDomain(a,refs);
 if(!text(attacker)||!text(victim)||!dist(distance,9)||typeof ally!=="boolean"||ally&&c?.level<6||visible!==true||immune!==false||pending!==true)throw Error("Lampo di Interdizione: attacco in corso non ancora risolto, aggressore visibile entro 9 m e non immune ad accecato; un alleato dal 6° livello.");
 return spend(a,"ward",attacker,{victim:victim.trim(),mode:"disadvantage"},refs);
}
export function wrathOfStorm(a,{attacker,distance,visible,hit,type,rolls,save,maximize=false}={},refs=[]){
 const ts=int(save,-30,99),level=int(a.livello,1,20),wis=ability(a);
 if(!text(attacker)||!dist(distance,1.5)||visible!==true||hit!==true||!["fulmine","tuono"].includes(type)||typeof maximize!=="boolean"||!maximize&&(!Array.isArray(rolls)||rolls.length!==2||rolls.some(v=>int(v,1,8)===null))||ts===null||level===null||wis===null)throw Error("Ira della Tempesta: una creatura visibile entro 1,5 m ti ha appena colpito, due d8 e TS Destrezza effettivo.");
 const f=classFeatures(a,refs).find(r=>r.id==="channel");if(maximize&&(!f||!featurePool(a,f).available||Array.isArray(rolls)&&rolls.some(v=>String(v??"").trim()!=="")))throw Error("Ira Distruttiva: Incanalare Divinità disponibile e nessun dado tirato.");
 const base=maximize?16:rolls.reduce((sum,v)=>sum+Number(v),0),dc=10+Math.floor((level-1)/4)+wis,success=ts>=dc;
 const p=spend(a,"wrath",attacker,{damage:success?Math.floor(base/2):base,type,dc,save:ts,success,maximized:maximize},refs);return maximize?{...p,...adjustClassPool({...a,...p},f,1)}:p;
}
export function sentinelAtDeathsDoor(a,{attacker,victim,distance,visible,critical}={},refs=[]){
 if(!text(attacker)||!text(victim)||!dist(distance,9)||visible!==true||critical!==true)throw Error("Sentinella: tu o una creatura visibile entro 9 m avete appena subito un colpo critico, da trasformare in colpo normale.");
 return spend(a,"sentinel",victim,{attacker:attacker.trim(),outcome:"hit",criticalEffectsCanceled:true},refs);
}
export function eyesOfGrave(a,{targets}={},refs=[]){
 if(!Array.isArray(targets)||targets.length>100||targets.some(t=>!t||!text(t.name)||!dist(t.distance,18)||typeof t.covered!=="boolean"||typeof t.protected!=="boolean")||new Set(targets.map(t=>t.name.trim().toLowerCase())).size!==targets.length)throw Error("Occhi della Tomba: indica i non morti effettivi entro 18 m e le eventuali protezioni.");
 const detected=targets.filter(t=>!t.covered&&!t.protected).map(t=>({name:t.name.trim(),distance:Number(t.distance)}));
 return spend(a,"eyes","Non morti",{detected},refs);
}
export function clericReactionsRest(a,rest){
 if(a.reazioni_dominio_gioco==null||rest!=="lungo")return {};
 const s=clericReactionState(a);
 return {reazioni_dominio_gioco:{...s,used:{ward:0,wrath:0,sentinel:0,eyes:0},last:null}};
}
export const dampenTypes=["acido","freddo","fuoco","fulmine","tuono"];
export function dampenElementsReady(a,refs=[]){
 const c=clericDomain(a,refs);
 return Boolean(c?.domain==="nature"&&c.level>=6&&!classIncapacitated(a)&&!activePolymorph(a)&&!actionBlock(a,"reaction"));
}
export function dampenElementsAlly(a,{target,distance,type,damage,received,alreadyResistant,immune}={},refs=[]){
 const n=int(damage,1,9999),t=String(type??"").toLowerCase();
 if(!dampenElementsReady(a,refs)||!text(target)||!dist(distance,9)||!dampenTypes.includes(t)||n===null||received!==true||typeof alreadyResistant!=="boolean"||typeof immune!=="boolean")throw Error("Mitigare Elementi: creatura entro 9 m che subisce effettivamente il danno elementale, reazione disponibile.");
 return {...consumeTurnAction(a,"reaction"),turno_gioco:{...consumeTurnAction(a,"reaction").turno_gioco,lastDampen:{target:target.trim(),type:t,before:n,damage:immune?0:Math.floor(n/2),resistanceAlreadyPresent:alreadyResistant}}};
}
