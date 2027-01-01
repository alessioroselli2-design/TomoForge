import {shieldSpellAC} from "./shieldSpellRules";
import {selfSlowed} from "./slowSpellRules";
import {wildBarbArmor} from "./wildMagicBarbarian";
import {invocationMageArmorBase,invocationMageArmorActive} from "./warlockInvocationFeatures";
import {equipmentState} from "./characterEquipment";
import {spiritTravelerAC} from "./spiritsBard";
import {astralAC} from "./astralMonk";
import {swarmCover} from "./tashaRanger";
import {wildSurgeActive} from "./wildSorcery";
import {elixirAC} from "./artificerSpecialties";
import {psiWarriorCover} from "./psiWarrior";
import {twilightCover} from "./twilightCleric";
import {agileParryBonus} from "./kensei";
import {defensiveFlourishBonus} from "./swordsBard";
import {bladesongBonus} from "./bladesinger";
import {activeWildForm} from "./wildShapeRules";
import {battleFootworkBonus,battleSwitchBonus} from "./battleMaster";
import {gameClassContexts,classIncapacitated,classFeatures,featurePool,adjustClassPool,spellClassCandidates} from "./classFeatures";
import {normalizeRuleName as norm} from "./transformationState";
import {resolveSpellDamage} from "./spellDamageRules";
import {actionBlock,consumeTurnAction,turnState} from "./turnActions";
// XGtE war-magic subclass, 2014 rules: the bonus affects only the triggering
// attack/save and the casting restriction persists through the next turn.
export function warMage(a,refs=[]){
 return gameClassContexts(a,refs).find(c=>c.id==="wizard"&&c.edition==="2014"&&["magia della guerra","war magic"].includes(c.sub)&&c.level>=2)??null;
}
export function arcaneDeflectionAvailable(a,refs=[]){
 try{return Boolean(warMage(a,refs)&&!classIncapacitated(a)&&!actionBlock(a,"reaction"));}catch{return false;}
}
export function arcaneDeflectionPatch(a,refs=[],targets=[]){
 if(!arcaneDeflectionAvailable(a,refs))throw Error("Deviazione Arcana non disponibile.");
 const patch=consumeTurnAction(a,"reaction");
 patch.turno_gioco.arcaneDeflectionUntil=Math.min(999999,patch.turno_gioco.round+1);
 if(!Array.isArray(targets))throw Error("Bersagli del Sudario di Deviazione non validi.");
 if(targets.length){
  const level=warMage(a,refs)?.level??0;
  if(level<14||targets.length>3)throw Error("Sudario di Deviazione richiede il livello 14 da Mago e fino a tre creature.");
  const names=new Set(),rows=targets.map(r=>{
   const name=String(r?.name??"").trim(),distance=Number(r?.distance),key=norm(name);
   if(!name||name.length>100||names.has(key)||String(r?.distance??"").trim()===""||!Number.isFinite(distance)||distance<0||distance>18)throw Error("Indica creature distinte entro 18 m per il Sudario di Deviazione.");
   names.add(key);return {name,distance};
  });
  patch.turno_gioco.lastDeflectingShroud={targets:rows,damage:Math.floor(level/2)};
 }
 return patch;
}
export function arcaneDeflectionBlocked(a,level,refs=[]){
 return Boolean(level>0&&warMage(a,refs)&&turnState(a).arcaneDeflectionUntil>=turnState(a).round);
}
export function durableMagicBonus(a,refs=[]){
 return warMage(a,refs)?.level>=10&&!classIncapacitated(a)&&a.effetti_attivi?.some?.(r=>r.kind==="spell"&&r.concentration===true)?2:0;
}
export function combatArmorClass(a,refs=[],dynamic){
 const raw=activeWildForm(a)?.form.ac??(dynamic?.enabled?(dynamic.status==="ready"?dynamic.ac??(!dynamic.hasActive?a.classe_armatura:null):null):a.classe_armatura);
 const original=Number(raw),ac=!invocationMageArmorActive(a)||activeWildForm(a)||equipmentState(a)?.armor?original:invocationMageArmorBase(a,original,dynamic);
 return Number.isInteger(ac)&&ac>0?ac+shieldSpellAC(a)+wildBarbArmor(a,refs)+spiritTravelerAC(a,refs)+astralAC(a,refs)+(wildSurgeActive(a,"shield",refs)?2:0)+elixirAC(a,refs)+battleFootworkBonus(a,refs)+battleSwitchBonus(a,refs)+durableMagicBonus(a,refs)+bladesongBonus(a,refs,dynamic)+defensiveFlourishBonus(a,refs)+agileParryBonus(a,refs)+Math.max(twilightCover(a,refs),psiWarriorCover(a,refs),swarmCover(a,refs))-(selfSlowed(a)?2:0):null;
}
export function arcaneDeflectionDefense(a,refs=[],dynamic){
 if(!arcaneDeflectionAvailable(a,refs))return null;
 const ac=combatArmorClass(a,refs,dynamic);
 return ac!==null?{ac,bonus:2}:null;
}

