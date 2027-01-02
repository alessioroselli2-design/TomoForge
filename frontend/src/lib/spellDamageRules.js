import {metamagicCharismaCap} from "./effectiveAbility";
import {poisonerKnown} from "./tableCombatFeats";
import {flegestoTalent} from "./flegestoRules";
import {foeSlayerPlan} from "./rangerFoeSlayer";
import {monkStunnedSaveInfo,monkStunnedSavePlan} from "./monkStunRules";
import {scribesDamagePlan} from "./scribesRules";
import {agonizingBeamBonus} from "./warlockInvocations";
import {spiritFocusBonus} from "./spiritsBard";
import {wildfireBondBonus} from "./wildfireDruid";
import {wildSurgeActive,wildBombardment} from "./wildSorcery";
import {dragonAffinityPlan} from "./sorcererOrigins";
import {graveTouchAvailable,graveTouchPlan} from "./undeadPatrons";
import {genieWrath} from "./geniePatron";
import {alchemicalBonus,firearmBonus} from "./artificerSpecialties";
import {destructiveWrathPlan} from "./tempestCleric";
import {coronaSpellPlan,coronaSavingThrow} from "./clericNatureLight";
import {inescapableDestruction} from "./deathCleric";
import {clericPotentCantrip} from "./clericDomainRules";
import {radiantSoulBonus} from "./celestialPatron";
import {hexCurseBonus,hexCurseMatches} from "./hexblade";
import {transmutableDamageTypes} from "./metamagicOptions";
import {knownMetamagic} from "./advancedClassRules";
import {elementalAdeptLearned} from "./abilityAdvance";
import {gameRuleset} from "./turnActions";
import {normalizeRuleName as norm} from "./transformationState";
import {potentCantrip,empoweredEvocationPlan,overchannelPlan} from "./evocationRules";
// Factual dice profiles are projected by the verified owner spell catalogue.
// A DM provides a target's actual save/attack outcome; we calculate the dice,
// critical, half damage, spending and limited rerolls without guessing it.
const integer=(v,min,max)=>["number","string"].includes(typeof v)&&String(v).trim()!==""&&Number.isInteger(Number(v))&&Number(v)>=min&&Number(v)<=max;
// A verified War Caster opportunity spell uses its actual reaction timing,
// not the printed action casting time. The cast itself validates the trigger.
const damageOutsideTurn=(card,input)=>input.reactionOutside===true&&(Boolean(input.warCaster)||/reazione|reaction/.test(norm(card?.attributes?.tempo_lancio)));
const levelOf=card=>{const s=String(card?.attributes?.livello??"").trim().toLowerCase();const m=s.match(/^([0-9])(?:\s*°)?(?:\s*livello)?$/);return s==="trucchetto"?0:m?Number(m[1]):null;};
export function spellDamagePlan(a,card,slotLevel,input={}){
 const row=card?.attributes?.danno_dadi_verificati,base=levelOf(card),total=Number(a.livello);
 if(!row||base===null||!integer(slotLevel,base,9)||!integer(total,1,20)||!integer(row.count,1,40)||![4,6,8,10,12].includes(row.sides)||!integer(row.up,0,4)||!integer(row.fixed,0,100)||!["attack","save","direct"].includes(row.mode)||row.mode==="save"&&!["half","none"].includes(row.saveSuccess)||row.per&&!["beam","ray"].includes(row.per))return null;
 const scale=base===0&&!row.per?1+(total>=5?1:0)+(total>=11?1:0)+(total>=17?1:0):1;
 let count=row.count*scale+(base>0?row.up*(Number(slotLevel)-base):0);let outcome=input.damageOutcome??"";const outside=damageOutsideTurn(card,input);
 const cursed=hexCurseMatches(a,input.hexTarget,input.sourceRefs);
 let hexError=input.hexTarget&&!cursed?"Il bersaglio indicato non è quello maledetto.":"";
 if(cursed&&row.mode==="attack"&&String(input.hexNatural??"").trim()!==""){const n=Number(input.hexNatural);if(!integer(n,1,20))hexError="Registra il d20 effettivo contro la creatura maledetta.";else if(n===1)outcome="miss";else if(n>=19)outcome="critical";else if(outcome==="critical"&&!input.assassinSpell)hexError="Il d20 non è un critico della Maledizione.";}
 const stunnedSaveInfo=monkStunnedSaveInfo(a,card,input);let stunnedSave=null,stunnedSaveError="";try{stunnedSave=monkStunnedSavePlan(a,card,input);if(stunnedSave)outcome=stunnedSave.outcome;}catch(e){stunnedSaveError=e.message;}
 const valid=row.mode==="attack"?["hit","critical","miss"]:row.mode==="save"?["failure","success"]:["damage"];
 const perCount=row.per==="beam"?1+(total>=5?1:0)+(total>=11?1:0)+(total>=17?1:0):row.per==="ray"?3+Number(slotLevel)-base:1;
 const clericPotent=clericPotentCantrip(a,card,base,input);
 const potent=potentCantrip(a,card,row,input),empowered=empoweredEvocationPlan(a,card,row,perCount,input);
 const overchannel=overchannelPlan(a,card,Number(slotLevel),row,perCount,input);
 const types=Array.isArray(card.attributes.tipi_danno)?[...new Set(card.attributes.tipi_danno.map(norm))]:[];
 let damageType=types.length===1?types[0]:null,scribeDamage=null,scribeError="";
 try{scribeDamage=scribesDamagePlan(a,card,slotLevel,input);if(scribeDamage)damageType=scribeDamage.type;}catch(e){scribeError=e.message;}
 // A mixed-type dice profile cannot attribute every die to the chosen type.
 // Transmuted Spell requires the separate verified metamagic path; do not
 // apply the original type when a different actual type is chosen.
 if(input.metamagic==="transmuted"){
  const to=norm(input.transmuteTo),from=norm(input.transmuteFrom||damageType);
  damageType=damageType&&from===damageType&&to!==from&&transmutableDamageTypes.includes(from)&&transmutableDamageTypes.includes(to)&&knownMetamagic(a,input.sourceRefs).includes("transmuted")?to:null;
 }
 let graveTouch=null,graveError="";
 if(input.graveTouch&&outcome!=="miss"&&outcome!==""){try{graveTouch=graveTouchPlan(a,{selected:true,outcome,outside,die:row.sides,creature:input.targetCreature!==false,conflicting:row.mode!=="attack"||!damageType||input.metamagic==="transmuted"},input.sourceRefs);damageType=graveTouch.type;if(graveTouch.extraDice)count+=graveTouch.extraDice/(outcome==="critical"?2:1);}catch(e){graveError=e.message;}}
 const dragonAffinity=dragonAffinityPlan(a,card,damageType,input);
 const coronaPlan=coronaSpellPlan(a,card,damageType,input);let corona=null,coronaError="";try{corona=coronaSavingThrow(a,card,damageType,input);if(corona)outcome=corona.outcome;}catch(e){coronaError=e.message;}
 const necrotic=inescapableDestruction(a,card,base,damageType,input);
 const radiant=damageType?radiantSoulBonus(a,damageType,input.sourceRefs,input.dynamic):null;
 const element=gameRuleset(a,input.sourceRefs)==="2014"&&elementalAdeptLearned(a).includes(damageType)?damageType:null;
 const destructive=destructiveWrathPlan(a,card,damageType,input);
 const alchemical=["acido","fuoco","necrotico","veleno"].includes(damageType)?alchemicalBonus(a,card,base,input):null,firearm=firearmBonus(a,card,base,input);
 const tempestMaximized=input.destructiveWrath===true&&destructive?.pool.available>0;
 const wildMaximized=wildSurgeActive(a,"maximize",input.sourceRefs),maximized=input.overchannel===true&&overchannel?.validCaster===true||tempestMaximized||wildMaximized;
 const saveSuccess=potent?"half":row.saveSuccess;
 const agonizing=row.per==="beam"?agonizingBeamBonus(a,card,input.sourceRefs,input.dynamic):0;
 const noDamage=outcome==="miss"||outcome==="success"&&saveSuccess==="none";
 const flamesReroll=flegestoTalent(a,input.sourceRefs)&&damageType==="fuoco"&&!maximized&&!noDamage;
 return {...row,flamesReroll,stunnedSaveInfo,stunnedSave,stunnedSaveError,scribeDamage,scribeError,agonizing,wildMaximized,dragonAffinity,graveTouch,graveError,graveAvailable:row.mode==="attack"&&graveTouchAvailable(a,input.sourceRefs)&&Boolean(damageType)&&!outside,alchemical,firearm,destructive,tempestMaximized,coronaPlan,corona,coronaError,damageType,necrotic,clericPotent,saveSuccess,base,slotLevel:Number(slotLevel),outcomes:valid,outcome,count:noDamage?0:count*(outcome==="critical"&&row.mode==="attack"?2:1),noDamage,baseCount:count,perCount,potent,empowered,overchannel,maximized,elementalAdept:element,poisonResistance:poisonerKnown(a,input.sourceRefs)&&damageType==="veleno",hexBonus:cursed?hexCurseBonus(a,input.hexTarget,input.sourceRefs):0,hexError,radiantSoul:radiant};
}
export function resolveSpellDamage(a,card,slotLevel,input={}){
 const p=spellDamagePlan(a,card,slotLevel,input);
 if(input.monkStunnedSave&&!p)throw Error("TS automatico non disponibile per questo incantesimo.");
 if(p?.stunnedSaveError)throw Error(p.stunnedSaveError);
 if(p?.scribeError)throw Error(p.scribeError);
 if(p?.hexError)throw Error(p.hexError);
 if(p?.graveError)throw Error(p.graveError);
 if(p?.coronaError)throw Error(p.coronaError);
 if(input.radiantSoul===true&&(p?.radiantSoul==null||typeof input.radiantTarget!=="string"||!input.radiantTarget.trim()||input.radiantTarget.length>100))throw Error("Anima Radiosa richiede un bersaglio effettivo di un incantesimo da fuoco o radioso verificato.");
 if(!p||!p.outcomes.includes(p.outcome))throw Error("Scegli l’esito effettivo del tiro per colpire o del tiro salvezza.");
 if(input.destructiveWrath&&(!p.tempestMaximized||p.noDamage||input.overchannel||p.wildMaximized))throw Error("Ira Distruttiva: un tiro effettivo di danno da fulmine o tuono, Incanalare Divinità disponibile; non combinare massimizzazioni.");
 if(input.overchannel&&(!p.maximized||p.wildMaximized))throw Error("Saturazione Magica richiede un incantesimo da Mago verificato, di livello effettivo 1–5, con un singolo calcolo di danno istantaneo.");
 if(!p.noDamage&&p.necrotic&&!p.necrotic.valid)throw Error("Distruzione Inevitabile: scegli la classe effettiva del lancio.");
 if(!p.noDamage&&p.clericPotent&&!p.clericPotent.valid)throw Error("Incantesimi Potenti: scegli la classe effettiva del trucchetto e verifica la Saggezza.");
 if(!p.noDamage&&p.empowered&&(!p.empowered.valid||p.empowered.needsCaster))throw Error("Invocazione Potente: indica la classe effettiva del lancio e verifica l’Intelligenza.");
 let specialtyBonus=0,spellFocusDie=false;
 const adeptDie=v=>p.elementalAdept&&v===1?2:v;
 if(input.spiritFocus?.kind==="damage"){if(p.noDamage||input.artificerFocus)throw Error("Focus Spirituale richiede un singolo tiro effettivo di danno da Bardo.");specialtyBonus=spiritFocusBonus(a,card,input,"damage");spellFocusDie=true;}
 if(input.artificerFocus==="alchemist"){if(!p.alchemical?.valid||p.noDamage||input.artificerFocusCaster&&input.artificerFocusCaster!=="artificer")throw Error("Sapiente Alchemico: scegli un singolo tiro di danno consentito con gli strumenti come focus e la classe Artefice.");specialtyBonus=p.alchemical.bonus;}
 if(input.artificerFocus==="firearm"){const die=Number(input.firearmRoll);if(p.firearm?.selected!=="artificer"||p.noDamage||!integer(die,1,8))throw Error("Arma da Fuoco Arcana: seleziona il focus inciso e il d8 effettivo del lancio da Artefice.");specialtyBonus=die;spellFocusDie=true;}
 const empowered=input.metamagic==="empowered"||input.empowered===true,rolls=input.damageRolls??{},rerolls=input.damageRerolls??{};
 if(p.maximized&&(empowered||Object.values(rolls).some(v=>String(v??"").trim()!=="")||Object.values(rerolls).some(v=>String(v??"").trim()!=="")))throw Error("Usa i valori massimi: non tirare né ritirare questi dadi di danno.");
 const values=Array.from({length:p.count},(_,i)=>p.maximized?p.sides:rolls[i]);
 if(values.some(v=>!integer(v,1,p.sides))||Object.keys(rolls).some(k=>String(rolls[k]??"").trim()!==""&&(!/^\d+$/.test(k)||String(Number(k))!==k||Number(k)>=p.count)))throw Error("Registra tutti i risultati dei "+p.count+"d"+p.sides+".");
 const keys=Object.keys(rerolls).filter(k=>String(rerolls[k]??"").trim()!=="");
 const cha=metamagicCharismaCap(a,input.dynamic);
 if(keys.some(k=>!/^\d+$/.test(k)||String(Number(k))!==k||Number(k)>=p.count||!integer(rerolls[k],1,p.sides))||keys.length&&!empowered||empowered&&(!cha||keys.length===0||keys.length>cha))throw Error("Incantesimo Potenziato richiede da uno a "+(cha??"modificatore di Carisma (minimo uno)")+" dadi ritirati validi. Usa i nuovi risultati.");
 const afterEmpowered=values.map((v,i)=>keys.includes(String(i))?Number(rerolls[i]):Number(v));
 const fire=input.flamesRerolls??{};if(!fire||typeof fire!=="object"||Array.isArray(fire))throw Error("Registro ritiri Fiamme di Flegesto non riconosciuto.");
 const fireKeys=Object.keys(fire).filter(k=>String(fire[k]??"").trim()!=="");
 if(fireKeys.length&&(!p.flamesReroll||fireKeys.some(k=>!/^\d+$/.test(k)||String(Number(k))!==k||Number(k)>=p.count||afterEmpowered[Number(k)]!==1||!integer(fire[k],1,p.sides))))throw Error("Fiamme di Flegesto: ritira soltanto i risultati di 1 dei dadi da fuoco effettivi e usa i nuovi risultati.");
 const final=afterEmpowered.map((v,i)=>fireKeys.includes(String(i))?Number(fire[i]):v),adjusted=final.map(v=>p.elementalAdept&&v===1?2:v);
 let bombardment=null;
 if(input.wildBombardment){if(damageOutsideTurn(card,input)&&!String(input.wildBombardment.turnOwner??"").trim())throw Error("Indica la creatura nel cui turno avviene il danno.");if(p.noDamage||p.maximized)throw Error("Bombardamento Magico richiede un dado effettivamente tirato al massimo su un singolo calcolo.");bombardment=wildBombardment(a,{rolls:final,sides:p.sides,extra:input.wildBombardment.extra,turnOwner:damageOutsideTurn(card,input)?input.wildBombardment.turnOwner:"self"},input.sourceRefs);}
 const flameRaw=wildfireBondBonus(a,card,slotLevel,input,"damage"),bombardmentRaw=bombardment?.extra??0;
 // Elemental Adept treats each 1 on a die rolled as part of this actual
 // spell's damage roll as 2, including verified extra damage dice.
 // Flat modifiers (e.g. INT from Alchemical Savant) are never dice.
 const additionalAdjusted=!p.noDamage&&p.elementalAdept?{
  ...(spellFocusDie&&specialtyBonus===1?{focus:1}:{}),
  ...(flameRaw===1?{wildfire:1}:{}),
  ...(bombardmentRaw===1?{bombardment:1}:{})
 }:{};
 const flameBonus=adeptDie(flameRaw),bombardmentBonus=adeptDie(bombardmentRaw),focusBonus=spellFocusDie?adeptDie(specialtyBonus):specialtyBonus;
 let foeSlayerDamage=0;
 if(input.spellAugment?.foeSlayer?.mode==="damage"){
  if(p.mode!=="attack"||p.perCount!==1||p.noDamage||input.splitEnchantment||input.eldritchBeams)throw Error("Sterminatore di Nemici: singolo tiro effettivo di danno da attacco.");
  const v=input.spellAugment;
  foeSlayerDamage=foeSlayerPlan(a,{...v.foeSlayer,target:v.target},{target:v.target,creature:v.targetCreature!==false,outcome:p.outcome,outside:damageOutsideTurn(card,input)},input.sourceRefs).bonus;
 }
 const sum=p.noDamage?0:adjusted.reduce((n,v)=>n+v,0)+bombardmentBonus+flameBonus+foeSlayerDamage+p.fixed+p.agonizing+(p.empowered?.bonus??0)+(p.clericPotent?.bonus??0)+p.hexBonus+(input.radiantSoul===true?p.radiantSoul:0)+focusBonus+(p.dragonAffinity&&!p.dragonAffinity.decline?p.dragonAffinity.bonus:0);
 let total=Math.max(0,p.outcome==="success"&&p.saveSuccess==="half"?Math.floor(sum/2):sum);
 const defense=input.elementalTargetDefense??"";
 if(defense&&!["normal","resistant","immune","vulnerable"].includes(defense)||defense&&!p.elementalAdept&&!p.poisonResistance)throw Error("Difesa elementale non verificata per questo lancio.");
 if(defense==="immune")total=0;else if(defense==="vulnerable")total*=2;
 const deathDefense=input.deathTargetDefense??"";
 if(deathDefense&&(!p.necrotic||!["normal","resistant","immune","vulnerable"].includes(deathDefense)))throw Error("Difesa necrotica non verificata per questo lancio.");
 if(deathDefense==="immune")total=0;else if(deathDefense==="vulnerable")total*=2;else if(deathDefense==="resistant"&&!p.necrotic.ignore)total=Math.floor(total/2);
 const wrath=p.mode==="attack"?genieWrath(a,{outcome:p.outcome,outside:damageOutsideTurn(card,input),decline:input.genieWrathDecline===true},input.sourceRefs):null;
 return {total,...(p.stunnedSave?{monkStunnedSave:p.stunnedSave}:{}),...(foeSlayerDamage?{foeSlayerDamage}:{}),...(p.agonizing&&!p.noDamage?{agonizing:p.agonizing}:{}),...(flameBonus&&!p.noDamage?{wildfireBond:flameBonus}:{}),...(bombardment?{wildBombardment:{extra:bombardmentBonus,state:bombardment.patch.magia_selvaggia_stregone_gioco.lastBombardment,turns:bombardment.patch.magia_selvaggia_stregone_gioco.bombardmentTurns}}:{}),...(p.graveTouch?{graveTouch:p.graveTouch}:{}),...(wrath?{genieWrath:wrath}:{}),...(p.tempestMaximized?{destructiveWrath:true}:{}),...(p.corona?{corona:p.corona}:{}),damageType:p.damageType,count:p.count,sides:p.sides,original:values.map(Number),final,rerolled:keys.length,...(fireKeys.length?{flamesRerolled:fireKeys.length}:{}),outcome:p.outcome,per:p.per??null,half:p.outcome==="success"&&p.saveSuccess==="half",...(p.necrotic?{necroticResistanceIgnored:p.necrotic.ignore&&deathDefense==="resistant"}:{}),...(p.hexBonus?{hexBonus:p.hexBonus}:{}),...(p.poisonResistance?{poisonResistance:true,resistanceIgnored:defense==="resistant",targetDefense:defense||null}:{}),...(p.elementalAdept?{elementalAdept:p.elementalAdept,adjusted,onesAdjusted:final.filter(v=>v===1).length+Object.keys(additionalAdjusted).length,...(Object.keys(additionalAdjusted).length?{additionalAdeptDice:additionalAdjusted}:{}),resistanceIgnored:defense==="resistant",targetDefense:defense||null}:{})};
}
