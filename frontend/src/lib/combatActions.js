import {criticalThreshold} from "./advancedClassRules";
// The imported 2014 class progressions establish unlock levels. Weapon facts
// come from the user's verified equipment table; physical roll/target facts
// are recorded once, not as player attestations of rule eligibility.
import {turnState,consumeTurnAction} from "./turnActions";
import {isIncapacitating,normalizeRuleName as norm} from "./transformationState";
import {gameClassContexts,classState,sustainRage,classFeatures,featurePool,adjustClassPool} from "./classFeatures";
import {ownedWeapons,importedFeature,catalogClass,canonicalClassName,canUseMartialArts,isWeaponMelee,isWeaponRanged} from "./classPlayCatalog";
const extraAttackClasses=["fighter","barbarian","paladin","ranger","monk"];
const attackKinds=["melee","ranged"];
const rollModes=["advantage","normal","disadvantage"];
const outcomes=["miss","hit","critical"];
const targetKinds=["other","fiend","undead"];
export function attackLedger(a){
 const entries=turnState(a).attacks??[];
 if(!Array.isArray(entries)||entries.length>12||entries.some(r=>!r||typeof r.weapon!=="string"||!attackKinds.includes(r.mode)||!rollModes.includes(r.roll)||!outcomes.includes(r.outcome)||!targetKinds.includes(r.target)||typeof r.finesse!=="boolean"||typeof r.rangedWeapon!=="boolean"||typeof r.meleeWeapon!=="boolean"||typeof r.monkWeapon!=="boolean"||typeof r.nearbyEnemy!=="boolean"||typeof r.smite!=="boolean"))throw Error("Attacchi del turno non riconosciuti.");
 return entries;
}
export function attackCapacity(a,context,catalog){
 if(context?.edition!=="2014"||!catalogClass(catalog,context))return 0;
 const contexts=gameClassContexts(a),relevant=contexts.length?contexts:[context];
 let capacity=1;
 for(const c of relevant){
  if(c.level>=5&&extraAttackClasses.includes(c.id)&&importedFeature(catalog,c,"Attacco Extra"))capacity=Math.max(capacity,c.id==="fighter"?(c.level>=20?4:c.level>=11?3:2):2);
  // Some subclasses grant their own Extra Attack; only use an actual
  // imported subclass progression, never total level or a guessed invocation.
  const sub=(catalog?.subclasses||[]).find(r=>r.source?.edition===c.edition&&canonicalClassName(r.parent)===canonicalClassName(c.name)&&norm(r.name)===c.sub);
  if(c.sub&&sub?.progression?.some(r=>r.level<=c.level&&norm(r.label).includes("attacco extra")))capacity=Math.max(capacity,2);
 }
 return capacity;
}
export function attackRemaining(a,context,catalog){
 const turn=turnState(a),entries=attackLedger(a),capacity=attackCapacity(a,context,catalog);
 const taken=turn.attackActions??(turn.attackAction?1:0);
 const left=Math.max(0,taken*capacity-entries.filter(r=>!r.channel||r.channel==="action").length);
 if(left)return left;
 return !turn.action||turn.extraAction?capacity:0;
}
export function bonusAttackOptions(a,context,catalog){
 const turn=turnState(a),all=gameClassContexts(a),entries=attackLedger(a).filter(r=>!r.channel||r.channel==="action");
 if(!turn.attackAction||turn.bonus||!entries.length)return [];
 const opts=[];
 const war=classFeatures(a).find(f=>f.id==="war-priest");
 if(war&&featurePool(a,war).available>0)opts.push({key:"war-priest",label:"Sacerdote di Guerra"});
 if(all.some(c=>c.id==="monk"&&c.edition==="2014")&&entries.some(r=>r.monkWeapon)&&canUseMartialArts(a,null,"melee",catalog))opts.push({key:"martial-arts",label:"Arti Marziali"});
 return opts;
}
export function recordClassAttack(a,context,catalog,input){
 if(String(a.pf_attuali)==="0"||a.effetti_attivi?.some?.(r=>r.kind==="condition"&&isIncapacitating(r.name)))throw Error("Personaggio incapacitato o a 0 PF.");
 const channel=input.channel??"action",bonus=input.bonusFeature??"";
 if(!["action","bonus"].includes(channel))throw Error("Tipo di attacco non riconosciuto.");
 if(channel==="action"&&!attackRemaining(a,context,catalog))throw Error("Nessun attacco rimanente nell’azione.");
 if(channel==="bonus"&&!bonusAttackOptions(a,context,catalog).some(r=>r.key===bonus))throw Error("Attacco bonus non disponibile.");
 if(catalog?.edition!==context.edition)throw Error("Biblioteca delle armi non disponibile.");
 const weapon=input.weaponId==="unarmed"?null:ownedWeapons(a,catalog,context).find(w=>w.id===input.weaponId);
 if(input.weaponId!=="unarmed"&&!weapon)throw Error("Arma non presente nell’equipaggiamento e nel manuale.");
 if(!attackKinds.includes(input.mode)||!rollModes.includes(input.roll)||!outcomes.includes(input.outcome)||!targetKinds.includes(input.target)||typeof input.nearbyEnemy!=="boolean")throw Error("Dati dell’attacco incompleti.");
 if(input.mode==="melee"&&weapon&&!isWeaponMelee(weapon)||input.mode==="ranged"&&(!weapon||!isWeaponRanged(weapon)&&!weapon.thrown))throw Error("Modalità di attacco non prevista per questa arma.");
 const natural=input.naturalRoll===undefined||input.naturalRoll===""?null:Number(input.naturalRoll);
 if(natural!==null&&(!Number.isInteger(natural)||natural<1||natural>20))throw Error("Risultato del d20 non valido.");
 const outcome=natural===1?"miss":natural!==null&&natural>=criticalThreshold(a)?"critical":input.outcome;
 const turn=turnState(a);
 const taken=turn.attackActions??(turn.attackAction?1:0);
 if(channel==="bonus"&&bonus==="war-priest"&&!weapon)throw Error("Sacerdote di Guerra richiede un’arma.");
 if(channel==="bonus"&&bonus==="martial-arts"&&weapon)throw Error("Arti Marziali richiede un colpo senz’armi.");
 const continuing=channel==="action"&&attackLedger(a).filter(r=>!r.channel||r.channel==="action").length<taken*attackCapacity(a,context,catalog);
 const patch=continuing?{turno_gioco:{...turn}}:consumeTurnAction(a,channel);
 const attackActions=channel==="bonus"||continuing?taken:taken+1;
 const row={weapon:weapon?.name??"Colpo senz’armi",mode:input.mode,roll:classState(a).active["fighting-spirit"]&&weapon?(input.roll==="disadvantage"?"normal":"advantage"):input.roll,outcome,target:input.target,nearbyEnemy:input.nearbyEnemy,channel,
  finesse:Boolean(weapon?.finesse),rangedWeapon:Boolean(isWeaponRanged(weapon)),meleeWeapon:Boolean(isWeaponMelee(weapon)),monkWeapon:canUseMartialArts(a,weapon,input.mode,catalog),smite:false};
 if(channel==="bonus"&&bonus==="war-priest")Object.assign(patch,adjustClassPool(a,classFeatures(a).find(f=>f.id==="war-priest"),1));
 return {...patch,...(classState(a).active.rage?sustainRage(a):{}),turno_gioco:{...patch.turno_gioco,attackAction:true,attackActions,unarmedAttack:Boolean(turn.unarmedAttack)||!weapon,attacks:[...attackLedger(a),row]}};
}
export function eligibleSneak(a){
 return attackLedger(a).some(r=>r.outcome!=="miss"&&(r.finesse||r.rangedWeapon)&&r.roll!=="disadvantage"&&(r.roll==="advantage"||r.nearbyEnemy));
}
export function eligibleSmite(a){
 return attackLedger(a).map((r,index)=>({...r,index})).filter(r=>r.outcome!=="miss"&&r.meleeWeapon&&r.mode==="melee"&&!r.smite);
}
export function smitePatch(a,index){
 const entries=attackLedger(a);
 if(!eligibleSmite(a).some(r=>r.index===Number(index)))throw Error("Nessun colpo in mischia valido disponibile.");
 return {turno_gioco:{...turnState(a),attacks:entries.map((r,i)=>i===Number(index)?{...r,smite:true}:r)}};
}
export function smiteDice(hit,slotLevel){
 return (Math.min(5,slotLevel+1)+(["fiend","undead"].includes(hit.target)?1:0))*(hit.outcome==="critical"?2:1);
}
export function sneakDice(a,level){
 const r=attackLedger(a).find(r=>r.outcome!=="miss"&&(r.finesse||r.rangedWeapon)&&r.roll!=="disadvantage"&&(r.roll==="advantage"||r.nearbyEnemy));
 return Math.ceil(level/2)*(r?.outcome==="critical"?2:1);
}
