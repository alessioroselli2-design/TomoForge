import {gameClassContexts,classIncapacitated,classFeatures,featurePool,adjustClassPool} from "./classFeatures";
import {turnState,actionBlock,consumeTurnAction} from "./turnActions";
import {normalizeRuleName as norm} from "./transformationState";
import {activePolymorph} from "./shapechanger";
import {activeWildForm} from "./wildShapeRules";
import {reviewedSpellCandidates} from "./verifiedSpellMechanics";
import {liveCheckScore} from "./wildChecks";
// Owner PHB SHA 1d0fd1702bf1104484d95bf992daef5c89331e271c65d0a1d69e4332241c9422
// physical 93–94, ruleset 2014.
export const elementalMonk=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="monk"&&c.edition==="2014"&&c.level>=3&&["via dei quattro elementi","way of the four elements"].includes(c.sub))??null;
export const elementalDisciplines=Object.freeze({
 attune:{name:"Sintonia Elementale",min:3,cost:0},
 windRide:{name:"Cavalcare il Vento",min:11,cost:4,spell:"Volare",level:3,self:true},
 cinder:{name:"Colpo della Cenere Turbinante",min:3,cost:2,spell:"Mani Brucianti",level:1,up:true},
 mountain:{name:"Difesa della Montagna Eterna",min:17,cost:5,spell:"Pelle di Pietra",level:4,self:true},
 phoenix:{name:"Fiamme della Fenice",min:11,cost:4,spell:"Palla di Fuoco",level:3,up:true},
 flameRiver:{name:"Fiume della Fiamma Famelica",min:17,cost:5,spell:"Muro di Fuoco",level:4,up:true},
 waterShape:{name:"Forma del Fiume Fluente",min:3,cost:1},
 waterWhip:{name:"Frusta d’Acqua",min:3,cost:2},
 summit:{name:"Gong della Sommità",min:6,cost:3,spell:"Frantumare",level:2,up:true},
 northWind:{name:"Morsa del Vento del Nord",min:6,cost:3,spell:"Blocca Persone",level:2,up:true},
 earthWave:{name:"Onda della Terra Tumultuosa",min:17,cost:6,spell:"Muro di Pietra",level:5},
 mist:{name:"Postura della Nebbia",min:11,cost:4,spell:"Forma Gassosa",level:3,self:true},
 thunder:{name:"Pugno dei Quattro Tuoni",min:3,cost:2,spell:"Onda Tonante",level:1,up:true},
 airFist:{name:"Pugno dell’Aria Inviolabile",min:3,cost:2},
 winter:{name:"Soffio dell’Inverno",min:17,cost:6,spell:"Cono di Freddo",level:5,up:true},
 gust:{name:"Spiriti della Burrasca Impetuosa",min:3,cost:2,spell:"Folata di Vento",level:2},
 fangs:{name:"Zanne del Serpente di Fuoco",min:3,cost:1}
});
const text=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
const int=(v,min,max)=>String(v??"").trim()!==""&&Number.isInteger(Number(v))&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const distance=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const empty=()=>({version:1,known:["attune"],milestones:[],fangsRound:null,last:null});
const patch=s=>({quattro_elementi_gioco:s});
const milestones=[3,6,11,17];
export function elementalState(a){
 const s=a.quattro_elementi_gioco;if(s==null)return empty();
 if(s.version!==1||!Array.isArray(s.known)||!Array.isArray(s.milestones)||s.milestones.length>4||s.milestones.some((n,i)=>n!==milestones[i])||s.known.length!==s.milestones.length+1||new Set(s.known).size!==s.known.length||s.known.some(id=>!Object.hasOwn(elementalDisciplines,id))||s.fangsRound!=null&&(!Number.isInteger(s.fangsRound)||s.fangsRound<1||s.fangsRound>999999))throw Error("Registro Quattro Elementi non riconosciuto.");
 return s;
}
export function elementalKnown(a,refs=[]){const c=elementalMonk(a,refs);if(!c)return [];const s=elementalState(a);return s.known.filter(k=>elementalDisciplines[k].min<=c.level);}
export function nextElementalMilestone(a,refs=[]){const c=elementalMonk(a,refs);if(!c)return null;return milestones.find(l=>l<=c.level&&!elementalState(a).milestones.includes(l))??null;}
export function learnElemental(a,{discipline,replace="",replacement=""}={},refs=[]){
 const step=nextElementalMilestone(a,refs),s=elementalState(a),entry=elementalDisciplines[discipline],next=elementalDisciplines[replacement];
 if(!step||!entry||entry.min>step||s.known.includes(discipline)||Boolean(replace)!==Boolean(replacement)||replace&&(!s.known.includes(replace)||step===3||!next||next.min>step||s.known.includes(replacement)||replacement===discipline))throw Error("Apprendi una disciplina del livello di classe raggiunto; dal 6° puoi sostituirne una precedente.");
 return patch({...s,known:[...s.known.map(k=>k===replace?replacement:k),discipline],milestones:[...s.milestones,step]});
}
const able=(a,refs)=>Boolean(elementalMonk(a,refs)&&!classIncapacitated(a)&&!activePolymorph(a)&&!activeWildForm(a));
export const elementalKi=(a,refs=[])=>{const f=classFeatures(a,refs).find(r=>r.id==="ki");return f?{feature:f,pool:featurePool(a,f)}:null;};
export function elementalDC(a,refs=[],dynamic){const w=int(liveCheckScore(a,"sag",dynamic),1,30),level=int(a.livello,1,20);return elementalMonk(a,refs)&&w!==null&&level!==null?10+Math.floor((level-1)/4)+Math.floor((w-10)/2):null;}
export function elementalSpellPlan(a,card,options={}){
 const c=elementalMonk(a,options.sourceRefs);if(!c)return null;
 const id=elementalKnown(a,options.sourceRefs).find(k=>elementalDisciplines[k].spell&&norm(elementalDisciplines[k].spell)===norm(card?.name)),spec=elementalDisciplines[id];
 if(!spec||!reviewedSpellCandidates(card,options.catalog).some(r=>Number(r.attributes?.livello)===spec.level))return null;
 const info=elementalKi(a,options.sourceRefs);if(!info)return null;
 const cap=c.level>=17?6:c.level>=13?5:c.level>=9?4:c.level>=5?3:spec.cost,maxExtra=spec.up&&c.level>=5?Math.max(0,cap-spec.cost):0,extra=int(options.elementalExtraKi??0,0,maxExtra),cost=spec.cost+(extra??0);
 return {...spec,id,feature:info.feature,pool:info.pool,cost,slotLevel:spec.level+(extra??0),maxExtra,valid:extra!==null,total:Math.floor(info.pool.total/cost),available:extra!==null?Math.floor(info.pool.available/cost):0,dc:elementalDC(a,options.sourceRefs,options.dynamic)};
}
export function elementalNonspell(a,v={},refs=[],dynamic){
 const known=elementalKnown(a,refs),info=elementalKi(a,refs),id=v.id,s=elementalState(a),spec=elementalDisciplines[id];
 if(!able(a,refs)||!known.includes(id)||!["attune","waterShape","waterWhip","airFist"].includes(id)||!info||actionBlock(a,"action"))throw Error("Disciplina non conosciuta o azione non disponibile.");
 let cost=spec.cost,result;
 if(id==="attune"){
  if(!["sensory","ignite","temperature","shape"].includes(v.effect)||!text(v.target)||v.effect==="temperature"&&(!distance(v.weight,0.5)||v.nonliving!==true)||v.effect==="shape"&&!distance(v.size,0.3))throw Error("Sintonia Elementale: scegli un effetto consentito e le reali dimensioni o il peso.");
  result={kind:id,effect:v.effect,target:v.target.trim(),duration:v.effect==="temperature"?600:v.effect==="shape"?10:0};
 }else if(id==="waterShape"){
  if(!text(v.target)||!distance(v.distance,36)||![v.width,v.length,v.height].every(x=>distance(x,9)&&Number(x)>0)||v.effect==="shape"&&!distance(v.change,Math.max(Number(v.width),Number(v.length),Number(v.height))/2)||v.safe!==true||!["freeze","melt","shape"].includes(v.effect))throw Error("Forma del Fiume Fluente: ghiaccio/acqua entro 36 m, volume entro 9 m per lato, modifica fino a metà del lato maggiore; nessuna creatura intrappolata o danneggiata.");
  result={kind:id,target:v.target.trim(),effect:v.effect,change:v.effect==="shape"?Number(v.change):0};
 }else{
  const extra=int(v.extraKi??0,0,Math.max(0,info.pool.available-2)),one=int(v.d1,1,20),two=int(v.d2,1,20),modifier=int(v.modifier,-30,30),mode=v.mode??"normal",dc=elementalDC(a,refs,dynamic);
  if(extra===null||!text(v.target)||!distance(v.distance,9)||id==="waterWhip"&&v.visible!==true||one===null||modifier===null||!["normal","advantage","disadvantage"].includes(mode)||mode!=="normal"&&two===null||dc===null)throw Error("Registra creatura effettiva entro 9 m, Ki e tiro salvezza "+(id==="waterWhip"?"Destrezza":"Forza")+".");
  cost+=extra;const total=(mode==="advantage"?Math.max(one,two):mode==="disadvantage"?Math.min(one,two):one)+modifier,success=total>=dc,n=3+extra;
  if(!Array.isArray(v.rolls)||v.rolls.length!==n||v.rolls.some(x=>int(x,1,10)===null))throw Error("Registra "+n+"d10 effettivi.");
  let movement=0,prone=false;if(!success){if(id==="waterWhip"){if(!["pull","prone"].includes(v.effect)||v.effect==="pull"&&!distance(v.movement,Math.min(7.5,Number(v.distance))))throw Error("Scegli prono oppure trai la creatura fino a 7,5 m.");prone=v.effect==="prone";movement=v.effect==="pull"?Number(v.movement):0;}else{if(!distance(v.movement,6)||typeof v.prone!=="boolean")throw Error("Indica spinta fino a 6 m e scelta di buttare prono.");movement=Number(v.movement);prone=v.prone;}}
  const raw=v.rolls.reduce((n,x)=>n+Number(x),0);result={kind:id,target:v.target.trim(),dc,total,success,damage:success?Math.floor(raw/2):raw,type:"contundente",movement,prone};
 }
 if(info.pool.available<cost)throw Error("Ki insufficienti.");
 return {...consumeTurnAction(a,"action"),...(cost?adjustClassPool(a,info.feature,cost):{}),...patch({...s,last:result})};
}
export function elementalFangsActive(a,refs=[]){return able(a,refs)&&elementalKnown(a,refs).includes("fangs")&&elementalState(a).fangsRound===turnState(a).round;}
export function elementalFangsStart(a,input={},refs=[]){
 const info=elementalKi(a,refs),s=elementalState(a),t=turnState(a);
 if(!able(a,refs)||!elementalKnown(a,refs).includes("fangs")||elementalFangsActive(a,refs)||!info?.pool.available||input.channel!=="action"||input.continuing!==false)throw Error("Zanne del Serpente di Fuoco: spendi 1 Ki alla nuova azione Attaccare con colpo senz’armi.");
 return {...adjustClassPool(a,info.feature,1),...patch({...s,fangsRound:t.round})};
}
export function elementalFangsDamage(a,{active,rolls,outcome,weapon,mode}={},refs=[]){
 if(rolls==null)return null;const info=elementalKi(a,refs),n=outcome==="critical"?2:1;
 if(!active||weapon||mode!=="melee"||outcome==="miss"||!info?.pool.available||!Array.isArray(rolls)||rolls.length!==n||rolls.some(x=>int(x,1,10)===null))throw Error("Zanne di Fuoco: colpo senz’armi riuscito, 1 Ki e "+n+"d10 effettivi.");
 return {patch:adjustClassPool(a,info.feature,1),dice:n,total:rolls.reduce((n,x)=>n+Number(x),0),type:"fuoco"};
}

export function elementalFangsStrike(a,w,input={},refs=[]){
 return Boolean(!w&&input.mode==="melee"&&!(input.channel==="reaction"&&input.reactionOutside===true)&&(elementalFangsActive(a,refs)||input.elementalFangsStart===true&&elementalKnown(a,refs).includes("fangs")));
}
export function endElementalFangs(a){return a.quattro_elementi_gioco==null?{}:patch({...elementalState(a),fangsRound:null});}
