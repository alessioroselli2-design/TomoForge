import {turnState,turnDashBudget,gameRuleset} from './turnActions';
import {currentWalkingSpeed} from './effectiveMovement';
import {terrainMovementCost} from './movementRules';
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
 return {...record,prone:prone(a),speed,dashes:dash?.count??0,budget:dash?.budget??null,remaining:dash?round(Math.max(0,dash.budget-record.cost)):null};
}
export function recordWalkingMovement(a,{distance,terrain,phasing=false,otherSpent=0}={},refs=[],dynamic,catalog){
 if(gameRuleset(a,refs)!=='2014'||typeof phasing!=='boolean')throw Error('Movimento a piedi non disponibile.');
 const x=terrainMovementCost(a,{terrain,distance,phasing},refs),s=walkingStatus(a,refs,dynamic,catalog),other=Number(String(otherSpent).replace(',','.')),cost=round(x.cost+(s.prone?x.meters:0));
 if(!Number.isFinite(other)||other<0||other>5000||String(otherSpent??'').trim()===''||round(x.meters)<=0||s.remaining===null||cost+other>s.remaining+0.00001||s.segments>=100)throw Error('Indica lo spostamento reale e il costo del movimento già fatto fuori dal registro. Il costo supera il movimento a piedi rimasto o la velocità non è verificabile.');
 const row={distance:round(s.distance+x.meters),cost:round(s.cost+cost+other),segments:s.segments+1};if(row.distance>5000||row.cost>5000||row.cost<row.distance)throw Error("Registro movimento a piedi oltre i limiti.");
 return {...endOneShadows(a),...endRangerCamouflage(a),turno_gioco:{...turnState(a),walkingMovement:row}};
}
