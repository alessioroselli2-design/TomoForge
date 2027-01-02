import {gameClassContexts,classSpellcasting,spellClassCandidates,classIncapacitated,classFeatures,featurePool,adjustClassPool} from "./classFeatures";
import {turnState,actionBlock,consumeTurnAction} from "./turnActions";
import {normalizeRuleName as norm} from "./transformationState";
import {activePolymorph} from "./shapechanger";
import {reviewedSpellCandidates,verifiedSpellMechanics} from "./verifiedSpellMechanics";
import {resolveCheck} from "./checkRules";
export const arcaneTrickster=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="rogue"&&c.edition==="2014"&&c.level>=3&&["mistificatore arcano","arcane trickster"].includes(c.sub))??null;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
const int=(v,min,max)=>/^-?\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const number=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const able=a=>!classIncapacitated(a)&&!activePolymorph(a);
const levelOf=card=>{const s=String(card?.attributes?.livello??"").trim().toLowerCase();return s==="trucchetto"?0:/^[0-9](?:\s*°)?(?:\s*livello)?$/.test(s)?Number(s[0]):null;};
export const isMageHandName=name=>["mano magica","mage hand"].includes(norm(name));
export function arcaneMageHand(a,card,options={}){return Boolean(isMageHandName(card?.name)&&levelOf(card)===0&&arcaneTrickster(a,options.sourceRefs)&&reviewedSpellCandidates(card,options.catalog).length);}
export function tricksterState(a){
 const s=a.mistificatore_gioco;if(s==null)return {version:1,hand:null,distract:null,stolen:null};
 if(s.version!==1||s.hand!==null&&(!text(s.hand.effectId)||typeof s.hand.invisible!=="boolean")||s.distract!==null&&(!text(s.distract.target)||int(s.distract.round,1,999999)===null)||s.stolen!==null&&(!text(s.stolen.name)||int(s.stolen.level,1,4)===null||int(s.stolen.rounds,1,4800)===null||!text(s.stolen.caster)))throw Error("Registro Mistificatore Arcano non riconosciuto.");return s;
}
export function mageHandCastPatch(a,card,options={}){
 if(!arcaneMageHand(a,card,options))return {};
 if(!text(options.id))throw Error("Identificativo del lancio Mano Magica non valido.");
 const s=tricksterState(a);return {mistificatore_gioco:{...s,hand:{effectId:options.id,invisible:options.arcaneHandInvisible!==false},distract:null}};
}
export function activeMageHand(a,refs=[]){
 if(!arcaneTrickster(a,refs)||activePolymorph(a))return null;
 const h=tricksterState(a).hand;return h&&Array.isArray(a.effetti_attivi)&&a.effetti_attivi.some(r=>r.id===h.effectId&&r.kind==="spell"&&isMageHandName(r.name))?h:null;
}
export function legerdemain(a,{task,object,distance,weight,action="bonus",hidden=false,sleightRoll="",opposingPerception="",tool,toolRoll="",toolDC=""}={},refs=[],dynamic,catalog){
 const h=activeMageHand(a,refs),valid=["stow","retrieve","pick","disarm","manipulate","open","pour"];
 if(!h||!able(a)||!valid.includes(task)||!text(object)||!number(distance,9)||!number(weight,4.5)||!["action","bonus"].includes(action)||actionBlock(a,action))throw Error("Mano Magica Leggiera: mano attiva entro 9 m, oggetto fino a 4,5 kg e azione o azione bonus.");
 let result={task,object:object.trim(),distance:Number(distance),weight:Number(weight),invisible:h.invisible},patch={};
 if(["pick","disarm"].includes(task)){
  const row=catalog?.edition==="2014"&&catalog.tools?.find(r=>r.id===tool&&r.source?.edition==="2014"),dc=int(toolDC,1,99);
  if(!row||!["arnesi da scasso","thieves tools","thieves' tools"].includes(norm(row.key??row.name))||dc===null)throw Error("Serratura o trappola: scegli arnesi da scasso verificati e CD effettiva.");
  const check=resolveCheck(a,{kind:"tool",tool,ability:"des",roll:toolRoll},refs,dynamic,catalog);patch=check.patch;result={...result,toolTotal:check.total,dc,success:check.total>=dc};
 }
 if(hidden){
  const opposed=int(opposingPerception,-30,99);if(opposed===null)throw Error("Mano nascosta: prova contrapposta Rapidità di Mano contro Percezione effettiva.");
  const c=resolveCheck({...a,...patch},{kind:"skill",skill:"Rapidità di Mano",roll:sleightRoll},refs,dynamic,catalog);patch={...patch,...c.patch};result={...result,sleightTotal:c.total,opposed,unnoticed:c.total>opposed};
 }
 return {...patch,...consumeTurnAction({...a,...patch},action),mistificatore_gioco:{...tricksterState(a),lastHand:result}};
}
export function versatileTrickster(a,{target,handDistance,targetDistance}={},refs=[]){
 if(!(arcaneTrickster(a,refs)?.level>=13)||!activeMageHand(a,refs)||!able(a)||!text(target)||!number(handDistance,9)||!number(targetDistance,1.5)||actionBlock(a,"bonus"))throw Error("Ingannatore Versatile: mano attiva entro 9 m e creatura entro 1,5 m dalla mano, azione bonus.");
 return {...consumeTurnAction(a,"bonus"),mistificatore_gioco:{...tricksterState(a),distract:{target:target.trim(),round:turnState(a).round}}};
}
export function tricksterDistracted(a,refs=[]){if(!a.mistificatore_gioco?.distract)return null;const d=arcaneTrickster(a,refs)?.level>=13&&tricksterState(a).distract;return d&&d.round===turnState(a).round?d:null;}
export function tricksterAdvantage(a,target,refs=[]){return Boolean(target&&tricksterDistracted(a,refs)&&norm(target)===norm(tricksterDistracted(a,refs).target));}
export function magicalAmbushPlan(a,card,level,options={}){
 if(!(arcaneTrickster(a,options.sourceRefs)?.level>=9)||!reviewedSpellCandidates(card,options.catalog).length)return null;
 const verified=verifiedSpellMechanics(card,options.catalog),attrs=verified.attributes??{};
 if(!(attrs.richiede_tiro_salvezza===true||attrs.danno_dadi_verificati?.mode==="save"||typeof attrs.tiro_salvezza==="string"&&attrs.tiro_salvezza.trim()&&!["no","nessuno","-"].includes(norm(attrs.tiro_salvezza))))return null;
 return {casters:spellClassCandidates(a,card,level,options).filter(c=>c.maxKnownLevel>=level&&Number.isInteger(c.dc)),damageSave:attrs.danno_dadi_verificati?.mode==="save"};
}
export function magicalAmbush(a,card,level,options={}){
 if(!options.magicalAmbush)return null;
 const p=magicalAmbushPlan(a,card,level,options),i=options.magicalAmbush;
 if(!p||!text(i.target)||i.hidden!==true)throw Error("Imboscata Magica: creatura effettiva dalla quale sei nascosto all’atto del lancio.");
 const caster=p.casters.find(c=>c.id===i.caster)??(p.casters.length===1?p.casters[0]:null),first=int(i.first,-30,99),second=int(i.second,-30,99);
 if(!caster||first===null||i.externalAdvantage!==true&&second===null)throw Error("Imboscata Magica: classe effettiva e risultati del tiro salvezza con svantaggio.");
 const total=i.externalAdvantage===true?first:Math.min(first,second);return {target:i.target.trim(),caster:caster.id,dc:caster.dc,total,success:total>=caster.dc,damageSave:p.damageSave};
}
export function spellThiefPool(a,refs=[]){const f=classFeatures(a,refs).find(r=>r.id==="spell-thief");return f?{feature:f,pool:featurePool(a,f)}:null;}
export function recordSpellTheft(a,{card,caster,targeted,actualCastLevel,save}={},refs=[],catalog){
 const c=arcaneTrickster(a,refs),p=spellThiefPool(a,refs),level=levelOf(card),cast=int(actualCastLevel,0,9),n=int(save,-30,99),own=classSpellcasting(a,refs).find(r=>r.id==="rogue");
 if(!(c?.level>=17)||!able(a)||!p?.pool.available||actionBlock(a,"reaction")||!text(caster)||targeted!==true||!card||!reviewedSpellCandidates(card,catalog).length||level===null||cast===null||cast<level||level===0&&cast!==0||n===null||!Number.isInteger(own?.dc))throw Error("Ladro di Incantesimi: reazione immediata a incantesimo verificato che ti bersaglia o include, TS reale dell’incantatore.");
 const success=n>=own.dc,stolen=!success&&level>=1&&cast<=own.maxSpellLevel?{name:card.name,level,caster:caster.trim(),rounds:4800}:null,s=tricksterState(a);
 return {...consumeTurnAction(a,"reaction"),...adjustClassPool(a,p.feature,1),mistificatore_gioco:{...s,stolen:stolen??s.stolen,lastTheft:{name:card.name,caster:caster.trim(),save:n,dc:own.dc,negated:!success,stolen:Boolean(stolen)}}};
}
export function stolenSpell(a,card,level,options={}){
 if(!a.mistificatore_gioco?.stolen)return false;
 const c=arcaneTrickster(a,options.sourceRefs),s=c?.level>=17?tricksterState(a).stolen:null;
 return Boolean(s&&s.rounds>0&&s.level===level&&norm(s.name)===norm(card?.name)&&reviewedSpellCandidates(card,options.catalog).length);
}
export function elapseTrickster(a,rounds){if(a.mistificatore_gioco==null)return {};const s=tricksterState(a);return {mistificatore_gioco:{...s,distract:null,stolen:s.stolen&&s.stolen.rounds>rounds?{...s.stolen,rounds:s.stolen.rounds-rounds}:null}};}
