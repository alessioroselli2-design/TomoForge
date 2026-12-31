import {totemJumpBonus} from "./totemBarbarian";
import {umbralActive} from "./shadowSorcery";
import {ghostWalkActive} from "./phantomRules";
import {thief,thiefJumpBonus} from "./thiefRules";
import {tipsyStand} from "./drunkenMonk";
import {landStride} from "./landDruid";
import {liveCheckScore} from "./wildChecks";
import {gameClassContexts,classIncapacitated} from "./classFeatures";
import {turnState,gameRuleset} from "./turnActions";
import {hasAdvanceFeat} from "./abilityAdvance";
const decimal=v=>{if(v===null||v===undefined||String(v).trim()==="")return null;const n=Number(String(v).replace(",","."));return Number.isFinite(n)&&n>=0&&n<=1000?n:null;};
const round=v=>Math.round(v*100)/100;
// Distances are in the same 1.5 m/5 ft convention as the imported Italian
// game material. Approach and remaining movement are table facts.
export function jumpPlan(a,{kind,runUp,remaining}={},refs=[],dynamic){
 if(gameRuleset(a,refs)!=="2014"||classIncapacitated(a)||!["long","high"].includes(kind))throw Error("Salto non disponibile.");
 const strength=Number(liveCheckScore(a,"for",dynamic)),approach=decimal(runUp),budget=decimal(remaining);
 if(!Number.isInteger(strength)||strength<1||strength>30||approach===null||budget===null)throw Error("Indica Forza, rincorsa e movimento ancora disponibile.");
 const athlete=hasAdvanceFeat(a,"athlete"),running=approach>=(athlete?1.5:3),modifier=Math.floor((strength-10)/2);
 const champion=gameClassContexts(a,refs).some(c=>c.id==="fighter"&&c.edition==="2014"&&c.level>=7&&["campione","champion"].includes(c.sub));
 const bonus=kind==="long"&&running&&champion?Math.max(0,modifier):0;
 const thiefBonus=thiefJumpBonus(a,kind,running,Number(liveCheckScore(a,"des",dynamic)),refs);
 const base=kind==="long"?strength:Math.max(0,3+modifier);
 const wind=turnState(a).stepWind===true;
 const totemBonus=totemJumpBonus(a,kind,refs);
 const theoretical=round(((base+bonus+thiefBonus)*0.3*(running?1:0.5)+totemBonus)*(wind?2:1));
 return {running,theoretical,maximum:round(Math.min(theoretical,budget)),championBonus:round(bonus*0.3*(wind?2:1)),thiefBonus:round(thiefBonus*0.3*(wind?2:1)),totemBonus,wind};
}
export function standUpCost(a,speed,refs=[]){
 const raw=decimal(speed);if(raw===null||gameRuleset(a,refs)!=="2014")return null;
 return raw===0?null:hasAdvanceFeat(a,"athlete")||tipsyStand(a,refs)?1.5:round(raw/2);
}


// D&D Basic Rules 2014 movement and Ranger's Land's Stride; Mobile
// removes difficult-terrain movement cost on a turn in which Dash was used.
export function terrainMovementCost(a,{terrain,distance,climbing=false,phasing=false}={},refs=[]){
 if(gameRuleset(a,refs)!=="2014"||classIncapacitated(a)||!["normal","nonmagical","magical"].includes(terrain))throw Error("Terreno o movimento non disponibile.");
 const meters=decimal(distance);if(meters===null)throw Error("Indica la distanza effettiva.");
 const land=landStride(a,refs),ranger=gameClassContexts(a,refs).some(c=>c.id==="ranger"&&c.edition==="2014"&&c.level>=8);
 if(phasing&&!ghostWalkActive(a,refs)&&!umbralActive(a,refs))throw Error("Attraversamento spettrale non disponibile.");
 const t=turnState(a),mobile=hasAdvanceFeat(a,"mobile")&&Boolean(t.dashAction||t.bonusDash||t.windDash);
 const free=(!phasing&&(terrain==="normal"||terrain==="nonmagical"&&(ranger||land)))||mobile;
 return {meters,cost:round(meters*((free?1:2)+(climbing&&!thief(a,refs)&&!hasAdvanceFeat(a,"athlete")?1:0))),benefit:phasing?(umbralActive(a,refs)?"Forma Umbratile":"Cammino Fantasma"):climbing&&thief(a,refs)?"Lavoro al Secondo Piano":terrain==="normal"?"":mobile?"Mobilità":terrain==="nonmagical"&&(ranger||land)?"Andatura sul Territorio":""};
}
