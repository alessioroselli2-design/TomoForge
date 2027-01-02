import {normalizeRuleName as norm} from "./transformationState";
import {racialTalent} from "./racialTalentRules";
import {gameRuleset,actionBlock,consumeTurnAction,turnState} from "./turnActions";
import {classFeatures,featurePool,adjustClassPool,classIncapacitated} from "./classFeatures";
const int=(v,min,max)=>/^-?\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
// Owner PHB 2014 p.34. Do not assign these older breath rules to later
// chromatic, metallic or gem Dragonborn variants from other books.
export const dragonbornAncestries={
 argento:{name:"Argento",type:"freddo",shape:"cono 4,5 m",save:"cos"},bianco:{name:"Bianco",type:"freddo",shape:"cono 4,5 m",save:"cos"},
 blu:{name:"Blu",type:"fulmine",shape:"linea 1,5 × 9 m",save:"des"},bronzo:{name:"Bronzo",type:"fulmine",shape:"linea 1,5 × 9 m",save:"des"},
 nero:{name:"Nero",type:"acido",shape:"linea 1,5 × 9 m",save:"des"},oro:{name:"Oro",type:"fuoco",shape:"cono 4,5 m",save:"des"},
 ottone:{name:"Ottone",type:"fuoco",shape:"linea 1,5 × 9 m",save:"des"},rame:{name:"Rame",type:"acido",shape:"linea 1,5 × 9 m",save:"des"},
 rosso:{name:"Rosso",type:"fuoco",shape:"cono 4,5 m",save:"des"},verde:{name:"Verde",type:"veleno",shape:"cono 4,5 m",save:"cos"}
};
const aliases={silver:"argento",white:"bianco",blue:"blu",bronze:"bronzo",black:"nero",gold:"oro",brass:"ottone",copper:"rame",red:"rosso",green:"verde"};
const ancestry=v=>{const k=norm(v);return Object.hasOwn(dragonbornAncestries,k)?k:aliases[k]??null;};
export function classicDragonborn(a,refs=[]){
 const race=norm(a.razza??a.race),sub=norm(a.sottorazza??a.subrace);
 return gameRuleset(a,refs)==="2014"&&["dragonide","dragonborn"].includes(race)&&(!sub||Boolean(ancestry(sub))||["dragonide","dragonborn"].includes(sub));
}
function state(a){
 const s=a.dragonide_gioco;
 if(s==null)return {version:1,ancestor:null,fears:[]};
 if(s.version!==1||s.ancestor!==null&&!Object.hasOwn(dragonbornAncestries,s.ancestor)||!Array.isArray(s.fears)||s.fears.length>50||s.fears.some(r=>!text(r.target)||int(r.remaining,1,10)===null||int(r.dc,1,30)===null)||new Set(s.fears.map(r=>norm(r.target))).size!==s.fears.length)throw Error("Registro Dragonide non riconosciuto.");
 return s;
}
const currentAncestor=a=>ancestry(a.sottorazza??a.subrace)||state(a).ancestor;
export function dragonbornResistance(a,refs=[]){return classicDragonborn(a,refs)?dragonbornAncestries[currentAncestor(a)]?.type??null:null;}
export function dragonbornInfo(a,refs=[]){
 if(!classicDragonborn(a,refs))return null;
 const s=state(a),level=int(a.livello,1,20),con=int(a.cos,1,30),cha=int(a.car,1,30),key=currentAncestor(a),f=classFeatures(a,refs).find(r=>r.id==="dragonborn-breath");
 if(level===null||con===null||cha===null||!f)return null;
 const pb=2+Math.floor((level-1)/4);
 return {state:s,ancestor:key,spec:dragonbornAncestries[key]??null,feature:f,pool:featurePool(a,f),dice:level>=16?5:level>=11?4:level>=6?3:2,dc:8+pb+Math.floor((con-10)/2),fearDC:8+pb+Math.floor((cha-10)/2),fear:racialTalent(a,"dragon-fear",refs)};
}
export function chooseDragonbornAncestor(a,value,refs=[]){
 if(!classicDragonborn(a,refs)||currentAncestor(a)||!Object.hasOwn(dragonbornAncestries,value))throw Error("Scegli una sola discendenza draconica del manuale base.");
 return {dragonide_gioco:{...state(a),ancestor:value}};
}
function usable(a,p){if(!p||!p.pool.available||classIncapacitated(a)||actionBlock(a,"action"))throw Error("Arma a Soffio: utilizzo disponibile e azione effettiva.");}
function spend(a,p){return {...consumeTurnAction(a,"action"),...adjustClassPool(a,p.feature,1)};}
function targetsOK(targets){return Array.isArray(targets)&&targets.length>0&&targets.length<=50&&targets.every(r=>text(r.target))&&new Set(targets.map(r=>norm(r.target))).size===targets.length;}
export function dragonbornBreath(a,{rolls,targets}={},refs=[]){
 const p=dragonbornInfo(a,refs);usable(a,p);
 if(!p.spec||!Array.isArray(rolls)||rolls.length!==p.dice||rolls.some(v=>int(v,1,6)===null)||!targetsOK(targets)||targets.some(r=>r.inArea!==true||int(r.saveTotal,-20,99)===null))throw Error("Arma a Soffio: discendenza, tutti i d6, creature nell’area e loro TS effettivi.");
 const total=rolls.reduce((n,r)=>n+Number(r),0),results=targets.map(r=>({target:r.target.trim(),save:Number(r.saveTotal),success:Number(r.saveTotal)>=p.dc,damage:Number(r.saveTotal)>=p.dc?Math.floor(total/2):total}));
 return {...spend(a,p),dragonide_gioco:{...p.state,last:{kind:"breath",type:p.spec.type,shape:p.spec.shape,saveAbility:p.spec.save,dc:p.dc,total,results,round:turnState(a).round}}};
}
// Xanathar p.74–75: the roar is an alternative use of the same pool.
export function dragonFearRoar(a,{targets}={},refs=[]){
 const p=dragonbornInfo(a,refs);usable(a,p);
 if(!p.fear||!targetsOK(targets)||targets.some(r=>String(r.distance??"").trim()===""||!Number.isFinite(Number(r.distance))||Number(r.distance)<0||Number(r.distance)>9||typeof r.sees!=="boolean"||typeof r.hears!=="boolean"||typeof r.immune!=="boolean"||!r.immune&&(r.sees||r.hears)&&int(r.saveTotal,-20,99)===null))throw Error("Paura Draconica: creature scelte entro 9 m, vista e udito, TS Saggezza effettivi.");
 const results=targets.map(r=>{const automatic=!r.sees&&!r.hears||r.immune;return {target:r.target.trim(),automatic,immune:r.immune,save:automatic?null:Number(r.saveTotal),success:automatic||Number(r.saveTotal)>=p.fearDC,dc:p.fearDC};});
 const failed=results.filter(r=>!r.success),fears=[...p.state.fears.filter(r=>!failed.some(x=>norm(x.target)===norm(r.target))),...failed.map(r=>({target:r.target,remaining:10,dc:p.fearDC}))];
 if(fears.length>50)throw Error("Troppi bersagli attivi.");
 return {...spend(a,p),dragonide_gioco:{...p.state,fears,last:{kind:"roar",results,round:turnState(a).round}}};
}
export function dragonFearRepeat(a,{target,damage,saveTotal}={},refs=[]){
 const p=dragonbornInfo(a,refs),row=p?.state.fears.find(r=>norm(r.target)===norm(target)),save=int(saveTotal,-20,99);
 if(!p?.fear||!row||int(damage,1,9999)===null||save===null)throw Error("Paura Draconica: un bersaglio ancora spaventato ha subito danni effettivi.");
 const success=save>=row.dc;
 return {dragonide_gioco:{...p.state,fears:success?p.state.fears.filter(r=>r!==row):p.state.fears,last:{kind:"repeat",target:row.target,damage:Number(damage),save,dc:row.dc,success}}};
}
export function elapseDragonbornFear(a,rounds=1){
 if(a.dragonide_gioco==null)return {};
 const s=state(a);return {dragonide_gioco:{...s,fears:s.fears.filter(r=>r.remaining>rounds).map(r=>({...r,remaining:r.remaining-rounds}))}};
}
