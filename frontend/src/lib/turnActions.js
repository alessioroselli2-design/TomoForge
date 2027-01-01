import {validLuckyRay} from "./luckyRules";
import {validTwinnedSaveDamage} from "./twinnedSaveDamage";
import {validMetamagicSave} from "./metamagicSaves";
import {validStrokeLuckAttack} from "./strokeLuck";
import {validCunningResult} from "./rogueCunning";
import {gameClassContexts,classIncapacitated} from "./classFeatures";
import {fadeAwayDecline} from "./fadeAwayRules";
import {validReturnedMissileDetail} from "./returnedMissile";
import {validInterception,validUnarmedGrapple} from "./optionalCombatStyles";
import {validFoeSlayerEvent} from "./rangerFoeSlayer";
import {endRangerCamouflage} from "./rangerBaseRules";
import {validFoeEvent} from "./optionalRanger";
import {endOneShadows} from "./warlockInvocationFeatures";
import {validAssassinAttack} from "./assassinRules";
import {validZealousTargets} from "./zealotRules";
// One personal turn ledger shared by spells, manual actions and class powers.
// Legacy character cards without this field start with all three actions free.
const kinds=["action","bonus","reaction"];
export const ACTION_LABELS={action:"Azione",bonus:"Azione bonus",reaction:"Reazione"};
const empty=round=>({version:1,round,action:false,bonus:false,reaction:false,bonusSpell:false,otherSpell:false,slotSpell:false});
export function turnState(attrs={}){
 const row=attrs.turno_gioco;
 if(row==null)return empty(1);
 if(row.walkingMovement!==undefined){const m=row.walkingMovement;if(!m||!Number.isFinite(m.distance)||m.distance<=0||m.distance>5000||!Number.isFinite(m.cost)||m.cost<m.distance||m.cost>5000||!Number.isInteger(m.segments)||m.segments<1||m.segments>100)throw Error("Registro movimento a piedi non riconosciuto.");}
 if(row.lastTwinnedSaveDamage!==undefined&&!validTwinnedSaveDamage(row.lastTwinnedSaveDamage))throw Error("Registro danno gemellato non riconosciuto.");
 if(row.lastDistantHealing!==undefined){const h=row.lastDistantHealing,text=v=>typeof v==="string"&&v.trim()&&v.length<=200;if(!h||!text(h.spell)||!text(h.name)||!Number.isInteger(h.level)||h.level<1||h.level>9||typeof h.self!=="boolean"||!Number.isFinite(h.range)||h.range<1.5||h.range>1000||!Number.isFinite(h.distance)||h.distance<0||h.distance>h.range||h.self&&h.distance!==0||!Number.isInteger(h.amount)||h.amount<0||h.amount>9999)throw Error("Registro cura distante non riconosciuto.");}
 if(row.lastTwinnedHealing!==undefined){const h=row.lastTwinnedHealing,text=v=>typeof v==="string"&&v.trim()&&v.length<=200,n=v=>Number.isInteger(v)&&v>=0&&v<=9999;if(!h||!text(h.spell)||!text(h.caster)||!Number.isInteger(h.level)||h.level<1||h.level>9||!Array.isArray(h.targets)||h.targets.length!==2||h.targets.some(x=>!x||!text(x.name)||typeof x.self!=="boolean"||!n(x.amount))||new Set(h.targets.map(x=>x.name.trim().toLowerCase())).size!==2||h.targets.filter(x=>x.self).length>1||!n(h.selfAmount)||!n(h.selfRestored)||h.selfRestored>h.selfAmount)throw Error("Registro cura gemellata non riconosciuto.");}
 if(row.lastSubtleCasting!==undefined){const c=row.lastSubtleCasting;if(!c||typeof c.spell!=="string"||!c.spell.trim()||c.spell.length>200||[c.verbalWaived,c.somaticWaived,c.materialRequired,c.muted].some(v=>typeof v!=="boolean"))throw Error("Registro Incantesimo Celato non riconosciuto.");}
 if(row.lastMetamagicSave!==undefined&&!validMetamagicSave(row.lastMetamagicSave))throw Error("Registro Metamagia dei tiri salvezza non riconosciuto.");
 if(row.surprised!==undefined&&row.surprised!==true)throw Error("Registro sorpresa non valido.");
 if(row.lastEldritchBeams!==undefined&&(!Array.isArray(row.lastEldritchBeams)||row.lastEldritchBeams.length<1||row.lastEldritchBeams.length>4||row.lastEldritchBeams.some(r=>!r||typeof r.name!=="string"||!r.name.trim()||r.name.length>100||!Number.isInteger(r.natural)||r.natural<1||r.natural>20||!["hit","miss","critical"].includes(r.outcome)||!Number.isInteger(r.force)||r.force<0||!Number.isInteger(r.necrotic)||r.necrotic<0||!Number.isFinite(r.push)||r.push<0||r.push>3||![0,3].includes(r.pull)||![0,3].includes(r.slow))))throw Error("Registro Deflagrazione Occulta non riconosciuto.");
 if(row.lastScorchingCastId!==undefined&&(typeof row.lastScorchingCastId!=="string"||!row.lastScorchingCastId||row.lastScorchingCastId.length>200||!Array.isArray(row.lastScorchingRays)))throw Error("Registro lancio Raggio Rovente non riconosciuto.");
 if(row.lastScorchingRays!==undefined&&(!Array.isArray(row.lastScorchingRays)||row.lastScorchingRays.length<3||row.lastScorchingRays.length>10||new Set(row.lastScorchingRays.map(r=>r?.damageType??"fuoco")).size!==1||row.lastScorchingRays.some(r=>!r||typeof r.name!=="string"||!r.name.trim()||r.name.length>100||!Number.isInteger(r.natural)||r.natural<1||r.natural>20||!["hit","miss","critical"].includes(r.outcome)||!Number.isInteger(r.fire)||r.fire<0||r.fire>500||r.damageType!==undefined&&!["fuoco","acido","freddo","fulmine","veleno","tuono"].includes(r.damageType)||r.destructive!==undefined&&(r.destructive!==true||!["fulmine","tuono"].includes(r.damageType)||r.outcome==="miss"||r.rerolled!==0||r.flamesRerolled!==0)||!Number.isInteger(r.necrotic)||r.necrotic<0||r.necrotic>100||!Number.isInteger(r.rawFire)||r.rawFire<0||!["normal","resistant","immune","vulnerable"].includes(r.defense)||r.genieDamage!==undefined&&(!Number.isInteger(r.genieDamage)||r.genieDamage<0||r.genieDamage>20)||r.outcome==="miss"&&(r.fire!==0||r.necrotic!==0||r.rawFire!==0))))throw Error("Registro Raggio Rovente non riconosciuto.");
 if(row.version!==1||!Number.isSafeInteger(row.round)||row.round<1||row.round>999999||[...kinds,"bonusSpell","otherSpell","slotSpell"].some(k=>typeof row[k]!=="boolean")||(row.bonusSpell&&!row.bonus)||["wildExtraAction","extraAction","surgeUsed","extraActionNoMagic","attackAction","unarmedAttack","dashAction","bonusDash","survivorStarted","powerSurgeOwn","powerSurgeOutside","stepWind","windDash","windDisengage"].some(k=>row[k]!==undefined&&typeof row[k]!=="boolean")||(row.stepWind===true&&(!row.bonus||Boolean(row.windDash)===Boolean(row.windDisengage)))||((row.windDash||row.windDisengage)&&!row.stepWind)||(row.bonusAttack!==undefined&&(!row.bonus||!["martial-arts","flurry","sun-bolts"].includes(row.bonusAttack?.key)||!Number.isInteger(row.bonusAttack?.remaining)||row.bonusAttack.remaining<1||row.bonusAttack.remaining>(row.bonusAttack.key==="flurry"?(row.bonusAttack.drunkenFrenzy===true?5:2):row.bonusAttack.key==="sun-bolts"?2:1)||row.bonusAttack.drunkenFrenzy!==undefined&&(row.bonusAttack.drunkenFrenzy!==true||row.bonusAttack.key!=="flurry")))||(row.returnedMissile!==undefined&&(!row.reaction||!["miss","hit","critical"].includes(row.returnedMissile?.outcome)||row.returnedMissile.range!==6||row.returnedMissile.longRange!==18||!Number.isInteger(row.returnedMissile.proficiency)||row.returnedMissile.proficiency<2||row.returnedMissile.proficiency>6))||(row.protectedAttack!==undefined&&(!row.reaction||row.protectedAttack!==true))||(row.shieldShove!==undefined&&(!row.bonus||!row.attackAction||!["push","prone","failure"].includes(row.shieldShove)))||(row.battleFeint!==undefined&&(!row.bonus||!row.battleFeint||typeof row.battleFeint.target!=="string"||!row.battleFeint.target||row.battleFeint.target.length>100||![6,8,10,12].includes(row.battleFeint.die)||typeof row.battleFeint.used!=="boolean"))||(row.battleFootwork!==undefined&&(![6,8,10,12].includes(row.battleFootwork?.die)||!Number.isInteger(row.battleFootwork?.bonus)||row.battleFootwork.bonus<1||row.battleFootwork.bonus>row.battleFootwork.die))||(row.battleSwitch!==undefined&&(!Array.isArray(row.battleSwitch)||row.battleSwitch.length>30||row.battleSwitch.some(r=>!r||typeof r.ally!=="string"||!r.ally||r.ally.length>100||!["self","ally"].includes(r.recipient)||![6,8,10,12].includes(r.die)||!Number.isInteger(r.bonus)||r.bonus<1||r.bonus>r.die||!Number.isFinite(r.remaining)||r.remaining<0||r.remaining>998.5)))||(row.rapidStrike!==undefined&&(!row.attackAction||![1,2].includes(row.rapidStrike?.group)||row.rapidStrike.group>(row.attackActions??1)||typeof row.rapidStrike.target!=="string"||!row.rapidStrike.target||row.rapidStrike.target.length>100||typeof row.rapidStrike.used!=="boolean"))||(row.lastLuckySpellAttack!==undefined&&(!row.lastLuckySpellAttack||typeof row.lastLuckySpellAttack.name!=="string"||!row.lastLuckySpellAttack.name||row.lastLuckySpellAttack.name.length>200||typeof row.lastLuckySpellAttack.caster!=="string"||!row.lastLuckySpellAttack.caster||row.lastLuckySpellAttack.caster.length>50||!Number.isInteger(row.lastLuckySpellAttack.natural)||row.lastLuckySpellAttack.natural<1||row.lastLuckySpellAttack.natural>20||!Number.isInteger(row.lastLuckySpellAttack.total)||row.lastLuckySpellAttack.total<-10||row.lastLuckySpellAttack.total>60||![null,"hit","critical","miss"].includes(row.lastLuckySpellAttack.outcome)))||(row.lastFavoredSpellAttack!==undefined&&(!row.lastFavoredSpellAttack||typeof row.lastFavoredSpellAttack.name!=="string"||!row.lastFavoredSpellAttack.name||row.lastFavoredSpellAttack.name.length>200||typeof row.lastFavoredSpellAttack.caster!=="string"||!row.lastFavoredSpellAttack.caster||row.lastFavoredSpellAttack.caster.length>50||!Number.isInteger(row.lastFavoredSpellAttack.natural)||row.lastFavoredSpellAttack.natural<1||row.lastFavoredSpellAttack.natural>20||!Number.isInteger(row.lastFavoredSpellAttack.before)||!Number.isInteger(row.lastFavoredSpellAttack.bonus)||row.lastFavoredSpellAttack.bonus<2||row.lastFavoredSpellAttack.bonus>8||row.lastFavoredSpellAttack.total!==row.lastFavoredSpellAttack.before+row.lastFavoredSpellAttack.bonus||!["hit","miss"].includes(row.lastFavoredSpellAttack.outcome)))||(row.panacheTargets!==undefined&&(!Array.isArray(row.panacheTargets)||row.panacheTargets.length>20||row.panacheTargets.some(t=>!t||typeof t.name!=="string"||!t.name.trim()||t.name.length>100||!["hostile","friendly","conditional"].includes(t.kind)||!Number.isInteger(t.expiresRound)||t.expiresRound<row.round||t.expiresRound>Math.min(999999,row.round+10))))||(row.periodicDamage!==undefined&&(!Array.isArray(row.periodicDamage)||row.periodicDamage.length>100||row.periodicDamage.some(e=>!e||typeof e.effect!=="string"||!e.effect||e.effect.length>160||typeof e.name!=="string"||!e.name||e.name.length>160||typeof e.target!=="string"||!e.target||e.target.length>100||typeof e.owner!=="string"||!e.owner||e.owner.length>100||!["start","enter","end","ram"].includes(e.trigger)||!Number.isInteger(e.total)||e.total<0||e.total>2000||!["radioso","tagliente","fuoco","necrotico","acido","freddo","fulmine","veleno","tuono"].includes(e.type)||!["failure","success","damage"].includes(e.outcome))))||(row.zealousPresence!==undefined&&(!row.bonus||!validZealousTargets(row.zealousPresence)))||(row.mobileSpellTargets!==undefined&&(!Array.isArray(row.mobileSpellTargets)||row.mobileSpellTargets.length>20||row.mobileSpellTargets.some(n=>typeof n!=="string"||!n.trim()||n.length>100)))||(row.lastDeflectingShroud!==undefined&&(!row.reaction||!row.lastDeflectingShroud||!Array.isArray(row.lastDeflectingShroud.targets)||!row.lastDeflectingShroud.targets.length||row.lastDeflectingShroud.targets.length>3||row.lastDeflectingShroud.targets.some(t=>!t||typeof t.name!=="string"||!t.name||t.name.length>100||!Number.isFinite(t.distance)||t.distance<0||t.distance>18)||!Number.isInteger(row.lastDeflectingShroud.damage)||row.lastDeflectingShroud.damage<7||row.lastDeflectingShroud.damage>10))||(row.powerSurgeExternalTurns!==undefined&&(!row.powerSurgeOutside||!Array.isArray(row.powerSurgeExternalTurns)||row.powerSurgeExternalTurns.length>50||row.powerSurgeExternalTurns.some(n=>typeof n!=="string"||!n.trim()||n.length>100)))||(row.lastPowerSurge!==undefined&&(!row.lastPowerSurge||!row.powerSurgeOwn&&!row.powerSurgeOutside||typeof row.lastPowerSurge.name!=="string"||!row.lastPowerSurge.name||row.lastPowerSurge.name.length>200||typeof row.lastPowerSurge.target!=="string"||!row.lastPowerSurge.target||row.lastPowerSurge.target.length>100||!Number.isInteger(row.lastPowerSurge.damage)||row.lastPowerSurge.damage<3||row.lastPowerSurge.damage>10))||(row.lastSpellDamage!==undefined&&(!row.lastSpellDamage||typeof row.lastSpellDamage.name!=="string"||!row.lastSpellDamage.name||row.lastSpellDamage.name.length>200||!Number.isInteger(row.lastSpellDamage.total)||row.lastSpellDamage.total<0||row.lastSpellDamage.total>2000||!["hit","critical","miss","failure","success","damage"].includes(row.lastSpellDamage.outcome)||![null,"ray","beam"].includes(row.lastSpellDamage.per)||!Number.isInteger(row.lastSpellDamage.rerolled)||row.lastSpellDamage.rerolled<0||row.lastSpellDamage.rerolled>10))||(row.arcaneDeflectionUntil!==undefined&&(!Number.isInteger(row.arcaneDeflectionUntil)||row.arcaneDeflectionUntil<row.round||row.arcaneDeflectionUntil>Math.min(999999,row.round+1)))||(row.dashAction&&!row.action)||(row.bonusDash&&!row.bonus)||(row.chargerShove!==undefined&&(!row.bonus||!row.dashAction||!["push","prone","failure"].includes(row.chargerShove?.outcome)||!Number.isFinite(row.chargerShove?.pushed)||row.chargerShove.pushed<0||row.chargerShove.pushed>3||!Number.isFinite(row.chargerShove?.straightDistance)||row.chargerShove.straightDistance<0||row.chargerShove.outcome!=="push"&&row.chargerShove.pushed!==0||row.chargerShove.straightDistance<3&&row.chargerShove.outcome==="push"&&row.chargerShove.pushed!==1.5))||(row.extraAction&&!row.surgeUsed)||(row.attackActions!==undefined&&(!Number.isInteger(row.attackActions)||row.attackActions<1||row.attackActions>2||!row.attackAction)))throw Error("Stato del turno non riconosciuto: non sarà sovrascritto.");
 if(row.monkStuns!==undefined&&(!Array.isArray(row.monkStuns)||row.monkStuns.length>50||row.monkStuns.some(r=>!r||typeof r.target!=="string"||!r.target.trim()||r.target.length>100||!Number.isInteger(r.expiresRound)||r.expiresRound<row.round||r.expiresRound>Math.min(999999,row.round+1))||new Set(row.monkStuns.map(r=>r.target.trim().toLocaleLowerCase("it"))).size!==row.monkStuns.length))throw Error("Registro Colpo Stordente non riconosciuto.");
 if(row.monkSurface!==undefined){
  const r=row.monkSurface,finite=v=>Number.isFinite(v)&&v>=0&&v<=1000;
  if(!r||!["wall","liquid"].includes(r.surface)||!["normal","nonmagical","magical"].includes(r.terrain)||!finite(r.meters)||r.meters<=0||!finite(r.cost)||r.cost<r.meters||r.cost>2*r.meters+0.001||!finite(r.remaining)||!finite(r.total)||r.total<r.meters||!["support","wall","liquid","swim","fallen"].includes(r.position)||["wall","liquid"].includes(r.position)&&r.position!==r.surface||r.position==="fallen"&&(!finite(r.fallHeight)||r.fallHeight<=0||!Number.isInteger(r.fallDamage)||r.fallDamage<0||r.fallDamage>240)||r.position!=="fallen"&&(r.fallHeight!==undefined||r.fallDamage!==undefined))throw Error("Registro Movimento senza Armatura non riconosciuto.");
 }
 if(row.cunning!==undefined){const c=row.cunning;if(!row.bonus||!c||!["dash","disengage","hide"].includes(c.kind)||typeof c.pending!=="boolean"||c.kind!=="hide"&&(c.pending||c.result!==undefined)||c.kind==="dash"&&!row.bonusDash||c.kind==="hide"&&(c.pending&&c.result!==undefined||!c.pending&&(!validCunningResult(c.result)||c.result.round!==row.round)))throw Error("Registro Azione Scaltra non riconosciuto.");}
 if(row.dashCount!==undefined&&(!row.dashAction||!Number.isInteger(row.dashCount)||row.dashCount<1||row.dashCount>4))throw Error("Registro Scatto non riconosciuto.");
 if(row.disengageAction!==undefined&&(row.disengageAction!==true||!row.action))throw Error("Registro Disimpegno non riconosciuto.");
 const visibilityValid=r=>r==null||(r.unseenTarget===undefined&&r.feralUnseen===undefined||r.unseenTarget===true&&typeof r.feralUnseen==="boolean"&&["normal","advantage","disadvantage"].includes(r.roll))&&(r.closeRangeAdapted===undefined||r.adjacentThreat===true&&typeof r.closeRangeAdapted==="boolean"&&["normal","advantage","disadvantage"].includes(r.roll));
 if(!visibilityValid(row.lastStarryArcher)||Array.isArray(row.lastEldritchBeams)&&row.lastEldritchBeams.some(r=>!visibilityValid(r)))throw Error("Registro visibilità attacco magico non riconosciuto.");
 const omenValid=v=>v===undefined||Number.isInteger(v)&&v!==0&&Math.abs(v)<=6;
 if(!omenValid(row.lastSpellAugment?.omenModifier)||Array.isArray(row.lastEldritchBeams)&&row.lastEldritchBeams.some((r,i)=>!omenValid(r.omenModifier)||i>0&&r.omenModifier!==undefined))throw Error("Registro Presagio Cosmico non riconosciuto.");
 if(row.lastSpellAugment?.strokeLuck&&!validStrokeLuckAttack(row.lastSpellAugment)||Array.isArray(row.lastEldritchBeams)&&row.lastEldritchBeams.some(r=>r.strokeLuck!==undefined&&!validStrokeLuckAttack(r)))throw Error("Registro Colpo di Fortuna non riconosciuto.");
 if(row.orcFuryReaction!==undefined&&(row.orcFuryReaction!==true||row.reaction))throw Error("Registro Furia Orchesca non riconosciuto.");
 if(row.kiActionSpent!==undefined&&(row.kiActionSpent!==true||!row.action))throw Error("Registro Attacco Infuso di Ki non riconosciuto.");
 if(row.returnedMissile!==undefined&&!validReturnedMissileDetail(row.returnedMissile))throw Error("Registro Deviare Proiettili non riconosciuto.");
 if(row.lastInterception!==undefined&&(!row.reaction||!validInterception(row.lastInterception)))throw Error("Registro Intercettazione non riconosciuto.");
 if(row.lastUnarmedGrapple!==undefined&&!validUnarmedGrapple(row.lastUnarmedGrapple))throw Error("Registro Combattere Disarmato non riconosciuto.");
 if(Array.isArray(row.lastEldritchBeams)&&(row.lastEldritchBeams.filter(r=>r.lucky).length>3||row.lastEldritchBeams.some(r=>!validLuckyRay(r))))throw Error("Registro Fortunato dei raggi non riconosciuto.");
 if(Array.isArray(row.lastEldritchBeams)&&((row.lastEldritchBeams.filter(r=>r.foeSlayer).length>1)||row.lastEldritchBeams.some(r=>r.foeSlayer&&(!validFoeSlayerEvent(r.foeSlayer)||!row.lastFoeSlayer||Object.keys(r.foeSlayer).some(k=>r.foeSlayer[k]!==row.lastFoeSlayer[k])))))throw Error("Registro Sterminatore di Nemici nei raggi non riconosciuto.");
 const validRaySeeking=r=>{const x=r.seeking;if(x===undefined)return true;const d=v=>Number.isInteger(v)&&v>=1&&v<=20;if(!x||!d(x.first)||!d(x.original)||!d(x.reroll)||!d(x.selected)||!["normal","advantage","disadvantage"].includes(x.mode)||!["first","second"].includes(x.replace)||x.mode==="normal"&&(x.second!==null||x.replace!=="first")||x.mode!=="normal"&&!d(x.second)||!Number.isInteger(x.ac)||x.ac<1||x.ac>99||!Number.isInteger(x.modifier)||r.lucky||r.foeSlayer||r.strokeLuck)return false;const pick=(a,b)=>x.mode==="advantage"?Math.max(a,b):x.mode==="disadvantage"?Math.min(a,b):a,hit=n=>n===1?"miss":n>=(r.cursed?19:20)?"critical":n+x.modifier>=x.ac?"hit":"miss";return pick(x.first,x.second)===x.original&&hit(x.original)==="miss"&&pick(x.replace==="first"?x.reroll:x.first,x.replace==="second"?x.reroll:x.second)===x.selected&&x.selected===r.natural&&x.selected+x.modifier===x.total&&x.total===r.attack&&hit(x.selected)===x.outcome&&x.outcome===r.outcome;};
 if(Array.isArray(row.lastEldritchBeams)&&(row.lastEldritchBeams.some(r=>!validRaySeeking(r)||r.rerolled!==undefined&&(!Number.isInteger(r.rerolled)||r.rerolled<1||r.rerolled>(r.outcome==="critical"?2:r.outcome==="hit"?1:0)))||row.lastEldritchBeams.filter(r=>r.seeking).length>1))throw Error("Registro Metamagia di Deflagrazione Occulta non riconosciuto.");
 if(Array.isArray(row.lastScorchingRays)&&(row.lastScorchingRays.some(r=>!validRaySeeking(r))||row.lastScorchingRays.filter(r=>r.seeking).length>1))throw Error("Registro Incantesimo Mirato nei raggi non riconosciuto.");
 if(Array.isArray(row.lastScorchingRays)&&(row.lastScorchingRays.some((r,i)=>!visibilityValid(r)||!omenValid(r.omenModifier)||i>0&&r.omenModifier!==undefined||r.strokeLuck!==undefined&&!validStrokeLuckAttack(r)||!validLuckyRay(r)||r.foeSlayer&&(!validFoeSlayerEvent(r.foeSlayer)||!row.lastFoeSlayer||Object.keys(r.foeSlayer).some(k=>r.foeSlayer[k]!==row.lastFoeSlayer[k])))||row.lastScorchingRays.filter(r=>r.lucky).length>3||row.lastScorchingRays.filter(r=>r.foeSlayer).length>1||row.lastScorchingRays.filter(r=>r.strokeLuck).length>1))throw Error("Registro modificatori Raggio Rovente non riconosciuto.");
 if(row.lastFoeSlayer!==undefined&&!validFoeSlayerEvent(row.lastFoeSlayer))throw Error("Registro Sterminatore di Nemici non riconosciuto.");
 if(row.favoredFoeSpent!==undefined&&row.favoredFoeSpent!==true||row.lastFavoredFoe!==undefined&&!validFoeEvent(row.lastFavoredFoe))throw Error("Registro Avversario Prescelto non riconosciuto.");
 if(row.lastBlessedStrike!==undefined){const p=row.lastBlessedStrike;if(!p||typeof p.key!=="string"||!["weapon","cantrip"].includes(p.kind)||typeof p.target!=="string"||!p.target.trim()||p.target.length>100||!Number.isInteger(p.triggerDamage)||p.triggerDamage<1||p.triggerDamage>9999||!Number.isInteger(p.damage)||p.damage<1||p.damage>8||p.type!=="radioso")throw Error("Registro Colpi Benedetti non riconosciuto.");}
 if(row.steadyAim!==undefined&&(!row.bonus||!row.steadyAim||typeof row.steadyAim.pending!=="boolean"))throw Error("Registro Mira Ferma non riconosciuto.");
 if(row.instinctivePounce!==undefined){const p=row.instinctivePounce;if(!row.bonus||!p||!Number.isFinite(p.meters)||!Number.isFinite(p.maximum)||p.meters<=0||p.meters>p.maximum||p.maximum>1000)throw Error("Registro Balzo Istintivo non riconosciuto.");}
 if(row.starryInitialArcher!==undefined&&(row.starryInitialArcher!==true||!row.bonus))throw Error("Attacco iniziale dell’Arciere non riconosciuto.");
 if(row.lastStarryArcher!==undefined){const r=row.lastStarryArcher;if(!row.bonus||!r||typeof r.target!=="string"||!r.target||r.target.length>100||!Number.isFinite(r.distance)||r.distance<0||r.distance>18||!Number.isInteger(r.natural)||r.natural<1||r.natural>20||!Number.isInteger(r.total)||r.total<-40||r.total>70||!Number.isInteger(r.armor)||r.armor<1||r.armor>104||!["miss","hit","critical"].includes(r.outcome)||!Number.isInteger(r.damage)||r.damage<0||r.damage>50||r.outcome==="miss"&&r.damage!==0||typeof r.initial!=="boolean"||r.omenModifier!==undefined&&(!Number.isInteger(r.omenModifier)||!r.omenModifier||Math.abs(r.omenModifier)>6))throw Error("Attacco dell’Arciere salvato non riconosciuto.");}
 if(row.lastPactFocus!==undefined){const r=row.lastPactFocus;if(!r||typeof r.name!=="string"||!r.name||r.name.length>200||typeof r.weapon!=="string"||!r.weapon||r.weapon.length>300||typeof r.weaponId!=="string"||!r.weaponId||r.weaponId.length>200||r.caster!=="warlock")throw Error("Registro Focus del Patto non riconosciuto.");}
 if(row.lastDuelistSpellAttack!==undefined){
  const r=row.lastDuelistSpellAttack;
  if(!r||typeof r.name!=="string"||!r.name||r.name.length>200||typeof r.caster!=="string"||!r.caster||r.caster.length>50||!Number.isInteger(r.natural)||r.natural<1||r.natural>20||!Number.isInteger(r.total)||r.total<-10||r.total>60||!["miss","hit","critical"].includes(r.outcome)||!["normal","advantage"].includes(r.roll))throw Error("Tiro di Maestro Duellante non riconosciuto.");
 }
 if(row.lastOverchannel!==undefined){
  const r=row.lastOverchannel;if(!r||typeof r.name!=="string"||!r.name||r.name.length>200||!Number.isInteger(r.uses)||r.uses<1||r.uses>100||!Number.isInteger(r.damage)||r.damage<0||r.damage>6000)throw Error("Registro Saturazione Magica non riconosciuto.");
 }
 if(row.lastSculpt!==undefined){
  const r=row.lastSculpt;
  if(!r||typeof r.name!=="string"||!r.name||r.name.length>200||!Number.isInteger(r.castLevel)||r.castLevel<0||r.castLevel>9||!Array.isArray(r.targets)||!r.targets.length||r.targets.length>1+r.castLevel||r.targets.some(t=>typeof t!=="string"||!t.trim()||t.length>100)||typeof r.zeroDamage!=="boolean")throw Error("Registro Plasmare Incantesimi non riconosciuto.");
 }
 if(row.lastPortentSpell!==undefined){
  const r=row.lastPortentSpell;
  if(!r||typeof r.name!=="string"||!r.name||r.name.length>200||typeof r.caster!=="string"||!r.caster||r.caster.length>50||typeof r.target!=="string"||!r.target||r.target.length>100||!Number.isInteger(r.natural)||r.natural<1||r.natural>20||!Number.isInteger(r.total)||r.total<-10||r.total>60||!["miss","hit","critical"].includes(r.outcome))throw Error("Tiro Portento con incantesimo non riconosciuto.");
 }
 if(row.lastAssassinSpell!==undefined){
  const r=row.lastAssassinSpell;
  if(!r||typeof r.name!=="string"||!r.name||r.name.length>200||typeof r.caster!=="string"||!r.caster||r.caster.length>50||!Number.isInteger(r.natural)||r.natural<1||r.natural>20||!Number.isInteger(r.total)||r.total<-10||r.total>60||!["normal","advantage","disadvantage"].includes(r.mode)||!["hit","miss","critical"].includes(r.outcome)||!validAssassinAttack(r))throw Error("Tiro di Assassinare con incantesimo non riconosciuto.");
 }
 if(row.lastDispel!==undefined){
  const r=row.lastDispel,validText=v=>typeof v==="string"&&v.trim()&&v.length<=100;
  if(!r||!["counter","dispel"].includes(r.kind)||!Number.isInteger(r.slotLevel)||r.slotLevel<3||r.slotLevel>9||!validText(r.target)||!validText(r.caster)||typeof r.improved!=="boolean"||!(r.kind==="counter"?r.targetType==="creature":["creature","object","effect"].includes(r.targetType))||!Array.isArray(r.entries)||r.entries.length>(r.kind==="counter"?1:12)||r.kind==="counter"&&r.entries.length!==1||r.entries.some(e=>!e||!validText(e.name)||!Number.isInteger(e.level)||e.level<0||e.level>9||typeof e.automatic!=="boolean"||e.automatic!==(e.level<=r.slotLevel)||typeof e.success!=="boolean"||(e.automatic?e.total!==null||e.dc!==null||!e.success:!Number.isInteger(e.total)||e.total<-30||e.total>80||e.dc!==10+e.level||e.success!==(e.total>=e.dc)))||r.ended!==r.entries.filter(e=>e.success).length)throw Error("Esito del dissolvimento non riconosciuto.");
 }
 return row;
}
export function gameRuleset(attrs={},sourceRefs=[]){
 const explicit=String(attrs.regolamento||attrs.ruleset||"");
 if(explicit.includes("2024"))return "2024";
 if(explicit.includes("2014"))return "2014";
 const years=new Set((Array.isArray(sourceRefs)?sourceRefs:[]).map(r=>String(r?.ruleset||"")).filter(y=>y==="2014"||y==="2024"));
 return years.size===1&&years.has("2024")?"2024":"2014";
}
// A reaction outside the character's own turn uses the same reaction budget,
// but does not participate in restrictions specific to the character's turn.
export function actionBlock(attrs,kind,{spell=false,cantrip=false,spendsSlot=false,reactionOutside=false,ruleset="2014",surpriseRage=false}={}){
 if(attrs.suppliche_azioni_gioco?.tomb)return "Tomba di Levistus: sei incapacitato fino al termine del turno successivo.";
 if(!kinds.includes(kind))return "Tempo di lancio non riconosciuto.";
 const turn=turnState(attrs);
 if(turn.surprised&&!(surpriseRage===true&&kind==="bonus"&&!turn.bonus&&!turn.action&&!classIncapacitated(attrs)&&!turn.reaction&&gameClassContexts(attrs).some(c=>c.id==="barbarian"&&c.edition==="2014"&&c.level>=7)))return "Sorpreso: non puoi agire o reagire prima della fine del primo turno.";
 const death=attrs.tiri_salvezza_morte;
 if(String(attrs.pf_attuali)==="0"&&death?.status==="dead")return "Il personaggio è morto.";
 if(kind!=="reaction"&&String(attrs.pf_attuali)==="0"&&(attrs.privilegi_classe_gioco?.active?.rage||attrs.forza_morte_gioco?.active===true)&&(!death||death.status==="rolling")&&(death?.lastRound??0)<turn.round)return "Registra prima il tiro salvezza contro morte all’inizio del turno.";
 if(turn[kind]&&!(kind==="action"&&(turn.extraAction||turn.wildExtraAction)))return ACTION_LABELS[kind]+" già utilizzata in questo turno.";
 if(kind==="action"&&turn.action&&turn.extraAction&&turn.extraActionNoMagic&&spell&&!turn.wildExtraAction)return "L’azione aggiuntiva non può essere un’azione Magica (2024).";
 if(!spell||(kind==="reaction"&&reactionOutside))return "";
 if(ruleset==="2024"){
  if(spendsSlot&&turn.slotSpell)return "Hai già consumato uno slot per un incantesimo in questo turno (regole 2024).";
 }else{
  if(kind==="bonus"&&turn.otherSpell)return "Hai già lanciato un incantesimo incompatibile con un lancio come azione bonus (regole 2014).";
  if(kind!=="bonus"&&turn.bonusSpell&&!(kind==="action"&&cantrip))return "Dopo un incantesimo come azione bonus puoi lanciare nel tuo turno solo un trucchetto con tempo di lancio di un’azione.";
 }
 return "";
}
export function consumeTurnAction(attrs,kind,options={}){
 const block=actionBlock(attrs,kind,options);
 if(block)throw Error(block);
 const current=turnState(attrs);
 const row={...current,[kind]:true};if(current.surprised&&options.surpriseRage===true)delete row.surprised;delete row.starryInitialArcher;delete row.orcFuryReaction;
 if(kind==="action"&&current.action){if(current.extraAction&&!current.extraActionNoMagic||current.extraAction&&!options.spell)row.extraAction=false;else if(current.wildExtraAction)row.wildExtraAction=false;else if(current.extraAction)row.extraAction=false;}
 if(options.spell&&!(kind==="reaction"&&options.reactionOutside)){
  if(kind==="bonus")row.bonusSpell=true;
  else if(!(kind==="action"&&options.cantrip))row.otherSpell=true;
  if(options.spendsSlot)row.slotSpell=true;
 }
 return {...endOneShadows(attrs),...endRangerCamouflage(attrs),...fadeAwayDecline(attrs),turno_gioco:row};
}
export function advanceTurn(attrs){
 const current=turnState(attrs);
 if(["wall","liquid"].includes(current.monkSurface?.position))throw Error("Movimento senza Armatura: risolvi il punto di arrivo prima di avanzare il turno.");
 if(current.round>=999999)throw Error("Limite dei turni raggiunto.");
 const next=empty(current.round+1);if(current.arcaneDeflectionUntil>=next.round)next.arcaneDeflectionUntil=current.arcaneDeflectionUntil;
 const panache=current.panacheTargets?.filter(t=>t.expiresRound>next.round);if(panache?.length)next.panacheTargets=panache;
 const stuns=current.monkStuns?.filter(r=>r.expiresRound>=next.round);if(stuns?.length)next.monkStuns=stuns;
 return {turno_gioco:next};
}
export function resetTurnAfterRest(attrs){
 // A rest begins a new period of play; do not overwrite malformed legacy data.
 if(["wall","liquid"].includes(turnState(attrs).monkSurface?.position))throw Error("Movimento senza Armatura: risolvi il punto di arrivo prima del riposo.");
 return {...endRangerCamouflage(attrs),...(attrs.turno_gioco==null?{}:{turno_gioco:empty(turnState(attrs).round)})};
}

