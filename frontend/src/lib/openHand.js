import {gameClassContexts,classIncapacitated,classFeatures,featurePool,adjustClassPool} from "./classFeatures";
import {turnState,actionBlock,consumeTurnAction} from "./turnActions";
import {normalizeRuleName as norm} from "./transformationState";
import {activePolymorph} from "./shapechanger";
import {attackLedger} from "./combatActions";
export const openHand=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="monk"&&c.edition==="2014"&&["via della mano aperta","way of the open hand"].includes(c.sub)&&c.level>=3)??null;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.length<=100;
const meters=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const int=(v,min,max)=>/^\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const able=(a,refs)=>Boolean(openHand(a,refs)&&!classIncapacitated(a)&&!activePolymorph(a));
export function openHandDC(a,refs=[]){const wis=int(a.sag,1,30),level=int(a.livello,1,20);return openHand(a,refs)&&wis!==null&&level!==null?8+2+Math.floor((level-1)/4)+Math.floor((wis-10)/2):null;}
export function openHandState(a){const s=a.mano_aperta_gioco;if(s==null)return {version:1,tranquil:false,palm:null,noReactions:[],lastSanctuary:null,lastPalm:null};if(s.version!==1||typeof s.tranquil!=="boolean"||s.noReactions!==undefined&&(!Array.isArray(s.noReactions)||s.noReactions.some(r=>!text(r.target)||!Number.isInteger(r.untilRound)))||s.palm!==null&&(!text(s.palm.target)||!Number.isInteger(s.palm.rounds)||s.palm.rounds<1||s.palm.rounds>288000))throw Error("Registro Mano Aperta non riconosciuto.");return s;}
export function openHandCandidates(a,refs=[]){if(!able(a,refs))return [];return attackLedger(a).map((r,index)=>({...r,index})).filter(r=>r.channel==="bonus"&&r.bonusFeature==="flurry"&&r.outcome!=="miss"&&r.targetCreature!==false&&!r.openHand);}
export function openHandTechnique(a,{index,target,kind,save="",pushed=""}={},refs=[]){
 const hit=openHandCandidates(a,refs).find(r=>r.index===Number(index)),dc=openHandDC(a,refs);
 if(!hit||!text(target)||!["prone","push","no-reaction"].includes(kind)||dc===null||kind!=="no-reaction"&&!["success","failure"].includes(save)||kind==="push"&&save==="failure"&&!meters(pushed,4.5))throw Error("Tecnica della Mano Aperta richiede un colpo reale della Raffica, un bersaglio e l’esito del TS.");
 const known=[hit.hunterTarget,hit.scoutTarget,hit.mobileTarget,hit.slayerTarget,hit.horizonTarget,hit.hexTarget].filter(text);if(known.some(t=>norm(t)!==norm(target)))throw Error("Indica la creatura effettivamente colpita.");
 const row={target:target.trim(),kind,dc,save:kind==="no-reaction"?null:save,...(kind==="push"?{pushed:save==="failure"?Number(pushed):0}:{}),...(kind==="no-reaction"?{untilRound:turnState(a).round+1}:{})};
 const state=openHandState(a),records=state.noReactions??[];return {...(kind==="no-reaction"?{mano_aperta_gioco:{...state,noReactions:[...records.filter(r=>norm(r.target)!==norm(target)),{target:target.trim(),untilRound:row.untilRound}]}}:{}),turno_gioco:{...turnState(a),attacks:attackLedger(a).map((r,i)=>i===hit.index?{...r,openHand:row}:r)}};
}
export function restOpenHand(a,rest,refs=[]){
 const c=openHand(a,refs);if(!c&&!a.mano_aperta_gioco)return {};
 const s=openHandState(a),rounds=rest==="lungo"?4800:600,palm=s.palm&&s.palm.rounds>rounds?{...s.palm,rounds:s.palm.rounds-rounds}:null;
 return {mano_aperta_gioco:{...s,palm,noReactions:[],tranquil:rest==="lungo"?Boolean(c?.level>=11):s.tranquil}};
}
export function elapseOpenHand(a,rounds){if(a.mano_aperta_gioco==null)return {};const s=openHandState(a);return {mano_aperta_gioco:{...s,noReactions:(s.noReactions??[]).filter(r=>r.untilRound>=turnState(a).round+rounds),palm:s.palm&&s.palm.rounds>rounds?{...s.palm,rounds:s.palm.rounds-rounds}:null}};}
export function tranquilityActive(a,refs=[]){return Boolean(openHand(a,refs)?.level>=11&&openHandState(a).tranquil&&!activePolymorph(a));}
export function endTranquility(a,refs=[]){return tranquilityActive(a,refs)?{mano_aperta_gioco:{...openHandState(a),tranquil:false}}:{};}
export function tranquilityAttempt(a,{target,kind,save,redirect}={},refs=[]){
 const dc=openHandDC(a,refs);
 if(!tranquilityActive(a,refs)||dc===null||!text(target)||!["attack","harmful-spell"].includes(kind)||!["success","failure"].includes(save)||save==="failure"&&!["other","lost"].includes(redirect))throw Error("Tranquillità: attacco o incantesimo nocivo mirato, TS Saggezza reale; se fallito cambia bersaglio o perde l’attacco.");
 return {mano_aperta_gioco:{...openHandState(a),lastSanctuary:{target:target.trim(),kind,dc,save,result:save==="success"?"allowed":redirect}}};
}
export function breakTranquility(a,{event}={},refs=[]){if(!tranquilityActive(a,refs)||!["attack","enemy-spell","damage-other"].includes(event))throw Error("Registra l’evento reale che termina Santuario.");return endTranquility(a,refs);}
export function palmCandidates(a,refs=[]){
 const c=openHand(a,refs),s=openHandState(a),ki=classFeatures(a,refs).find(f=>f.id==="ki");
 if(!able(a,refs)||c.level<17||s.palm||!ki||featurePool(a,ki).available<3)return [];
 return attackLedger(a).map((r,index)=>({...r,index})).filter(r=>r.outcome!=="miss"&&r.targetCreature!==false&&!r.foregone&&!r.meleeWeapon&&!r.rangedWeapon&&r.mode==="melee"&&["colpo senz’armi","colpo senz'armi"].includes(norm(r.weapon)));
}
export function setQuiveringPalm(a,{index,target}={},refs=[]){
 const hit=palmCandidates(a,refs).find(r=>r.index===Number(index)),c=openHand(a,refs),ki=classFeatures(a,refs).find(f=>f.id==="ki");
 if(!hit||!text(target))throw Error("Palmo Tremante richiede un colpo senz’armi riuscito, 3 Ki e una sola creatura.");
 const known=[hit.hunterTarget,hit.scoutTarget,hit.mobileTarget,hit.slayerTarget,hit.horizonTarget,hit.hexTarget].filter(text);if(known.some(t=>norm(t)!==norm(target)))throw Error("Indica la creatura effettivamente colpita.");
 return {...adjustClassPool(a,ki,3),mano_aperta_gioco:{...openHandState(a),palm:{target:target.trim(),rounds:c.level*14400}}};
}
export function releaseQuiveringPalm(a,{harmless=false,samePlane,save,rolls=[]}={},refs=[]){
 const s=openHandState(a),dc=openHandDC(a,refs);
 if(!openHand(a,refs)||!s.palm||typeof harmless!=="boolean")throw Error("Nessuna vibrazione di Palmo Tremante attiva.");
 if(harmless)return {mano_aperta_gioco:{...s,palm:null,lastPalm:{target:s.palm.target,harmless:true}}};
 if(!able(a,refs)||actionBlock(a,"action")||samePlane!==true||dc===null||!["success","failure"].includes(save)||save==="success"&&(!Array.isArray(rolls)||rolls.length!==10||rolls.some(v=>int(v,1,10)===null)))throw Error("Palmo Tremante: azione, stesso piano, TS Costituzione; su successo registra 10d10 necrotici.");
 return {...consumeTurnAction(a,"action"),...endTranquility(a,refs),mano_aperta_gioco:{...s,tranquil:false,palm:null,lastPalm:{target:s.palm.target,dc,save,zeroHP:save==="failure",damage:save==="success"?rolls.reduce((n,v)=>n+Number(v),0):null}}};
}
