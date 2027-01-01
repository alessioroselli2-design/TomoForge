import {freedomActive,freedomEscapeTargets,isFreedomRestraint} from "./freedomSpellRules";
import {turnState,turnDashBudget,gameRuleset} from './turnActions';
import {currentWalkingSpeed} from './effectiveMovement';
import {terrainMovementCost,jumpPlan} from './movementRules';
import {endOneShadows} from './warlockInvocationFeatures';
import {endRangerCamouflage} from './rangerBaseRules';
import {activeEffects} from './characterLivingCards';
import {normalizeRuleName as norm} from './transformationState';
// Track only actual walking segments entered on this sheet. Movement using
// a different speed remains a table fact and must not be added as walking.
const round=n=>Math.round(n*100)/100;
const prone=a=>activeEffects(a).some(r=>r.kind==='condition'&&['prono','prona','prone'].includes(norm(r.name)));
export function walkingStatus(a,refs=[],dynamic,catalog,knownSpeed){
 const t=turnState(a),speed=knownSpeed===undefined?currentWalkingSpeed(a,refs,dynamic,catalog):knownSpeed,dash=turnDashBudget(a,speed),record=t.walkingMovement??{distance:0,cost:0,segments:0};
 return {...record,prone:prone(a),speed,dashes:dash?.count??0,budget:dash?.budget??null,freedomSpent:t.freedomEscapeSpent??0,remaining:dash?round(Math.max(0,dash.budget-record.cost-(t.freedomEscapeSpent??0))):null};
}
// A jump cannot exceed the verified walking budget (including Dash and
// segments already recorded). A smaller declared remainder accommodates
// real movement outside this ledger. If the run-up is not yet recorded,
// require the actual remainder or register that movement first.
export function walkingJumpPlan(a,input={},refs=[],dynamic,catalog,knownSpeed){
 const ledger=walkingStatus(a,refs,dynamic,catalog,knownSpeed);
 if(ledger.prone)throw Error('Rialzati prima di saltare.');
 const approach=Number(String(input.runUp??'').replace(',','.')),declared=String(input.remaining??'').trim()!=='';
 let remaining=declared?Number(String(input.remaining).replace(',','.')):ledger.remaining;
 if(!declared&&(ledger.remaining===null||String(input.runUp??'').trim()===''||!Number.isFinite(approach)||approach>ledger.distance))throw Error('Registra prima la rincorsa o indica il movimento effettivamente rimasto.');
 if(!Number.isFinite(remaining)||remaining<0||remaining>1000)throw Error('Indica il movimento effettivamente rimasto.');
 // When a declared approach has not all been entered in the walking ledger,
 // reserve at least its unrecorded physical distance before the jump.
 if(ledger.remaining!==null)remaining=Math.min(remaining,Math.max(0,ledger.remaining-Math.max(0,approach-ledger.distance)));
 return {...jumpPlan(a,{...input,remaining},refs,dynamic),available:remaining,ledgerRemaining:ledger.remaining,declared};
}
export function recordWalkingMovement(a,{distance,terrain,phasing=false,otherSpent=0}={},refs=[],dynamic,catalog){
 if(gameRuleset(a,refs)!=='2014'||typeof phasing!=='boolean')throw Error('Movimento a piedi non disponibile.');
 const x=terrainMovementCost(a,{terrain,distance,phasing},refs),s=walkingStatus(a,refs,dynamic,catalog),other=Number(String(otherSpent).replace(',','.')),cost=round(x.cost+(s.prone?x.meters:0));
 if(!Number.isFinite(other)||other<0||other>5000||String(otherSpent??'').trim()===''||round(x.meters)<=0||s.remaining===null||cost+other>s.remaining+0.00001||s.segments>=100)throw Error('Indica lo spostamento reale e il costo del movimento già fatto fuori dal registro. Il costo supera il movimento a piedi rimasto o la velocità non è verificabile.');
 const row={distance:round(s.distance+x.meters),cost:round(s.cost+cost+other),segments:s.segments+1};if(row.distance>5000||row.cost>5000||row.cost<row.distance)throw Error("Registro movimento a piedi oltre i limiti.");
 return {...endOneShadows(a),...endRangerCamouflage(a),turno_gioco:{...turnState(a),walkingMovement:row}};
}

// An escape purchases release, not physical distance. Compute the budget as
// if existing eligible restraints were removed, without deleting another
// restraint or a condition that still prevents any movement.
export function freedomEscape(a,{id,nonmagical,otherSpent=0}={},refs=[],dynamic,catalog){
 const target=freedomEscapeTargets(a).find(r=>r.id===id);
 if(!freedomActive(a)||!target||nonmagical!==true)throw Error("Libertà di Movimento: seleziona un impedimento non magico effettivo.");
 const rows=activeEffects(a),free={...a,effetti_attivi:rows.filter(r=>!(r.kind==="condition"&&isFreedomRestraint(r.name)&&r.condition_origin!=="magic"))};
 const ledger=walkingStatus(free,refs,dynamic,catalog),other=Number(otherSpent);
 if(typeof otherSpent==="boolean"||String(otherSpent??"").trim()===""||!Number.isFinite(other)||other<0||other>5000||ledger.remaining===null||other+1.5>ledger.remaining)throw Error("Servono almeno 1,5 m di movimento disponibile.");
 return {...endOneShadows(a),...endRangerCamouflage(a),effetti_attivi:rows.filter(r=>r.id!==id),turno_gioco:{...turnState(a),freedomEscapeSpent:round((turnState(a).freedomEscapeSpent??0)+1.5+other)}};
}
