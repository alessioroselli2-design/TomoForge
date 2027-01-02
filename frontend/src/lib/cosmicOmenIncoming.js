import {dodgeActive,defensiveIncomingMode} from "./dodgeRules";
import {cosmicOmenLast,recordCosmicOmenTableResult} from './starryForm';
import {combatArmorClass} from './warMagic';
import {gameClassContexts} from './classFeatures';
import {turnState} from './turnActions';
import {activePolymorph} from './shapechanger';
const int=(v,min,max)=>String(v??'').trim()!==''&&Number.isInteger(Number(v))&&Number(v)>=min&&Number(v)<=max?Number(v):null;
export function incomingOmenPlan(a,refs=[],dynamic){
 let omen,turn,ac;try{omen=cosmicOmenLast(a);turn=turnState(a);ac=combatArmorClass(a,refs,dynamic);}catch{return null;}
 if(!omen||omen.applied||omen.expired||omen.event!=='attack'||omen.target!=='visible'||omen.round!==turn.round||!turn.reaction||activePolymorph(a)||!gameClassContexts(a,refs).some(c=>c.id==='druid'&&c.edition==='2014'&&c.level>=6&&c.sub==='circolo delle stelle')||!Number.isInteger(ac)||ac<1||ac>99)return null;
 return {name:omen.name,modifier:omen.modifier,ac,dodge:dodgeActive(a,refs,dynamic)};
}
// The DM supplies the actual d20 and attack total before the already
// declared Omen. Self AC is derived from the same combat engine as other
// defenses; an explicitly supplied effective AC is a factual override if
// the table applies other cover/effects. No damage or HP is invented.
export function resolveIncomingOmen(a,input={},refs=[],dynamic){
 const plan=incomingOmenPlan(a,refs,dynamic),first=int(input.natural,1,20),criticalThreshold=int(input.criticalThreshold??20,18,20),ac=String(input.actualAC??'').trim()===''?plan?.ac:int(input.actualAC,1,99);
 if(!plan||input.name!==plan.name||first===null||criticalThreshold===null||ac==null)throw Error('Presagio Cosmico: indica il d20 reale e la CA effettiva contro la creatura già dichiarata.');
 let natural=first,before=input.before,dodge;
 if(plan.dodge){
  // The declared enemy is necessarily visible for Cosmic Omen. When
  // Dodge applies, derive the selected die from the two table results;
  // the entered total corresponds to the first die, not to the Presagio.
  const mode=defensiveIncomingMode(a,{attackerVisible:true,externalMode:input.externalMode??"normal"},refs,dynamic).mode;
  const second=mode==="disadvantage"?int(input.second,1,20):null,firstTotal=int(input.before,-50,210);
  if(firstTotal===null||mode==="disadvantage"&&second===null)throw Error("Presagio e Schivata: registra il totale del primo d20 e il secondo d20 effettivo se necessario.");
  natural=mode==="disadvantage"?Math.min(first,second):first;
  before=firstTotal+natural-first;
  dodge={first,second,firstTotal,mode};
 }
 const patch=recordCosmicOmenTableResult(a,before),last=patch.presagio_cosmico_gioco.last,total=last.applied.total;
 const outcome=natural===1?'miss':natural>=criticalThreshold?'critical':total>=ac?'hit':'miss';
 last.applied={...last.applied,incoming:{natural,ac,criticalThreshold,outcome,...(dodge?{dodge}:{})}};
 return {name:plan.name,before:last.applied.before,total,natural,ac,criticalThreshold,outcome,patch};
}
