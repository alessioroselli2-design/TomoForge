import {clericDomain} from "./clericDomainRules";
import {classFeatures,featurePool,adjustClassPool,classIncapacitated,spellClassCandidates} from "./classFeatures";
import {turnState} from "./turnActions";
import {activePolymorph} from "./shapechanger";
import {normalizeRuleName as norm} from "./transformationState";
import {reviewedSpellCandidates,verifiedSpellMechanics} from "./verifiedSpellMechanics";
import {attackLedger} from "./combatActions";
import {spellDamagePlan,resolveSpellDamage} from "./spellDamageRules";
const int=(v,min,max)=>/^-?\d+$/.test(String(v??"").trim())&&Number(v)>=min&&Number(v)<=max?Number(v):null;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
const dist=(v,max)=>String(v??"").trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=max;
const levelOf=c=>{const s=String(c?.attributes?.livello??"").trim().toLowerCase();return s==="trucchetto"?0:/^[0-9](?:\s*°)?(?:\s*livello)?$/.test(s)?Number(s[0]):null;};
export function deathContext(a,refs=[]){const c=clericDomain(a,refs);return c?.domain==="death"?c:null;}
export function deathTouchInfo(a,refs=[]){
 const c=deathContext(a,refs),f=classFeatures(a,refs).find(r=>r.id==="channel");
 return c?.level>=2&&f&&!classIncapacitated(a)&&!activePolymorph(a)?{damage:5+2*c.level,ignoreResistance:c.level>=6,feature:f,pool:featurePool(a,f)}:null;
}
export function deathTouchCandidates(a,refs=[]){
 if(!deathTouchInfo(a,refs)?.pool.available)return [];
 return attackLedger(a).map((r,index)=>({...r,index})).filter(r=>r.mode==="melee"&&r.targetCreature!==false&&["hit","critical"].includes(r.outcome)&&!r.deathTouch&&!r.foregone);
}
const actualDamage=(base,defense,ignore)=>{if(!["normal","resistant","immune","vulnerable"].includes(defense))throw Error("Indica la difesa effettiva contro il danno necrotico.");return defense==="immune"?0:defense==="vulnerable"?base*2:defense==="resistant"&&!ignore?Math.floor(base/2):base;};
export function deathTouchAttack(a,{index,defense}={},refs=[]){
 const p=deathTouchInfo(a,refs),hit=deathTouchCandidates(a,refs).find(r=>r.index===int(index,0,99));
 if(!p?.pool.available||!hit)throw Error("Tocco della Morte: colpo in mischia effettivamente riuscito e Incanalare Divinità disponibile.");
 const damage=actualDamage(p.damage,defense,p.ignoreResistance);
 return {...adjustClassPool(a,p.feature,1),turno_gioco:{...turnState(a),attacks:attackLedger(a).map((r,i)=>i===hit.index?{...r,deathTouch:{type:"necrotico",damage,base:p.damage,ignoreResistance:p.ignoreResistance}}:r)}};
}
export function deathTouchSpell(a,card,options={}){
 if(!options.deathTouchSpell)return null;
 const p=deathTouchInfo(a,options.sourceRefs),mechanics=verifiedSpellMechanics(card,options.catalog);
 if(!p?.pool.available||!reviewedSpellCandidates(card,options.catalog).length||mechanics.attributes?.attacco_incantesimo!=="melee"||!["hit","critical"].includes(options.damageOutcome)||options.deathReaper)throw Error("Tocco della Morte richiede un attacco con incantesimo in mischia verificato e riuscito.");
 return {patch:adjustClassPool(a,p.feature,1),event:{spell:card.name,type:"necrotico",damage:actualDamage(p.damage,options.deathTouchSpell.defense,p.ignoreResistance),base:p.damage,ignoreResistance:p.ignoreResistance}};
}
export function inescapableDestruction(a,card,level,damageType,options={}){
 const c=deathContext(a,options.sourceRefs);if(!(c?.level>=6)||damageType!=="necrotico"||!reviewedSpellCandidates(card,options.catalog).length)return null;
 const casters=spellClassCandidates(a,card,level,options).filter(r=>r.maxKnownLevel>=level);
 if(!casters.some(r=>r.id==="cleric"))return null;
 const selected=options.deathNecroticCaster??(casters.length===1?"cleric":"");
 return {casters,selected,valid:casters.some(r=>r.id===selected),ignore:selected==="cleric"};
}
export function reaperPlan(a,card,castLevel,options={}){
 const c=deathContext(a,options.sourceRefs),mechanics=verifiedSpellMechanics(card,options.catalog),attrs=mechanics?.attributes??{},level=levelOf(mechanics),range=norm(attrs.gittata);
 if(!c||level===null||level>0&&(c.level<17||level>5||castLevel>5)||!Number.isInteger(castLevel)||castLevel<level||!reviewedSpellCandidates(card,options.catalog).length||!["necromanzia","necromancy"].includes(norm(attrs.scuola))||Number(attrs.bersagli_massimi)!==1||attrs.bersagli_solo_creature!==true||!range||["incantatore","personale","self"].some(x=>range.startsWith(x))||castLevel>level&&attrs.bersagli_aumento_slot!==false)return null;
 const components=attrs.casting_components_verified;
 // Do not duplicate costly consumed material components without a verified cost workflow.
 const needMaterial=level>0&&(!components||components.material===true&&components.materialExempt!==true);
 const casters=spellClassCandidates(a,mechanics,level,options).filter(x=>x.maxKnownLevel>=level);
 if(!casters.length)return null;
 const damage=spellDamagePlan(a,mechanics,castLevel,options);
 if(damage?.perCount>1)return null;
 return {mechanics,level,castLevel,casters,range:attrs.gittata,damage,needMaterial,hasSave:attrs.richiede_tiro_salvezza===true||/forza|destrezza|costituzione|intelligenza|saggezza|carisma/.test(norm(attrs.tiro_salvezza))};
}
export function resolveReaper(a,card,castLevel,options={}){
 const input=options.deathReaper;if(!input)return null;
 const p=reaperPlan(a,card,castLevel,options);
 if(!p||options.metamagic==="twinned"||options.splitEnchantment||options.deathTouchSpell||options.portentSpell||options.assassinSpell||options.luckySpell||options.favoredSpell||options.duelistSpell||options.empowered||options.metamagic==="empowered")throw Error("Mietitore richiede un incantesimo di necromanzia verificato a singolo bersaglio e un solo effetto di sdoppiamento.");
 const caster=input.caster?p.casters.find(x=>x.id===input.caster):p.casters.length===1?p.casters[0]:null;
 if(!caster||p.needMaterial&&input.materialProvided!==true||!Array.isArray(input.targets)||input.targets.length!==2||input.targets.some(t=>!text(t.name)||t.inRange!==true)||norm(input.targets[0].name)===norm(input.targets[1].name)||!dist(input.between,1.5))throw Error("Mietitore: due creature distinte entro la gittata e a non più di 1,5 m l’una dall’altra.");
 const results=input.targets.map(t=>{
  const outcome=t.outcome??"pending";
  if(!p.damage){if(!["pending","targeted","success","failure","immune"].includes(outcome)||p.hasSave&&outcome==="targeted")throw Error("Esito non valido.");return {target:t.name.trim(),outcome,damage:null};}
  if(!p.damage.outcomes.includes(outcome)&&outcome!=="immune")throw Error("Indica l’esito di ciascuna creatura.");
  if(outcome==="immune")return {target:t.name.trim(),outcome,damage:0};
  const event={...options,deathReaper:null,clericPotentCaster:caster.id,deathNecroticCaster:caster.id,deathTargetDefense:t.defense??"",damageOutcome:outcome,damageRerolls:{}};
  const targetPlan=spellDamagePlan(a,p.mechanics,castLevel,event);
  const damage=resolveSpellDamage(a,p.mechanics,castLevel,{...event,damageRolls:targetPlan?.noDamage?{}:p.damage.mode==="attack"?t.rolls??{}:input.rolls??{}});
  return {target:t.name.trim(),outcome,damage:damage.total};
 });
 return {state:{version:1,spell:card.name,castLevel,caster:caster.id,targets:results},patch:{mietitore_gioco:{version:1,spell:card.name,castLevel,caster:caster.id,targets:results}}};
}
