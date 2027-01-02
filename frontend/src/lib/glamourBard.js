import {requireFreeConcentration} from "./concentrationGuard";
import {clearVigorIfHigher} from "./vigorTempHp";
import {gameClassContexts,classIncapacitated,classFeatures,featurePool,adjustClassPool} from "./classFeatures";
import {turnState,actionBlock,consumeTurnAction,gameRuleset} from "./turnActions";
import {normalizeRuleName as norm} from "./transformationState";
import {activeEffects} from "./characterLivingCards";
import {reviewedSpellCandidates} from "./verifiedSpellMechanics";
import {activePolymorph} from "./shapechanger";
export const glamourBard=(a,refs=[])=>gameClassContexts(a,refs).find(c=>c.id==="bard"&&c.edition==="2014"&&["collegio dell'incanto","collegio dell’incanto","college of glamour"].includes(c.sub)&&c.level>=3)??null;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.length<=100;
const meters=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const int=(v,min,max)=>/^-?\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const able=(a,refs)=>Boolean(glamourBard(a,refs)&&!classIncapacitated(a)&&!activePolymorph(a));
export function glamourInfo(a,id,refs=[]){const f=classFeatures(a,refs).find(r=>r.id===id);return f?{feature:f,pool:featurePool(a,f)}:null;}
export function glamourLimit(a,refs=[]){const cha=int(a.car,1,30);return glamourBard(a,refs)&&cha!==null?Math.max(1,Math.floor((cha-10)/2)):0;}
export function glamourDC(a,refs=[]){return glamourBard(a,refs)&&glamourLimit(a,refs)?8+2+Math.floor((Number(a.livello)-1)/4)+Math.floor((Number(a.car)-10)/2):null;}
export function glamourState(a){
 const s=a.incanto_gioco;if(s==null)return {version:1,mantle:[],charm:[],majesty:null,lastPerformance:[]};
 if(s.version!==1||!Array.isArray(s.mantle)||!Array.isArray(s.charm)||!Array.isArray(s.lastPerformance)||s.mantle.length>10||s.charm.length>100||s.charm.some(r=>!text(r.target)||int(r.rounds,1,600)===null)||s.majesty!==null&&(int(s.majesty.rounds,1,10)===null||!Array.isArray(s.majesty.attackers)||s.majesty.attackers.length>100))throw Error("Registro Collegio dell’Incanto non riconosciuto.");
 return s;
}
const unique=targets=>new Set(targets.map(r=>norm(r.name))).size===targets.length;
export function inspiringMantle(a,{targets}={},refs=[]){
 const c=glamourBard(a,refs),s=glamourState(a),info=glamourInfo(a,"inspiration",refs),limit=glamourLimit(a,refs),value=c?.level>=15?14:c?.level>=10?11:c?.level>=5?8:5;
 if(!able(a,refs)||!info?.pool.available||actionBlock(a,"bonus")||!Array.isArray(targets)||!targets.length||targets.length>limit||!unique(targets)||targets.some(r=>!text(r.name)||!meters(r.distance,18)||r.visible!==true||r.seesBard!==true||typeof r.isSelf!=="boolean"||typeof r.reaction!=="boolean"||r.reaction&&(!meters(r.move,r.speed)||!meters(r.speed,300))||!r.reaction&&Number(r.move||0)!==0)||targets.filter(r=>r.isSelf).length>1||targets.some(r=>r.isSelf&&r.reaction&&actionBlock(a,"reaction")))throw Error("Manto di Ispirazione: creature distinte entro 18 m che si vedono reciprocamente; movimento immediato soltanto con la loro reazione e fino alla velocità effettiva.");
 const rows=targets.map(r=>({target:r.name.trim(),temporary:value,move:r.reaction?Number(r.move):0,reaction:r.reaction,noOpportunity:r.reaction&&Number(r.move)>0})),self=targets.find(r=>r.isSelf);
 // An external player's sheet is not modified: the entry records the confirmed grant.
 const turn={...consumeTurnAction(a,"bonus")};
 if(self?.reaction)Object.assign(turn,consumeTurnAction({...a,...turn},"reaction"));
 return {...turn,...adjustClassPool(a,info.feature,1),...(self?{pf_temporanei:String(Math.max(value,Number(a.pf_temporanei)||0)),...clearVigorIfHigher(a,value)}:{}),incanto_gioco:{...s,mantle:rows}};
}
export function enthrallingPerformance(a,{targets,minutes,performed}={},refs=[]){
 const s=glamourState(a),info=glamourInfo(a,"enthralling-performance",refs),limit=glamourLimit(a,refs),dc=glamourDC(a,refs);
 if(!able(a,refs)||!info?.pool.available||performed!==true||int(minutes,1,1440)===null||!Array.isArray(targets)||!targets.length||targets.length>limit||!unique(targets)||targets.some(r=>!text(r.name)||!meters(r.distance,18)||r.humanoid!==true||r.witnessed!==true||int(r.save,-30,99)===null))throw Error("Esibizione Estasiante: almeno un minuto effettivo di spettacolo; umanoidi distinti entro 18 m che hanno visto e sentito tutta l’esibizione, con TS Saggezza reale.");
 const results=targets.map(r=>({target:r.name.trim(),save:Number(r.save),dc,success:Number(r.save)>=dc})),names=new Set(results.map(r=>norm(r.target))),charm=[...s.charm.filter(r=>!names.has(norm(r.target))),...results.filter(r=>!r.success).map(r=>({target:r.target,rounds:600}))];
 if(charm.length>100)throw Error("Troppi destinatari attivi nel registro.");
 return {...adjustClassPool(a,info.feature,1),incanto_gioco:{...s,charm,lastPerformance:results}};
}
export function endGlamourCharm(a,{target,cause}={}){
 const s=glamourState(a);if(!s.charm.some(r=>norm(r.target)===norm(target))||!["damage","bard-attack","bard-ally-attack"].includes(cause))throw Error("Registra il danno effettivo o l’attacco del bardo/alleato visto dalla creatura affascinata.");
 return {incanto_gioco:{...s,charm:s.charm.filter(r=>norm(r.target)!==norm(target))}};
}
export function unbreakableMajesty(a,refs=[]){
 const s=glamourState(a),info=glamourInfo(a,"unbreakable-majesty",refs);
 if(!able(a,refs)||!info?.pool.available||s.majesty||actionBlock(a,"bonus"))throw Error("Maestà Inviolabile: azione bonus, una volta per riposo breve o lungo.");
 return {...consumeTurnAction(a,"bonus"),...adjustClassPool(a,info.feature,1),incanto_gioco:{...s,majesty:{rounds:10,attackers:[]}}};
}
export function majestyAttack(a,{target,turnOwner,turnNumber,save,firstAttempt}={},refs=[]){
 const s=glamourState(a),dc=glamourDC(a,refs),round=turnState(a).round,n=int(save,-30,99),t=int(turnNumber,1,999999);
 if(!glamourBard(a,refs)||!s.majesty||classIncapacitated(a)||!text(target)||!text(turnOwner)||t===null||n===null||firstAttempt!==true||s.majesty.attackers.some(r=>norm(r.target)===norm(target)&&norm(r.turnOwner)===norm(turnOwner)&&r.turnNumber===t)||s.majesty.attackers.length>=100)throw Error("Registra il primo tentativo effettivo di attacco della creatura in quel turno e il suo TS Carisma.");
 const row={target:target.trim(),turnOwner:turnOwner.trim(),turnNumber:t,save:n,dc,success:n>=dc,round,disadvantageUntil:round+1};
 return {incanto_gioco:{...s,majesty:{...s.majesty,attackers:[...s.majesty.attackers,row]},lastAttack:row}};
}
export function elapseGlamour(a,rounds,rest=false){
 if(a.incanto_gioco==null)return {};const s=glamourState(a);
 return {incanto_gioco:{...s,charm:s.charm.filter(r=>r.rounds>rounds).map(r=>({...r,rounds:r.rounds-rounds})),majesty:!s.majesty||s.majesty.rounds<=rounds||rest?null:{...s.majesty,rounds:s.majesty.rounds-rounds,attackers:s.majesty.attackers.filter(r=>r.round+1>=turnState(a).round+rounds)}}};
}

