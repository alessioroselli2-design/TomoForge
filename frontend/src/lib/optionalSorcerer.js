import {gameClassContexts,classFeatures,featurePool,classIncapacitated} from './classFeatures';
import {activePolymorph} from './shapechanger';

// Tasha, Italian page 70, Guida Magica. This is a campaign option,
// unlocked at Sorcerer 5 (not total level), sharing the real sorcery pool.
export function magicalGuidanceInfo(a,refs=[]){
 const c=gameClassContexts(a,refs).find(c=>c.id==='sorcerer'&&c.edition==='2014'&&c.level>=5);
 if(!c)return null;
 const enabled=a.guida_magica_gioco;
 if(enabled!==undefined&&typeof enabled!=='boolean')throw Error('Registro Guida Magica non riconosciuto.');
 const feature=classFeatures(a,refs).find(f=>f.id==='sorcery');
 let points=0;try{if(feature)points=featurePool(a,feature).available;}catch{/* ambiguous pools must block use */}
 return {enabled:enabled===true,points,available:enabled===true&&points>0&&!classIncapacitated(a)&&!activePolymorph(a)};
}
export function toggleMagicalGuidance(a,enabled,refs=[]){
 if(!magicalGuidanceInfo(a,refs)||typeof enabled!=='boolean')throw Error('Guida Magica richiede il 5° livello da Stregone.');
 return {guida_magica_gioco:enabled};
}
