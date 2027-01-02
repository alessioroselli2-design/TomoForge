import {scribesDamagePlan,validScribeDamageRecord} from "./scribesRules";
import {elementalAdeptLearned} from "./abilityAdvance";
import {reviewedSpellCandidates,verifiedSpellMechanics} from "./verifiedSpellMechanics";
import {gameRuleset} from "./turnActions";
import {knownMetamagic} from "./advancedClassRules";
import {effectiveAbilityModifier,metamagicCharismaCap} from "./effectiveAbility";
import {spellClassCandidates} from "./classFeatures";
import {evoker,reviewedEvocation,overchannelCastingPlan} from "./evocationRules";
import {wildSurgeActive} from "./wildSorcery";
import {normalizeRuleName as norm} from "./transformationState";

const integer=(v,min,max)=>["number","string"].includes(typeof v)&&String(v).trim()!==""&&Number.isInteger(Number(v))&&Number(v)>=min&&Number(v)<=max;
const number=v=>["number","string"].includes(typeof v)&&String(v).trim()!==""&&Number.isFinite(Number(v));
const text=v=>typeof v==="string"&&v.trim().length>0&&v.trim().length<=100;
const defenses=["normal","resistant","immune","vulnerable"];
// Owner PHB 2014 p.228: three simultaneous 1d4+1 force darts, +1 per
// higher slot. No attack roll or save. Never trust a personal card profile.
export function verifiedMagicMissile(card,catalog){
 const c=verifiedSpellMechanics(card,catalog),v=c?.attributes,p=v?.magic_missile_verified;
 return reviewedSpellCandidates(card,catalog).length>0&&["dardo incantato","magic missile"].includes(norm(c?.name))&&Number(v?.livello)===1&&p?.base===3&&p?.up===1&&p?.sides===4&&p?.fixed===1&&p?.rangeMeters===36&&p?.simultaneous===true&&Array.isArray(v?.tipi_danno)&&v.tipi_danno.map(norm).join()==="forza"?c:null;
}
export function magicMissilePlan(a,card,slotLevel,options={}){
 const c=verifiedMagicMissile(card,options.catalog),refs=options.sourceRefs;
 if(gameRuleset(a,refs)!=="2014"||!c||!integer(slotLevel,1,9))return null;
 const distant=options.metamagic==="distant"&&knownMetamagic(a,refs).includes("distant"),empowered=options.empowered===true||options.metamagic==="empowered";
 const casters=spellClassCandidates(a,c,1,options).filter(r=>r.maxKnownLevel>=1),choice=options.magicMissiles?.caster||options.overchannelCaster||options.evocationCaster||options.wildCaster||options.scribesDamage?.caster||"",caster=choice?casters.find(r=>r.id===choice):casters.length===1?casters[0]:null;
 const evocation=evoker(a,refs)?.level>=10&&reviewedEvocation(c,options.catalog)&&casters.some(r=>r.id==="wizard"),bonus=evocation&&caster?.id==="wizard"?effectiveAbilityModifier(a,"int",options.dynamic):0;
 let scribe=null,scribeError="";
 try{scribe=scribesDamagePlan(a,card,slotLevel,options);if(scribe&&(scribe.mode!=="missile"||scribe.from!=="forza"||caster?.id!=="wizard"))throw Error("Libro Risvegliato: scegli il lancio da Mago per i dardi.");}catch(e){scribeError=e.message;}
 const overchannel=overchannelCastingPlan(a,c,Number(slotLevel),options),saturation=options.overchannel===true&&overchannel?.validCaster&&caster?.id==="wizard";
 const damageType=scribe&&!scribeError?scribe.type:"forza",elementalAdept=gameRuleset(a,refs)==="2014"&&elementalAdeptLearned(a).includes(damageType);
 return {count:Number(slotLevel)+2,slotLevel:Number(slotLevel),range:distant?72:36,empowered,maximized:Boolean(wildSurgeActive(a,"maximize",refs)||saturation),overchannel,casters,caster:caster?.id??null,evocation:Boolean(evocation),evocationBonus:bonus===null?null:Math.max(0,bonus),needsCaster:Boolean(evocation&&!caster),charisma:metamagicCharismaCap(a,options.dynamic),damageType,elementalAdept,scribe,scribeError};
}
const actualDamage=(raw,defense,shield,adept=false)=>shield||defense==="immune"?0:defense==="resistant"&&!adept?Math.floor(raw/2):defense==="vulnerable"?raw*2:raw;
// Separate the actual table's damage-die convention from target allocation.
// PHB p.196 requires a shared damage roll for simultaneous multiple targets;
// for a sole target record the actual shared die or separately rolled dice.
// Do not infer the number of concentration/death saves from the damage log.
export function resolveMagicMissiles(a,card,slotLevel,options={}){
 const input=options.magicMissiles;
 if(input==null){if(options.overchannel&&verifiedMagicMissile(card,options.catalog))throw Error("Saturazione Magica: assegna i dardi effettivi.");if(options.warCaster&&verifiedMagicMissile(card,options.catalog))throw Error("Dardo Incantato: assegna tutti i dardi alla creatura che provoca la reazione.");return null;}
 const p=magicMissilePlan(a,card,slotLevel,options);
 if(!p||!input||typeof input!=="object"||Array.isArray(input)||options.invocation||options.ritual||options.arcanum||options.specialCast||options.damageOutcome||options.eldritchBeams||options.scorchingRays||options.spellAugment||options.spiritFocus||options.artificerFocus||options.harvest||options.wildBombardment||options.hexTarget||options.signCurseSpellTarget||options.powerSurgeSpell||options.metamagic==="twinned"||options.metamagic==="seeking"||options.seeking)throw Error("Dardo Incantato: usa un lancio ordinario, senza un secondo calcolo o modificatori non verificati per i dardi.");
 if(p.scribeError)throw Error(p.scribeError);
 if(options.overchannel&&(!p.overchannel?.validCaster||p.caster!=="wizard"||!p.maximized))throw Error("Saturazione Magica: Dardo Incantato da Mago con slot dal 1° al 5° livello.");
 const rows=input.targets;
 if(!Array.isArray(rows)||!rows.length||rows.length>p.count||rows.some(r=>!r||!text(r.name)||!number(r.distance)||Number(r.distance)<0||Number(r.distance)>p.range||r.visible!==true||r.totalCover!==false||typeof r.shield!=="boolean"||!defenses.includes(r.defense)||!integer(r.darts,1,p.count))||new Set(rows.map(r=>norm(r.name))).size!==rows.length||rows.reduce((n,r)=>n+Number(r.darts),0)!==p.count)throw Error("Dardo Incantato: assegna esattamente "+p.count+" dardi a creature distinte, visibili e senza copertura totale entro "+p.range+" m.");
 if(options.warCaster&&(rows.length!==1||norm(rows[0].name)!==norm(options.warCaster.target)||Number(rows[0].distance)!==Number(options.warCaster.distance)))throw Error("Incantatore da Guerra: tutti i dardi devono colpire soltanto la creatura che provoca la reazione.");
 if(p.needsCaster||p.evocationBonus===null||input.caster&&!p.casters.some(c=>c.id===input.caster)||input.caster&&options.wildCaster&&input.caster!==options.wildCaster||input.caster&&options.evocationCaster&&input.caster!==options.evocationCaster)throw Error("Dardo Incantato: scegli la classe effettiva del lancio e attendi l’Intelligenza effettiva.");
 const mode=input.mode??"shared";
 if(!["shared","individual"].includes(mode)||rows.length>1&&mode!=="shared")throw Error("Con più creature colpite simultaneamente, usa un unico tiro di danno condiviso.");
 const blocked=rows.every(r=>r.shield||r.defense==="immune"),count=blocked?0:mode==="shared"?1:p.count;
 const rawRolls=input.rolls??[],rolls=(p.maximized||blocked)&&Array.isArray(rawRolls)&&rawRolls.every(v=>String(v??"").trim()==="")?[]:rawRolls,rerolls=input.rerolls??{};
 if(!Array.isArray(rolls)||rolls.length!==(p.maximized?0:count)||rolls.some(v=>!integer(v,1,4))||!rerolls||typeof rerolls!=="object"||Array.isArray(rerolls))throw Error("Dardo Incantato: registra "+(p.maximized?"nessun dado, danno massimizzato":count+" risultato/i d4 effettivi")+".");
 const keys=Object.keys(rerolls).filter(k=>String(rerolls[k]??"").trim()!=="");
 if(keys.some(k=>!/^\d+$/.test(k)||!integer(k,0,count-1)||String(Number(k))!==k||!integer(rerolls[k],1,4))||keys.length&&!p.empowered||p.empowered&&(!knownMetamagic(a,options.sourceRefs).includes("empowered")||p.maximized||blocked||!p.charisma||!keys.length||keys.length>p.charisma))throw Error("Incantesimo Potenziato: registra i nuovi d4 effettivi entro il limite del Carisma, senza ritirare dadi massimizzati o annullati.");
 const original=p.maximized?Array(count).fill(4):rolls.map(Number),final=original.map((v,i)=>keys.includes(String(i))?Number(rerolls[i]):v);
 const evocationIndex=p.evocationBonus>0&&count>0?Number(input.bonusIndex??0):null;
 if(evocationIndex!==null&&!integer(evocationIndex,0,count-1))throw Error("Invocazione Potente: scegli un singolo tiro di danno effettivo.");
 const actualDie=v=>p.elementalAdept&&v===1?2:v;
 const per=Array.from({length:p.count},(_,i)=>blocked?0:actualDie(final[mode==="shared"?0:i])+1+(evocationIndex===(mode==="shared"?0:i)?p.evocationBonus:0));
 let offset=0;const results=rows.map(r=>{const darts=Number(r.darts),dartDamage=per.slice(offset,offset+darts);offset+=darts;const raw=dartDamage.reduce((n,v)=>n+v,0);return {name:r.name.trim(),distance:Number(r.distance),darts,shield:r.shield,defense:r.defense,dartDamage,raw,damage:actualDamage(raw,r.defense,r.shield,p.elementalAdept)};});
 return {slotLevel:p.slotLevel,range:p.range,count:p.count,mode,original,final,rerolled:keys.length,maximized:p.maximized,evocationBonus:evocationIndex===null?0:p.evocationBonus,evocationIndex,results,total:results.reduce((n,r)=>n+r.damage,0),...(p.scribe?{damageType:p.damageType,scribesDamage:p.scribe}:{}),...(p.elementalAdept?{elementalAdept:true}:{})};
}

