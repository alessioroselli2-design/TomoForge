import {actionBlock,consumeTurnAction} from "./turnActions";
import {thirdEyeState,thirdEyeModes} from "./divinationState";
import {gameClassContexts,classIncapacitated} from "./classFeatures";
import {normalizeRuleName as norm} from "./transformationState";
import {verifiedSpellMechanics,reviewedSpellCandidates} from "./verifiedSpellMechanics";

export function diviner(a,refs=[]){
 return gameClassContexts(a,refs).find(c=>c.id==="wizard"&&c.edition==="2014"&&c.level>=2&&["scuola di divinazione","divination","school of divination"].includes(c.sub))??null;
}
export function reviewedDivination(card,catalog){
 const checked=verifiedSpellMechanics(card,catalog);
 return reviewedSpellCandidates(card,catalog).length>0&&["divinazione","divination"].includes(norm(checked?.attributes?.scuola));
}
const number=v=>/^\d+$/.test(String(v??"").trim())?Number(v):null;
const slotLevel=v=>{const m=String(v??"").trim().toLowerCase().match(/^([1-9])(?:\s*°)?(?:\s*livello)?$/);return m?Number(m[1]):null;};
// Only an actual spent slot funds the privilege. At-will/ritual/Arcanum
// casts do not. Keep distinct resource rows (ordinary, Pact, created slots).
export function expertDivinationPlan(a,card,castSlot,options={}){
 if(!(diviner(a,options.sourceRefs)?.level>=6)||!castSlot||castSlot.level<2||options.ritual||options.arcanum||options.invocation||options.slot==="free"||!reviewedDivination(card,options.catalog))return null;
 const eligible=(Array.isArray(a.slot_incantesimi)?a.slot_incantesimi:[]).flatMap((row,index)=>{
  if(!row||index===castSlot.index)return [];
  const level=slotLevel(row.livello),total=number(row.totale),used=number(row.usati);
  if(level===null||level>=castSlot.level||level>5||!total||!used||used>total||total>99)return [];
  return [{index,level,used,total,pact:row.origine==="tf:pact",created:row.origine==="tf:sorcery",recovery:row.recupero??"lungo"}];
 });
 return {castLevel:castSlot.level,eligible};
}
export function expertDivinationRecovery(a,card,castSlot,options={}){
 const plan=expertDivinationPlan(a,card,castSlot,options);
 if(!plan||!plan.eligible.length)return null;
 const chosen=options.expertDivinationSlot==null||options.expertDivinationSlot===""?plan.eligible.length===1?plan.eligible[0]:null:plan.eligible.find(r=>r.index===number(options.expertDivinationSlot));
 if(!chosen)throw Error("Divinazione Esperta: scegli lo slot inferiore già speso da recuperare.");
 return chosen;
}
export function restoreDivinationSlot(rows,chosen){
 if(!chosen)return rows;
 const row=rows?.[chosen.index];
 if(!row||number(row.usati)!==chosen.used||slotLevel(row.livello)!==chosen.level)throw Error("Lo slot da recuperare non coincide più con il registro.");
 return rows.map((r,i)=>i===chosen.index?{...r,usati:chosen.used-1}:r);
}

export function thirdEyeInfo(a,refs=[]){
 const c=diviner(a,refs);if(!c||c.level<10)return null;
 const state=thirdEyeState(a),active=state?.active&&!classIncapacitated(a)?thirdEyeModes[state.mode]:null;
 const block=state?"Ricarica con un riposo breve o lungo.":classIncapacitated(a)?"Personaggio incapacitato.":actionBlock(a,"action");
 return {state,active,block:block||""};
}
export function openThirdEye(a,mode,refs=[]){
 const info=thirdEyeInfo(a,refs);
 if(!info||info.block)throw Error(info?.block||"Terzo Occhio richiede 10 livelli da Mago Divinatore.");
 if(!Object.hasOwn(thirdEyeModes,mode))throw Error("Scegli una facoltà percettiva.");
 return {...consumeTurnAction(a,"action"),terzo_occhio_gioco:{version:1,mode,active:true}};
}
export function thirdEyePerception(a,{mode,distance}={},refs=[]){
 const info=thirdEyeInfo(a,refs),active=info?.state;
 if(!info?.active||mode!==active.mode||mode==="language")return false;
 const raw=String(distance??"").trim(),meters=Number(raw);
 return Boolean(raw&&Number.isFinite(meters)&&meters>=0&&meters<=info.active.range);
}
