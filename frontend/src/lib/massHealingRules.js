import {ownSenseBlocked,borrowedSensesActive} from "./warlockSenses";
import {blindFightingSees} from "./optionalCombatStyles";
import {hasFightingStyle} from "./fightingStyles";
import {divineHealingReroll} from "./sorcererOrigins";
import {spellHealingPlan,resolveSpellHealing,activeEffects} from "./characterLivingCards";
import {reviewedSpellCandidates,verifiedSpellMechanics} from "./verifiedSpellMechanics";
import {normalizeRuleName as norm} from "./transformationState";
import {gameVitals,changeVitals} from "./characterPlay";
const key=v=>norm(v).replace(/[^a-z0-9]+/g," ").trim();
const specs={
 "preghiera di guarigione":{page:263,tier:2,range:9,centered:false},
 "parola guaritrice di massa":{page:259,tier:3,range:18,centered:false},
 "cura ferite di massa":{page:228,tier:5,range:18,centered:true,radius:9},
 "guarigione di massa":{page:240,tier:9,range:18,centered:false,pool:700},
};
const number=(v,min,max)=>["string","number"].includes(typeof v)&&String(v).trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=min&&Number(v)<=max;
const validName=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
// Original owner PHB 2014 pp.228,259,263. Named creatures' actual visibility,
// range, type and rolls are table facts, not inferred from other sheets.
export function massHealingPlan(a,card,slotLevel,options={}){
 const spec=specs[key(card?.name)],catalog=options.catalog;
 if(!spec||catalog?.edition!=="2014")return null;
 const mechanics=verifiedSpellMechanics(card,catalog),v=mechanics?.attributes;
 if(Number(v?.livello)!==spec.tier||key(v?.scuola)!=="invocazione"||!reviewedSpellCandidates(card,catalog).some(r=>r.source?.edition==="2014"&&key(r.source?.title)==="manuale del giocatore"&&Number(r.source?.page)===spec.page))return null;
 const heal=spellHealingPlan(a,card,slotLevel,options.sourceRefs,catalog,options);
 if(!heal?.multi)return null;
 return {...heal,...spec,range:spec.range*(options.metamagic==="distant"?2:1),max:spec.pool??6,sight:{ownBlocked:ownSenseBlocked(a,"sight",options.sourceRefs),blind:hasFightingStyle(a,"blind-fighting",options.sourceRefs),borrowed:borrowedSensesActive(a,options.sourceRefs)}};
}
export function resolveMassHealing(a,card,slotLevel,options={}){
 const value=options.massHealing;if(!value)return null;
 const plan=massHealingPlan(a,card,slotLevel,options);
 if(!plan||options.specialCast||options.arcanum||options.invocation||options.ritual||options.metamagic==="twinned"||options.healTarget||options.healOther||options.twinnedHealing)throw Error("Cura di gruppo: usa il lancio verificato e scegli distintamente le creature.");
 if(options.divineHealing||options.spiritFocus||options.artificerFocus||options.wildfireBondKind||options.wildfireBondDie||options.wildfireOrigin==="spirit"||options.arcanaBreak||options.shareCompanion)throw Error("Le modifiche a un singolo tiro o destinatario vanno ancora registrate separatamente: non duplicare i bonus sulla cura di gruppo.");
 const caster=options.healClass?plan.casters.find(c=>c.id===options.healClass):plan.casters.length===1?plan.casters[0]:null,r=value.targets;
 if(!caster||!(plan.pool?value.mode==="pool":["shared","individual"].includes(value.mode))||!Array.isArray(r)||!r.length||r.length>plan.max)throw Error("Cura di gruppo: scegli la classe, le creature distinte e la cura effettiva.");
 if(plan.pool&&(value.divine||r.some(t=>!number(t?.allocation,1,plan.pool)||!Number.isInteger(Number(t.allocation)))||r.reduce((n,t)=>n+Number(t.allocation),0)>plan.pool))throw Error("Guarigione di Massa: ripartizione non valida, massimo 700 PF complessivi.");
 if(plan.centered&&(!number(value.centerDistance,0,plan.range)||value.centerClear!==true))throw Error("Il punto scelto deve essere libero ed entro "+plan.range+" m da te.");
 const names=new Set(),vitals=gameVitals(a),before=vitals.current;
 const isMaxed=t=>!plan.pool&&Boolean(plan.maximized||plan.grave&&(t?.self?before===0:t?.atZero===true)||plan.selfMaximized&&t?.self===true);
 let divine=null,rerolledIndex=null;
 if(value.divine){
  const d=value.divine,shared=value.mode==="shared";
  if(shared?(!r.some(t=>!isMaxed(t))||d.index!==undefined&&d.index!==null):(!number(d.index,0,r.length-1)||!Number.isInteger(Number(d.index))||isMaxed(r[Number(d.index)])))throw Error("Guarigione Potenziata: scegli un singolo tiro effettivo non massimizzato.");
  rerolledIndex=shared?null:Number(d.index);
  divine=divineHealingReroll(a,{dice:plan.dice,sides:plan.sides,total:shared?value.roll:r[rerolledIndex].roll,original:d.original,rerolls:d.rerolls},options.sourceRefs);
 }
 const targets=r.map((t,i)=>{
  const self=t?.self===true,name=self?"Me stesso":String(t?.name??"").trim(),k=key(name),distance=self?(plan.centered?Number(value.centerDistance):0):Number(t?.distance),max=plan.centered?plan.radius:plan.range;
  if(!t||typeof t.self!=="boolean"||!validName(name)||names.has(k)||!self&&["me stesso","me stessa","self","io","te stesso","te stessa"].includes(k)||t.targetType!=="living")throw Error("Scegli creature viventi distinte, non costrutti o non morti.");
  if(self&&plan.centered&&(distance>max||String(t.distance??"").trim()!==""&&Number(t.distance)!==distance))throw Error("Il centro della cura è oltre il suo raggio da te oppure la distanza non coincide.");
  if(!self&&(!number(t.distance,0,max)||t.clear!==true))throw Error("Verifica la distanza e l'effettiva possibilità di raggiungere ogni creatura.");
  let visibilitySource;
  if(!plan.centered&&!self){
   if(t.visible!==true)throw Error("Questa cura richiede creature effettivamente visibili.");
   visibilitySource=t.visibilitySource??"own";
   if(visibilitySource==="own"){
    if(plan.sight.ownBlocked)throw Error("Vista propria bloccata: seleziona una fonte alternativa effettivamente disponibile.");
   }else if(visibilitySource==="blind-fighting"){
    if(t.notHidden!==true||!blindFightingSees(a,{blindDistance:t.distance,blindHidden:false,blindCover:t.clear!==true},options.sourceRefs))throw Error("Vista propria bloccata: Combattere alla Cieca richiede creatura non nascosta, senza copertura totale, entro 3 m.");
   }else if(visibilitySource==="borrowed"){
    if(!plan.sight.borrowed)throw Error("Vista condivisa non attiva.");
   }else throw Error("Fonte della vista non riconosciuta.");
  }
  if(typeof t.atZero!=="boolean")throw Error("Registra se la creatura è effettivamente a 0 PF.");
  const missingHP=self?Math.max(0,vitals.max-before):Number(t.missingHP);if(!self&&(!number(t.missingHP,0,9999)||!Number.isInteger(missingHP)))throw Error("Registra i PF mancanti effettivi delle altre creature.");
  names.add(k);
  const maxed=isMaxed(t);
  const roll=divine&&(value.mode==="shared"||rerolledIndex===i)?divine.total:value.mode==="shared"?value.roll:t.roll;
  // Resolve only the spell's actual per-target amount; the shared cast
  // triggers Blessed Healer once below, not once for every external ally.
  const result=plan.pool?{amount:Number(t.allocation)+plan.bonus}:resolveSpellHealing(a,card,slotLevel,{...options,massHealing:undefined,metamagic:options.metamagic==="distant"?undefined:options.metamagic,healClass:caster.id,healTarget:self?"self":"ally",healRoll:roll,healOther:false,healMissingHP:missingHP,graveTargetZero:t.atZero},options.sourceRefs);
  return {name,self,distance,amount:result.amount,missingHP,restored:Math.min(result.amount,missingHP),maxed,...(visibilitySource?{visibilitySource}:{}),...(plan.pool?{allocation:Number(t.allocation)}:{})};
 });
 if(value.mode==="shared"&&targets.every(t=>t.maxed)&&String(value.roll??"").trim()!==""||value.mode==="individual"&&targets.some((t,i)=>t.maxed&&String(r[i].roll??"").trim()!==""))throw Error("Non inserire dadi per i bersagli con guarigione massimizzata.");
 const selfAmount=targets.reduce((n,t)=>n+(t.self?t.amount:0),0)+(targets.some(t=>!t.self&&t.restored>0)?plan.selfBonus:0),divinePatch=divine?.patch??{},patch={...divinePatch,...(selfAmount?changeVitals({...a,...divinePatch},"heal",selfAmount):{})},selfRestored=Math.max(0,gameVitals({...a,...patch}).current-before);
 if(plan.pool&&targets.some(t=>t.self&&t.allocation>0))patch.effetti_attivi=activeEffects(a).filter(r=>r.kind!=="condition"||!plan.clears.includes(key(r.name)));
 const reroll=divine?{mode:value.mode,index:rerolledIndex,original:Number(value.mode==="shared"?value.roll:r[rerolledIndex].roll),total:divine.total,rerolled:Object.keys(value.divine.rerolls).filter(k=>String(value.divine.rerolls[k]??"").trim()!=="").length}:null;
 return {amount:targets.reduce((n,t)=>n+t.restored,0),self:selfAmount,patch,event:{spell:card.name,caster:caster.id,level:slotLevel,mode:value.mode,range:plan.range,...(plan.pool?{pool:plan.pool,allocated:targets.reduce((n,t)=>n+t.allocation,0)}:{}),...(plan.centered?{centerDistance:Number(value.centerDistance),radius:plan.radius}:{}),...(reroll?{divineHealing:reroll}:{}),targets,selfAmount,selfRestored}};
}
export function validMassHealingEvent(h){
 const spec=specs[key(h?.spell)];
 if(!spec||!validName(h.caster)||!Number.isInteger(h.level)||h.level<spec.tier||h.level>9||!(spec.pool?h.mode==="pool":["shared","individual"].includes(h.mode))||![spec.range,spec.range*2].includes(h.range)||!Array.isArray(h.targets)||!h.targets.length||h.targets.length>(spec.pool??6))return false;
 if(spec.centered?(h.radius!==9||!number(h.centerDistance,0,h.range)):h.radius!==undefined||h.centerDistance!==undefined)return false;
 const seen=new Set(),int=v=>Number.isSafeInteger(v)&&v>=0&&v<=9999;
 if(h.divineHealing!==undefined){const d=h.divineHealing;if(!d||d.mode!==h.mode||!int(d.original)||!int(d.total)||!int(d.rerolled)||d.rerolled<1||d.rerolled>40||d.original<1||d.total<1||d.original>480||d.total>480||(h.mode==="shared"?d.index!==null||!h.targets.some(t=>t.maxed===false):!Number.isInteger(d.index)||d.index<0||d.index>=h.targets.length||h.targets[d.index]?.maxed!==false))return false;}
 if(spec.pool&&(h.pool!==spec.pool||!int(h.allocated)||h.allocated<1||h.allocated>spec.pool||h.divineHealing!==undefined||h.targets.some(t=>!int(t.allocation)||t.allocation<1||t.amount!==t.allocation&&t.amount!==t.allocation+2+h.level)||h.targets.reduce((n,t)=>n+t.allocation,0)!==h.allocated))return false;
 if(!spec.pool&&(h.pool!==undefined||h.allocated!==undefined))return false;
 const selfTotal=h.targets.reduce((n,t)=>n+(t?.self&&int(t?.amount)?t.amount:0),0),bonus=h.selfAmount-selfTotal;
 return int(h.selfAmount)&&int(h.selfRestored)&&h.selfRestored<=h.selfAmount&&(bonus===0||bonus===2+h.level&&h.targets.some(t=>t?.self===false&&t.restored>0))&&h.targets.every(t=>{if(!validName(t?.name)||typeof t.self!=="boolean"||typeof t.maxed!=="boolean"||!int(t.amount)||!int(t.missingHP)||!int(t.restored)||t.restored!==Math.min(t.amount,t.missingHP)||!number(t.distance,0,spec.centered?9:h.range)||t.visibilitySource!==undefined&&(!["own","blind-fighting","borrowed"].includes(t.visibilitySource)||t.self||spec.centered||t.visibilitySource==="blind-fighting"&&t.distance>3)||seen.has(key(t.name))||t.self!==(key(t.name)==="me stesso")||t.self&&t.distance!==(spec.centered?h.centerDistance:0))return false;seen.add(key(t.name));return true;});
}
