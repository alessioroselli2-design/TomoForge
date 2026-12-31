import {enchanter} from "./enchantmentRules";
import {reviewedSpellCandidates,verifiedSpellMechanics} from "./verifiedSpellMechanics";
import {spellClassCandidates} from "./classFeatures";
import {spellDamagePlan,resolveSpellDamage} from "./spellDamageRules";
import {normalizeRuleName as norm} from "./transformationState";

const validName=v=>typeof v==="string"&&v.trim()&&v.length<=100;
const levelOf=c=>{const m=String(c?.attributes?.livello??"").trim().toLowerCase().match(/^([1-9])(?:\s*°)?(?:\s*livello)?$/);return m?Number(m[1]):null;};
const typeByName={"charme su persone":"humanoid","charm person":"humanoid","blocca persone":"humanoid","hold person":"humanoid","dominare persone":"humanoid","dominate person":"humanoid","dominare bestie":"beast","dominate beast":"beast","amicizia con gli animali":"beast","animal friendship":"beast"};
export function splitEnchantmentPlan(a,card,slotLevel,options={}){
 const c=enchanter(a,options.sourceRefs),mechanics=verifiedSpellMechanics(card,options.catalog),level=levelOf(mechanics),attrs=mechanics?.attributes??{},range=norm(attrs.gittata);
 if(!c||c.level<10||!level||!Number.isInteger(slotLevel)||slotLevel<level||slotLevel>9||!reviewedSpellCandidates(card,options.catalog).length||!["ammaliamento","enchantment"].includes(norm(attrs.scuola))||Number(attrs.bersagli_massimi)!==1||attrs.bersagli_solo_creature!==true||!range||["incantatore","personale","self"].some(x=>range.startsWith(x))||slotLevel>level&&attrs.bersagli_aumento_slot!==false)return null;
 const casters=spellClassCandidates(a,mechanics,level,options).filter(c=>c.edition==="2014"&&c.maxKnownLevel>=level),type=typeByName[norm(card.name)]??"creature";
 if(!casters.length)return null;
 const raw=spellDamagePlan(a,mechanics,slotLevel,options);
 const damage=raw&&!raw.per&&["save","direct"].includes(raw.mode)?raw:null;
 return {mechanics,level,slotLevel,casters,type,range:attrs.gittata,damage,hasSave:attrs.richiede_tiro_salvezza===true||/forza|destrezza|costituzione|intelligenza|saggezza|carisma|strength|dexterity|constitution|intelligence|wisdom|charisma/.test(norm(attrs.tiro_salvezza)),unsupportedDamage:Boolean(raw&&!damage)};
}
const hasDamagePlan=plan=>Boolean(plan.damage);
export function splitSharedDamageInputs(plan,input,options={}){
 if(!input||!plan||!hasDamagePlan(plan))return {};
 const outcomes=input.targets?.map(x=>x.outcome)??[],damage=plan.damage;
 if(outcomes.length!==2||outcomes.some(o=>!damage.outcomes.includes(o)&&o!=="immune"))return {};
 const actual=outcomes.filter(o=>o!=="immune");
 const damageOutcome=damage.mode==="direct"?"damage":actual.includes("failure")?"failure":actual.includes("success")?"success":"success";
 // If both are immune, no damage roll occurred. The caster cannot spend a
 // damage-reroll resource for a damage roll which was never made.
 if(!actual.length)return {};
 return {damageOutcome,damageRolls:input.rolls??{},damageRerolls:input.rerolls??{}};
}
export function splitEnchantmentState(a={}){
 const s=a.ammaliamento_condiviso_gioco;
 if(s==null)return null;
 if(s.version!==1||!validName(s.name)||!Number.isInteger(s.slotLevel)||s.slotLevel<1||s.slotLevel>9||!validName(s.caster)||s.dc!==null&&(!Number.isInteger(s.dc)||s.dc<1||s.dc>40)||!Array.isArray(s.targets)||s.targets.length!==2||new Set(s.targets.map(t=>norm(t?.name))).size!==2||s.targets.some(t=>!validName(t?.name)||!["failure","success","immune","damage","targeted","pending"].includes(t.outcome)||t.damage!==null&&(!Number.isInteger(t.damage)||t.damage<0||t.damage>2000)))throw Error("Registro Ammaliamento Condiviso non riconosciuto.");
 return s;
}
export function validSplitEffect(row){try{return row.kind==="spell"&&row.split_enchantment?.name===row.name&&Boolean(splitEnchantmentState({ammaliamento_condiviso_gioco:row.split_enchantment}));}catch{return false;}}
export function resolveSplitEnchantment(a,card,slotLevel,options={}){
 const input=options.splitEnchantment;
 if(!input)return null;
 const plan=splitEnchantmentPlan(a,card,slotLevel,options);
 if(!plan||options.metamagic==="twinned"||options.portentSpell||options.assassinSpell||options.seeking||options.metamagic==="seeking"||options.luckySpell||options.favoredSpell||options.duelistSpell)throw Error("Ammaliamento Condiviso richiede un incantesimo di Ammaliamento di livello 1+ a singolo bersaglio verificato, senza duplicare altri effetti che cambiano i bersagli o il tiro.");
 const caster=input.caster?plan.casters.find(c=>c.id===input.caster):plan.casters.length===1?plan.casters[0]:null;
 if(!caster)throw Error("Scegli la classe effettiva del lancio.");
 if(!Array.isArray(input.targets)||input.targets.length!==2||input.targets.some(t=>!validName(t?.name)||t.inRange!==true||plan.type!=="creature"&&t.type!==plan.type)||new Set(input.targets.map(t=>norm(t.name))).size!==2)throw Error("Indica due creature distinte e valide entro la gittata effettiva dell’incantesimo.");
 if(plan.unsupportedDamage)throw Error("Il calcolo indipendente dei due attacchi di questo incantesimo non è ancora verificato.");
 const shared=splitSharedDamageInputs(plan,input,options),empowered=options.empowered===true||options.metamagic==="empowered";
 if(hasDamagePlan(plan)&&input.targets.some(t=>!plan.damage.outcomes.includes(t.outcome)&&t.outcome!=="immune"))throw Error("Indica l’esito effettivo del danno per ciascun bersaglio.");
 if(empowered&&hasDamagePlan(plan)&&!shared.damageOutcome)throw Error("Nessun tiro di danno da potenziare.");
 const targets=input.targets.map(t=>{
  const outcome=t.outcome??"pending";
  if(!hasDamagePlan(plan)){
   if(!["success","failure","immune","pending","targeted"].includes(outcome)||plan.hasSave&&outcome==="targeted"||!plan.hasSave&&["success","failure"].includes(outcome))throw Error("Esito del bersaglio non valido.");
   return {name:t.name.trim(),outcome,damage:null};
  }
  if(outcome==="immune")return {name:t.name.trim(),outcome,damage:0};
  const damage=spellDamagePlan(a,plan.mechanics,slotLevel,{...options,damageOutcome:outcome});
  if(damage.noDamage)return {name:t.name.trim(),outcome,damage:0};
  const r=resolveSpellDamage(a,plan.mechanics,slotLevel,{...options,...shared,damageOutcome:outcome});
  return {name:t.name.trim(),outcome,damage:r.total};
 });
 // Reject stale dice if both targets were immune or no damage occurs.
 if(hasDamagePlan(plan)&&targets.every(t=>t.damage===0)&&Object.values(input.rolls??{}).some(v=>String(v??"").trim()!=="")&&!input.targets.some(t=>t.outcome==="success"&&plan.damage.saveSuccess==="half"))throw Error("Nessun tiro di danno da registrare per questi esiti.");
 const s={version:1,name:card.name,slotLevel,caster:caster.id,dc:Number.isInteger(caster.dc)?caster.dc:null,targets};
 return {state:s,shared,patch:{ammaliamento_condiviso_gioco:s}};
}