// XGtE Power Surge: a stored charge is awarded only for a spell the table
// confirms was actually ended; a damage bonus is a separate force effect.
const spellKey=v=>norm(v).replace(/[^a-z0-9]+/g," ").trim();
const spellLevelOf=card=>{const s=String(card?.attributes?.livello??"").trim().toLowerCase();const m=s.match(/^([0-9])(?:\s*°)?(?:\s*livello)?$/);return s==="trucchetto"?0:m?Number(m[1]):null;};
export function powerSurgeInfo(a,refs=[]){
 const context=warMage(a,refs);
 if(!context||context.level<6)return null;
 const feature=classFeatures(a,refs).find(r=>r.id==="power-surge");
 try{return {feature,available:featurePool(a,feature).available,total:feature.total,damage:Math.floor(context.level/2)};}catch(e){return {feature,available:0,total:feature?.total??null,damage:Math.floor(context.level/2),block:e.message};}
}
function reviewedSpell(card,catalog){
 const level=spellLevelOf(card);
 return Boolean(catalog?.edition==="2014"&&[...(catalog.baseSpells||[]),...(catalog.subclassSpells||[])].some(r=>spellKey(r.name)===spellKey(card?.name)&&spellLevelOf(r)===level&&r.attributes?.tempo_lancio&&r.attributes?.durata));
}
export function powerSurgeDispelKind(card,catalog){
 const key=spellKey(card?.name);
 if(!reviewedSpell(card,catalog)||spellLevelOf(card)!==3)return "";
 if(["controincantesimo","contro incantesimo","counterspell"].includes(key))return "counter";
 if(["dissolvi magie","dissolvi magia","dispel magic"].includes(key))return "dispel";
 return "";
}
export function powerSurgeSpellOptions(a,card,mechanics,options={}){
 const info=powerSurgeInfo(a,options.sourceRefs);
 if(!info||!card||!reviewedSpell(card,options.catalog))return {info,kind:"",casters:[],canDamage:false};
 const level=spellLevelOf(mechanics),casters=spellClassCandidates(a,mechanics,level,options).filter(c=>c.maxKnownLevel>=level);
 return {info,kind:powerSurgeDispelKind(mechanics,options.catalog),casters,canDamage:info.available>0&&casters.some(c=>c.id==="wizard")&&Boolean(mechanics.attributes?.danno_dadi_verificati)};
}
export function powerSurgeTurnUsed(a,outside=false,owner=""){
 const turn=turnState(a),actor=norm(owner);
 if(!outside)return Boolean(turn.powerSurgeOwn);
 return Boolean(turn.powerSurgeOutside&&(!Array.isArray(turn.powerSurgeExternalTurns)||!actor||turn.powerSurgeExternalTurns.includes(actor)));
}
export function powerSurgeSpellEvent(a,card,mechanics,slotLevel,options={}){
 const gain=options.powerSurgeEnded!==undefined&&String(options.powerSurgeEnded).trim()!=="",spend=options.powerSurgeSpell===true;
 if(!gain&&!spend)return null;
 const {info,kind,casters,canDamage}=powerSurgeSpellOptions(a,card,mechanics,options);
 if(!info||info.block||classIncapacitated(a))throw Error(info?.block||"Impulso di Potere non disponibile.");
 if(gain){
  const count=Number(options.powerSurgeEnded);
  if(!kind||!/^\d+$/.test(String(options.powerSurgeEnded).trim())||!Number.isInteger(count)||count<0||count>(kind==="counter"?1:99)||spend)throw Error("Indica quanti incantesimi sono stati effettivamente terminati.");
  return {feature:info.feature,gain:Math.min(count,info.total-info.available)};
 }
 if(!canDamage||options.invocation||options.arcanum||options.ritual)throw Error("Impulso di Potere richiede danni effettivi con un incantesimo da mago verificato.");
 if((casters.length>1&&options.powerSurgeClass!=="wizard")||[options.powerSurgeClass,options.luckySpell&&options.luckyClass,options.favoredSpell&&options.favoredClass,options.seekingClass].some(v=>v&&v!=="wizard"))throw Error("Lancia questo incantesimo come Mago per usare Impulso di Potere.");
 const outside=options.powerSurgeOutside===true,owner=norm(String(options.powerSurgeTurnOwner??"").trim());
 if(outside&&(!owner||owner.length>100))throw Error("Indica la creatura nel cui turno stai lanciando la reazione.");
 if(powerSurgeTurnUsed(a,outside,owner))throw Error("Impulso di Potere già utilizzato in questo turno.");
 const target=String(options.powerSurgeTarget??"").trim();
 const damage=resolveSpellDamage(a,mechanics,slotLevel,options);
 if(!target||target.length>100||damage.total<=0)throw Error("Indica un bersaglio a cui hai realmente inflitto danni con l’incantesimo.");
 return {feature:info.feature,spend:true,outside,owner,target,damage:info.damage};
}
export function powerSurgeSpellPatch(a,event,card){
 if(!event)return {};
 if(!event.spend)return event.gain?adjustClassPool(a,event.feature,-event.gain):{};
 const turn=turnState(a);
 return {...adjustClassPool(a,event.feature,1),turno_gioco:{...turn,[event.outside?"powerSurgeOutside":"powerSurgeOwn"]:true,...(event.outside&&event.owner?{powerSurgeExternalTurns:[...new Set([...(turn.powerSurgeExternalTurns??[]),event.owner])]}:{}),lastPowerSurge:{name:String(card.name).slice(0,200),target:event.target,damage:event.damage}}};
}
