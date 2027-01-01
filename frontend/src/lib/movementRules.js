import {compulsionSelfPending} from "./compulsionRules";
import {levitationActive} from "./levitationRules";
import {freedomActive,freedomSuppressesCondition} from "./freedomSpellRules";
import {activeWildForm} from "./wildShapeRules";
import {movementRestriction,movementDeclaredModes} from "./classMovementSpeed";
import {activePolymorph} from "./shapechanger";
import {normalizeRuleName as norm} from "./transformationState";
import {endOneShadows} from "./warlockInvocationFeatures";
import {endRangerCamouflage} from "./rangerBaseRules";
import {activeEffects,addCondition} from "./characterLivingCards";
import {deftRoving} from "./deftExplorer";
import {densityJump} from "./gravityRules";
import {steadyAimLocked} from "./steadyAim";
import {invocationJumpMultiplier} from "./warlockInvocationFeatures";
import {peerlessAthlete} from "./tashaPaladinOaths";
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
 if(compulsionSelfPending(a))throw Error("Registra prima il movimento obbligatorio di Compulsione.");
 if(levitationActive(a))throw Error("Non puoi saltare durante la Levitazione.");
 if(gameRuleset(a,refs)!=="2014"||classIncapacitated(a)||!["long","high"].includes(kind))throw Error("Salto non disponibile.");
 const restriction=movementRestriction(a,refs);if(restriction.factor===null)throw Error(restriction.reason);
 const strength=Number(liveCheckScore(a,"for",dynamic)),approach=decimal(runUp),budget=decimal(remaining);
 if(!Number.isInteger(strength)||strength<1||strength>30||approach===null||budget===null)throw Error("Indica Forza, rincorsa e movimento ancora disponibile.");
 const athlete=hasAdvanceFeat(a,"athlete"),running=approach>=(athlete?1.5:3),modifier=Math.floor((strength-10)/2);
 const champion=gameClassContexts(a,refs).some(c=>c.id==="fighter"&&c.edition==="2014"&&c.level>=7&&["campione","champion"].includes(c.sub));
 const bonus=kind==="long"&&running&&champion?Math.max(0,modifier):0;
 const thiefBonus=thiefJumpBonus(a,kind,running,Number(liveCheckScore(a,"des",dynamic)),refs);
 const base=kind==="long"?strength:Math.max(0,3+modifier);
 const wind=turnState(a).stepWind===true;
 const totemBonus=totemJumpBonus(a,kind,refs);
 const theoretical=round(((base+bonus+thiefBonus)*0.3*(running?1:0.5)+totemBonus+(peerlessAthlete(a,refs)?3:0))*(wind?2:1)*invocationJumpMultiplier(a)*densityJump(a,refs));
 return {running,theoretical,maximum:restriction.factor===0?0:round(Math.min(theoretical,budget)),championBonus:round(bonus*0.3*(wind?2:1)),thiefBonus:round(thiefBonus*0.3*(wind?2:1)),totemBonus,wind};
}
export function standUpCost(a,speed,refs=[]){
 const raw=decimal(speed);if(raw===null||gameRuleset(a,refs)!=="2014")return null;
 return raw===0||steadyAimLocked(a)||movementRestriction(a,refs).factor===0?null:hasAdvanceFeat(a,"athlete")||tipsyStand(a,refs)?1.5:round(raw/2);
}


// D&D Basic Rules 2014 movement and Ranger's Land's Stride; Mobile
// removes difficult-terrain movement cost on a turn in which Dash was used.
export function terrainMovementCost(a,{terrain,distance,climbing=false,swimming=false,phasing=false,levitationSurface=false}={},refs=[]){
 if(gameRuleset(a,refs)!=="2014"||classIncapacitated(a)||!["normal","nonmagical","magical"].includes(terrain))throw Error("Terreno o movimento non disponibile.");
 const meters=decimal(distance);if(meters===null)throw Error("Indica la distanza effettiva.");if(meters>0&&levitationActive(a)&&!levitationSurface)throw Error("Levitazione: registra spostamenti verticali o su superficie fissa dal relativo effetto.");if(meters>0){const restriction=movementRestriction(a,refs);if(restriction.factor===null)throw Error(restriction.reason);if(restriction.factor===0)throw Error(restriction.reason+": velocità 0.");}
 if(swimming&&climbing||swimming&&phasing)throw Error("Scegli una sola modalità di movimento.");
 const swimSpeed=swimming?movementDeclaredModes(a,refs).swim:null;
 const land=landStride(a,refs);
 if(phasing&&!ghostWalkActive(a,refs)&&!umbralActive(a,refs))throw Error("Attraversamento spettrale non disponibile.");
 const t=turnState(a),mobile=hasAdvanceFeat(a,"mobile")&&Boolean(t.dashAction||t.bonusDash||t.windDash);
 const freedom=freedomActive(a),free=(!phasing&&(terrain==="normal"||terrain==="nonmagical"&&land||freedom))||mobile;
 return {meters,cost:round(meters*((free?1:2)+(climbing&&!thief(a,refs)&&!deftRoving(a,refs)&&!hasAdvanceFeat(a,"athlete")?1:0)+(swimming&&!freedom&&!(swimSpeed>0)?1:0))),benefit:phasing?(umbralActive(a,refs)?"Forma Umbratile":"Cammino Fantasma"):climbing&&thief(a,refs)?"Lavoro al Secondo Piano":climbing&&deftRoving(a,refs)?"Girovago":freedom?"Libertà di Movimento":terrain==="normal"?"":mobile?"Mobilità":terrain==="nonmagical"&&land?"Andatura sul Territorio":""};
}