export function grantExtraAction(attrs,noMagic=false){
 const t=turnState(attrs);if(t.surgeUsed)throw Error("Azione Impetuosa già utilizzata nel turno.");
 return {turno_gioco:{...t,surgeUsed:true,extraAction:true,extraActionNoMagic:Boolean(noMagic)}};
}

export function recordAttackAction(attrs,unarmed=false){
 const patch=consumeTurnAction(attrs,"action");
 return {...patch,turno_gioco:{...patch.turno_gioco,attackAction:true,unarmedAttack:Boolean(unarmed)||Boolean(turnState(attrs).unarmedAttack)}};
}

export function recordDashAction(a){const old=turnState(a),patch=consumeTurnAction(a,"action"),dashCount=(old.dashCount??(old.dashAction?1:0))+1;return {...patch,turno_gioco:{...patch.turno_gioco,dashAction:true,dashCount}};}
export function recordDisengageAction(a){const patch=consumeTurnAction(a,"action");return {...patch,turno_gioco:{...patch.turno_gioco,disengageAction:true}};}
export function turnDashBudget(a,speed){if(speed===null||speed===undefined||!Number.isFinite(speed)||speed<0)return null;const t=turnState(a),count=(t.dashCount??(t.dashAction?1:0))+(t.bonusDash||t.windDash?1:0);return {count,budget:Math.round(speed*(1+count)*100)/100};}
export function turnDisengaged(a){const t=turnState(a);return Boolean(t.disengageAction||t.windDisengage||t.cunning?.kind==="disengage");}
