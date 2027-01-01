import {gameRuleset,actionBlock,consumeTurnAction} from "./turnActions";
import {reviewedSpellCandidates,verifiedSpellMechanics} from "./verifiedSpellMechanics";
import {classIncapacitated} from "./classFeatures";
import {invocationSpell} from "./warlockInvocations";
import {normalizeRuleName as norm} from "./transformationState";
// 2014 Basic Rules, Detect Magic and Arcane Eye: only actual table
// observations are recorded. The remote eye does not confer personal sight.
const names={detect:["individuazione del magico","detect magic"],eye:["occhio arcano","arcane eye"]};
const text=(v,max=100)=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=max;
const dist=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const barriers={none:{label:"Nessuna",cm:Infinity},stone:{label:"Pietra",cm:30},metal:{label:"Metallo comune",cm:2.5},lead:{label:"Piombo",cm:0},wood:{label:"Legno",cm:90},dirt:{label:"Terra",cm:90}};
export const surveyBarriers=Object.entries(barriers).map(([id,{label}])=>({id,label}));
export const surveySchools=["abiurazione","ammaliamento","divinazione","evocazione","illusione","invocazione","necromanzia","trasmutazione","nessuna"];
const spellLevel=r=>Number(String(r?.attributes?.livello??"").match(/^([1-9])(?:\s*°)?(?:\s*livello)?$/i)?.[1]);
export function surveySpellKind(a,card,options={}){
 if(gameRuleset(a,options.sourceRefs)!=="2014"||!reviewedSpellCandidates(card,options.catalog).length)return null;
 const mechanics=verifiedSpellMechanics(card,options.catalog),kind=Object.keys(names).find(k=>names[k].includes(norm(mechanics?.name??card?.name)));
 if(!kind||spellLevel(mechanics)!==(kind==="eye"?4:1))return null;
 const attr=mechanics.attributes??{},duration=norm(attr.durata),flag=norm(String(attr.concentrazione??""));
 const marked=/^(?:concentrazione|concentration)[,.:; ]/.test(duration),positive=attr.concentrazione===true||["si","true","1","concentrazione","concentration"].includes(flag),negative=["no","false","0","nessuna"].includes(flag);
 const base=duration.replace(/^(?:concentrazione|concentration)[,.:; ]+/, "").replace(/^(?:fino a|up to) /,"").trim();
 const exact=kind==="eye"?/^(?:1 ora|1 hour)$/.test(base):/^(?:10 minuti|10 minutes)$/.test(base);
 return exact&&!negative&&(marked||positive)?kind:null;
}
export function eyeStartPlan(a,card,options={}){
 const kind=surveySpellKind(a,card,options),inv=options.invocation===true?invocationSpell(a,card,options.sourceRefs)?.key:null;
 if(["sight","visions-realms"].includes(inv)&&!kind)throw Error("Percezione magica: durata e concentrazione della supplica non verificate dal manuale.");
 if(kind!=="eye")return null;
 const p=options.eyeStart,range=options.metamagic==="distant"?18:9;
 if(!p||!text(p.place)||!dist(p.distance,range)||p.clearPath!==true)throw Error("Occhio Arcano: scegli la posizione reale entro "+range+" m, con percorso libero.");
 return {kind:"eye",place:p.place.trim(),travelled:0,last:null};
}
export function surveyProvenance(a,card,rules,options={}){
 const kind=surveySpellKind(a,card,options);if(!kind)return null;
 if(rules.mode!=="rounds"||![kind==="eye"?600:100,kind==="eye"?1200:200].includes(rules.rounds)||!rules.concentration)throw Error("Durata e concentrazione della percezione magica non verificate.");
 return kind==="eye"?eyeStartPlan(a,card,options):{kind:"detect",last:null};
}
export function validSurveyEffect(row){
 const p=row?.arcane_survey;
 if(!p||!Number.isInteger(row.remaining_rounds)||row.kind!=="spell"||!names[p.kind]?.includes(norm(row.name))||!row.concentration||row.mode!=="rounds"||row.remaining_rounds<1||row.remaining_rounds>(p.kind==="eye"?1200:200))return false;
 if(p.kind==="eye"&&(!text(p.place)||!Number.isFinite(p.travelled)||p.travelled<0||p.travelled>1000000))return false;
  const r=p.last;if(r==null)return true;if(typeof r!=="object"||Array.isArray(r))return false;
 if(p.kind==="detect"&&r.kind==="sense")return typeof r.detected==="boolean"&&typeof r.blocked==="boolean"&&!(r.blocked&&r.detected);
 if(p.kind==="detect"&&r.kind==="aura")return Array.isArray(r.auras)&&r.auras.length>=1&&r.auras.length<=50&&r.auras.every(t=>t&&text(t.name)&&surveySchools.includes(t.school))&&new Set(r.auras.map(t=>norm(t.name))).size===r.auras.length;
 if(p.kind==="eye"&&r.kind==="move")return text(r.place)&&Number.isFinite(r.distance)&&r.distance>=0&&r.distance<=9;
 if(p.kind==="eye"&&r.kind==="observe")return text(r.subject)&&text(r.observation,300)&&Number.isFinite(r.distance)&&r.distance>=0&&r.distance<=100000&&typeof r.darkness==="boolean"&&(!r.darkness||r.distance<=9);
 return false;
}
function barrierBlocked(r){
 const b=barriers[r.barrier??"none"];
 if(!b||b.cm!==Infinity&&b.cm!==0&&!dist(r.thickness,100000))throw Error("Indica materiale e spessore effettivi della barriera.");
 return b.cm===0||b.cm!==Infinity&&Number(r.thickness)>=b.cm;
}
export function surveyAction(a,id,input={}){
 const rows=a.effetti_attivi??[],row=rows.find(r=>r.id===id);
 if(!validSurveyEffect(row)||classIncapacitated(a))throw Error("Percezione magica non disponibile.");
 const p=row.arcane_survey,k=input.kind;
 let next,last,action=false;
 if(p.kind==="detect"&&k==="sense"){
  if(!dist(input.distance,9)||typeof input.magicPresent!=="boolean")throw Error("Registra la presenza effettiva di magia entro 9 m.");
  const blocked=barrierBlocked(input);last={kind:k,detected:input.magicPresent&&!blocked,blocked};next={...p,last};
 }else if(p.kind==="detect"&&k==="aura"){
  if(actionBlock(a,"action")||!Array.isArray(input.targets)||!input.targets.length||input.targets.length>50||new Set(input.targets.map(t=>norm(t?.name))).size!==input.targets.length)throw Error("Individuazione del Magico: azione e bersagli distinti.");
  const auras=input.targets.map(t=>{if(!t||!text(t.name)||!dist(t.distance,9)||t.visible!==true||t.magical!==true||barrierBlocked(t)||!surveySchools.includes(t.school))throw Error("Solo creature o oggetti magici visibili entro 9 m, senza barriera bloccante; scuola effettiva.");return {name:t.name.trim(),school:t.school};});
  action=true;last={kind:k,auras};next={...p,last};
 }else if(p.kind==="eye"&&k==="move"){
  if(actionBlock(a,"action")||!text(input.place)||!dist(input.distance,9)||input.samePlane!==true||typeof input.solid!=="boolean"||input.solid&&(!dist(input.opening,100000)||Number(input.opening)<2.5))throw Error("Occhio Arcano: azione, movimento fino a 9 m, stesso piano, apertura di almeno 2,5 cm se c’è una barriera.");
  action=true;last={kind:k,place:input.place.trim(),distance:Number(input.distance)};next={...p,place:last.place,travelled:p.travelled+last.distance,last};
 }else if(p.kind==="eye"&&k==="observe"){
  if(!text(input.subject)||!dist(input.distance,100000)||input.lineOfSight!==true||typeof input.darkness!=="boolean"||input.darkness&&Number(input.distance)>9||!text(input.observation,300))throw Error("Registra solo ciò che l’occhio vede effettivamente; scurovisione entro 9 m.");
  last={kind:k,subject:input.subject.trim(),observation:input.observation.trim(),distance:Number(input.distance),darkness:input.darkness};next={...p,last};
 }else throw Error("Azione di percezione non compatibile.");
 const nextRow={...row,arcane_survey:next};if(!validSurveyEffect(nextRow))throw Error("Registro percezione magica non valido.");
 return {...(action?consumeTurnAction(a,"action"):{}),effetti_attivi:rows.map(r=>r===row?nextRow:r)};
}
