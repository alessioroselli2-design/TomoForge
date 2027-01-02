import {featureSaveResult} from "./featureSaveResult";
import {effectiveAbilityScore} from "./effectiveAbility";
import {gameClassContexts,classIncapacitated,classFeatures,featurePool,adjustClassPool} from "./classFeatures";
import {turnState,actionBlock,consumeTurnAction} from "./turnActions";
import {normalizeRuleName as norm} from "./transformationState";
import {activePolymorph} from "./shapechanger";
import {attackLedger} from "./combatActions";
import {elapsedActivityPatch} from "./characterLivingCards";
export const whispersBard=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="bard"&&c.edition==="2014"&&["collegio dei sussurri","college of whispers"].includes(c.sub)&&c.level>=3)??null;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.length<=100;
const meters=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const int=(v,min,max)=>/^-?\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const able=(a,refs)=>Boolean(whispersBard(a,refs)&&!classIncapacitated(a)&&!activePolymorph(a));
const timed=(r,max)=>r&&text(r.target)&&Number.isInteger(r.rounds)&&r.rounds>=1&&r.rounds<=max;
export function whisperState(a){
 const s=a.sussurri_gioco;
 if(s==null)return {version:1,shadow:null,disguise:null,terror:null,lore:null,lastTerror:null,lastLore:null};
 if(s.version!==1||s.shadow!==null&&!text(s.shadow.name)||s.disguise!==null&&(!text(s.disguise.name)||!Number.isInteger(s.disguise.rounds)||s.disguise.rounds<1||s.disguise.rounds>600)||s.terror!==null&&(!timed(s.terror,600)||!text(s.terror.fear))||s.lore!==null&&!timed(s.lore,4800))throw Error("Registro Collegio dei Sussurri non riconosciuto.");
 return s;
}
export function whisperInfo(a,id,refs=[]){
 const f=classFeatures(a,refs).find(r=>r.id===id);return f?{feature:f,pool:featurePool(a,f)}:null;
}
export function whisperDC(a,refs=[],dynamic){const cha=effectiveAbilityScore(a,"car",dynamic),level=int(a.livello,1,20);return whispersBard(a,refs)&&cha!==null&&level!==null?8+2+Math.floor((level-1)/4)+Math.floor((cha-10)/2):null;}
export function psychicBladesDice(a,refs=[]){const c=whispersBard(a,refs);return !c?0:c.level>=15?8:c.level>=10?5:c.level>=5?3:2;}
export function psychicBladesCandidates(a,refs=[]){
 if(!able(a,refs)||turnState(a).psychicBlades||!whisperInfo(a,"inspiration",refs)?.pool.available)return [];
 return attackLedger(a).map((r,index)=>({...r,index})).filter(r=>r.outcome!=="miss"&&!r.foregone&&r.targetCreature!==false&&(r.meleeWeapon||r.rangedWeapon)&&!(r.channel==="reaction"&&r.reactionOutside===true));
}
export function psychicBlades(a,{index,rolls}={},refs=[]){
 const hit=psychicBladesCandidates(a,refs).find(r=>r.index===Number(index)),info=whisperInfo(a,"inspiration",refs),dice=psychicBladesDice(a,refs)*(hit?.outcome==="critical"?2:1);
 if(!hit||!info||!Array.isArray(rolls)||rolls.length!==dice||rolls.some(v=>int(v,1,6)===null))throw Error("Lame Psichiche: un colpo con arma nel tuo turno e "+dice+"d6 effettivi; un utilizzo di Ispirazione.");
 const total=rolls.reduce((sum,v)=>sum+Number(v),0);
 return {...adjustClassPool(a,info.feature,1),turno_gioco:{...turnState(a),psychicBlades:{index:hit.index,dice,total},attacks:attackLedger(a).map((r,i)=>i===hit.index?{...r,psychicBlades:{dice,total,type:"psichico"}}:r)}};
}
export function wordsOfTerror(a,{target,fear,humanoid,alone,minuteSpoken,save,saveTotal}={},refs=[],dynamic){
 const info=whisperInfo(a,"words-terror",refs),dc=whisperDC(a,refs,dynamic),outcome=featureSaveResult(dc,saveTotal,save);
 if(!able(a,refs)||!info?.pool.available||dc===null||!text(target)||!text(fear)||humanoid!==true||alone!==true||minuteSpoken!==true||!outcome)throw Error("Parole di Terrore: parla da solo con un umanoide per un minuto effettivo, poi registra il TS Saggezza.");
 const elapsed=elapsedActivityPatch(a,10),working={...a,...elapsed},s=whisperState(working),result={target:target.trim(),fear:fear.trim(),dc,...outcome};
 return {...elapsed,...adjustClassPool(working,info.feature,1),sussurri_gioco:{...s,lastTerror:result,...(outcome.save==="failure"?{terror:{target:result.target,fear:result.fear,rounds:600}}:{})}};
}
export function captureWhisperShadow(a,{name,humanoid,died,distance}={},refs=[]){
 const info=whisperInfo(a,"mantle-whispers",refs);
 if(!able(a,refs)||!info?.pool.available||actionBlock(a,"reaction")||!text(name)||humanoid!==true||died!==true||!meters(distance,9))throw Error("Manto di Sussurri: reazione alla morte effettiva di un umanoide entro 9 m.");
 return {...consumeTurnAction(a,"reaction"),...adjustClassPool(a,info.feature,1),sussurri_gioco:{...whisperState(a),shadow:{name:name.trim()}}};
}
export function wearWhisperShadow(a,refs=[]){
 const s=whisperState(a);
 if(!able(a,refs)||whispersBard(a,refs).level<6||!s.shadow||actionBlock(a,"action"))throw Error("Serve un’ombra catturata e un’azione disponibile.");
 return {...consumeTurnAction(a,"action"),sussurri_gioco:{...s,shadow:null,disguise:{name:s.shadow.name,rounds:600}}};
}
export function endWhisperDisguise(a,refs=[]){
 const s=whisperState(a);if(!able(a,refs)||!s.disguise||actionBlock(a,"bonus"))throw Error("Manto di Sussurri attivo e azione bonus richiesti.");
 return {...consumeTurnAction(a,"bonus"),sussurri_gioco:{...s,disguise:null}};
}
export const whisperDisguiseBonus=(a,refs=[])=>whispersBard(a,refs)?.level>=6&&whisperState(a).disguise&&!activePolymorph(a)?5:0;
export function shadowLore(a,{target,distance,hears,sharesLanguage,save,saveTotal}={},refs=[],dynamic){
 const info=whisperInfo(a,"shadow-lore",refs),dc=whisperDC(a,refs,dynamic),outcome=featureSaveResult(dc,saveTotal,save);
 if(!able(a,refs)||!info?.pool.available||actionBlock(a,"action")||dc===null||!text(target)||!meters(distance,9)||hears!==true||sharesLanguage!==true||!outcome)throw Error("Conoscenze dell’Ombra: creatura che ti sente entro 9 m, lingua condivisa e TS Saggezza effettivo.");
 const s=whisperState(a),result={target:target.trim(),dc,...outcome};
 return {...consumeTurnAction(a,"action"),...adjustClassPool(a,info.feature,1),sussurri_gioco:{...s,lastLore:result,...(outcome.save==="failure"?{lore:{target:result.target,rounds:4800}}:{})}};
}
export function breakWhisperEffect(a,{kind,target,trigger}={},refs=[]){
 const s=whisperState(a),r=s[kind],valid=kind==="terror"?["attacked","damaged","witness-ally-attacked","witness-ally-damaged"]:kind==="lore"?["bard-ally-attacked","bard-ally-damaged"]:[];
 if(!whispersBard(a,refs)||!valid.includes(trigger)||!r||norm(r.target)!==norm(target))throw Error("Indica la creatura effettivamente coinvolta e l’evento che termina il privilegio.");
 return {sussurri_gioco:{...s,[kind]:null}};
}
export function elapseWhispers(a,rounds,longRest=false){
 if(a.sussurri_gioco==null)return {};
 const s=whisperState(a),elapse=r=>r&&r.rounds>rounds?{...r,rounds:r.rounds-rounds}:null;
 if(!Number.isInteger(rounds)||rounds<0)throw Error("Durata dei Sussurri non valida.");
 return {sussurri_gioco:{...s,shadow:longRest?null:s.shadow,disguise:elapse(s.disguise),terror:elapse(s.terror),lore:elapse(s.lore)}};
}
