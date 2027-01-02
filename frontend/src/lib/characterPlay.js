import {markInfusionDeathTransition,elapseInfusionDeath} from "./infusionDeathFade";
import {homunculusOwnerDeath} from "./homunculusRules";
import {validIllusionDefenseEffect} from "./illusionDefenseRules";
import {monkTimelessBody} from "./monkPassiveRules";
import {validPersistentMeleeEffect} from "./persistentMeleeSpells";
import {validAbsorbElementsEffect} from "./absorbElementsRules";
import {validShieldSpellEffect} from "./shieldSpellRules";
import {levitationLandingPatch} from "./levitationRules";
import {elapseDeadSpeech,restSpeechEffects} from "./speechSpellRules";
import {restConcentrationPatch} from "./concentrationGuard";
import {clearVigorTemp,reconcileVigorTempPatch} from "./vigorTempHp";
import {ageGoodberries} from "./goodberryRules";
import {endPactObjectsOnDeath,elapsePactBlade} from "./warlockPacts";
import {restVoiceChain} from "./warlockSenses";
import {poisonerElapsed} from "./tableCombatFeats";
import {cartomancerElapsed} from "./remainingMagicFeats";
import {planarElapsed} from "./planarFeats";
import {restSolamnia} from "./solamniaFeats";
import {runeCarverRest} from "./runeCarver";
import {giantSuccessorElapsed} from "./giantSuccessorRules";
import {expireGiantStrike} from "./giantFeatRules";
import {elapseDragonbornFear} from "./dragonbornBreath";
import {elapseWildBarb,wildBarbSpiritPending} from "./wildMagicBarbarian";
import {elapseTurnUndead} from "./turnUndead";
import {exhaustionEffectiveHPMax,exhaustionHPBaseKnown,rawExhaustionLevel2014} from "./exhaustionRules";
import {monkSurfacePending} from "./movementRules";
import {restEmptyBody} from "./emptyBodyMonk";
import {dedicatedWeaponRest} from "./optionalMonk";
import {restRangerOptions} from "./optionalRanger";
import {restDeftExplorer} from "./deftExplorer";
import {elapseCrown,elapseOathbreaker} from "./crownOathbreaker";
import {restArcana} from "./arcanaCleric";
import {restLongDeath} from "./longDeathMonk";
import {restPurple} from "./purpleDragon";
import {battleragerTempDamage,clearBattleragerTemp} from "./battlerager";
import {restChronurgy} from "./chronurgyRules";
import {restGravity} from "./gravityRules";
import {restEcho,syncEchoAvatar} from "./echoKnight";
import {restScribes,endScribesOnDeath} from "./scribesRules";
import {restAwakenedWizardBook} from "./spellbookRules";
import {wizardFormulaRestPatch} from "./versatileCantripRules";
import {elapseWildCompanion} from "./wildCompanion";
import {restInvocationFeatures,tombTempReplaced,protectorReady,consumeSelfProtector} from "./warlockInvocationFeatures";
import {elapsePersonalInvocationEffects} from "./personalInvocationEffects";
import {restInvocations} from "./warlockInvocations";
import {restSpirits,clearSpiritTraveler} from "./spiritsBard";
import {restLunar} from "./lunarSorcery";
import {dragonFallPending,endDragonMonk} from "./ascendantDragonMonk";
import {endElementalFangs} from "./elementalMonk";
import {endAstral} from "./astralMonk";
import {totemFlightPending} from "./totemBarbarian";
import {elapseRangerCompanion,reconcileRangerCompanionPatch} from "./rangerCompanions";
import {elapseTashaRanger} from "./tashaRanger";
import {elapseWildfire,reconcileWildfirePatch} from "./wildfireDruid";
import {sporesTempPatch,elapseSpores} from "./sporeDruid";
import {elapseTashaSorcery} from "./tashaSorcery";
import {wildSorceryRest} from "./wildSorcery";
import {elapseShadowSorcery} from "./shadowSorcery";
import {elapseDragon,elapseStormSorcery} from "./sorcererOrigins";
import {elapseUndead,elapseUndying} from "./undeadPatrons";
import {elapseFathomless,fathomlessPatron} from "./fathomlessPatron";
import {elapseGenie,genieSanctuaryEligible} from "./geniePatron";
import {restStoredSpell} from "./artificerBase";
import {elapseSmith,elapseArmorer,armorerState} from "./artificerArmorSmith";
import {elapseAlchemist,elapseCannons} from "./artificerSpecialties";
import {samuraiConscious,restSamuraiDeath} from "./samuraiDeath";
import {elapseCavalier} from "./cavalier";
import {elapsePsiWarrior} from "./psiWarrior";
import {elapseRunes} from "./runeKnight";
import {elapseArcher} from "./arcaneArcher";
import {elapseEldritch} from "./eldritchKnight";
import {elapseNatureLight} from "./clericNatureLight";
import {elapseGrave} from "./graveCleric";
import {elapseKnowledge} from "./knowledgeCleric";
import {elapseTrickeryCleric} from "./trickeryCleric";
import {elapseOrder} from "./orderCleric";
import {elapsePeace} from "./peaceCleric";
import {elapseTwilight} from "./twilightCleric";
import {forgeRest,forgeDeath} from "./clericForge";
import {clericReactionsRest} from "./clericReactions";
import {elapseSoulknife} from "./soulknifeRules";
import {elapsePhantom} from "./phantomRules";
import {elapseTrickster} from "./arcaneTricksterRules";
import {resetThiefReflex} from "./thiefRules";
import {elapseInquisitive} from "./inquisitiveRules";
import {elapseRedemption} from "./redemptionPaladin";
import {elapseConquest} from "./conquestPaladin";
import {elapseOath} from "./paladinOathRules";
import {chefRest} from "./skillChefFeats";
import {elapseBerserker,berserkerDamage} from "./berserkerRules";
import {elapseBeast} from "./beastBarbarian";
import {elapseStorm} from "./stormBarbarian";
import {elapseAncestral} from "./ancestralBarbarian";
import {elapseArchfey,archfeyDamageEvent} from "./archfeyRules";
import {fadeAwayDamageEvent,endFadeAway} from "./fadeAwayRules";
import {endBountifulLuck} from "./bountifulLuck";
import {endFlegesto} from "./flegestoRules";
import {elapseCreation} from "./creationBard";
import {elapseGlamour} from "./glamourBard";
import {elapseEloquence} from "./eloquenceBard";
import {elapseKensei} from "./kensei";
import {restOpenHand} from "./openHand";
import {elapseWhispers} from "./whispersBard";
import {elapseBardInspiration} from "./bardInspiration";
import {restHunter} from "./hunterRules";
import {restScout} from "./scoutRogue";
import {clearSlayerPrey} from "./monsterSlayer";
import {elapseLand} from "./landDruid";
import {restDreams} from "./dreamDruid";
import {endTotem} from "./shepherd";
import {restCelestial} from "./celestialPatron";
import {restOldOne} from "./greatOldOne";
import {restFiend} from "./fiendPatron";
import {specterRest} from "./accursedSpecter";
import {restHexblade} from "./hexblade";
import {restHealer} from "./healerFeat";
import {activePolymorph,shapechangerVitals,restShapechanger} from "./shapechanger";
import {restTransmuter,restAlchemyEffects} from "./transmuterRules";
import {elapseIllusion} from "./illusionistRules";
import {elapseDurableSummons} from "./durableSummons";
import {elapseConjuration,focusedConjuration} from "./conjurationRules";
import {restMemoryEffects} from "./alterMemories";
import {restEnchantment} from "./enchantmentRules";
import {elapseThralls} from "./undeadThralls";
import {resetGrimHarvest} from "./necromancyRules";
import {resetOverchannel} from "./overchannelState";
import {resetPortent} from "./portent";
import {resetThirdEye} from "./divinationState";
import {restDivineIntervention,interventionResource,interventionCleric} from "./divineIntervention";
import {absorbArcaneWard,resetArcaneWard} from "./abjuration";
import {clearOwnLeadership} from "./inspiringLeaderState";
import {selfWard,consumeSelfWard,elapseWards} from "./deathWard";
import {deathSaveState,deathDamagePatch,deathRulesSupported} from "./deathSaves";
import {recoverHitDice,resetSongOfRest} from "./hitDice";
import {classRestPatch,classDamagePatch,classIncapacityPatch,normalizeClassResources,rageBeyondDeathActive,classFeatures,gameClassContexts,matchesFeature} from "./classFeatures";
import {turnState,resetTurnAfterRest} from "./turnActions";
import {activeWildForm} from "./wildShapeRules";
import {validTransformation} from "./transformationState";
// Gameplay changes are explicit and use the existing character attributes.
export function gameNumber(value,max=9999){
 const raw=String(value??"").trim();
 if(!/^\d+$/.test(raw))return null;
 const n=Number(raw);
 return Number.isSafeInteger(n)&&n<=max?n:null;
}
function baseVitals(attrs={}){
 const max=exhaustionEffectiveHPMax(attrs);
 const stored=gameNumber(attrs.pf_attuali);
 return {max,current:max===null?stored:Math.min(max,stored??max),temporary:gameNumber(attrs.pf_temporanei)??0,assumed:stored===null&&max!==null};
}
export function gameVitals(attrs={}){
 const base=baseVitals(attrs),poly=activePolymorph(attrs),wild=activeWildForm(attrs);
 if(poly){const max=exhaustionEffectiveHPMax(attrs,poly.form.hp,true);return {max,current:Math.min(max,poly.hp),temporary:base.temporary,assumed:false,form:poly.name,base};}
 if(wild){const max=exhaustionEffectiveHPMax(attrs,wild.form.hp,true);return {max,current:Math.min(max,wild.hp),temporary:base.temporary,assumed:false,form:wild.name,base};}
 return base;
}
export function pendingConcentration(attrs){
 const current=attrs.effetti_attivi?.find?.(r=>r.concentration===true);
 if(!current)return [];
 const rows=attrs.prove_concentrazione??[];
 if(!Array.isArray(rows)||rows.some(r=>!r||typeof r.effect!=="string"||!Number.isInteger(r.dc)||r.dc<10||r.dc>4999))throw Error("Prove di concentrazione salvate non riconosciute.");
 return rows.filter(r=>r.effect===current.id);
}
function concentrationDamagePatch(attrs,damage,sourceRefs=[]){
 const current=attrs.effetti_attivi?.find?.(r=>r.concentration===true);
 if(!current||!damage||focusedConjuration(attrs,current,sourceRefs)||current.fathomlessEvard===true&&fathomlessPatron(attrs,sourceRefs)?.level>=10&&/tentacoli neri di evard|evard.*black tentacles/i.test(current.name))return {};
 const rows=pendingConcentration(attrs);
 return {prove_concentrazione:[...rows,{effect:current.id,dc:Math.max(10,Math.floor(damage/2))}]};
}
export function changeVitals(attrs,kind,amount,{skipConcentration=false,preserveOne=false,critical=false,sourceRefs=[],skipArcaneWard=false,unpreventable=false,dynamic}={}){
 const n=gameNumber(amount);
 const hp=gameVitals(attrs);
 if(n===null)throw Error("Inserisci un numero intero valido");
 if(activePolymorph(attrs))return shapechangerVitals(attrs,kind,n,{skipConcentration,preserveOne,critical,sourceRefs,skipArcaneWard});
 if(kind==="damage"&&n>0&&!skipArcaneWard&&!unpreventable&&attrs.interdizione_arcana_gioco!=null){
  const ward=absorbArcaneWard(attrs,n,sourceRefs);
  if(ward.absorbed&&deathSaveState(attrs,sourceRefs)?.status==="dead")throw Error("Il personaggio è morto: occorre una risurrezione effettiva o una rettifica manuale.");
  if(ward.absorbed)return {...ward.patch,...(ward.damage?changeVitals({...attrs,...ward.patch},kind,ward.damage,{skipConcentration,preserveOne,critical,sourceRefs,skipArcaneWard:true,dynamic}):{})};
 }
 if(kind==="temporary")return {pf_temporanei:String(n),...clearVigorTemp(attrs),...clearBattleragerTemp(attrs),...tombTempReplaced(attrs),...clearSpiritTraveler(attrs),...sporesTempPatch(attrs,n,{replacement:true}),...(attrs.armaiolo_gioco?.fieldActive?{armaiolo_gioco:{...armorerState(attrs),fieldActive:false}}:{})};
 const wild=activeWildForm(attrs);
 if(wild){
  const state=attrs.privilegi_classe_gioco;
  const absorbed=kind==="damage"?Math.min(hp.temporary,n):0;
  let current;
  if(kind==="damage")current=hp.current-(n-absorbed);
  else if(kind==="heal")current=Math.min(hp.max,hp.current+n);
  else if(kind==="current")current=Math.min(hp.max,n);
  else throw Error("Operazione non valida");
  const active={...state.active};
  if(current>0)active.wild={...wild,hp:current};else delete active.wild;
  const patch={privilegi_classe_gioco:{...state,active},...(kind==="damage"?{...archfeyDamageEvent(attrs,n,sourceRefs),...fadeAwayDamageEvent(attrs,n,sourceRefs),...berserkerDamage(attrs,n,sourceRefs),pf_temporanei:String(hp.temporary-absorbed),...battleragerTempDamage(attrs,hp.temporary-absorbed),...(!skipConcentration?concentrationDamagePatch(attrs,n,sourceRefs):{})}:{})};
  // Reverting at 0 beast HP is automatic and never consumes a bonus action.
  return reconcileVigorTempPatch(attrs,current<0?{...patch,...changeVitals({...attrs,...patch},"damage",-current,{skipConcentration:true,critical,sourceRefs,skipArcaneWard:true,unpreventable,dynamic})}:patch);
 }
 if(hp.max===null||hp.max<1||hp.current===null)throw Error("Inserisci prima i PF massimi nella scheda");
 const death=deathSaveState(attrs,sourceRefs);
 if(death?.status==="dead"&&kind!=="current")throw Error("Il personaggio è morto: occorre una risurrezione effettiva o una rettifica manuale.");
 const withVitals=(patch,deathUpdate={})=>{
  if(patch.pf_attuali!=="0"&&attrs.tiri_salvezza_morte!=null)patch.tiri_salvezza_morte=null;
  if(kind==="current"&&patch.pf_attuali==="0"&&hp.current>0&&deathRulesSupported(attrs,sourceRefs))patch.tiri_salvezza_morte=null;
  if(patch.pf_attuali!=="0"&&hp.current!==0)return patch;
  if((rageBeyondDeathActive(attrs,sourceRefs)||samuraiConscious(attrs,sourceRefs))&&deathUpdate.tiri_salvezza_morte?.status!=="dead")return patch;
  if(validTransformation(attrs.trasformazione_attiva))patch.trasformazione_attiva=null;
  Object.assign(patch,classIncapacityPatch(attrs));
  if(attrs.prese_gioco?.targets?.some(r=>r.pinned))patch.effetti_attivi=(attrs.effetti_attivi??[]).filter(r=>r.id!=="tf:grappler-pin"&&!r.concentration);
  const rows=attrs.effetti_attivi;
  if(Array.isArray(rows)&&rows.every(r=>r&&typeof r.concentration==="boolean"&&typeof r.id==="string")&&rows.some(r=>r.concentration)){patch.effetti_attivi=rows.filter(r=>!r.concentration&&(!attrs.prese_gioco?.targets?.some(x=>x.pinned)||r.id!=="tf:grappler-pin"));patch.prove_concentrazione=[];}
  return {...patch,...syncEchoAvatar({...attrs,...patch}),...levitationLandingPatch(attrs,patch)};
 };
 if(kind==="damage"){
  const absorbed=Math.min(hp.temporary,n);
  const ward=!unpreventable&&!preserveOne&&hp.current>0&&n-absorbed>=hp.current&&selfWard(attrs);
  const protector=!unpreventable&&!preserveOne&&!ward&&hp.current>0&&n-absorbed>=hp.current&&n-absorbed-hp.current<hp.max&&protectorReady(attrs,sourceRefs);
  const next=Math.max((preserveOne||ward||protector)&&hp.current>0?1:0,hp.current-(n-absorbed));
  const deathUpdate=deathDamagePatch(attrs,hp,n,next,critical,sourceRefs);
  const forgeEnd=deathUpdate.tiri_salvezza_morte?.status==="dead"?{...forgeDeath(attrs),...endScribesOnDeath(attrs),...homunculusOwnerDeath(attrs)}:{};
  const damagePatch={...(!skipConcentration?concentrationDamagePatch(attrs,n,sourceRefs):{}),...classDamagePatch(attrs,n),...archfeyDamageEvent(attrs,n,sourceRefs),...fadeAwayDamageEvent(attrs,n,sourceRefs),...berserkerDamage(attrs,n,sourceRefs),...withVitals({pf_attuali:String(next),pf_temporanei:String(hp.temporary-absorbed)},deathUpdate),...sporesTempPatch(attrs,hp.temporary-absorbed),...battleragerTempDamage(attrs,hp.temporary-absorbed),...deathUpdate,...forgeEnd,...(ward?consumeSelfWard(attrs):{}),...(protector?consumeSelfProtector(attrs,sourceRefs):{})};if(deathUpdate.tiri_salvezza_morte?.status==="dead")Object.assign(damagePatch,endPactObjectsOnDeath({...attrs,...damagePatch},sourceRefs));return markInfusionDeathTransition(attrs,reconcileVigorTempPatch(attrs,reconcileRangerCompanionPatch(attrs,reconcileWildfirePatch(attrs,damagePatch))),sourceRefs,dynamic);
 }
 if(kind==="heal")return withVitals({pf_attuali:String(Math.min(hp.max,hp.current+n))});
 if(kind==="current")return withVitals({pf_attuali:String(Math.min(hp.max,n))});
 throw Error("Operazione non valida");
}
// Only record a confirmed effect whose outcome is outright death without
// damage (e.g. 2014 Power Word Kill after its actual threshold is met).
// This is not a damage roll and does not prompt survival-at-0 privileges.
export function instantDeathEvent(attrs,refs=[],dynamic){
 if(!deathRulesSupported(attrs,refs))throw Error("Regole 2014 non verificate per questo personaggio.");
 if(deathSaveState(attrs,refs)?.status==="dead")throw Error("Il personaggio è già morto.");
 if(selfWard(attrs))return {patch:consumeSelfWard(attrs),negated:true};
 const rows=attrs.effetti_attivi??[];
 if(!Array.isArray(rows)||rows.some(r=>!r||typeof r.concentration!=="boolean"||typeof r.id!=="string"))throw Error("Effetti salvati non riconosciuti.");
 const hp=gameVitals(attrs);
 if(hp.max===null||hp.current===null||hp.max<1)throw Error("Imposta prima i PF massimi.");
 return {negated:false,patch:markInfusionDeathTransition(attrs,{...classIncapacityPatch(attrs),...forgeDeath(attrs),...endScribesOnDeath(attrs),...homunculusOwnerDeath(attrs),...endPactObjectsOnDeath({...attrs,...classIncapacityPatch(attrs)},refs),pf_attuali:"0",pf_temporanei:"0",tiri_salvezza_morte:{version:1,status:"dead",successes:0,failures:3,lastRound:turnState(attrs).round,cause:"instant"},trasformazione_attiva:null,effetti_attivi:rows.filter(r=>!r.concentration&&!["tf:echo-avatar-blind","tf:echo-avatar-deaf"].includes(r.id)),prove_concentrazione:[]},refs,dynamic)};
}
const recoverType=value=>["breve","lungo","manuale"].includes(value)?value:"manuale";
export function gameSlots(attrs={}){
 return (Array.isArray(attrs.slot_incantesimi)?attrs.slot_incantesimi:[]).map((slot,index)=>({slot,index})).filter(({slot})=>slot&&typeof slot==="object"&&gameNumber(slot.totale,99)>0).map(({slot,index})=>{
  const total=gameNumber(slot.totale,99);
  return {index,level:slot.livello||index+1,total,used:Math.min(total,gameNumber(slot.usati,99)??0),recovery:slot.recupero===undefined||slot.recupero===""?"lungo":recoverType(slot.recupero)};
 });
}
// Aggregate only the display. Each slot row stays separate for its own
// recovery and the expiration of slots created by Flexible Casting.
export function gameSlotSummary(attrs={}){
 const byLevel=new Map();
 for(const r of gameSlots(attrs)){
  const key=String(r.level),row=byLevel.get(key)??{level:r.level,total:0,available:0,createdTotal:0,createdAvailable:0};
  row.total+=r.total;row.available+=r.total-r.used;
  if(attrs.slot_incantesimi[r.index]?.origine==="tf:pact"){row.pactTotal=(row.pactTotal||0)+r.total;row.pactAvailable=(row.pactAvailable||0)+r.total-r.used;}
  if(attrs.slot_incantesimi[r.index]?.origine==="tf:sorcery"){
   row.createdTotal+=r.total;row.createdAvailable+=r.total-r.used;
  }
  byLevel.set(key,row);
 }
 return [...byLevel.values()].sort((a,b)=>Number(a.level)-Number(b.level));
}
export function changeSlot(attrs,index,change){
 const row=gameSlots(attrs).find(s=>s.index===index);
 if(!row)return {};
 return {slot_incantesimi:attrs.slot_incantesimi.map((s,i)=>i!==index?s:{...s,...(typeof change==="number"?{usati:Math.min(row.total,Math.max(0,row.used+change))}:{recupero:recoverType(change)})})};
}
export function gameResources(attrs={}){
 return (Array.isArray(attrs.risorse_gioco)?attrs.risorse_gioco:[]).map((r,index)=>({r,index})).filter(({r})=>r&&typeof r==="object"&&String(r.nome||"").trim()&&gameNumber(r.totale,100)>0).map(({r,index})=>({index,id:String(r.id||index),name:String(r.nome),total:gameNumber(r.totale,100),used:Math.min(gameNumber(r.totale,100),gameNumber(r.usati,100)??0),recovery:recoverType(r.recupero)}));
}
export function addGameResource(attrs,{id,name,total,recovery}){
 const n=gameNumber(total,99),title=String(name||"").trim().slice(0,80);
 if(!title||!n)throw Error("Inserisci nome e numero di utilizzi (1–99)");
 const list=Array.isArray(attrs.risorse_gioco)?attrs.risorse_gioco:[];
 if(list.length>=50)throw Error("Massimo 50 risorse per personaggio");
 return {risorse_gioco:[...list,{id,nome:title,totale:n,usati:0,recupero:recoverType(recovery)}]};
}
export function changeResource(attrs,index,delta){
 const row=gameResources(attrs).find(r=>r.index===index);
 if(!row)return {};
 return {risorse_gioco:attrs.risorse_gioco.map((r,i)=>i===index?{...r,usati:Math.max(0,Math.min(row.total,row.used+delta))}:r)};
}
export function removeGameResource(attrs,index){
 return {risorse_gioco:(Array.isArray(attrs.risorse_gioco)?attrs.risorse_gioco:[]).filter((_,i)=>i!==index)};
}
export function restGame(attrs,rest,sourceRefs=[],options={}){
 if(wildBarbSpiritPending(attrs))throw Error("Risolvi lo spirito esplosivo prima di completare il riposo.");
 if(monkSurfacePending(attrs))throw Error("Movimento senza Armatura: risolvi il punto di arrivo prima del riposo.");
 if(dragonFallPending(attrs))throw Error("Risolvi la posizione delle Ali Spiegate prima del riposo.");
 if(totemFlightPending(attrs))throw Error("Risolvi la posizione del volo totemico prima del riposo.");
 if(!["breve","lungo"].includes(rest))throw Error("Riposo non valido");
 const shortSanctuary=options.genieSanctuary===true;if(shortSanctuary&&(rest!=="breve"||!genieSanctuaryEligible(attrs,sourceRefs)))throw Error("Santuario del Genio non disponibile.");
 const sanctuary=rest==="breve"&&genieSanctuaryEligible(attrs,sourceRefs);
 const restRounds=rest==="lungo"?4800:shortSanctuary?100:600;
 // 2014 Monk: recovering Ki also requires 30 minutes meditating. Ordinary
 // rests include that practice by default; a deliberately interrupted or
 // shortened rest cannot invent the required meditation time.
 if(options.monkMeditation!==undefined&&typeof options.monkMeditation!=="boolean")throw Error("Meditazione del Monaco non riconosciuta.");
 const ki2014=gameClassContexts(attrs,sourceRefs).some(c=>c.id==="monk"&&c.edition==="2014"&&c.level>=2)?classFeatures(attrs,sourceRefs).find(f=>f.id==="ki"):null;
 const kiRecovers=restRounds>=300&&options.monkMeditation!==false;
 if(deathSaveState(attrs,sourceRefs))throw Error("A 0 PF occorre prima stabilizzare e recuperare almeno 1 PF.");
 const restores=type=>type==="breve"||(rest==="lungo"&&type==="lungo");
 const normalized=normalizeClassResources(attrs,sourceRefs);
 attrs={...attrs,...normalized};
 const patch={...normalized,...resetTurnAfterRest(attrs),...(attrs.lentezza_lancio_gioco?{lentezza_lancio_gioco:null}:{}),...endFadeAway(attrs),...endBountifulLuck(attrs),...endFlegesto(attrs),...wizardFormulaRestPatch(attrs,rest,options.catalog,options.wizardFormula,sourceRefs),...dedicatedWeaponRest(attrs,rest,options.catalog,options.monkDedicated,sourceRefs)};
 const hp=baseVitals(attrs);
 if(rest==="lungo"){
  Object.assign(patch,recoverHitDice(attrs,sourceRefs,options.hitDiceRecovery));
  if(hp.max!==null&&hp.max>0)patch.pf_attuali=String(hp.max);
  patch.pf_temporanei="0";Object.assign(patch,clearVigorTemp(attrs));
 }
 const slots=gameSlots(attrs);
 if(slots.length)patch.slot_incantesimi=attrs.slot_incantesimi.map((s,i)=>slots.some(row=>row.index===i&&restores(row.recovery))?{...s,usati:0}:s);
 const resources=gameResources(attrs);
 if(resources.length)patch.risorse_gioco=attrs.risorse_gioco.map((r,i)=>resources.some(row=>row.index===i&&restores(row.recovery)&&(!ki2014||kiRecovers||!matchesFeature(ki2014,r))&&(!interventionResource(row)||!interventionCleric(attrs,sourceRefs)||attrs.intervento_divino_gioco!=null))?{...r,usati:0}:r);
 // Either rest outlasts the ten-minute transformation. Only independently
 // verified Death Ward durations advance with the minimum 2014 rest time.
 if(validTransformation(attrs.trasformazione_attiva))patch.trasformazione_attiva=null;
 Object.assign(patch,ageGoodberries(attrs,restRounds),elapsePactBlade(attrs,restRounds,sourceRefs),poisonerElapsed(attrs,restRounds),cartomancerElapsed(attrs,restRounds,rest),planarElapsed(attrs,restRounds,rest),restSolamnia(attrs),runeCarverRest(attrs,rest),giantSuccessorElapsed(attrs,restRounds,true),expireGiantStrike(attrs,restRounds,true),elapseDragonbornFear(attrs,restRounds),elapseTurnUndead(attrs,restRounds),elapseCrown(attrs,restRounds,rest),elapseOathbreaker(attrs,restRounds,rest),restArcana(attrs),restLongDeath(attrs),restPurple(attrs),restChronurgy(attrs,rest,options.foodAndWater===true||monkTimelessBody({...attrs,mutarforma_gioco:null},sourceRefs)),restGravity(attrs,rest),restEcho(attrs,rest),restScribes(attrs,rest,options.catalog,options.scribeScroll,sourceRefs),restInvocationFeatures(attrs,rest),restVoiceChain(attrs),restInvocations(attrs,rest),restSpirits(attrs,rest),restLunar(attrs,rest),endDragonMonk(attrs),endElementalFangs(attrs),endAstral(attrs),wildSorceryRest(attrs,rest,restRounds),classRestPatch({...attrs,...patch},rest,sourceRefs),clericReactionsRest(attrs,rest),forgeRest(attrs,rest),elapseTwilight(attrs,restRounds,rest),elapsePeace(attrs,restRounds,rest),elapseOrder(attrs,restRounds,rest),elapseTrickeryCleric(attrs,restRounds),elapseKnowledge(attrs,restRounds,rest),elapseGrave(attrs,restRounds,rest),elapseNatureLight(attrs,restRounds),elapseEldritch(attrs,restRounds),elapseArcher(attrs,restRounds,rest),elapseRunes(attrs,restRounds,rest),elapsePsiWarrior(attrs,restRounds,rest),elapseCavalier(attrs,restRounds,rest),restSamuraiDeath(attrs,rest),elapseAlchemist(attrs,restRounds,rest),elapseCannons(attrs,restRounds,rest),elapseSmith(attrs,restRounds,rest),elapseArmorer(attrs,restRounds,rest),restStoredSpell(attrs,rest),elapseGenie(attrs,restRounds,rest,sanctuary),elapseFathomless(attrs,restRounds,rest),elapseUndead(attrs,restRounds,rest),elapseUndying(attrs,restRounds,rest),elapseDragon(attrs,restRounds),elapseStormSorcery(attrs,restRounds,rest),elapseShadowSorcery(attrs,restRounds),elapseTashaSorcery(attrs,restRounds,rest),elapseSpores(attrs,restRounds,rest),elapseTashaRanger(attrs,restRounds,rest),elapseRangerCompanion(attrs,restRounds,rest),elapseWildfire(attrs,restRounds,rest),elapseWildCompanion(attrs,restRounds));
 const projection=(patch.effetti_attivi??attrs.effetti_attivi)?.find?.(r=>r.id==="tf:spirit-projection");
 if(projection&&projection.remaining_rounds<=restRounds){patch.effetti_attivi=(patch.effetti_attivi??attrs.effetti_attivi).filter(r=>r!==projection);patch.prove_concentrazione=[];}
 else if(projection)patch.effetti_attivi=(patch.effetti_attivi??attrs.effetti_attivi).map(r=>r===projection?{...r,remaining_rounds:r.remaining_rounds-restRounds}:r);
 const wardRows=patch.effetti_attivi??attrs.effetti_attivi;
 if(Array.isArray(wardRows)&&wardRows.some(r=>r.death_ward)){patch.effetti_attivi=elapseWards(wardRows,restRounds);}
 const alchemyRows=restAlchemyEffects(patch.effetti_attivi??attrs.effetti_attivi);if(alchemyRows){patch.effetti_attivi=alchemyRows;if(!alchemyRows.some(r=>r.concentration))patch.prove_concentrazione=[];}
 const memoryRows=restMemoryEffects(patch.effetti_attivi??attrs.effetti_attivi,restRounds);if(memoryRows){patch.effetti_attivi=memoryRows;if(!(memoryRows.some(r=>r.concentration)))patch.prove_concentrazione=[];}
 Object.assign(patch,elapseSoulknife(attrs,restRounds),elapsePhantom(attrs,restRounds,rest,sourceRefs),elapseTrickster(attrs,restRounds),resetThiefReflex(attrs),elapseInquisitive(attrs,restRounds),elapseRedemption(attrs,restRounds,rest),elapseConquest(attrs,restRounds),elapseOath(attrs,restRounds),chefRest(attrs,rest),elapseBerserker(attrs,restRounds),elapseBeast(attrs,restRounds,true),elapseWildBarb(attrs,restRounds,rest),elapseStorm(attrs,restRounds),elapseAncestral(attrs,restRounds),elapseArchfey(attrs,restRounds),elapseCreation(attrs,restRounds),elapseGlamour(attrs,restRounds,true),elapseEloquence(attrs,restRounds,true),elapseKensei(attrs,restRounds,true),restOpenHand(attrs,rest,sourceRefs),elapseWhispers(attrs,restRounds,rest==="lungo"),elapseBardInspiration(attrs,restRounds),restHunter(attrs),restScout(attrs),clearSlayerPrey(attrs),clearOwnLeadership(attrs),restHealer(attrs),restHexblade(attrs,rest),specterRest(attrs,rest),restFiend(attrs,rest),restOldOne(attrs),restCelestial(attrs,sourceRefs),restDreams(attrs,rest,options,sourceRefs),elapseLand(attrs,restRounds),endTotem(attrs),resetArcaneWard(attrs,rest),restDivineIntervention(attrs,rest),resetThirdEye(attrs),resetPortent(attrs,rest),resetOverchannel(attrs,rest),resetGrimHarvest(attrs),elapseThralls(attrs,restRounds),restEnchantment(attrs,rest),elapseConjuration(attrs,restRounds,rest),elapseDurableSummons(attrs,restRounds,rest),elapseIllusion(attrs,restRounds,rest),restTransmuter(attrs,rest),restShapechanger({...attrs,...patch},rest));
 Object.assign(patch,restRangerOptions({...attrs,...patch}));
 Object.assign(patch,restAwakenedWizardBook({...attrs,...patch},rest,restRounds,{...options,sourceRefs}));
 Object.assign(patch,restEmptyBody({...attrs,...patch}));
 Object.assign(patch,restDeftExplorer({...attrs,...patch},rest,sourceRefs));
 if(rest==="lungo"&&(options.foodAndWater===true||monkTimelessBody({...attrs,...patch},sourceRefs))&&gameNumber(patch.indebolimento??attrs.indebolimento??attrs.livello_indebolimento,6)>0&&gameNumber(patch.indebolimento??attrs.indebolimento??attrs.livello_indebolimento,6)<6)patch.indebolimento=String(gameNumber(patch.indebolimento??attrs.indebolimento??attrs.livello_indebolimento,6)-1);
 if(rest==="lungo"&&exhaustionHPBaseKnown(attrs)&&rawExhaustionLevel2014(attrs,sourceRefs)>=4&&rawExhaustionLevel2014({...attrs,...patch},sourceRefs)<4){const max=exhaustionEffectiveHPMax({...attrs,...patch});if(max!==null&&max>0)patch.pf_attuali=String(max);}
 if(Array.isArray(patch.effetti_attivi??attrs.effetti_attivi)&&(patch.effetti_attivi??attrs.effetti_attivi).some(r=>r.gravityFeature)){patch.effetti_attivi=(patch.effetti_attivi??attrs.effetti_attivi).filter(r=>!r.gravityFeature);patch.prove_concentrazione=[];}
 Object.assign(patch,resetSongOfRest(attrs));
 Object.assign(patch,elapseDeadSpeech(attrs,restRounds));
 const speechRows=restSpeechEffects(patch.effetti_attivi??attrs.effetti_attivi,restRounds);if(speechRows)patch.effetti_attivi=speechRows;
 const invocationRows=elapsePersonalInvocationEffects(patch.effetti_attivi??attrs.effetti_attivi,restRounds);if(invocationRows)patch.effetti_attivi=invocationRows;
 Object.assign(patch,restConcentrationPatch(attrs,patch,restRounds));
 const shortEffects=patch.effetti_attivi??attrs.effetti_attivi;if(Array.isArray(shortEffects)&&shortEffects.some(r=>validAbsorbElementsEffect(r)||validShieldSpellEffect(r)||validPersistentMeleeEffect(r)||validIllusionDefenseEffect(r)))patch.effetti_attivi=shortEffects.filter(r=>!validAbsorbElementsEffect(r)&&!validShieldSpellEffect(r)&&!validPersistentMeleeEffect(r)&&!validIllusionDefenseEffect(r));
 Object.assign(patch,elapseInfusionDeath({...attrs,...patch},restRounds));
 return reconcileVigorTempPatch(attrs,{...patch,...syncEchoAvatar({...attrs,...patch}),...levitationLandingPatch(attrs,patch)});
}