export function validMagicMissileRecord(v){
 if(!v||typeof v.castId!=="string"||!v.castId||v.castId.length>200||!integer(v.slotLevel,1,9)||v.count!==v.slotLevel+2||![36,72].includes(v.range)||!["shared","individual"].includes(v.mode)||typeof v.maximized!=="boolean"||!Array.isArray(v.results)||!v.results.length||v.results.length>v.count||v.results.length>1&&v.mode!=="shared"||new Set(v.results.map(r=>norm(r?.name))).size!==v.results.length)return false;
 const damageType=v.damageType??"forza",adept=v.elementalAdept===true;
 if(v.scribesDamage!==undefined?(!validScribeDamageRecord(v.scribesDamage,v.slotLevel,"missile")||v.scribesDamage.from!=="forza"||v.scribesDamage.type!==damageType):damageType!=="forza")return false;
 if(v.elementalAdept!==undefined&&(v.elementalAdept!==true||!["acido","freddo","fuoco","fulmine","tuono"].includes(damageType)))return false;
 const rows=v.results,blocked=rows.every(r=>r?.shield||r?.defense==="immune"),expected=blocked?0:v.mode==="shared"?1:v.count;
 if(!Array.isArray(v.original)||!Array.isArray(v.final)||v.original.length!==expected||v.final.length!==expected||[...v.original,...v.final].some(n=>typeof n!=="number"||!integer(n,1,4))||!integer(v.rerolled,0,expected)||v.final.filter((n,i)=>n!==v.original[i]).length>v.rerolled||v.maximized&&(v.rerolled!==0||v.original.some(n=>n!==4))||!integer(v.evocationBonus,0,10)||v.evocationBonus>0&&!integer(v.evocationIndex,0,expected-1)||v.evocationBonus===0&&v.evocationIndex!==null)return false;
 let offset=0;
 for(const row of rows){if(!row||!text(row.name)||typeof row.distance!=="number"||!number(row.distance)||row.distance<0||row.distance>v.range||!integer(row.darts,1,v.count)||typeof row.shield!=="boolean"||!defenses.includes(row.defense)||!Array.isArray(row.dartDamage)||row.dartDamage.length!==row.darts)return false;const dice=row.dartDamage;for(let i=0;i<dice.length;i++){const index=v.mode==="shared"?0:offset+i;const n=blocked?0:(adept&&v.final[index]===1?2:v.final[index])+1+(v.evocationIndex===index?v.evocationBonus:0);if(dice[i]!==n)return false;}offset+=row.darts;const raw=dice.reduce((n,x)=>n+x,0);if(row.raw!==raw||row.damage!==actualDamage(raw,row.defense,row.shield,adept))return false;}
 return offset===v.count&&v.total===rows.reduce((n,r)=>n+r.damage,0);
}
