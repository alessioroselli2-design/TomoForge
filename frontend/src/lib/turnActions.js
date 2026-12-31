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
 if(row.version!==1||!Number.isSafeInteger(row.round)||row.round<1||row.round>999999||[...kinds,"bonusSpell","otherSpell","slotSpell"].some(k=>typeof row[k]!=="boolean")||(row.bonusSpell&&!row.bonus)||["wildExtraAction","extraAction","surgeUsed","extraActionNoMagic","attackAction","unarmedAttack","dashAction","bonusDash","survivorStarted","powerSurgeOwn","powerSurgeOutside","stepWind","windDash","windDisengage"].some(k=>row[k]!==undefined&&typeof row[k]!=="boolean")||(row.stepWind===true&&(!row.bonus||Boolean(row.windDash)===Boolean(row.windDisengage)))||((row.windDash||row.windDisengage)&&!row.stepWind)||(row.bonusAttack!==undefined&&(!row.bonus||!["martial-arts","flurry","sun-bolts"].includes(row.bonusAttack?.key)||!Number.isInteger(row.bonusAttack?.remaining)||row.bonusAttack.remaining<1||row.bonusAttack.remaining>(row.bonusAttack.key==="flurry"?(row.bonusAttack.drunkenFrenzy===true?5:2):row.bonusAttack.key==="sun-bolts"?2:1)||row.bonusAttack.drunkenFrenzy!==undefined&&(row.bonusAttack.drunkenFrenzy!==true||row.bonusAttack.key!=="flurry")))||(row.returnedMissile!==undefined&&(!row.reaction||!["miss","hit","critical"].includes(row.returnedMissile?.outcome)||row.returnedMissile.range!==6||row.returnedMissile.longRange!==18||!Number.isInteger(row.returnedMissile.proficiency)||row.returnedMissile.proficiency<2||row.returnedMissile.proficiency>6))||(row.protectedAttack!==undefined&&(!row.reaction||row.protectedAttack!==true))||(row.shieldShove!==undefined&&(!row.bonus||!row.attackAction||!["push","prone","failure"].includes(row.shieldShove)))||(row.battleFeint!==undefined&&(!row.bonus||!row.battleFeint||typeof row.battleFeint.target!=="string"||!row.battleFeint.target||row.battleFeint.target.length>100||![6,8,10,12].includes(row.battleFeint.die)||typeof row.battleFeint.used!=="boolean"))||(row.battleFootwork!==undefined&&(![6,8,10,12].includes(row.battleFootwork?.die)||!Number.isInteger(row.battleFootwork?.bonus)||row.battleFootwork.bonus<1||row.battleFootwork.bonus>row.battleFootwork.die))||(row.battleSwitch!==undefined&&(!Array.isArray(row.battleSwitch)||row.battleSwitch.length>30||row.battleSwitch.some(r=>!r||typeof r.ally!=="string"||!r.ally||r.ally.length>100||!["self","ally"].includes(r.recipient)||![6,8,10,12].includes(r.die)||!Number.isInteger(r.bonus)||r.bonus<1||r.bonus>r.die||!Number.isFinite(r.remaining)||r.remaining<0||r.remaining>998.5)))||(row.rapidStrike!==undefined&&(!row.attackAction||![1,2].includes(row.rapidStrike?.group)||row.rapidStrike.group>(row.attackActions??1)||typeof row.rapidStrike.target!=="string"||!row.rapidStrike.target||row.rapidStrike.target.length>100||typeof row.rapidStrike.used!=="boolean"))||(row.lastLuckySpellAttack!==undefined&&(!row.lastLuckySpellAttack||typeof row.lastLuckySpellAttack.name!=="string"||!row.lastLuckySpellAttack.name||row.lastLuckySpellAttack.name.length>200||typeof row.lastLuckySpellAttack.caster!=="string"||!row.lastLuckySpellAttack.caster||row.lastLuckySpellAttack.caster.length>50||!Number.isInteger(row.lastLuckySpellAttack.natural)||row.lastLuckySpellAttack.natural<1||row.lastLuckySpellAttack.natural>20||!Number.isInteger(row.lastLuckySpellAttack.total)||row.lastLuckySpellAttack.total<-10||row.lastLuckySpellAttack.total>60||![null,"hit","critical","miss"].includes(row.lastLuckySpellAttack.outcome)))||(row.lastFavoredSpellAttack!==undefined&&(!row.lastFavoredSpellAttack||typeof row.lastFavoredSpellAttack.name!=="string"||!row.lastFavoredSpellAttack.name||row.lastFavoredSpellAttack.name.length>200||typeof row.lastFavoredSpellAttack.caster!=="string"||!row.lastFavoredSpellAttack.caster||row.lastFavoredSpellAttack.caster.length>50||!Number.isInteger(row.lastFavoredSpellAttack.natural)||row.lastFavoredSpellAttack.natural<1||row.lastFavoredSpellAttack.natural>20||!Number.isInteger(row.lastFavoredSpellAttack.before)||!Number.isInteger(row.lastFavoredSpellAttack.bonus)||row.lastFavoredSpellAttack.bonus<2||row.lastFavoredSpellAttack.bonus>8||row.lastFavoredSpellAttack.total!==row.lastFavoredSpellAttack.before+row.lastFavoredSpellAttack.bonus||!["hit","miss"].includes(row.lastFavoredSpellAttack.outcome)))||(row.panacheTargets!==undefined&&(!Array.isArray(row.panacheTargets)||row.panacheTargets.length>20||row.panacheTargets.some(t=>!t||typeof t.name!=="string"||!t.name.trim()||t.name.length>100||!["hostile","friendly","conditional"].includes(t.kind)||!Number.isInteger(t.expiresRound)||t.expiresRound<row.round||t.expiresRound>Math.min(999999,row.round+10))))||(row.periodicDamage!==undefined&&(!Array.isArray(row.periodicDamage)||row.periodicDamage.length>100||row.periodicDamage.some(e=>!e||typeof e.effect!=="string"||!e.effect||e.effect.length>160||typeof e.name!=="string"||!e.name||e.name.length>160||typeof e.target!=="string"||!e.target||e.target.length>100||typeof e.owner!=="string"||!e.owner||e.owner.length>100||!["start","enter","end","ram"].includes(e.trigger)||!Number.isInteger(e.total)||e.total<0||e.total>2000||!["radioso","tagliente","fuoco","necrotico","acido","freddo","fulmine","veleno","tuono"].includes(e.type)||!["failure","success","damage"].includes(e.outcome))))||(row.zealousPresence!==undefined&&(!row.bonus||!validZealousTargets(row.zealousPresence)))||(row.mobileSpellTargets!==undefined&&(!Array.isArray(row.mobileSpellTargets)||row.mobileSpellTargets.length>20||row.mobileSpellTargets.some(n=>typeof n!=="string"||!n.trim()||n.length>100)))||(row.lastDeflectingShroud!==undefined&&(!row.reaction||!row.lastDeflectingShroud||!Array.isArray(row.lastDeflectingShroud.targets)||!row.lastDeflectingShroud.targets.length||row.lastDeflectingShroud.targets.length>3||row.lastDeflectingShroud.targets.some(t=>!t||typeof t.name!=="string"||!t.name||t.name.length>100||!Number.isFinite(t.distance)||t.distance<0||t.distance>18)||!Number.isInteger(row.lastDeflectingShroud.damage)||row.lastDeflectingShroud.damage<7||row.lastDeflectingShroud.damage>10))||(row.powerSurgeExternalTurns!==undefined&&(!row.powerSurgeOutside||!Array.isArray(row.powerSurgeExternalTurns)||row.powerSurgeExternalTurns.length>50||row.powerSurgeExternalTurns.some(n=>typeof n!=="string"||!n.trim()||n.length>100)))||(row.lastPowerSurge!==undefined&&(!row.lastPowerSurge||!row.powerSurgeOwn&&!row.powerSurgeOutside||typeof row.lastPowerSurge.name!=="string"||!row.lastPowerSurge.name||row.lastPowerSurge.name.length>200||typeof row.lastPowerSurge.target!=="string"||!row.lastPowerSurge.target||row.lastPowerSurge.target.length>100||!Number.isInteger(row.lastPowerSurge.damage)||row.lastPowerSurge.damage<3||row.lastPowerSurge.damage>10))||(row.lastSpellDamage!==undefined&&(!row.lastSpellDamage||typeof row.lastSpellDamage.name!=="string"||!row.lastSpellDamage.name||row.lastSpellDamage.name.length>200||!Number.isInteger(row.lastSpellDamage.total)||row.lastSpellDamage.total<0||row.lastSpellDamage.total>2000||!["hit","critical","miss","failure","success","damage"].includes(row.lastSpellDamage.outcome)||![null,"ray","beam"].includes(row.lastSpellDamage.per)||!Number.isInteger(row.lastSpellDamage.rerolled)||row.lastSpellDamage.rerolled<0||row.lastSpellDamage.rerolled>10))||(row.arcaneDeflectionUntil!==undefined&&(!Number.isInteger(row.arcaneDeflectionUntil)||row.arcaneDeflectionUntil<row.round||row.arcaneDeflectionUntil>Math.min(999999,row.round+1)))||(row.dashAction&&!row.action)||(row.bonusDash&&!row.bonus)||(row.chargerShove!==undefined&&(!row.bonus||!row.dashAction||!["push","prone","failure"].includes(row.chargerShove?.outcome)||!Number.isFinite(row.chargerShove?.pushed)||row.chargerShove.pushed<0||row.chargerShove.pushed>3||!Number.isFinite(row.chargerShove?.straightDistance)||row.chargerShove.straightDistance<0||row.chargerShove.outcome!=="push"&&row.chargerShove.pushed!==0||row.chargerShove.straightDistance<3&&row.chargerShove.outcome==="push"&&row.chargerShove.pushed!==1.5))||(row.extraAction&&!row.surgeUsed)||(row.attackActions!==undefined&&(!Number.isInteger(row.attackActions)||row.attackActions<1||row.attackActions>2||!row.attackAction)))throw Error("Stato del turno non riconosciuto: non sarà sovrascritto.");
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
export function actionBlock(attrs,kind,{spell=false,cantrip=false,spendsSlot=false,reactionOutside=false,ruleset="2014"}={}){
 if(!kinds.includes(kind))return "Tempo di lancio non riconosciuto.";
 const turn=turnState(attrs);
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
 const row={...current,[kind]:true};
 if(kind==="action"&&current.action){if(current.extraAction&&!current.extraActionNoMagic||current.extraAction&&!options.spell)row.extraAction=false;else if(current.wildExtraAction)row.wildExtraAction=false;else if(current.extraAction)row.extraAction=false;}
 if(options.spell&&!(kind==="reaction"&&options.reactionOutside)){
  if(kind==="bonus")row.bonusSpell=true;
  else if(!(kind==="action"&&options.cantrip))row.otherSpell=true;
  if(options.spendsSlot)row.slotSpell=true;
 }
 return {turno_gioco:row};
}
export function advanceTurn(attrs){
 const current=turnState(attrs);
 if(current.round>=999999)throw Error("Limite dei turni raggiunto.");
 const next=empty(current.round+1);if(current.arcaneDeflectionUntil>=next.round)next.arcaneDeflectionUntil=current.arcaneDeflectionUntil;
 const panache=current.panacheTargets?.filter(t=>t.expiresRound>next.round);if(panache?.length)next.panacheTargets=panache;
 return {turno_gioco:next};
}
export function resetTurnAfterRest(attrs){
 // A rest begins a new period of play; do not overwrite malformed legacy data.
 return attrs.turno_gioco==null?{}:{turno_gioco:empty(turnState(attrs).round)};
}

export function grantExtraAction(attrs,noMagic=false){
 const t=turnState(attrs);if(t.surgeUsed)throw Error("Azione Impetuosa già utilizzata nel turno.");
 return {turno_gioco:{...t,surgeUsed:true,extraAction:true,extraActionNoMagic:Boolean(noMagic)}};
}

export function recordAttackAction(attrs,unarmed=false){
 const patch=consumeTurnAction(attrs,"action");
 return {turno_gioco:{...patch.turno_gioco,attackAction:true,unarmedAttack:Boolean(unarmed)||Boolean(turnState(attrs).unarmedAttack)}};
}

export function recordDashAction(a){const patch=consumeTurnAction(a,"action");return {turno_gioco:{...patch.turno_gioco,dashAction:true}};}
