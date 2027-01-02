import {gameClassContexts} from './classFeatures';
import {metamagicChoiceState} from './advancedClassRules';
import {metamagicDefinitions} from './metamagicOptions';
// Owner Italian Tasha, p. 71 (Sorcerous Versatility). At an actual
// Sorcerer ASI level, replace at most one class-origin Metamagic option
// OR one cantrip learned through Sorcerer Spellcasting, independent of ASI.
export function sorcererVersatilityOptions(a,className,nextLevel,refs=[]){
 const c=gameClassContexts(a,refs).find(r=>r.id==='sorcerer'&&r.edition==='2014'&&r.name===className&&r.level+1===Number(nextLevel));
 if(!c||![4,8,12,16,19].includes(Number(nextLevel)))return {from:[],to:[]};
 let state;try{state=metamagicChoiceState(a,refs);}catch{return {from:[],to:[]};}
 return {from:metamagicDefinitions.filter(r=>state.classKnown.includes(r.id)),to:metamagicDefinitions.filter(r=>!state.known.includes(r.id))};
}
export function sorcererVersatilityPatch(a,className,nextLevel,choice={},refs=[]){
 if(!choice.sorcererMetaFrom&&!choice.sorcererMetaTo)return {};
 if(String(choice.cantripFrom??'').trim()!==''||choice.cantripTo)throw Error('Stregoneria Versatile: sostituisci una sola Metamagia di classe oppure un trucchetto.');
 const p=sorcererVersatilityOptions(a,className,nextLevel,refs),from=choice.sorcererMetaFrom,to=choice.sorcererMetaTo;
 if(!p.from.some(r=>r.id===from)||!p.to.some(r=>r.id===to))throw Error('Scegli una Metamagia appresa tramite Stregone e una nuova opzione non conosciuta.');
 const state=metamagicChoiceState(a,refs);return {metamagia_conosciuta:state.classKnown.map(v=>v===from?to:v)};
}
