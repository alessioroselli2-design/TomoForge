import {effectiveAbilityScore} from "./effectiveAbility";
import {requireFreeConcentration} from "./concentrationGuard";
import {clericDomain} from "./clericDomainRules";
import {classFeatures,featurePool,adjustClassPool,classIncapacitated} from "./classFeatures";
import {actionBlock,consumeTurnAction} from "./turnActions";
import {activePolymorph} from "./shapechanger";
import {normalizeRuleName as norm} from "./transformationState";
import {activeEffects,elapsedActivityPatch} from "./characterLivingCards";
import {reviewedSpellCandidates,verifiedSpellMechanics} from "./verifiedSpellMechanics";
const text=(v,max=100)=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=max;
const int=(v,min,max)=>/^-?\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const dist=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const empty=()=>({version:1,blocked:[],read:null,visionsUsed:false});
export function knowledgeContext(a,refs=[]){const c=clericDomain(a,refs);return c?.domain==="knowledge"?c:null;}
export function knowledgeState(a){
 const s=a.conoscenza_gioco;if(s==null)return empty();
 if(s.version!==1||!Array.isArray(s.blocked)||s.blocked.length>500||s.blocked.some(t=>!text(t))||s.read!==null&&(!text(s.read.target)||int(s.read.rounds,1,10)===null)||typeof s.visionsUsed!=="boolean")throw Error("Registro Dominio della Conoscenza non riconosciuto.");
 return s;
}
const able=a=>!classIncapacitated(a)&&!activePolymorph(a);
export function readThoughts(a,{target,distance,visible,save}={},refs=[],dynamic){
 const c=knowledgeContext(a,refs),s=knowledgeState(a),f=classFeatures(a,refs).find(r=>r.id==="channel"),wis=effectiveAbilityScore(a,"sag",dynamic),level=int(a.livello,1,20),ts=int(save,-30,99);
 if(!(c?.level>=6)||!able(a)||!f||!featurePool(a,f).available||actionBlock(a,"action")||wis===null||level===null||!text(target)||!dist(distance,18)||visible!==true||ts===null||s.blocked.some(t=>norm(t)===norm(target))||s.blocked.length>=500)throw Error("Lettura del Pensiero: creatura visibile entro 18 m, TS Saggezza effettivo, nessun precedente successo prima del riposo lungo.");
 const dc=10+Math.floor((level-1)/4)+Math.floor((wis-10)/2),success=ts>=dc;
 return {...consumeTurnAction(a,"action"),...adjustClassPool(a,f,1),conoscenza_gioco:{...s,blocked:success?[...s.blocked,target.trim()]:s.blocked,read:success?s.read:{target:target.trim(),rounds:10},lastRead:{target:target.trim(),save:ts,dc,success}}};
}
export function readSurfaceThoughts(a,{target,distance,thoughts}={},refs=[]){
 const s=knowledgeState(a);
 if(!knowledgeContext(a,refs)||!s.read||norm(s.read.target)!==norm(target)||!dist(distance,18)||!text(thoughts,300))throw Error("Registra i pensieri superficiali rivelati dal DM della creatura letta entro 18 m.");
 return {conoscenza_gioco:{...s,lastThoughts:{target:s.read.target,thoughts:thoughts.trim()}}};
}
export function knowledgeSuggestionReference(catalog){
 return (catalog?.baseSpells||[]).find(c=>["suggestion","suggestione","suggerimento"].includes(norm(c.name))&&String(c.attributes?.livello)==="2"&&reviewedSpellCandidates(c,catalog).length&&["ammaliamento","enchantment"].includes(norm(verifiedSpellMechanics(c,catalog)?.attributes?.scuola)));
}
export function knowledgeSuggestion(a,{target,distance,hears,understands,immune,request,reasonable}={},catalog,refs=[]){
 requireFreeConcentration(a);
 const s=knowledgeState(a),card=knowledgeSuggestionReference(catalog);
 if(!knowledgeContext(a,refs)||!s.read||!card||!able(a)||actionBlock(a,"action",{spell:true,cantrip:false,spendsSlot:false})||norm(s.read.target)!==norm(target)||!dist(distance,9)||hears!==true||understands!==true||typeof immune!=="boolean"||!text(request,200)||reasonable!==true)throw Error("Lettura del Pensiero: Suggestione verificata, creatura letta entro 9 m che ti sente e comprende, richiesta ragionevole.");
 const p=consumeTurnAction(a,"action",{spell:true,cantrip:false,spendsSlot:false});
 const rows=activeEffects(a),event={target:s.read.target,request:request.trim(),immune,saveFailure:!immune};
 return {...p,...(!immune?{effetti_attivi:[...rows,{id:"tf:knowledge-suggestion",kind:"spell",name:card.name,concentration:true,mode:"rounds",remaining_rounds:4800,note:s.read.target+": "+request.trim(),duration_label:"8 ore"}],prove_concentrazione:[]}:{effetti_attivi:rows,prove_concentrazione:[]}),conoscenza_gioco:{...s,read:null,lastSuggestion:event}};
}
export function visionsOfPast(a,{mode,subject,minutes,events,meditated}={},refs=[],dynamic){
 requireFreeConcentration(a);
 const c=knowledgeContext(a,refs),s=knowledgeState(a),wis=effectiveAbilityScore(a,"sag",dynamic),length=int(minutes,1,wis??0);
 if(!(c?.level>=17)||s.visionsUsed||!able(a)||wis===null||length===null||!["object","area"].includes(mode)||!text(subject)||meditated!==true||!Array.isArray(events)||events.length>length||events.some(t=>!text(t,300)))throw Error("Visioni del Passato: meditazione effettiva di massimo il punteggio SAG in minuti, una visione per minuto, recupero dopo un riposo.");
 const p=elapsedActivityPatch(a,length*10);
 const current=knowledgeState({...a,...p});return {...p,effetti_attivi:activeEffects({...a,...p}).filter(r=>!r.concentration),prove_concentrazione:[],conoscenza_gioco:{...current,visionsUsed:true,lastVision:{mode,subject:subject.trim(),minutes:length,events:events.map(t=>t.trim()),lookbackDays:wis}}};
}
export function elapseKnowledge(a,rounds,rest=""){
 if(a.conoscenza_gioco==null)return {};
 const s=knowledgeState(a),read=s.read&&s.read.rounds>rounds?{...s.read,rounds:s.read.rounds-rounds}:null;
 return {conoscenza_gioco:{...s,read,...(rest?{visionsUsed:false}:{}),...(rest==="lungo"?{blocked:[]}: {})}};
}
