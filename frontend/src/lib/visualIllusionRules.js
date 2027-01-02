import {spellClassCandidates,classIncapacitated} from "./classFeatures";
import {reviewedSpellCandidates,verifiedSpellMechanics} from "./verifiedSpellMechanics";
import {gameRuleset,actionBlock,consumeTurnAction} from "./turnActions";
import {invocationSpell} from "./warlockInvocations";
import {normalizeRuleName as norm} from "./transformationState";
const names={mask:["camuffare se stesso","camuffare se stessi","disguise self"],visions:["immagine silenziosa","silent image"]};
const text=(v,max=200)=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=max;
const number=(v,min,max)=>typeof v!=="boolean"&&String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=min&&Number(v)<=max;
export function invocationIllusionKind(a,card,options={}){
 if(gameRuleset(a,options.sourceRefs)!=="2014"||!reviewedSpellCandidates(card,options.catalog).length)return null;
 const mechanics=verifiedSpellMechanics(card,options.catalog),key=invocationSpell(a,mechanics,options.sourceRefs)?.key;
 return names[key]?.includes(norm(card.name))&&/^1(?:\s*°)?(?:\s*livello)?$/i.test(String(mechanics.attributes?.livello??"").trim())&&["illusione","illusion"].includes(norm(mechanics.attributes?.scuola))?key:null;
}
// Only these two invocation paths are certified here. Ordinary cast paths
// remain unchanged until their independent caster/origin choices are linked.
export function invocationIllusionPlan(a,card,options={}){
 if(options.invocation!==true)return null;
 const kind=invocationIllusionKind(a,card,options);if(!kind)return null;
 const casters=spellClassCandidates(a,verifiedSpellMechanics(card,options.catalog),1,options),dc=casters.find(c=>c.id==="warlock")?.dc,p=options.visualIllusion;
 if(!Number.isInteger(dc)||!p||!text(p.description))throw Error("Illusione: descrivi l’aspetto effettivo.");
 if(kind==="mask"){
  if(!number(p.height,-30,30)||p.sameLimbs!==true)throw Error("Camuffare Se Stesso: altezza entro ±30 cm, stessa disposizione degli arti.");
  return {kind,dc,description:p.description.trim(),height:Number(p.height),revealed:[]};
 }
 if(!text(p.place,100)||!number(p.distance,0,18)||!number(p.size,0.01,4.5)||p.clearPath!==true)throw Error("Immagine Silenziosa: posizione entro 18 m, percorso libero e cubo massimo di 4,5 m.");
 return {kind,dc,description:p.description.trim(),place:p.place.trim(),distance:Number(p.distance),size:Number(p.size),revealed:[]};
}
export function visualIllusionProvenance(a,card,rules,options={}){
 const p=invocationIllusionPlan(a,card,options);if(!p)return null;
 if(rules.mode!=="rounds"||![p.kind==="mask"?600:100,p.kind==="mask"?1200:200].includes(rules.rounds)||Boolean(rules.concentration)!==(p.kind==="visions"))throw Error("Durata e concentrazione dell’illusione non verificate.");
 return p;
}
export function validVisualIllusion(row){
 const p=row?.visual_illusion;
 if(!p||row.kind!=="spell"||!names[p.kind]?.includes(norm(row.name))||row.mode!=="rounds"||!Number.isInteger(row.remaining_rounds)||row.remaining_rounds<1||row.remaining_rounds>(p.kind==="mask"?1200:200)||Boolean(row.concentration)!==(p.kind==="visions")||!Number.isInteger(p.dc)||p.dc<1||p.dc>40||!text(p.description)||!Array.isArray(p.revealed)||p.revealed.length>100||new Set(p.revealed.map(r=>norm(r.name))).size!==p.revealed.length||p.revealed.some(r=>!text(r?.name,100)||!["touch","investigation"].includes(r.method)))return false;
 if(p.last!==undefined&&(!text(p.last?.name,100)||typeof p.last.revealed!=="boolean"))return false;
 if(p.kind==="mask")return typeof p.height==="number"&&number(p.height,-30,30);
 return text(p.place,100)&&typeof p.distance==="number"&&number(p.distance,0,18)&&typeof p.size==="number"&&number(p.size,0.01,4.5);
}
export function visualIllusionEvent(a,id,input={}){
 const rows=a.effetti_attivi??[],row=rows.find(r=>r.id===id);if(!validVisualIllusion(row))throw Error("Illusione non attiva.");
 const p=row.visual_illusion;let next,action=false;
 if(input.kind==="move"){
  if(p.kind!=="visions"||classIncapacitated(a)||actionBlock(a,"action")||!text(input.place,100)||!number(input.distance,0,18)||input.naturalMovement!==true)throw Error("Immagine Silenziosa: azione disponibile, nuova posizione entro 18 m e movimento coerente con l’immagine.");
  action=true;next={...p,place:input.place.trim(),distance:Number(input.distance)};
 }else if(input.kind==="inspect"){
  if(!text(input.name,100)||p.revealed.some(r=>norm(r.name)===norm(input.name))||p.revealed.length>=100||!["touch","investigation"].includes(input.method))throw Error("Registra una creatura distinta e l’interazione effettiva.");
  if(input.method==="touch"&&input.discrepancy!==true)throw Error("Il contatto deve aver rivelato una discrepanza dell’illusione.");
  if(input.method==="investigation"&&(!number(input.total,-20,100)||!Number.isInteger(Number(input.total))||input.observerAction!==true))throw Error("Indica il totale effettivo di Intelligenza (Indagare) e l’azione della creatura.");
  const revealed=input.method==="touch"||Number(input.total)>=p.dc;
  next={...p,revealed:revealed?[...p.revealed,{name:input.name.trim(),method:input.method}]:p.revealed,last:{name:input.name.trim(),revealed}};
 }else throw Error("Evento illusione non valido.");
 const updated={...row,visual_illusion:next};if(!validVisualIllusion(updated))throw Error("Registro illusione non valido.");
 return {...(action?consumeTurnAction(a,"action"):{}),effetti_attivi:rows.map(r=>r===row?updated:r)};
}

export function dismissVisualMask(a,id){const rows=a.effetti_attivi??[],row=rows.find(r=>r.id===id);if(!validVisualIllusion(row)||row.visual_illusion.kind!=="mask"||classIncapacitated(a)||actionBlock(a,"action"))throw Error("Camuffare Se Stesso: congedo richiede un’azione disponibile.");return {...consumeTurnAction(a,"action"),effetti_attivi:rows.filter(r=>r!==row)};}
