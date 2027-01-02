import {effectiveAbilityScore} from "./effectiveAbility";
import {racialTalent} from "./racialTalentRules";
import {classFeatures,featurePool,adjustClassPool} from "./classFeatures";
import {reviewedSpellCandidates} from "./verifiedSpellMechanics";
import {normalizeRuleName as norm} from "./transformationState";
import {turnState} from "./turnActions";
// SCAG original Italian p.115: racial feat for deep gnomes only.
// The four grants are not ordinary known spells and never consume a slot.
const key=v=>norm(v).replace(/[^a-z0-9]+/g," ").trim();
const specs=[
 {id:"svirf-nondetection",names:["anti individuazione","antiindividuazione","nondetection"],level:3,self:true,atWill:true,materialFree:true,label:"Anti-Individuazione"},
 {id:"svirf-disguise",names:["camuffare se stesso","camuffare se stessi","disguise self"],level:1,self:true,label:"Camuffare Se Stesso"},
 {id:"svirf-blindness",names:["cecita sordita","blindness deafness"],level:2,self:false,label:"Cecità/Sordità"},
 {id:"svirf-blur",names:["sfocatura","blur"],level:2,self:true,label:"Sfocatura"}
];
const integer=(v,min,max)=>["string","number"].includes(typeof v)&&String(v).trim()!==""&&Number.isInteger(Number(v))&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
export const svirfFeat=(a,refs=[])=>racialTalent(a,"svirfneblin-magic",refs);
export const svirfResources=specs.filter(r=>!r.atWill).map(r=>({id:r.id,label:"Magia Svirfneblin · "+r.label}));
export function svirfPlan(a,card,options={}){
 if(!svirfFeat(a,options.sourceRefs))return null;
 const raw=String(card?.attributes?.livello??"").trim().toLowerCase(),level=/^[1-9](?:\s*°)?(?:\s*livello)?$/.test(raw)?Number(raw[0]):null,spec=specs.find(r=>r.level===level&&r.names.some(n=>n.replace(/ /g,"")===key(card?.name).replace(/ /g,""))),score=effectiveAbilityScore(a,"int",options.dynamic),charLevel=integer(a.livello,1,20);
 if(!spec||score===null||charLevel===null||!reviewedSpellCandidates(card,options.catalog).length)return null;
 const feature=spec.atWill?{id:spec.id}:classFeatures(a,options.sourceRefs).find(f=>f.id===spec.id);
 if(!feature)return null;
 const pb=2+Math.floor((charLevel-1)/4),mod=Math.floor((score-10)/2),pool=spec.atWill?{total:Infinity,available:Infinity}:featurePool(a,feature);
 return {spec,feature,...pool,svirf:true,dc:8+pb+mod,attack:pb+mod};
}
export function svirfCaster(a,card,options={}){
 const p=svirfPlan(a,card,options);return p&&options.specialCast===true&&options.freeFeature===p.feature.id?{id:"feat-svirfneblin",name:"Magia degli Svirfneblin",ability:"int",edition:"2014",level:1,maxSpellLevel:p.spec.level,maxKnownLevel:p.spec.level,dc:p.dc,attack:p.attack,feat:true}:null;
}
export function svirfBlindState(a){const s=a.svirfneblin_gioco;if(s==null)return {version:1,blinds:[]};if(s.version!==1||!Array.isArray(s.blinds)||s.blinds.length>20||s.blinds.some(r=>typeof r.id!=="string"||!r.id||!text(r.target)||!["blind","deaf"].includes(r.condition)||integer(r.dc,1,30)===null))throw Error("Registro Magia Svirfneblin non riconosciuto.");return s;}
export function svirfCastPlan(a,card,options={}){
 const p=svirfPlan(a,card,options);
 if(!p||options.specialCast!==true||options.freeFeature!==p.feature.id||p.available<=0)throw Error("Lancio di Magia Svirfneblin non disponibile.");
 if(options.ritual||options.arcanum||options.invocation||options.slot!=="free")throw Error("Magia Svirfneblin non usa slot o rituali.");
 if(p.spec.self)return {p,event:null};
 const v=options.svirfBlind??{},d=Number(v.distance),save=integer(v.saveTotal,-20,99);
 if(!text(v.target)||String(v.distance??"").trim()===""||!Number.isFinite(d)||d<0||d>9||v.visible!==true||!["blind","deaf"].includes(v.condition)||save===null||typeof options.id!=="string"||!options.id)throw Error("Cecità/Sordità: creatura visibile entro 9 m, scegli condizione e TS Costituzione effettivo.");
 return {p,event:{id:options.id,target:v.target.trim(),condition:v.condition,dc:p.dc,save,success:save>=p.dc}};
}
export function spendSvirf(a,card,options={}){
 const {p,event}=svirfCastPlan(a,card,options),s=svirfBlindState(a);
 const blinds=event&&!event.success?[...s.blinds.filter(r=>a.effetti_attivi?.some(e=>e.id===r.id)),event]:s.blinds;
 if(blinds.length>20)throw Error("Troppi effetti salvati.");
 return {...(p.spec.atWill?{}:adjustClassPool(a,p.feature,1)),svirfneblin_gioco:{...s,blinds,lastCast:{spell:card.name,self:p.spec.self,materialFree:Boolean(p.spec.materialFree),round:turnState(a).round},...(event?{lastBlind:event}:{})}};
}
export function svirfBlindRepeat(a,{id,saveTotal,endTurn}={}){
 const s=svirfBlindState(a),r=s.blinds.find(r=>r.id===id),save=integer(saveTotal,-20,99);
 if(!r||!a.effetti_attivi?.some(e=>e.id===id)||save===null||endTurn!==true)throw Error("Cecità/Sordità: TS Costituzione effettivo al termine del turno del bersaglio.");
 const success=save>=r.dc;return {svirfneblin_gioco:{...s,blinds:success?s.blinds.filter(x=>x!==r):s.blinds,lastRepeat:{target:r.target,save,dc:r.dc,success}},...(success?{effetti_attivi:a.effetti_attivi.filter(e=>e.id!==id)}:{})};
}
