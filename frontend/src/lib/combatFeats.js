// Factual 2014 combat-feat choices, using the reviewed weapon catalogue.
// A selection is made before rolling; outcome and target circumstances are
// recorded afterwards. No rule eligibility is asserted by the player.
import {hasAdvanceFeat} from "./abilityAdvance";
import {gameClassContexts} from "./classFeatures";
import {equipmentState} from "./characterEquipment";
import {ownedWeapons,isWeaponMelee,isWeaponRanged} from "./classPlayCatalog";
import {normalizeRuleName as norm} from "./transformationState";
import {gameRuleset} from "./turnActions";
const has=(a,id)=>gameRuleset(a)==="2014"&&hasAdvanceFeat(a,id);
const name=w=>norm(w?.name).replace(/[’']/g," ");
const list=v=>Array.isArray(v)?v:typeof v==="string"?v.split(/[,;\n]/):[];
const polearmBonus=new Set(["alabarda","falcione","bastone ferrato","lancia"]);
const polearmReach=new Set([...polearmBonus,"picca"]);
const handCrossbow=w=>["balestra a mano","balestra leggera a mano","balestra da mano"].includes(name(w));
export function weaponProficient(a,w,refs=[]){
 if(!w)return false;
 const n=name(w),category=w.category||"",simple=category.startsWith("semplice_"),martial=category.startsWith("guerra_");
 const tokens=list(a.competenze_armi).map(v=>norm(typeof v==="string"?v:v?.nome??v?.name).replace(/[’']/g," "));
 if(tokens.some(t=>t===n||t==="tutte le armi"||t==="tutte"||simple&&/armi semplici/.test(t)||martial&&/\b(?:da guerra|marziali)\b/.test(t)))return true;
 const contexts=gameClassContexts(a,refs),first=contexts[0]?.id;
 if(contexts.some(c=>["barbarian","fighter","paladin","ranger"].includes(c.id)||c.id==="warlock"&&c.sub==="lama del sortilegio"||c.id==="cleric"&&["dominio della guerra","dominio della tempesta"].includes(c.sub)))return true;
 if(simple&&contexts.some(c=>["monk","warlock","artificer"].includes(c.id)))return true;
 if(first==="cleric"&&simple)return true;
 if(["bard","rogue"].includes(first)&&(simple||["balestra a mano","spada lunga","stocco","spada corta"].includes(n)))return true;
 if(first==="monk"&&n==="spada corta")return true;
 if(contexts.some(c=>c.id==="monk")&&n==="spada corta")return true;
 if(["wizard","sorcerer"].includes(first)&&["pugnale","dardo","fionda","bastone ferrato","balestra leggera"].includes(n))return true;
 if(contexts.some(c=>c.id==="druid")&&["randello","pugnale","giavellotto","mazza","bastone ferrato","scimitarra","falcetto","fionda","lancia","dardo"].includes(n))return true;
 return false;
}
function heldWeapons(a,context,catalog){
 try{
  const equipped=equipmentState(a);
  return Object.entries(equipped).filter(([slot,r])=>["main","off"].includes(slot)&&r.type==="weapon").flatMap(([slot,r])=>{
   const w=ownedWeapons(a,catalog,context).find(x=>name(x)===norm(r.name).replace(/[’']/g," "));
   return w?[{slot,w}]:[];
  });
 }catch{return [];}
}
export function usesCombatFeats(a){return ["great-weapon-master","sharpshooter","polearm-master","crossbow-expert","sentinel"].some(k=>has(a,k));}
export function powerAttackOptions(a,w,mode){
 if(!weaponProficient(a,w))return [];
 return [...(has(a,"great-weapon-master")&&mode==="melee"&&isWeaponMelee(w)&&w.heavy?["great-weapon-master"]:[]),...(has(a,"sharpshooter")&&mode==="ranged"&&isWeaponRanged(w)?["sharpshooter"]:[])];
}
export function combatFeatReactionOptions(a,context,catalog){
 const held=heldWeapons(a,context,catalog).map(r=>r.w);
 const opts=[{key:"leave",label:"Un nemico visibile esce dalla portata"}];
 if(has(a,"polearm-master")){
  const ids=held.filter(w=>polearmReach.has(name(w))).map(w=>w.id);
  if(ids.length)opts.push({key:"enter",label:"Un nemico entra nella portata dell’arma su asta",weaponIds:ids});
 }
 if(has(a,"sentinel"))opts.push({key:"disengage",label:"Un nemico visibile esce dalla portata dopo Disimpegno"},{key:"ally-attacked",label:"Creatura entro 1,5 m attacca un altro bersaglio senza Sentinella",weaponRequired:true});
 return opts;
}
export function combatFeatBonusOptions(a,context,catalog,entries,turn){
 if(turn.bonus)return [];
 const weapons=ownedWeapons(a,catalog,context),held=heldWeapons(a,context,catalog).map(r=>r.w),opts=[];
 if(has(a,"great-weapon-master")&&entries.some(r=>r.mode==="melee"&&r.meleeWeapon&&!(r.channel==="reaction"&&r.reactionOutside)&&(r.outcome==="critical"||r.targetDropped===true))){
  const ids=weapons.filter(isWeaponMelee).map(w=>w.id);
  if(ids.length)opts.push({key:"great-weapon-master",label:"Maestro d’Armi Possenti",weaponIds:ids,mode:"melee"});
 }
 const actionEntries=entries.filter(r=>!r.channel||r.channel==="action");
 if(!turn.attackAction||!actionEntries.length)return opts;
 if(has(a,"polearm-master")){
  // At least one Attack action used only a single eligible polearm.
  const groups=new Map();
  for(const r of actionEntries){const k=r.attackActionIndex??1;groups.set(k,[...(groups.get(k)||[]),r]);}
  const eligible=held.flatMap(w=>{const group=[...groups.entries()].reverse().find(([,g])=>polearmBonus.has(name(w))&&g.every(r=>norm(r.weapon)===norm(w.name)&&r.mode==="melee"));return group?[{id:w.id,group:group[0]}]:[];});
  if(eligible.length)opts.push({key:"polearm-master",label:"Maestro delle Armi su Asta",weaponIds:eligible.map(w=>w.id),groups:Object.fromEntries(eligible.map(w=>[w.id,w.group])),mode:"melee"});
 }
 if(has(a,"crossbow-expert")&&actionEntries.some(r=>r.oneHanded===true)){
  // Ammunition still needs a free hand; the feat removes Loading, not Ammunition.
  let hands={};try{hands=equipmentState(a);}catch{}
  const ids=held.filter(w=>handCrossbow(w)&&(!hands.main||!hands.off)).map(w=>w.id);
  if(ids.length)opts.push({key:"crossbow-expert",label:"Esperto di Balestre",weaponIds:ids,mode:"ranged"});
 }
 return opts;
}
export function combatFeatAttackFacts(a,w,input,outcome,externalRoll,extraAdvantage=false){
 const mode=input.mode,power=input.powerAttack??"",range=input.rangeBand??"normal",cover=input.cover??"none";
 if(power&&!powerAttackOptions(a,w,mode).includes(power))throw Error("Attacco potente non consentito con questa arma o competenza.");
 if(!["normal","long"].includes(range)||!["none","half","three-quarters","full"].includes(cover)||range==="long"&&mode!=="ranged")throw Error("Distanza o copertura non valida.");
 if(cover==="full")throw Error("Il bersaglio ha copertura totale.");
 if(input.adjacentThreat!==undefined&&typeof input.adjacentThreat!=="boolean")throw Error("Circostanza del tiro non valida.");
 const versatile=norm(w?.properties).includes("versatile");
 if(input.grip!==undefined&&!["one","two"].includes(input.grip))throw Error("Impugnatura non valida.");
 if(w?.twoHanded&&input.grip==="one")throw Error("L’arma richiede due mani.");
 const oneHanded=Boolean(w&&!w.twoHanded&&(!versatile||input.grip==="one"));
 const sharpshooter=has(a,"sharpshooter")&&mode==="ranged"&&Boolean(w),crossbow=has(a,"crossbow-expert");
 const advantage=externalRoll==="advantage"||extraAdvantage,disadvantage=externalRoll==="disadvantage"||range==="long"&&!sharpshooter||mode==="ranged"&&input.adjacentThreat===true&&!crossbow;
 const notes=[];
 if(power)notes.push("−5 al tiro per colpire"+(outcome!=="miss"?" · +10 danni":""));
 if(sharpshooter&&range==="long")notes.push("Tiratore Scelto: nessuno svantaggio da gittata lunga");
 if(sharpshooter&&cover!=="none")notes.push("Tiratore Scelto: copertura ignorata");
 if(crossbow&&mode==="ranged"&&input.adjacentThreat)notes.push("Esperto di Balestre: nessuno svantaggio dalla vicinanza");
 if(crossbow&&w&&name(w).startsWith("balestra")&&weaponProficient(a,w))notes.push("Ricarica ignorata");
 const targetDropped=input.targetDropped===true;
 if(targetDropped&&outcome==="miss")throw Error("Un attacco mancato non può ridurre il bersaglio a 0 PF.");
 const facts={oneHanded,roll:advantage&&disadvantage?"normal":advantage?"advantage":disadvantage?"disadvantage":"normal",...(targetDropped?{targetDropped:true}:{}),...(power?{powerAttack:power,attackModifier:-5,damageBonus:outcome==="miss"?0:10}:{}),...(cover!=="none"&&!sharpshooter?{coverBonus:cover==="half"?2:5}:{}),...(notes.length?{featNotes:notes}: {})};
 return facts;
}
export function sentinelStops(a,trigger,outcome){return has(a,"sentinel")&&trigger!=="ally-attacked"&&outcome!=="miss";}
