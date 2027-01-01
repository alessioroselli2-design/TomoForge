import {familiarSpecialStateValid} from "./pactFamiliarSpecial";
import {gameClassContexts,classState,classFeatures,featurePool,adjustClassPool,classIncapacitated,classSpellBlock} from "./classFeatures";
import {actionBlock,consumeTurnAction,turnState} from "./turnActions";
import {activePolymorph} from "./shapechanger";
import {warlockPact} from "./warlockPacts";
import {clearInvocationFamiliar,clearFamiliarVoiceLink} from "./warlockInvocationFeatures";
import {reviewedSpellCandidates,verifiedSpellMechanics} from "./verifiedSpellMechanics";
import {normalizeRuleName as norm} from "./transformationState";

// Tasha p.36 and PHB p.287, reviewed in the owner's Italian editions.
export const familiarForms=["Cavalluccio marino","Corvo","Faina","Falco","Gatto","Granchio","Gufo","Lucertola","Pesce (quipper)","Piovra","Pipistrello","Ragno","Rana (rospo)","Serpente velenoso","Topo"];
export const chainSpecialForms=["Imp","Pseudodrago","Quasit","Spiritello"];
export const familiarFormChoices=(a,refs=[])=>warlockPact(a,refs)==="chain"?[...familiarForms,...chainSpecialForms]:familiarForms;
const key="optional-wild-companion";
const integer=(v,min,max)=>typeof v==="number"&&Number.isInteger(v)&&v>=min&&v<=max;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
const distance=(v,max)=>typeof v==="number"&&Number.isFinite(v)&&v>=0&&v<=max;
const inputDistance=(v,max)=>["number","string"].includes(typeof v)&&String(v).trim()!==""&&distance(Number(v),max);
const druid=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="druid"&&c.edition==="2014"&&c.level>=2);
export const wildCompanionEnabled=a=>Array.isArray(a?.privilegi_classe_gioco?.items?.[key])&&a.privilegi_classe_gioco.items[key].includes("tasha");
export function wildCompanionState(a={}){
 const s=a.compagno_selvatico_gioco;if(s==null)return null;
 if(s.version!==1||!familiarSpecialStateValid(s)||!text(s.name)||![...familiarForms,...chainSpecialForms].includes(s.form)||typeof s.present!=="boolean"||!integer(s.remaining,1,6000)||s.present&&!distance(s.distance,1000)||!s.present&&s.distance!==null||s.senseRound!==null&&!integer(s.senseRound,1,999999)||s.reactionRound!==null&&!integer(s.reactionRound,1,999999)||s.movement!==null&&!["fly","swim"].includes(s.movement)||s.lastTurnRound!=null&&!integer(s.lastTurnRound,1,999999)||s.hp!=null&&!integer(s.hp,1,100)||s.attackActionRound!=null&&!integer(s.attackActionRound,1,999999)||s.pendingAttack!=null&&(!text(s.pendingAttack.target)||!integer(s.pendingAttack.eligibleRound,1,999999)))throw Error("Registro del Compagno Selvatico non riconosciuto.");
 return s;
}
const statePatch=s=>({compagno_selvatico_gioco:s});
export function wildCompanionToggle(a,enabled,refs=[]){if(!druid(a,refs)||typeof enabled!=="boolean")throw Error("Compagno Selvatico non disponibile.");const s=classState(a);return {privilegi_classe_gioco:{...s,items:{...s.items,[key]:enabled?["tasha"]:[]}}};}
export function wildCompanionInfo(a,refs=[]){const c=druid(a,refs),s=wildCompanionState(a);if(!c&&!s)return null;const f=classFeatures(a,refs).find(r=>r.id==="wild-shape");return {level:c?.level??null,enabled:wildCompanionEnabled(a),state:s,remainingHours:c?Math.floor(c.level/2):0,pool:f?featurePool(a,f):null,senses:Boolean(s?.present&&s.senseRound===turnState(a).round),reactionAvailable:Boolean(s?.present&&s.reactionRound!==turnState(a).round)};}
export function summonWildCompanion(a,{name,form,distance:meters,free}={},refs=[]){
 const c=druid(a,refs),f=classFeatures(a,refs).find(r=>r.id==="wild-shape");
 if(!c||!wildCompanionEnabled(a)||!f||!featurePool(a,f).available||classIncapacitated(a)||activePolymorph(a)||classState(a).active.wild||classSpellBlock(a)||!text(name)||!familiarFormChoices(a,refs).includes(form)||!inputDistance(meters,3)||free!==true)throw Error("Compagno Selvatico: opzione attiva, un uso di Forma Selvatica, spazio libero entro 3 m e forma di famiglio ammessa.");
 const action=consumeTurnAction(a,"action",{spell:true,cantrip:false,spendsSlot:false,ruleset:"2014"});
 // This is the same Find Familiar relationship, never a second familiar.
 // Clear an older invocation registration so it cannot reappear when this
 // temporary familiar expires. The still-active invocation can use this one.
 return {...action,...adjustClassPool({...a,...action},f,1),...(a.mascotte_strixhaven_gioco?{mascotte_strixhaven_gioco:null}:{}),...clearInvocationFamiliar({...a,...action}),...statePatch({version:1,name:name.trim(),form,present:true,distance:Number(meters),remaining:600*Math.floor(c.level/2),senseRound:null,reactionRound:null,movement:null})};
}
export function updateWildCompanionDistance(a,meters){const s=wildCompanionState(a);if(!s?.present||!inputDistance(meters,1000))throw Error("Indica la distanza effettiva del famiglio presente.");return statePatch({...s,distance:Number(meters)});}
export function updateWildCompanionMovement(a,{name,movement,distance:meters}){const s=wildCompanionState(a);if(!s?.present||norm(name)!==norm(s.name)||s.movement&&s.movement!==movement||!["fly","swim"].includes(movement)||!inputDistance(meters,1000))throw Error("Il famiglio attivo è quello del Compagno Selvatico.");return statePatch({...s,movement,distance:Number(meters)});}
export function wildCompanionAction(a,{kind,distance:meters,free}={}){
 const s=wildCompanionState(a);if(!s)throw Error("Nessun famiglio evocato.");
 if(kind==="zero-hp"&&s.present)return {...statePatch(null),...clearFamiliarVoiceLink(a)};
 if(classIncapacitated(a)||activePolymorph(a))throw Error("Personaggio incapacitato o privilegi della forma normale non disponibili.");
 const p=consumeTurnAction(a,"action");
 if(kind==="dismiss")return {...p,...statePatch(null),...clearFamiliarVoiceLink({...a,...p})};
 if(kind==="stow"&&s.present)return {...p,...statePatch({...s,present:false,distance:null,senseRound:null,grappledTarget:null,pendingAttack:null}),...clearFamiliarVoiceLink({...a,...p})};
 if(kind==="recall"&&!s.present&&inputDistance(meters,9)&&free===true)return {...p,...statePatch({...s,present:true,distance:Number(meters)})};
 if(kind==="sense"&&s.present&&s.distance<=30)return {...p,...statePatch({...s,senseRound:turnState(a).round})};
 throw Error("Azione non disponibile: presenza del famiglio, distanza o spazio libero non idonei.");
}
export function elapseWildCompanion(a,rounds){
 const s=wildCompanionState(a);if(!s)return {};
 if(!integer(rounds,0,999999))throw Error("Tempo non valido.");
 return s.remaining>rounds?statePatch({...s,remaining:s.remaining-rounds,...(rounds>0?{senseRound:null,reactionRound:null}:{}),...(rounds>=100?{pendingAttack:null,lastTurnRound:null,attackActionRound:null,specialActionRound:null}:{})}):{...statePatch(null),...clearFamiliarVoiceLink(a)};
}
export function wildCompanionSensesActive(a){const s=wildCompanionState(a);return Boolean(s?.present&&s.distance<=30&&s.senseRound===turnState(a).round&&!classIncapacitated(a)&&!activePolymorph(a));}
export function wildCompanionDeliveryAvailable(a,card,options={}){
 const s=wildCompanionState(a);if(!s?.present||!card||s.distance>30||s.reactionRound===turnState(a).round||!reviewedSpellCandidates(card,options.catalog).length)return false;
 const c=verifiedSpellMechanics(card,options.catalog);return ["contatto","touch","tocco"].includes(norm(c?.attributes?.gittata));
}
export function wildCompanionDelivery(a,card,options={}){
 const d=options.wildCompanionDelivery;if(!d)return {};
 if(options.trickeryOrigin||!wildCompanionDeliveryAvailable(a,card,options)||!text(d.target)||d.touch!==true)throw Error("Il famiglio deve essere presente entro 30 m, avere una reazione disponibile e toccare il bersaglio di un incantesimo a contatto verificato.");
 const s=wildCompanionState(a);return statePatch({...s,reactionRound:turnState(a).round});
}
