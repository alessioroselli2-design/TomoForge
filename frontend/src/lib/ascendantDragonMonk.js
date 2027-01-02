import {gameClassContexts,classIncapacitated,classFeatures,featurePool,adjustClassPool} from "./classFeatures";
import {turnState,actionBlock,consumeTurnAction} from "./turnActions";
import {normalizeRuleName as norm} from "./transformationState";
import {activePolymorph} from "./shapechanger";
import {activeWildForm} from "./wildShapeRules";
import {liveCheckScore} from "./wildChecks";
import {resolveDamageEvent} from "./advancedClassRules";
import {addCondition} from "./characterLivingCards";
// Owner Fizban physical 14–15. Dice are supplied by the actual game, not simulated.
export const dragonMonk=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="monk"&&c.edition==="2014"&&c.level>=3&&["via del drago ascendente","way of the ascendant dragon"].includes(c.sub))??null;
export const dragonTypes=["acido","freddo","fuoco","fulmine","veleno"];
const int=(v,min,max)=>String(v??"").trim()!==""&&Number.isInteger(Number(v))&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const dist=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
const able=(a,refs)=>Boolean(dragonMonk(a,refs)&&!classIncapacitated(a)&&!activePolymorph(a)&&!activeWildForm(a));
export const dragonDie=(a,refs=[])=>{const l=dragonMonk(a,refs)?.level??0;return l>=17?10:l>=11?8:l>=5?6:4;};
export const dragonDC=(a,refs=[],dynamic)=>{const wis=int(liveCheckScore(a,"sag",dynamic),1,30),level=int(a.livello,1,20);return dragonMonk(a,refs)&&wis!==null&&level!==null?10+Math.floor((level-1)/4)+Math.floor((wis-10)/2):null;};
export function dragonPool(a,id,refs=[]){const f=classFeatures(a,refs).find(r=>r.id===id);return f?{feature:f,pool:featurePool(a,f)}:null;}
const empty=()=>({version:1,language:"",wingsRound:0,airborne:null,aura:null,last:null});
export function dragonState(a){const s=a.drago_ascendente_gioco;if(s==null)return empty();if(s.version!==1||typeof s.language!=="string"||s.language.length>100||!Number.isInteger(s.wingsRound)||s.wingsRound<0||s.wingsRound>999999||s.airborne!=null&&(!Number.isFinite(s.airborne)||s.airborne<=0||s.airborne>1000)||s.aura!=null&&(!["resistance","fear"].includes(s.aura.kind)||!Number.isInteger(s.aura.until)||s.aura.until<1||s.aura.until>999999||s.aura.kind==="resistance"&&!dragonTypes.includes(s.aura.type)||!Array.isArray(s.aura.targets)))throw Error("Registro Drago Ascendente non riconosciuto.");return s;}
const patch=s=>({drago_ascendente_gioco:s});
export function dragonLanguage(a,refs=[]){if(!dragonMonk(a,refs))return "";const known=(Array.isArray(a.linguaggi)?a.linguaggi:typeof a.linguaggi==="string"?a.linguaggi.split(/[,;\n]/):[]).map(norm);return known.includes("draconico")?dragonState(a).language:"Draconico";}
export function chooseDragonLanguage(a,language,refs=[]){const known=(Array.isArray(a.linguaggi)?a.linguaggi:typeof a.linguaggi==="string"?a.linguaggi.split(/[,;\n]/):[]).map(norm);if(!dragonMonk(a,refs)||!known.includes("draconico")||!text(language)||known.includes(norm(language)))throw Error("Scegli una lingua non già conosciuta solo se conosci già il Draconico.");return patch({...dragonState(a),language:language.trim()});}
export function dragonStrikeType(a,w,mode,type,refs=[]){if(!type)return null;const t=norm(type);if(!able(a,refs)||w||mode!=="melee"||!dragonTypes.includes(t))throw Error("Colpo Draconico disponibile soltanto per colpi senz’armi.");return t;}
function saves(targets,distance,dc,damage,half){
 if(!Array.isArray(targets)||targets.length>40)throw Error("Elenco bersagli non valido.");
 const used=new Set();
 return targets.map(t=>{const key=norm(t.name),one=int(t.d1,1,20),two=int(t.d2,1,20),modifier=int(t.modifier,-30,30),mode=t.mode??"normal";
 if(!text(t.name)||used.has(key)||!dist(t.distance,distance)||t.inArea!==true||one===null||modifier===null||!["normal","advantage","disadvantage"].includes(mode)||mode!=="normal"&&two===null)throw Error("Registra ogni creatura distinta realmente nell’area, distanza e tiro salvezza.");
 used.add(key);const total=(mode==="advantage"?Math.max(one,two):mode==="disadvantage"?Math.min(one,two):one)+modifier,success=total>=dc;return {name:t.name.trim(),total,dc,success,damage:success?(half?Math.floor(damage/2):0):damage};});
}
export function dragonBreath(a,{type,shape,enhanced=false,targets=[],rolls=[]}={},refs=[],dynamic){
 const c=dragonMonk(a,refs),f=dragonPool(a,"dragon-breath",refs),k=dragonPool(a,"ki",refs),dc=dragonDC(a,refs,dynamic),die=dragonDie(a,refs),count=enhanced?4:c?.level>=11?3:2,cost=(f?.pool.available?0:2)+(enhanced?1:0),range=shape==="cone"?(enhanced?18:6):(enhanced?27:9);
 if(!able(a,refs)||!f||!k||dc===null||!dragonTypes.includes(type)||!["cone","line"].includes(shape)||enhanced&&c.level<17||k.pool.available<cost||!Array.isArray(rolls)||rolls.length!==count||rolls.some(r=>int(r,1,die)===null))throw Error("Soffio: forma, tipo, dadi effettivi e Ki richiesti.");
 const rows=saves(targets,range,dc,rolls.reduce((n,x)=>n+Number(x),0),true);
 let resources=f.pool.available?adjustClassPool(a,f.feature,1):{};if(cost)resources=adjustClassPool({...a,...resources},k.feature,cost);
 return {...resources,...patch({...dragonState(a),last:{kind:"breath",type,shape,count,die,range,targets:rows}})};
}
export const dragonWings=(a,refs=[])=>able(a,refs)&&dragonMonk(a,refs).level>=6&&dragonState(a).wingsRound===turnState(a).round;
export function spreadDragonWings(a,refs=[]){const f=dragonPool(a,"dragon-wings",refs),t=turnState(a),s=dragonState(a);if(!able(a,refs)||!f?.pool.available||!t.stepWind||s.wingsRound===t.round)throw Error("Ali Spiegate: Passo del Vento già attivato in questo turno e un uso disponibile.");return {...adjustClassPool(a,f.feature,1),...patch({...s,wingsRound:t.round})};}
export const dragonFallPending=a=>Boolean(dragonMonk(a)&&dragonState(a).airborne);
export function dragonPosition(a,{supported,height}={},refs=[]){const s=dragonState(a);if(!dragonWings(a,refs)&&!dragonFallPending(a)||typeof supported!=="boolean"||!supported&&(!dragonWings(a,refs)||!dist(height,1000)||Number(height)<=0))throw Error("Registra appoggio effettivo o altezza durante il volo.");return patch({...s,airborne:supported?null:Number(height)});}
export function dragonFall(a,rolls=[],refs=[],slowFall=false,dynamic){const s=dragonState(a);if(!dragonFallPending(a))throw Error("Nessuna caduta da risolvere.");const count=Math.min(20,Math.floor(s.airborne/3));if(!Array.isArray(rolls)||rolls.length!==count||rolls.some(r=>int(r,1,6)===null))throw Error("Registra i "+count+"d6 di caduta effettivi.");const raw=rolls.reduce((n,r)=>n+Number(r),0),resolved=raw?resolveDamageEvent(a,{amount:raw,kind:"fall",type:"Contundente",reaction:slowFall?"slow-fall":""},refs,dynamic):{damage:0,patch:{}},damage=resolved.damage,vitals=resolved.patch;return {...vitals,...(damage?addCondition({...a,...vitals},{id:"tf:dragon-fall-"+turnState(a).round,name:"Prono",mode:"manual",rounds:null,note:"Caduta",duration_label:"Finché non ti rialzi"}):{}),...patch({...s,airborne:null,last:{kind:"fall",damage}})};}
export function dragonAura(a,refs=[]){const s=dragonState(a);return able(a,refs)&&dragonMonk(a,refs).level>=11&&s.aura?.until>turnState(a).round?s.aura:null;}
export const dragonResistance=(a,refs=[])=>{const aura=dragonAura(a,refs);return aura?.kind==="resistance"?aura.type:null;};
export function activateDragonAura(a,{kind,type,target,explosionType,explosionTargets=[],explosionRolls=[]}={},refs=[],dynamic){
 const c=dragonMonk(a,refs),f=dragonPool(a,"dragon-aura",refs),k=dragonPool(a,"ki",refs),dc=dragonDC(a,refs,dynamic),r=turnState(a).round;
 if(!able(a,refs)||!f||!k||c.level<11||actionBlock(a,"bonus")||dragonAura(a,refs)||!["fear","resistance"].includes(kind)||kind==="resistance"&&!dragonTypes.includes(type)||!f.pool.available&&k.pool.available<3||dc===null)throw Error("Aspetto del Dragone: azione bonus, uso gratuito o 3 Ki.");
 const fear=kind==="fear"?saves([target],3,dc,0,false).map(x=>({...x,frightened:!x.success})):[],explode=explosionType!=null&&explosionType!=="";
 if(explode&&(c.level<17||!dragonTypes.includes(explosionType)||explosionRolls.length!==3||explosionRolls.some(x=>int(x,1,10)===null)))throw Error("Aspetto Ascendente: tre d10 effettivi e tipo ammesso.");
 const hits=explode?saves(explosionTargets,3,dc,explosionRolls.reduce((n,x)=>n+Number(x),0),false):[];
 return {...consumeTurnAction(a,"bonus"),...adjustClassPool(a,f.pool.available?f.feature:k.feature,f.pool.available?1:3),...patch({...dragonState(a),aura:{kind,type:kind==="resistance"?type:null,until:r+10,targets:fear},last:{kind:"aura",explosionType,targets:hits}})};
}
export function dragonFear(a,{target,repeat=false}={},refs=[],dynamic){const aura=dragonAura(a,refs),dc=dragonDC(a,refs,dynamic);if(aura?.kind!=="fear"||dc===null||!repeat&&actionBlock(a,"bonus"))throw Error("Aura di paura attiva necessaria.");const row=saves([repeat?{...target,distance:0,inArea:true}:target],3,dc,0,false)[0],old=aura.targets.find(x=>norm(x.name)===norm(row.name));if(repeat&&!old?.frightened)throw Error("Il bersaglio non è spaventato dall’aura.");return {...(repeat?{}:consumeTurnAction(a,"bonus")),...patch({...dragonState(a),aura:{...aura,targets:[...aura.targets.filter(x=>norm(x.name)!==norm(row.name)),{...row,frightened:!row.success}]}})};}
export function endDragonMonk(a){if(a.drago_ascendente_gioco==null)return {};const s=dragonState(a);return patch({...s,wingsRound:0,aura:null});}
