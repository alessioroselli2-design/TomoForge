import {travelSelfBonuses} from "./travelSpellRules";
import {movementWalkingBase,movementRestriction,applyMovementRestriction} from "./classMovementSpeed";
import {deftSpeed} from "./deftExplorer";
import {densitySpeed} from "./gravityRules";
import {spiritTravelerSpeed} from "./spiritsBard";
import {glorySpeed} from "./tashaPaladinOaths";
import {totemElkSpeed} from "./totemBarbarian";
import {armorSpeed} from "./artificerArmorSmith";
import {elixirSpeed} from "./artificerSpecialties";
import {drunkenSpeed} from "./drunkenMonk";
import {swordsSpeed} from "./swordsBard";
import {scoutSpeed} from "./scoutRogue";
import {gloomSpeed} from "./gloomStalker";
import {bladesongSpeed} from "./bladesinger";
import {stoneSpeedBonus} from "./transmuterRules";
import {activePolymorph} from "./shapechanger";
// The sheet's live movement, subclass powers and reactions all observe the
// same speed. Do not apply a multiplicative condition to just the racial
// base, or reapply it when a power derives speed from this value.
export function currentWalkingSpeed(a,refs=[],dynamic,catalog){
 const restriction=movementRestriction(a,refs);
 if(restriction.factor===0)return 0;
 if(restriction.factor===null)return null;
 try{
  const base=movementWalkingBase(a,refs,dynamic,catalog);
  if(base===null||base<0||base>1000)return null;
  const travel=base>0?travelSelfBonuses(a,refs).speed:0;
  if(activePolymorph(a))return applyMovementRestriction(a,base+travel,refs);
  let stone=0;try{stone=stoneSpeedBonus(a,refs);}catch{return null;}
  const total=base+travel+deftSpeed(a,refs)+armorSpeed(a,refs)+elixirSpeed(a,refs)+stone+bladesongSpeed(a,refs,dynamic)+gloomSpeed(a,refs)+scoutSpeed(a,refs)+swordsSpeed(a,refs)+drunkenSpeed(a,refs)+totemElkSpeed(a,catalog,refs,dynamic)+glorySpeed(a,refs)+spiritTravelerSpeed(a,refs)+densitySpeed(a,refs);
  return applyMovementRestriction(a,total,refs);
 }catch{return null;}
}
