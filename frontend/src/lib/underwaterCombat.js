import {normalizeRuleName as norm} from "./transformationState";
import {gameRuleset} from "./turnActions";
import {movementDeclaredModes} from "./classMovementSpeed";
import {fathomlessInfo} from "./fathomlessPatron";
import {stormSoul} from "./stormBarbarian";
import {freedomActive} from "./freedomSpellRules";
// 2014 aquatic weapon combat; the real environmental fact is supplied by
// the player. Freedom of Movement removes only water-imposed penalties.
const melee=/^(pugnale|giavellotto|spada corta|lancia|tridente|dagger|javelin|shortsword|spear|trident)(?:\s*\+\d+)?$/;
const ranged=/^(balestra(?:\s+(?:a mano|leggera|pesante))?|rete|giavellotto|lancia|tridente|dardo|crossbow(?:\s+(?:hand|light|heavy))?|(?:hand|light|heavy) crossbow|net|javelin|spear|trident|dart)(?:\s*\+\d+)?$/;
export function underwaterAttackFacts(a,w,input={},refs=[]){
 if(input.underwater!==undefined&&typeof input.underwater!=="boolean")throw Error("Circostanza subacquea non valida.");
 if(input.underwater!==true||gameRuleset(a,refs)!=="2014")return {autoMiss:false,disadvantage:false,freedom:false};
 if(freedomActive(a))return {autoMiss:false,disadvantage:false,freedom:true};
 const name=norm(w?.name),swim=(movementDeclaredModes(a,refs).swim??0)>0||Boolean(fathomlessInfo(a,refs)?.swim)||Boolean(stormSoul(a,refs)?.swim);
 if(input.mode==="melee")return {autoMiss:false,disadvantage:!swim&&!melee.test(name),freedom:false};
 if(input.mode==="ranged")return {autoMiss:input.rangeBand==="long",disadvantage:!ranged.test(name),freedom:false};
 throw Error("Modalità di attacco subacqueo non valida.");
}