export const MAJESTY_EFFECT="tf:glamour-majesty";
export function mantleMajestyActive(a,refs=[]){return glamourBard(a,refs)?.level>=6&&activeEffects(a).some(r=>r.id===MAJESTY_EFFECT&&r.concentration);}
export function majestyCommandCard(catalog){return (catalog?.baseSpells||[]).find(r=>["comando","command"].includes(norm(r.name))&&/^1(?:\s*°)?(?:\s*livello)?$/.test(String(r.attributes?.livello))&&reviewedSpellCandidates(r,catalog).length)??null;}
export function majestyCommand(a,{target,distance,visible,understands,undead,directHarm,command,save,charmedByBard}={},catalog,refs=[]){
 const s=glamourState(a),info=glamourInfo(a,"mantle-majesty",refs),active=mantleMajestyActive(a,refs),dc=glamourDC(a,refs),knownCharm=s.charm.some(r=>norm(r.target)===norm(target)),n=int(save,-30,99),spell=majestyCommandCard(catalog),action={spell:true,cantrip:false,spendsSlot:false,ruleset:gameRuleset(a,refs)};
 if(!able(a,refs)||!info||!spell||!active&&!info.pool.available||actionBlock(a,"bonus",action)||!text(target)||!meters(distance,18)||visible!==true||understands!==true||undead!==false||directHarm!==false||!text(command)||command.trim().split(/\s+/).length!==1||typeof charmedByBard!=="boolean"||!knownCharm&&!charmedByBard&&n===null)throw Error("Manto di Maestà: Comando verificato, azione bonus, bersaglio visibile entro 18 m che comprende e non è non morto; ordine di una parola non direttamente nocivo, TS Saggezza effettivo se non affascinato da te.");
 const autoFail=knownCharm||charmedByBard,success=!autoFail&&n>=dc;
 const turn=consumeTurnAction(a,"bonus",action);
 let patch={...turn,incanto_gioco:{...s,lastCommand:{target:target.trim(),command:command.trim(),dc,save:autoFail?null:n,success,autoFail}}};
 if(!active){
  requireFreeConcentration(a);
  Object.assign(patch,adjustClassPool(a,info.feature,1));
  const rows=activeEffects(a);
  if(rows.length>=50)throw Error("Massimo 50 effetti attivi.");
  patch.effetti_attivi=[...rows,{id:MAJESTY_EFFECT,kind:"spell",name:"Manto di Maestà",concentration:true,mode:"rounds",remaining_rounds:10,note:"Comando come azione bonus senza slot",duration_label:"Concentrazione, fino a 1 minuto"}];patch.prove_concentrazione=[];
 }
 return patch;
}
