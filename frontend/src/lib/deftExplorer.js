import {liveCheckScore} from "./wildChecks";
import {gameClassContexts,classFeatures,featurePool,adjustClassPool,classIncapacitated} from './classFeatures';
import {permanentSkillKeys,skillAbilities,trainingGroups} from './proficiencyRules';
import {activePolymorph} from './shapechanger';
import {normalizeRuleName as norm} from './transformationState';
import {actionBlock,consumeTurnAction,turnState} from './turnActions';
import {changeVitals,gameVitals} from './characterPlay';
import {chronurgyState} from './chronurgyRules';

// Tasha, Italian page 64, Esploratore Esperto. Preserve the old terrain
// choices, but never stack the mutually exclusive campaign options.
const languages=['Comune','Nanico','Elfico','Gigante','Gnomesco','Goblin','Halfling','Orchesco','Abissale','Celestiale','Draconico','Gergo delle Profondità','Infernale','Primordiale','Silvano','Sottocomune'];
const level=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==='ranger'&&c.edition==='2014')?.level??0;
const integer=(v,min,max)=>['string','number'].includes(typeof v)&&String(v).trim()!==''&&Number.isInteger(Number(v))&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const initial=()=>({version:1,enabled:false,skill:null,languages:[],lastTireless:null});
export function deftExplorerState(a){
 const s=a.ranger_esploratore_esperto_gioco;if(s==null)return initial();
 if(s.version!==1||typeof s.enabled!=='boolean'||s.skill!==null&&!Object.hasOwn(skillAbilities,s.skill)||!Array.isArray(s.languages)||s.languages.length>2||s.languages.some(l=>!languages.includes(l))||new Set(s.languages).size!==s.languages.length||Boolean(s.skill)!==(s.languages.length===2))throw Error('Registro Esploratore Esperto non riconosciuto.');
 return s;
}
export function deftExplorerEnabled(a,refs=[]){try{return level(a,refs)>0&&deftExplorerState(a).enabled;}catch{return false;}}
export function deftExpertise(a,skill,refs=[]){return deftExplorerEnabled(a,refs)&&norm(deftExplorerState(a).skill)===norm(skill)&&permanentSkillKeys(a).includes(norm(skill));}
export function deftLanguages(a,refs=[]){return deftExplorerEnabled(a,refs)?deftExplorerState(a).languages:[];}
export function deftRoving(a,refs=[]){return deftExplorerEnabled(a,refs)&&level(a,refs)>=6&&!activePolymorph(a);}
export function deftSpeed(a,refs=[]){return deftRoving(a,refs)?1.5:0;}
export function deftExplorerInfo(a,refs=[],dynamic){
 const l=level(a,refs);if(!l)return null;const state=deftExplorerState(a);
 const other={...a,ranger_esploratore_esperto_gioco:{...state,enabled:false}};
 const known=new Set((trainingGroups(other,refs).find(r=>r.label==='Linguaggi')?.values??[]).map(norm));
 const skills=Object.keys(skillAbilities).filter(s=>permanentSkillKeys(a).includes(norm(s)));
 const f=l>=10&&state.enabled?classFeatures(a,refs).find(r=>r.id==='ranger-tireless'):null;
 const wisdom=integer(liveCheckScore(a,"sag",dynamic),1,30),pendingWisdom=dynamic?.enabled===true&&dynamic.hasActive===true&&dynamic.status==="loading";
 return {level:l,state,skills,languages:languages.filter(k=>!known.has(norm(k))),feature:f,pool:f?featurePool(a,f):null,wisdomModifier:wisdom===null?null:Math.floor((wisdom-10)/2),pendingWisdom};
}
export function toggleDeftExplorer(a,enabled,refs=[]){
 if(!level(a,refs)||typeof enabled!=='boolean')throw Error('Esploratore Esperto richiede un livello da Ranger 2014.');
 return {ranger_esploratore_esperto_gioco:{...deftExplorerState(a),enabled}};
}
export function learnCanny(a,{skill,language1,language2}={},refs=[]){
 const p=deftExplorerInfo(a,refs);
 if(!p?.state.enabled||p.state.skill||!p.skills.includes(skill)||language1===language2||![language1,language2].every(l=>p.languages.includes(l)))throw Error('Astuto: scegli una competenza già posseduta e due lingue nuove distinte.');
 return {ranger_esploratore_esperto_gioco:{...p.state,skill,languages:[language1,language2]}};
}
export function rangerTireless(a,{die,keepExisting}={},refs=[],dynamic){
 const p=deftExplorerInfo(a,refs,dynamic),d=integer(die,1,8),hp=gameVitals(a);
 if(p?.pendingWisdom)throw Error("Instancabile: attendi il calcolo dell’equipaggiamento attivo.");
 if(!p?.feature||!p.pool.available||classIncapacitated(a)||activePolymorph(a)||actionBlock(a,'action')||d===null||p.wisdomModifier===null||hp.temporary>0&&typeof keepExisting!=='boolean')throw Error('Instancabile: 1d8 effettivo, azione disponibile, utilizzo e scelta dei PF temporanei esistenti.');
 const amount=Math.max(1,d+p.wisdomModifier),kept=hp.temporary>0&&keepExisting===true;
 return {...consumeTurnAction(a,'action'),...adjustClassPool(a,p.feature,1),...(kept?{}:changeVitals(a,'temporary',amount,{sourceRefs:refs})),ranger_esploratore_esperto_gioco:{...p.state,lastTireless:{die:d,amount,kept,round:turnState(a).round}}};
}
export function restDeftExplorer(a,rest,refs=[]){
 if(rest!=='breve'||!deftExplorerEnabled(a,refs)||level(a,refs)<10)return {};
 const exhausted=integer(a.indebolimento??a.livello_indebolimento??0,0,6),protectedFatigue=a.cronurgia_gioco?chronurgyState(a).fatigue:0;
 return exhausted!==null&&exhausted<6&&exhausted>protectedFatigue?{indebolimento:String(exhausted-1)}:{};
}
