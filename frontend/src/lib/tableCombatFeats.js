// Reviewed 2014 Tasha tabletop feats. All resources and outcomes refer only
// to the fictional D&D character's game inventory and dice.
import {hasAdvanceFeat} from './abilityAdvance';
import {gameRuleset,actionBlock,consumeTurnAction,turnState} from './turnActions';
import {classIncapacitated,gameClassContexts} from './classFeatures';
import {ownedWeapons} from './classPlayCatalog';
import {elapsedActivityPatch} from './characterLivingCards';
import {normalizeRuleName as norm} from './transformationState';
export const poisonerKnown=(a,refs=[])=>gameRuleset(a,refs)==='2014'&&hasAdvanceFeat(a,'poisoner');
export const gunnerKnown=(a,refs=[])=>gameRuleset(a,refs)==='2014'&&hasAdvanceFeat(a,'gunner');
const integer=(v,min,max)=>/^\d+$/.test(String(v??''))&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const text=v=>typeof v==='string'&&v.trim().length>0&&v.trim().length<=100;
export function poisonerState(a){
 const s=a.maestria_veleni_gioco;
 if(s==null)return {version:1,doses:0,coats:[],last:null,spentGold:0};
 if(s.version!==1||integer(s.doses,0,9999)===null||!Array.isArray(s.coats)||s.coats.some(c=>!text(c.weaponId)||!text(c.name)||!['weapon','ammo'].includes(c.kind)||integer(c.remaining,1,10)===null)||new Set(s.coats.map(c=>c.weaponId)).size!==s.coats.length||integer(s.spentGold,0,999999)===null)throw Error('Registro del talento Maestria dei Veleni non valido.');
 return s;
}
export function poisonerWeapons(a,catalog,refs=[]){
 const context=gameClassContexts(a,refs)[0];
 return poisonerKnown(a,refs)&&context?.edition==='2014'&&catalog?.edition==='2014'?ownedWeapons(a,catalog,context).filter(w=>w.source?.edition==='2014'&&!w.improvised&&!w.psychicBlade&&!w.beastWeapon&&!w.armorWeapon&&!w.pactWeapon&&typeof w.id==='string'):[];
}
export function poisonerCraft(a,input={},refs=[]){
 const s=poisonerState(a),level=integer(a.livello,1,20),pb=level===null?null:2+Math.floor((level-1)/4);
 if(!poisonerKnown(a,refs)||classIncapacitated(a)||pb===null||input.gameGoldSpent!==true||input.kitPresent!==true||input.hourCompleted!==true||s.doses+pb>9999||s.spentGold+50>999999)throw Error('Registra soltanto un’ora di attività nel gioco già completata, 50 monete d’oro del personaggio e gli strumenti di gioco disponibili.');
 const elapsed=elapsedActivityPatch(a,600),state=poisonerState({...a,...elapsed});
 return {...elapsed,maestria_veleni_gioco:{...state,doses:state.doses+pb,spentGold:state.spentGold+50,last:{kind:'craft',doses:pb,round:turnState({...a,...elapsed}).round}}};
}
export function poisonerCoat(a,catalog,weaponId,refs=[]){
 const s=poisonerState(a),w=poisonerWeapons(a,catalog,refs).find(w=>w.id===weaponId);
 if(!w||!s.doses||classIncapacitated(a)||actionBlock(a,'bonus')||s.coats.some(c=>c.weaponId===weaponId))throw Error('Serve una dose di gioco, un’arma verificata non già preparata e un’azione bonus disponibile.');
 const coat={weaponId:w.id,name:w.name,kind:w.ammunition?'ammo':'weapon',remaining:10};
 return {...consumeTurnAction(a,'bonus'),maestria_veleni_gioco:{...s,doses:s.doses-1,coats:[...s.coats,coat],last:{kind:'coat',name:w.name}}};
}
export const poisonCoating=(a,w)=>poisonerKnown(a)&&w?poisonerState(a).coats.find(c=>c.weaponId===w.id)??null:null;
export function poisonerAttack(a,updated,w,{outcome,creature,input}={}){
 const coat=poisonCoating(a,w);
 if(!coat){if(input)throw Error('Nessuna dose di gioco preparata per questa arma.');return null;}
 if(outcome==='miss'||!creature){
  if(coat.kind!=='ammo'||input?.discard!==true)return null;
  const s=poisonerState(updated);return {patch:{maestria_veleni_gioco:{...s,coats:s.coats.filter(c=>c.weaponId!==coat.weaponId)}},event:{kind:'discard',name:coat.name}};
 }
 if(!['hit','critical'].includes(outcome)||!text(input?.target)||typeof input?.damageDealt!=='boolean')throw Error('Registra la creatura effettivamente colpita e se ha subito danni dall’attacco.');
 const s=poisonerState(updated),event={kind:'hit',target:input.target.trim(),name:coat.name,damage:0,poisoned:false,round:turnState(a).round};
 if(input.damageDealt){
  if(!['success','failure'].includes(input.save))throw Error('Registra l’esito effettivo del TS Costituzione CD 14.');
  event.save=input.save;event.dc=14;
  if(input.save==='failure'){
   if(!Array.isArray(input.dice)||input.dice.length!==2||input.dice.some(d=>integer(d,1,8)===null)||!['normal','resistant','immune','vulnerable'].includes(input.defense)||typeof input.conditionImmune!=='boolean')throw Error('Registra due d8, difesa effettiva del bersaglio e immunità alla condizione.');
   const raw=input.dice.reduce((n,r)=>n+Number(r),0);event.damage=input.defense==='immune'?0:input.defense==='vulnerable'?raw*2:raw;event.dice=input.dice.map(Number);event.resistanceIgnored=input.defense==='resistant';event.poisoned=!input.conditionImmune;event.expiresRound=event.poisoned?event.round+1:null;
  }
 }
 return {patch:{maestria_veleni_gioco:{...s,coats:s.coats.filter(c=>c.weaponId!==coat.weaponId),last:event}},event};
}
export function poisonerElapsed(a,rounds){
 if(!a.maestria_veleni_gioco)return {};
 const s=poisonerState(a);
 return {maestria_veleni_gioco:{...s,coats:s.coats.filter(c=>c.remaining>rounds).map(c=>({...c,remaining:c.remaining-rounds}))}};
}
