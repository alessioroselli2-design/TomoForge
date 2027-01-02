import {gameClassContexts,classIncapacitated} from './classFeatures';
import {elapsedActivityPatch} from './characterLivingCards';
// Owner Italian Tasha, printed pp.39–40. Stored characters already owned the
// map by default; a lost or put-away map stops only its own granted spells.
export const starMapForms=Object.freeze(['Pergamena di costellazioni','Tavoletta con fori','Pelle con segni in rilievo','Raccolta di carte celesti','Cristallo che proietta costellazioni','Dischi di vetro con costellazioni']);
export const starMapHeld=a=>a?.carta_celeste_smarrita!==true&&a?.carta_celeste_riposta!==true;
function available(a,refs){return gameClassContexts(a,refs).some(c=>c.id==='druid'&&c.edition==='2014'&&c.sub==='circolo delle stelle'&&c.level>=2);}
export function starMapChange(a,operation,options={},refs=[]){
 if(!available(a,refs))throw Error('Carta Celeste non disponibile.');
 const lost=a.carta_celeste_smarrita===true;
 if(operation==='lose'&&!lost)return {carta_celeste_smarrita:true,carta_celeste_riposta:false};
 if(operation==='stow'&&!lost&&starMapHeld(a))return {carta_celeste_riposta:true};
 if(operation==='hold'&&!lost&&!starMapHeld(a))return {carta_celeste_riposta:false};
 if(operation==='form'&&!lost&&starMapForms.includes(options.form))return {carta_celeste_aspetto:options.form};
 if(operation==='recreate'&&lost){
  const minutes=Number(options.minutes);
  if(String(options.minutes??'').trim()===''||!Number.isSafeInteger(minutes)||minutes<60||minutes>99999||classIncapacitated(a,refs))throw Error('Completa almeno un’ora di rituale per ricreare la Carta Celeste, mentre sei cosciente.');
  if(options.alreadyTracked!==undefined&&typeof options.alreadyTracked!=='boolean')throw Error('Tempo del rituale non riconosciuto.');
  // The ritual can occur during a rest: do not advance time twice. The
  // recreation itself never restores Guiding Bolt or other rest resources.
  return {...(options.alreadyTracked===true?{}:elapsedActivityPatch(a,minutes*10)),carta_celeste_smarrita:false,carta_celeste_riposta:false};
 }
 throw Error('Azione Carta Celeste non valida per lo stato attuale.');
}
