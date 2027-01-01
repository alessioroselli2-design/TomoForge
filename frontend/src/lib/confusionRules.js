import {walkingStatus} from "./walkingLedger";
import {normalizeRuleName as norm} from "./transformationState";
import {reviewedSpellCandidates,verifiedSpellMechanics} from "./verifiedSpellMechanics";
import {gameRuleset,turnState} from "./turnActions";
import {spellClassCandidates} from "./classFeatures";
import {invocationSpell,invocationPactSlot} from "./warlockInvocations";
const names=new Set(["confusione","confusion"]);
const text=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
const numeric=(v,min,max)=>typeof v!=="boolean"&&String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=min&&Number(v)<=max;
const integer=(v,min,max)=>numeric(v,min,max)&&Number.isInteger(Number(v));
const directions=["Nord","Nord-est","Est","Sud-est","Sud","Sud-ovest","Ovest","Nord-ovest"];
function saveRecord(input,dc){
 if(!input||typeof input.immune!=="boolean"||typeof input.legendaryResistance!=="boolean")throw Error("Registra immunità all’incantesimo o tiro salvezza effettivo.");
 if(input.immune){if(input.legendaryResistance||String(input.total??"").trim()!=="")throw Error("Una creatura immune non effettua il tiro.");return {total:null,immune:true,legendaryResistance:false,success:true};}
 if(!integer(input.total,-20,100)||input.legendaryResistance&&Number(input.total)>=dc)throw Error("Indica il totale effettivo di Saggezza; Resistenza Leggendaria soltanto su un fallimento.");
 return {total:Number(input.total),immune:false,legendaryResistance:input.legendaryResistance,success:input.legendaryResistance||Number(input.total)>=dc};
}
const validSave=(r,dc)=>r&&typeof r.immune==="boolean"&&typeof r.legendaryResistance==="boolean"&&typeof r.success==="boolean"&&(r.immune?r.total===null&&!r.legendaryResistance&&r.success:Number.isInteger(r.total)&&r.total>=-20&&r.total<=100&&(!r.legendaryResistance||r.total<dc)&&r.success===(r.legendaryResistance||r.total>=dc));
// 2014 Parola Temibile (Dreadful Word): actual pact slot sets area, not total
// character level. Every creature in the chosen sphere is recorded, not only
// enemies. A player can register a real external creature's own turns.
export function confusionCastPlan(a,card,options={}){
 if(options.invocation!==true||invocationSpell(a,card,options.sourceRefs)?.key!=="dreadful-word")return null;
 const mechanics=verifiedSpellMechanics(card,options.catalog),slot=invocationPactSlot(a,4,options.sourceRefs),dc=spellClassCandidates(a,mechanics,4,options).find(c=>c.id==="warlock")?.dc,p=options.confusionStart;
 if(gameRuleset(a,options.sourceRefs)!=="2014"||!reviewedSpellCandidates(card,options.catalog).length||!names.has(norm(card.name))||!/^4(?:\s*°)?(?:\s*livello)?$/.test(String(mechanics.attributes?.livello??"").trim())||!slot||!Number.isInteger(dc))throw Error("Confusione: fonte, CD e slot del Patto verificati richiesti.");
 const radius=3+(Number(slot.level)-4)*1.5,range=options.metamagic==="distant"?54:27;
 if(!p||!text(p.center)||!numeric(p.centerDistance,0,range)||p.clearPath!==true||!Array.isArray(p.targets)||p.targets.length<1||p.targets.length>50)throw Error("Confusione: centro entro "+range+" m, percorso libero e tutte le creature effettive nella sfera.");
 const castRound=turnState(a).round,all=p.targets.map(r=>{
  if(!r||typeof r.self!=="boolean"||!text(r.name)||!numeric(r.distance,r.self?Number(p.centerDistance):0,r.self?Number(p.centerDistance):radius)||r.self&&r.name.trim()!=="Te stesso"||!r.self&&norm(r.name)==="te stesso")throw Error("Creatura o distanza dal centro della sfera non valida.");
  return {name:r.name.trim(),self:r.self,distance:Number(r.distance),initial:saveRecord(r,dc)};
 });
 if(new Set(all.map(r=>norm(r.name))).size!==all.length||all.filter(r=>r.self).length!==(Number(p.centerDistance)<=radius?1:0))throw Error("Registra tutte le creature distinte; includi te stesso se sei nella sfera.");
 const targets=all.filter(r=>!r.initial.success).map(r=>({...r,turn:0,turnRound:r.self?castRound:null,phase:r.self?"end":"start",behavior:null,lastSave:null}));
 return {version:1,slotLevel:Number(slot.level),dc,radius,center:p.center.trim(),castRound,targets,initial:all};
}
export function validConfusionEffect(row){
 const p=row?.confusion;
 if(row?.kind!=="spell"||!names.has(norm(row.name))||row.concentration!==true||row.mode!=="rounds"||!Number.isInteger(row.remaining_rounds)||row.remaining_rounds<1||row.remaining_rounds>20||p?.version!==1||![4,5].includes(p.slotLevel)||p.radius!==3+(p.slotLevel-4)*1.5||!Number.isInteger(p.dc)||p.dc<1||p.dc>40||!text(p.center)||!Number.isInteger(p.castRound)||!Array.isArray(p.targets)||!p.targets.length||p.targets.length>50||new Set(p.targets.map(r=>norm(r.name))).size!==p.targets.length||!Array.isArray(p.initial)||p.initial.length<1||p.initial.length>50||new Set(p.initial.map(r=>norm(r.name))).size!==p.initial.length)return false;
 const validTarget=r=>r&&text(r.name)&&typeof r.self==="boolean"&&Number.isFinite(r.distance)&&r.distance>=0&&r.distance<=p.radius&&validSave(r.initial,p.dc);
 if(p.initial.some(r=>!validTarget(r))||p.targets.filter(r=>r.self).length>1)return false;
 return p.targets.every(r=>validTarget(r)&&p.initial.some(z=>norm(z.name)===norm(r.name)&&!z.initial.success)&&!r.initial.success&&Number.isInteger(r.turn)&&r.turn>=0&&r.turn<=100&&["start","resolve","end"].includes(r.phase)&&(!r.self||Number.isInteger(r.turnRound))&&(r.lastSave===null||validSave(r.lastSave,p.dc)&&!r.lastSave.success)&&(r.behavior===null||validBehavior(r.behavior)));
}
function validBehavior(b){
 return b&&Number.isInteger(b.roll)&&b.roll>=1&&b.roll<=10&&["wander","idle","random-melee","normal"].includes(b.kind)&&b.kind===(b.roll===1?"wander":b.roll<=6?"idle":b.roll<=8?"random-melee":"normal")&&(b.kind!=="wander"||Number.isInteger(b.directionRoll)&&b.directionRoll>=1&&b.directionRoll<=8&&b.direction===directions[b.directionRoll-1])&&(b.kind!=="random-melee"||b.noTarget===true&&b.target===null||text(b.target)&&Array.isArray(b.candidates)&&b.candidates.length>0&&b.candidates.length<=50&&b.candidates.every(text)&&new Set(b.candidates.map(norm)).size===b.candidates.length&&Number.isInteger(b.choice)&&b.choice>=1&&b.choice<=b.candidates.length&&b.candidates[b.choice-1]===b.target)&&(b.moved===undefined||b.kind==="wander"&&Number.isFinite(b.moved)&&b.moved>=0&&Number.isFinite(b.available)&&b.available>=b.moved&&b.available<=1000&&typeof b.obstructed==="boolean"&&(b.moved===b.available||b.obstructed))&&(b.outcome===undefined||b.kind==="random-melee"&&!b.noTarget&&["hit","miss","critical"].includes(b.outcome));
}
export function confusionEffect(a){return Array.isArray(a?.effetti_attivi)?a.effetti_attivi.find(validConfusionEffect)??null:null;}
export function confusionSelf(a){return confusionEffect(a)?.confusion.targets.find(r=>r.self)??null;}
export function confusionSelfPending(a){const r=confusionSelf(a);return Boolean(r&&(r.phase!=="start"||r.turnRound<turnState(a).round));}
export function confusionSelfMelee(a){const row=confusionEffect(a),r=row?.confusion.targets.find(t=>t.self);return r?.phase==="resolve"&&r.behavior?.kind==="random-melee"&&r.behavior.target&&r.turnRound===turnState(a).round?{id:row.id,name:r.name,target:r.behavior.target}:null;}
export function confusionActionBlock(a,kind,{confusionMelee=false}={}){
 const r=confusionSelf(a);if(a?.turno_gioco?.confusionTurnEnded===true&&kind!=="reaction")return "Confusione: il tuo turno è concluso.";
 if(!r)return "";
 if(kind==="reaction")return "Confusione: non puoi effettuare reazioni.";
 if(kind==="action"&&confusionMelee===true&&confusionSelfMelee(a))return "";
 const round=turnState(a).round;
 if(r.turn===0&&r.turnRound===round)return ""; // cast occurred after turn start
 if(r.turnRound<round||r.phase==="start")return r.turnRound===round?"Confusione: il tuo turno è concluso.":"Confusione: registra il d10 all’inizio del tuo turno.";
 if(r.behavior?.kind!=="normal")return "Confusione: registra il comportamento obbligatorio dal relativo effetto.";
 return "";
}
export function confusionMovementBlocked(a){if(a?.turno_gioco?.confusionTurnEnded===true)return true;const r=confusionSelf(a);if(!r)return false;const round=turnState(a).round;return !(r.turn===0&&r.turnRound===round)&&(r.turnRound<round||r.phase==="start"||r.behavior?.kind!=="normal");}
export function confusionSelfWalkingBudget(a,refs=[],dynamic,catalog){const r=confusionSelf(a),row=confusionEffect(a);if(!r||!row)return null;return walkingStatus({...a,effetti_attivi:a.effetti_attivi.filter(x=>x.id!==row.id)},refs,dynamic,catalog).remaining;}
export function confusionEvent(a,id,input={},refs=[],dynamic,catalog){
 const rows=a.effetti_attivi??[],row=rows.find(r=>r.id===id);if(!validConfusionEffect(row))throw Error("Confusione non attiva.");
 const p=row.confusion,r=p.targets.find(t=>norm(t.name)===norm(input.target)),round=turnState(a).round;
 if(!r)throw Error("Scegli una creatura ancora confusa.");
 let next,turnPatch={};
 if(input.kind==="start"){
  if(r.phase!=="start"||input.confirmTurn!==true||input.turn!==r.turn+1||input.turn>100||r.self&&round<=r.turnRound||!integer(input.roll,1,10))throw Error("Registra il d10 all’inizio effettivo del prossimo turno del bersaglio.");
  const roll=Number(input.roll),kind=roll===1?"wander":roll<=6?"idle":roll<=8?"random-melee":"normal",b={roll,kind};
  if(kind==="wander"){if(!integer(input.directionRoll,1,8))throw Error("Registra il d8 effettivo per la direzione.");b.directionRoll=Number(input.directionRoll);b.direction=directions[b.directionRoll-1];}
  if(kind==="random-melee"){if(input.noTarget===true){b.noTarget=true;b.target=null;}else{const candidates=input.candidates;if(!Array.isArray(candidates)||!candidates.length||candidates.length>50||candidates.some(n=>!text(n))||new Set(candidates.map(norm)).size!==candidates.length||!integer(input.choice,1,candidates.length))throw Error("Indica le creature effettivamente a portata e il risultato casuale.");b.candidates=candidates.map(n=>n.trim());b.choice=Number(input.choice);b.target=b.candidates[b.choice-1];}}
  next={...r,turn:input.turn,turnRound:r.self?round:null,phase:kind==="wander"||kind==="random-melee"&&!b.noTarget?"resolve":"end",behavior:b};
 }else if(input.kind==="resolve"){
  if(r.phase!=="resolve"||input.confirmBehavior!==true)throw Error("Registra il comportamento obbligatorio già effettuato.");
  const b={...r.behavior};
  if(b.kind==="wander"){if(!numeric(input.moved,0,1000)||!numeric(input.available,0,1000)||Number(input.moved)>Number(input.available)||Number(input.moved)<Number(input.available)&&input.obstructed!==true)throw Error("Registra il movimento effettivo nella direzione estratta, fino al limite disponibile o a un ostacolo.");b.moved=Number(input.moved);b.available=Number(input.available);b.obstructed=input.obstructed===true;if(r.self){const budget=confusionSelfWalkingBudget(a,refs,dynamic,catalog);if(budget===null||b.available!==budget)throw Error("Registra il movimento disponibile calcolato dalla scheda.");turnPatch={...turnState(a),confusionMovementSpent:(turnState(a).confusionMovementSpent??0)+b.moved};}}
  else if(b.kind==="random-melee"){if(!["hit","miss","critical"].includes(input.outcome))throw Error("Registra l’esito reale dell’attacco in mischia casuale.");b.outcome=input.outcome;if(r.self)turnPatch={...turnState(a),action:true};}
  else throw Error("Comportamento non compatibile.");
  next={...r,phase:"end",behavior:b};
 }else if(input.kind==="end"){
  if(r.phase!=="end"||input.confirmTurn!==true)throw Error("Registra il TS alla fine effettiva del turno, dopo il comportamento obbligatorio.");
  const save=saveRecord(input,p.dc);next=save.success?null:{...r,phase:"start",lastSave:save};
  turnPatch={...turnState(a),lastConfusionSave:{target:r.name,dc:p.dc,turn:r.turn,...save},...(r.self?{confusionTurnEnded:true}:{})};
 }else throw Error("Evento Confusione non valido.");
 const targets=p.targets.flatMap(x=>x===r?next?[next]:[]:[x]),newRow={...row,confusion:{...p,targets}};
 if(targets.length&&!validConfusionEffect(newRow))throw Error("Registro Confusione non valido.");
 return {...(Object.keys(turnPatch).length?{turno_gioco:turnPatch}:{}),effetti_attivi:rows.flatMap(x=>x===row?targets.length?[newRow]:[]:[x]),...(!targets.length?{prove_concentrazione:[]}:{})};
}