// PHB 2014, owner Italian edition p. 90, Movimento senza Armatura.
// The surface privilege is movement, not a persistent climbing/swimming
// speed. The tabletop supplies the route and whether the endpoint supports
// the character; the sheet calculates costs and refuses to carry an
// unsupported position across a turn or rest.
export function monkSurfaceLevel(a,refs=[]){
 return gameClassContexts(a,refs).find(c=>c.id==="monk"&&c.edition==="2014")?.level??0;
}
export function monkSurfaceAvailable(a,refs=[]){
 if(levitationActive(a)||monkSurfaceLevel(a,refs)<9||gameRuleset(a,refs)!=="2014"||classIncapacitated(a)||activeWildForm(a)||activePolymorph(a)||!(movementRestriction(a,refs).factor>0))return false;
 const locked=(a.effetti_attivi??[]).some(r=>r.kind==="condition"&&!freedomSuppressesCondition(a,r)&&["afferrato","afferrata","grappled","trattenuto","trattenuta","restrained","prono","prona","prone"].includes(norm(r.name)));
 if(locked)return false;
 // In the 2014 text, the armor/shield condition qualifies the speed
 // bonus, not the separate level-9 surface ability. The 2024 text differs.
 return true;
}
export function monkSurfacePlan(a,{surface,terrain,distance,remaining,end}={},refs=[]){
 if(!monkSurfaceAvailable(a,refs)||!["wall","liquid"].includes(surface)||!["support","unsupported"].includes(end))throw Error("Movimento senza Armatura: serve Monaco 9, nel proprio turno e libero di muoversi.");
 const d=decimal(distance),b=decimal(remaining),meters=d===null?null:round(d),budget=b===null?null:round(b);
 if(meters===null||meters<=0||budget===null)throw Error("Indica la distanza reale e il movimento rimasto.");
 const {cost}=terrainMovementCost(a,{terrain,distance:meters},refs);
 if(cost>budget)throw Error("Il percorso supera il movimento rimasto.");
 const old=turnState(a).monkSurface;
 const total=round((old?.total??0)+meters);
 if(total>1000)throw Error("Registro del movimento troppo lungo.");
 return {surface,terrain,meters,cost,remaining:round(budget-cost),total,position:end==="support"?"support":surface};
}
export function recordMonkSurfaceMove(a,input,refs=[]){
 const row=monkSurfacePlan(a,input,refs);
 return {...endOneShadows(a),...endRangerCamouflage(a),turno_gioco:{...turnState(a),monkSurface:row}};
}
export function monkSurfacePending(a){
 const position=turnState(a).monkSurface?.position;
 return position==="wall"||position==="liquid";
}
export function settleMonkSurface(a,position){
 const t=turnState(a),old=t.monkSurface;
 if(!monkSurfacePending(a)||!(position==="support"||old.position==="liquid"&&position==="swim"))throw Error("Registra un appoggio reale o il passaggio al nuoto su una superficie liquida.");
 return {turno_gioco:{...t,monkSurface:{...old,position}}};
}
export function monkSurfaceFallPlan(a,height,rolls){
 if(turnState(a).monkSurface?.position!=="wall")throw Error("Non c’è una caduta da una superficie verticale da risolvere.");
 const meters=decimal(height);
 if(meters===null||meters<=0)throw Error("Indica l’altezza effettiva della caduta.");
 const count=Math.min(20,Math.floor(meters/3));
 if(!Array.isArray(rolls)||rolls.length!==count||rolls.some(r=>String(r??"").trim()===""||!Number.isInteger(Number(r))||Number(r)<1||Number(r)>6))throw Error("Registra "+count+"d6 effettivi della caduta.");
 return {height:meters,count,damage:rolls.reduce((sum,r)=>sum+Number(r),0)};
}
export function finishMonkSurfaceFall(a,{height,rolls,damage,damagePatch}){
 const plan=monkSurfaceFallPlan(a,height,rolls);
 if(!Number.isInteger(damage)||damage<0||damage>plan.damage*2||!damagePatch||typeof damagePatch!=="object")throw Error("Risolvi il danno effettivo della caduta.");
 const b={...a,...damagePatch},t=turnState(b),prone=damage>0&&!activeEffects(b).some(r=>r.kind==="condition"&&["prono","prona","prone"].includes(norm(r.name)));
 return {...damagePatch,...(prone?addCondition(b,{id:"tf:monk-surface-fall-"+t.round,name:"Prono",mode:"manual",rounds:null,note:"Caduta",duration_label:"Finché non ti rialzi"}):{}),turno_gioco:{...t,monkSurface:{...t.monkSurface,position:"fallen",fallDamage:damage,fallHeight:plan.height}}};
}
