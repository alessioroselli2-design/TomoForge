import {effectiveAbilityScore} from "./effectiveAbility";
import {racialTalent,racialTalentKey} from './racialTalentRules';
import {spellTrainingOptions} from './spellTrainingFeats';
import {classFeatures,featurePool,adjustClassPool} from './classFeatures';
import {normalizeRuleName as norm} from './transformationState';
import {reviewedSpellCandidates} from './verifiedSpellMechanics';
import {turnState} from './turnActions';
// Owner source, Xanathar 2014 p.75. These grants are separate from class slots.
const names=v=>norm(v).replace(/[^a-z0-9]+/g,' ').trim();
const spellLevel=c=>/^trucchetto$/i.test(String(c?.attributes?.livello))?0:Number(String(c?.attributes?.livello??'').match(/^([0-9])(?:\s*°)?(?:\s*livello)?$/i)?.[1]??NaN);
const spec=[
 {key:"fey-teleportation",id:"fey-teleportation-misty-step",names:["passo velato","misty step"],level:2,ability:"int",name:"Passo Velato",label:"Teletrasporto Fatato",recovery:"breve"},
 {key:'wood-elf-magic',id:'wood-longstrider',names:['passo veloce','longstrider'],level:1,ability:'sag',name:'Passo Veloce',label:'Magia degli Elfi dei Boschi'},
 {key:'wood-elf-magic',id:'wood-pass-without-trace',names:['passare senza tracce','pass without trace'],level:2,ability:'sag',name:'Passare Senza Tracce',label:'Magia degli Elfi dei Boschi'},
 {key:'drow-high-magic',id:'drow-detect-magic',names:['individuazione del magico','detect magic'],level:1,ability:'car',name:'Individuazione del Magico',label:'Alta Magia Drow',atWill:true},
 {key:'drow-high-magic',id:'drow-levitate',names:['levitazione','levitate'],level:2,ability:'car',name:'Levitazione',label:'Alta Magia Drow'},
 {key:'drow-high-magic',id:'drow-dispel-magic',names:['dissolvi magie','dispel magic'],level:3,ability:'car',name:'Dissolvi Magie',label:'Alta Magia Drow'}
];
const integer=(v,min,max)=>["number","string"].includes(typeof v)&&/^\d+$/.test(String(v).trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const talentRow=(a,k)=>(Array.isArray(a.talenti)?a.talenti:[]).find(t=>racialTalentKey(typeof t==='string'?t:t?.nome??t?.name)===k);
const availableSpec=(s,catalog)=>[...(catalog?.baseSpells??[]),...(catalog?.subclassSpells??[])].some(c=>spellLevel(c)===s.level&&s.names.includes(names(c.name))&&reviewedSpellCandidates(c,catalog).length);
export function racialSpellFeatAvailable(k,catalog){return catalog?.edition==='2014'&&spec.filter(s=>s.key===k).every(s=>availableSpec(s,catalog))&&(k!=='wood-elf-magic'||spellTrainingOptions(catalog,'druid',0).length>0);}
export function racialMagicResources(a,refs=[]){return spec.filter(s=>!s.atWill&&racialTalent(a,s.key,refs)).map(s=>({id:s.id,label:s.label+' · '+s.name,...(s.recovery?{recovery:s.recovery}:{})}));}
export function racialMagicPlan(a,card,options={}){
 if(options.catalog?.edition!=='2014'||!card)return null;
 const level=spellLevel(card),name=names(card.name);
 let s=spec.find(s=>s.level===level&&s.names.includes(name)&&racialTalent(a,s.key,options.sourceRefs));
 if(!s&&level===0&&racialTalent(a,'wood-elf-magic',options.sourceRefs)){
  const row=talentRow(a,'wood-elf-magic'),chosen=row?.trucchetti_talento;
  if(Array.isArray(chosen)&&chosen.length===1&&chosen[0].level===0&&names(chosen[0].name)===name&&spellTrainingOptions(options.catalog,'druid',0).some(r=>r.id===chosen[0].id&&names(r.name)===name))s={key:'wood-elf-magic',ability:'sag',label:'Magia degli Elfi dei Boschi',level:0};
 }
 if(!s||!reviewedSpellCandidates(card,options.catalog).length)return null;
 const score=effectiveAbilityScore(a,s.ability,options.dynamic),charLevel=integer(a.livello,1,20);if(score===null||charLevel===null)return null;
 const pb=2+Math.floor((charLevel-1)/4),mod=Math.floor((score-10)/2),common={racialMagic:true,spec:s,row:{key:s.key,label:s.label},ability:s.ability,dc:8+pb+mod,attack:pb+mod,cantrip:level===0};
 if(level===0)return common;
 const feature=s.atWill?{id:s.id,label:s.label+' · '+s.name}:classFeatures(a,options.sourceRefs).find(f=>f.id===s.id);
 return feature?{...common,feature,...(s.atWill?{total:Infinity,available:Infinity}:featurePool(a,feature))}:null;
}
export function racialMagicCaster(a,card,options={}){
 const p=racialMagicPlan(a,card,options);return p&&!p.cantrip&&options.specialCast===true&&options.freeFeature===p.feature.id?{id:'feat-'+p.row.key,name:p.row.label,ability:p.ability,edition:'2014',level:1,maxSpellLevel:p.spec.level,maxKnownLevel:p.spec.level,dc:p.dc,attack:p.attack,feat:true}:null;
}
export function racialMagicCastPlan(a,card,options={}){
 const p=racialMagicPlan(a,card,options);if(!p||p.cantrip||options.specialCast!==true||options.freeFeature!==p.feature.id||p.available<=0||options.slot!=='free'||options.ritual||options.arcanum||options.invocation)throw Error('Lancio del talento razziale non disponibile; nessuno slot o rituale.');return p;
}
export function spendRacialMagic(a,card,options={}){
 const p=racialMagicCastPlan(a,card,options);return {...(p.spec.atWill?{}:adjustClassPool(a,p.feature,1)),turno_gioco:{...turnState(a),lastRacialMagic:{source:p.row.key,spell:card.name,ability:p.ability,round:turnState(a).round}}};
}
