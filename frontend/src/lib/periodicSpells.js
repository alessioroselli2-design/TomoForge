import {scribesDamagePlan,validScribeDamageRecord,verifiedScribeDamageDonor} from "./scribesRules";
import {heldMonster} from "./holdMonsterRules";
import {cosmicOmenLast,recordCosmicOmenTableResult} from "./starryForm";
import {monkStunAdvantage} from "./monkStunRules";
import {endFadeAway} from "./fadeAwayRules";
import {hexCurseMatches} from "./hexblade";
import {resolveGrimHarvest} from "./necromancyRules";
import {spellClassCandidates,classIncapacitated,gameClassContexts} from "./classFeatures";
import {verifiedSpellMechanics} from "./verifiedSpellMechanics";
import {resolveSpellDamage,spellDamagePlan} from "./spellDamageRules";
import {turnState,consumeTurnAction} from "./turnActions";
import {normalizeRuleName as norm} from "./transformationState";
import {powerSurgeInfo,powerSurgeSpellPatch,powerSurgeTurnUsed} from "./warMagic";
const key=v=>norm(v).replace(/[^a-z0-9]+/g," ").trim();
const levelOf=card=>{const s=String(card?.attributes?.livello??"").trim().toLowerCase();const m=s.match(/^([0-9])(?:\s*°)?(?:\s*livello)?$/);return s==="trucchetto"?0:m?Number(m[1]):null;};
const integer=(v,min,max)=>/^\d+$/.test(String(v??"").trim())&&Number.isInteger(Number(v))&&Number(v)>=min&&Number(v)<=max;
const verifiedDamageTypes=["radioso","tagliente","fuoco","necrotico","acido","freddo","fulmine","veleno","tuono","forza","psichico","contundente","perforante"];
const triggers=["start","enter","end","ram"];
const allowedNames=["bagliore lunare","nube di pugnali","sfera infuocata","guardiani spirituali"];
export function periodicProfile(card,catalog){
 if(!card||catalog?.edition!=="2014")return null;
 const mechanics=verifiedSpellMechanics(card,catalog),p=mechanics?.attributes?.danno_periodico_verificato,base=levelOf(card);
 if(!allowedNames.includes(key(card.name))||!p||!integer(base,1,9)||!integer(p.count,1,40)||![4,6,8,10,12].includes(p.sides)||!integer(p.up,0,4)||p.fixed!==0||!["save","direct"].includes(p.mode)||p.mode==="save"&&!["half","none"].includes(p.saveSuccess)||!Array.isArray(p.triggers)||!p.triggers.length||p.triggers.some(t=>!triggers.includes(t))||!Array.isArray(p.damageTypes)||!p.damageTypes.length||p.damageTypes.some(t=>!["radioso","tagliente","fuoco","necrotico"].includes(t))||p.move&&(!["action","bonus"].includes(p.move.action)||![9,18].includes(p.move.meters)||typeof p.move.later!=="boolean"))return null;
 return {...p,base,mechanics};
}
export function periodicCasterOptions(a,card,profile,options={}){
 if(!profile)return [];
 return spellClassCandidates(a,profile.mechanics,profile.base,options).filter(c=>c.maxKnownLevel>=profile.base);
}
export function periodicAlignmentType(a,profile){
 if(!profile?.designations)return profile?.damageTypes?.[0]??"";
 const align=norm(a.allineamento);
 if(/malvagi|evil/.test(align))return "necrotico";
 return /buon|neutr|good/.test(align)?"radioso":"";
}
export function periodicCastProvenance(a,card,slotLevel,options={}){
 const p=periodicProfile(card,options.catalog);if(!p)return null;
 if(!integer(slotLevel,p.base,9))throw Error("Livello dello slot periodico non valido.");
 const casters=periodicCasterOptions(a,card,p,options);
 const selected=options.periodicCaster||options.scribesDamage?.caster,caster=selected?casters.find(c=>c.id===selected):casters.length===1?casters[0]:null;
 if(!caster){
  if(options.specialCast&&!casters.length)return null;
  throw Error("Scegli la classe effettiva con cui lanci questo incantesimo persistente.");
 }
 const expected=periodicAlignmentType(a,p);let damageType=expected||options.periodicDamageType;
 if(!p.damageTypes.includes(damageType)||expected&&options.periodicDamageType&&expected!==options.periodicDamageType)throw Error("Indica il tipo di danno previsto dall’allineamento del personaggio.");
 const scribe=scribesDamagePlan(a,card,slotLevel,{...options,periodicDamageType:damageType,periodicCaster:caster.id});
 if(scribe){if(scribe.mode!=="periodic"||scribe.from!==damageType||caster.id!=="wizard")throw Error("Libro Risvegliato: scegli il tipo effettivo dell’incantesimo periodico da Mago.");damageType=scribe.type;}
 const transmuted=options.metamagic==="transmuted";
 if(scribe&&transmuted)throw Error("Non combinare due sostituzioni di tipo.");
 if(transmuted){if(damageType!=="fuoco"||!["acido","freddo","fulmine","veleno","tuono"].includes(options.transmuteTo))throw Error("Tipo di danno tramutato non consentito per questo effetto.");damageType=options.transmuteTo;}
 const raw=options.periodicExempt??"",exempt=p.designations?String(raw).split(/[,;\n]/).map(v=>v.trim()).filter(Boolean):[];
 if(exempt.length>30||exempt.some(v=>v.length>100)||new Set(exempt.map(norm)).size!==exempt.length)throw Error("Indica creature distinte escluse dall’effetto.");
 return {base:p.base,slotLevel:Number(slotLevel),caster:caster.id,createdRound:turnState(a).round,damageType,exempt,dc:caster.dc??null,...(transmuted?{transmuted:true}:{}),...(scribe?{scribesDamage:scribe}:{}),...(options.radiantSoul===true&&options.damageOutcome&&options.damageOutcome!=="miss"?{radiantSoulUsed:true}:{})};
}
export function validPeriodicProvenance(row){
 const p=row?.periodic_spell;
 return Boolean(p&&row.kind==="spell"&&integer(p.base,1,9)&&integer(p.slotLevel,p.base,9)&&["bard","cleric","druid","fighter","paladin","ranger","rogue","sorcerer","warlock","wizard","artificer"].includes(p.caster)&&integer(p.createdRound,1,999999)&&verifiedDamageTypes.includes(p.damageType)&&(p.dc===null||p.dc===undefined||integer(p.dc,1,40))&&(p.transmuted===undefined||p.transmuted===true)&&(p.scribesDamage===undefined||!p.transmuted&&p.caster==="wizard"&&validScribeDamageRecord(p.scribesDamage,p.slotLevel,"periodic")&&p.scribesDamage.type===p.damageType)&&(p.radiantSoulUsed===undefined||p.radiantSoulUsed===true)&&Array.isArray(p.exempt)&&p.exempt.length<=30&&p.exempt.every(v=>typeof v==="string"&&v.trim()&&v.length<=100));
}
export function periodicEffectPlan(a,effectId,catalog){
 const effects=a.effetti_attivi??[];
 const row=Array.isArray(effects)?effects.find(r=>r.id===effectId):null;
 if(!row||!validPeriodicProvenance(row)||row.concentration!==true)return null;
 const candidates=[...(catalog?.baseSpells??[]),...(catalog?.subclassSpells??[])].filter(r=>key(r.name)===key(row.name)&&levelOf(r)===row.periodic_spell.base);
 const card=candidates[0],profile=periodicProfile(card,catalog);
 const recorded=row.periodic_spell,scribe=recorded.scribesDamage;
 if(!profile||scribe&&(!profile.damageTypes.includes(scribe.from)||!verifiedScribeDamageDonor(scribe,catalog))||!scribe&&(!profile.damageTypes.includes(recorded.damageType)&&!(recorded.transmuted===true&&profile.damageTypes.includes("fuoco")&&["acido","freddo","fulmine","veleno","tuono"].includes(recorded.damageType))))return null;
 return {row,card,profile,provenance:row.periodic_spell};
}
// A periodic spell retains the actual caster and DC from its original
// cast. Only a precommitted visible target's real rolled save may use Omen.
export function periodicOmenSavePlan(a,plan,target,refs=[]){
 if(plan?.profile?.mode!=="save"||!Number.isInteger(plan.provenance?.dc))return null;
 let omen,turn;try{omen=cosmicOmenLast(a);turn=turnState(a);}catch{return null;}
 if(!omen||omen.applied||omen.expired||omen.target!=="visible"||omen.event!=="save"||omen.round!==turn.round||!turn.reaction||!gameClassContexts(a,refs).some(c=>c.id==="druid"&&c.edition==="2014"&&c.level>=6&&c.sub==="circolo delle stelle"))return null;
 if(target&&norm(target)!==norm(omen.name)||plan.provenance.exempt.some(t=>norm(t)===norm(omen.name))||["forza","strength","destrezza","dexterity"].includes(norm(plan.profile.save))&&(monkStunAdvantage(a,omen.name)||Boolean(omen.name&&heldMonster(a,omen.name))))return null;
 return {name:omen.name,modifier:omen.modifier,casters:[{id:plan.provenance.caster,dc:plan.provenance.dc}]};
}
export function resolvePeriodicOmenSave(a,plan,input={},refs=[]){
 const v=input.cosmicOmenSave;if(!v)return null;
 const omen=periodicOmenSavePlan(a,plan,input.target,refs),caster=omen?.casters[0];
 if(!omen||norm(input.target)!==norm(omen.name)||v.name!==omen.name||v.caster&&v.caster!==caster.id||input.damageOutcome)throw Error("Presagio Cosmico: collega soltanto il tiro effettivo dichiarato, senza duplicare l’esito.");
 const patch=recordCosmicOmenTableResult(a,v.before),total=patch.presagio_cosmico_gioco.last.applied.total,success=total>=caster.dc;
 if(v.legendary===true&&success)throw Error("La Resistenza Leggendaria si usa soltanto dopo un tiro fallito.");
 return {name:omen.name,total,dc:caster.dc,outcome:success||v.legendary===true?"success":"failure",patch};
}
export function periodicDicePlan(a,plan,input={}){
 if(!plan)return null;
 const {profile,provenance}=plan;
 const card={...profile.mechanics,attributes:{...profile.mechanics.attributes,danno_dadi_verificati:profile,tipi_danno:[provenance.damageType]}};
 return spellDamagePlan(a,card,provenance.slotLevel,{...input,hexTarget:hexCurseMatches(a,input.target,input.sourceRefs)?input.target:""});
}
export function movePeriodicSpell(a,effectId,distance,catalog){
 const p=periodicEffectPlan(a,effectId,catalog),m=p?.profile.move,round=turnState(a).round;
 if(!p||!m||m.later&&round<=p.provenance.createdRound||classIncapacitated(a))throw Error("Movimento dell’incantesimo non disponibile in questo turno.");
 if(String(distance??"").trim()===""||!Number.isFinite(Number(distance))||Number(distance)<=0||Number(distance)>m.meters)throw Error("Indica una distanza di movimento consentita (massimo "+m.meters+" m).");
 return consumeTurnAction(a,m.action);
}
// Each entry/start/end is an actual external event. The personal turn
// ledger records the actor and target to reject double recording without
// pretending to model an entire encounter or target HP.
export function resolvePeriodicDamage(a,effectId,input={},catalog,refs=[]){
 const p=periodicEffectPlan(a,effectId,catalog),turn=turnState(a);
 if(!p)throw Error("Effetto persistente verificato non più attivo.");
 const {profile,provenance,row}=p,trigger=input.trigger,target=String(input.target??"").trim();
 if(!profile.triggers.includes(trigger)||!target||target.length>100||provenance.exempt.some(t=>norm(t)===norm(target)))throw Error("Indica un evento e una creatura realmente soggetta all’effetto.");
 const own=trigger==="ram"||input.ownTurn===true,owner=own?"self":trigger==="enter"?norm(input.turnOwner):norm(target);
 if(!owner||owner.length>100||!own&&owner==="self"||trigger==="ram"&&classIncapacitated(a))throw Error("Indica il turno reale in cui avviene l’effetto.");
 if(trigger==="ram"&&(String(input.distance??"").trim()===""||!Number.isFinite(Number(input.distance))||Number(input.distance)<=0||Number(input.distance)>profile.move?.meters))throw Error("Indica la distanza effettiva percorsa dalla sfera.");
 const previous=turn.periodicDamage??[],signature=e=>e.effect===effectId&&e.trigger===trigger&&norm(e.target)===norm(target)&&e.owner===owner;
 if(previous.some(signature))throw Error("Questo evento è già stato registrato per la creatura nel turno indicato.");
 if(previous.length>=100)throw Error("Troppi eventi persistenti nel round.");
 const card={...profile.mechanics,attributes:{...profile.mechanics.attributes,danno_dadi_verificati:profile,tipi_danno:[provenance.damageType]}};
 if(input.radiantSoul&&provenance.radiantSoulUsed)throw Error("Anima Radiosa già utilizzata per questo incantesimo.");
 const omenSave=resolvePeriodicOmenSave(a,p,input,refs);
 const result=resolveSpellDamage(a,card,provenance.slotLevel,{radiantSoul:input.radiantSoul,radiantTarget:target,damageOutcome:omenSave?.outcome??input.damageOutcome,damageRolls:input.damageRolls,flamesRerolls:input.flamesRerolls,elementalTargetDefense:input.elementalTargetDefense,sourceRefs:refs,hexTarget:hexCurseMatches(a,target,refs)?target:""});
 const event={effect:effectId,name:row.name,trigger,target,owner,total:result.total,type:provenance.damageType,outcome:result.outcome};
 let patch=trigger==="ram"?consumeTurnAction(a,"bonus"):{turno_gioco:{...turn}};
 patch.turno_gioco={...patch.turno_gioco,periodicDamage:[...previous,event]};
 if(omenSave)Object.assign(patch,omenSave.patch);
 if(input.radiantSoul===true&&result.total>0)patch.effetti_attivi=(a.effetti_attivi??[]).map(r=>r.id===effectId?{...r,periodic_spell:{...r.periodic_spell,radiantSoulUsed:true}}:r);
 if(input.powerSurge===true){
  const surge=powerSurgeInfo(a,refs);
  if(!surge||surge.available<1||provenance.caster!=="wizard"||result.total<=0||powerSurgeTurnUsed(a,!own,owner))throw Error("Impulso di Potere non utilizzabile per questo evento.");
  Object.assign(patch,powerSurgeSpellPatch({...a,...patch},{feature:surge.feature,spend:true,outside:!own,owner,target,damage:surge.damage},p.card));
 }
 if(result.total>0||profile.mode==="save"||profile.save)Object.assign(patch,endFadeAway({...a,...patch}));
 const harvest=resolveGrimHarvest({...a,...patch},p.card,provenance.slotLevel,{harvest:input.harvest?{...input.harvest,target}:null,damage:result.total,catalog,sourceRefs:refs,outside:!own,turnOwner:own?"":owner});
 if(harvest)Object.assign(patch,harvest.patch);
 return {...event,patch,harvest:harvest?{amount:harvest.amount,healed:harvest.healed,reason:harvest.reason}:null,shapechanger:Boolean(profile.shapechanger&&input.shapechanger===true),save:profile.save??null};
}
