import {rangerOption} from "./optionalRanger";
import {deftExplorerEnabled,deftExpertise,deftExplorerState,deftLanguages,deftRoving} from "./deftExplorer";
import {gameClassContexts} from './classFeatures';
import {normalizeRuleName as norm} from './transformationState';
// D&D Basic Rules 2014, Ranger: Favored Enemy and Natural Explorer.
// https://www.dndbeyond.com/sources/dnd/basic-rules-2014/classes
export const rangerEnemyTypes=[['aberration','Aberrazioni'],['beast','Bestie'],['celestial','Celestiali'],['construct','Costrutti'],['dragon','Draghi'],['elemental','Elementali'],['fey','Folletti'],['fiend','Immondi'],['giant','Giganti'],['monstrosity','Mostruosità'],['ooze','Melme'],['plant','Piante'],['undead','Non morti'],['humanoid','Due razze umanoidi']];
export const rangerTerrains=[['arctic','Artico'],['coast','Costa'],['desert','Deserto'],['forest','Foresta'],['grassland','Prateria'],['mountain','Montagna'],['swamp','Palude'],['underdark','Sottosuolo']];
const clean=v=>typeof v==='string'?v.trim():'';
const label=(rows,key)=>rows.find(r=>r[0]===key)?.[1];
const unique=values=>new Set(values.map(norm)).size===values.length;
export const rangerLevel2014=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==='ranger'&&c.edition==='2014')?.level??0;
export function rangerExploration(a,refs=[]){
 const level=rangerLevel2014(a,refs),enemyLimit=level?1+(level>=6)+(level>=14):0,terrainLimit=level?1+(level>=6)+(level>=10):0;
 // A corrupt saved selection never creates a new proficiency, and unrelated
 // edits must not rewrite the saved record. Choices are separate from class level.
 const raw=a.ranger_esplorazione_gioco??{},enemies=Array.isArray(raw.enemies)?raw.enemies:[],terrains=Array.isArray(raw.terrains)?raw.terrains:[];
 const validEnemies=enemies.every(e=>e&&label(rangerEnemyTypes,e.type)&&typeof e.language==='string'&&e.language.length<=80&&Array.isArray(e.races)&&(e.type==='humanoid'?e.races.length===2&&e.races.every(r=>clean(r).length>0&&clean(r).length<=80)&&unique(e.races):e.races.length===0));
 const validTerrains=terrains.every(t=>Boolean(label(rangerTerrains,t)))&&new Set(terrains).size===terrains.length;
 const uniqueEnemies=unique(enemies.flatMap(e=>e?.type==='humanoid'?(Array.isArray(e.races)?e.races.map(r=>'humanoid:'+r):[]):[e?.type??'']));
 const validRaw=typeof raw==='object'&&!Array.isArray(raw)&&(!Object.hasOwn(raw,'enemies')||Array.isArray(raw.enemies))&&(!Object.hasOwn(raw,'terrains')||Array.isArray(raw.terrains));
 const valid=validRaw&&validEnemies&&validTerrains&&uniqueEnemies&&(!level||enemies.length<=enemyLimit&&terrains.length<=terrainLimit);
 return {level,enemyLimit,terrainLimit,deft:deftExplorerEnabled(a,refs),valid,enemies:valid&&level?enemies:[],terrains:valid&&level?terrains:[]};
}
export function chooseRangerEnemy(a,{type,race1='',race2='',language=''}={},refs=[]){
 const state=rangerExploration(a,refs);
 if(rangerOption(a,"foe",refs)||!state.valid||state.enemies.length>=state.enemyLimit||!label(rangerEnemyTypes,type))throw Error('Nessuna scelta di nemico prescelto disponibile.');
 const races=type==='humanoid'?[clean(race1),clean(race2)]:[],lang=clean(language);
 if(type==='humanoid'&&(!races.every(r=>r.length>0&&r.length<=80)||!unique(races))||lang.length>80)throw Error('Scegli due razze umanoidi distinte e una lingua valida, se parlata.');
 const used=state.enemies.flatMap(e=>e.type==='humanoid'?e.races.map(r=>'humanoid:'+r):[e.type]);
 const next=type==='humanoid'?races.map(r=>'humanoid:'+r):[type];
 if(!unique([...used,...next]))throw Error('Nemico già prescelto.');
 const patch={ranger_esplorazione_gioco:{enemies:[...state.enemies,{type,races,language:lang}],terrains:state.terrains}};
 const previous=Array.isArray(a.linguaggi)?a.linguaggi:typeof a.linguaggi==='string'?a.linguaggi.split(/[,;\n]/).map(s=>s.trim()).filter(Boolean):[];
 if(lang&&!previous.some(v=>norm(typeof v==='string'?v:v?.nome??v?.name)===norm(lang)))patch.linguaggi=[...previous,lang];
 return patch;
}
export function chooseRangerTerrain(a,terrain,refs=[]){
 const state=rangerExploration(a,refs);
 if(state.deft||!state.valid||state.terrains.length>=state.terrainLimit||!label(rangerTerrains,terrain)||state.terrains.includes(terrain))throw Error('Terreno non disponibile o già prescelto.');
 return {ranger_esplorazione_gioco:{enemies:state.enemies,terrains:[...state.terrains,terrain]}};
}
export function rangerFavoredEnemy(a,{kind,key,skill,rangerPurpose,rangerEnemyType,rangerEnemyRace},refs=[]){
 if(rangerOption(a,'foe',refs)||!['skill','ability'].includes(kind))return false;
 const state=rangerExploration(a,refs);
 if(!state.level||!state.enemies.some(e=>e.type===rangerEnemyType&&(e.type!=='humanoid'||e.races.some(r=>norm(r)===norm(rangerEnemyRace)))))return false;
 return rangerPurpose==='track'&&kind==='skill'&&key==='sag'&&norm(skill)==='sopravvivenza'||rangerPurpose==='recall'&&key==='int';
}
export function rangerTerrainExpertise(a,{kind,key,rangerTerrain}={},refs=[]){
 if(kind!=='skill'||!['int','sag'].includes(key))return false;
 const s=rangerExploration(a,refs);return !s.deft&&s.terrains.includes(rangerTerrain);
}
export function rangerExplorationEntries(a,refs=[]){
 const state=rangerExploration(a,refs);
 const enemy=state.enemies.map(e=>e.type==='humanoid'?e.races.join(' e '):label(rangerEnemyTypes,e.type));
 return [...(rangerOption(a,'foe',refs)?['Avversario Prescelto']:enemy.length?['Nemico prescelto: '+enemy.join(' · ')]:[]),...(!state.deft&&state.terrains.length?['Esploratore nato: '+state.terrains.map(v=>label(rangerTerrains,v)).join(' · ')]:[]),...(rangerOption(a,'primal',refs)?['Consapevolezza Primitiva']:[]),...(rangerOption(a,'veil',refs)?['Velo della Natura']:[]),...(state.deft?['Esploratore Esperto',...(deftExpertise(a,deftExplorerState(a).skill,refs)?['Astuto: '+deftExplorerState(a).skill+' · '+deftLanguages(a,refs).join(' · ')]:[]),...(deftRoving(a,refs)?['Girovago: velocità +1,5 m, scalare e nuotare']:[]),...(state.level>=10?['Instancabile']:[])]:[])];
}
export function rangerAwarenessRange(a,terrain,refs=[]){
 if(!rangerLevel2014(a,refs))return 0;
 if(terrain&&!label(rangerTerrains,terrain))throw Error('Terreno non riconosciuto.');
 const s=rangerExploration(a,refs);return !s.deft&&s.terrains.includes(terrain)?6:1;
}
