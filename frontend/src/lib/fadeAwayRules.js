import {racialTalent} from "./racialTalentRules";
import {classFeatures,featurePool,adjustClassPool,classIncapacitated} from "./classFeatures";
import {turnState,actionBlock,consumeTurnAction} from "./turnActions";
import {activePolymorph} from "./shapechanger";
import {normalizeRuleName as norm} from "./transformationState";
// Xanathar 2014, owner edition p.76. The trigger is actual damage after
// prevention, not a player-confirmed rule condition. Not a concentration effect.
const empty=()=>({version:1,damageRound:null,invisibleUntil:null});
export function fadeAwayState(a){
 const state=a.scomparire_gioco;if(state==null)return empty();
 if(state.version!==1||["damageRound","invisibleUntil"].some(k=>state[k]!==null&&(!Number.isInteger(state[k])||state[k]<1||state[k]>1000000)))throw Error("Registro Scomparire non riconosciuto.");
 return state;
}
export function fadeAwayInfo(a,refs=[]){
 if(!racialTalent(a,"fade-away",refs)||activePolymorph(a))return null;
 const feature=classFeatures(a,refs).find(r=>r.id==="fade-away");
 return feature?{feature,pool:featurePool(a,feature),state:fadeAwayState(a)}:null;
}
export function fadeAwayDamageEvent(a,amount,refs=[]){
 if(!racialTalent(a,"fade-away",refs)||activePolymorph(a)||!Number.isInteger(amount)||amount<=0)return {};
 return {scomparire_gioco:{...fadeAwayState(a),damageRound:turnState(a).round}};
}
export function fadeAwayAvailable(a,refs=[]){
 const p=fadeAwayInfo(a,refs);
 return Boolean(p?.pool.available&&p.state.damageRound===turnState(a).round&&!classIncapacitated(a)&&!actionBlock(a,"reaction"));
}
export function fadeAway(a,refs=[]){
 const p=fadeAwayInfo(a,refs);
 if(!p||!fadeAwayAvailable(a,refs))throw Error("Scomparire richiede danni subiti appena registrati, una reazione e un utilizzo disponibile.");
 return {...consumeTurnAction(a,"reaction"),...adjustClassPool(a,p.feature,1),scomparire_gioco:{...p.state,damageRound:null,invisibleUntil:turnState(a).round+1}};
}
export function fadeAwayInvisible(a,refs=[]){
 return Boolean(racialTalent(a,"fade-away",refs)&&!activePolymorph(a)&&fadeAwayState(a).invisibleUntil!==null&&turnState(a).round<=fadeAwayState(a).invisibleUntil);
}
export function fadeAwayDecline(a){
 return a.scomparire_gioco!=null&&fadeAwayState(a).damageRound!==null?{scomparire_gioco:{...fadeAwayState(a),damageRound:null}}:{};
}
export function endFadeAway(a){
 return a.scomparire_gioco!=null&&(fadeAwayState(a).invisibleUntil!==null||fadeAwayState(a).damageRound!==null)?{scomparire_gioco:empty()}:{};
}
export function spellBreaksFadeAway(mechanics,damageResult,options={}){
 const x=mechanics?.attributes??{},profile=x.danno_dadi_verificati,periodic=x.danno_periodico_verificato;
 const attack=["melee","ranged"].includes(x.attacco_incantesimo)||profile?.mode==="attack";
 const save=x.richiede_tiro_salvezza===true||profile?.mode==="save"||/\b(forza|destrezza|costituzione|intelligenza|saggezza|carisma|strength|dexterity|constitution|intelligence|wisdom|charisma)\b/.test(norm(x.tiro_salvezza));
 const result=damageResult?.total;
 return Boolean(attack||options.veilForcedSave===true||options.veilDamageDealt===true||typeof result==="number"&&result>0||save&&(!periodic||Boolean(options.damageOutcome))||result===undefined&&x.infligge_danno===true&&/^istantane[ao]/.test(norm(x.durata)));
}
