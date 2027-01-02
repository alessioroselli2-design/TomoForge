import {devilSightSees,ghostDarkvisionSees,sensoryAttackUnavailable} from "./warlockSenses";
import {blindFightingSees} from "./optionalCombatStyles";
import {gameClassContexts,classIncapacitated} from './classFeatures';
import {elapsedActivityPatch,activeEffects} from './characterLivingCards';
import {rangerOption} from './optionalRanger';
import {activePolymorph} from './shapechanger';
import {consumeTurnAction,actionBlock} from './turnActions';
import {normalizeRuleName as norm} from './transformationState';
// PHB 2014, owner Italian physical page 105 (printed 104).
const level=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==='ranger'&&c.edition==='2014')?.level??0;
export const rangerCamouflageEligible=(a,refs=[])=>level(a,refs)>=10&&!rangerOption(a,'veil',refs)&&!activePolymorph(a);
export const rangerVanishEligible=(a,refs=[])=>level(a,refs)>=14&&!activePolymorph(a);
export const feralSenses=(a,refs=[])=>level(a,refs)>=18&&!activePolymorph(a);
export function rangerCamouflageState(a){const s=a.ranger_mimetismo_gioco;if(s==null)return {version:1,stage:'none'};if(s.version!==1||!['none','ready','hidden'].includes(s.stage))throw Error('Registro Nascondersi in Piena Vista non riconosciuto.');return s;}
export function rangerCamouflageActive(a,refs=[]){return rangerCamouflageEligible(a,refs)&&rangerCamouflageState(a).stage==='hidden';}
export function endRangerCamouflage(a){return a.ranger_mimetismo_gioco&&rangerCamouflageState(a).stage==='hidden'?{ranger_mimetismo_gioco:{version:1,stage:'none'}}:{};}
export function prepareRangerCamouflage(a,{materials,minuteElapsed}={},refs=[]){
 if(!rangerCamouflageEligible(a,refs)||classIncapacitated(a)||materials!==true||minuteElapsed!==true)throw Error('Nascondersi in Piena Vista: un minuto effettivo e materiali naturali adatti.');
 return {...elapsedActivityPatch(a,10),ranger_mimetismo_gioco:{version:1,stage:'ready'}};
}
export function rangerCamouflageBonus(a,kind,skill,refs=[]){return kind==='skill'&&norm(skill)==='furtivita'&&rangerCamouflageActive(a,refs)?10:0;}
// The only exception to breaking camouflage with an action is the first
// actual hide attempt against a sufficiently large solid surface.
export function rangerHideCheck(a,{mode,surface,bonus,target,perception,hideAllowed}={},refs=[]){
 if(!mode)return {bonus:0,patch:{}};
 if(!['surface','vanish'].includes(mode)||classIncapacitated(a)||mode==='surface'&&(!rangerCamouflageEligible(a,refs)||rangerCamouflageState(a).stage!=='ready'||surface!==true)||mode==='vanish'&&!rangerVanishEligible(a,refs)||bonus===true&&!rangerVanishEligible(a,refs))throw Error('Nascondersi: registra la superficie adatta dopo la mimetizzazione, oppure l’azione bonus Svanire.');
 let facts=null;if(target!==undefined||perception!==undefined||hideAllowed!==undefined){const dc=Number(perception);if(typeof target!=='string'||!target.trim()||target.trim().length>100||String(perception??'').trim()===''||!Number.isInteger(dc)||dc<0||dc>99||hideAllowed!==true)throw Error('Nascondersi: conferma l’occasione effettiva, la creatura e la CD di Percezione stabilita dal Master.');facts={target:target.trim(),perception:dc,mode};}
 const action=mode==='vanish'||bonus===true?'bonus':'action';if(actionBlock(a,action))throw Error(actionBlock(a,action));
 return {bonus:mode==='surface'?10:0,facts,patch:{...consumeTurnAction(a,action),...(mode==='surface'?{ranger_mimetismo_gioco:{version:1,stage:'hidden'}}:{})}};
}
// Record a named observation, not an unconditional hidden flag. A legacy
// numerical check without actual table facts remains a calculation only.
export function rangerHideOutcome(hiding,total){if(!hiding?.facts)return {};if(!Number.isInteger(total)||total<-30||total>199)throw Error('Esito Furtività non valido.');const {perception,target,mode}=hiding.facts;return {ranger_nascondersi_gioco:{version:1,last:{target,perception,mode,total,success:total>=perception}}};}
const named=v=>typeof v==='string'&&v.trim().length>0&&v.trim().length<=100;
export function rangerHideLast(a){const s=a.ranger_nascondersi_gioco;if(s==null)return null;const p=s.last;if(s.version!==1||!p||!named(p.target)||!['surface','vanish'].includes(p.mode)||!Number.isInteger(p.perception)||p.perception<0||p.perception>99||!Number.isInteger(p.total)||p.total<-30||p.total>199||p.success!==(p.total>=p.perception))throw Error('Registro Furtività Ranger non riconosciuto.');return p;}
export function leaveRangerTrail(a,leave,refs=[]){if(!rangerVanishEligible(a,refs)||typeof leave!=='boolean')throw Error('Svanire non disponibile.');return {ranger_lascia_tracce_gioco:leave};}
export function rangerTrailEvent(a,{tracker,kind}={},refs=[]){if(!rangerVanishEligible(a,refs)||!named(tracker)||!['magical','nonmagical'].includes(kind))throw Error('Svanire: registra chi segue le tracce e il metodo effettivo.');return {ranger_tracce_gioco:{version:1,last:{tracker:tracker.trim(),kind,blocked:kind==='nonmagical'&&a.ranger_lascia_tracce_gioco!==true}}};}
export function rangerTrailLast(a){const s=a.ranger_tracce_gioco;if(s==null)return null;const p=s.last;if(s.version!==1||!p||!named(p.tracker)||!['magical','nonmagical'].includes(p.kind)||typeof p.blocked!=='boolean'||p.kind==='magical'&&p.blocked)throw Error('Registro Svanire non riconosciuto.');return p;}
export function feralLocate(a,{distance,invisible,hidden}={},refs=[]){
 if(!feralSenses(a,refs)||typeof invisible!=='boolean'||typeof hidden!=='boolean'||String(distance??'').trim()===''||!Number.isFinite(Number(distance))||Number(distance)<0)throw Error('Sensi Ferini: distanza, invisibilità e nascondimento effettivi.');
 const sensesLost=activeEffects(a).some(r=>r.kind==='condition'&&['accecato','accecata','assordato','assordata','blinded','deafened'].includes(norm(r.name)));
 return invisible&&Number(distance)<=9&&!hidden&&!sensesLost;
}
export function feralLocationEvent(a,{target,position='',distance,invisible,hidden}={},refs=[]){if(!named(target)||typeof position!=='string'||position.length>100)throw Error('Sensi Ferini: registra la creatura effettiva e la posizione, se percepita.');const located=feralLocate(a,{distance,invisible,hidden},refs);if(located&&!named(position)||!located&&position.trim())throw Error('Indica la posizione soltanto quando percepita.');return {ranger_sensi_ferini_gioco:{version:1,last:{target:target.trim(),distance:Number(distance),invisible,hidden,located,position:position.trim()}}};}
export function feralLocationLast(a){const s=a.ranger_sensi_ferini_gioco;if(s==null)return null;const p=s.last;if(s.version!==1||!p||!named(p.target)||!Number.isFinite(p.distance)||p.distance<0||typeof p.invisible!=='boolean'||typeof p.hidden!=='boolean'||typeof p.located!=='boolean'||typeof p.position!=='string'||p.position.length>100||p.located&&(!p.invisible||p.hidden||p.distance>9||!named(p.position))||!p.located&&p.position!=='')throw Error('Registro Sensi Ferini non riconosciuto.');return p;}
export function unseenTargetDisadvantage(a,input={},refs=[]){
 const {unseenTarget,targetCreature=true}=input;
 if(unseenTarget!==undefined&&typeof unseenTarget!=='boolean')throw Error('Visibilità del bersaglio non riconosciuta.');
 return (unseenTarget===true||sensoryAttackUnavailable(a,input,refs))&&!devilSightSees(a,input,refs)&&!ghostDarkvisionSees(a,input,refs)&&!blindFightingSees(a,input,refs)&&(targetCreature===false||!feralSenses(a,refs));
}
