import {classIncapacitated} from "./classFeatures";
import {gameRuleset,turnState,consumeTurnAction} from "./turnActions";
import {movementRestriction,rawWalkingSpeed,movementDeclaredModes,applyMovementRestriction} from "./classMovementSpeed";
import {currentWalkingSpeed} from "./effectiveMovement";
import {confusionEffect} from "./confusionRules";

// D&D Basic Rules (2014), Combat → Dodge; Monk → Patient Defense.
// The personal turn ledger resets at the beginning of the next turn. The
// benefit is lost if incapacitated or speed becomes zero; a visible attack
// uses disadvantage, with actual opposing advantage cancelling normally.
function dodgeLost(a,refs=[],dynamic,catalog){
 if(classIncapacitated(a))return true;
 // Confusion can prohibit a voluntary move without changing speed. The
 // movement ledger represents that restriction as zero; ignore only that
 // behavior for this rule, retaining every real speed reduction/condition.
 let speedFacts=a;
 if(movementRestriction(a,refs).reason==="Confusione: comportamento obbligatorio"){
  const row=confusionEffect(a),turn={...turnState(a)};delete turn.confusionTurnEnded;
  speedFacts={...a,turno_gioco:turn,effetti_attivi:(a.effetti_attivi??[]).filter(r=>r!==row)};
 }
 if(movementRestriction(speedFacts,refs).factor===0)return true;
 const speed=currentWalkingSpeed(speedFacts,refs,dynamic,catalog);
 if(speed!==0&&!(speed===null&&rawWalkingSpeed(speedFacts.velocita)===0))return false;
 // A creature with zero walking speed can still have an effective swim,
 // climb or flying speed. Only genuinely zero movement loses Dodge.
 const modes=movementDeclaredModes(speedFacts,refs,dynamic,catalog);
 return !["climb","swim","fly","burrow"].some(k=>Number.isFinite(modes[k])&&applyMovementRestriction(speedFacts,modes[k],refs)>0);
}
export function dodgeActive(a,refs=[],dynamic,catalog){
 return gameRuleset(a,refs)==="2014"&&turnState(a).dodge===true&&!dodgeLost(a,refs,dynamic,catalog);
}
export function dodgeIncomingRequired(a,kind,refs=[],dynamic,catalog){
 return typeof kind==="string"&&kind.includes("hit")&&!kind.includes("unseen")&&dodgeActive(a,refs,dynamic,catalog);
}
export function validateDodgeIncoming(a,{kind,mode,otherAdvantage=false}={},refs=[],dynamic,catalog){
 if(!dodgeIncomingRequired(a,kind,refs,dynamic,catalog))return;
 const expected=otherAdvantage===true?"normal":"disadvantage";
 if(mode!==expected)throw Error("Schivare: l’attaccante visibile tira con "+(expected==="normal"?"modalità normale (vantaggio e svantaggio si annullano).":"svantaggio. Registra il tiro corretto prima del danno."));
}
// Once lost in the current turn the benefit cannot revive when a condition
// is later removed. Keep the actual Dodge action receipts for feature riders.
export function reconcileDodgePatch(a,patch,refs=[],dynamic,catalog){
 const next={...a,...patch};
 if(next.turno_gioco?.dodge!==true||!dodgeLost(next,refs,dynamic,catalog))return patch;
 return {...patch,turno_gioco:{...turnState(next),dodge:false}};
}
export function patientDefenseHealAvailable(a){
 const t=turnState(a);return t.patientDefense===true&&!t.patientDefenseHealed;
}

export function dodgeActionHealAvailable(a){
 const t=turnState(a);return t.dodgeAction===true&&!t.dodgeActionHealed;
}
export function recordDodgeAction(a,refs=[]){
 if(gameRuleset(a,refs)!=="2014"||classIncapacitated(a))throw Error("Schivare non disponibile.");
 const patch=consumeTurnAction(a,"action");
 return reconcileDodgePatch(a,{...patch,turno_gioco:{...patch.turno_gioco,dodgeAction:true,dodge:true}},refs);
}

// Resolve a special defense's dice with the same Dodge visibility gate.
// An unknown visibility is a table fact, not a rule-enablement checkbox.
export function defensiveIncomingMode(a,{attackerVisible,externalMode="normal",imposedDisadvantage=false}={},refs=[],dynamic,catalog){
 if(!["normal","advantage","disadvantage"].includes(externalMode)||typeof imposedDisadvantage!=="boolean")throw Error("Circostanze iniziali del tiro non riconosciute.");
 const active=dodgeActive(a,refs,dynamic,catalog);
 if(active&&typeof attackerVisible!=="boolean")throw Error("Schivare: indica se puoi vedere l’attaccante.");
 const dodge=active&&attackerVisible===true;
 const advantage=externalMode==="advantage",disadvantage=externalMode==="disadvantage"||imposedDisadvantage||dodge;
 return {dodge,mode:advantage===disadvantage?"normal":advantage?"advantage":"disadvantage"};
}
