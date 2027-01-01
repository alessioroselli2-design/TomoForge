import {resolveAbsorbSequence} from "./absorbElementsRules";
import {selfSlowed} from "./slowSpellRules";
import {banePenalty} from "./baneSpellRules";
import {selfShrouded,endSelfShroud} from "./shroudSpellRules";
import {heldMonster,heldMonsterCritical} from "./holdMonsterRules";
import {feralSenses,unseenTargetDisadvantage} from "./rangerBaseRules";
import {devilSightSees,ghostDarkvisionSees,borrowedSightSees,sensoryAttackUnavailable} from "./warlockSenses";
import {cosmicOmenAttackPending,recordCosmicOmenAttack} from "./starryForm";
import {giantCloudInvisible,endGiantCloud} from "./giantFeatRules";
import {fadeAwayInvisible,endFadeAway} from "./fadeAwayRules";
import {exhaustionAttackDisadvantage} from "./exhaustionRules";
import {monkStunAdvantage} from "./monkStunRules";
import {favoredFoeHit,natureVeilActive} from "./optionalRanger";
import {auraHateBonus} from "./crownOathbreaker";
import {steadyAimPending,consumeSteadyAim} from "./steadyAim";
import {spendPortent} from "./portent";
import {assassin,assassinAttackFacts,assassinateOutcome,deathStrikeEvent} from "./assassinRules";
import {resolveDivineFury} from "./zealotMechanics";
import {avoidMeleeRetaliation} from "./swashbuckler";
import {sentinelStops} from "./combatFeats";
import {activeWildForm,moonContext,validPrimalStrike,validWildTraits,wildLimits,wildOptions} from "./wildShapeRules";
import {gameClassContexts,classIncapacitated,classState,sustainRage,halfOrc2014,classFeatures,featurePool,adjustClassPool} from "./classFeatures";
import {luckyDie} from "./luckyRules";
import {attackLedger,ordinaryAttackCapacity} from "./combatActions";
import {criticalThreshold} from "./advancedClassRules";
import {actionBlock,consumeTurnAction,turnState} from "./turnActions";
const types=["contundente","perforante","tagliente","fuoco","freddo","acido","fulmine","tuono","veleno","necrotico","radioso","psichico","forza"];
const integer=(v,min,max)=>/^-?\d+$/.test(String(v??"").trim())&&Number.isInteger(Number(v))&&Number(v)>=min&&Number(v)<=max;
const riderOk=r=>r===undefined||r&&["prone","poison"].includes(r.kind)&&["for","des","cos"].includes(r.ability)&&Number.isInteger(r.dc)&&r.dc>=1&&r.dc<=30&&(r.kind==="prone"||r.ability==="cos"&&Number.isInteger(r.count)&&integer(r.count,1,20)&&[4,6,8,10,12,20].includes(r.sides)&&Number.isInteger(r.fixed)&&integer(r.fixed,-10,20));
const profileOk=p=>p&&typeof p.id==="string"&&p.id.length>0&&p.id.length<=20&&typeof p.name==="string"&&p.name.trim()&&p.name.length<=100&&["melee","ranged"].includes(p.mode)&&Number.isInteger(p.attackBonus)&&integer(p.attackBonus,-10,25)&&typeof p.range==="number"&&p.range>0&&p.range<=300&&(p.longRange===null||typeof p.longRange==="number"&&p.longRange>=p.range&&p.longRange<=600)&&Number.isInteger(p.count)&&integer(p.count,1,20)&&[4,6,8,10,12,20].includes(p.sides)&&Number.isInteger(p.fixed)&&integer(p.fixed,-10,20)&&types.includes(p.damageType)&&["weapon","strengthBased","manualRider"].every(k=>typeof p[k]==="boolean")&&(!p.strengthBased||p.weapon&&p.mode==="melee")&&riderOk(p.rider);
const profilesOk=p=>p&&Array.isArray(p.attacks)&&p.attacks.length<=30&&p.attacks.every(profileOk)&&new Set(p.attacks.map(r=>r.id)).size===p.attacks.length&&(p.multiattack===null||Array.isArray(p.multiattack)&&p.multiattack.length>=2&&p.multiattack.length<=3&&p.multiattack.every(id=>p.attacks.some(r=>r.id===id)));
export function wildAttackPlan(a,refs=[],wildCatalog=null,classCatalog=null){
 const wild=activeWildForm(a),contexts=gameClassContexts(a,refs),ctx=contexts.find(c=>c.id==="druid"&&c.edition==="2014");
 if(!wild||!ctx)return null;
 let profiles=wild.form.attackProfiles,primal=wild.moonPrimal,traits=wild.form.combatTraits;
 // Old saved forms can be revalidated without modifying HP or consuming a
 // transformation, only if the underlying reviewed action list is unchanged.
 if(wildCatalog&&(!profilesOk(profiles)||!validWildTraits(traits)||moonContext(ctx)&&ctx.level>=6&&!validPrimalStrike(primal))){
  try{
   const fresh=wildOptions(ctx,wildCatalog).find(r=>r.id===wild.form.id&&r.name===wild.form.name&&JSON.stringify(r.actions??[])===JSON.stringify(wild.form.actions??[]));
   if(fresh&&profilesOk(fresh.attackProfiles))profiles=fresh.attackProfiles;
   if(fresh&&validWildTraits(fresh.combatTraits)&&JSON.stringify(fresh.traits??[])===JSON.stringify(wild.form.traits??[]))traits=fresh.combatTraits;
   if(fresh)primal=wildLimits(ctx,wildCatalog).primalStrike??primal;
  }catch{}
 }
 if(!profilesOk(profiles))return null;
 const capacity=Math.max(1,ordinaryAttackCapacity(a,contexts[0],classCatalog));
 return {form:wild.name,profiles:profiles.attacks,multiattack:profiles.multiattack,capacity,traits:validWildTraits(traits)?traits:{packTactics:false,acuteSenses:[]},primal:Boolean(moonContext(ctx)&&ctx.level>=6&&validPrimalStrike(primal))};
}
const distanceValue=v=>{if(!/^\d+(?:[.,]\d+)?$/.test(String(v??"").trim()))return null;const n=Number(String(v).replace(",","."));return Number.isFinite(n)&&n>=0&&n<=600?n:null;};
export function wildAttackRollMode(a,profile,input={},refs=[],traits={packTactics:false}){
 const external=input.rollMode??"normal";
 if(!["normal","advantage","disadvantage"].includes(external))throw Error("Circostanze del tiro non riconosciute.");
 const barbarian=gameClassContexts(a,refs).find(c=>c.id==="barbarian"&&c.edition==="2014");
 const reckless=Boolean(barbarian?.level>=2&&profile?.strengthBased&&input.channel!=="reaction"&&classState(a).marks.reckless===turnState(a).round);
 const distance=distanceValue(input.distance),pack=Boolean(traits.packTactics&&input.packAlly===true&&input.targetCreature===true);
 const long=Boolean(profile?.mode==="ranged"&&distance!==null&&distance>profile.range&&profile.longRange!==null&&distance<=profile.longRange),adjacent=Boolean(profile?.mode==="ranged"&&input.adjacentThreat===true);
 const assassinAdvantage=Boolean(assassin(a,refs)&&input.targetCreature===true&&["before","surprised"].includes(input.assassinStatus));
 const unseen=input.unseenTarget===true,feralUnseen=unseen&&input.targetCreature===true&&feralSenses(a,refs),sight={...input,darknessDistance:input.distance},specialSight=devilSightSees(a,sight,refs)?"devil":ghostDarkvisionSees(a,sight,refs)?"ghost":borrowedSightSees(a,sight,refs)?"borrowed":null;
 const steady=steadyAimPending(a,input.channel==="reaction",refs),veil=(selfShrouded(a)||natureVeilActive(a,refs)||fadeAwayInvisible(a,refs)||giantCloudInvisible(a,refs))&&input.seesInvisible!==true,advantage=Boolean(input.targetCreature===true&&(monkStunAdvantage(a,input.targetName)||input.targetName&&heldMonster(a,input.targetName)))||steady||external==="advantage"||reckless||pack||assassinAdvantage||veil,disadvantage=exhaustionAttackDisadvantage(a,refs)||external==="disadvantage"||long||adjacent||unseenTargetDisadvantage(a,sight,refs);
 return {mode:advantage&&disadvantage?"normal":advantage?"advantage":disadvantage?"disadvantage":"normal",reckless,pack,long,adjacent,assassinAdvantage,steady,veil,unseen,feralUnseen,specialSight};
}
export function wildAttackRoll(a,profile,input={},refs=[],primal=false,traits={packTactics:false}){
 if(!profileOk(profile))throw Error("Attacco della forma non verificato.");
 const targetName=String(input.targetName??"").trim();
 if(!targetName||targetName.length>100||typeof input.targetCreature!=="boolean"||typeof input.hostileTarget!=="boolean"||!input.targetCreature&&input.hostileTarget||!["other","fiend","undead"].includes(input.targetType??"other")||!input.targetCreature&&input.targetType&&input.targetType!=="other")throw Error("Registra il bersaglio reale dell’attacco.");
 const assassination=input.assassinStatus?assassinAttackFacts(a,{target:targetName,status:input.assassinStatus},refs):null;
 if(assassination&&!input.targetCreature)throw Error("Assassinare richiede una creatura.");
 const distance=distanceValue(input.distance);
 if(distance===null||distance>(profile.mode==="ranged"?profile.longRange??profile.range:profile.range))throw Error("Bersaglio oltre la portata o gittata verificata.");
 if(input.packAlly===true&&(!traits.packTactics||input.targetCreature!==true))throw Error("Tattiche del branco richiede una creatura bersaglio e la capacità della forma.");
 if(input.unseenTarget!==undefined&&typeof input.unseenTarget!=="boolean")throw Error("Visibilità del bersaglio non riconosciuta.");
 const {mode:rollMode,reckless,pack,long,adjacent,unseen,feralUnseen,specialSight}=wildAttackRollMode(a,profile,input,refs,traits);
 if(input.channel==="reaction"&&!specialSight&&(input.unseenTarget===true||sensoryAttackUnavailable(a,input,refs)))throw Error("Un attacco di opportunità richiede una creatura che puoi vedere; Sensi Ferini non concede vista.");
 if(input.portent&&(String(input.roll??"").trim()||String(input.second??"").trim()||Boolean(input.portent.outside)!==(input.channel==="reaction")))throw Error("Scegli Portento prima di tirare e indica il turno effettivo.");
 const replacement=input.portent?spendPortent(a,{...input.portent,self:true,kind:"attack"},refs):null;
 if(!["normal","advantage","disadvantage"].includes(rollMode)||!replacement&&(!integer(input.roll,1,20)||rollMode!=="normal"&&!integer(input.second,1,20)))throw Error("Registra i risultati dei d20 effettivi.");
 const first=Number(input.roll),second=rollMode==="normal"?null:Number(input.second);let natural=replacement?replacement.value:rollMode==="advantage"?Math.max(first,second):rollMode==="disadvantage"?Math.min(first,second):first,lucky=null;
 if(input.lucky){const f=classFeatures(a,refs).find(r=>r.id==="lucky");if(!f||featurePool(a,f).available<1||replacement||typeof input.lucky!=="object")throw Error("Fortunato: punto disponibile e tiro reale, senza Portento.");const opposingLuck=input.lucky.opposingLuck===true,extra=opposingLuck?null:Number(input.lucky.extra),choice=opposingLuck?"original":input.lucky.choice??"extra";if(opposingLuck&&String(input.lucky.extra??"").trim()!=="")throw Error("I punti fortuna si annullano: non si tirano dadi aggiuntivi.");natural=luckyDie({first,second,extra,mode:rollMode,choice,opposingLuck});lucky={first,second,extra,mode:rollMode,choice,...(opposingLuck?{opposingLuck:true}:{})};}
 const omen=(input.omenIndex??0)===0?cosmicOmenAttackPending(a,refs):null,total=natural+profile.attackBonus+(omen?.modifier??0)+banePenalty(a,"attack",input.baneDie),crit=profile.weapon?criticalThreshold(a,refs,profile.mode):20;
 const hasAC=String(input.ac??"").trim()!=="";
 if(hasAC&&!integer(input.ac,1,99))throw Error("CA effettiva non valida.");
 if(omen&&(!hasAC||input.portent))throw Error("Presagio Cosmico: indica la CA effettiva; per un tiro sostituito da Portento registra il risultato al tavolo.");
 const actual=natural===1?"miss":natural>=crit?"critical":hasAC?total>=Number(input.ac)?"hit":"miss":input.outcome;
 const outcome=input.targetCreature===true?heldMonsterCritical(a,targetName,distance,assassinateOutcome(assassination,actual)):assassinateOutcome(assassination,actual);
 if(!["miss","hit","critical"].includes(actual)||actual==="critical"&&natural<crit&&!assassination?.surprised&&!(input.targetCreature&&heldMonster(a,targetName)&&distance<=1.5)||input.outcome&&input.outcome!==actual&&input.outcome!==outcome)throw Error("Registra l’esito reale del tiro per colpire.");
 const barbarian=gameClassContexts(a,refs).find(c=>c.id==="barbarian"&&c.edition==="2014"),rage=Boolean(barbarian&&classState(a).active.rage);
 const rageBonus=rage&&profile.strengthBased?(barbarian.level>=16?4:barbarian.level>=9?3:2):0;
 const brutal=outcome==="critical"&&profile.weapon&&profile.mode==="melee"&&barbarian?.level>=9?(barbarian.level>=17?3:barbarian.level>=13?2:1):0;
 const savage=outcome==="critical"&&profile.weapon&&profile.mode==="melee"&&halfOrc2014(a,refs)?1:0;
 const diceCount=outcome==="miss"?0:profile.count*(outcome==="critical"?2:1)+brutal+savage;
 const rolls=input.damageRolls??[];
 if(!Array.isArray(rolls)||rolls.length&&rolls.length!==diceCount||rolls.some(v=>!integer(v,1,profile.sides)))throw Error("Registra i dadi di danno corrispondenti all’esito effettivo.");
 const improved=outcome!=="miss"&&profile.weapon&&profile.mode==="melee"&&input.targetCreature===true&&gameClassContexts(a,refs).some(c=>c.id==="paladin"&&c.edition==="2014"&&c.level>=11)?outcome==="critical"?2:1:0;
 const radiant=input.radiantRolls??[];
 if(!Array.isArray(radiant)||radiant.length&&radiant.length!==improved||radiant.some(v=>!integer(v,1,8)))throw Error("Registra i d8 effettivi della Punizione Divina Migliorata.");
 const fixed=profile.fixed+rageBonus+(profile.weapon&&profile.mode==="melee"?auraHateBonus(a,refs):0),damage=rolls.length?Math.max(0,rolls.reduce((n,v)=>n+Number(v),0)+fixed):null;
 const riderPlan=outcome!=="miss"&&input.targetCreature===true?profile.rider??null:null;
 let rider=null;
 if(riderPlan&&input.riderSave){
  if(!["failure","success","immune"].includes(input.riderSave))throw Error("Esito del tiro salvezza aggiuntivo non valido.");
  rider={...riderPlan,save:input.riderSave};
  if(rider.kind==="prone")rider.prone=rider.save==="failure";
  else{
   const rolls=input.riderRolls??[];
   if(!Array.isArray(rolls)||rolls.length&&rolls.length!==rider.count||rolls.some(v=>!integer(v,1,rider.sides))||rider.save==="immune"&&rolls.length)throw Error("Registra i dadi di veleno effettivi, separati dal critico.");
   if(rider.save==="immune")rider.total=0;
   else if(rolls.length){const total=Math.max(0,rolls.reduce((n,v)=>n+Number(v),0)+rider.fixed);rider.total=rider.save==="success"?Math.floor(total/2):total;}
  }
 }
 return {profile,replacement,assassination,...(lucky?{lucky}:{}),...(omen?{omenModifier:omen.modifier,omenAC:Number(input.ac)}:{}),targetName,targetCreature:input.targetCreature,hostileTarget:input.hostileTarget,targetType:input.targetType??"other",natural,total,outcome,roll:rollMode,distance,pack,long,adjacent,unseen,feralUnseen,specialSight,riderPlan,rider,diceCount,fixed,damage,rageBonus,brutal,savage,magicalAttack:primal&&profile.weapon,reckless,improved,improvedDamage:radiant.length?radiant.reduce((n,v)=>n+Number(v),0):null};
}
export function recordWildAttackAction(a,{kind,results,wildCatalog,classCatalog}={},refs=[]){
 const plan=wildAttackPlan(a,refs,wildCatalog,classCatalog);
 if(!plan||!plan.profiles.length||classIncapacitated(a))throw Error("Attacchi della forma non disponibili.");
 if(selfSlowed(a)&&results?.length>1)throw Error("Lentezza: un solo attacco per turno.");
 if(!["attack","multiattack","opportunity"].includes(kind)||!Array.isArray(results)||!results.length)throw Error("Azione della forma non valida.");
 if(kind==="attack"&&results.length>plan.capacity||kind==="opportunity"&&results.length!==1||kind==="multiattack"&&(!plan.multiattack||results.length!==plan.multiattack.length||results.some((r,i)=>r.profileId!==plan.multiattack[i])))throw Error("Numero o sequenza degli attacchi non consentiti.");
 const reaction=kind==="opportunity",channel=reaction?"reaction":"action",before=turnState(a),patch=consumeTurnAction(a,channel),group=(before.attackActions??(before.attackAction?1:0))+(kind==="attack"?1:0);
 let portentPatch={};
 const resolved=results.map((input,index)=>{
  const profile=plan.profiles.find(r=>r.id===input.profileId);
  if(!profile||reaction&&(profile.mode!=="melee"||input.reactionTrigger!=="leave"||input.targetCreature!==true||input.hostileTarget!==true))throw Error("Attacco di opportunità: un singolo attacco in mischia quando il bersaglio provoca.");
  const attackAttrs={...a,...(index?{...consumeSteadyAim(a,portentPatch,reaction,refs),...endFadeAway(a),...endGiantCloud(a),...endSelfShroud(a)}:portentPatch)};
  const r=wildAttackRoll(attackAttrs,profile,{...input,channel,omenIndex:index},refs,plan.primal,plan.traits);if(r.replacement)Object.assign(portentPatch,r.replacement.patch);
  if(r.riderPlan&&(!r.rider||r.rider.kind==="poison"&&r.rider.total===undefined))throw Error("Registra il tiro salvezza aggiuntivo e gli eventuali dadi di veleno effettivi.");
  return {...r,deathStrike:deathStrikeEvent(a,r.assassination,r.outcome,input.deathStrike,refs)};
 });
 const luckyCount=resolved.filter(r=>r.lucky).length,luckyFeature=classFeatures(a,refs).find(r=>r.id==="lucky");if(luckyCount&&(!luckyFeature||featurePool(a,luckyFeature).available<luckyCount))throw Error("Punti fortuna insufficienti per tutti gli attacchi della forma.");
 if(attackLedger(a).length+resolved.length>12)throw Error("Troppi attacchi del turno.");
 const entries=attackLedger(a),rows=[];let furyPatch={},foePatch={};
 for(const [i,r] of resolved.entries()){
 const fury=r.profile.weapon?resolveDivineFury({...a,...furyPatch},{...results[i],outcome:r.outcome,channel,reactionOutside:reaction,targetCreature:r.targetCreature},[...entries,...rows],refs):null;
 if(fury)Object.assign(furyPatch,fury.patch);
 const foe=favoredFoeHit({...a,...patch,...furyPatch,...foePatch},{input:{...results[i].favoredFoe,target:r.targetName},outcome:r.outcome,creature:r.targetCreature,outside:reaction,refs});if(foe)Object.assign(foePatch,foe.patch);
 rows.push({...(r.lucky?{luckyUsed:true,formLucky:r.lucky,...(r.lucky.opposingLuck?{luckyOpposing:true}:{})}:{}),...(foe?{favoredFoe:foe.event}:{}),...(r.replacement?{portent:r.replacement.value}:{}),...(r.assassination?{assassinAttack:r.assassination}:{}),...(r.deathStrike?{deathStrike:r.deathStrike}:{}),...(r.omenModifier?{omenModifier:r.omenModifier,omenAC:r.omenAC,omenTarget:r.targetName}:{}),formAttack:true,formName:plan.form,formTarget:r.targetName,...(r.unseen?{formUnseen:true,feralUnseen:r.feralUnseen,...(r.specialSight?{formSight:r.specialSight}:{})}:{}),weapon:r.profile.name,mode:r.profile.mode,weaponReach:r.profile.range,roll:r.roll,outcome:r.outcome,target:r.targetType,targetCreature:r.targetCreature,hostileTarget:r.hostileTarget,nearbyEnemy:false,finesse:false,rangedWeapon:false,meleeWeapon:r.profile.weapon&&r.profile.mode==="melee",monkWeapon:false,smite:false,channel:kind==="multiattack"?"multiattack":channel,...(kind==="attack"?{attackActionIndex:group}:{}),...(reaction?{reactionOutside:true,reactionTrigger:"leave"}:{}),naturalRoll:r.natural,attackTotal:r.total,attackTotalModifier:r.profile.attackBonus+(r.omenModifier??0),weaponDamageType:r.profile.damageType,magicalAttack:r.magicalAttack,damageFormula:r.outcome==="miss"?undefined:r.diceCount+"d"+r.profile.sides+(r.fixed? (r.fixed>0?"+":"")+r.fixed:""),...(r.damage!==null?{resolvedWeaponDamage:r.damage}:{}),...(r.rageBonus?{rageBonus:r.rageBonus}:{}),formManualRider:r.profile.manualRider,formDistance:r.distance,...(r.rider?{formRider:r.rider}:{}),
 ...(fury?{divineFury:fury.row}:{}),...(r.improved?{formImprovedSmite:{dice:r.improved,...(r.improvedDamage!==null?{total:r.improvedDamage}:{})}}:{}),
 ...(r.targetCreature&&r.profile.mode==="melee"&&!reaction&&avoidMeleeRetaliation(a,refs)?{mobileTarget:r.targetName}:{}),
 ...(reaction&&sentinelStops(a,"leave",r.outcome)?{targetSpeedZero:true}:{}),
 ...((r.reckless||r.pack||r.long||r.adjacent||r.unseen)?{styleNotes:[...(r.reckless?["Attacco Irruento"]:[]),...(r.pack?["Tattiche del branco"]:[]),...(r.long?["Distanza lunga"]:[]),...(r.adjacent?["Minaccia ravvicinata"]:[]),...(r.unseen?[r.specialSight==="devil"?"Vista del Diavolo":r.specialSight==="ghost"?"Sguardo Fantasma":r.specialSight==="borrowed"?"Sensi condivisi":r.feralUnseen?"Sensi Ferini":"Bersaglio non visibile"]:[])]}:{})});
 }
 Object.assign(patch,furyPatch,portentPatch,foePatch,endFadeAway(a),endGiantCloud(a),endSelfShroud({...a,...patch}));
 if(luckyCount)Object.assign(patch,adjustClassPool({...a,...patch},luckyFeature,luckyCount));
 if(resolved[0]?.omenModifier)Object.assign(patch,recordCosmicOmenAttack(a,resolved[0].total,refs));
 const absorb=resolveAbsorbSequence(a,resolved.map(r=>({mode:r.profile.mode,outcome:r.outcome,outside:reaction})),results.map(r=>r.absorbRolls),{...a,...patch});
 if(absorb){Object.assign(patch,absorb.patch);rows[absorb.index].absorbElements=absorb.event;}
 patch.turno_gioco={...patch.turno_gioco,...(kind==="attack"?{attackAction:true,attackActions:group}:{}),attacks:[...attackLedger(a),...rows]};
 if(classState(a).active.rage&&resolved.some(r=>r.targetCreature&&r.hostileTarget))Object.assign(patch,sustainRage({...a,...patch}));
 return consumeSteadyAim(a,patch,reaction,refs);
}
