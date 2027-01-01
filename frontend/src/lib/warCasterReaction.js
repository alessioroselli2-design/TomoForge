import {verifiedMagicMissile} from "./magicMissileRules";
import {hasAdvanceFeat} from "./abilityAdvance";
import {knownMetamagic} from "./advancedClassRules";
import {spellSniperInfo} from "./spellSniperRules";
import {gameRuleset} from "./turnActions";
import {equipmentState} from "./characterEquipment";
import {ownedWeapons,isWeaponMelee} from "./classPlayCatalog";
import {pactBlade} from "./warlockPacts";
import {giantReach} from "./giantBarbarian";
import {gameClassContexts} from "./classFeatures";
import {reviewedSpellCandidates,verifiedSpellMechanics} from "./verifiedSpellMechanics";
import {normalizeRuleName as norm} from "./transformationState";

const finite=v=>["string","number"].includes(typeof v)&&String(v).trim()!==""&&Number.isFinite(Number(v));
const levelOf=c=>{const s=String(c?.attributes?.livello??"").trim();return /^\d$/.test(s)?Number(s):norm(s)==="trucchetto"?0:null;};
const targetName=v=>typeof v==="string"&&v.trim()&&v.trim().length<=100?v.trim():null;
const rangeOf=raw=>{
 const s=norm(raw);
 if(/^(contatto|tocco|touch)$/.test(s))return 1.5;
 const m=s.match(/^([0-9]+(?:[.,][0-9]+)?)\s*(m\b|metri?\b|ft\b|feet\b|piedi?\b)/);
 if(!m)return null;
 const n=Number(m[1].replace(",","."));return /^(ft|feet|pied)/.test(m[2])?n*0.3:n;
};
export function warCasterReachOptions(a,catalog,refs=[]){
 // Normal unarmed reach plus verified class extension. A longer weapon
 // reach must be from an actually held weapon, not just an inventory entry.
 const base=1.5+giantReach(a,refs),hands=equipmentState(a),pact=pactBlade(a,catalog,refs);
 const heldNames=[hands.main,hands.off].filter(r=>r?.type==="weapon").map(r=>norm(r.name));
 const weapons=gameClassContexts(a,refs).flatMap(c=>ownedWeapons(a,catalog,c));
 const reach=[...weapons.filter(w=>heldNames.includes(norm(w.name))),...(pact?[pact]:[])].some(w=>isWeaponMelee(w)&&/\b(portata|reach)\b/i.test(w.properties??""));
 return [...new Set([base,...(reach?[base+1.5]:[])])];
}
// PHB 2014 p.168: limit to exact reviewed single-target spell profiles.
// Other multi-target profiles (even if a player might choose only one)
// require a separate target-resolution audit; never infer from spell prose.
export function warCasterSpellOption(a,card,options={},rawTime){
 const refs=options.sourceRefs,catalog=options.catalog;
 if(gameRuleset(a,refs)!=="2014"||!hasAdvanceFeat(a,"war-caster")||rawTime?.kind!=="action"||!reviewedSpellCandidates(card,catalog).length)return null;
 const mechanics=verifiedSpellMechanics(card,catalog),v=mechanics?.attributes||{},level=levelOf(mechanics),rawRange=v.gittata??v.range,baseRange=rangeOf(rawRange),slotLevel=options.slotLevel??level;
 const distant=options.metamagic==="distant"&&knownMetamagic(a,refs).includes("distant"),touch=/^(contatto|tocco|touch)$/.test(norm(rawRange));
 // PHB p.110: actual Distant Spell changes touch to 9 m or doubles a
 // numerical range of at least 1.5 m. Spell Sniper also uses verified range.
 const sniper=spellSniperInfo(a,card,{...options,metamagic:distant?"distant":""});
 const range=sniper?.meters??(distant&&baseRange!==null&&baseRange>=1.5?(touch?9:baseRange*2):baseRange);
 const key=norm(mechanics?.name),profile=v.danno_dadi_verificati,multi=key==="deflagrazione occulta"&&level===0&&profile?.per==="beam"&&profile?.count===1&&profile?.sides===10&&profile?.mode==="attack"?"beam":key==="raggio rovente"&&level===2&&profile?.per==="ray"&&profile?.count===2&&profile?.sides===6&&profile?.mode==="attack"?"ray":verifiedMagicMissile(card,catalog)?"missile":null;
 if(level===null||!multi&&Number(v.bersagli_massimi)!==1||range===null||range<=0||!Number.isInteger(slotLevel)||slotLevel<level||!multi&&slotLevel>level&&v.bersagli_aumento_slot!==false)return null;
 const reaches=warCasterReachOptions(a,catalog,refs);
 if(!reaches.length)return null;
 return {level,range,reaches,multi,ranged:v.attacco_incantesimo==="ranged",attacks:["ranged","melee"].includes(v.attacco_incantesimo)};
}
export function warCasterTime(time,options={}){
 return options.warCaster&&time?.kind==="action"?{...time,kind:"reaction",label:"1 reazione · Incantatore da Guerra"}:time;
}
const outsideTargetFields=["spellAugment","portentSpell","assassinSpell","luckySpell","favoredSpell","duelistSpell","entropicSpell","wildSurgeSave","houndSave","eldritchSave","monkStunnedSave","metamagicSave","graveSpare","spellBulwarkBanish","signCurse","holdMonster","sculptor","distantHeal","houndSave","cosmicOmenSave","undyingSpare","holdMonsterSave","spiritGhost"];
export function warCasterReactionPlan(a,card,options={},rawTime){
 const v=options.warCaster;
 if(!v)return null;
 const p=warCasterSpellOption(a,card,options,rawTime),target=targetName(v.target),reach=finite(v.reach)?Number(v.reach):null,distance=finite(v.distance)?Number(v.distance):null;
 if(!p)throw Error("Incantatore da Guerra: serve un incantesimo verificato di un’azione con un solo bersaglio, anche al livello effettivo dello slot.");
 if(options.ritual||options.slot==="free"||options.specialCast||options.invocation||options.arcanum||options.bladesingerCantrip||options.cartomancerAce||options.orderLaw||options.graveSpare||options.pactFamiliarDelivery||options.wildCompanionDelivery||options.scribesMind||options.metamagic==="quickened"||options.metamagic==="twinned"||options.splitEnchantment||options.deathReaper||options.healTarget==="self"||options.healOther===true||options.orderVoice||options.entropicSpell)throw Error("Incantatore da Guerra: un singolo lancio ordinario sulla creatura che provoca la reazione; niente bersagli o tempi aggiuntivi.");
 if(!target||!p.reaches.includes(reach)||distance===null||distance<0||distance>reach||distance>p.range||v.hostile!==true||v.visible!==true||v.leavesReach!==true||v.ownMovement!==true||v.noTeleport!==true||typeof v.disengaged!=="boolean"||v.disengaged&&!hasAdvanceFeat(a,"sentinel")||typeof options.reactionOutside!=="boolean")throw Error("Indica la creatura ostile visibile che esce dalla portata usando il proprio movimento, azione o reazione, senza teletrasporto; Disimpegno solo con Sentinella.");
 const rays=p.multi==="beam"?options.eldritchBeams:p.multi==="ray"?options.scorchingRays:null;
 if(p.multi==="missile"){
  const rows=options.magicMissiles?.targets;
  if(!Array.isArray(rows)||rows.length!==1||norm(rows[0]?.name)!==norm(target)||!finite(rows[0].distance)||Number(rows[0].distance)!==distance||Number(rows[0].darts)!==Number(options.slotLevel??p.level)+2||options.eldritchBeams||options.scorchingRays)throw Error("Incantatore da Guerra: assegna tutti i dardi alla sola creatura che provoca la reazione.");
 }else if(p.multi){if(!Array.isArray(rays)||!rays.length||rays.some(r=>!targetName(r?.name)||norm(r.name)!==norm(target)||!finite(r.distance)||Number(r.distance)!==distance||r.targetCreature===false||r.unseenTarget===true)||p.multi==="beam"&&options.scorchingRays||p.multi==="ray"&&options.eldritchBeams)throw Error("Incantatore da Guerra: registra tutti i raggi effettivi contro la stessa creatura che provoca la reazione, alla stessa distanza.");}
 else if(options.eldritchBeams||options.scorchingRays||options.magicMissiles)throw Error("Profilo a raggi non verificato per Incantatore da Guerra.");
 const targets=[...outsideTargetFields.map(k=>options[k]?.target??options[k]?.name),options.mobileSpellTarget,options.invocationCurseTarget,options.scoutSpellTarget,options.powerSurgeTarget,options.undeadHitTarget,options.undyingHarmTarget,options.distantHealName,options.radiantTarget,options.hexTarget,options.memoryCharm?.target,options.memoryCharm?.targetName].filter(x=>typeof x==="string"&&x.trim());
 const groups=[options.sculptorStart?.targets,options.signCurse?.targets,options.shroudTargets,options.supportTargets,options.travelTargets,options.redemptionTargets].filter(Array.isArray);
 if(targets.some(t=>norm(t)!==norm(target))||groups.some(rows=>rows.some(r=>typeof r==="string"?norm(r)!==norm(target):r?.self===true||norm(r?.name??r?.target)!==norm(target)))||options.spellAugment?.targetCreature===false||options.spellAugment?.unseenTarget===true)throw Error("L’incantesimo deve bersagliare soltanto la creatura che provoca l’attacco di opportunità.");
 if(options.spellAugment?.distance!==undefined&&String(options.spellAugment.distance??"").trim()!==""&&(!finite(options.spellAugment.distance)||Number(options.spellAugment.distance)!==distance))throw Error("La distanza del tiro deve corrispondere alla distanza della creatura che provoca la reazione.");
 if(p.ranged&&distance<=1.5&&(typeof v.targetSeesYou!=="boolean"||typeof v.targetIncapacitated!=="boolean"))throw Error("Per l’attacco a distanza entro 1,5 m indica se la creatura ti vede e se è incapacitata.");
 return {target,reach,distance,disengaged:v.disengaged,outside:options.reactionOutside,adjacentThreat:p.ranged&&distance<=1.5&&v.targetSeesYou===true&&v.targetIncapacitated===false,spell:card.name,...(p.multi==="missile"?{darts:Number(options.magicMissiles.targets[0].darts)}:p.multi?{rays:rays.length}:{})};
}
